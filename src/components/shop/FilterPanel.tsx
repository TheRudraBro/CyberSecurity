import { useMemo } from 'react';
import { Checkbox, Input } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { EDITION_LABEL, KIT_LABEL, SLEEVE_LABEL } from '@/lib/constants';
import { activeFilterCount, EMPTY_FILTERS, type Filters } from '@/lib/filters';
import { useCatalogStore } from '@/store/catalog';
import { cn } from '@/lib/utils';
import type { Product } from '@/lib/types';

type ListKey = 'category' | 'team' | 'club' | 'season' | 'kit' | 'sleeve' | 'edition' | 'size';

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-border py-5 first:pt-0">
      <legend className="mb-3 text-sm font-bold">{title}</legend>
      <div className="space-y-2.5">{children}</div>
    </fieldset>
  );
}

export function FilterPanel({ scope, filters, onChange, showCategory = true }: { scope: Product[]; filters: Filters; onChange: (f: Filters) => void; showCategory?: boolean }) {
  const { categories, settings } = useCatalogStore();
  const opts = useMemo(() => {
    const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));
    return {
      team: uniq(scope.filter((p) => p.entityType === 'national').map((p) => p.clubOrCountry)),
      club: uniq(scope.filter((p) => p.entityType === 'club').map((p) => p.clubOrCountry)),
      season: uniq(scope.map((p) => p.season)).reverse(),
    };
  }, [scope]);
  const toggle = (k: ListKey, v: string) => onChange({ ...filters, [k]: filters[k].includes(v) ? filters[k].filter((x) => x !== v) : [...filters[k], v] });
  const row = (k: ListKey, value: string, label: string) => (
    <label key={`${k}-${value}`} className="flex cursor-pointer items-center gap-2.5 text-sm">
      <Checkbox checked={filters[k].includes(value)} onChange={() => toggle(k, value)} />
      <span>{label}</span>
    </label>
  );
  const n = activeFilterCount(filters);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold">Filters</h2>
        {n > 0 && <Button variant="link" size="sm" className="h-auto" onClick={() => onChange({ ...EMPTY_FILTERS, sort: filters.sort })}>Clear all ({n})</Button>}
      </div>
      {showCategory && <Group title="Category">{categories.map((c) => row('category', c.id, c.name))}</Group>}
      <Group title="Edition">{(['player', 'fan', 'retro'] as const).map((e) => row('edition', e, EDITION_LABEL[e]))}</Group>
      <Group title="Kit">{(['home', 'away', 'third'] as const).map((k) => row('kit', k, `${KIT_LABEL[k]} kit`))}</Group>
      <Group title="Sleeve">{(['half', 'full'] as const).map((s) => row('sleeve', s, SLEEVE_LABEL[s]))}</Group>
      {opts.team.length > 0 && <Group title="National team"><div className="max-h-48 space-y-2.5 overflow-y-auto pr-1">{opts.team.map((t) => row('team', t, t))}</div></Group>}
      {opts.club.length > 0 && <Group title="Football club"><div className="max-h-48 space-y-2.5 overflow-y-auto pr-1">{opts.club.map((t) => row('club', t, t))}</div></Group>}
      {opts.season.length > 0 && <Group title="Season"><div className="max-h-40 space-y-2.5 overflow-y-auto pr-1">{opts.season.map((t) => row('season', t, t))}</div></Group>}
      <Group title="Available sizes">
        <div className="flex flex-wrap gap-2">
          {settings.sizes.map((s) => (
            <button key={s} type="button" aria-pressed={filters.size.includes(s)} onClick={() => toggle('size', s)}
              className={cn('h-9 min-w-[44px] rounded-full border px-3 text-sm font-medium', filters.size.includes(s) ? 'border-foreground bg-foreground text-background' : 'border-border hover:border-foreground/50')}>{s}</button>
          ))}
        </div>
      </Group>
      <Group title="Price range (BDT)">
        <div className="grid grid-cols-2 gap-2">
          <Input type="number" min={0} inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={filters.min} onChange={(e) => onChange({ ...filters, min: e.target.value })} />
          <Input type="number" min={0} inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={filters.max} onChange={(e) => onChange({ ...filters, max: e.target.value })} />
        </div>
      </Group>
    </div>
  );
}
