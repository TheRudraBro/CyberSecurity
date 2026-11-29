import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '@/lib/firebase';

export const ALLOWED_IMAGE = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const MAX_IMAGE_MB = 5;

export function validateImage(file: File, allowSvg = false) {
  const ok = ALLOWED_IMAGE.includes(file.type) || (allowSvg && file.type === 'image/svg+xml');
  if (!ok) return 'Upload a JPG, PNG, WebP or GIF image.';
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Images must be under ${MAX_IMAGE_MB} MB.`;
  return null;
}

export async function uploadImage(file: File, folder: string, allowSvg = false) {
  const err = validateImage(file, allowSvg);
  if (err) throw new Error(err);
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const r = ref(storage, `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safe}`);
  await uploadBytes(r, file, { contentType: file.type });
  return getDownloadURL(r);
}

export async function deleteImageByUrl(url: string) {
  if (!url.includes('firebasestorage') && !url.includes('storage.googleapis')) return;
  try { await deleteObject(ref(storage, url)); } catch { /* already gone */ }
}
