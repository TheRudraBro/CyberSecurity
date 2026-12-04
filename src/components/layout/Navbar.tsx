import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import * as DM from '@radix-ui/react-dropdown-menu';
import { Bell, Heart, LayoutDashboard, LogOut, Menu, Moon, Package, Search, ShoppingBag, Sun, User, X } from 'lucide-react';
import { Logo } from './Logo';
import { SearchBar } from './SearchBar';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useAuthStore } from '@/store/auth';
import { useCartStore } from '@/store/cart';
import { useWishlistStore } from '@/store/wishlist';
import { useThemeStore } from '@/store/theme';
import { useUIStore } from '@/store/ui';
import { useCollection } from '@/hooks/useCollection';
import { collection, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { cn } from '@/lib/utils';
import type { AppNotification } from '@/lib/types';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop', end: true },
  { to: '/category/national-kit', label: 'National Jerseys' },
  { to: '/category/club-kit', label: 'Club Jerseys' },
  { to: '/shop?edition=retro', label: 'Retro Collection', query: true },
];

function NotificationDot() {
  const uid = useAuthStore((s) => s.user?.uid);
  const { data } = useCollection<AppNotification>(uid ? query(collection(db, 'notifications'), where('userId', '==', uid), where('read', '==', false)) : null, [uid]);
  return (
    <Link to="/account/notifications" aria-label={`Notifications${data.length ? `, ${data.length} unread` : ''}`} className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'relative hidden h-9 w-9 sm:inline-flex lg:h-10 lg:w-10')}>
      <Bell className="h-5 w-5" />
      {data.length > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-background" />}
    </Link>
  );
}

export function Navbar() {
  const { user, profile, isAdmin, logout } = useAuthStore();
  const cartCount = useCartStore((s) => s.items.reduce((a, i) => a + i.quantity, 0));
  const wishCount = useWishlistStore((s) => s.ids.length);
  const { theme, toggle } = useThemeStore();
  const { mobileNav, setMobileNav } = useUIStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const loc = useLocation();
  const initial = (profile?.name || user?.displayName || user?.email || '?').charAt(0).toUpperCase();
  const photo = profile?.photoURL || user?.photoURL;

  const badge = (n: number) => n > 0 && (
    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-foreground ring-2 ring-background sm:h-[18px] sm:min-w-[18px] sm:text-[10px]">
      {n > 99 ? '99+' : n}
    </span>
  );

  const mobileIconBtn = 'h-8 w-8 shrink-0 p-0 sm:h-10 sm:w-10';

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="container-x flex h-14 items-center gap-1 px-2.5 sm:h-16 sm:gap-3 sm:px-6 lg:gap-6 lg:px-10">
        <Button variant="ghost" size="icon" className={cn(mobileIconBtn, 'lg:hidden')} aria-label="Open menu" onClick={() => setMobileNav(true)}>
          <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
        </Button>

        <div className="shrink-0 whitespace-nowrap [&_a]:whitespace-nowrap [&_a]:!text-[20px] sm:[&_a]:!text-2xl [&_span]:whitespace-nowrap [&_span]:!text-[20px] sm:[&_span]:!text-2xl">
          <Logo />
        </div>

        <nav className="ml-2 hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((l) => {
            const isActive = l.query ? loc.pathname === '/shop' && loc.search.includes('edition=retro') : undefined;
            return (
              <NavLink key={l.label} to={l.to} end={l.end}
                className={({ isActive: a }) => cn('rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground', (isActive ?? (a && !(l.to === '/shop' && loc.search.includes('edition=retro')))) && 'bg-secondary text-foreground')}>
                {l.label}
              </NavLink>
            );
          })}
        </nav>

        <SearchBar className="mx-2 hidden max-w-md flex-1 md:block" />

        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Button variant="ghost" size="icon" className={cn(mobileIconBtn, 'md:hidden')} aria-label="Search" onClick={() => setSearchOpen((v) => !v)}>
            {searchOpen ? <X className="h-4 w-4 sm:h-5 sm:w-5" /> : <Search className="h-4 w-4 sm:h-5 sm:w-5" />}
          </Button>
          <Button variant="ghost" size="icon" className={mobileIconBtn} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} onClick={toggle}>
            {theme === 'dark' ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}
          </Button>
          <Link to="/account/wishlist" aria-label={`Wishlist, ${wishCount} items`} className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), mobileIconBtn, 'relative')}>
            <Heart className="h-4 w-4 sm:h-5 sm:w-5" />
            {badge(wishCount)}
          </Link>
          <Link to="/cart" aria-label={`Cart, ${cartCount} items`} className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), mobileIconBtn, 'relative')}>
            <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" />
            {badge(cartCount)}
          </Link>
          {user && <NotificationDot />}
          {user ? (
            <DM.Root>
              <DM.Trigger asChild>
                <button aria-label="Account menu" className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-foreground text-xs font-bold text-background sm:h-9 sm:w-9 sm:text-sm">
                  {photo ? <img src={photo} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : initial}
                </button>
              </DM.Trigger>
              <DM.Portal>
                <DM.Content align="end" sideOffset={8} className="z-50 w-56 rounded-panel border border-border bg-background p-1.5 shadow-xl">
                  <div className="px-3 py-2"><p className="truncate text-sm font-semibold">{profile?.name || 'Your account'}</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div>
                  <DM.Separator className="my-1 h-px bg-border" />
                  {[
                    { to: '/account', icon: User, label: 'My account' },
                    { to: '/account/orders', icon: Package, label: 'My orders' },
                    { to: '/account/wishlist', icon: Heart, label: 'Wishlist' },
                    { to: '/account/notifications', icon: Bell, label: 'Notifications' },
                    ...(isAdmin ? [{ to: '/admin', icon: LayoutDashboard, label: 'Admin dashboard' }] : []),
                  ].map((i) => (
                    <DM.Item key={i.to} asChild><Link to={i.to} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-secondary"><i.icon className="h-4 w-4" />{i.label}</Link></DM.Item>
                  ))}
                  <DM.Separator className="my-1 h-px bg-border" />
                  <DM.Item onSelect={() => logout()} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-secondary"><LogOut className="h-4 w-4" />Sign out</DM.Item>
                </DM.Content>
              </DM.Portal>
            </DM.Root>
          ) : (
            <Link to="/login" className={cn(buttonVariants({ size: 'sm' }), 'ml-1 h-8 shrink-0 whitespace-nowrap px-2.5 text-xs sm:h-9 sm:px-3.5 sm:text-sm')}>
              Sign in
            </Link>
          )}
        </div>
      </div>
      {searchOpen && <div className="border-t border-border p-3 md:hidden"><SearchBar autoFocus onDone={() => setSearchOpen(false)} /></div>}

      <Dialog open={mobileNav} onOpenChange={setMobileNav}>
        <DialogContent side="right" className="max-w-xs p-6">
          <DialogTitle className="mb-6">Menu</DialogTitle>
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {links.map((l) => (
              <Link key={l.label} to={l.to} onClick={() => setMobileNav(false)} className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-secondary">
                {l.label}
              </Link>
            ))}
            <Link to="/about" onClick={() => setMobileNav(false)} className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-secondary">About</Link>
            <Link to="/contact" onClick={() => setMobileNav(false)} className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-secondary">Contact</Link>
            {user && (
              <>
                <div className="my-2 h-px bg-border" />
                <Link to="/account" onClick={() => setMobileNav(false)} className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-secondary">My Account</Link>
                <Link to="/account/orders" onClick={() => setMobileNav(false)} className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-secondary">My Orders</Link>
                <Link to="/account/notifications" onClick={() => setMobileNav(false)} className="rounded-lg px-3 py-2.5 text-base font-semibold hover:bg-secondary">Notifications</Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setMobileNav(false)} className="rounded-lg px-3 py-2.5 text-base font-semibold text-primary hover:bg-secondary">Admin Dashboard</Link>
                )}
              </>
            )}
          </nav>
        </DialogContent>
      </Dialog>
    </header>
  );
}