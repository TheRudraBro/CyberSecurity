import { useState, type ImgHTMLAttributes } from 'react';

/** Image with a neutral fallback so a bad URL never shows a broken-image icon. */
export function SafeImg({ src, alt = '', fallback = '/brand/placeholder.svg', ...p }: ImgHTMLAttributes<HTMLImageElement> & { fallback?: string }) {
  const [failed, setFailed] = useState(false);
  return <img src={failed || !src ? fallback : src} alt={alt} onError={() => setFailed(true)} loading="lazy" decoding="async" {...p} />;
}
