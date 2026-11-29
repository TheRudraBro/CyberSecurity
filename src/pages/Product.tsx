import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BadgeCheck, Truck, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, PriceTag, Skeleton, Stars } from '@/components/ui/misc';
import { ProductCard, WishlistButton } from '@/components/shop/ProductCard';
import { ReviewSection } from '@/components/shop/ReviewSection';
import { SafeImg } from '@/components/common/SafeImg';
import { NotFound } from '@/components/layout/Layout';
import { useCatalogStore } from '@/store/catalog';
import { useUIStore } from '@/store/ui';
import { fromPrice } from '@/lib/pricing';
import { orderedSizes, totalStock } from '@/lib/filters';
import { EDITION_LABEL, KIT_LABEL, SLEEVE_LABEL } from '@/lib/constants';
import { cn, formatBDT, pct } from '@/lib/utils';

export default function ProductPage() {
  const { slug } = useParams();
  const { products, categories, settings, ready } = useCatalogStore();
  const open = useUIStore((s) => s.openCustomize);
  const [img, setImg] = useState(0);
  const p = products.find((x) => x.slug === slug);

  if (!ready) return <div className="container-x grid gap-10 py-12 md:grid-cols-2"><Skeleton className="aspect-[5/6]" /><div className="space-y-4"><Skeleton className="h-6 w-32" /><Skeleton className="h-12 w-3/4" /><Skeleton className="h-8 w-40" /><Skeleton className="h-40" /></div></div>;
  if (!p) return <NotFound />;

  const cat = categories.find((c) => c.id === p.categoryId);
  const { list, price } = fromPrice(p, settings);
  const off = pct(list, price);
  const stock = totalStock(p);
  const related = products.filter((x) => x.id !== p.id && (x.clubOrCountry === p.clubOrCountry || x.categoryId === p.categoryId)).slice(0, 4);
  const details: [string, string][] = [
    [p.entityType === 'national' ? 'National team' : 'Club', p.clubOrCountry], ['Season', p.season], ['Kit', `${KIT_LABEL[p.kitType]} kit`],
    ['Edition', EDITION_LABEL[p.edition]], ['Sleeves', p.sleeveOptions.map((s) => SLEEVE_LABEL[s]).join(' or ')], ['Sizes', orderedSizes(p, settings).join(', ')],
  ];

  return (
    <div className="container-x py-8 lg:py-12">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted-foreground"><Link to="/" className="hover:text-foreground">Home</Link> / <Link to="/shop" className="hover:text-foreground">Shop</Link>{cat && <> / <Link to={`/category/${cat.slug || cat.id}`} className="hover:text-foreground">{cat.name}</Link></>} / <span className="text-foreground">{p.name}</span></nav>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="grid gap-3 sm:grid-cols-[80px_1fr]">
          <div className="order-2 flex gap-2 overflow-x-auto sm:order-1 sm:flex-col">
            {p.images.map((src, i) => (
              <button key={src} aria-label={`Show image ${i + 1}`} aria-current={i === img} onClick={() => setImg(i)} className={cn('h-24 w-20 shrink-0 overflow-hidden rounded-media border-2 bg-secondary', i === img ? 'border-foreground' : 'border-transparent')}><SafeImg src={src} className="h-full w-full object-cover" /></button>
            ))}
          </div>
          <div className="relative order-1 aspect-[5/6] overflow-hidden rounded-media bg-secondary sm:order-2">
            <SafeImg src={p.images[img]} alt={p.name} loading="eager" className="h-full w-full object-cover" />
            {off > 0 && <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">-{off}%</span>}
          </div>
        </div>

        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="text-sm font-semibold text-muted-foreground">{p.clubOrCountry}</p>
          <h1 className="display mt-1 text-3xl sm:text-5xl">{p.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge>{EDITION_LABEL[p.edition]}</Badge><Badge>{KIT_LABEL[p.kitType]} kit</Badge><Badge>Season {p.season}</Badge>
            {p.isDemo && <Badge className="bg-accent/60">Demo listing</Badge>}
          </div>
          {(p.ratingCount ?? 0) > 0 && (
            <a href="#reviews" className="mt-4 inline-flex items-center gap-2 text-sm"><Stars value={p.ratingAvg ?? 0} /><span className="underline underline-offset-4">{(p.ratingAvg ?? 0).toFixed(1)} ({p.ratingCount} reviews)</span></a>
          )}
          <div className="mt-5 flex items-baseline gap-2"><PriceTag price={price} list={list} size="lg" />{p.sleeveOptions.length > 1 && <span className="text-sm text-muted-foreground">starting price, by sleeve</span>}</div>
          <p className="mt-5 max-w-prose leading-relaxed text-muted-foreground">{p.description}</p>
          <div className="mt-7 flex gap-3">
            <Button size="lg" className="flex-1" disabled={stock <= 0} onClick={() => open(p.id)}>{stock <= 0 ? 'Sold out' : 'Customize and add to cart'}</Button>
            <WishlistButton productId={p.id} className="!h-12 !w-12 border border-border" />
          </div>
          {stock > 0 && stock <= 10 && <p className="mt-3 text-sm font-medium text-warning">Low stock: {stock} left across all sizes.</p>}
          <ul className="mt-7 space-y-3 border-t border-border pt-6 text-sm">
            <li className="flex gap-3"><Wallet className="h-5 w-5 shrink-0" />Reserve with {formatBDT(settings.advancePayment)} by bKash. Pay the rest on delivery.</li>
            <li className="flex gap-3"><Truck className="h-5 w-5 shrink-0" />Delivery from {formatBDT(Math.min(...Object.values(settings.deliveryCharges)))} anywhere in Bangladesh.</li>
            <li className="flex gap-3"><BadgeCheck className="h-5 w-5 shrink-0" />Name, number and patches priced live as you customize.</li>
          </ul>
          <dl className="mt-7 divide-y divide-border border-y border-border text-sm">
            {details.map(([k, v]) => <div key={k} className="grid grid-cols-[130px_1fr] py-2.5"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
        </div>
      </div>

      <div className="mt-20"><ReviewSection product={p} /></div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="display mb-7 text-3xl">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}
    </div>
  );
}
