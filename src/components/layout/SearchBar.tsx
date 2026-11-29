import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Shirt, UserRound, X } from 'lucide-react';
import { useCatalogStore } from '@/store/catalog';
import { search } from '@/lib/search';
import { fromPrice } from '@/lib/pricing';
import { cn, formatBDT } from '@/lib/utils';

type Row = { key: string; label: string; sub?: string; img?: string; to: string; icon?: 'team' | 'player' };

export function SearchBar({ autoFocus, onDone, className }: { autoFocus?: boolean; onDone?: () => void; className?: string }) {
  const nav = useNavigate();
  const { products, players, categories, settings } = useCatalogStore();
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { const t = setTimeout(() => setDebounced(q), 120); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const rows = useMemo<Row[]>(() => {
    if (debounced.trim().length < 2) return [];
    const catNames = Object.fromEntries(categories.map((c) => [c.id, c.name]));
    const r = search(products, players, debounced, catNames);
    const out: Row[] = [];
    r.teams.slice(0, 2).forEach((t) => out.push({ key: `t-${t}`, label: t, sub: 'All jerseys', to: `/search?q=${encodeURIComponent(t)}`, icon: 'team' }));
    r.players.slice(0, 2).forEach((p) => out.push({ key: `p-${p.id}`, label: `${p.playerName} ${p.playerNumber}`, sub: 'Name and number option', to: `/search?q=${encodeURIComponent(`${p.playerName} ${p.playerNumber}`)}`, icon: 'player' }));
    r.products.slice(0, 5).forEach((p) => out.push({ key: p.id, label: p.name, sub: formatBDT(fromPrice(p, settings).price), img: p.images[0], to: `/product/${p.slug}` }));
    return out;
  }, [debounced, products, players, categories, settings]);

  const go = (to: string) => { setOpen(false); setQ(''); onDone?.(); nav(to); };
  const submit = () => { if (active >= 0 && rows[active]) return go(rows[active].to); if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`); };

  return (
    <div ref={box} className={cn('relative', className)}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus={autoFocus} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(rows.length - 1, a + 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder="Search Real Madrid 26/27 home player, Brazil, Ronaldo 7"
          aria-label="Search jerseys" role="combobox" aria-expanded={open && rows.length > 0} aria-controls="search-results"
          className="h-11 w-full rounded-full border border-border bg-secondary pl-10 pr-10 text-sm placeholder:text-muted-foreground focus:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/70"
        />
        {q && <button type="button" aria-label="Clear search" onClick={() => { setQ(''); setOpen(false); }} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 hover:bg-border"><X className="h-4 w-4" /></button>}
      </form>
      {open && debounced.trim().length >= 2 && (
        <div id="search-results" role="listbox" className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-panel border border-border bg-background shadow-2xl">
          {rows.length === 0 ? (
            <p className="px-4 py-5 text-sm text-muted-foreground">No instant matches. Press Enter to see suggestions.</p>
          ) : (
            <ul className="max-h-[70vh] overflow-y-auto py-1.5">
              {rows.map((r, i) => (
                <li key={r.key} role="option" aria-selected={i === active}>
                  <button type="button" onMouseEnter={() => setActive(i)} onClick={() => go(r.to)}
                    className={cn('flex w-full items-center gap-3 px-3 py-2 text-left', i === active && 'bg-secondary')}>
                    {r.img ? <img src={r.img} alt="" className="h-12 w-10 rounded-media bg-secondary object-cover" /> : (
                      <span className="flex h-12 w-10 items-center justify-center rounded-media bg-secondary">{r.icon === 'player' ? <UserRound className="h-4 w-4" /> : <Shirt className="h-4 w-4" />}</span>
                    )}
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{r.label}</span><span className="block text-xs text-muted-foreground">{r.sub}</span></span>
                  </button>
                </li>
              ))}
              <li><button type="button" onClick={() => go(`/search?q=${encodeURIComponent(q.trim())}`)} className="w-full border-t border-border px-4 py-3 text-left text-sm font-medium hover:bg-secondary">See all results for &ldquo;{q.trim()}&rdquo;</button></li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
