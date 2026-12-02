import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { Check, Copy, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState, Skeleton } from '@/components/ui/misc';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { OrderLines, Totals } from '@/components/shop/OrderParts';
import { useCartPricing } from './Cart';
import { useAuthStore } from '@/store/auth';
import { useCartStore } from '@/store/cart';
import { useCatalogStore } from '@/store/catalog';
import { useCollection } from '@/hooks/useCollection';
import { db } from '@/lib/firebase';
import { checkoutSchema, type CheckoutValues } from '@/lib/validation';
import { classifyZone, DHAKA_THANAS, DIVISIONS } from '@/lib/bd-locations';
import { ZONE_HINT, ZONE_LABEL } from '@/lib/constants';
import { nameNumberInfo } from '@/lib/pricing';
import { cn, errMessage, formatBDT } from '@/lib/utils';
import type { Address, DeliveryZone, OrderLine } from '@/lib/types';

const STEPS = ['Your details', 'Address', 'Delivery', 'Payment', 'Review'];
const FIELDS: (keyof CheckoutValues)[][] = [
  ['fullName', 'phone', 'email'],
  ['division', 'district', 'thana', 'road', 'house', 'instructions'],
  [],
  ['transactionId'],
  [],
];

export default function Checkout() {
  const { user, profile } = useAuthStore();
  const { items, ready } = useCartStore();
  const { settings, ready: catReady, players, patches } = useCatalogStore();
  const { lines, subtotal, hasIssue } = useCartPricing();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const saved = useCollection<Address>(user ? collection(db, 'users', user.uid, 'addresses') : null, [user?.uid]);

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    mode: 'onTouched',
    defaultValues: {
      fullName: profile?.name ?? '',
      phone: profile?.phone ?? '',
      email: user?.email ?? '',
      division: '',
      district: '',
      thana: '',
      road: '',
      house: '',
      instructions: '',
      transactionId: '',
    },
  });
  const v = form.watch();
  const e = form.formState.errors;
  const zone: DeliveryZone = classifyZone(v.district ?? '', v.thana ?? '');
  const delivery = settings.deliveryCharges[zone];
  const total = subtotal + delivery;
  const advance = settings.advancePayment;
  const remaining = Math.max(total - advance, 0);
  const districts = DIVISIONS[v.division] ?? [];

  const summaryLines: OrderLine[] = useMemo(
    () =>
      lines.map(({ item, unit, total: t }) => {
        const nn = nameNumberInfo(item.nameNumber, players, settings);
        const itemPatches = item.patchIds
          .map((id) => patches.find((p) => p.id === id))
          .filter(Boolean)
          .map((p) => ({ id: p!.id, name: p!.name, price: p!.price }));
        const patchTotal = itemPatches.reduce((sum, p) => sum + p.price, 0);
        return {
          productId: item.productId,
          slug: item.slug,
          name: item.name,
          image: item.image,
          edition: item.edition,
          sleeve: item.sleeve,
          size: item.size,
          quantity: item.quantity,
          basePrice: Math.max(0, unit - nn.price - patchTotal),
          nameNumberLabel: nn.label,
          nameNumberPrice: nn.price,
          patches: itemPatches,
          unitPrice: unit,
          lineTotal: t,
        };
      }),
    [lines, players, patches, settings]
  );

  if (!ready || !catReady) return <div className="container-x py-12"><Skeleton className="h-96" /></div>;
  if (!items.length) {
    return (
      <div className="container-x py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out"
          description="Your cart is empty."
          action={<Link to="/shop" className={buttonVariants({ size: 'lg' })}>Browse jerseys</Link>}
        />
      </div>
    );
  }
  if (hasIssue) return <Navigate to="/cart" replace />;

  const next = async () => {
    const ok = await form.trigger(FIELDS[step]);
    if (ok) {
      setStep((s) => Math.min(4, s + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(settings.bkashNumber);
      setCopied(true);
      toast.success('bKash number copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy. Select the number and copy it manually.');
    }
  };
  const useSaved = (id: string) => {
    const a = saved.data.find((x) => x.id === id);
    if (!a) return;
    form.setValue('division', a.division);
    form.setValue('district', a.district);
    form.setValue('thana', a.thana);
    form.setValue('road', a.road);
    form.setValue('house', a.house);
    form.setValue('instructions', a.instructions ?? '');
    if (!form.getValues('fullName')) form.setValue('fullName', a.fullName);
    if (!form.getValues('phone')) form.setValue('phone', a.phone);
  };

  const place = form.handleSubmit(async (val) => {
    if (busy || !user) return;
    setBusy(true);
    setError(null);
    try {
      const orderId = `ORB-${Math.floor(100000 + Math.random() * 900000)}`;
      const now = Timestamp.now();

      await setDoc(doc(db, 'orders', orderId), {
        id: orderId,
        orderId,
        userId: user.uid,
        customerDetails: {
          fullName: val.fullName.trim(),
          phone: val.phone.trim(),
          email: val.email.trim(),
        },
        deliveryAddress: {
          division: val.division,
          district: val.district,
          thana: val.thana.trim(),
          road: val.road.trim(),
          house: val.house.trim(),
          instructions: val.instructions?.trim() || '',
        },
        deliveryZone: zone,
        items: summaryLines,
        subtotal,
        deliveryCharge: delivery,
        total,
        advanceAmount: advance,
        remainingAmount: remaining,
        transactionId: val.transactionId.trim().toUpperCase(),
        paymentMethod: 'bkash',
        paymentStatus: 'pending_verification',
        orderStatus: 'pending_payment_verification',
        stockState: 'reserved',
        statusHistory: [
          {
            status: 'pending_payment_verification',
            at: now,
            note: 'Order placed and awaiting bKash verification.',
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Update product stock in Firestore if the product document exists
      for (const item of summaryLines) {
        try {
          const pRef = doc(db, 'products', item.productId);
          const pSnap = await getDoc(pRef);
          if (pSnap.exists()) {
            const data = pSnap.data();
            const currentStock = Number(data?.sizesAndStock?.[item.size] ?? 0);
            const nextStock = Math.max(0, currentStock - item.quantity);
            await updateDoc(pRef, {
              [`sizesAndStock.${item.size}`]: nextStock,
            });
          }
        } catch {
          // Skip stock update if product only exists in local demo catalog
        }
      }

      // Clear cart in Firestore and local store
      await setDoc(doc(db, 'carts', user.uid), { items: [], updatedAt: serverTimestamp() });
      useCartStore.getState().clearLocal();

      // Add notification for the customer
      try {
        await addDoc(collection(db, 'notifications'), {
          userId: user.uid,
          title: 'Order received',
          body: `Your order ${orderId} has been placed and is awaiting bKash verification.`,
          orderId,
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Ignore non-critical notification failure
      }

      nav(`/order-success?order=${encodeURIComponent(orderId)}`, { replace: true });
    } catch (err) {
      setError(errMessage(err));
      toast.error(errMessage(err));
    } finally {
      setBusy(false);
    }
  });

  return (
    <div className="container-x py-8 lg:py-12">
      <h1 className="display text-4xl sm:text-5xl">Checkout</h1>
      <ol className="mt-8 flex gap-2 overflow-x-auto no-scrollbar" aria-label="Checkout steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1" aria-current={i === step ? 'step' : undefined}>
            <button type="button" disabled={i > step} onClick={() => setStep(i)} className="w-full text-left">
              <span className={cn('block h-1.5 rounded-full', i <= step ? 'bg-foreground' : 'bg-border')} />
              <span className={cn('mt-2 flex items-center gap-1.5 whitespace-nowrap text-sm font-medium', i > step && 'text-muted-foreground')}>
                {i < step ? <Check className="h-4 w-4" /> : <span className="tabular-nums">{i + 1}.</span>}
                {s}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_400px]">
        <form onSubmit={(ev) => ev.preventDefault()} noValidate className="space-y-6">
          {step === 0 && (
            <section className="space-y-4">
              <h2 className="display text-2xl">Your details</h2>
              <Field label="Full name" error={e.fullName?.message}>
                <Input autoComplete="name" aria-invalid={!!e.fullName} {...form.register('fullName')} />
              </Field>
              <Field label="Phone number" error={e.phone?.message} hint="We call this number to confirm delivery.">
                <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" aria-invalid={!!e.phone} {...form.register('phone')} />
              </Field>
              <Field label="Email address" error={e.email?.message}>
                <Input type="email" autoComplete="email" aria-invalid={!!e.email} {...form.register('email')} />
              </Field>
            </section>
          )}

          {step === 1 && (
            <section className="space-y-4">
              <h2 className="display text-2xl">Delivery address</h2>
              {saved.data.length > 0 && (
                <Field label="Use a saved address">
                  <Select defaultValue="" onChange={(ev) => useSaved(ev.target.value)}>
                    <option value="">Choose a saved address</option>
                    {saved.data.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}: {a.house}, {a.road}, {a.thana}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Division" error={e.division?.message}>
                  <Select
                    aria-invalid={!!e.division}
                    {...form.register('division', {
                      onChange: () => {
                        form.setValue('district', '');
                        form.setValue('thana', '');
                      },
                    })}
                  >
                    <option value="">Select division</option>
                    {Object.keys(DIVISIONS).map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="District (Zila)" error={e.district?.message}>
                  <Select
                    disabled={!v.division}
                    aria-invalid={!!e.district}
                    {...form.register('district', { onChange: () => form.setValue('thana', '') })}
                  >
                    <option value="">Select district</option>
                    {districts.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Thana / Upazila" error={e.thana?.message}>
                {v.district === 'Dhaka' ? (
                  <Select aria-invalid={!!e.thana} {...form.register('thana')}>
                    <option value="">Select thana</option>
                    {DHAKA_THANAS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </Select>
                ) : (
                  <Input placeholder="Type your thana or upazila" aria-invalid={!!e.thana} {...form.register('thana')} />
                )}
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Road / Area" error={e.road?.message}>
                  <Input autoComplete="address-line1" aria-invalid={!!e.road} {...form.register('road')} />
                </Field>
                <Field label="House number / Building" error={e.house?.message}>
                  <Input autoComplete="address-line2" aria-invalid={!!e.house} {...form.register('house')} />
                </Field>
              </div>
              <Field label="Additional delivery instructions" error={e.instructions?.message} hint="Optional. Landmarks, gate code, preferred time.">
                <Textarea rows={3} {...form.register('instructions')} />
              </Field>
            </section>
          )}

          {step === 2 && (
            <section className="space-y-4">
              <h2 className="display text-2xl">Delivery charge</h2>
              <p className="text-sm text-muted-foreground">Your charge is set by your delivery address. To change it, go back and update your district or thana.</p>
              <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Delivery location">
                {(Object.keys(ZONE_LABEL) as DeliveryZone[]).map((z) => (
                  <div key={z} role="radio" aria-checked={z === zone} className={cn('rounded-panel border p-4', z === zone ? 'border-foreground bg-secondary ring-1 ring-foreground' : 'border-border opacity-50')}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{ZONE_LABEL[z]}</span>
                      {z === zone && <Check className="h-4 w-4" />}
                    </div>
                    <p className="display mt-2 text-2xl">{formatBDT(settings.deliveryCharges[z])}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{ZONE_HINT[z]}</p>
                  </div>
                ))}
              </div>
              <p className="rounded-lg bg-secondary p-4 text-sm">
                Delivering to <strong>{v.thana}, {v.district}</strong>: <strong>{ZONE_LABEL[zone]}</strong> at {formatBDT(delivery)}.
              </p>
            </section>
          )}

          {step === 3 && (
            <section className="space-y-5">
              <h2 className="display text-2xl">Advance payment by bKash</h2>
              <div className="rounded-panel bg-secondary p-5">
                <p className="text-sm text-muted-foreground">Send {formatBDT(advance)} (Send Money) to</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="display-wide text-3xl tabular-nums sm:text-4xl">{settings.bkashNumber}</span>
                  <Button variant="outline" size="sm" onClick={copy} aria-label="Copy bKash number">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <ol className="mt-5 list-decimal space-y-1.5 pl-5 text-sm">
                  <li>Open the bKash app or dial *247#.</li>
                  <li>Choose <strong>Send Money</strong> and enter the number above.</li>
                  <li>Enter the amount: <strong>{formatBDT(advance)}</strong>.</li>
                  <li>Confirm with your PIN, then copy the <strong>transaction ID (TrxID)</strong> from the confirmation SMS.</li>
                  <li>Paste it below.</li>
                </ol>
              </div>
              <Field label="bKash transaction ID" error={e.transactionId?.message} hint="Required. We verify it against our bKash account before confirming your order.">
                <Input placeholder="e.g. 8N7A6D5EE4" autoCapitalize="characters" autoComplete="off" aria-invalid={!!e.transactionId} className="uppercase" {...form.register('transactionId')} />
              </Field>
              <p className="text-sm text-muted-foreground">
                Entering a transaction ID does not confirm payment. Your order is saved as <strong>Pending verification</strong> until our team checks it.
              </p>
            </section>
          )}

          {step === 4 && (
            <section className="space-y-5">
              <h2 className="display text-2xl">Review your order</h2>
              <div className="rounded-panel border border-border p-5">
                <OrderLines items={summaryLines} />
              </div>
              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <div className="rounded-panel border border-border p-5">
                  <h3 className="mb-2 font-bold">Contact</h3>
                  <p>{v.fullName}</p>
                  <p>{v.phone}</p>
                  <p>{v.email}</p>
                </div>
                <div className="rounded-panel border border-border p-5">
                  <h3 className="mb-2 font-bold">Deliver to</h3>
                  <p>{v.house}, {v.road}</p>
                  <p>{v.thana}, {v.district}, {v.division}</p>
                  {v.instructions && <p className="mt-1 text-muted-foreground">{v.instructions}</p>}
                </div>
                <div className="rounded-panel border border-border p-5 sm:col-span-2">
                  <h3 className="mb-2 font-bold">Advance payment</h3>
                  <p>
                    {formatBDT(advance)} by bKash to {settings.bkashNumber}. Transaction ID: <strong className="uppercase">{v.transactionId}</strong>
                  </p>
                </div>
              </div>
              {error && (
                <p role="alert" className="rounded-lg border border-danger/40 bg-danger/5 p-4 text-sm font-medium text-danger">
                  {error} <Link to="/cart" className="underline">Review your cart</Link>
                </p>
              )}
            </section>
          )}

          <div className="flex items-center justify-between border-t border-border pt-6">
            {step > 0 ? <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button> : <Link to="/cart" className={buttonVariants({ variant: 'outline' })}>Back to cart</Link>}
            {step < 4 ? <Button size="lg" onClick={next}>Continue</Button> : <Button size="lg" variant="accent" loading={busy} onClick={place}>Place order</Button>}
          </div>
        </form>

        <aside className="h-fit rounded-panel bg-secondary p-6 lg:sticky lg:top-32">
          <h2 className="mb-4 text-lg font-bold">Order summary</h2>
          <ul className="mb-4 space-y-3 border-b border-border pb-4 text-sm">
            {summaryLines.map((l, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span className="min-w-0 truncate">{l.quantity} x {l.name} ({l.size})</span>
                <span className="tabular-nums">{formatBDT(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <Totals subtotal={subtotal} delivery={delivery} total={total} advance={advance} remaining={remaining} deliveryLabel={step >= 2 && v.district ? ZONE_LABEL[zone] : undefined} />
          {step < 2 && <p className="mt-3 text-xs text-muted-foreground">Delivery shown for Inside Dhaka until you enter your address.</p>}
        </aside>
      </div>
    </div>
  );
}