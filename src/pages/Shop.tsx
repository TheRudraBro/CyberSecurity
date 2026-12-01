import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/form';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { EmptyState, ErrorState } from '@/components/ui/misc';
import { FilterPanel } from '@/components/shop/FilterPanel';
import { ProductGrid } from '@/components/shop/ProductCard';
import { NotFound } from '@/components/layout/Layout';
import { useCatalogStore } from '@/store/catalog';
import { activeFilterCount, applyFilters, EMPTY_FILTERS, matchesCategory, parseFilters, SORTS, toParams } from '@/lib/filters';
import { cn } from '@/lib/utils';

const PAGE = 12;

function Listing({ title, description, categoryId }: { title: string; description?: string; categoryId?: string }) {
  const { products, settings, ready, error } = useCatalogStore();
  const [sp, setSp] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const filters = parseFilters(sp);
  const isCategory = Boolean(categoryId);

  const scope = useMemo(
    () => (categoryId ? products.filter((p) => matchesCategory(p, categoryId)) : products),
    [products, categoryId]
  );

  const results = useMemo(
    () =>
      isCategory
        ? applyFilters(scope, { ...EMPTY_FILTERS, sort: filters.sort }, settings)
        : applyFilters(scope, filters, settings),
    [scope, sp, settings, isCategory, filters.sort] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const setFilters = (f: typeof filters) => {
    setShown(PAGE);
    setSp(toParams(f), { replace: true });
  };
  const n = isCategory ? 0 : activeFilterCount(filters);

  const panel = !isCategory ? <FilterPanel scope={scope} filters={filters} onChange={setFilters} showCategory /> : null;

  return (
    <div className="container-x py-8 lg:py-12">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link> / <Link to="/shop" className="hover:text-foreground">Shop</Link>
        {isCategory && <> / <span className="text-foreground">{title}</span></>}
      </nav>
      <div className="mb-8">
        <h1 className="display text-4xl sm:text-6xl">{title}</h1>
        {description && <p className="mt-3 max-w-xl text-muted-foreground">{description}</p>}
      </div>
      <div className={cn('grid gap-10', !isCategory && 'lg:grid-cols-[250px_1fr]')}>
        {!isCategory && (
          <aside className="hidden lg:block">
            <div className="sticky top-32 max-h-[calc(100vh-9rem)] overflow-y-auto pr-3">{panel}</div>
          </aside>
        )}
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {ready ? `${results.length} jersey${results.length === 1 ? '' : 's'}` : 'Loading jerseys'}
            </p>
            <div className="flex items-center gap-2">
              {!isCategory && (
                <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setOpen(true)}>
                  <SlidersHorizontal className="h-4 w-4" />Filters{n > 0 && ` (${n})`}
                </Button>
              )}
              <label className="sr-only" htmlFor="sort">Sort by</label>
              <Select
                id="sort"
                className="h-9 w-52 rounded-full text-sm"
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
              >
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
            </div>
          </div>
          {error ? <ErrorState message={error} /> : (
            <>
              <ProductGrid
                products={results.slice(0, shown)}
                loading={!ready}
                cols={isCategory ? undefined : 'xl:grid-cols-3'}
                empty={
                  <EmptyState
                    icon={SearchX}
                    title={isCategory ? 'No jerseys in this category yet' : 'No jerseys match these filters'}
                    description={isCategory ? 'Check back soon or browse all available jerseys.' : 'Try removing a filter or widening the price range.'}
                    action={
                      isCategory
                        ? <Link to="/shop" className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">Browse all jerseys</Link>
                        : <Button onClick={() => setFilters({ ...EMPTY_FILTERS })}>Clear filters</Button>
                    }
                  />
                }
              />
              {results.length > shown && (
                <div className="mt-12 flex justify-center">
                  <Button variant="outline" size="lg" onClick={() => setShown((s) => s + PAGE)}>
                    Show more ({results.length - shown} left)
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {!isCategory && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent side="bottom" className="p-5">
            <DialogTitle className="sr-only">Filters</DialogTitle>
            {panel}
            <div className="sticky bottom-0 -mx-5 mt-4 border-t border-border bg-background p-4">
              <Button className="w-full" size="lg" onClick={() => setOpen(false)}>Show {results.length} jerseys</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

export default function Shop() {
  return <Listing title="All jerseys" description="National teams, clubs, player editions, fan editions and retro shirts." />;
}

export function CategoryPage() {
  const { slug } = useParams();
  const { categories, ready } = useCatalogStore();
  const cat = categories.find((c) => (c.slug || c.id) === slug);
  if (ready && !cat) return <NotFound />;
  return <Listing key={cat?.id ?? 'loading'} title={cat?.name ?? 'Loading'} description={cat?.description} categoryId={cat?.id ?? '__loading__'} />;
}