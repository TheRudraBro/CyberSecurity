import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SearchX, UserRound } from 'lucide-react';
import { ProductGrid } from '@/components/shop/ProductCard';
import { SearchBar } from '@/components/layout/SearchBar';
import { Badge, EmptyState } from '@/components/ui/misc';
import { buttonVariants } from '@/components/ui/button';
import { useCatalogStore } from '@/store/catalog';
import { closestTeams, search } from '@/lib/search';
import { sortProducts } from '@/lib/filters';
import { formatBDT } from '@/lib/utils';

export default function SearchPage() {
  const [sp] = useSearchParams();
  const q = (sp.get('q') ?? '').trim();
  const { products, players, categories, settings, ready } = useCatalogStore();
  const res = useMemo(() => search(products, players, q, Object.fromEntries(categories.map((c) => [c.id, c.name]))), [products, players, categories, q]);
  const suggestions = useMemo(() => closestTeams(products, q), [products, q]);
  const trending = useMemo(() => sortProducts(products.filter((p) => p.isTrending || p.isBestSeller), 'popular', settings).slice(0, 4), [products, settings]);
  const none = ready && q && res.products.length === 0;

  return (
    <div className="container-x py-8 lg:py-12">
      <h1 className="display text-4xl sm:text-5xl">{q ? <>Results for &ldquo;{q}&rdquo;</> : 'Search jerseys'}</h1>
      <SearchBar className="mt-6 max-w-xl md:hidden" />
      {q && ready && !none && <p className="mt-3 text-muted-foreground" aria-live="polite">{res.partial ? `No exact match. Showing ${res.products.length} close result${res.products.length === 1 ? '' : 's'}.` : `${res.products.length} jersey${res.products.length === 1 ? '' : 's'} found.`}</p>}

      {res.players.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2 rounded-panel bg-secondary p-4 text-sm">
          <UserRound className="h-4 w-4" />
          <span>Add {res.players.map((p) => `${p.playerName} ${p.playerNumber}`).join(', ')} to any jersey for {formatBDT(res.players[0].price)} while customizing.</span>
        </div>
      )}

      <div className="mt-8">
        {!q ? (
          <>
            <p className="mb-6 text-muted-foreground">Try a club, a country, a season, or a name and number.</p>
            <ProductGrid products={trending} loading={!ready} />
          </>
        ) : none ? (
          <div className="space-y-12">
            <EmptyState icon={SearchX} title={`Nothing found for "${q}"`} description="Check the spelling, or try fewer words, like just the club or country."
              action={<Link to="/shop" className={buttonVariants()}>Browse all jerseys</Link>} />
            <section>
              <h2 className="mb-4 text-lg font-bold">Did you mean</h2>
              <div className="flex flex-wrap gap-2">{suggestions.map((t) => <Link key={t} to={`/search?q=${encodeURIComponent(t)}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>{t}</Link>)}</div>
            </section>
            <section>
              <h2 className="mb-4 text-lg font-bold">Browse by category</h2>
              <div className="flex flex-wrap gap-2">{categories.map((c) => <Link key={c.id} to={`/category/${c.slug || c.id}`}><Badge className="px-4 py-2 text-sm hover:bg-border">{c.name}</Badge></Link>)}</div>
            </section>
            <section>
              <h2 className="display mb-6 text-2xl">Popular right now</h2>
              <ProductGrid products={trending} />
            </section>
          </div>
        ) : <ProductGrid products={res.products} loading={!ready} />}
      </div>
    </div>
  );
}
