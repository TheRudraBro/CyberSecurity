import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton, Stars } from '@/components/ui/misc';
import { ProductGrid, ProductCard } from '@/components/shop/ProductCard';
import { SafeImg } from '@/components/common/SafeImg';
import { useCatalogStore } from '@/store/catalog';
import { STORE_REVIEWS } from '@/data/storeData';
import { sortProducts } from '@/lib/filters';
import { cn } from '@/lib/utils';
import type { Product } from '@/lib/types';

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
  if (ready && !categories.length) return null;
  return (
    <section className="container-x py-12">
      <SectionHead title="Shop by category" description="Six ways into the collection, from match-spec shirts to throwbacks." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!ready ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[4/3] rounded-panel" />) : categories.slice(0, 6).map((c) => (
          <Link key={c.id} to={`/category/${c.slug || c.id}`} className="group relative block overflow-hidden rounded-panel bg-secondary">
            <SafeImg src={c.image || '/brand/placeholder.svg'} alt={c.name} className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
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
  return null;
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
  const reviews = STORE_REVIEWS.filter((r) => r.isPublished);
  if (!reviews.length) return null;
  return (
    <section className="container-x py-12">
      <SectionHead title="What customers say" />
      <div className="grid gap-x-10 gap-y-10 md:grid-cols-3">
        {reviews.slice(0, 6).map((r) => (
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
  return null;
}