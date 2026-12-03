import { useState, type ImgHTMLAttributes } from 'react';
import { sanitizeUrl } from '@/lib/sanitize';

const FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><rect width="400" height="500" fill="#f3f4f6"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="16">ORBRIC</text></svg>'
  );

export function SafeImg({ src, alt = '', ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const safeSrc = sanitizeUrl(src, true) || FALLBACK;
  const [failed, setFailed] = useState(false);

  return (
    <img
      src={failed ? FALLBACK : safeSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      {...props}
    />
  );
}