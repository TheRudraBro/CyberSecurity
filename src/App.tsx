import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Layout, NotFound } from '@/components/layout/Layout';
import { AdminRoute, ProtectedRoute } from '@/components/common/RouteGuards';
import { PromoPopup } from '@/components/common/PromoPopup';
import { Skeleton } from '@/components/ui/misc';
import { isConfigured } from '@/lib/firebase';
import { useAuthStore } from '@/store/auth';
import { useCartStore } from '@/store/cart';
import { useCatalogStore } from '@/store/catalog';
import { useThemeStore } from '@/store/theme';
import { useWishlistStore } from '@/store/wishlist';

const Home = lazy(() => import('@/pages/Home'));
const Shop = lazy(() => import('@/pages/Shop'));
const CategoryPage = lazy(() => import('@/pages/Shop').then((m) => ({ default: m.CategoryPage })));
const ProductPage = lazy(() => import('@/pages/Product'));
const SearchPage = lazy(() => import('@/pages/Search'));
const About = lazy(() => import('@/pages/Static').then((m) => ({ default: m.About })));
const Contact = lazy(() => import('@/pages/Static').then((m) => ({ default: m.Contact })));
const AuthPage = lazy(() => import('@/pages/Auth'));
const ForgotPassword = lazy(() => import('@/pages/Auth').then((m) => ({ default: m.ForgotPassword })));
const Cart = lazy(() => import('@/pages/Cart'));
const Checkout = lazy(() => import('@/pages/Checkout'));
const OrderSuccess = lazy(() => import('@/pages/OrderSuccess'));
const acc = (n: string) => lazy(() => import('@/pages/account/Account').then((m) => ({ default: (m as never as Record<string, React.ComponentType>)[n] })));
const accMore = (n: string) => lazy(() => import('@/pages/account/AccountMore').then((m) => ({ default: (m as never as Record<string, React.ComponentType>)[n] })));
const AccountLayout = acc('AccountLayout'), Overview = acc('Overview'), Orders = acc('Orders'), OrderDetail = acc('OrderDetail'), Tracking = acc('Tracking');
const Wishlist = accMore('Wishlist'), MyReviews = accMore('MyReviews'), Profile = accMore('Profile'), Addresses = accMore('Addresses'), Notifications = accMore('Notifications');
const adm = (f: () => Promise<Record<string, unknown>>, n = 'default') => lazy(async () => ({ default: (await f())[n] as React.ComponentType }));
const AdminLayout = adm(() => import('@/pages/admin/AdminLayout'));
const Dashboard = adm(() => import('@/pages/admin/Dashboard'));
const ProductsList = adm(() => import('@/pages/admin/Products'), 'ProductsList');
const ProductForm = adm(() => import('@/pages/admin/Products'), 'ProductForm');
const Categories = adm(() => import('@/pages/admin/Categories'));
const Inventory = adm(() => import('@/pages/admin/Inventory'));
const AdminOrders = adm(() => import('@/pages/admin/Orders'));
const Customers = adm(() => import('@/pages/admin/Customers'));
const ReviewsAdmin = adm(() => import('@/pages/admin/ReviewsAdmin'));
const Patches = adm(() => import('@/pages/admin/Patches'));
const Customization = adm(() => import('@/pages/admin/Customization'));
const AdminSettings = adm(() => import('@/pages/admin/Settings'));

const Fallback = () => <div className="container-x space-y-4 py-12"><Skeleton className="h-10 w-64" /><Skeleton className="h-72 w-full" /></div>;

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container-x py-24">
        <h1 className="display text-4xl">Something went wrong</h1>
        <p className="mt-3 max-w-md text-muted-foreground">An unexpected error stopped this page from loading. Reload to try again.</p>
        <button className="mt-6 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background" onClick={() => location.reload()}>Reload</button>
      </div>
    );
  }
}

function Setup() {
  return (
    <div className="container-x max-w-2xl py-24">
      <h1 className="display text-4xl">Connect Firebase to start</h1>
      <p className="mt-4 text-muted-foreground">ORBRIC could not find your Firebase configuration. Add your Firebase web app values to <code className="rounded bg-secondary px-1.5 py-0.5">.env</code> (see <code className="rounded bg-secondary px-1.5 py-0.5">.env.example</code>), then restart the dev server.</p>
      <p className="mt-4 text-sm text-muted-foreground">The README walks through every step, including seeding demo data and creating your first admin.</p>
    </div>
  );
}

export default function App() {
  const user = useAuthStore((s) => s.user);
  const theme = useThemeStore((s) => s.theme);
  useEffect(() => {
    if (!isConfigured) return;
    const a = useCatalogStore.getState().init();
    const b = useAuthStore.getState().init();
    return () => { a(); b(); };
  }, []);
  useEffect(() => { if (isConfigured) return useCartStore.getState().init(user?.uid ?? null); }, [user?.uid]);
  useEffect(() => { if (isConfigured) return useWishlistStore.getState().init(user?.uid ?? null); }, [user?.uid]);

  if (!isConfigured) return <Setup />;
  return (
    <ErrorBoundary>
      <PromoPopup />
      <Suspense fallback={<Fallback />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="category/:slug" element={<CategoryPage />} />
            <Route path="product/:slug" element={<ProductPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="login" element={<AuthPage initial="login" />} />
            <Route path="register" element={<AuthPage initial="register" />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route element={<ProtectedRoute />}>
              <Route path="cart" element={<Cart />} />
              <Route path="checkout" element={<Checkout />} />
              <Route path="order-success" element={<OrderSuccess />} />
              <Route path="account" element={<AccountLayout />}>
                <Route index element={<Overview />} />
                <Route path="orders" element={<Orders />} />
                <Route path="orders/:orderId" element={<OrderDetail />} />
                <Route path="tracking" element={<Tracking />} />
                <Route path="wishlist" element={<Wishlist />} />
                <Route path="reviews" element={<MyReviews />} />
                <Route path="notifications" element={<Notifications />} />
                <Route path="profile" element={<Profile />} />
                <Route path="addresses" element={<Addresses />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="products" element={<ProductsList />} />
              <Route path="products/new" element={<ProductForm />} />
              <Route path="products/:id" element={<ProductForm />} />
              <Route path="categories" element={<Categories />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="customers" element={<Customers />} />
              <Route path="reviews" element={<ReviewsAdmin />} />
              <Route path="patches" element={<Patches />} />
              <Route path="customization" element={<Customization />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
      <Toaster theme={theme} position="top-right" toastOptions={{ classNames: { toast: '!rounded-xl !border-border !font-sans' } }} />
    </ErrorBoundary>
  );
}