import { useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { Check, Search, ShoppingBag, X } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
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
import type { Order, OrderStatus, PaymentStatus } from '@/lib/types';

interface Note {
  id: string;
  text: string;
  by: string;
  createdAt: Timestamp;
}

async function restoreOrderStock(order: Order) {
  if (order.stockState !== 'reserved') return;
  for (const item of order.items) {
    try {
      const pRef = doc(db, 'products', item.productId);
      const pSnap = await getDoc(pRef);
      if (pSnap.exists()) {
        const current = Number(pSnap.data()?.sizesAndStock?.[item.size] ?? 0);
        await updateDoc(pRef, { [`sizesAndStock.${item.size}`]: current + item.quantity });
      }
    } catch {
      // Ignore if product is not in Firestore
    }
  }
}

function OrderPanel({ order }: { order: Order }) {
  const adminName = useAuthStore((s) => s.profile?.name || s.user?.email || 'Admin');
  const notes = useCollection<Note>(query(collection(db, 'orders', order.id, 'internalNotes'), orderBy('createdAt', 'desc')), [order.id]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const next = NEXT_STATUS[order.orderStatus] ?? [];
  const [target, setTarget] = useState('');

  const wrap = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const verify = (action: 'verify' | 'reject') => {
    let reason = '';
    if (action === 'reject') {
      const r = prompt('Reason for rejecting this payment (shown to the customer):');
      if (r === null) return;
      reason = r;
    }
    wrap(async () => {
      const paymentStatus: PaymentStatus = action === 'verify' ? 'verified' : 'rejected';
      const orderStatus: OrderStatus = action === 'verify' ? 'payment_verified' : 'rejected';
      const noteText =
        reason.trim() || (action === 'verify' ? 'bKash advance payment verified.' : 'Payment rejected.');

      await updateDoc(doc(db, 'orders', order.id), {
        paymentStatus,
        orderStatus,
        stockState: action === 'reject' ? 'released' : order.stockState,
        statusHistory: [
          ...(order.statusHistory ?? []),
          { status: orderStatus, at: Timestamp.now(), note: noteText },
        ],
        updatedAt: serverTimestamp(),
      });

      if (action === 'reject') {
        await restoreOrderStock(order);
      }

      try {
        await addDoc(collection(db, 'notifications'), {
          userId: order.userId,
          title: action === 'verify' ? 'Payment verified' : 'Payment rejected',
          body:
            action === 'verify'
              ? `Your bKash advance payment for order ${order.orderId} has been verified.`
              : `Your payment for order ${order.orderId} was rejected. ${noteText}`,
          orderId: order.id,
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Ignore non-critical notification failure
      }
    }, action === 'verify' ? 'Payment verified' : 'Payment rejected and stock released');
  };

  const changeStatus = (status: string) => {
    if (!status) return;
    let n = '';
    if (status === 'cancelled') {
      const r = prompt('Reason for cancelling (optional, shown to the customer):');
      if (r === null) return;
      n = r;
    }
    const nextStatus = status as OrderStatus;
    wrap(async () => {
      const entry = {
        status: nextStatus,
        at: Timestamp.now(),
        ...(n.trim() ? { note: n.trim() } : {}),
      };
      await updateDoc(doc(db, 'orders', order.id), {
        orderStatus: nextStatus,
        stockState:
          nextStatus === 'delivered'
            ? 'committed'
            : nextStatus === 'cancelled' || nextStatus === 'rejected'
              ? 'released'
              : order.stockState,
        statusHistory: [...(order.statusHistory ?? []), entry],
        updatedAt: serverTimestamp(),
      });

      if (nextStatus === 'cancelled' || nextStatus === 'rejected') {
        await restoreOrderStock(order);
      }

      try {
        await addDoc(collection(db, 'notifications'), {
          userId: order.userId,
          title: `Order ${ORDER_STATUS[nextStatus].label.toLowerCase()}`,
          body: `Your order ${order.orderId} is now ${ORDER_STATUS[nextStatus].label.toLowerCase()}.${n.trim() ? ` (${n.trim()})` : ''}`,
          orderId: order.id,
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Ignore non-critical notification failure
      }
      setTarget('');
    }, `Order marked ${ORDER_STATUS[nextStatus].label.toLowerCase()}`);
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    await wrap(async () => {
      await addDoc(collection(db, 'orders', order.id, 'internalNotes'), {
        text: note.trim(),
        by: adminName,
        createdAt: serverTimestamp(),
      });
      setNote('');
    }, 'Note added');
  };

  return (
    <div className="space-y-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
        <div>
          <DialogTitle className="text-2xl">{order.orderId}</DialogTitle>
          <p className="mt-1 text-xs text-muted-foreground">Placed on {formatDate(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.orderStatus} />
          <PaymentBadge status={order.paymentStatus} />
        </div>
      </div>

      <div className="rounded-panel border border-border bg-secondary p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold">bKash Advance: {formatBDT(order.advanceAmount)}</p>
            <p className="text-muted-foreground">
              TrxID: <strong className="font-mono uppercase text-foreground">{order.transactionId}</strong>
            </p>
          </div>
          {order.paymentStatus === 'pending_verification' && (
            <div className="flex gap-2">
              <Button size="sm" loading={busy} onClick={() => verify('verify')}>
                <Check className="h-4 w-4" /> Verify payment
              </Button>
              <Button size="sm" variant="outline" loading={busy} onClick={() => verify('reject')}>
                <X className="h-4 w-4" /> Reject
              </Button>
            </div>
          )}
        </div>
      </div>

      {next.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-panel border border-border p-4">
          <span className="text-sm font-semibold">Move status to:</span>
          <Select className="h-9 w-52 text-sm" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">Select next status</option>
            {next.map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS[st].label}
              </option>
            ))}
          </Select>
          <Button size="sm" disabled={!target} loading={busy} onClick={() => changeStatus(target)}>
            Update status
          </Button>
        </div>
      )}

      <div className="grid gap-4 text-sm sm:grid-cols-2">
        <div className="rounded-panel border border-border p-4">
          <h3 className="mb-1.5 font-bold">Customer</h3>
          <p>{order.customerDetails.fullName}</p>
          <p>{order.customerDetails.phone}</p>
          <p className="text-muted-foreground">{order.customerDetails.email}</p>
        </div>
        <div className="rounded-panel border border-border p-4">
          <h3 className="mb-1.5 font-bold">Delivery ({ZONE_LABEL[order.deliveryZone]})</h3>
          <p>
            {order.deliveryAddress.house}, {order.deliveryAddress.road}
          </p>
          <p>
            {order.deliveryAddress.thana}, {order.deliveryAddress.district}, {order.deliveryAddress.division}
          </p>
          {order.deliveryAddress.instructions && (
            <p className="mt-1 text-xs text-muted-foreground">Note: {order.deliveryAddress.instructions}</p>
          )}
        </div>
      </div>

      <div className="rounded-panel border border-border p-4">
        <OrderLines items={order.items} />
      </div>
      <div className="rounded-panel bg-secondary p-4">
        <Totals
          subtotal={order.subtotal}
          delivery={order.deliveryCharge}
          total={order.total}
          advance={order.advanceAmount}
          remaining={order.remainingAmount}
        />
      </div>

      <div>
        <h3 className="mb-3 text-sm font-bold">Status timeline</h3>
        <Timeline order={order} />
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <h3 className="text-sm font-bold">Internal notes</h3>
        <form onSubmit={addNote} className="flex gap-2">
          <Textarea rows={2} placeholder="Add a private note..." value={note} onChange={(e) => setNote(e.target.value)} />
          <Button type="submit" size="sm" loading={busy} className="self-end">
            Save
          </Button>
        </form>
        {notes.data.length > 0 && (
          <ul className="space-y-2 text-sm">
            {notes.data.map((n) => (
              <li key={n.id} className="rounded-lg bg-secondary p-3">
                <p>{n.text}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {n.by} · {formatDate(n.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function Orders() {
  const { data: orders, loading, error } = useCollection<Order>(
    query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200)),
    []
  );
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== 'all' && o.orderStatus !== status) return false;
      if (!term) return true;
      return (
        o.orderId.toLowerCase().includes(term) ||
        o.customerDetails.fullName.toLowerCase().includes(term) ||
        o.customerDetails.phone.toLowerCase().includes(term) ||
        o.transactionId.toLowerCase().includes(term)
      );
    });
  }, [orders, q, status]);

  const activeOrder = useMemo(() => (selectedId ? orders.find((o) => o.id === selectedId) : undefined), [orders, selectedId]);

  return (
    <div className="space-y-6">
      <PageHeading title="Orders" description="Verify bKash advance payments and update order status." />
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-10"
            placeholder="Search by order ID, name, phone, or TrxID..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select className="w-56" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses ({orders.length})</option>
          {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS[st].label}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <Skeleton className="h-72" />
      ) : error ? (
        <ErrorState message={error} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No orders found" description="Orders placed by customers will appear here." />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Customer</Th>
              <Th>Items</Th>
              <Th>Total</Th>
              <Th>bKash TrxID</Th>
              <Th>Payment</Th>
              <Th>Status</Th>
              <Th className="text-right">Action</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-secondary/50">
                <Td>
                  <p className="font-semibold">{o.orderId}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(o.createdAt)}</p>
                </Td>
                <Td>
                  <p className="font-medium">{o.customerDetails.fullName}</p>
                  <p className="text-xs text-muted-foreground">{o.customerDetails.phone}</p>
                </Td>
                <Td>{o.items.reduce((a, i) => a + i.quantity, 0)} jersey(s)</Td>
                <Td className="font-semibold tabular-nums">{formatBDT(o.total)}</Td>
                <Td className="font-mono text-xs uppercase">{o.transactionId}</Td>
                <Td>
                  <PaymentBadge status={o.paymentStatus} />
                </Td>
                <Td>
                  <StatusBadge status={o.orderStatus} />
                </Td>
                <Td className="text-right">
                  <Button size="sm" variant="outline" onClick={() => setSelectedId(o.id)}>
                    Manage
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Dialog open={!!activeOrder} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto p-0">
          {activeOrder && <OrderPanel order={activeOrder} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}