import { Link, useSearchParams } from 'react-router-dom';
import { doc } from 'firebase/firestore';
import { CheckCircle2 } from 'lucide-react';
import { db } from '@/lib/firebase';
import { useDocument } from '@/hooks/useCollection';
import { useAuthStore } from '@/store/auth';
import { useCatalogStore } from '@/store/catalog';
import { buttonVariants } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/misc';
import { OrderLines, PaymentBadge, StatusBadge, Totals } from '@/components/shop/OrderParts';
import { ZONE_LABEL } from '@/lib/constants';
import type { Order } from '@/lib/types';

export default function OrderSuccess() {
  const [sp] = useSearchParams();
  const id = sp.get('order');
  const uid = useAuthStore((s) => s.user?.uid);
  const settings = useCatalogStore((s) => s.settings);
  const { data: o, loading, error } = useDocument<Order>(id && uid ? doc(db, 'orders', id) : null, [id, uid]);
  if (!id) return <div className="container-x py-16"><ErrorState message="No order was specified." /></div>;
  if (loading) return <div className="container-x py-16"><Skeleton className="h-80" /></div>;
  if (error || !o) return <div className="container-x py-16"><ErrorState message="We could not load this order. Check My orders in your account." /></div>;
  return (
    <div className="container-x max-w-3xl py-12 lg:py-16">
      <CheckCircle2 className="h-12 w-12" aria-hidden />
      <h1 className="display mt-4 text-4xl sm:text-5xl">Order received</h1>
      <p className="mt-3 text-lg text-muted-foreground">Thank you, {o.customerDetails.fullName.split(' ')[0]}. Your order <strong className="text-foreground">{o.orderId}</strong> is saved.</p>
      <div className="mt-8 rounded-panel bg-accent p-5 text-accent-foreground">
        <p className="font-bold">What happens next</p>
        <p className="mt-1 text-sm">We are verifying your {`\u09F3${settings.advancePayment}`} bKash payment (transaction ID {o.transactionId}). You will get a notification as soon as it is confirmed. Pay {`\u09F3${o.remainingAmount.toLocaleString('en-US')}`} on delivery.</p>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3"><StatusBadge status={o.orderStatus} /><PaymentBadge status={o.paymentStatus} /></div>
      <section className="mt-8 rounded-panel border border-border p-5"><OrderLines items={o.items} /></section>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section className="rounded-panel border border-border p-5 text-sm"><h2 className="mb-2 font-bold">Delivering to</h2><p>{o.customerDetails.fullName}, {o.customerDetails.phone}</p><p>{o.deliveryAddress.house}, {o.deliveryAddress.road}</p><p>{o.deliveryAddress.thana}, {o.deliveryAddress.district}</p><p className="mt-1 text-muted-foreground">{ZONE_LABEL[o.deliveryZone]}</p></section>
        <section className="rounded-panel border border-border p-5"><Totals subtotal={o.subtotal} delivery={o.deliveryCharge} total={o.total} advance={o.advanceAmount} remaining={o.remainingAmount} /></section>
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link to={`/account/orders/${o.id}`} className={buttonVariants({ size: 'lg' })}>Track this order</Link>
        <Link to="/shop" className={buttonVariants({ size: 'lg', variant: 'outline' })}>Continue shopping</Link>
      </div>
    </div>
  );
}
