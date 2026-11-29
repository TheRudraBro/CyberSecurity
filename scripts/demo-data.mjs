// Demo catalogue for ORBRIC. Everything seeded from this file carries isDemo: true
// so it can be removed in one command (npm run seed:purge).
// Artwork is generated illustrations in generic colours: no crests, sponsors or licensed marks.

export const SETTINGS = {
  storeName: 'ORBRIC',
  tagline: 'THE HOME OF FOOTBALL CULTURE.',
  logoUrl: '',
  accentColor: '#D9FF43',
  contact: { phone: '+880 1568-931456', email: 'support@orbric.example', address: 'Dhaka, Bangladesh', hours: 'Daily, 10am to 9pm' },
  social: { facebook: 'https://facebook.com', instagram: 'https://instagram.com', youtube: 'https://youtube.com', x: 'https://x.com' },
  deliveryCharges: { insideDhaka: 70, outsideDhaka: 130, subcity: 100 },
  advancePayment: 200,
  bkashNumber: '01568931456',
  customNameNumberPrice: 250,
  sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  defaultPrices: {
    player: { half: 1150, full: 1250 },
    fan: { half: 850, full: 950 },
    retro: { half: 1350, full: 1450 },
  },
  banners: [
    { id: 'b1', title: 'Retro season is open', subtitle: 'Heritage collars, classic cuts and the shirts that defined an era.', image: '/demo/banners/retro.svg', link: '/shop?edition=retro', cta: 'Shop retro' },
    { id: 'b2', title: 'Make it yours', subtitle: 'Add a name, a number and the patches you want. Priced live as you build.', image: '/demo/banners/custom.svg', link: '/shop?edition=player', cta: 'Customize a jersey' },
  ],
};

export const CATEGORIES = [
  { id: 'player-edition', name: 'Player Edition', description: 'Match-spec cut and fabric, built like the kit on the pitch.', order: 1, art: ['real-madrid-player-edition-2627', 'barcelona-player-edition-2627'], bg: '#E8EEF9' },
  { id: 'fan-edition', name: 'Fan Edition', description: 'Relaxed fit and breathable knit for the stands and the street.', order: 2, art: ['barcelona-fan-edition-away-2627', 'argentina-fan-edition-away-2026'], bg: '#F6F0DA' },
  { id: 'national-kit', name: 'National Kit', description: 'The colours of your country, season after season.', order: 3, art: ['argentina-home-2026', 'brazil-home-2026'], bg: '#E3F1EA' },
  { id: 'club-kit', name: 'Club Kit', description: 'This season\u2019s home shirts from the clubs you follow.', order: 4, art: ['liverpool-home-2627', 'real-madrid-home-2627'], bg: '#F7E4E4' },
  { id: 'club-retro', name: 'Club Retro', description: 'Classic club shirts from the seasons fans still talk about.', order: 5, art: ['ac-milan-retro-1988', 'manchester-united-retro-1999'], bg: '#EFE9DD' },
  { id: 'national-retro', name: 'National Retro', description: 'Tournament-winning shirts and the legends who wore them.', order: 6, art: ['brazil-retro-2002', 'germany-retro-1990'], bg: '#E8E4F2' },
];

const P = (slug, name, team, entity, season, kit, edition, category, c, pattern, extra = {}) =>
  ({ slug, name, team, entity, season, kit, edition, category, c, pattern, ...extra });

export const PRODUCTS = [
  // National kits
  P('argentina-home-2026', 'Argentina Home 2026', 'Argentina', 'national', '2026', 'home', 'fan', 'national-kit', ['#8EC5F0', '#FFFFFF', '#F2B705'], 'stripes', { collar: 'crew', best: true, feat: true, sold: 142 }),
  P('brazil-home-2026', 'Brazil Home 2026', 'Brazil', 'national', '2026', 'home', 'fan', 'national-kit', ['#F7D117', '#0A7F3F', '#0B2E7A'], 'solid', { collar: 'v', feat: true, trend: true, sold: 118 }),
  P('france-home-2026', 'France Home 2026', 'France', 'national', '2026', 'home', 'fan', 'national-kit', ['#14275E', '#FFFFFF', '#D7263D'], 'band', { collar: 'crew', sold: 76, sale: 0.1 }),
  P('portugal-home-2026', 'Portugal Home 2026', 'Portugal', 'national', '2026', 'home', 'fan', 'national-kit', ['#B3122B', '#0B6B3A', '#F2C230'], 'solid', { collar: 'v', trend: true, sold: 97 }),
  P('germany-home-2026', 'Germany Home 2026', 'Germany', 'national', '2026', 'home', 'fan', 'national-kit', ['#F5F5F2', '#161616', '#C8102E'], 'band', { collar: 'crew', sold: 61 }),
  P('spain-home-2026', 'Spain Home 2026', 'Spain', 'national', '2026', 'home', 'fan', 'national-kit', ['#C8102E', '#F4C20D', '#1C2A5E'], 'solid', { collar: 'crew', sold: 54 }),
  // Club kits
  P('real-madrid-home-2627', 'Real Madrid Home 26/27', 'Real Madrid', 'club', '26/27', 'home', 'fan', 'club-kit', ['#F7F7F5', '#1E2E5C', '#C9A227'], 'solid', { collar: 'v', best: true, feat: true, sold: 188 }),
  P('barcelona-home-2627', 'Barcelona Home 26/27', 'Barcelona', 'club', '26/27', 'home', 'fan', 'club-kit', ['#1B4E9B', '#9B1B47', '#F2C230'], 'stripes', { collar: 'crew', best: true, trend: true, sold: 171 }),
  P('manchester-united-home-2627', 'Manchester United Home 26/27', 'Manchester United', 'club', '26/27', 'home', 'fan', 'club-kit', ['#D4202B', '#FFFFFF', '#111111'], 'solid', { collar: 'polo', feat: true, sold: 132 }),
  P('liverpool-home-2627', 'Liverpool Home 26/27', 'Liverpool', 'club', '26/27', 'home', 'fan', 'club-kit', ['#C8102E', '#A60D25', '#EDEDED'], 'pin', { collar: 'v', trend: true, sold: 120, sale: 0.1 }),
  P('arsenal-home-2627', 'Arsenal Home 26/27', 'Arsenal', 'club', '26/27', 'home', 'fan', 'club-kit', ['#E1262D', '#FFFFFF', '#0B1F4B'], 'solid', { collar: 'crew', sleeve: '#FFFFFF', sold: 109 }),
  P('bayern-munich-home-2627', 'Bayern Munich Home 26/27', 'Bayern Munich', 'club', '26/27', 'home', 'fan', 'club-kit', ['#D3212D', '#FFFFFF', '#0B3A8C'], 'solid', { collar: 'polo', sold: 70 }),
  // Club retro
  P('ac-milan-retro-1988', 'AC Milan Retro 1988/89', 'AC Milan', 'club', '1988/89', 'home', 'retro', 'club-retro', ['#D7141A', '#101010', '#FFFFFF'], 'stripes', { collar: 'polo', best: true, feat: true, sold: 99 }),
  P('real-madrid-retro-2001', 'Real Madrid Retro 2001/02', 'Real Madrid', 'club', '2001/02', 'home', 'retro', 'club-retro', ['#F6F3EA', '#2B3F8C', '#D4AF37'], 'solid', { collar: 'polo', feat: true, sold: 84 }),
  P('manchester-united-retro-1999', 'Manchester United Retro 1998/99', 'Manchester United', 'club', '1998/99', 'home', 'retro', 'club-retro', ['#D4202B', '#FFFFFF', '#111111'], 'solid', { collar: 'polo', trend: true, sold: 112 }),
  P('barcelona-retro-2009', 'Barcelona Retro 2008/09', 'Barcelona', 'club', '2008/09', 'home', 'retro', 'club-retro', ['#1E3F8F', '#A0173F', '#F2C230'], 'stripes', { collar: 'crew', sold: 90, sale: 0.1 }),
  P('liverpool-retro-2005', 'Liverpool Retro 2004/05', 'Liverpool', 'club', '2004/05', 'home', 'retro', 'club-retro', ['#C8102E', '#C8102E', '#E9E9E9'], 'pin', { collar: 'polo', sold: 66 }),
  P('juventus-retro-1997', 'Juventus Retro 1996/97', 'Juventus', 'club', '1996/97', 'home', 'retro', 'club-retro', ['#F2F2F2', '#111111', '#C9A227'], 'stripes', { collar: 'polo', sold: 58 }),
  // National retro
  P('brazil-retro-2002', 'Brazil 2002 Retro', 'Brazil', 'national', '2002', 'home', 'retro', 'national-retro', ['#F6D50E', '#0A7F3F', '#1A3FA0'], 'solid', { collar: 'polo', best: true, feat: true, trend: true, sold: 160 }),
  P('argentina-retro-1986', 'Argentina 1986 Retro', 'Argentina', 'national', '1986', 'home', 'retro', 'national-retro', ['#8EC5F0', '#FFFFFF', '#111111'], 'stripes', { collar: 'polo', best: true, sold: 148, soldOut: true }),
  P('germany-retro-1990', 'Germany 1990 Retro', 'Germany', 'national', '1990', 'home', 'retro', 'national-retro', ['#F3F3F0', '#161616', '#C8102E'], 'zigzag', { collar: 'polo', feat: true, sold: 73 }),
  P('france-retro-1998', 'France 1998 Retro', 'France', 'national', '1998', 'home', 'retro', 'national-retro', ['#14275E', '#FFFFFF', '#D7263D'], 'band', { collar: 'polo', trend: true, sold: 95 }),
  P('netherlands-retro-1988', 'Netherlands 1988 Retro', 'Netherlands', 'national', '1988', 'home', 'retro', 'national-retro', ['#F36F21', '#FFFFFF', '#111111'], 'solid', { collar: 'polo', sold: 51 }),
  P('italy-retro-2006', 'Italy 2006 Retro', 'Italy', 'national', '2006', 'home', 'retro', 'national-retro', ['#1F59B7', '#F5F5F5', '#C9A227'], 'solid', { collar: 'crew', sold: 63 }),
  // Player edition
  P('real-madrid-player-edition-2627', 'Real Madrid Home 26/27 Player Edition', 'Real Madrid', 'club', '26/27', 'home', 'player', 'player-edition', ['#F7F7F5', '#1E2E5C', '#C9A227'], 'solid', { collar: 'v', best: true, feat: true, sold: 126 }),
  P('barcelona-player-edition-2627', 'Barcelona Home 26/27 Player Edition', 'Barcelona', 'club', '26/27', 'home', 'player', 'player-edition', ['#1B4E9B', '#9B1B47', '#F2C230'], 'stripes', { collar: 'crew', feat: true, trend: true, sold: 117 }),
  P('manchester-city-player-edition-2627', 'Manchester City Home 26/27 Player Edition', 'Manchester City', 'club', '26/27', 'home', 'player', 'player-edition', ['#7DB7E8', '#FFFFFF', '#0C2A56'], 'solid', { collar: 'crew', sold: 88, sale: 0.1 }),
  P('arsenal-player-edition-2627', 'Arsenal Home 26/27 Player Edition', 'Arsenal', 'club', '26/27', 'home', 'player', 'player-edition', ['#E1262D', '#FFFFFF', '#0B1F4B'], 'solid', { collar: 'crew', sleeve: '#FFFFFF', sold: 79 }),
  P('bayern-munich-player-edition-2627', 'Bayern Munich Home 26/27 Player Edition', 'Bayern Munich', 'club', '26/27', 'home', 'player', 'player-edition', ['#D3212D', '#FFFFFF', '#0B3A8C'], 'solid', { collar: 'v', sold: 52 }),
  P('argentina-player-edition-2026', 'Argentina Home 2026 Player Edition', 'Argentina', 'national', '2026', 'home', 'player', 'player-edition', ['#8EC5F0', '#FFFFFF', '#F2B705'], 'stripes', { collar: 'crew', trend: true, sold: 101 }),
  // Fan edition
  P('real-madrid-fan-edition-away-2627', 'Real Madrid Away 26/27 Fan Edition', 'Real Madrid', 'club', '26/27', 'away', 'fan', 'fan-edition', ['#1A1F3C', '#C9A227', '#E9E9E9'], 'solid', { collar: 'v', feat: true, sold: 92 }),
  P('barcelona-fan-edition-away-2627', 'Barcelona Away 26/27 Fan Edition', 'Barcelona', 'club', '26/27', 'away', 'fan', 'fan-edition', ['#F2C230', '#1B3A8C', '#9B1B47'], 'solid', { collar: 'crew', trend: true, sold: 104 }),
  P('argentina-fan-edition-away-2026', 'Argentina Away 2026 Fan Edition', 'Argentina', 'national', '2026', 'away', 'fan', 'fan-edition', ['#3A2478', '#8EC5F0', '#F2B705'], 'solid', { collar: 'v', sold: 86, sale: 0.1 }),
  P('brazil-fan-edition-away-2026', 'Brazil Away 2026 Fan Edition', 'Brazil', 'national', '2026', 'away', 'fan', 'fan-edition', ['#0B3B8C', '#F7D117', '#0A7F3F'], 'solid', { collar: 'crew', sold: 73 }),
  P('liverpool-fan-edition-third-2627', 'Liverpool Third 26/27 Fan Edition', 'Liverpool', 'club', '26/27', 'third', 'fan', 'fan-edition', ['#2B2B2B', '#C8102E', '#E9E9E9'], 'pin', { collar: 'v', sold: 60 }),
  P('manchester-united-fan-edition-third-2627', 'Manchester United Third 26/27 Fan Edition', 'Manchester United', 'club', '26/27', 'third', 'fan', 'fan-edition', ['#0E7C6B', '#F2F2F2', '#111111'], 'solid', { collar: 'polo', sold: 57 }),
];

export const PATCHES = [
  { id: 'ucl', name: 'UEFA Champions League Patch', abbr: 'UCL', colors: ['#0B1F5C', '#FFFFFF'], price: 100 },
  { id: 'la-liga', name: 'La Liga Patch', abbr: 'LL', colors: ['#E4452B', '#FFFFFF'], price: 100 },
  { id: 'uefa-foundation', name: 'UEFA Foundation Patch', abbr: 'UF', colors: ['#1B6FB5', '#FFFFFF'], price: 100 },
  { id: 'premier-league', name: 'Premier League Patch', abbr: 'PL', colors: ['#3B0A5C', '#FFFFFF'], price: 100 },
  { id: 'world-cup', name: 'FIFA World Cup Patch', abbr: 'WC', colors: ['#B8860B', '#FFFFFF'], price: 100 },
  { id: 'europa-league', name: 'UEFA Europa League Patch', abbr: 'UEL', colors: ['#E8730C', '#FFFFFF'], price: 100 },
];

export const PLAYERS = [
  { id: 'ronaldo-7', playerName: 'Ronaldo', playerNumber: '7', price: 250, teams: ['Portugal'] },
  { id: 'messi-10', playerName: 'Messi', playerNumber: '10', price: 250, teams: ['Argentina', 'Barcelona'] },
  { id: 'mbappe-10', playerName: 'Mbappe', playerNumber: '10', price: 250, teams: ['France', 'Real Madrid'] },
  { id: 'neymar-10', playerName: 'Neymar', playerNumber: '10', price: 250, teams: ['Brazil', 'Barcelona'] },
  { id: 'vinicius-7', playerName: 'Vinicius Jr', playerNumber: '7', price: 250, teams: ['Brazil', 'Real Madrid'] },
  { id: 'bellingham-5', playerName: 'Bellingham', playerNumber: '5', price: 250, teams: ['Real Madrid'] },
  { id: 'yamal-19', playerName: 'Yamal', playerNumber: '19', price: 250, teams: ['Barcelona', 'Spain'] },
  { id: 'salah-11', playerName: 'Salah', playerNumber: '11', price: 250, teams: ['Liverpool'] },
];

export const REVIEWS = [
  { slug: 'argentina-home-2026', name: 'Tanvir Ahmed', rating: 5, text: 'Colour is exactly like the photos and the stitching on the numbers is clean. Arrived in Dhaka in two days.' },
  { slug: 'real-madrid-home-2627', name: 'Nabila Rahman', rating: 5, text: 'Bought it with the Champions League patch. Very good quality for the price and the fit is true to size.' },
  { slug: 'barcelona-home-2627', name: 'Sakib Hasan', rating: 4, text: 'Fabric is light and breathable. Sleeves run a little tight, so size up if you prefer a relaxed fit.' },
  { slug: 'brazil-retro-2002', name: 'Imran Hossain', rating: 5, text: 'The retro collar is spot on. Feels like a proper throwback and the cotton blend is soft.' },
  { slug: 'ac-milan-retro-1988', name: 'Rafiul Karim', rating: 5, text: 'Stripes are sharp and the printing did not crack after a few washes.' },
  { slug: 'real-madrid-player-edition-2627', name: 'Ayesha Siddika', rating: 4, text: 'Player edition feels noticeably lighter than the fan version. Slim cut, so order one size up.' },
  { slug: 'liverpool-home-2627', name: 'Mahmudul Islam', rating: 5, text: 'Got my name and number on it. Print is crisp and delivery updates came through on time.' },
  { slug: 'manchester-united-retro-1999', name: 'Zahid Chowdhury', rating: 3, text: 'Great design. Delivery to Chattogram took a little longer than I expected.' },
];
