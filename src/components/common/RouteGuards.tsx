import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { Skeleton, EmptyState } from '@/components/ui/misc';
import { buttonVariants } from '@/components/ui/button';

const Loading = () => (
  <div className="container-x space-y-4 py-16"><Skeleton className="h-10 w-64" /><Skeleton className="h-64 w-full" /></div>
);

export function ProtectedRoute() {
  const { user, ready } = useAuthStore();
  const loc = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return <Outlet />;
}

/** UI-level guard only. Real enforcement is in Firestore rules, Storage rules and Cloud Functions. */
export function AdminRoute() {
  const { user, profile, isAdmin, ready } = useAuthStore();
  const loc = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(loc.pathname)}`} replace />;
  if (!isAdmin && profile?.role !== 'admin') {
    return (
      <div className="container-x py-24">
        <EmptyState icon={ShieldAlert} title="Admin access only" description="Your account does not have permission to view this area."
          action={<Link to="/" className={buttonVariants()}>Back to the store</Link>} />
      </div>
    );
  }
  return <Outlet />;
}