import { Check, X } from 'lucide-react';
import { ORDER_STATUS, PAYMENT_STATUS, TIMELINE, SLEEVE_LABEL, EDITION_LABEL } from '@/lib/constants';
import { cn, formatBDT, formatDate } from '@/lib/utils';
import { SafeImg } from '@/components/common/SafeImg';
import type { Order, OrderLine, OrderStatus, PaymentStatus } from '@/lib/types';

export const StatusBadge = ({ status }: { status: OrderStatus }) => (
  <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold', ORDER_STATUS[status]?.tone)}>{ORDER_STATUS[status]?.label ?? status}</span>
);
export const PaymentBadge = ({ status }: { status: PaymentStatus }) => (
  <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold', PAYMENT_STATUS[status]?.tone)}>{PAYMENT_STATUS[status]?.label ?? status}</span>
);

export function OrderLines({ items }: { items: OrderLine[] }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((l, i) => (
        <li key={i} className="flex gap-4 py-4 first:pt-0 last:pb-0">
          <SafeImg src={l.image} alt="" className="h-24 w-20 shrink-0 rounded-media bg-secondary object-cover" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold">{l.name}</p>
            <p className="mt-0.5 text-muted-foreground">{EDITION_LABEL[l.edition]}, {SLEEVE_LABEL[l.sleeve]}, size {l.size}</p>
            {l.nameNumberLabel && <p className="text-muted-foreground">Print: <span className="font-medium text-foreground">{l.nameNumberLabel}</span> ({formatBDT(l.nameNumberPrice)})</p>}
            {l.patches.length > 0 && <p className="text-muted-foreground">Patches: {l.patches.map((p) => p.name.replace(' Patch', '')).join(', ')}</p>}
            <p className="mt-1 text-muted-foreground">{formatBDT(l.unitPrice)} x {l.quantity}</p>
          </div>
          <p className="text-sm font-semibold tabular-nums">{formatBDT(l.lineTotal)}</p>
        </li>
      ))}
    </ul>
  );
}

export function Totals({ subtotal, delivery, advance, remaining, total, deliveryLabel }: { subtotal: number; delivery: number; advance: number; remaining: number; total: number; deliveryLabel?: string }) {
  const row = (k: string, v: string, bold = false) => <div className={cn('flex justify-between gap-4 py-1.5', bold && 'text-base font-bold')}><dt className={bold ? '' : 'text-muted-foreground'}>{k}</dt><dd className="tabular-nums">{v}</dd></div>;
  return (
    <dl className="text-sm">
      {row('Product subtotal', formatBDT(subtotal))}
      {row(deliveryLabel ? `Delivery (${deliveryLabel})` : 'Delivery charge', formatBDT(delivery))}
      <div className="my-1 border-t border-border" />
      {row('Total order amount', formatBDT(total), true)}
      {row('Advance payment (bKash)', `- ${formatBDT(advance)}`)}
      <div className="mt-1 flex justify-between gap-4 rounded-lg bg-accent px-3 py-2.5 font-bold text-accent-foreground"><dt>Remaining to pay on delivery</dt><dd className="tabular-nums">{formatBDT(remaining)}</dd></div>
    </dl>
  );
}

export function Timeline({ order }: { order: Pick<Order, 'orderStatus' | 'statusHistory'> }) {
  if (order.orderStatus === 'cancelled' || order.orderStatus === 'rejected') {
    const h = [...(order.statusHistory ?? [])].reverse().find((x) => x.status === order.orderStatus);
    return (
      <div className="flex items-start gap-3 rounded-panel border border-danger/30 bg-danger/5 p-4 text-sm">
        <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-danger text-white"><X className="h-3.5 w-3.5" /></span>
        <div><p className="font-semibold">Order {order.orderStatus}</p>{h && <p className="text-muted-foreground">{formatDate(h.at, true)}{h.note ? `. ${h.note}` : ''}</p>}</div>
      </div>
    );
  }
  const idx = TIMELINE.indexOf(order.orderStatus);
  return (
    <ol className="space-y-0">
      {TIMELINE.map((s, i) => {
        const done = i <= idx;
        const at = order.statusHistory?.find((h) => h.status === s)?.at;
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
            {i < TIMELINE.length - 1 && <span className={cn('absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5', i < idx ? 'bg-foreground' : 'bg-border')} aria-hidden />}
            <span className={cn('relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2', done ? 'border-foreground bg-foreground text-background' : 'border-border bg-background')}>{done && <Check className="h-3.5 w-3.5" />}</span>
            <div className="-mt-0.5"><p className={cn('text-sm font-semibold', !done && 'text-muted-foreground')}>{ORDER_STATUS[s].label}{i === idx && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">Current</span>}</p>{at && <p className="text-xs text-muted-foreground">{formatDate(at, true)}</p>}</div>
          </li>
        );
      })}
    </ol>
  );
}
