import { useMemo, useState } from 'react';
import { collection, limit, orderBy, query, where } from 'firebase/firestore';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { callable, db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/form';
import { Badge, EmptyState, ErrorState, PageHeading, Skeleton } from '@/components/ui/misc';
import { StatusBadge } from '@/components/shop/OrderParts';
import { Table, Td, Th } from './shared';
import { errMessage, formatBDT, formatDate } from '@/lib/utils';
import type { Order, UserProfile } from '@/lib/types';

function CustomerPanel({ u }: { u: UserProfile }) {
  const orders = useCollection<Order>(query(collection(db, 'orders'), where('userId', '==', u.uid), orderBy('createdAt', 'desc')), [u.uid]);
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    if (!confirm(u.disabled ? `Re-enable ${u.name || u.email}?` : `Disable ${u.name || u.email}? They will be signed out and unable to sign in.`)) return;
    setBusy(true);
    try { await callable('setUserDisabled')({ uid: u.uid, disabled: !u.disabled }); toast.success(u.disabled ? 'Account enabled' : 'Account disabled'); } catch (e) { toast.error(errMessage(e)); } finally { setBusy(false); }
  };
  const spent = orders.data.filter((o) => o.orderStatus === 'delivered').reduce((a, o) => a + o.total, 0);
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-4 pr-8">
        {u.photoURL ? <img src={u.photoURL} alt="" className="h-16 w-16 rounded-full object-cover" referrerPolicy="no-referrer" /> : <span className="flex h-16 w-16 items-center justify-center rounded-full bg-foreground text-xl font-bold text-background">{(u.name || u.email || '?').charAt(0).toUpperCase()}</span>}
        <div><DialogTitle className="text-xl">{u.name || 'Unnamed customer'}</DialogTitle><p className="text-sm text-muted-foreground">{u.email}</p>{u.phone && <p className="text-sm text-muted-foreground">{u.phone}</p>}</div>
      </div>
      <dl className="grid grid-cols-3 gap-3 text-sm"><div className="rounded-lg bg-secondary p-3"><dt className="text-muted-foreground">Joined</dt><dd className="font-semibold">{formatDate(u.createdAt)}</dd></div><div className="rounded-lg bg-secondary p-3"><dt className="text-muted-foreground">Orders</dt><dd className="font-semibold">{orders.data.length}</dd></div><div className="rounded-lg bg-secondary p-3"><dt className="text-muted-foreground">Delivered value</dt><dd className="font-semibold">{formatBDT(spent)}</dd></div></dl>
      <Button variant={u.disabled ? 'accent' : 'destructive'} loading={busy} onClick={toggle} disabled={u.role === 'admin'}>{u.disabled ? 'Enable account' : 'Disable account'}</Button>
      <section><h3 className="mb-3 font-bold">Order history</h3>
        {orders.loading ? <Skeleton className="h-24" /> : orders.data.length === 0 ? <p className="text-sm text-muted-foreground">No orders yet.</p> : <ul className="divide-y divide-border rounded-panel border border-border">{orders.data.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><span className="font-semibold">{o.orderId}</span><span className="text-muted-foreground">{formatDate(o.createdAt)}</span><span className="tabular-nums">{formatBDT(o.total)}</span><StatusBadge status={o.orderStatus} /></li>)}</ul>}
      </section>
    </div>
  );
}

export default function Customers() {
  const { data, loading, error } = useCollection<UserProfile>(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(500)), []);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const rows = useMemo(() => { const t = q.trim().toLowerCase(); return data.filter((u) => !t || [u.name, u.email, u.phone].some((x) => (x ?? '').toLowerCase().includes(t))); }, [data, q]);
  const open = data.find((u) => u.uid === sel || (u as unknown as { id: string }).id === sel);
  return (
    <div>
      <PageHeading title="Customers" description={`${data.length} registered accounts.`} />
      <div className="relative mb-4 max-w-md"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-10" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" /></div>
      {error ? <ErrorState message={error} /> : loading ? <Skeleton className="h-64" /> : rows.length === 0 ? <EmptyState icon={Search} title="No customers found" /> : (
        <Table><thead><tr><Th>Customer</Th><Th>Phone</Th><Th>Joined</Th><Th>Status</Th><Th /></tr></thead><tbody>
          {rows.map((u) => { const id = (u as unknown as { id: string }).id; return (
            <tr key={id}><Td><p className="font-semibold">{u.name || 'Unnamed'}</p><p className="text-xs text-muted-foreground">{u.email}</p></Td><Td>{u.phone || '-'}</Td><Td>{formatDate(u.createdAt)}</Td><Td>{u.disabled ? <Badge className="bg-danger/10 text-danger">Disabled</Badge> : u.role === 'admin' ? <Badge className="bg-accent/60">Admin</Badge> : <Badge>Active</Badge>}</Td><Td className="text-right"><Button variant="outline" size="sm" onClick={() => setSel(id)}>View</Button></Td></tr>
          ); })}
        </tbody></Table>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setSel(null)}><DialogContent side="right" className="max-w-xl p-0">{open && <CustomerPanel u={{ ...open, uid: (open as unknown as { id: string }).id }} />}</DialogContent></Dialog>
    </div>
  );
}
