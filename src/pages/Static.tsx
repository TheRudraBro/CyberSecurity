import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/form';
import { db } from '@/lib/firebase';
import { useCatalogStore } from '@/store/catalog';
import { errMessage, formatBDT } from '@/lib/utils';

export function About() {
  const s = useCatalogStore((x) => x.settings);
  const steps = [
    ['Choose and customize', 'Pick your jersey, sleeve and size. Add a name and number or patches if you want them. The price updates as you go.'],
    [`Pay ${formatBDT(s.advancePayment)} by bKash`, 'Send the advance to our bKash number and enter the transaction ID at checkout.'],
    ['We verify and confirm', 'Our team checks your payment, confirms the order and starts preparing it. You see every status change in your account.'],
    ['Delivery and final payment', 'Your jersey arrives at your door. You pay the remaining amount on delivery.'],
  ];
  return (
    <div className="container-x py-12 lg:py-20">
      <h1 className="display-wide max-w-4xl text-[clamp(2.5rem,7vw,6rem)]">{s.tagline}</h1>
      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <div className="space-y-5 text-lg leading-relaxed">
          <p>{s.storeName} is a Bangladeshi football jersey store for people who care about the details: the weave of a collar, the year printed on a hem, the colour of a stripe.</p>
          <p>We stock national team and club shirts in player, fan and retro editions, and let you add the name, number and competition patches that make a shirt yours.</p>
          <p className="text-base text-muted-foreground">{s.storeName} is an independent retailer. Club and national team names describe the products we sell and do not imply any affiliation or endorsement.</p>
        </div>
        <div>
          <h2 className="display mb-6 text-2xl">How an order works</h2>
          <ol className="divide-y divide-border border-y border-border">
            {steps.map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-3 py-5"><span className="display text-2xl text-muted-foreground">{i + 1}</span><div><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></div></li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

const schema = z.object({ name: z.string().trim().min(2, 'Enter your name'), email: z.string().trim().email('Enter a valid email'), message: z.string().trim().min(10, 'Tell us a little more (10+ characters)').max(1500) });

export function Contact() {
  const c = useCatalogStore((x) => x.settings.contact);
  const [sent, setSent] = useState(false);
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const e = form.formState.errors;
  const submit = form.handleSubmit(async (v) => {
    try { await addDoc(collection(db, 'contactMessages'), { ...v, createdAt: serverTimestamp() }); setSent(true); form.reset(); } catch (err) { toast.error(errMessage(err)); }
  });
  const rows = [[Phone, c.phone], [Mail, c.email], [MapPin, c.address], [Clock, c.hours]] as const;
  return (
    <div className="container-x py-12 lg:py-20">
      <h1 className="display text-4xl sm:text-6xl">Talk to us</h1>
      <p className="mt-3 max-w-lg text-muted-foreground">Questions about sizing, an order or a custom print? Send a message and we will get back to you.</p>
      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <ul className="space-y-5">{rows.filter(([, t]) => t).map(([Icon, t], i) => <li key={i} className="flex items-center gap-4"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary"><Icon className="h-5 w-5" /></span><span>{t}</span></li>)}</ul>
        {sent ? (
          <div className="rounded-panel bg-secondary p-8"><h2 className="display text-2xl">Message sent</h2><p className="mt-2 text-muted-foreground">Thanks for reaching out. We reply within one working day.</p><Button className="mt-6" variant="outline" onClick={() => setSent(false)}>Send another message</Button></div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Name" error={e.name?.message}><Input autoComplete="name" aria-invalid={!!e.name} {...form.register('name')} /></Field>
            <Field label="Email" error={e.email?.message}><Input type="email" autoComplete="email" aria-invalid={!!e.email} {...form.register('email')} /></Field>
            <Field label="Message" error={e.message?.message}><Textarea rows={6} aria-invalid={!!e.message} {...form.register('message')} /></Field>
            <Button type="submit" size="lg" loading={form.formState.isSubmitting}>Send message</Button>
          </form>
        )}
      </div>
    </div>
  );
}
