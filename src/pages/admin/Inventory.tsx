import { useMemo, useState } from 'react';
import { Minus, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { callable } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { Badge, EmptyState, ErrorState, PageHeading, Skeleton } from '@/components/ui/misc';
import { Table, Td, Th, useAllProducts } from './shared';
import { useCatalogStore } from '@/store/catalog';
import { orderedSizes, totalStock } from '@/lib/filters';
import { cn, errMessage } from '@/lib/utils';
import type { Product } from '@/lib/types';

type Action = { productId: string; action: 'adjust' | 'set' | 'addSize' | 'removeSize'; size: string; delta?: number; value?: number };
const run = async (a: Action) => { try { await callable('adjustStock')(a); return true; } catch (e) { toast.error(errMessage(e)); return false; } };

function SizeRow({ p, size }: { p: Product; size: string }) {
  const stock = p.sizesAndStock[size] ?? 0;
  const reserved = p.reserved?.[size] ?? 0;
  const [val, setVal] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async (a: Omit<Action, 'productId' | 'size'>) => { setBusy(true); await run({ productId: p.id, size, ...a }); setBusy(false); };
  return (
    <tr>
      <Td className="font-bold">{size}</Td>
      <Td><span className={cn('text-lg font-bold tabular-nums', stock <= 0 ? 'text-danger' : stock <= 5 ? 'text-warning' : '')}>{stock}</span>{stock <= 0 ? <Badge className="ml-2 bg-danger/10 text-danger">Out</Badge> : stock <= 5 ? <Badge className="ml-2 bg-warning/15 text-warning">Low</Badge> : null}</Td>
      <Td className="tabular-nums text-muted-foreground">{reserved}</Td>
      <Td>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" aria-label={`Decrease ${size} stock`} disabled={busy || stock <= 0} onClick={() => go({ action: 'adjust', delta: -1 })}><Minus className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" aria-label={`Increase ${size} stock`} disabled={busy} onClick={() => go({ action: 'adjust', delta: 1 })}><Plus className="h-4 w-4" /></Button>
          <Input type="number" min={0} className="h-10 w-24" placeholder="Set to" aria-label={`Set ${size} stock`} value={val} onChange={(e) => setVal(e.target.value)} />
          <Button size="sm" disabled={busy || val === ''} onClick={async () => { await go({ action: 'set', value: Number(val) }); setVal(''); }}>Set</Button>
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => { if (confirm(`Remove size ${size} from this product?`)) go({ action: 'removeSize' }); }}>Remove size</Button>
        </div>
      </Td>
    </tr>
  );
}

export default function Inventory() {
  const { data, loading, error } = useAllProducts();
  const settings = useCatalogStore((s) => s.settings);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [custom, setCustom] = useState('');
  const list = useMemo(() => data.filter((p) => !q || `${p.name} ${p.clubOrCountry}`.toLowerCase().includes(q.toLowerCase())), [data, q]);
  const p = data.find((x) => x.id === sel) ?? null;
  const out = data.filter((x) => totalStock(x) <= 0);
  const low = data.filter((x) => totalStock(x) > 0 && Object.values(x.sizesAndStock ?? {}).some((n) => n <= 5));

  return (
    <div>
      <PageHeading title="Inventory" description="Stock is tracked per size. Changes run on the server so they stay correct while customers are ordering." />
      {error ? <ErrorState message={error} /> : loading ? <Skeleton className="h-96" /> : (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <div>
            <div className="mb-3 grid grid-cols-2 gap-3"><div className="rounded-panel border border-border p-3"><p className="text-xs text-muted-foreground">Low stock</p><p className="display text-2xl text-warning">{low.length}</p></div><div className="rounded-panel border border-border p-3"><p className="text-xs text-muted-foreground">Out of stock</p><p className="display text-2xl text-danger">{out.length}</p></div></div>
            <div className="relative mb-3"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-10" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" /></div>
            <ul className="max-h-[65vh] space-y-1 overflow-y-auto pr-1">
              {list.map((x) => { const t = totalStock(x); return (
                <li key={x.id}><button onClick={() => setSel(x.id)} className={cn('flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-secondary', sel === x.id && 'bg-secondary ring-1 ring-foreground')}>
                  <img src={x.images[0]} alt="" className="h-12 w-10 rounded-media bg-secondary object-cover" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{x.name}</span><span className={cn('text-xs', t <= 0 ? 'font-semibold text-danger' : 'text-muted-foreground')}>{t <= 0 ? 'Out of stock' : `${t} in stock`}</span></span>
                </button></li>
              ); })}
            </ul>
          </div>
          <div>
            {!p ? <EmptyState icon={Search} title="Select a product" description="Choose a jersey on the left to manage stock for each size." /> : (
              <div className="space-y-5">
                <div className="flex items-center gap-4"><img src={p.images[0]} alt="" className="h-20 w-16 rounded-media object-cover" /><div><h2 className="text-xl font-bold">{p.name}</h2><p className="text-sm text-muted-foreground">{totalStock(p)} units across {Object.keys(p.sizesAndStock ?? {}).length} sizes</p></div></div>
                <Table><thead><tr><Th>Size</Th><Th>Available</Th><Th>Reserved</Th><Th>Adjust</Th></tr></thead><tbody>
                  {orderedSizes(p, settings).map((s) => <SizeRow key={`${p.id}-${s}`} p={p} size={s} />)}
                  {Object.keys(p.sizesAndStock ?? {}).length === 0 && <tr><Td colSpan={4} className="text-muted-foreground">No sizes yet. Add one below.</Td></tr>}
                </tbody></Table>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">Add size:</span>
                  {settings.sizes.filter((s) => !(s in (p.sizesAndStock ?? {}))).map((s) => <Button key={s} variant="outline" size="sm" onClick={() => run({ productId: p.id, action: 'addSize', size: s })}><Plus className="h-3.5 w-3.5" />{s}</Button>)}
                  <Input className="h-9 w-28" placeholder="Custom" maxLength={6} value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Custom size" />
                  <Button size="sm" variant="outline" disabled={!custom.trim()} onClick={async () => { if (await run({ productId: p.id, action: 'addSize', size: custom.trim().toUpperCase() })) setCustom(''); }}>Add</Button>
                </div>
                <p className="text-xs text-muted-foreground">Reserved units belong to orders that are not yet confirmed. They are already removed from Available, and are returned automatically if the order is cancelled or rejected.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
