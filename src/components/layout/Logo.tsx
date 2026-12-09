import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      aria-label="Kuttush Elite Shop Home"
      className={cn(
        'inline-flex shrink-0 items-center focus-visible:outline-none',
        className
      )}
    >
      <img
        src="/jerseys/kuttushelite.png"
        alt="Kuttush Elite Shop"
        draggable={false}
        className="h-11 w-auto max-w-[135px] object-contain object-left min-[390px]:h-12 min-[390px]:max-w-[155px] sm:h-[52px] sm:max-w-[195px] lg:h-14 lg:max-w-[230px]"
      />
    </Link>
  );
}