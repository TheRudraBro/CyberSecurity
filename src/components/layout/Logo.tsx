import { Link } from 'react-router-dom';
import { useCatalogStore } from '@/store/catalog';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  const s = useCatalogStore((x) => x.settings);
  return (
    <Link to="/" aria-label={`${s.storeName} home`} className={cn('inline-flex items-center gap-2', className)}>
      {s.logoUrl ? (
        <img src={s.logoUrl} alt={s.storeName} className="h-7 w-auto" />
      ) : (
        <>
          <span className="relative h-[22px] w-[22px] rounded-full border-[5px] border-foreground" aria-hidden>
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-background" />
          </span>
          <span className="display-wide text-[22px] uppercase">{s.storeName}</span>
        </>
      )}
    </Link>
  );
}
