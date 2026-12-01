import { Timestamp } from 'firebase/firestore';
import { DEFAULT_SETTINGS } from './constants';
import type {
  Category,
  Edition,
  EntityType,
  KitType,
  Patch,
  PlayerCustomization,
  Product,
  Review,
  StoreSettings,
} from './types';

export const DEMO_SETTINGS: StoreSettings = {
  ...DEFAULT_SETTINGS,
  contact: {
    phone: '+880 1568-931456',
    email: 'support@orbric.example',
    address: 'Dhaka, Bangladesh',
    hours: 'Daily, 10am to 9pm',
  },
  social: {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    youtube: 'https://youtube.com',
    x: 'https://x.com',
  },
  banners: [
    {
      id: 'b1',
      title: 'Retro season is open',
      subtitle: 'Heritage collars, classic cuts and the shirts that defined an era.',
      image: '/demo/banners/retro.svg',
      link: '/shop?edition=retro',
      cta: 'Shop retro',
    },
    {
      id: 'b2',
      title: 'Make it yours',
      subtitle: 'Add a name, a number and the patches you want. Priced live as you build.',
      image: '/demo/banners/custom.svg',
      link: '/shop?edition=player',
      cta: 'Customize a jersey',
    },
  ],
};

export const DEMO_CATEGORIES: Category[] = [
  {
    id: 'player-edition',
    name: 'Player Edition',
    slug: 'player-edition',
    description: 'Match-spec cut and fabric, built like the kit on the pitch.',
    image: '/demo/categories/player-edition.svg',
    order: 1,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'fan-edition',
    name: 'Fan Edition',
    slug: 'fan-edition',
    description: 'Relaxed fit and breathable knit for the stands and the street.',
    image: '/demo/categories/fan-edition.svg',
    order: 2,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'national-kit',
    name: 'National Kit',
    slug: 'national-kit',
    description: 'The colours of your country, season after season.',
    image: '/demo/categories/national-kit.svg',
    order: 3,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'club-kit',
    name: 'Club Kit',
    slug: 'club-kit',
    description: 'This season’s home shirts from the clubs you follow.',
    image: '/demo/categories/club-kit.svg',
    order: 4,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'club-retro',
    name: 'Club Retro',
    slug: 'club-retro',
    description: 'Classic club shirts from the seasons fans still talk about.',
    image: '/demo/categories/club-retro.svg',
    order: 5,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'national-retro',
    name: 'National Retro',
    slug: 'national-retro',
    description: 'Tournament-winning shirts and the legends who wore them.',
    image: '/demo/categories/national-retro.svg',
    order: 6,
    isActive: true,
    isDemo: true,
  },
];

interface RawProduct {
  slug: string;
  name: string;
  team: string;
  entity: EntityType;
  season: string;
  kit: KitType;
  edition: Edition;
  category: string;
  best?: boolean;
  feat?: boolean;
  trend?: boolean;
  sold: number;
  sale?: number;
  soldOut?: boolean;
}

const RAW_PRODUCTS: RawProduct[] = [
  // National kits
  { slug: 'argentina-home-2026', name: 'Argentina Home 2026', team: 'Argentina', entity: 'national', season: '2026', kit: 'home', edition: 'fan', category: 'national-kit', best: true, feat: true, sold: 142 },
  { slug: 'brazil-home-2026', name: 'Brazil Home 2026', team: 'Brazil', entity: 'national', season: '2026', kit: 'home', edition: 'fan', category: 'national-kit', feat: true, trend: true, sold: 118 },
  { slug: 'france-home-2026', name: 'France Home 2026', team: 'France', entity: 'national', season: '2026', kit: 'home', edition: 'fan', category: 'national-kit', sold: 76, sale: 0.1 },
  { slug: 'portugal-home-2026', name: 'Portugal Home 2026', team: 'Portugal', entity: 'national', season: '2026', kit: 'home', edition: 'fan', category: 'national-kit', trend: true, sold: 97 },
  { slug: 'germany-home-2026', name: 'Germany Home 2026', team: 'Germany', entity: 'national', season: '2026', kit: 'home', edition: 'fan', category: 'national-kit', sold: 61 },
  { slug: 'spain-home-2026', name: 'Spain Home 2026', team: 'Spain', entity: 'national', season: '2026', kit: 'home', edition: 'fan', category: 'national-kit', sold: 54 },

  // Club kits
  { slug: 'real-madrid-home-2627', name: 'Real Madrid Home 26/27', team: 'Real Madrid', entity: 'club', season: '26/27', kit: 'home', edition: 'fan', category: 'club-kit', best: true, feat: true, sold: 188 },
  { slug: 'barcelona-home-2627', name: 'Barcelona Home 26/27', team: 'Barcelona', entity: 'club', season: '26/27', kit: 'home', edition: 'fan', category: 'club-kit', best: true, trend: true, sold: 171 },
  { slug: 'manchester-united-home-2627', name: 'Manchester United Home 26/27', team: 'Manchester United', entity: 'club', season: '26/27', kit: 'home', edition: 'fan', category: 'club-kit', feat: true, sold: 132 },
  { slug: 'liverpool-home-2627', name: 'Liverpool Home 26/27', team: 'Liverpool', entity: 'club', season: '26/27', kit: 'home', edition: 'fan', category: 'club-kit', trend: true, sold: 120, sale: 0.1 },
  { slug: 'arsenal-home-2627', name: 'Arsenal Home 26/27', team: 'Arsenal', entity: 'club', season: '26/27', kit: 'home', edition: 'fan', category: 'club-kit', sold: 109 },
  { slug: 'bayern-munich-home-2627', name: 'Bayern Munich Home 26/27', team: 'Bayern Munich', entity: 'club', season: '26/27', kit: 'home', edition: 'fan', category: 'club-kit', sold: 70 },

  // Club retro
  { slug: 'ac-milan-retro-1988', name: 'AC Milan Retro 1988/89', team: 'AC Milan', entity: 'club', season: '1988/89', kit: 'home', edition: 'retro', category: 'club-retro', best: true, feat: true, sold: 99 },
  { slug: 'real-madrid-retro-2001', name: 'Real Madrid Retro 2001/02', team: 'Real Madrid', entity: 'club', season: '2001/02', kit: 'home', edition: 'retro', category: 'club-retro', feat: true, sold: 84 },
  { slug: 'manchester-united-retro-1999', name: 'Manchester United Retro 1998/99', team: 'Manchester United', entity: 'club', season: '1998/99', kit: 'home', edition: 'retro', category: 'club-retro', trend: true, sold: 112 },
  { slug: 'barcelona-retro-2009', name: 'Barcelona Retro 2008/09', team: 'Barcelona', entity: 'club', season: '2008/09', kit: 'home', edition: 'retro', category: 'club-retro', sold: 90, sale: 0.1 },
  { slug: 'liverpool-retro-2005', name: 'Liverpool Retro 2004/05', team: 'Liverpool', entity: 'club', season: '2004/05', kit: 'home', edition: 'retro', category: 'club-retro', sold: 66 },
  { slug: 'juventus-retro-1997', name: 'Juventus Retro 1996/97', team: 'Juventus', entity: 'club', season: '1996/97', kit: 'home', edition: 'retro', category: 'club-retro', sold: 58 },

  // National retro
  { slug: 'brazil-retro-2002', name: 'Brazil 2002 Retro', team: 'Brazil', entity: 'national', season: '2002', kit: 'home', edition: 'retro', category: 'national-retro', best: true, feat: true, trend: true, sold: 160 },
  { slug: 'argentina-retro-1986', name: 'Argentina 1986 Retro', team: 'Argentina', entity: 'national', season: '1986', kit: 'home', edition: 'retro', category: 'national-retro', best: true, sold: 148, soldOut: true },
  { slug: 'germany-retro-1990', name: 'Germany 1990 Retro', team: 'Germany', entity: 'national', season: '1990', kit: 'home', edition: 'retro', category: 'national-retro', feat: true, sold: 73 },
  { slug: 'france-retro-1998', name: 'France 1998 Retro', team: 'France', entity: 'national', season: '1998', kit: 'home', edition: 'retro', category: 'national-retro', trend: true, sold: 95 },
  { slug: 'netherlands-retro-1988', name: 'Netherlands 1988 Retro', team: 'Netherlands', entity: 'national', season: '1988', kit: 'home', edition: 'retro', category: 'national-retro', sold: 51 },
  { slug: 'italy-retro-2006', name: 'Italy 2006 Retro', team: 'Italy', entity: 'national', season: '2006', kit: 'home', edition: 'retro', category: 'national-retro', sold: 63 },

  // Player edition
  { slug: 'real-madrid-player-edition-2627', name: 'Real Madrid Home 26/27 Player Edition', team: 'Real Madrid', entity: 'club', season: '26/27', kit: 'home', edition: 'player', category: 'player-edition', best: true, feat: true, sold: 126 },
  { slug: 'barcelona-player-edition-2627', name: 'Barcelona Home 26/27 Player Edition', team: 'Barcelona', entity: 'club', season: '26/27', kit: 'home', edition: 'player', category: 'player-edition', feat: true, trend: true, sold: 117 },
  { slug: 'manchester-city-player-edition-2627', name: 'Manchester City Home 26/27 Player Edition', team: 'Manchester City', entity: 'club', season: '26/27', kit: 'home', edition: 'player', category: 'player-edition', sold: 88, sale: 0.1 },
  { slug: 'arsenal-player-edition-2627', name: 'Arsenal Home 26/27 Player Edition', team: 'Arsenal', entity: 'club', season: '26/27', kit: 'home', edition: 'player', category: 'player-edition', sold: 79 },
  { slug: 'bayern-munich-player-edition-2627', name: 'Bayern Munich Home 26/27 Player Edition', team: 'Bayern Munich', entity: 'club', season: '26/27', kit: 'home', edition: 'player', category: 'player-edition', sold: 52 },
  { slug: 'argentina-player-edition-2026', name: 'Argentina Home 2026 Player Edition', team: 'Argentina', entity: 'national', season: '2026', kit: 'home', edition: 'player', category: 'player-edition', trend: true, sold: 101 },

  // Fan edition
  { slug: 'real-madrid-fan-edition-away-2627', name: 'Real Madrid Away 26/27 Fan Edition', team: 'Real Madrid', entity: 'club', season: '26/27', kit: 'away', edition: 'fan', category: 'fan-edition', feat: true, sold: 92 },
  { slug: 'barcelona-fan-edition-away-2627', name: 'Barcelona Away 26/27 Fan Edition', team: 'Barcelona', entity: 'club', season: '26/27', kit: 'away', edition: 'fan', category: 'fan-edition', trend: true, sold: 104 },
  { slug: 'argentina-fan-edition-away-2026', name: 'Argentina Away 2026 Fan Edition', team: 'Argentina', entity: 'national', season: '2026', kit: 'away', edition: 'fan', category: 'fan-edition', sold: 86, sale: 0.1 },
  { slug: 'brazil-fan-edition-away-2026', name: 'Brazil Away 2026 Fan Edition', team: 'Brazil', entity: 'national', season: '2026', kit: 'away', edition: 'fan', category: 'fan-edition', sold: 73 },
  { slug: 'liverpool-fan-edition-third-2627', name: 'Liverpool Third 26/27 Fan Edition', team: 'Liverpool', entity: 'club', season: '26/27', kit: 'third', edition: 'fan', category: 'fan-edition', sold: 60 },
  { slug: 'manchester-united-fan-edition-third-2627', name: 'Manchester United Third 26/27 Fan Edition', team: 'Manchester United', entity: 'club', season: '26/27', kit: 'third', edition: 'fan', category: 'fan-edition', sold: 57 },
];

const EDITION_DESC: Record<Edition, string> = {
  player: 'Match-spec athletic fit with lightweight breathable micro-mesh panels, heat-applied details and articulated seams.',
  fan: 'Standard stadium fit crafted from soft moisture-wicking interlock polyester for everyday comfort.',
  retro: 'Authentic heritage silhouette featuring classic collar construction, heavyweight knit and era-accurate detailing.',
};

const BASE_TIME = Date.now();

export const DEMO_PRODUCTS: Product[] = RAW_PRODUCTS.map((p, idx) => {
  const baseHalf = DEFAULT_SETTINGS.defaultPrices[p.edition].half;
  const baseFull = DEFAULT_SETTINGS.defaultPrices[p.edition].full;
  return {
    id: p.slug,
    name: p.name,
    slug: p.slug,
    categoryId: p.category,
    clubOrCountry: p.team,
    entityType: p.entity,
    season: p.season,
    kitType: p.kit,
    edition: p.edition,
    description: `${p.name} (${p.season} ${p.kit.toUpperCase()}). ${EDITION_DESC[p.edition]}`,
    images: [`/demo/jerseys/${p.slug}-front.svg`, `/demo/jerseys/${p.slug}-back.svg`],
    sleeveOptions: ['half', 'full'],
    prices: { half: baseHalf, full: baseFull },
    ...(p.sale
      ? {
          discountPrices: {
            half: Math.round(baseHalf * (1 - p.sale)),
            full: Math.round(baseFull * (1 - p.sale)),
          },
        }
      : {}),
    sizesAndStock: p.soldOut
      ? { S: 0, M: 0, L: 0, XL: 0, XXL: 0 }
      : { S: 8, M: 15, L: 18, XL: 10, XXL: 5 },
    isFeatured: Boolean(p.feat),
    isBestSeller: Boolean(p.best),
    isTrending: Boolean(p.trend),
    isActive: true,
    isDemo: true,
    ratingAvg: Number((4.6 + (idx % 5) * 0.1).toFixed(1)),
    ratingCount: 12 + (idx % 19),
    soldCount: p.sold,
    createdAt: Timestamp.fromMillis(BASE_TIME - idx * 3600 * 1000 * 6),
  };
});

export const DEMO_PATCHES: Patch[] = [
  { id: 'ucl', name: 'UEFA Champions League Patch', image: '/demo/patches/ucl.svg', price: 100, isActive: true, isDemo: true },
  { id: 'la-liga', name: 'La Liga Patch', image: '/demo/patches/la-liga.svg', price: 100, isActive: true, isDemo: true },
  { id: 'uefa-foundation', name: 'UEFA Foundation Patch', image: '/demo/patches/uefa-foundation.svg', price: 100, isActive: true, isDemo: true },
  { id: 'premier-league', name: 'Premier League Patch', image: '/demo/patches/premier-league.svg', price: 100, isActive: true, isDemo: true },
  { id: 'world-cup', name: 'FIFA World Cup Patch', image: '/demo/patches/world-cup.svg', price: 100, isActive: true, isDemo: true },
  { id: 'europa-league', name: 'UEFA Europa League Patch', image: '/demo/patches/europa-league.svg', price: 100, isActive: true, isDemo: true },
];

export const DEMO_PLAYERS: PlayerCustomization[] = [
  { id: 'messi-10', playerName: 'MESSI', playerNumber: '10', price: 250, teams: ['Argentina', 'Barcelona'], isActive: true, isDemo: true },
  { id: 'ronaldo-7', playerName: 'RONALDO', playerNumber: '7', price: 250, teams: ['Portugal', 'Real Madrid', 'Manchester United'], isActive: true, isDemo: true },
  { id: 'mbappe-9', playerName: 'MBAPPÉ', playerNumber: '9', price: 250, teams: ['Real Madrid', 'France'], isActive: true, isDemo: true },
  { id: 'bellingham-5', playerName: 'BELLINGHAM', playerNumber: '5', price: 250, teams: ['Real Madrid'], isActive: true, isDemo: true },
  { id: 'yamal-19', playerName: 'LAMINE YAMAL', playerNumber: '19', price: 250, teams: ['Barcelona', 'Spain'], isActive: true, isDemo: true },
  { id: 'neymar-10', playerName: 'NEYMAR JR', playerNumber: '10', price: 250, teams: ['Brazil', 'Barcelona'], isActive: true, isDemo: true },
  { id: 'haaland-9', playerName: 'HAALAND', playerNumber: '9', price: 250, teams: ['Manchester City'], isActive: true, isDemo: true },
  { id: 'salah-11', playerName: 'M. SALAH', playerNumber: '11', price: 250, teams: ['Liverpool'], isActive: true, isDemo: true },
];

export const DEMO_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    productId: 'argentina-home-2026',
    productName: 'Argentina Home 2026',
    orderId: 'ORD-DEMO-101',
    userId: 'demo-u1',
    customerName: 'Tanvir Ahmed',
    customerPhoto: '',
    rating: 5,
    reviewText: 'Fabric quality and stitching are top-notch. Delivered inside Dhaka within 24 hours.',
    images: [],
    isPublished: true,
    isDemo: true,
    createdAt: Timestamp.fromMillis(BASE_TIME - 86400000 * 2),
  },
  {
    id: 'rev-2',
    productId: 'real-madrid-player-edition-2627',
    productName: 'Real Madrid Home 26/27 Player Edition',
    orderId: 'ORD-DEMO-102',
    userId: 'demo-u2',
    customerName: 'Rafiqul Islam',
    customerPhoto: '',
    rating: 5,
    reviewText: 'Player edition fit is spot on. Added UCL patch and custom name print—came out super clean.',
    images: [],
    isPublished: true,
    isDemo: true,
    createdAt: Timestamp.fromMillis(BASE_TIME - 86400000 * 4),
  },
  {
    id: 'rev-3',
    productId: 'ac-milan-retro-1988',
    productName: 'AC Milan Retro 1988/89',
    orderId: 'ORD-DEMO-103',
    userId: 'demo-u3',
    customerName: 'Nayeem Hasan',
    customerPhoto: '',
    rating: 5,
    reviewText: 'Heavyweight retro collar feels authentic. Easily my favourite pickup from the retro drop.',
    images: [],
    isPublished: true,
    isDemo: true,
    createdAt: Timestamp.fromMillis(BASE_TIME - 86400000 * 6),
  },
];