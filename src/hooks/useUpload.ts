const MAX_MB = 8;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

export function validateImage(file: File): string | null {
  if (!ACCEPTED.includes(file.type)) {
    return 'Only JPG, PNG, or WebP images are allowed.';
  }
  if (file.size > MAX_MB * 1024 * 1024) {
    return `Image must be under ${MAX_MB}MB.`;
  }
  return null;
}

function compressToDataUrl(file: File, maxDim = 800, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not process image.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Invalid image file.'));
    };
    img.src = url;
  });
}

export async function uploadImage(
  file: File,
  folder = 'uploads',
  onProgress?: (pct: number) => void
): Promise<string> {
  const err = validateImage(file);
  if (err) throw new Error(err);

  onProgress?.(20);

  // Optional: If Cloudinary free tier is configured in .env, upload there
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
  if (cloudName && uploadPreset) {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('upload_preset', uploadPreset);
    fd.append('folder', folder);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: fd,
    });
    if (!res.ok) throw new Error('Cloudinary upload failed.');
    const data = await res.json();
    onProgress?.(100);
    return data.secure_url as string;
  }

  // Default: Compress in browser and store directly without Firebase Storage
  const dataUrl = await compressToDataUrl(file);
  onProgress?.(100);
  return dataUrl;
}

export async function deleteImageByUrl(_url?: string | null): Promise<void> {
  // No-op for Data URLs / external URLs on Spark free plan without Firebase Storage
  return Promise.resolve();
}

export const deleteImage = deleteImageByUrl;