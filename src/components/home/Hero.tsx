import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SearchBar } from '@/components/layout/SearchBar';
import { SafeImg } from '@/components/common/SafeImg';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// আপনার আগের Hero.tsx-এ যে ইমেজ পাথটি ছিল সেটি এখানে রাখুন
const HERO_IMAGE = '/jerseys/messi.jpg';

export function Hero() {
  return (
    <section
      aria-label="Featured collection"
      className="relative isolate flex min-h-[440px] w-full items-center bg-black text-white sm:min-h-[520px] lg:min-h-[600px]"
    >
      {/* Full-bleed background image + black overlay */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <SafeImg
          src={HERO_IMAGE}
          alt="ORBRIC football jerseys"
          loading="eager"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/45" />
      </div>

      {/* Content & Search overlay */}
      <div className="container-x w-full py-14 sm:py-20 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-white/90 backdrop-blur-sm">
            2026 Season &amp; Retro Kits
          </p>

          <h1 className="display mt-4 text-3xl tracking-tight text-white sm:text-5xl lg:text-6xl">
            Exclusive Jersey Collection
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:mt-4 sm:text-base">
           International Kits, Club Jerseys, Retro Classics and More.
          </p>

          {/* Search bar over hero image (z-30 keeps dropdown visible on mobile) */}
          <div className="relative z-30 mx-auto mt-6 w-full max-w-xl text-left sm:mt-8">
            <SearchBar className="w-full [&_input]:h-12 [&_input]:rounded-full [&_input]:border-white/20 [&_input]:bg-background [&_input]:text-foreground [&_input]:shadow-2xl sm:[&_input]:h-14" />
          </div>

          {/* Mobile-stable quick action links */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:mt-7 sm:gap-3">
            <Link
              to="/shop"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'min-h-[44px] bg-accent px-6 font-bold text-accent-foreground hover:bg-accent/90'
              )}
            >
              Shop All Jerseys
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link
              to="/shop?edition=retro"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'min-h-[44px] border-white/30 bg-white/10 px-6 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white'
              )}
            >
              Retro Collection
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}