import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Minus, Pencil, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/misc';
import { SafeImg } from '@/components/common/SafeImg';
import { useCartStore } from '@/store/cart';
import { useCatalogStore } from '@/store/catalog';
import { useUIStore } from '@/store/ui';
import { priceCartItem, nameNumberInfo } from '@/lib/pricing';
import { EDITION_LABEL, SLEEVE_LABEL } from '@/lib/constants';
import { errMessage, formatBDT } from '@/lib/utils';
import type { CartItem } from '@/lib/types';

export function useCartPricing() {
  const items = useCartStore((s) => s.items);
  const { products, patches, players, settings } = useCatalogStore();
  return useMemo(() => {
    const lines = items.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      const bd = priceCartItem(item, product, settings, players, patches);
      const stock = product?.sizesAndStock?.[item.size];
      const sameQty = items.filter((x) => x.productId === item.productId && x.size === item.size).reduce((a, x) => a + x.quantity, 0);
      let issue: string | null = null;
      if (!product || !product.isActive) issue = 'No longer available';
      else if (!bd) issue = 'This sleeve is no longer offered';
      else if (!bd.valid) issue = 'A selected print or patch is no longer available';
      else if (stock === undefined) issue = `Size ${item.size} is no longer offered`;
      else if (stock <= 0) issue = `Size ${item.size} is sold out`;
      else if (sameQty > stock) issue = `Only ${stock} left in size ${item.size}`;
      return { item, product, unit: bd?.unit ?? 0, total: (bd?.unit ?? 0) * item.quantity, issue };
    });
    return { lines, subtotal: lines.reduce((a, l) => a + l.total, 0), hasIssue: lines.some((l) => l.issue) };
  }, [items, products, patches, players, settings]);
}

function Line({ item, issue, unit, total }: { item: CartItem; issue: string | null; unit: number; total: number }) {
  const { setQty, remove } = useCartStore();
  const open = useUIStore((s) => s.openCustomize);
  const { patches, players, settings } = useCatalogStore();
  const nn = nameNumberInfo(item.nameNumber, players, settings);
  const names = item.patchIds.map((id) => patches.find((p) => p.id === id)?.name).filter(Boolean) as string[];
  const act = (fn: () => Promise<void>) => fn().catch((e) => toast.error(errMessage(e)));
  return (
    <li className="flex gap-4 py-6 first:pt-0 sm:gap-6">
      <Link to={`/product/${item.slug}`} className="shrink-0"><SafeImg src={item.image} alt="" className="h-32 w-24 rounded-media bg-secondary object-cover sm:h-40 sm:w-32" /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/product/${item.slug}`} className="font-semibold hover:underline">{item.name}</Link>
            <dl className="mt-1.5 space-y-0.5 text-sm text-muted-foreground">
              <div>{EDITION_LABEL[item.edition]}, {SLEEVE_LABEL[item.sleeve]}, size {item.size}</div>
              <div>Name and number: {nn.label ? <span className="font-medium text-foreground">{nn.label}</span> : 'None'}</div>
              {names.length > 0 && <div>Patches: {names.join(', ')}</div>}
            </dl>
          </div>
          <p className="shrink-0 font-semibold tabular-nums">{formatBDT(total)}</p>
        </div>
        {issue && <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm font-medium text-danger"><AlertTriangle className="h-4 w-4" />{issue}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center rounded-full border border-border">
              <button aria-label="Decrease quantity" disabled={item.quantity <= 1} onClick={() => act(() => setQty(item.lineId, item.quantity - 1))} className="flex h-9 w-9 items-center justify-center disabled:opacity-40"><Minus className="h-4 w-4" /></button>
              <output className="w-7 text-center text-sm font-semibold tabular-nums">{item.quantity}</output>
              <button aria-label="Increase quantity" disabled={item.quantity >= 10} onClick={() => act(() => setQty(item.lineId, item.quantity + 1))} className="flex h-9 w-9 items-center justify-center disabled:opacity-40"><Plus className="h-4 w-4" /></button>
            </div>
            <span className="text-sm text-muted-foreground">{formatBDT(unit)} each</span>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => open(item.productId, item.lineId)}><Pencil className="h-4 w-4" />Edit</Button>
            <Button variant="ghost" size="sm" onClick={() => act(async () => { await remove(item.lineId); toast.success('Removed from cart'); })}><Trash2 className="h-4 w-4" />Remove</Button>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function CartPage() {
  const { ready, items } = useCartStore();
  const { ready: catReady, settings } = useCatalogStore();
  const { lines, subtotal, hasIssue } = useCartPricing();
  const nav = useNavigate();

  if (!ready || !catReady) return <div className="container-x space-y-4 py-12"><Skeleton className="h-12 w-60" /><Skeleton className="h-48" /><Skeleton className="h-48" /></div>;
  if (!items.length) {
    return <div className="container-x py-16"><EmptyState icon={ShoppingBag} title="Your cart is empty" description="Pick a jersey, choose your size and make it yours." action={<Link to="/shop" className={buttonVariants({ size: 'lg' })}>Start shopping</Link>} /></div>;
  }
  return (
    <div className="container-x py-8 lg:py-12">
      <h1 className="display text-4xl sm:text-5xl">Your cart</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-border">{lines.map((l) => <Line key={l.item.lineId} item={l.item} issue={l.issue} unit={l.unit} total={l.total} />)}</ul>
        <aside className="h-fit rounded-panel bg-secondary p-6 lg:sticky lg:top-32">
          <h2 className="text-lg font-bold">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal ({items.reduce((a, i) => a + i.quantity, 0)} items)</dt><dd className="font-semibold tabular-nums">{formatBDT(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd className="text-muted-foreground">Calculated at checkout</dd></div>
          </dl>
          <p className="mt-4 rounded-lg bg-background p-3 text-xs text-muted-foreground">You pay {formatBDT(settings.advancePayment)} in advance by bKash. The rest is due on delivery.</p>
          {hasIssue && <p role="alert" className="mt-4 text-sm font-medium text-danger">Fix the highlighted items to continue.</p>}
          <Button size="lg" className="mt-5 w-full" disabled={hasIssue} onClick={() => nav('/checkout')}>Proceed to checkout</Button>
          <Link to="/shop" className="mt-3 block text-center text-sm font-medium underline underline-offset-4">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
