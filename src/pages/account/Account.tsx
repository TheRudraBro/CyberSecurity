import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { collection, doc, orderBy, query, where } from 'firebase/firestore';
import { Bell, ClipboardList, Heart, LayoutDashboard, LogOut, MapPin, PackageSearch, Star, User } from 'lucide-react';
import { db } from '@/lib/firebase';
import { useCollection, useDocument } from '@/hooks/useCollection';
import { useAuthStore } from '@/store/auth';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState, ErrorState, Panel, Skeleton } from '@/components/ui/misc';
import { Input } from '@/components/ui/form';
import { OrderLines, PaymentBadge, StatusBadge, Timeline, Totals } from '@/components/shop/OrderParts';
import { SafeImg } from '@/components/common/SafeImg';
import { ZONE_LABEL } from '@/lib/constants';
import { cn, formatBDT, formatDate } from '@/lib/utils';
import type { Order } from '@/lib/types';

const nav = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/account/orders', label: 'My orders', icon: ClipboardList },
  { to: '/account/tracking', label: 'Order tracking', icon: PackageSearch },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/reviews', label: 'My reviews', icon: Star },
  { to: '/account/notifications', label: 'Notifications', icon: Bell },
  { to: '/account/profile', label: 'My profile', icon: User },
  { to: '/account/addresses', label: 'Address book', icon: MapPin },
];

export function AccountLayout() {
  const { logout, profile, user } = useAuthStore();
  const go = useNavigate();
  return (
    <div className="container-x py-8 lg:py-12">
      <div className="mb-8"><h1 className="display text-3xl sm:text-4xl">Hi, {(profile?.name || user?.displayName || 'there').split(' ')[0]}</h1><p className="text-muted-foreground">{user?.email}</p></div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Account" className="-mx-4 flex gap-1 overflow-x-auto px-4 no-scrollbar lg:mx-0 lg:flex-col lg:px-0">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn('flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground lg:rounded-lg', isActive && 'bg-secondary text-foreground')}>
              <n.icon className="h-4 w-4" />{n.label}
            </NavLink>
          ))}
          <button onClick={async () => { await logout(); go('/'); }} className="flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground lg:rounded-lg"><LogOut className="h-4 w-4" />Logout</button>
        </nav>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </div>
  );
}

export function useMyOrders() {
  const uid = useAuthStore((s) => s.user?.uid);
  return useCollection<Order>(uid ? query(collection(db, 'orders'), where('userId', '==', uid), orderBy('createdAt', 'desc')) : null, [uid]);
}

const IN_PROGRESS = ['pending_payment_verification', 'payment_verified', 'confirmed', 'processing', 'shipped'];

function OrderRow({ o }: { o: Order }) {
  return (
    <article className="rounded-panel border border-border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><Link to={`/account/orders/${o.id}`} className="font-bold underline-offset-4 hover:underline">{o.orderId}</Link><p className="text-sm text-muted-foreground">{formatDate(o.createdAt, true)}</p></div>
        <div className="flex flex-wrap gap-2"><StatusBadge status={o.orderStatus} /><PaymentBadge status={o.paymentStatus} /></div>
      </div>
      <div className="mt-4 flex gap-2 overflow-hidden">{o.items.slice(0, 6).map((l, i) => <SafeImg key={i} src={l.image} alt={l.name} title={l.name} className="h-16 w-14 shrink-0 rounded-media bg-secondary object-cover" />)}</div>
      <p className="mt-3 line-clamp-1 text-sm text-muted-foreground">{o.items.map((l) => `${l.quantity} x ${l.name}`).join(', ')}</p>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4 text-sm">
        <div><dt className="text-muted-foreground">Total</dt><dd className="font-semibold tabular-nums">{formatBDT(o.total)}</dd></div>
        <div><dt className="text-muted-foreground">Advance</dt><dd className="font-semibold tabular-nums">{formatBDT(o.advanceAmount)}</dd></div>
        <div><dt className="text-muted-foreground">Remaining</dt><dd className="font-semibold tabular-nums">{formatBDT(o.remainingAmount)}</dd></div>
      </dl>
    </article>
  );
}

const OrdersSkeleton = () => <div className="space-y-4"><Skeleton className="h-44" /><Skeleton className="h-44" /></div>;
const NoOrders = () => <EmptyState icon={ClipboardList} title="No orders yet" description="When you place an order, you can track it here." action={<Link to="/shop" className={buttonVariants()}>Shop jerseys</Link>} />;

export function Overview() {
  const { data, loading, error } = useMyOrders();
  const stat = (label: string, n: number) => <Panel key={label}><p className="text-sm text-muted-foreground">{label}</p><p className="display-wide mt-1 text-4xl tabular-nums">{n}</p></Panel>;
  if (error) return <ErrorState message={error} />;
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {loading ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />) : [
          stat('Total orders', data.length),
          stat('In progress', data.filter((o) => IN_PROGRESS.includes(o.orderStatus)).length),
          stat('Completed', data.filter((o) => o.orderStatus === 'delivered').length),
          stat('Cancelled', data.filter((o) => o.orderStatus === 'cancelled' || o.orderStatus === 'rejected').length),
        ]}
      </div>
      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="display text-2xl">Recent orders</h2><Link to="/account/orders" className="text-sm font-semibold underline underline-offset-4">View all</Link></div>
        {loading ? <OrdersSkeleton /> : data.length === 0 ? <NoOrders /> : <div className="space-y-4">{data.slice(0, 3).map((o) => <OrderRow key={o.id} o={o} />)}</div>}
      </section>
    </div>
  );
}

export function Orders() {
  const { data, loading, error } = useMyOrders();
  return (
    <div>
      <h2 className="display mb-6 text-2xl">My orders</h2>
      {error ? <ErrorState message={error} /> : loading ? <OrdersSkeleton /> : data.length === 0 ? <NoOrders /> : <div className="space-y-4">{data.map((o) => <OrderRow key={o.id} o={o} />)}</div>}
    </div>
  );
}

export function OrderDetail() {
  const { orderId } = useParams();
  const { data: o, loading, error } = useDocument<Order>(orderId ? doc(db, 'orders', orderId) : null, [orderId]);
  if (loading) return <Skeleton className="h-96" />;
  if (error || !o) return <ErrorState message="We could not find that order in your account." />;
  return (
    <div className="space-y-6">
      <Link to="/account/orders" className="text-sm font-medium underline underline-offset-4">All orders</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="display text-3xl">{o.orderId}</h2><p className="text-sm text-muted-foreground">Placed {formatDate(o.createdAt, true)}</p></div>
        <div className="flex gap-2"><StatusBadge status={o.orderStatus} /><PaymentBadge status={o.paymentStatus} /></div>
      </div>
      <Panel><h3 className="mb-4 font-bold">Order status</h3><Timeline order={o} /></Panel>
      <Panel><h3 className="mb-4 font-bold">Items and customization</h3><OrderLines items={o.items} /></Panel>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel className="text-sm"><h3 className="mb-3 font-bold">Delivery address</h3><p>{o.customerDetails.fullName}</p><p>{o.customerDetails.phone}</p><p className="mt-2">{o.deliveryAddress.house}, {o.deliveryAddress.road}</p><p>{o.deliveryAddress.thana}, {o.deliveryAddress.district}, {o.deliveryAddress.division}</p>{o.deliveryAddress.instructions && <p className="mt-2 text-muted-foreground">Note: {o.deliveryAddress.instructions}</p>}<p className="mt-2 text-muted-foreground">{ZONE_LABEL[o.deliveryZone]} delivery</p></Panel>
        <Panel className="text-sm"><h3 className="mb-3 font-bold">Payment</h3><dl className="space-y-1.5"><div className="flex justify-between"><dt className="text-muted-foreground">Method</dt><dd>bKash advance</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Transaction ID</dt><dd className="font-mono uppercase">{o.transactionId}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Status</dt><dd><PaymentBadge status={o.paymentStatus} /></dd></div></dl><div className="mt-4 border-t border-border pt-3"><Totals subtotal={o.subtotal} delivery={o.deliveryCharge} total={o.total} advance={o.advanceAmount} remaining={o.remainingAmount} /></div></Panel>
      </div>
    </div>
  );
}

export function Tracking() {
  const { data, loading } = useMyOrders();
  const [id, setId] = useState('');
  const go = useNavigate();
  const active = data.filter((o) => IN_PROGRESS.includes(o.orderStatus));
  return (
    <div>
      <h2 className="display mb-6 text-2xl">Order tracking</h2>
      <form className="mb-8 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); if (id.trim()) go(`/account/orders/${id.trim().toUpperCase()}`); }}>
        <Input value={id} onChange={(e) => setId(e.target.value)} placeholder="Order ID, e.g. ORB-260101-AB12C" aria-label="Order ID" className="uppercase" /><Button type="submit">Track</Button>
      </form>
      {loading ? <OrdersSkeleton /> : active.length === 0 ? <EmptyState icon={PackageSearch} title="No orders in progress" description="Orders that are being verified, prepared or shipped appear here." action={<Link to="/account/orders" className={buttonVariants({ variant: 'outline' })}>See all orders</Link>} /> : (
        <div className="space-y-6">{active.map((o) => <Panel key={o.id}><div className="mb-5 flex flex-wrap items-center justify-between gap-2"><Link to={`/account/orders/${o.id}`} className="font-bold hover:underline">{o.orderId}</Link><span className="text-sm text-muted-foreground">{formatDate(o.createdAt)}</span></div><Timeline order={o} /></Panel>)}</div>
      )}
    </div>
  );
}
