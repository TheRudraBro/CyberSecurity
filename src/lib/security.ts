import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface KnownDevice {
  id: string;
  label: string;
  firstSeen: string;
  lastSeen: string;
}

// 1. Username validation & normalization
export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/^@+/, '');
}

export function validateUsername(raw: string): string | null {
  const u = normalizeUsername(raw);
  if (u.length < 3) return 'Username must be at least 3 characters.';
  if (u.length > 20) return 'Username must be 20 characters or fewer.';
  if (!/^[a-z0-9_]+$/.test(u)) {
    return 'Username can only contain lowercase letters, numbers, and underscores.';
  }
  return null;
}

// 2. Password strength & minimum length rules
export interface PasswordCheck {
  score: number; // 0 - 5
  label: 'Too weak' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  isValid: boolean;
}

export function evaluatePassword(password: string): PasswordCheck {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const passed = [minLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  const labels: PasswordCheck['label'][] = ['Too weak', 'Weak', 'Fair', 'Fair', 'Strong', 'Very strong'];

  return {
    score: passed,
    label: labels[passed],
    minLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSpecial,
    isValid: minLength && hasUpper && hasLower && hasNumber && hasSpecial,
  };
}

// 3. SHA-256 cryptographic hash helper (for backup codes & device tokens)
export async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// 4. Failed login attempt limiter (Lockout after 3 failed attempts)
const LOCKOUT_KEY = 'orbric_login_attempts_v1';
const MAX_ATTEMPTS = 3;
const BASE_LOCKOUT_MS = 2 * 60 * 1000; // 2 minutes

interface AttemptRecord {
  count: number;
  lockedUntil: number;
}

function readAttempts(): Record<string, AttemptRecord> {
  try {
    return JSON.parse(localStorage.getItem(LOCKOUT_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeAttempts(map: Record<string, AttemptRecord>) {
  try {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLockoutRemainingSeconds(identifier: string): number {
  const key = identifier.trim().toLowerCase() || '_global';
  const map = readAttempts();
  const rec = map[key];
  if (!rec || !rec.lockedUntil) return 0;
  const diff = rec.lockedUntil - Date.now();
  return diff > 0 ? Math.ceil(diff / 1000) : 0;
}

export function recordFailedAttempt(identifier: string): {
  lockedSeconds: number;
  remainingAttempts: number;
} {
  const key = identifier.trim().toLowerCase() || '_global';
  const map = readAttempts();
  const prev = map[key] ?? { count: 0, lockedUntil: 0 };

  // Reset counter if previous lockout already expired
  const baseCount = prev.lockedUntil && prev.lockedUntil <= Date.now() ? prev.count : prev.count;
  const nextCount = baseCount + 1;

  if (nextCount >= MAX_ATTEMPTS) {
    const multiplier = Math.floor(nextCount / MAX_ATTEMPTS);
    const duration = BASE_LOCKOUT_MS * multiplier;
    const lockedUntil = Date.now() + duration;
    map[key] = { count: nextCount, lockedUntil };
    writeAttempts(map);
    return { lockedSeconds: Math.ceil(duration / 1000), remainingAttempts: 0 };
  }

  map[key] = { count: nextCount, lockedUntil: 0 };
  writeAttempts(map);
  return { lockedSeconds: 0, remainingAttempts: MAX_ATTEMPTS - nextCount };
}

export function clearFailedAttempts(identifier: string) {
  const key = identifier.trim().toLowerCase() || '_global';
  const map = readAttempts();
  if (map[key]) {
    delete map[key];
    writeAttempts(map);
  }
}

// 5. Two-Factor Authentication (RFC 6238 TOTP via Web Crypto API)
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(length = 20): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32ToBytes(base32: string): Uint8Array {
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

async function generateHotp(secret: string, counter: number): Promise<string> {
  const keyBytes = base32ToBytes(secret);
  const counterBytes = new Uint8Array(8);
  let tmp = Math.floor(counter);
  for (let i = 7; i >= 0; i--) {
    counterBytes[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, counterBytes));
  const offset = sig[sig.length - 1] & 0x0f;
  const code =
    (((sig[offset] & 0x7f) << 24) |
      ((sig[offset + 1] & 0xff) << 16) |
      ((sig[offset + 2] & 0xff) << 8) |
      (sig[offset + 3] & 0xff)) %
    1_000_000;
  return code.toString().padStart(6, '0');
}

export async function verifyTotpCode(secret: string, token: string): Promise<boolean> {
  const clean = token.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) return false;
  const step = Math.floor(Date.now() / 1000 / 30);
  for (const offset of [-1, 0, 1]) {
    const expected = await generateHotp(secret, step + offset);
    if (expected === clean) return true;
  }
  return false;
}

export function buildTotpUri(secret: string, accountName: string, issuer = 'ORBRIC'): string {
  const label = encodeURIComponent(`${issuer}:${accountName}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function generateBackupCodes(count = 6): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const num = (arr[0] % 90000000) + 10000000;
    const str = String(num);
    codes.push(`${str.slice(0, 4)}-${str.slice(4)}`);
  }
  return codes;
}

// 6. Device fingerprinting & New Device Login Alert (In-App + EmailJS + SMS Webhook)
const DEVICE_ID_KEY = 'orbric_device_id_v1';

export function getCurrentDevice(): { id: string; label: string } {
  let id = '';
  try {
    id = localStorage.getItem(DEVICE_ID_KEY) || '';
    if (!id) {
      id = `dev_${crypto.randomUUID()}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
  } catch {
    id = 'dev_session';
  }

  const ua = navigator.userAgent;
  let browser = 'Browser';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';

  let os = 'Unknown OS';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';

  return { id, label: `${browser} on ${os}` };
}

export async function handleDeviceLoginCheck(params: {
  uid: string;
  email: string;
  name: string;
  phone?: string;
  knownDevices?: KnownDevice[];
  isNewSignup?: boolean;
}): Promise<boolean> {
  const device = getCurrentDevice();
  const nowIso = new Date().toISOString();
  const existing = Array.isArray(params.knownDevices) ? params.knownDevices : [];
  const found = existing.find((d) => d.id === device.id);

  if (found) {
    const updated = existing.map((d) => (d.id === device.id ? { ...d, lastSeen: nowIso } : d));
    await updateDoc(doc(db, 'users', params.uid), { knownDevices: updated }).catch(() => {});
    return false;
  }

  const nextDevices: KnownDevice[] = [
    ...existing.slice(-9),
    { id: device.id, label: device.label, firstSeen: nowIso, lastSeen: nowIso },
  ];
  await updateDoc(doc(db, 'users', params.uid), { knownDevices: nextDevices }).catch(() => {});

  // Do not send "new device" alert on the very first sign-up device
  if (params.isNewSignup || existing.length === 0) {
    return false;
  }

  const timeFormatted = new Date().toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const alertMessage = `New login to your ORBRIC account from ${device.label} on ${timeFormatted}. If this wasn't you, reset your password immediately.`;

  // 1. In-app notification bell
  await addDoc(collection(db, 'notifications'), {
    userId: params.uid,
    title: 'New device login detected',
    body: alertMessage,
    read: false,
    createdAt: serverTimestamp(),
  }).catch(() => {});

  // 2. Email notification via EmailJS (if configured in .env)
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  if (serviceId && templateId && publicKey && params.email) {
    fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          to_email: params.email,
          to_name: params.name || 'Customer',
          device_name: device.label,
          login_time: timeFormatted,
          message: alertMessage,
        },
      }),
    }).catch(() => {});
  }

  // 3. SMS notification via optional webhook (if configured in .env)
  const smsWebhook = import.meta.env.VITE_SMS_WEBHOOK_URL;
  if (smsWebhook && params.phone) {
    fetch(smsWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: params.phone,
        message: alertMessage,
      }),
    }).catch(() => {});
  }

  return true;
}