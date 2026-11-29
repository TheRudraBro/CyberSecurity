import { useState } from 'react';
import { addDoc, collection, deleteDoc, doc, orderBy, query, updateDoc } from 'firebase/firestore';
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { deleteImageByUrl } from '@/hooks/useUpload';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Field, Input, Switch } from '@/components/ui/form';
import { Badge, EmptyState, ErrorState, PageHeading, Skeleton } from '@/components/ui/misc';
import { ImageUploader, NumInput } from './shared';
import { errMessage, formatBDT } from '@/lib/utils';
import type { Patch } from '@/lib/types';

export default function Patches() {
  const { data, loading, error } = useCollection<Patch>(query(collection(db, 'patches'), orderBy('name')), []);
  const [edit, setEdit] = useState<Partial<Patch> | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!edit?.name?.trim()) { toast.error('Enter a patch name.'); return; }
    if (edit.price === undefined || edit.price < 0) { toast.error('Enter a price.'); return; }
    if (!edit.image) { toast.error('Upload a patch image.'); return; }
    setBusy(true);
    try {
      const d = { name: edit.name.trim(), price: edit.price, image: edit.image, isActive: edit.isActive ?? true };
      if (edit.id) await updateDoc(doc(db, 'patches', edit.id), d); else await addDoc(collection(db, 'patches'), d);
      toast.success('Patch saved'); setEdit(null);
    } catch (e) { toast.error(errMessage(e)); } finally { setBusy(false); }
  };
  return (
    <div>
      <PageHeading title="Patches" description="Competition patches customers can add to a jersey." action={<Button onClick={() => setEdit({ isActive: true, price: 100 })}><Plus className="h-4 w-4" />New patch</Button>} />
      {error ? <ErrorState message={error} /> : loading ? <Skeleton className="h-48" /> : data.length === 0 ? <EmptyState icon={Tag} title="No patches yet" description="Add a patch to offer it in the customizer." /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((p) => (
            <div key={p.id} className="flex items-center gap-4 rounded-panel border border-border p-4">
              <img src={p.image} alt="" className="h-16 w-16 rounded-full bg-secondary object-cover" />
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{p.name}</p><p className="text-sm tabular-nums text-muted-foreground">{formatBDT(p.price)}</p>{p.isDemo && <Badge className="mt-1 bg-accent/60">Demo</Badge>}</div>
              <div className="flex flex-col items-end gap-2"><Switch checked={p.isActive} onChange={(v) => updateDoc(doc(db, 'patches', p.id), { isActive: v }).catch((e) => toast.error(errMessage(e)))} label={`${p.name} enabled`} />
                <div className="flex"><Button variant="ghost" size="icon" aria-label={`Edit ${p.name}`} onClick={() => setEdit(p)}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${p.name}`} onClick={() => { if (confirm(`Delete "${p.name}"?`)) deleteDoc(doc(db, 'patches', p.id)).then(() => { deleteImageByUrl(p.image); toast.success('Patch deleted'); }).catch((e) => toast.error(errMessage(e))); }}><Trash2 className="h-4 w-4" /></Button></div></div>
            </div>
          ))}
        </div>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-md p-6"><DialogTitle className="mb-5">{edit?.id ? 'Edit patch' : 'New patch'}</DialogTitle>
          {edit && <div className="space-y-4">
            <Field label="Name"><Input value={edit.name ?? ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="UEFA Champions League Patch" /></Field>
            <Field label="Price (BDT)"><NumInput value={edit.price} onChange={(n) => setEdit({ ...edit, price: n })} /></Field>
            <Field label="Image"><ImageUploader images={edit.image ? [edit.image] : []} onChange={(v) => setEdit({ ...edit, image: v[0] ?? '' })} folder="patches" max={1} square /></Field>
            <div className="flex items-center justify-between"><span className="text-sm font-medium">Enabled</span><Switch checked={edit.isActive ?? true} onChange={(v) => setEdit({ ...edit, isActive: v })} label="Enabled" /></div>
            <Button size="lg" className="w-full" loading={busy} onClick={save}>Save patch</Button>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
