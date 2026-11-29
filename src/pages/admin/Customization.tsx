import { useState } from 'react';
import { addDoc, collection, deleteDoc, doc, orderBy, query, setDoc, updateDoc } from 'firebase/firestore';
import { Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { useCatalogStore } from '@/store/catalog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Field, Input, Switch } from '@/components/ui/form';
import { Badge, EmptyState, ErrorState, PageHeading, Skeleton } from '@/components/ui/misc';
import { NumInput, Section, Table, Td, Th } from './shared';
import { NUMBER_RE } from '@/lib/validation';
import { errMessage, formatBDT } from '@/lib/utils';
import type { PlayerCustomization } from '@/lib/types';

type Draft = Partial<PlayerCustomization> & { teamsText?: string };

export default function Customization() {
  const { data, loading, error } = useCollection<PlayerCustomization>(query(collection(db, 'playerCustomizations'), orderBy('playerName')), []);
  const settings = useCatalogStore((s) => s.settings);
  const [price, setPrice] = useState<number | undefined>(undefined);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const customPrice = price ?? settings.customNameNumberPrice;

  const savePrice = () => setDoc(doc(db, 'settings', 'store'), { customNameNumberPrice: Math.max(0, customPrice) }, { merge: true }).then(() => toast.success('Custom name and number price saved')).catch((e) => toast.error(errMessage(e)));
  const save = async () => {
    if (!edit?.playerName?.trim()) { toast.error('Enter the player name.'); return; }
    if (!NUMBER_RE.test(edit.playerNumber ?? '')) { toast.error('Enter a shirt number from 0 to 99.'); return; }
    if (edit.price === undefined || edit.price < 0) { toast.error('Enter a price.'); return; }
    setBusy(true);
    try {
      const d = { playerName: edit.playerName.trim(), playerNumber: edit.playerNumber!, price: edit.price, teams: (edit.teamsText ?? '').split(',').map((t) => t.trim()).filter(Boolean), isActive: edit.isActive ?? true };
      if (edit.id) await updateDoc(doc(db, 'playerCustomizations', edit.id), d); else await addDoc(collection(db, 'playerCustomizations'), d);
      toast.success('Player option saved'); setEdit(null);
    } catch (e) { toast.error(errMessage(e)); } finally { setBusy(false); }
  };
  return (
    <div className="max-w-4xl space-y-6">
      <PageHeading title="Customization" description="Name and number options shown in the jersey customizer." />
      <Section title="Custom name and number" description="Price when a customer types their own name and number.">
        <div className="flex max-w-sm items-end gap-3"><Field label="Price (BDT)" className="flex-1"><NumInput value={customPrice} onChange={setPrice} /></Field><Button onClick={savePrice}>Save</Button></div>
      </Section>
      <Section title="Imported player names and numbers" description="Ready-made prints customers can choose with one tap." action={<Button size="sm" onClick={() => setEdit({ isActive: true, price: settings.customNameNumberPrice, teamsText: '' })}><Plus className="h-4 w-4" />Add player</Button>}>
        {error ? <ErrorState message={error} /> : loading ? <Skeleton className="h-40" /> : data.length === 0 ? <EmptyState icon={UserRound} title="No player options" description="Add a player print to offer it in the customizer." /> : (
          <Table className="min-w-[560px]"><thead><tr><Th>Print</Th><Th>Price</Th><Th>Teams</Th><Th>Enabled</Th><Th /></tr></thead><tbody>
            {data.map((p) => (
              <tr key={p.id}><Td className="font-semibold">{p.playerName} {p.playerNumber}{p.isDemo && <Badge className="ml-2 bg-accent/60">Demo</Badge>}</Td><Td className="tabular-nums">{formatBDT(p.price)}</Td><Td className="text-muted-foreground">{p.teams?.join(', ') || '-'}</Td>
                <Td><Switch checked={p.isActive} onChange={(v) => updateDoc(doc(db, 'playerCustomizations', p.id), { isActive: v }).catch((e) => toast.error(errMessage(e)))} label={`${p.playerName} enabled`} /></Td>
                <Td><div className="flex justify-end"><Button variant="ghost" size="icon" aria-label={`Edit ${p.playerName}`} onClick={() => setEdit({ ...p, teamsText: p.teams?.join(', ') })}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${p.playerName}`} onClick={() => { if (confirm(`Delete ${p.playerName} ${p.playerNumber}?`)) deleteDoc(doc(db, 'playerCustomizations', p.id)).then(() => toast.success('Deleted')).catch((e) => toast.error(errMessage(e))); }}><Trash2 className="h-4 w-4" /></Button></div></Td></tr>
            ))}
          </tbody></Table>
        )}
      </Section>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-md p-6"><DialogTitle className="mb-5">{edit?.id ? 'Edit player option' : 'New player option'}</DialogTitle>
          {edit && <div className="space-y-4">
            <div className="grid grid-cols-[1fr_100px] gap-3"><Field label="Player name"><Input value={edit.playerName ?? ''} maxLength={16} onChange={(e) => setEdit({ ...edit, playerName: e.target.value })} placeholder="Ronaldo" /></Field><Field label="Number"><Input value={edit.playerNumber ?? ''} maxLength={2} inputMode="numeric" onChange={(e) => setEdit({ ...edit, playerNumber: e.target.value.replace(/\D/g, '') })} placeholder="7" /></Field></div>
            <Field label="Price (BDT)"><NumInput value={edit.price} onChange={(n) => setEdit({ ...edit, price: n })} /></Field>
            <Field label="Teams" hint="Comma separated. Used for search and to highlight this print on matching jerseys."><Input value={edit.teamsText ?? ''} onChange={(e) => setEdit({ ...edit, teamsText: e.target.value })} placeholder="Portugal, Al Nassr" /></Field>
            <div className="flex items-center justify-between"><span className="text-sm font-medium">Enabled</span><Switch checked={edit.isActive ?? true} onChange={(v) => setEdit({ ...edit, isActive: v })} label="Enabled" /></div>
            <Button size="lg" className="w-full" loading={busy} onClick={save}>Save</Button>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
