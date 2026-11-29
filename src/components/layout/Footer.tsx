import { Link } from 'react-router-dom';
import { Facebook, Instagram, Twitter, Youtube } from 'lucide-react';
import { Logo } from './Logo';
import { useCatalogStore } from '@/store/catalog';

export function Footer() {
  const { settings: s, categories } = useCatalogStore();
  const socials = [
    { href: s.social.facebook, icon: Facebook, label: 'Facebook' },
    { href: s.social.instagram, icon: Instagram, label: 'Instagram' },
    { href: s.social.youtube, icon: Youtube, label: 'YouTube' },
    { href: s.social.x, icon: Twitter, label: 'X' },
  ].filter((x) => x.href);
  const col = 'text-sm text-muted-foreground transition-colors hover:text-foreground';
  return (
    <footer className="mt-24 border-t border-border bg-secondary">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="display mt-5 max-w-xs text-xl">{s.tagline}</p>
          <div className="mt-6 flex gap-2">
            {socials.map((x) => (
              <a key={x.label} href={x.href} target="_blank" rel="noreferrer noopener" aria-label={x.label} className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background transition-colors hover:bg-accent hover:text-accent-foreground"><x.icon className="h-4 w-4" /></a>
            ))}
          </div>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold">Shop</h4>
          <ul className="space-y-2.5">
            {categories.map((c) => <li key={c.id}><Link className={col} to={`/category/${c.slug || c.id}`}>{c.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold">Help</h4>
          <ul className="space-y-2.5">
            <li><Link className={col} to="/account/orders">Track an order</Link></li>
            <li><Link className={col} to="/contact">Contact us</Link></li>
            <li><Link className={col} to="/about">About {s.storeName}</Link></li>
            <li><Link className={col} to="/search">Search jerseys</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold">Visit and pay</h4>
          <ul className="space-y-2.5 text-sm text-muted-foreground">
            {s.contact.address && <li>{s.contact.address}</li>}
            {s.contact.phone && <li><a className={col} href={`tel:${s.contact.phone.replace(/\s/g, '')}`}>{s.contact.phone}</a></li>}
            {s.contact.email && <li><a className={col} href={`mailto:${s.contact.email}`}>{s.contact.email}</a></li>}
            {s.contact.hours && <li>{s.contact.hours}</li>}
            <li className="pt-2">Advance payment accepted by bKash.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-muted-foreground md:flex-row md:justify-between">
          <p>&copy; {new Date().getFullYear()} {s.storeName}. All rights reserved.</p>
          <p className="max-w-2xl">{s.storeName} is an independent retailer. Club and national team names are used only to describe products, and no affiliation or endorsement is implied. Items marked as demo listings use illustrative artwork.</p>
        </div>
      </div>
    </footer>
  );
}
