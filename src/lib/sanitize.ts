// 1. XSS & HTML Tag Sanitizer for user inputs (names, reviews, addresses, search)
export function sanitizeText(input: unknown, maxLength = 2000): string {
  if (typeof input !== 'string') return '';
  return input
    // Remove null bytes & non-printable control characters (keep newlines & tabs)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    // Strip dangerous HTML tags (<script>, <iframe>, <object>, <embed>, <style>, <svg>)
    .replace(/<\s*(script|iframe|object|embed|style|svg|math|form|meta|link)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*\/?\s*(script|iframe|object|embed|style|svg|math|form|meta|link)[^>]*>/gi, '')
    // Neutralize inline event handlers (onerror=, onload=, onclick=)
    .replace(/\bon\w+\s*=\s*(['"]?).*?\1/gi, '')
    .trim()
    .slice(0, maxLength);
}

// 2. Strict URL Sanitizer (Blocks javascript:, vbscript:, and malicious data: URIs)
const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-zA-Z0-9+/=]+$/i;

export function sanitizeUrl(raw: unknown, allowDataImage = true): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Allow safe relative internal paths (e.g., /jerseys/ronaldo.jpg)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  // Allow compressed base64 images stored in Firestore
  if (allowDataImage && SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }

  return '';
}

// 3. Prototype Pollution & NoSQL Operator Injection Guard
const BLOCKED_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function sanitizePayload<T>(value: T): T {
  if (typeof value === 'string') {
    return sanitizeText(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePayload(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    // Preserve Firestore Timestamps / FieldValues / Dates
    if (
      value instanceof Date ||
      typeof (value as { toMillis?: unknown }).toMillis === 'function' ||
      '_methodName' in (value as Record<string, unknown>)
    ) {
      return value;
    }
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (BLOCKED_KEYS.has(k) || k.startsWith('$')) continue;
      if (v !== undefined) {
        clean[k] = sanitizePayload(v);
      }
    }
    return clean as T;
  }
  return value;
}

// 4. Anti-CSRF Session Token & Same-Origin Verification
const CSRF_STORAGE_KEY = 'orbric_csrf_token_v1';

export function getCsrfToken(): string {
  try {
    let token = sessionStorage.getItem(CSRF_STORAGE_KEY);
    if (!token) {
      const bytes = new Uint8Array(24);
      crypto.getRandomValues(bytes);
      token = Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      sessionStorage.setItem(CSRF_STORAGE_KEY, token);
    }
    return token;
  } catch {
    return '';
  }
}

export function verifyCsrfToken(candidate: string): boolean {
  const expected = getCsrfToken();
  if (!expected || !candidate || expected.length !== candidate.length) return false;
  // Constant-time comparison to prevent timing attacks
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) {
    mismatch |= expected.charCodeAt(i) ^ candidate.charCodeAt(i);
  }
  return mismatch === 0;
}

export function assertSameOrigin(): void {
  if (typeof window === 'undefined') return;
  if (window.top !== window.self) {
    throw new Error('Blocked: Cross-origin frame embedding is not allowed.');
  }
}