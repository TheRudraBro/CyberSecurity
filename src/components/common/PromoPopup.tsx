import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';

export function PromoPopup() {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);

  const isAdminRoute = pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdminRoute) return;

    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [isAdminRoute]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (isAdminRoute) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Featured promotion"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex min-h-[100dvh] items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 20 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[92vw] overflow-hidden rounded-2xl bg-background shadow-2xl ring-1 ring-white/15 sm:max-w-md md:max-w-lg"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close popup"
              className="absolute right-2.5 top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/80 text-white shadow-md ring-1 ring-white/25 backdrop-blur-md transition-transform duration-200 hover:scale-110 hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-4 w-4" />
            </button>

            <a
              href="https://rudramojumder.me"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="group block cursor-pointer overflow-hidden focus-visible:outline-none"
            >
              <img
                src="/jerseys/RudraNex.png"
                alt="RudraNex"
                className="block max-h-[75dvh] w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />
            </a>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}