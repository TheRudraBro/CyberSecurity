import { Hero } from '@/components/home/Hero';
import { CategoryGrid, Collections, HomeReviews, Newsletter, PromoBanners, TeamWall } from '@/components/home/Sections';
import { useCatalogStore } from '@/store/catalog';
import { ErrorState } from '@/components/ui/misc';

export default function Home() {
  const error = useCatalogStore((s) => s.error);
  return (
    <>
      <Hero />
      {error && <div className="container-x"><ErrorState message={`Products could not be loaded. ${error}`} /></div>}
      <CategoryGrid />
      <Collections />
      <PromoBanners />
      <TeamWall />
      <HomeReviews />
      <Newsletter />
    </>
  );
}
