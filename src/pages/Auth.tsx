import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthStore } from '@/store/auth';
import { errMessage } from '@/lib/utils';

const safeRedirect = (r: string | null) => (r && r.startsWith('/') && !r.startsWith('//') ? r : '/account');

const loginSchema = z.object({ email: z.string().trim().email('Enter a valid email'), password: z.string().min(1, 'Enter your password') });
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(6, 'Use at least 6 characters'),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });

function GoogleButton({ onDone }: { onDone?: () => void }) {
  const google = useAuthStore((s) => s.google);
  const [busy, setBusy] = useState(false);
  return (
    <Button variant="outline" size="lg" className="w-full" loading={busy} onClick={async () => {
      setBusy(true);
      try { await google(); onDone?.(); } catch (e) { const m = errMessage(e); if (m !== 'Sign-in was cancelled.') toast.error(m); } finally { setBusy(false); }
    }}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden><path fill="#4285F4" d="M22.5 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.300v2.700h3.600c2.100-1.900 3.200-4.800 3.200-8z" /><path fill="#34A853" d="M12 23c3 0 5.500-1 7.300-2.700l-3.600-2.700c-1 .7-2.300 1.100-3.700 1.100-2.800 0-5.300-1.900-6.100-4.500H2.200v2.800A11 11 0 0 0 12 23z" /><path fill="#FBBC05" d="M5.900 14.200a6.600 6.600 0 0 1 0-4.200V7.200H2.200a11 11 0 0 0 0 9.800l3.700-2.800z" /><path fill="#EA4335" d="M12 5.400c1.600 0 3 .6 4.200 1.600l3.100-3.100A11 11 0 0 0 2.200 7.200L5.900 10c.8-2.600 3.300-4.600 6.100-4.600z" /></svg>
      Continue with Google
    </Button>
  );
}

function LoginForm({ redirect }: { redirect: string }) {
  const { signIn } = useAuthStore();
  const nav = useNavigate();
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  const e = form.formState.errors;
  const submit = form.handleSubmit(async (v) => {
    try { await signIn(v.email, v.password); nav(redirect, { replace: true }); } catch (err) { toast.error(errMessage(err)); }
  });
  return (
    <div className="space-y-4">
      <GoogleButton />
      <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or use email<span className="h-px flex-1 bg-border" /></div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email" error={e.email?.message}><Input type="email" autoComplete="email" aria-invalid={!!e.email} {...form.register('email')} /></Field>
        <Field label="Password" error={e.password?.message}><Input type="password" autoComplete="current-password" aria-invalid={!!e.password} {...form.register('password')} /></Field>
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-medium underline underline-offset-4">Forgot password?</Link></div>
        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>Sign in</Button>
      </form>
    </div>
  );
}

function RegisterForm({ redirect }: { redirect: string }) {
  const { signUp } = useAuthStore();
  const nav = useNavigate();
  const form = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });
  const e = form.formState.errors;
  const submit = form.handleSubmit(async (v) => {
    try { await signUp(v.name, v.email, v.password); toast.success('Welcome to ORBRIC!'); nav(redirect, { replace: true }); } catch (err) { toast.error(errMessage(err)); }
  });
  return (
    <div className="space-y-4">
      <GoogleButton />
      <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or use email<span className="h-px flex-1 bg-border" /></div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Full name" error={e.name?.message}><Input autoComplete="name" aria-invalid={!!e.name} {...form.register('name')} /></Field>
        <Field label="Email" error={e.email?.message}><Input type="email" autoComplete="email" aria-invalid={!!e.email} {...form.register('email')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" error={e.password?.message}><Input type="password" autoComplete="new-password" aria-invalid={!!e.password} {...form.register('password')} /></Field>
          <Field label="Confirm password" error={e.confirm?.message}><Input type="password" autoComplete="new-password" aria-invalid={!!e.confirm} {...form.register('confirm')} /></Field>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>Create account</Button>
      </form>
    </div>
  );
}

export default function AuthPage({ initial = 'login' }: { initial?: 'login' | 'register' }) {
  const [sp] = useSearchParams();
  const redirect = safeRedirect(sp.get('redirect'));
  const { user, ready } = useAuthStore();
  const [tab, setTab] = useState(initial);
  const nav = useNavigate();
  if (ready && user) return <Navigate to={redirect} replace />;
  return (
    <div className="container-x py-8 lg:py-14">
      <div className="grid overflow-hidden rounded-panel border border-border lg:grid-cols-[1fr_1.1fr]">
        <div className="relative hidden bg-foreground p-12 text-background lg:flex lg:flex-col lg:justify-between">
          <h1 className="display-wide text-6xl uppercase">Your<br />matchday<br />starts<br />here.</h1>
          <p className="max-w-xs text-background/70">Save jerseys to your wishlist, build custom prints and track every order in one place.</p>
          <img src="/brand/hero.svg" alt="" aria-hidden className="pointer-events-none absolute -bottom-10 -right-16 w-[26rem] opacity-90" />
        </div>
        <div className="p-6 sm:p-10 lg:p-14">
          <Tabs value={tab} onValueChange={(v) => { setTab(v as 'login' | 'register'); nav(`/${v}${sp.toString() ? `?${sp}` : ''}`, { replace: true }); }}>
            <TabsList className="w-full"><TabsTrigger value="login" className="flex-1">Sign in</TabsTrigger><TabsTrigger value="register" className="flex-1">Sign up</TabsTrigger></TabsList>
            <TabsContent value="login"><h2 className="display mb-1 text-3xl">Welcome back</h2><p className="mb-6 text-sm text-muted-foreground">Sign in to add to cart, save favourites and check out.</p><LoginForm redirect={redirect} /></TabsContent>
            <TabsContent value="register"><h2 className="display mb-1 text-3xl">Create your account</h2><p className="mb-6 text-sm text-muted-foreground">It takes a minute. Browsing never needs an account.</p><RegisterForm redirect={redirect} /></TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

export function ForgotPassword() {
  const reset = useAuthStore((s) => s.reset);
  const [sent, setSent] = useState<string | null>(null);
  const form = useForm<{ email: string }>({ resolver: zodResolver(z.object({ email: z.string().trim().email('Enter a valid email') })) });
  const submit = form.handleSubmit(async ({ email }) => {
    try { await reset(email); setSent(email); } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'auth/user-not-found') setSent(email); else toast.error(errMessage(err));
    }
  });
  return (
    <div className="container-x flex justify-center py-14">
      <div className="w-full max-w-md">
        {sent ? (
          <div className="text-center"><MailCheck className="mx-auto mb-4 h-10 w-10" /><h1 className="display text-3xl">Check your inbox</h1><p className="mt-3 text-muted-foreground">If an account exists for {sent}, we sent a link to reset your password.</p><Link to="/login" className="mt-6 inline-block font-semibold underline underline-offset-4">Back to sign in</Link></div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <h1 className="display text-3xl">Reset your password</h1>
            <p className="text-sm text-muted-foreground">Enter your email and we will send you a reset link.</p>
            <Field label="Email" error={form.formState.errors.email?.message}><Input type="email" autoComplete="email" {...form.register('email')} /></Field>
            <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>Send reset link</Button>
            <p className="text-center text-sm"><Link to="/login" className="font-semibold underline underline-offset-4">Back to sign in</Link></p>
          </form>
        )}
      </div>
    </div>
  );
}
