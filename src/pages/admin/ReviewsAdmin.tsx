import { useMemo, useState } from 'react';
import { collection, deleteDoc, doc, limit, orderBy, query, updateDoc } from 'firebase/firestore';
import { Eye, EyeOff, Flag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { deleteImageByUrl } from '@/hooks/useUpload';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState, ErrorState, PageHeading, Skeleton, Stars } from '@/components/ui/misc';
import { cn, errMessage, formatDate } from '@/lib/utils';
import type { Review } from '@/lib/types';

const tabs = [['all', 'All'], ['published', 'Published'], ['hidden', 'Hidden'], ['reported', 'Reported']] as const;

export default function ReviewsAdmin() {
  const { data, loading, error } = useCollection<Review>(query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(300)), []);
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('all');
  const rows = useMemo(() => data.filter((r) => tab === 'all' || (tab === 'published' ? r.isPublished : tab === 'hidden' ? !r.isPublished : (r.reportCount ?? 0) > 0)), [data, tab]);
  const act = (fn: () => Promise<unknown>, ok: string) => fn().then(() => toast.success(ok)).catch((e) => toast.error(errMessage(e)));
  return (
    <div>
      <PageHeading title="Reviews" description="Hide or remove inappropriate reviews and handle reports." />
      <div className="mb-6 flex flex-wrap gap-2" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn('rounded-full border px-4 py-1.5 text-sm font-medium', tab === k ? 'border-foreground bg-foreground text-background' : 'border-border hover:bg-secondary')}>{l}{k === 'reported' && ` (${data.filter((r) => (r.reportCount ?? 0) > 0).length})`}</button>)}</div>
      {error ? <ErrorState message={error} /> : loading ? <Skeleton className="h-64" /> : rows.length === 0 ? <EmptyState icon={Flag} title="No reviews here" /> : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="rounded-panel border border-border p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-semibold">{r.customerName} <span className="font-normal text-muted-foreground">on {r.productName}</span></p><div className="mt-1 flex items-center gap-2"><Stars value={r.rating} size={14} /><span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>{!r.isPublished && <Badge>Hidden</Badge>}{(r.reportCount ?? 0) > 0 && <Badge className="bg-danger/10 text-danger">{r.reportCount} report{r.reportCount === 1 ? '' : 's'}</Badge>}{r.isDemo && <Badge className="bg-accent/60">Demo</Badge>}</div></div>
                <div className="flex gap-1">
                  {(r.reportCount ?? 0) > 0 && <Button variant="outline" size="sm" onClick={() => act(() => updateDoc(doc(db, 'reviews', r.id), { reportCount: 0, reportedBy: [] }), 'Reports dismissed')}>Dismiss reports</Button>}
                  <Button variant="outline" size="sm" onClick={() => act(() => updateDoc(doc(db, 'reviews', r.id), { isPublished: !r.isPublished }), r.isPublished ? 'Review hidden' : 'Review published')}>{r.isPublished ? <><EyeOff className="h-4 w-4" />Hide</> : <><Eye className="h-4 w-4" />Publish</>}</Button>
                  <Button variant="ghost" size="icon" aria-label="Delete review" onClick={() => { if (confirm('Delete this review permanently?')) act(async () => { await deleteDoc(doc(db, 'reviews', r.id)); r.images?.forEach(deleteImageByUrl); }, 'Review deleted'); }}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm">{r.reviewText}</p>
              {r.images?.length > 0 && <div className="mt-3 flex gap-2">{r.images.map((s) => <a key={s} href={s} target="_blank" rel="noreferrer noopener"><img src={s} alt="Review" className="h-16 w-16 rounded-media object-cover" /></a>)}</div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
