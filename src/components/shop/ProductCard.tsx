import { Heart } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PriceTag, Skeleton } from '@/components/ui/misc';
import { SafeImg } from '@/components/common/SafeImg';
import { fromPrice } from '@/lib/pricing';
import { totalStock } from '@/lib/filters';
import { EDITION_LABEL } from '@/lib/constants';
import { cn, errMessage, pct } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { useCatalogStore } from '@/store/catalog';
import { useUIStore } from '@/store/ui';
import { useWishlistStore } from '@/store/wishlist';
import type { Product } from '@/lib/types';

export function WishlistButton({ productId, className }: { productId: string; className?: string }) {
  const user = useAuthStore((s) => s.user);
  const { ids, toggle } = useWishlistStore();
  const nav = useNavigate();
  const loc = useLocation();
  const on = ids.includes(productId);
  return (
    <button
      aria-label={on ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={on}
      onClick={async (e) => {
        e.preventDefault(); e.stopPropagation();
        if (!user) { toast.info('Sign in to save jerseys to your wishlist.'); nav(`/login?redirect=${encodeURIComponent(loc.pathname + loc.search)}`); return; }
        try { const added = await toggle(productId); toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist'); } catch (err) { toast.error(errMessage(err)); }
      }}
      className={cn('flex h-9 w-9 items-center justify-center rounded-full bg-background/95 shadow-sm transition-transform hover:scale-105', className)}>
      <Heart className={cn('h-[18px] w-[18px]', on && 'fill-danger text-danger')} />
    </button>
  );
}

export function ProductCard({ product: p }: { product: Product }) {
  const settings = useCatalogStore((s) => s.settings);
  const open = useUIStore((s) => s.openCustomize);
  const { list, price } = fromPrice(p, settings);
  const off = pct(list, price);
  const soldOut = totalStock(p) <= 0;
  const sleeves = p.sleeveOptions.length > 1 ? 'Half / Full sleeve' : p.sleeveOptions[0] === 'full' ? 'Full sleeve' : 'Half sleeve';
  return (
    <article className="group flex min-w-0 flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-media bg-secondary">
        <Link to={`/product/${p.slug}`} aria-label={p.name} className="block h-full">
          <SafeImg src={p.images[0]} alt={p.name} className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300" />
          {p.images[1] && <SafeImg src={p.images[1]} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100" />}
        </Link>
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {off > 0 && <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">-{off}%</span>}
          {soldOut && <span className="rounded-full bg-foreground px-2.5 py-1 text-xs font-bold text-background">Sold out</span>}
        </div>
        <WishlistButton productId={p.id} className="absolute right-2.5 top-2.5" />
      </div>
      <div className="mt-3 flex-1">
        <p className="text-xs font-semibold text-muted-foreground">{p.clubOrCountry}</p>
        <Link to={`/product/${p.slug}`} className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug hover:underline">{p.name}</Link>
        <p className="mt-1 text-xs text-muted-foreground">Season {p.season}, {EDITION_LABEL[p.edition]}, {sleeves}</p>
        <PriceTag price={price} list={list} className="mt-2" />
        {p.sleeveOptions.length > 1 && <span className="ml-1 text-xs text-muted-foreground">from</span>}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-[auto_1fr] sm:gap-2">
        <Button variant="outline" size="sm" className="w-full" onClick={() => open(p.id)}>Quick view</Button>
        <Button size="sm" className="w-full" disabled={soldOut} onClick={() => open(p.id)}>{soldOut ? 'Sold out' : 'Add to cart'}</Button>
      </div>
    </article>
  );
}

export const ProductCardSkeleton = () => (
  <div><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-3 h-3 w-20" /><Skeleton className="mt-2 h-4 w-4/5" /><Skeleton className="mt-2 h-3 w-3/5" /><Skeleton className="mt-3 h-9 w-full rounded-full" /></div>
);

export function ProductGrid({ products, loading, cols = 'lg:grid-cols-4', empty }: { products: Product[]; loading?: boolean; cols?: string; empty?: React.ReactNode }) {
  const grid = `grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:gap-x-7 ${cols}`;
  if (loading) return <div className={grid}>{Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}</div>;
  if (!products.length) return <>{empty}</>;
  return <div className={grid}>{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>;
}