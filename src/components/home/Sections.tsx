import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, doc, limit, orderBy, query, setDoc, serverTimestamp, where } from 'firebase/firestore';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { Skeleton, Stars } from '@/components/ui/misc';
import { ProductGrid, ProductCard } from '@/components/shop/ProductCard';
import { SafeImg } from '@/components/common/SafeImg';
import { useCatalogStore } from '@/store/catalog';
import { useCollection } from '@/hooks/useCollection';
import { db } from '@/lib/firebase';
import { sortProducts } from '@/lib/filters';
import { cn, errMessage } from '@/lib/utils';
import type { Product, Review } from '@/lib/types';

export function SectionHead({ title, description, to, cta = 'View all' }: { title: string; description?: string; to?: string; cta?: string }) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        <h2 className="display text-3xl sm:text-4xl">{title}</h2>
        {description && <p className="mt-2 max-w-lg text-muted-foreground">{description}</p>}
      </div>
      {to && <Link to={to} className="shrink-0 text-sm font-semibold underline underline-offset-4">{cta}</Link>}
    </div>
  );
}

export function CategoryGrid() {
  const { categories, ready } = useCatalogStore();
  return (
    <section className="container-x py-12">
      <SectionHead title="Shop by category" description="Six ways into the collection, from match-spec shirts to throwbacks." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!ready ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[4/3] rounded-panel" />) : categories.slice(0, 6).map((c) => (
          <Link key={c.id} to={`/category/${c.slug || c.id}`} className="group relative block overflow-hidden rounded-panel bg-secondary">
            <SafeImg src={c.image} alt="" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/70 to-transparent p-5 pt-16 text-white">
              <div>
                <h3 className="display text-2xl">{c.name}</h3>
                <p className="mt-1 max-w-[16rem] text-sm text-white/80">{c.description}</p>
              </div>
              <span className="shrink-0 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground">Explore collection</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Rail({ title, description, products, to, loading, scroll }: { title: string; description?: string; products: Product[]; to: string; loading?: boolean; scroll?: boolean }) {
  if (!loading && !products.length) return null;
  return (
    <section className="container-x py-10">
      <SectionHead title={title} description={description} to={to} />
      {scroll && !loading ? (
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 no-scrollbar sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          {products.map((p) => <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[30%] lg:w-[23.5%]"><ProductCard product={p} /></div>)}
        </div>
      ) : <ProductGrid products={products} loading={loading} />}
    </section>
  );
}

export function Collections() {
  const { products, settings, ready } = useCatalogStore();
  const sets = useMemo(() => {
    const nonRetro = products.filter((p) => p.edition !== 'retro');
    const by = (list: Product[], n: number) => sortProducts(list, 'popular', settings).slice(0, n);
    return {
      best: by(products.filter((p) => p.isBestSeller), 4),
      fresh: sortProducts(products, 'newest', settings).slice(0, 8),
      trending: by(products.filter((p) => p.isTrending), 4),
      national: by(nonRetro.filter((p) => p.entityType === 'national'), 4),
      club: by(nonRetro.filter((p) => p.entityType === 'club'), 4),
      retro: by(products.filter((p) => p.edition === 'retro'), 4),
    };
  }, [products, settings]);
  return (
    <>
      <Rail title="Best sellers" description="The shirts our customers keep coming back for." products={sets.best} to="/shop?sort=popular" loading={!ready} />
      <Rail title="New arrivals" description="Fresh in the store." products={sets.fresh} to="/shop?sort=newest" scroll loading={!ready} />
      <Rail title="Trending jerseys" products={sets.trending} to="/shop?sort=popular" loading={!ready} />
      <Rail title="National team collection" products={sets.national} to="/category/national-kit" loading={!ready} />
      <Rail title="Club collection" products={sets.club} to="/category/club-kit" loading={!ready} />
      <Rail title="Retro collection" description="Heritage collars and classic cuts." products={sets.retro} to="/shop?edition=retro" loading={!ready} />
    </>
  );
}

export function TeamWall() {
  const products = useCatalogStore((s) => s.products);
  const teams = useMemo(() => {
    const m = new Map<string, { n: number; kind: 'club' | 'team' }>();
    products.forEach((p) => m.set(p.clubOrCountry, { n: (m.get(p.clubOrCountry)?.n ?? 0) + 1, kind: p.entityType === 'club' ? 'club' : 'team' }));
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n);
  }, [products]);
  if (!teams.length) return null;
  return (
    <section className="container-x py-12">
      <SectionHead title="Clubs and nations" description="Jump straight to your side." />
      <ul className="flex flex-wrap gap-x-6 gap-y-2 border-y border-border py-8">
        {teams.map(([name, { n, kind }]) => (
          <li key={name}>
            <Link to={`/shop?${kind}=${encodeURIComponent(name)}`} className="display group inline-flex items-start gap-1 text-3xl transition-colors hover:text-muted-foreground sm:text-5xl">
              {name}<sup className="mt-1 text-xs font-semibold text-muted-foreground">{n}</sup>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PromoBanners() {
  const banners = useCatalogStore((s) => s.settings.banners);
  if (!banners.length) return null;
  return (
    <section className="container-x grid gap-4 py-10 md:grid-cols-2">
      {banners.slice(0, 4).map((b) => (
        <Link key={b.id} to={b.link || '/shop'} className="group relative flex min-h-[280px] overflow-hidden rounded-panel bg-secondary">
          <SafeImg src={b.image} alt="" className="absolute inset-0 h-full w-full object-cover object-right" />
          <div className="relative flex max-w-[58%] flex-col items-start justify-end p-6 text-[#111] sm:p-8">
            <h3 className="display text-3xl sm:text-4xl">{b.title}</h3>
            <p className="mt-2 text-sm text-[#333]">{b.subtitle}</p>
            <span className={cn(buttonVariants({ size: 'sm' }), 'mt-5 bg-[#111] text-white group-hover:bg-[#333]')}>{b.cta || 'Shop now'}</span>
          </div>
        </Link>
      ))}
    </section>
  );
}

export function HomeReviews() {
  const { data, loading } = useCollection<Review>(query(collection(db, 'reviews'), where('isPublished', '==', true), orderBy('createdAt', 'desc'), limit(6)), []);
  if (!loading && !data.length) return null;
  return (
    <section className="container-x py-12">
      <SectionHead title="What customers say" />
      <div className="grid gap-x-10 gap-y-10 md:grid-cols-3">
        {loading ? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-40" />) : data.slice(0, 6).map((r) => (
          <figure key={r.id} className="border-t-2 border-foreground pt-5">
            <Stars value={r.rating} />
            <blockquote className="mt-3 text-[17px] leading-relaxed">{r.reviewText}</blockquote>
            <figcaption className="mt-4 text-sm"><span className="font-semibold">{r.customerName}</span><span className="block text-muted-foreground">on {r.productName}</span></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.string().trim().toLowerCase().email().safeParse(email);
    if (!parsed.success) { toast.error('Enter a valid email address.'); return; }
    setBusy(true);
    try {
      await setDoc(doc(db, 'newsletter', parsed.data), { email: parsed.data, createdAt: serverTimestamp() });
      toast.success('You are on the list.'); setEmail('');
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'permission-denied') toast.success('You are already subscribed.'); else toast.error(errMessage(err));
    } finally { setBusy(false); }
  };
  return (
    <section className="container-x py-12">
      <div className="grid items-center gap-8 rounded-panel bg-foreground p-8 text-background md:grid-cols-2 md:p-14">
        <div>
          <h2 className="display text-3xl sm:text-5xl">First to know when new kits land.</h2>
          <p className="mt-3 max-w-md text-background/70">One email when a new season drops or a retro shirt restocks. Nothing else.</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row" noValidate>
          <Input type="email" aria-label="Email address" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 flex-1 rounded-full border-background/25 bg-background/10 px-5 text-background placeholder:text-background/50" />
          <Button type="submit" variant="accent" size="lg" loading={busy}>Subscribe</Button>
        </form>
      </div>
    </section>
  );
}
