import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function Hero() {
  const reduce = useReducedMotion();
  const words = ['Wear', 'your', 'passion.'];
  return (
    <section className="container-x pb-12 pt-6 lg:pb-20 lg:pt-12">
      <div className="grid items-center gap-8 lg:grid-cols-[1.12fr_1fr] lg:gap-6">
        <div className="order-2 lg:order-1">
          <h1 className="display-wide text-[clamp(2.7rem,6.6vw,5.9rem)] uppercase" aria-label="Wear your passion.">
            {words.map((w, i) => (
              <span key={w} className="block overflow-hidden pb-[0.06em]" aria-hidden>
                <motion.span className="block" initial={reduce ? false : { y: '108%' }} animate={{ y: 0 }} transition={{ delay: 0.08 * i, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>{w}</motion.span>
              </span>
            ))}
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
            From legendary clubs to national pride. Discover the jerseys that define football culture.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className={cn(buttonVariants({ size: 'lg' }))}>Shop collection</Link>
            <Link to="/shop?edition=retro" className={cn(buttonVariants({ size: 'lg', variant: 'outline' }))}>Explore retro</Link>
          </div>
        </div>
        <div className="relative order-1 aspect-square w-full overflow-hidden rounded-panel bg-secondary lg:order-2">
          <motion.img
            src="/jerseys/ronaldo.jpg"
            alt="Ronaldo and Messi wearing football jerseys"
            className="absolute inset-0 h-full w-full object-contain object-bottom pt-3"
            initial={reduce ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
          />
        </div>
      </div>
    </section>
  );
}