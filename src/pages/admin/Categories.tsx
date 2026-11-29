import { useState } from 'react';
import { deleteDoc, doc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Field, Input, Switch, Textarea } from '@/components/ui/form';
import { EmptyState, ErrorState, PageHeading, Skeleton } from '@/components/ui/misc';
import { ImageUploader, Table, Td, Th, useAllCategories, useAllProducts } from './shared';
import { errMessage, slugify } from '@/lib/utils';
import type { Category } from '@/lib/types';

export default function Categories() {
  const { data, loading, error } = useAllCategories();
  const { data: products } = useAllProducts();
  const [edit, setEdit] = useState<Partial<Category> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);

  const move = async (i: number, d: number) => {
    const a = data[i], b = data[i + d];
    if (!a || !b) return;
    const batch = writeBatch(db);
    batch.update(doc(db, 'categories', a.id), { order: b.order });
    batch.update(doc(db, 'categories', b.id), { order: a.order });
    await batch.commit().catch((e) => toast.error(errMessage(e)));
  };
  const save = async () => {
    if (!edit?.name?.trim()) { toast.error('Enter a category name.'); return; }
    if (!edit.image) { toast.error('Upload a category image.'); return; }
    setBusy(true);
    try {
      if (isNew) {
        const id = slugify(edit.slug || edit.name);
        if (data.some((c) => c.id === id)) { toast.error('A category with this slug already exists.'); setBusy(false); return; }
        await setDoc(doc(db, 'categories', id), { name: edit.name.trim(), slug: id, description: edit.description ?? '', image: edit.image, order: (data.at(-1)?.order ?? 0) + 1, isActive: edit.isActive ?? true });
      } else await updateDoc(doc(db, 'categories', edit.id!), { name: edit.name.trim(), description: edit.description ?? '', image: edit.image, isActive: edit.isActive ?? true });
      toast.success('Category saved'); setEdit(null);
    } catch (e) { toast.error(errMessage(e)); } finally { setBusy(false); }
  };
  const remove = async (c: Category) => {
    const n = products.filter((p) => p.categoryId === c.id).length;
    if (n > 0) { toast.error(`${n} product${n === 1 ? ' uses' : 's use'} this category. Move or delete them first.`); return; }
    if (confirm(`Delete "${c.name}"?`)) await deleteDoc(doc(db, 'categories', c.id)).then(() => toast.success('Category deleted')).catch((e) => toast.error(errMessage(e)));
  };
  return (
    <div>
      <PageHeading title="Categories" description="Order, rename and enable the collections shown on the storefront." action={<Button onClick={() => { setIsNew(true); setEdit({ isActive: true }); }}><Plus className="h-4 w-4" />New category</Button>} />
      {error ? <ErrorState message={error} /> : loading ? <Skeleton className="h-64" /> : data.length === 0 ? <EmptyState icon={Plus} title="No categories" description="Create your first category." /> : (
        <Table><thead><tr><Th>Order</Th><Th>Category</Th><Th>Products</Th><Th>Enabled</Th><Th /></tr></thead><tbody>
          {data.map((c, i) => (
            <tr key={c.id}>
              <Td><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label="Move down" disabled={i === data.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button></div></Td>
              <Td><div className="flex items-center gap-3"><img src={c.image} alt="" className="h-12 w-16 rounded-media bg-secondary object-cover" /><div><p className="font-semibold">{c.name}</p><p className="text-xs text-muted-foreground">/{c.slug || c.id}</p></div></div></Td>
              <Td className="tabular-nums">{products.filter((p) => p.categoryId === c.id).length}</Td>
              <Td><Switch checked={c.isActive} onChange={(v) => updateDoc(doc(db, 'categories', c.id), { isActive: v }).catch((e) => toast.error(errMessage(e)))} label="Enabled" /></Td>
              <Td><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" aria-label={`Edit ${c.name}`} onClick={() => { setIsNew(false); setEdit(c); }}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${c.name}`} onClick={() => remove(c)}><Trash2 className="h-4 w-4" /></Button></div></Td>
            </tr>
          ))}
        </tbody></Table>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-lg p-6">
          <DialogTitle className="mb-5">{isNew ? 'New category' : 'Edit category'}</DialogTitle>
          {edit && <div className="space-y-4">
            <Field label="Name"><Input value={edit.name ?? ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            {isNew && <Field label="URL slug" hint="Optional. Cannot be changed later."><Input value={edit.slug ?? ''} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} placeholder={slugify(edit.name ?? '')} /></Field>}
            <Field label="Short description"><Textarea rows={2} value={edit.description ?? ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <Field label="Image"><ImageUploader images={edit.image ? [edit.image] : []} onChange={(v) => setEdit({ ...edit, image: v[0] ?? '' })} folder="categories" max={1} /></Field>
            <div className="flex items-center justify-between"><span className="text-sm font-medium">Enabled</span><Switch checked={edit.isActive ?? true} onChange={(v) => setEdit({ ...edit, isActive: v })} label="Enabled" /></div>
            <Button size="lg" className="w-full" loading={busy} onClick={save}>Save category</Button>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
