import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Timestamp } from 'firebase/firestore';

export const cn = (...i: ClassValue[]) => twMerge(clsx(i));
export const formatBDT = (n: number) => `\u09F3${Math.round(n).toLocaleString('en-US')}`;
export const slugify = (s: string) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const toDate = (t?: Timestamp | Date | null) => (t ? (t instanceof Date ? t : t.toDate()) : null);
export const formatDate = (t?: Timestamp | Date | null, withTime = false) => {
  const d = toDate(t);
  if (!d) return '-';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });
};
export const hexToRgbTriplet = (hex: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};
export const errMessage = (e: unknown, fallback = 'Something went wrong. Please try again.') => {
  const err = e as { message?: string; code?: string };
  if (err?.code?.startsWith('functions/') && err.message) return err.message;
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/user-not-found': 'No account found with that email.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/popup-closed-by-user': 'Sign-in was cancelled.',
    'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'permission-denied': 'You do not have permission to do that.',
  };
  return (err?.code && map[err.code]) || err?.message || fallback;
};
export const pct = (list: number, price: number) => (list > price ? Math.round(((list - price) / list) * 100) : 0);
