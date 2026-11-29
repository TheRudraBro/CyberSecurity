// Seeds demo data. Everything it writes has isDemo: true.
//   npm run seed            create or refresh demo categories, products, patches, player prints, demo reviews
//   npm run seed:purge      delete every isDemo document (and demo banners). Real data is untouched.
// Settings are created only if missing, so re-running never overwrites your real settings
// (add --reset-settings to overwrite them with the defaults).
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { init } from './_admin.mjs';
import { CATEGORIES, PATCHES, PLAYERS, PRODUCTS, REVIEWS, SETTINGS } from './demo-data.mjs';

init();
const db = getFirestore();
const purge = process.argv.includes('--purge');
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

async function purgeDemo() {
  for (const col of ['products', 'categories', 'patches', 'playerCustomizations', 'reviews']) {
    const snap = await db.collection(col).where('isDemo', '==', true).get();
    const batch = db.batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    console.log(`Deleted ${snap.size} demo docs from ${col}`);
  }
  const ref = db.doc('settings/store');
  const s = await ref.get();
  if (s.exists) {
    const banners = (s.get('banners') ?? []).filter((b) => !String(b.image).startsWith('/demo/'));
    await ref.update({ banners });
  }
  console.log('Demo data removed. Add your own categories and products in the admin dashboard.');
}

async function seed() {
  const now = Date.now();
  const batch = db.batch();

  CATEGORIES.forEach((c) => batch.set(db.doc(`categories/${c.id}`), {
    name: c.name, slug: c.id, description: c.description, image: `/demo/categories/${c.id}.svg`, order: c.order, isActive: true, isDemo: true,
  }));
  PATCHES.forEach((p) => batch.set(db.doc(`patches/${p.id}`), { name: p.name, price: p.price, image: `/demo/patches/${p.id}.svg`, isActive: true, isDemo: true }));
  PLAYERS.forEach((p) => batch.set(db.doc(`playerCustomizations/${p.id}`), { playerName: p.playerName, playerNumber: p.playerNumber, price: p.price, teams: p.teams, isActive: true, isDemo: true }));

  const ratings = {};
  REVIEWS.forEach((r) => { (ratings[r.slug] ??= []).push(r.rating); });

  const templates = {
    player: (p) => `Match-spec ${p.team} shirt with a slim athletic cut, lightweight heat-mapped fabric and bonded detailing. Sizes run close to the body, so size up for a relaxed fit.`,
    fan: (p) => `Everyday ${p.team} shirt in a relaxed fit and breathable knit, made for the stands and the street.`,
    retro: (p) => `A throwback to the ${p.season} ${p.team} shirt: heritage collar, classic cut and a soft cotton-blend feel. Illustrative demo artwork.`,
  };
  PRODUCTS.forEach((p) => {
    const h = hash(p.slug);
    const stock = p.soldOut ? { S: 0, M: 0, L: 0, XL: 0, XXL: 0 } : { S: 2 + (h % 7), M: 5 + ((h >> 3) % 10), L: 4 + ((h >> 6) % 9), XL: 1 + ((h >> 9) % 7), XXL: (h >> 12) % 5 };
    const list = SETTINGS.defaultPrices[p.edition];
    const discountPrices = p.sale ? { half: Math.round((list.half * (1 - p.sale)) / 10) * 10, full: Math.round((list.full * (1 - p.sale)) / 10) * 10 } : {};
    const r = ratings[p.slug] ?? [];
    batch.set(db.doc(`products/${p.slug}`), {
      name: p.name, slug: p.slug, categoryId: p.category, clubOrCountry: p.team, entityType: p.entity, season: p.season, kitType: p.kit, edition: p.edition,
      description: templates[p.edition](p), images: [`/demo/jerseys/${p.slug}-front.svg`, `/demo/jerseys/${p.slug}-back.svg`],
      sleeveOptions: ['half', 'full'], prices: {}, discountPrices, sizesAndStock: stock, reserved: {},
      isFeatured: !!p.feat, isBestSeller: !!p.best, isTrending: !!p.trend, isActive: true, isDemo: true,
      ratingAvg: r.length ? Math.round((r.reduce((a, b) => a + b, 0) / r.length) * 10) / 10 : 0, ratingCount: r.length, soldCount: p.sold ?? 0,
      createdAt: Timestamp.fromMillis(now - (h % 40) * 864e5 - (h % 24) * 36e5),
    });
  });

  const names = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p.name]));
  REVIEWS.forEach((r, i) => batch.set(db.doc(`reviews/demo-${i + 1}`), {
    productId: r.slug, productName: names[r.slug], orderId: 'demo', userId: 'demo', customerName: r.name, customerPhoto: '', rating: r.rating, reviewText: r.text,
    images: [], isPublished: true, reportCount: 0, reportedBy: [], isDemo: true, createdAt: Timestamp.fromMillis(now - (i + 1) * 3 * 864e5),
  }));

  const sRef = db.doc('settings/store');
  const sSnap = await sRef.get();
  if (!sSnap.exists || process.argv.includes('--reset-settings')) { batch.set(sRef, SETTINGS); console.log('Settings written.'); } else console.log('Settings already exist: left unchanged.');

  await batch.commit();
  console.log(`Seeded ${CATEGORIES.length} categories, ${PRODUCTS.length} products, ${PATCHES.length} patches, ${PLAYERS.length} player prints, ${REVIEWS.length} demo reviews.`);
}

await (purge ? purgeDemo() : seed());
