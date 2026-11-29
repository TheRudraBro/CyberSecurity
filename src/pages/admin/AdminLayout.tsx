import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { BarChart3, ClipboardList, ExternalLink, LayoutGrid, Menu, MessageSquare, Moon, Palette, Settings, ShirtIcon, Sun, Tag, Users, Warehouse } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Logo } from '@/components/layout/Logo';
import { useThemeStore } from '@/store/theme';
import { cn } from '@/lib/utils';

const items = [
  { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/products', label: 'Products', icon: ShirtIcon },
  { to: '/admin/inventory', label: 'Inventory', icon: Warehouse },
  { to: '/admin/categories', label: 'Categories', icon: LayoutGrid },
  { to: '/admin/patches', label: 'Patches', icon: Tag },
  { to: '/admin/customization', label: 'Customization', icon: Palette },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin" className="flex flex-col gap-0.5">
      {items.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate} className={({ isActive }) => cn('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground', isActive && 'bg-secondary text-foreground')}>
          <n.icon className="h-4 w-4" />{n.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useThemeStore();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border p-4 lg:flex">
        <div className="mb-2 px-3 py-3"><Logo /><p className="mt-1 text-xs text-muted-foreground">Admin</p></div>
        <Nav />
        <Link to="/" className="mt-auto flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground"><ExternalLink className="h-4 w-4" />View store</Link>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background px-4 lg:justify-end">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open admin menu" onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></Button>
          <span className="lg:hidden"><Logo /></span>
          <Button variant="ghost" size="icon" className="ml-auto lg:ml-0" aria-label="Toggle theme" onClick={toggle}>{theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</Button>
        </header>
        <main className="p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent side="right" className="max-w-xs p-4"><DialogTitle className="mb-4 px-3">Admin</DialogTitle><Nav onNavigate={() => setOpen(false)} /></DialogContent></Dialog>
    </div>
  );
}
