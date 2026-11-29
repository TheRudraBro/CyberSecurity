import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { toast } from 'sonner';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CustomizeModal } from '@/components/shop/CustomizeModal';
import { useAuthStore } from '@/store/auth';
import { useCartStore, takePendingItem, hasPendingItem } from '@/store/cart';
import { errMessage } from '@/lib/utils';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);
  return null;
}

/** After a guest signs in, add the jersey they configured and send them back. */
function PendingCartResolver() {
  const user = useAuthStore((s) => s.user);
  const { uid, add } = useCartStore();
  const nav = useNavigate();
  useEffect(() => {
    if (!user || uid !== user.uid || !hasPendingItem()) return;
    const p = takePendingItem();
    if (!p) return;
    add(p.item)
      .then(() => {
        toast.success(`${p.item.name} added to your cart`, { action: { label: 'View cart', onClick: () => nav('/cart') } });
        if (p.returnTo) nav(p.returnTo, { replace: true });
      })
      .catch((e) => toast.error(errMessage(e)));
  }, [user, uid, add, nav]);
  return null;
}

export function Layout() {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-foreground">Skip to content</a>
      <ScrollToTop />
      <PendingCartResolver />
      <Navbar />
      <motion.main id="main" key={pathname} className="flex-1" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, ease: 'easeOut' }}>
        <Outlet />
      </motion.main>
      <Footer />
      <CustomizeModal />
    </div>
  );
}

export function NotFound() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-start justify-center py-20">
      <p className="display-wide text-[clamp(6rem,20vw,14rem)]">404</p>
      <h1 className="display mt-2 text-3xl">That page is offside.</h1>
      <p className="mt-3 max-w-md text-muted-foreground">The page you are looking for has moved or does not exist.</p>
      <Link to="/shop" className="mt-8 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background">Back to the shop</Link>
    </div>
  );
}
