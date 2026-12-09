import { Timestamp } from "firebase/firestore";
import { DEFAULT_SETTINGS } from "@/lib/constants";
import type {
  Category,
  Patch,
  PlayerCustomization,
  Product,
  Review,
  StoreSettings,
} from "@/lib/types";

// ১. স্টোর সেটিংস (ডিফল্ট দাম, ফোন, বিকাশ নম্বর, ডেলিভারি চার্জ, ব্যানার)
export const STORE_SETTINGS: StoreSettings = {
  ...DEFAULT_SETTINGS,
  storeName: "Kuttush Elite Kits",
  tagline: "THE HOME OF FOOTBALL CULTURE.",
  bkashNumber: "01568931456",
  advancePayment: 200,
  customNameNumberPrice: 250,
  // এখান থেকে সব এডিশনের ডিফল্ট দাম নিয়ন্ত্রণ করতে পারবেন
  defaultPrices: {
    player: { half: 1150, full: 1250 },
    fan: { half: 850, full: 950 },
    retro: { half: 1350, full: 1450 },
  },
  deliveryCharges: {
    insideDhaka: 70,
    subcity: 100,
    outsideDhaka: 130,
  },
  contact: {
    phone: "+880 1568-931456",
    email: "support@kuttush.com",
    address: "Dhaka, Bangladesh",
    hours: "Daily, 10am to 9pm",
  },
  social: {
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    youtube: "",
    x: "",
  },
  banners: [
    // আপনার ব্যানার ছবি public/banners/ এ রেখে নিচের মতো যোগ করতে পারেন:
    // {
    //   id: 'banner-1',
    //   title: 'New Season Kits',
    //   subtitle: '2026/27 Home & Away jerseys now in stock.',
    //   image: '/banners/new-season.jpg',
    //   link: '/shop',
    //   cta: 'Shop now',
    // },
  ],
};

// ২. ক্যাটাগরি লিস্ট (প্রোডাক্টের categoryId এর সাথে id মিল থাকতে হবে)
export const STORE_CATEGORIES: Category[] = [
  {
    id: "player-edition",
    name: "Player Edition",
    slug: "player-edition",
    description: "Match-spec athletic fit and breathable fabric.",
    image: "/jerseys/real-madrid-home-front.jpg",
    order: 1,
    isActive: true,
  },
  {
    id: "fan-edition",
    name: "Fan Edition",
    slug: "fan-edition",
    description: "Relaxed stadium fit for everyday wear.",
    image: "/jerseys/barcelona-home-front.jpg",
    order: 2,
    isActive: true,
  },
  {
    id: "national-kit",
    name: "National Kit",
    slug: "national-kit",
    description: "Official colours of your national team.",
    image: "/jerseys/spain-away-front.jpg",
    order: 3,
    isActive: true,
  },
  {
    id: "club-kit",
    name: "Club Kit",
    slug: "club-kit",
    description: "Latest season shirts from top football clubs.",
    image: "/jerseys/miami-away-front.jpg",
    order: 4,
    isActive: true,
  },
  {
    id: "club-retro",
    name: "Club Retro",
    slug: "club-retro",
    description: "Classic club shirts from iconic seasons.",
    image: "/jerseys/real-madrid-12-13-away-front.jpg",
    order: 5,
    isActive: true,
  },
  {
    id: "national-retro",
    name: "National Retro",
    slug: "national-retro",
    description: "Historic tournament-winning national shirts.",
    image: "/jerseys/france-home-retro-front.jpg",
    order: 6,
    isActive: true,
  },
];

// ৩. আপনার আসল জার্সি লিস্ট (নতুন জার্সি যোগ করতে নিচের অবজেক্টটি কপি করে নিচে বসান)
export const STORE_PRODUCTS: Product[] = [
  {
    id: "real-madrid-home-26-27",
    name: "Real Madrid Home 26/27",
    slug: "real-madrid-home-26-27",
    categoryId: "club-kit", // উপরে থাকা category id দিন
    clubOrCountry: "Real Madrid",
    entityType: "club", // 'club' অথবা 'national'
    season: "26/27",
    kitType: "home", // 'home' | 'away' | 'third'
    edition: "player", // 'player' | 'fan' | 'retro' — এর ওপর ভিত্তি করে ডিফল্ট দাম নেবে
    description:
      "Real Madrid 2026/27 Home jersey. Soft breathable fabric with embroidered crest.",
    images: [
      "/jerseys/real-madrid-home-front.jpg",
      "/jerseys/real-madrid-home-back.jpg",
    ],
    sleeveOptions: ["half", "full"], // শুধু half থাকলে ['half'] দিন
    // এখানে prices দেওয়া হয়নি, তাই অটোমেটিক STORE_SETTINGS.defaultPrices থেকে দাম নেবে
    // ডিসকাউন্ট দিতে চাইলে নিচের discountPrices লাইনটি রাখুন, না চাইলে মুছে দিন:
    // discountPrices: { half: 750, full: 850 },
    sizesAndStock: { S: 10, M: 15, L: 15, XL: 8, XXL: 4 },
    isFeatured: true,
    isBestSeller: true, // true দিলে Home এর Best sellers সেকশনে দেখাবে
    isTrending: true, // true দিলে Home এর Trending সেকশনে দেখাবে
    isActive: true,
    soldCount: 25,
    createdAt: Timestamp.fromMillis(Date.now()),
  },
  {
    id: "real-madrid-third-26-27",
    name: "Real Madrid Third 26/27",
    slug: "real-madrid-third-26-27",
    categoryId: "club-kit", // উপরে থাকা category id দিন
    clubOrCountry: "Real Madrid",
    entityType: "club", // 'club' অথবা 'national'
    season: "26/27",
    kitType: "third", // 'home' | 'away' | 'third'
    edition: "player", // 'player' | 'fan' | 'retro' — এর ওপর ভিত্তি করে ডিফল্ট দাম নেবে
    description:
      "Real Madrid 2026/27 Third jersey. Soft breathable fabric with embroidered crest.",
    images: [
      "/jerseys/real-madrid-third-front.jpg",
      "/jerseys/real-madrid-third-back.jpg",
    ],
    sleeveOptions: ["half", "full"], // শুধু half থাকলে ['half'] দিন
    // এখানে prices দেওয়া হয়নি, তাই অটোমেটিক STORE_SETTINGS.defaultPrices থেকে দাম নেবে
    // ডিসকাউন্ট দিতে চাইলে নিচের discountPrices লাইনটি রাখুন, না চাইলে মুছে দিন:
    // discountPrices: { half: 750, full: 850 },
    sizesAndStock: { S: 10, M: 15, L: 15, XL: 8, XXL: 4 },
    isFeatured: true,
    isBestSeller: true, // true দিলে Home এর Best sellers সেকশনে দেখাবে
    isTrending: true, // true দিলে Home এর Trending সেকশনে দেখাবে
    isActive: true,
    soldCount: 25,
    createdAt: Timestamp.fromMillis(Date.now()),
  },
   {
    id: "barcelona-away-26-27",
    name: "Barcelona Away 26/27",
    slug: "barcelona-away-26-27",
    categoryId: "club-kit", 
    clubOrCountry: "Barcelona",
    entityType: "club", 
    season: "26/27",
    kitType: "away", 
    edition: "player", 
    description:
      "Barcelona 2026/27 Away jersey. Soft breathable fabric with embroidered crest.",
    images: [
      "/jerseys/barcelona-away-front.jpg",
      "/jerseys/barcelona-away-back.jpg",
    ],
    sleeveOptions: ["half", "full"], 
   
    // discountPrices: { half: 750, full: 850 },
    sizesAndStock: { S: 10, M: 15, L: 15, XL: 8, XXL: 4 },
    isFeatured: true,
    isBestSeller: true,
    isTrending: true, 
    isActive: true,
    soldCount: 25,
    createdAt: Timestamp.fromMillis(Date.now()),
  },
   {
    id: "barcelona-home-26-27",
    name: "Barcelona Home 26/27",
    slug: "barcelona-home-26-27",
    categoryId: "club-kit", 
    clubOrCountry: "Barcelona",
    entityType: "club", 
    season: "26/27",
    kitType: "home", 
    edition: "fan", 
    description:
      "Barcelona 2026/27 Home jersey. Soft breathable fabric with embroidered crest.",
    images: [
      "/jerseys/barcelona-home-front.jpg",
      "/jerseys/barcelona-home-back.jpg",
    ],
    sleeveOptions: ["half", "full"], 
   
    // discountPrices: { half: 750, full: 850 },
    sizesAndStock: { S: 10, M: 15, L: 15, XL: 8, XXL: 4 },
    isFeatured: true,
    isBestSeller: true,
    isTrending: true, 
    isActive: true,
    soldCount: 25,
    createdAt: Timestamp.fromMillis(Date.now()),
  },
  {
    id: "manchester-united-away-26-27",
    name: "Manchester United Away 26/27",
    slug: "manchester-united-away-26-27",
    categoryId: "club-kit", 
    clubOrCountry: "Manchester United",
    entityType: "club", 
    season: "26/27",
    kitType: "away", 
    edition: "player", 
    description:
      "Manchester United 2026/27 Away jersey. Soft breathable fabric with embroidered crest.",
    images: [
      "/jerseys/manu-away-front.jpg",
      "/jerseys/manu-away-back.jpg",
    ],
    sleeveOptions: ["half", "full"], 
   
    // discountPrices: { half: 750, full: 850 },
    sizesAndStock: { S: 10, M: 15, L: 15, XL: 8, XXL: 4 },
    isFeatured: true,
    isBestSeller: true,
    isTrending: true, 
    isActive: true,
    soldCount: 25,
    createdAt: Timestamp.fromMillis(Date.now()),
  },
  {
    id: "inter-miami-away-26-27",
    name: "Inter Miami Away 26/27",
    slug: "inter-miami-away-26-27",
    categoryId: "club-kit", 
    clubOrCountry: "Inter Miami",
    entityType: "club", 
    season: "26/27",
    kitType: "away", 
    edition: "player", 
    description:
      "Inter Miami 2026/27 Away jersey. Soft breathable fabric with embroidered crest.",
    images: [
      "/jerseys/miami-away-front.jpg",
      "/jerseys/miami-away-back.jpg",
    ],
    sleeveOptions: ["half", "full"], 
   
    // discountPrices: { half: 750, full: 850 },
    sizesAndStock: { S: 10, M: 15, L: 15, XL: 8, XXL: 4 },
    isFeatured: true,
    isBestSeller: true,
    isTrending: true, 
    isActive: true,
    soldCount: 25,
    createdAt: Timestamp.fromMillis(Date.now()),
  },
  {
    id: "spain-away-26",
    name: "Spain 26 World Cup Away",
    slug: "spain-away-26",
    categoryId: "national-kit", 
    clubOrCountry: "Spain",
    entityType: "national", 
    season: "26",
    kitType: "away", 
    edition: "player", 
    description:
      "Spain 2026/27 Away jersey. Soft breathable fabric with embroidered crest.",
    images: [
      "/jerseys/spain-away-front.jpg",
      "/jerseys/spain-away-back.jpg",
    ],
    sleeveOptions: ["half", "full"], 
   
    // discountPrices: { half: 750, full: 850 },
    sizesAndStock: { S: 10, M: 15, L: 15, XL: 8, XXL: 4 },
    isFeatured: true,
    isBestSeller: true,
    isTrending: true, 
    isActive: true,
    soldCount: 25,
    createdAt: Timestamp.fromMillis(Date.now()),
  },
  {
    id: "real-madrid-away-12-13",
    name: "Real Madrid Away 12/13",
    slug: "real-madrid-away-12-13",
    categoryId: "club-retro", 
    clubOrCountry: "Real Madrid",
    entityType: "club", 
    season: "12/13",
    kitType: "away", 
    edition: "retro", 
    description:
      "Real Madrid 2012/13 Away jersey. Soft breathable fabric with embroidered crest.",
    images: [
      "/jerseys/real-madrid-12-13-away-front.jpg",
      "/jerseys/real-madrid-12-13-away-back.jpg",
    ],
    sleeveOptions: ["half", "full"], 
   
    // discountPrices: { half: 750, full: 850 },
    sizesAndStock: { S: 10, M: 15, L: 15, XL: 8, XXL: 4 },
    isFeatured: true,
    isBestSeller: true,
    isTrending: true, 
    isActive: true,
    soldCount: 25,
    createdAt: Timestamp.fromMillis(Date.now()),
  },
  {
    id: "france-home-22",
    name: "France Home 22",
    slug: "france-home-22",
    categoryId: "national-retro", 
    clubOrCountry: "France",
    entityType: "national", 
    season: "26/27",
    kitType: "home", 
    edition: "retro", 
    description:
      "France 2026/27 Home jersey. Soft breathable fabric with embroidered crest.",
    images: [
      "/jerseys/france-home-retro-front.jpg",
      "/jerseys/france-home-retro-back.jpg",
    ],
    sleeveOptions: ["half", "full"], 
   
    // discountPrices: { half: 750, full: 850 },
    sizesAndStock: { S: 10, M: 15, L: 15, XL: 8, XXL: 4 },
    isFeatured: true,
    isBestSeller: true,
    isTrending: true, 
    isActive: true,
    soldCount: 25,
    createdAt: Timestamp.fromMillis(Date.now()),
  },
  
];

// ৪. স্লিভ প্যাচ অপশন
export const STORE_PATCHES: Patch[] = [
  {
    id: "ucl",
    name: "UEFA Champions League Patch",
    image: "/demo/patches/ucl.svg",
    price: 100,
    isActive: true,
  },
  {
    id: "la-liga",
    name: "La Liga Patch",
    image: "/demo/patches/la-liga.svg",
    price: 100,
    isActive: true,
  },
  {
    id: "premier-league",
    name: "Premier League Patch",
    image: "/demo/patches/premier-league.svg",
    price: 100,
    isActive: true,
  },
  {
    id: "world-cup",
    name: "FIFA World Cup Patch",
    image: "/demo/patches/world-cup.svg",
    price: 100,
    isActive: true,
  },
];

// ৫. রেডিমেড প্লেয়ার নাম ও নম্বর অপশন (কাস্টমার চাইলে নিজের নাম-নম্বরও লিখতে পারবে)
export const STORE_PLAYERS: PlayerCustomization[] = [
  {
    id: "messi-10",
    playerName: "MESSI",
    playerNumber: "10",
    price: 250,
    teams: ["Argentina", "Barcelona"],
    isActive: true,
  },
  {
    id: "ronaldo-7",
    playerName: "RONALDO",
    playerNumber: "7",
    price: 250,
    teams: ["Portugal", "Real Madrid"],
    isActive: true,
  },
  {
    id: "mbappe-9",
    playerName: "MBAPPE",
    playerNumber: "9",
    price: 250,
    teams: ["France", "Real Madrid"],
    isActive: true,
  },
  {
    id: "yamal-19",
    playerName: "YAMAL",
    playerNumber: "19",
    price: 250,
    teams: ["Barcelona", "Spain"],
    isActive: true,
  },
];

// ৬. কাস্টমার রিভিউ (খালি রাখলে হোমপেজে রিভিউ সেকশন দেখাবে না)
export const STORE_REVIEWS: Review[] = [];
