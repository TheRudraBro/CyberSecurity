import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection, deleteDoc, doc, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, limit } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Bell, Camera, Heart, MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { auth, db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { uploadImage } from '@/hooks/useUpload';
import { useAuthStore } from '@/store/auth';
import { useCatalogStore } from '@/store/catalog';
import { useWishlistStore } from '@/store/wishlist';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { EmptyState, Panel, Skeleton, Stars } from '@/components/ui/misc';
import { ProductGrid } from '@/components/shop/ProductCard';
import { useMyOrders } from './Account';
import { addressSchema, PHONE_RE } from '@/lib/validation';
import { DIVISIONS } from '@/lib/bd-locations';
import { cn, errMessage, formatDate } from '@/lib/utils';
import type { Address, AppNotification, Review } from '@/lib/types';

export function Wishlist() {
  const { ids } = useWishlistStore();
  const { products, ready } = useCatalogStore();
  const list = products.filter((p) => ids.includes(p.id));
  return (
    <div>
      <h2 className="display mb-6 text-2xl">Wishlist</h2>
      <ProductGrid products={list} loading={!ready} cols="xl:grid-cols-3"
        empty={<EmptyState icon={Heart} title="Your wishlist is empty" description="Tap the heart on any jersey to save it here." action={<Link to="/shop" className={buttonVariants()}>Browse jerseys</Link>} />} />
    </div>
  );
}

export function MyReviews() {
  const uid = useAuthStore((s) => s.user!.uid);
  const mine = useCollection<Review>(query(collection(db, 'reviews'), where('userId', '==', uid)), [uid]);
  const orders = useMyOrders();
  const done = new Set(mine.data.map((r) => r.id));
  const pending = orders.data.filter((o) => o.orderStatus === 'delivered').flatMap((o) => o.items.map((i) => ({ o, i }))).filter(({ o, i }) => !done.has(`${o.id}_${i.productId}`));
  const sorted = [...mine.data].sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  return (
    <div className="space-y-10">
      <section>
        <h2 className="display mb-6 text-2xl">Waiting for your review</h2>
        {orders.loading ? <Skeleton className="h-24" /> : pending.length === 0 ? <p className="text-sm text-muted-foreground">Delivered jerseys you have not reviewed yet will appear here.</p> : (
          <ul className="divide-y divide-border rounded-panel border border-border">
            {pending.map(({ o, i }) => (
              <li key={`${o.id}${i.productId}`} className="flex items-center gap-4 p-4">
                <img src={i.image} alt="" className="h-16 w-14 rounded-media bg-secondary object-cover" />
                <div className="min-w-0 flex-1 text-sm"><p className="font-semibold">{i.name}</p><p className="text-muted-foreground">Order {o.orderId}</p></div>
                <Link to={`/product/${i.slug}#reviews`} className={buttonVariants({ size: 'sm' })}>Write review</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="display mb-6 text-2xl">My reviews</h2>
        {mine.loading ? <Skeleton className="h-32" /> : sorted.length === 0 ? <EmptyState icon={Star} title="No reviews yet" description="Share how your jersey fits and feels." /> : (
          <ul className="space-y-4">{sorted.map((r) => (
            <Panel key={r.id}>
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{r.productName}</p><span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}{!r.isPublished && ' (hidden by our team)'}</span></div>
              <Stars value={r.rating} className="mt-2" />
              <p className="mt-3 whitespace-pre-line text-sm">{r.reviewText}</p>
              {r.images?.length > 0 && <div className="mt-3 flex gap-2">{r.images.map((s) => <img key={s} src={s} alt="Review" className="h-16 w-16 rounded-media object-cover" />)}</div>}
            </Panel>
          ))}</ul>
        )}
      </section>
    </div>
  );
}

const profileSchema = z.object({ name: z.string().trim().min(2, 'Enter your name'), phone: z.string().trim().refine((v) => !v || PHONE_RE.test(v), 'Enter a valid Bangladesh mobile number') });

export function Profile() {
  const { user, profile } = useAuthStore();
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const form = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), values: { name: profile?.name ?? '', phone: profile?.phone ?? '' } });
  const e = form.formState.errors;
  if (!user) return null;
  const save = form.handleSubmit(async (v) => {
    try {
      await updateDoc(doc(db, 'users', user.uid), { name: v.name, phone: v.phone });
      await updateProfile(user, { displayName: v.name });
      toast.success('Profile saved');
    } catch (err) { toast.error(errMessage(err)); }
  });
  const photo = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try {
      const url = await uploadImage(f, `avatars/${user.uid}`);
      await updateDoc(doc(db, 'users', user.uid), { photoURL: url });
      await updateProfile(user, { photoURL: url });
      toast.success('Photo updated');
    } catch (err) { toast.error(errMessage(err)); } finally { setBusy(false); }
  };
  return (
    <div className="max-w-xl">
      <h2 className="display mb-6 text-2xl">My profile</h2>
      <div className="mb-8 flex items-center gap-5">
        <div className="relative h-20 w-20 overflow-hidden rounded-full bg-foreground text-2xl font-bold text-background">
          {profile?.photoURL ? <img src={profile.photoURL} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : <span className="flex h-full w-full items-center justify-center">{(profile?.name || '?').charAt(0).toUpperCase()}</span>}
        </div>
        <div><Button variant="outline" size="sm" loading={busy} onClick={() => file.current?.click()}><Camera className="h-4 w-4" />Change photo</Button><input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(ev) => { photo(ev.target.files?.[0]); ev.target.value = ''; }} /><p className="mt-1.5 text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB.</p></div>
      </div>
      <form onSubmit={save} className="space-y-4" noValidate>
        <Field label="Full name" error={e.name?.message}><Input autoComplete="name" {...form.register('name')} /></Field>
        <Field label="Email" hint="Your sign-in email cannot be changed here."><Input value={profile?.email ?? user.email ?? ''} disabled readOnly /></Field>
        <Field label="Phone" error={e.phone?.message}><Input type="tel" autoComplete="tel" placeholder="01XXXXXXXXX" {...form.register('phone')} /></Field>
        <Button type="submit" loading={form.formState.isSubmitting}>Save changes</Button>
      </form>
    </div>
  );
}

const addrSchema = addressSchema.extend({ label: z.string().trim().min(1, 'Give it a name, like Home'), fullName: z.string().trim().min(2, 'Enter a name'), phone: z.string().trim().regex(PHONE_RE, 'Enter a valid mobile number') });
type AddrValues = z.infer<typeof addrSchema>;

function AddressForm({ initial, onDone }: { initial?: Address; onDone: () => void }) {
  const uid = useAuthStore((s) => s.user!.uid);
  const form = useForm<AddrValues>({ resolver: zodResolver(addrSchema), defaultValues: { label: '', fullName: '', phone: '', division: '', district: '', thana: '', road: '', house: '', instructions: '', ...initial } });
  const e = form.formState.errors;
  const division = form.watch('division');
  const save = form.handleSubmit(async (v) => {
    try {
      if (initial) await setDoc(doc(db, 'users', uid, 'addresses', initial.id), v); else await addDoc(collection(db, 'users', uid, 'addresses'), { ...v, createdAt: serverTimestamp() });
      toast.success('Address saved'); onDone();
    } catch (err) { toast.error(errMessage(err)); }
  });
  return (
    <form onSubmit={save} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Label" error={e.label?.message}><Input placeholder="Home" {...form.register('label')} /></Field>
        <Field label="Recipient name" error={e.fullName?.message}><Input {...form.register('fullName')} /></Field>
      </div>
      <Field label="Phone" error={e.phone?.message}><Input type="tel" {...form.register('phone')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Division" error={e.division?.message}><Select {...form.register('division', { onChange: () => form.setValue('district', '') })}><option value="">Select</option>{Object.keys(DIVISIONS).map((d) => <option key={d}>{d}</option>)}</Select></Field>
        <Field label="District" error={e.district?.message}><Select disabled={!division} {...form.register('district')}><option value="">Select</option>{(DIVISIONS[division] ?? []).map((d) => <option key={d}>{d}</option>)}</Select></Field>
      </div>
      <Field label="Thana / Upazila" error={e.thana?.message}><Input {...form.register('thana')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Road / Area" error={e.road?.message}><Input {...form.register('road')} /></Field>
        <Field label="House / Building" error={e.house?.message}><Input {...form.register('house')} /></Field>
      </div>
      <Field label="Delivery instructions"><Textarea rows={2} {...form.register('instructions')} /></Field>
      <Button type="submit" className="w-full" size="lg" loading={form.formState.isSubmitting}>Save address</Button>
    </form>
  );
}

export function Addresses() {
  const uid = useAuthStore((s) => s.user!.uid);
  const { data, loading } = useCollection<Address>(collection(db, 'users', uid, 'addresses'), [uid]);
  const [edit, setEdit] = useState<Address | 'new' | null>(null);
  return (
    <div>
      <div className="mb-6 flex items-center justify-between"><h2 className="display text-2xl">Address book</h2><Button size="sm" onClick={() => setEdit('new')}><Plus className="h-4 w-4" />Add address</Button></div>
      {loading ? <Skeleton className="h-32" /> : data.length === 0 ? <EmptyState icon={MapPin} title="No saved addresses" description="Save an address to fill it in at checkout." action={<Button onClick={() => setEdit('new')}>Add address</Button>} /> : (
        <div className="grid gap-4 sm:grid-cols-2">{data.map((a) => (
          <Panel key={a.id} className="text-sm">
            <p className="font-bold">{a.label}</p><p className="mt-2">{a.fullName}, {a.phone}</p><p className="text-muted-foreground">{a.house}, {a.road}</p><p className="text-muted-foreground">{a.thana}, {a.district}, {a.division}</p>
            <div className="mt-4 flex gap-2"><Button variant="outline" size="xs" onClick={() => setEdit(a)}><Pencil className="h-3.5 w-3.5" />Edit</Button><Button variant="ghost" size="xs" onClick={async () => { if (confirm('Delete this address?')) { await deleteDoc(doc(db, 'users', uid, 'addresses', a.id)); toast.success('Address deleted'); } }}><Trash2 className="h-3.5 w-3.5" />Delete</Button></div>
          </Panel>
        ))}</div>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-lg p-6"><DialogTitle className="mb-5">{edit === 'new' ? 'Add address' : 'Edit address'}</DialogTitle>{edit && <AddressForm initial={edit === 'new' ? undefined : edit} onDone={() => setEdit(null)} />}</DialogContent>
      </Dialog>
    </div>
  );
}

export function Notifications() {
  const uid = useAuthStore((s) => s.user!.uid);
  const { data, loading } = useCollection<AppNotification>(query(collection(db, 'notifications'), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(50)), [uid]);
  const unread = data.filter((n) => !n.read);
  const markAll = async () => { const b = writeBatch(db); unread.forEach((n) => b.update(doc(db, 'notifications', n.id), { read: true })); await b.commit(); };
  useEffect(() => { /* keep unread until the person chooses, so they can see what is new */ }, []);
  return (
    <div>
      <div className="mb-6 flex items-center justify-between"><h2 className="display text-2xl">Notifications</h2>{unread.length > 0 && <Button variant="outline" size="sm" onClick={() => markAll().catch((e) => toast.error(errMessage(e)))}>Mark all as read</Button>}</div>
      {loading ? <Skeleton className="h-40" /> : data.length === 0 ? <EmptyState icon={Bell} title="Nothing yet" description="Order updates will show up here." /> : (
        <ul className="divide-y divide-border rounded-panel border border-border">
          {data.map((n) => (
            <li key={n.id} className={cn('flex gap-3 p-4', !n.read && 'bg-secondary')}>
              <span className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', n.read ? 'bg-border' : 'bg-accent ring-1 ring-foreground/30')} aria-hidden />
              <div className="min-w-0 flex-1 text-sm"><p className="font-semibold">{n.title}</p><p className="text-muted-foreground">{n.body}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(n.createdAt, true)}</p></div>
              <div className="flex shrink-0 flex-col items-end gap-1">{n.orderId && <Link to={`/account/orders/${n.orderId}`} className="text-sm font-medium underline underline-offset-4">View order</Link>}{!n.read && <button className="text-xs text-muted-foreground hover:text-foreground" onClick={() => updateDoc(doc(db, 'notifications', n.id), { read: true })}>Mark read</button>}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
