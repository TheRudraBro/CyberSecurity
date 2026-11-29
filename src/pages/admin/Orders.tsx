import { useMemo, useState } from 'react';
import { addDoc, collection, limit, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { Check, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { callable, db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Select, Textarea } from '@/components/ui/form';
import { EmptyState, ErrorState, PageHeading, Skeleton } from '@/components/ui/misc';
import { OrderLines, PaymentBadge, StatusBadge, Timeline, Totals } from '@/components/shop/OrderParts';
import { Table, Td, Th } from './shared';
import { NEXT_STATUS, ORDER_STATUS, ZONE_LABEL } from '@/lib/constants';
import { errMessage, formatBDT, formatDate } from '@/lib/utils';
import type { Order, OrderStatus } from '@/lib/types';

interface Note { id: string; text: string; by: string; createdAt: { toDate: () => Date } }

function OrderPanel({ order }: { order: Order }) {
  const adminName = useAuthStore((s) => s.profile?.name || s.user?.email || 'Admin');
  const notes = useCollection<Note>(query(collection(db, 'orders', order.id, 'internalNotes'), orderBy('createdAt', 'desc')), [order.id]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const next = NEXT_STATUS[order.orderStatus] ?? [];
  const [target, setTarget] = useState('');
  const wrap = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); toast.success(ok); } catch (e) { toast.error(errMessage(e)); } finally { setBusy(false); } };
  const verify = (action: 'verify' | 'reject') => {
    let reason = '';
    if (action === 'reject') { const r = prompt('Reason for rejecting this payment (shown to the customer):'); if (r === null) return; reason = r; }
    wrap(() => callable('verifyPayment')({ orderId: order.id, action, note: reason }), action === 'verify' ? 'Payment verified' : 'Payment rejected and stock released');
  };
  const changeStatus = (status: string) => {
    let n = '';
    if (status === 'cancelled') { const r = prompt('Reason for cancelling (optional, shown to the customer):'); if (r === null) return; n = r; }
    wrap(() => callable('updateOrderStatus')({ orderId: order.id, status, note: n }), `Order marked ${ORDER_STATUS[status as OrderStatus].label.toLowerCase()}`).then(() => setTarget(''));
  };
  return (
    <div className="space-y-6 p-6">
      <div className="pr-8"><DialogTitle className="text-2xl">{order.orderId}</DialogTitle><p className="mt-1 text-sm text-muted-foreground">Placed {formatDate(order.createdAt, true)}</p><div className="mt-3 flex gap-2"><StatusBadge status={order.orderStatus} /><PaymentBadge status={order.paymentStatus} /></div></div>

      <section className="rounded-panel border border-border p-4">
        <h3 className="mb-3 font-bold">Payment</h3>
        <dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">bKash transaction ID</dt><dd className="font-mono text-base font-semibold uppercase">{order.transactionId}</dd></div><div><dt className="text-muted-foreground">Advance expected</dt><dd className="font-semibold">{formatBDT(order.advanceAmount)}</dd></div><div><dt className="text-muted-foreground">Remaining on delivery</dt><dd className="font-semibold">{formatBDT(order.remainingAmount)}</dd></div><div><dt className="text-muted-foreground">Stock</dt><dd className="capitalize">{order.stockState}</dd></div></dl>
        {order.paymentStatus === 'pending_verification' && (
          <div className="mt-4 flex flex-wrap gap-2"><Button variant="accent" loading={busy} onClick={() => verify('verify')}><Check className="h-4 w-4" />Verify payment</Button><Button variant="outline" disabled={busy} onClick={() => verify('reject')}><X className="h-4 w-4" />Reject payment</Button></div>
        )}
      </section>

      <section className="rounded-panel border border-border p-4">
        <h3 className="mb-3 font-bold">Update order</h3>
        {next.length === 0 ? <p className="text-sm text-muted-foreground">{order.orderStatus === 'pending_payment_verification' ? 'Verify the payment first.' : 'This order is closed.'}</p> : (
          <div className="flex flex-wrap gap-2">
            <Select className="w-56" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="New status"><option value="">Move to...</option>{next.map((s) => <option key={s} value={s}>{ORDER_STATUS[s].label}</option>)}</Select>
            <Button disabled={!target} loading={busy} onClick={() => changeStatus(target)}>Update status</Button>
          </div>
        )}
        {order.orderStatus === 'pending_payment_verification' && <Button variant="ghost" className="mt-2 text-danger" onClick={() => changeStatus('cancelled')}>Cancel order</Button>}
      </section>

      <section className="rounded-panel border border-border p-4"><h3 className="mb-4 font-bold">Items</h3><OrderLines items={order.items} /><div className="mt-4 border-t border-border pt-3"><Totals subtotal={order.subtotal} delivery={order.deliveryCharge} total={order.total} advance={order.advanceAmount} remaining={order.remainingAmount} deliveryLabel={ZONE_LABEL[order.deliveryZone]} /></div></section>

      <div className="grid gap-4 sm:grid-cols-2 text-sm">
        <section className="rounded-panel border border-border p-4"><h3 className="mb-2 font-bold">Customer</h3><p>{order.customerDetails.fullName}</p><p><a className="underline" href={`tel:${order.customerDetails.phone}`}>{order.customerDetails.phone}</a></p><p>{order.customerDetails.email}</p></section>
        <section className="rounded-panel border border-border p-4"><h3 className="mb-2 font-bold">Delivery</h3><p>{order.deliveryAddress.house}, {order.deliveryAddress.road}</p><p>{order.deliveryAddress.thana}, {order.deliveryAddress.district}, {order.deliveryAddress.division}</p>{order.deliveryAddress.instructions && <p className="mt-1 text-muted-foreground">Note: {order.deliveryAddress.instructions}</p>}</section>
      </div>

      <section className="rounded-panel border border-border p-4"><h3 className="mb-4 font-bold">Timeline</h3><Timeline order={order} /></section>

      <section className="rounded-panel border border-border p-4">
        <h3 className="mb-1 font-bold">Internal notes</h3><p className="mb-3 text-xs text-muted-foreground">Only admins can see these.</p>
        <ul className="mb-3 space-y-2">{notes.data.map((n) => <li key={n.id} className="rounded-lg bg-secondary p-3 text-sm"><p className="whitespace-pre-line">{n.text}</p><p className="mt-1 text-xs text-muted-foreground">{n.by}, {formatDate(n.createdAt as never, true)}</p></li>)}</ul>
        <Textarea rows={2} placeholder="Add a note" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Internal note" />
        <Button className="mt-2" size="sm" disabled={!note.trim()} onClick={() => wrap(async () => { await addDoc(collection(db, 'orders', order.id, 'internalNotes'), { text: note.trim(), by: adminName, createdAt: serverTimestamp() }); setNote(''); }, 'Note added')}>Add note</Button>
      </section>
    </div>
  );
}

export default function AdminOrders() {
  const { data, loading, error } = useCollection<Order>(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(300)), []);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [pay, setPay] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return data.filter((o) => (!status || o.orderStatus === status) && (!pay || o.paymentStatus === pay)
      && (!t || [o.orderId, o.customerDetails.fullName, o.customerDetails.phone, o.customerDetails.email, o.transactionId].some((x) => x.toLowerCase().includes(t))));
  }, [data, q, status, pay]);
  const open = data.find((o) => o.id === openId);
  return (
    <div>
      <PageHeading title="Orders" description="Verify advance payments, then move orders through fulfilment." />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px_200px]">
        <div className="relative"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-10" placeholder="Search order ID, name, phone, email or TrxID" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" /></div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Order status"><option value="">All statuses</option>{(Object.keys(ORDER_STATUS) as OrderStatus[]).map((s) => <option key={s} value={s}>{ORDER_STATUS[s].label}</option>)}</Select>
        <Select value={pay} onChange={(e) => setPay(e.target.value)} aria-label="Payment status"><option value="">All payments</option><option value="pending_verification">Pending verification</option><option value="verified">Verified</option><option value="rejected">Rejected</option></Select>
      </div>
      {error ? <ErrorState message={error} /> : loading ? <Skeleton className="h-72" /> : rows.length === 0 ? <EmptyState icon={Search} title="No orders found" description="Orders appear here as soon as customers place them." /> : (
        <Table className="min-w-[980px]"><thead><tr><Th>Order</Th><Th>Customer</Th><Th>Date</Th><Th>Total</Th><Th>Remaining</Th><Th>TrxID</Th><Th>Payment</Th><Th>Status</Th></tr></thead><tbody>
          {rows.map((o) => (
            <tr key={o.id} onClick={() => setOpenId(o.id)} className="cursor-pointer hover:bg-secondary">
              <Td className="font-semibold">{o.orderId}</Td><Td><p>{o.customerDetails.fullName}</p><p className="text-xs text-muted-foreground">{o.customerDetails.phone}</p></Td><Td>{formatDate(o.createdAt)}</Td><Td className="tabular-nums">{formatBDT(o.total)}</Td><Td className="tabular-nums">{formatBDT(o.remainingAmount)}</Td><Td className="font-mono text-xs uppercase">{o.transactionId}</Td><Td><PaymentBadge status={o.paymentStatus} /></Td><Td><StatusBadge status={o.orderStatus} /></Td>
            </tr>
          ))}
        </tbody></Table>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpenId(null)}><DialogContent side="right" className="max-w-2xl p-0">{open && <OrderPanel order={open} />}</DialogContent></Dialog>
    </div>
  );
}
