import { randomBytes } from 'node:crypto';
import { setGlobalOptions } from 'firebase-functions/v2';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { AggregateField, FieldPath, FieldValue, getFirestore, Timestamp, type DocumentSnapshot, type Transaction } from 'firebase-admin/firestore';
import { z } from 'zod';
import {
  ALLOWED_TRANSITIONS, NAME_RE, NUMBER_RE, PHONE_RE, SIZE_RE, STATUS_COPY, TRX_RE,
  basePrice, classifyZone, mergeSettings, type OrderStatus, type ProductData, type Sleeve,
} from './lib';

initializeApp();
const db = getFirestore();

/** Use the same region as your Firestore database and as VITE_FUNCTIONS_REGION in the web app. */
export const REGION = 'asia-south1';
setGlobalOptions({ region: REGION, maxInstances: 10 });

/* ------------------------------------------------------------------ helpers */

const requireAuth = (req: CallableRequest) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in to continue.');
  return req.auth.uid;
};
/** Authorization is read from the verified ID token's custom claim, never from client input. */
const requireAdmin = (req: CallableRequest) => {
  const uid = requireAuth(req);
  if (req.auth?.token.admin !== true) throw new HttpsError('permission-denied', 'Admin access is required.');
  return uid;
};
const parse = <T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> => {
  const r = schema.safeParse(data);
  if (!r.success) throw new HttpsError('invalid-argument', r.error.issues[0]?.message ?? 'Invalid request.');
  return r.data;
};

const money = (n: number) => `\u09F3${Math.round(n).toLocaleString('en-US')}`;

function notify(tx: Transaction, userId: string, title: string, body: string, orderId?: string) {
  tx.set(db.collection('notifications').doc(), { userId, title, body, orderId: orderId ?? null, read: false, createdAt: FieldValue.serverTimestamp() });
}

interface OrderLineDoc {
  productId: string; slug: string; name: string; image: string; edition: string; sleeve: Sleeve; size: string; quantity: number;
  basePrice: number; nameNumberLabel: string; nameNumberPrice: number;
  patches: { id: string; name: string; price: number }[]; unitPrice: number; lineTotal: number;
}

const orderCode = () => {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(5);
  return `ORB-${ymd}-${[...bytes].map((b) => alphabet[b % alphabet.length]).join('')}`;
};

/* ---------------------------------------------------------------- placeOrder */

const itemSchema = z.object({
  productId: z.string().min(1).max(120),
  sleeve: z.enum(['half', 'full']),
  size: z.string().regex(SIZE_RE, 'Invalid size.'),
  quantity: z.number().int().min(1).max(10),
  nameNumber: z.discriminatedUnion('mode', [
    z.object({ mode: z.literal('none') }),
    z.object({ mode: z.literal('imported'), id: z.string().min(1).max(120) }),
    z.object({ mode: z.literal('custom'), name: z.string().regex(NAME_RE, 'Invalid custom name.'), number: z.string().regex(NUMBER_RE, 'Invalid custom number.') }),
  ]),
  patchIds: z.array(z.string().min(1).max(120)).max(12),
});
const orderSchema = z.object({
  requestId: z.string().min(8).max(80),
  customer: z.object({ fullName: z.string().trim().min(2).max(80), phone: z.string().regex(PHONE_RE, 'Enter a valid Bangladesh mobile number.'), email: z.string().trim().email().max(120) }),
  address: z.object({
    division: z.string().trim().min(2).max(40), district: z.string().trim().min(2).max(40), thana: z.string().trim().min(2).max(60),
    road: z.string().trim().min(2).max(120), house: z.string().trim().min(1).max(80), instructions: z.string().trim().max(300).optional(),
  }),
  zone: z.enum(['insideDhaka', 'outsideDhaka', 'subcity']),
  transactionId: z.string().regex(TRX_RE, 'Enter a valid bKash transaction ID.'),
  items: z.array(itemSchema).min(1, 'Your cart is empty.').max(30),
});

/**
 * Creates an order. Prices, delivery charge, totals and stock are all computed here from
 * trusted Firestore data. Stock is reserved atomically in the same transaction, so two
 * customers can never both buy the last unit.
 */
export const placeOrder = onCall(async (req) => {
  const uid = requireAuth(req);
  const input = parse(orderSchema, req.data);
  const trx = input.transactionId.toUpperCase();

  const zone = classifyZone(input.address.district, input.address.thana);
  if (zone !== input.zone) throw new HttpsError('invalid-argument', 'The delivery zone does not match your address. Please review your address.');

  const result = await db.runTransaction(async (tx) => {
    // ---- all reads first
    const reqRef = db.doc(`orderRequests/${uid}_${input.requestId}`);
    const trxRef = db.doc(`transactionIds/${trx}`);
    const orderId = orderCode();
    const orderRef = db.doc(`orders/${orderId}`);
    const productIds = [...new Set(input.items.map((i) => i.productId))];
    const [reqSnap, trxSnap, orderSnap, settingsSnap, userSnap, patchSnap, playerSnap, productSnaps] = await Promise.all([
      tx.get(reqRef), tx.get(trxRef), tx.get(orderRef), tx.get(db.doc('settings/store')), tx.get(db.doc(`users/${uid}`)),
      tx.get(db.collection('patches')), tx.get(db.collection('playerCustomizations')),
      tx.getAll(...productIds.map((id) => db.doc(`products/${id}`))),
    ]);

    if (reqSnap.exists) return { orderId: reqSnap.get('orderId') as string }; // duplicate submission: return the original order
    if (userSnap.get('disabled') === true) throw new HttpsError('permission-denied', 'This account is disabled.');
    if (trxSnap.exists) throw new HttpsError('already-exists', 'This bKash transaction ID has already been used on another order.');
    if (orderSnap.exists) throw new HttpsError('aborted', 'Please try placing the order again.');

    const settings = mergeSettings(settingsSnap.data());
    const products = new Map<string, DocumentSnapshot>(productSnaps.map((s) => [s.id, s]));
    const patches = new Map(patchSnap.docs.map((d) => [d.id, d.data()]));
    const players = new Map(playerSnap.docs.map((d) => [d.id, d.data()]));

    // ---- recompute every price on the server
    const lines: OrderLineDoc[] = [];
    const need = new Map<string, number>();
    for (const it of input.items) {
      const snap = products.get(it.productId);
      const p = snap?.data() as ProductData | undefined;
      if (!snap?.exists || !p || p.isActive !== true) throw new HttpsError('failed-precondition', 'A jersey in your cart is no longer available. Please review your cart.');
      if (!p.sleeveOptions.includes(it.sleeve)) throw new HttpsError('failed-precondition', `${p.name} is not offered with ${it.sleeve} sleeves.`);
      if (!(it.size in (p.sizesAndStock ?? {}))) throw new HttpsError('failed-precondition', `Size ${it.size} is not offered for ${p.name}.`);

      const base = basePrice(p, settings, it.sleeve);
      let nnLabel = ''; let nnPrice = 0;
      if (it.nameNumber.mode === 'imported') {
        const pl = players.get(it.nameNumber.id);
        if (!pl || pl.isActive !== true) throw new HttpsError('failed-precondition', 'A selected player print is no longer available.');
        nnLabel = `${pl.playerName} ${pl.playerNumber}`; nnPrice = Number(pl.price);
      } else if (it.nameNumber.mode === 'custom') {
        nnLabel = `${it.nameNumber.name.trim().toUpperCase()} ${it.nameNumber.number}`; nnPrice = settings.customNameNumberPrice;
      }
      const picked = [...new Set(it.patchIds)].map((id) => {
        const pa = patches.get(id);
        if (!pa || pa.isActive !== true) throw new HttpsError('failed-precondition', 'A selected patch is no longer available.');
        return { id, name: String(pa.name), price: Number(pa.price) };
      });
      const unit = base + nnPrice + picked.reduce((a, x) => a + x.price, 0);
      lines.push({ productId: it.productId, slug: p.slug, name: p.name, image: p.images?.[0] ?? '', edition: p.edition, sleeve: it.sleeve, size: it.size, quantity: it.quantity,
        basePrice: base, nameNumberLabel: nnLabel, nameNumberPrice: nnPrice, patches: picked, unitPrice: unit, lineTotal: unit * it.quantity });
      const k = `${it.productId}|${it.size}`;
      need.set(k, (need.get(k) ?? 0) + it.quantity);
    }

    // ---- verify stock against the freshly read documents (inside the transaction)
    const perProduct = new Map<string, Map<string, number>>();
    for (const [k, qty] of need) {
      const [pid, size] = k.split('|');
      const p = products.get(pid)!.data() as ProductData;
      const avail = p.sizesAndStock[size] ?? 0;
      if (qty > avail) throw new HttpsError('failed-precondition', avail <= 0 ? `${p.name} (size ${size}) just sold out.` : `Only ${avail} left of ${p.name} in size ${size}.`);
      if (!perProduct.has(pid)) perProduct.set(pid, new Map());
      perProduct.get(pid)!.set(size, qty);
    }

    const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);
    const deliveryCharge = settings.deliveryCharges[zone];
    const total = subtotal + deliveryCharge;
    const advance = settings.advancePayment;
    if (total < advance) throw new HttpsError('failed-precondition', 'The order total is lower than the advance payment.');

    // ---- writes: reserve stock, create order, bookkeeping
    for (const [pid, sizes] of perProduct) {
      const p = products.get(pid)!.data() as ProductData;
      const args: unknown[] = [];
      for (const [size, qty] of sizes) {
        args.push(new FieldPath('sizesAndStock', size), (p.sizesAndStock[size] ?? 0) - qty);
        args.push(new FieldPath('reserved', size), (p.reserved?.[size] ?? 0) + qty);
      }
      (tx.update as (...a: unknown[]) => Transaction)(db.doc(`products/${pid}`), ...args);
    }
    const history = [{ status: 'pending_payment_verification', at: Timestamp.now() }];
    tx.set(orderRef, {
      orderId, userId: uid, customerDetails: input.customer, deliveryAddress: { ...input.address, instructions: input.address.instructions ?? '' },
      deliveryZone: zone, items: lines, subtotal, deliveryCharge, total, advanceAmount: advance, remainingAmount: total - advance,
      transactionId: trx, paymentMethod: 'bkash', paymentStatus: 'pending_verification', orderStatus: 'pending_payment_verification',
      stockState: 'reserved', statusHistory: history, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    tx.set(reqRef, { orderId, createdAt: FieldValue.serverTimestamp() });
    tx.set(trxRef, { orderId, userId: uid, createdAt: FieldValue.serverTimestamp() });
    tx.set(db.doc(`carts/${uid}`), { items: [], updatedAt: FieldValue.serverTimestamp() });
    notify(tx, uid, 'Order received', `Order ${orderId} is saved. We are verifying your ${money(advance)} bKash payment.`, orderId);
    return { orderId };
  });
  return result;
});

/* ------------------------------------------------- stock helpers for status changes */

type StockOrder = { stockState: 'reserved' | 'committed' | 'released'; items: OrderLineDoc[] };

function qtyBySize(items: OrderLineDoc[]) {
  const m = new Map<string, Map<string, number>>();
  for (const i of items) {
    if (!m.has(i.productId)) m.set(i.productId, new Map());
    const s = m.get(i.productId)!;
    s.set(i.size, (s.get(i.size) ?? 0) + i.quantity);
  }
  return m;
}

/** commit: stock was already reserved, now it is sold. release: put units back on the shelf. */
async function readProducts(tx: Transaction, items: OrderLineDoc[]) {
  const ids = [...new Set(items.map((i) => i.productId))];
  const snaps = ids.length ? await tx.getAll(...ids.map((id) => db.doc(`products/${id}`))) : [];
  return new Map(snaps.map((s) => [s.id, s]));
}
function applyStock(tx: Transaction, order: StockOrder, products: Map<string, DocumentSnapshot>, mode: 'commit' | 'release') {
  for (const [pid, sizes] of qtyBySize(order.items)) {
    const snap = products.get(pid);
    if (!snap?.exists) continue;
    const p = snap.data() as ProductData;
    const args: unknown[] = [];
    for (const [size, qty] of sizes) {
      const hasSize = size in (p.sizesAndStock ?? {});
      if (mode === 'commit' && order.stockState === 'reserved') {
        args.push(new FieldPath('reserved', size), Math.max(0, (p.reserved?.[size] ?? 0) - qty));
      } else if (mode === 'release' && order.stockState !== 'released' && hasSize) {
        args.push(new FieldPath('sizesAndStock', size), (p.sizesAndStock[size] ?? 0) + qty);
        if (order.stockState === 'reserved') args.push(new FieldPath('reserved', size), Math.max(0, (p.reserved?.[size] ?? 0) - qty));
      }
    }
    if (args.length) (tx.update as (...a: unknown[]) => Transaction)(snap.ref, ...args);
  }
}

/* ------------------------------------------------------------- verifyPayment */

export const verifyPayment = onCall(async (req) => {
  const adminUid = requireAdmin(req);
  const { orderId, action, note } = parse(z.object({ orderId: z.string().min(1).max(60), action: z.enum(['verify', 'reject']), note: z.string().max(300).optional() }), req.data);
  await db.runTransaction(async (tx) => {
    const ref = db.doc(`orders/${orderId}`);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('not-found', 'Order not found.');
    const o = snap.data() as StockOrder & { userId: string; paymentStatus: string; orderStatus: OrderStatus; orderId: string };
    if (o.paymentStatus !== 'pending_verification') throw new HttpsError('failed-precondition', 'This payment was already reviewed.');
    const products = action === 'reject' ? await readProducts(tx, o.items) : new Map();
    const status: OrderStatus = action === 'verify' ? 'payment_verified' : 'rejected';
    if (action === 'reject') applyStock(tx, o, products, 'release');
    tx.update(ref, {
      paymentStatus: action === 'verify' ? 'verified' : 'rejected', orderStatus: status, updatedAt: FieldValue.serverTimestamp(),
      ...(action === 'reject' ? { stockState: 'released' } : {}), verifiedBy: adminUid,
      statusHistory: FieldValue.arrayUnion({ status, at: Timestamp.now(), ...(note ? { note } : {}) }),
    });
    const copy = STATUS_COPY[status];
    notify(tx, o.userId, copy.title, note && action === 'reject' ? `${copy.body(o.orderId)} Reason: ${note}` : copy.body(o.orderId), orderId);
  });
  return { ok: true };
});

/* ---------------------------------------------------------- updateOrderStatus */

type NextStatus = 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

async function transition(orderId: string, status: NextStatus, note?: string) {
  await db.runTransaction(async (tx) => {
    const ref = db.doc(`orders/${orderId}`);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('not-found', 'Order not found.');
    const o = snap.data() as StockOrder & { userId: string; paymentStatus: string; orderStatus: OrderStatus; orderId: string };
    if (!ALLOWED_TRANSITIONS[o.orderStatus]?.includes(status)) throw new HttpsError('failed-precondition', `An order that is "${o.orderStatus}" cannot move to "${status}".`);
    const products = await readProducts(tx, o.items);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const update: Record<string, any> = { orderStatus: status, updatedAt: FieldValue.serverTimestamp(), statusHistory: FieldValue.arrayUnion({ status, at: Timestamp.now(), ...(note ? { note } : {}) }) };
    if (status === 'confirmed') { applyStock(tx, o, products, 'commit'); update.stockState = 'committed'; }
    if (status === 'cancelled') {
      applyStock(tx, o, products, 'release'); update.stockState = 'released';
      if (o.paymentStatus === 'pending_verification') update.paymentStatus = 'rejected';
    }
    if (status === 'delivered') for (const [pid, sizes] of qtyBySize(o.items)) tx.update(db.doc(`products/${pid}`), { soldCount: FieldValue.increment([...sizes.values()].reduce((a, b) => a + b, 0)) });
    tx.update(ref, update);
    const copy = STATUS_COPY[status];
    notify(tx, o.userId, copy.title, note && status === 'cancelled' ? `${copy.body(o.orderId)} Note: ${note}` : copy.body(o.orderId), orderId);
  });
}

export const updateOrderStatus = onCall(async (req) => {
  requireAdmin(req);
  const { orderId, status, note } = parse(z.object({
    orderId: z.string().min(1).max(60),
    status: z.enum(['confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
    note: z.string().max(300).optional(),
  }), req.data);
  await transition(orderId, status, note);
  return { ok: true };
});

/** Orders whose bKash payment is never verified would hold stock forever, so cancel them after 72 hours. */
const STALE_HOURS = 72;
export const releaseStaleOrders = onSchedule('every 6 hours', async () => {
  const cutoff = Timestamp.fromMillis(Date.now() - STALE_HOURS * 3600e3);
  const snap = await db.collection('orders').where('orderStatus', '==', 'pending_payment_verification').where('createdAt', '<', cutoff).limit(50).get();
  for (const d of snap.docs) {
    await transition(d.id, 'cancelled', `Automatically cancelled: payment was not verified within ${STALE_HOURS} hours.`).catch((e) => console.error('releaseStaleOrders', d.id, e));
  }
});

/* --------------------------------------------------------------- adjustStock */

export const adjustStock = onCall(async (req) => {
  requireAdmin(req);
  const a = parse(z.object({
    productId: z.string().min(1).max(120), action: z.enum(['adjust', 'set', 'addSize', 'removeSize']),
    size: z.string().regex(SIZE_RE, 'Sizes use letters and numbers only (up to 6 characters).'),
    delta: z.number().int().min(-100000).max(100000).optional(), value: z.number().int().min(0).max(100000).optional(),
  }), req.data);
  await db.runTransaction(async (tx) => {
    const ref = db.doc(`products/${a.productId}`);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('not-found', 'Product not found.');
    const p = snap.data() as ProductData;
    const has = a.size in (p.sizesAndStock ?? {});
    const cur = p.sizesAndStock?.[a.size] ?? 0;
    const path = new FieldPath('sizesAndStock', a.size);
    if (a.action === 'addSize') {
      if (has) throw new HttpsError('already-exists', `Size ${a.size} already exists.`);
      tx.update(ref, path, 0);
      return;
    }
    if (!has) throw new HttpsError('not-found', `Size ${a.size} does not exist on this product.`);
    if (a.action === 'removeSize') {
      if ((p.reserved?.[a.size] ?? 0) > 0) throw new HttpsError('failed-precondition', `Size ${a.size} has units reserved by open orders. Remove it after those orders are closed.`);
      tx.update(ref, path, FieldValue.delete(), new FieldPath('reserved', a.size), FieldValue.delete());
      return;
    }
    const next = a.action === 'set' ? a.value : cur + (a.delta ?? 0);
    if (next === undefined || next < 0) throw new HttpsError('failed-precondition', 'Stock cannot go below zero.');
    if (next > 100000) throw new HttpsError('invalid-argument', 'That stock number is too large.');
    tx.update(ref, path, next);
  });
  return { ok: true };
});

/* ------------------------------------------------------------ setUserDisabled */

export const setUserDisabled = onCall(async (req) => {
  const adminUid = requireAdmin(req);
  const { uid, disabled } = parse(z.object({ uid: z.string().min(1).max(128), disabled: z.boolean() }), req.data);
  if (uid === adminUid) throw new HttpsError('failed-precondition', 'You cannot disable your own account.');
  const auth = getAuth();
  const target = await auth.getUser(uid).catch(() => { throw new HttpsError('not-found', 'User not found.'); });
  if (target.customClaims?.admin === true) throw new HttpsError('failed-precondition', 'Admin accounts cannot be disabled here.');
  await auth.updateUser(uid, { disabled });
  if (disabled) await auth.revokeRefreshTokens(uid);
  await db.doc(`users/${uid}`).set({ disabled }, { merge: true });
  return { ok: true };
});

/* ------------------------------------------------------------------- reviews */

/** Only customers with a delivered order containing the product can review, once per order line. */
export const submitReview = onCall(async (req) => {
  const uid = requireAuth(req);
  const v = parse(z.object({
    productId: z.string().min(1).max(120), orderId: z.string().min(1).max(60),
    rating: z.number().int().min(1).max(5), reviewText: z.string().trim().min(10, 'Write at least 10 characters.').max(1000),
    images: z.array(z.string().url().max(1500)).max(4),
  }), req.data);
  const folder = `reviews%2F${uid}%2F`;
  for (const url of v.images) {
    const ok = /^https:\/\/firebasestorage\.googleapis\.com\//.test(url) || /^http:\/\/(127\.0\.0\.1|localhost):9199\//.test(url);
    if (!ok || !url.includes(folder)) throw new HttpsError('invalid-argument', 'Review photos must be uploaded through the site.');
  }
  const [orderSnap, userSnap] = await Promise.all([db.doc(`orders/${v.orderId}`).get(), db.doc(`users/${uid}`).get()]);
  const order = orderSnap.data();
  if (!order || order.userId !== uid) throw new HttpsError('permission-denied', 'That order does not belong to you.');
  if (order.orderStatus !== 'delivered') throw new HttpsError('failed-precondition', 'You can review a jersey once your order is delivered.');
  const line = (order.items as OrderLineDoc[]).find((i) => i.productId === v.productId);
  if (!line) throw new HttpsError('failed-precondition', 'That jersey is not part of this order.');
  const u = userSnap.data() ?? {};
  try {
    await db.doc(`reviews/${v.orderId}_${v.productId}`).create({
      productId: v.productId, productName: line.name, orderId: v.orderId, userId: uid,
      customerName: (u.name as string) || (req.auth?.token.name as string) || 'Customer', customerPhoto: (u.photoURL as string) || '',
      rating: v.rating, reviewText: v.reviewText, images: v.images, isPublished: true, reportCount: 0, reportedBy: [], createdAt: FieldValue.serverTimestamp(),
    });
  } catch (e) {
    if ((e as { code?: number }).code === 6) throw new HttpsError('already-exists', 'You have already reviewed this jersey for this order.');
    throw e;
  }
  return { ok: true };
});

export const reportReview = onCall(async (req) => {
  const uid = requireAuth(req);
  const { reviewId } = parse(z.object({ reviewId: z.string().min(1).max(200) }), req.data);
  await db.runTransaction(async (tx) => {
    const ref = db.doc(`reviews/${reviewId}`);
    const s = await tx.get(ref);
    if (!s.exists) throw new HttpsError('not-found', 'Review not found.');
    if ((s.get('reportedBy') as string[] | undefined)?.includes(uid)) return;
    tx.update(ref, { reportedBy: FieldValue.arrayUnion(uid), reportCount: FieldValue.increment(1) });
  });
  return { ok: true };
});

/** Keeps ratingAvg and ratingCount on each product in sync with its published reviews. */
export const onReviewWrite = onDocumentWritten('reviews/{reviewId}', async (event) => {
  const ids = new Set<string>();
  const before = event.data?.before.data(); const after = event.data?.after.data();
  if (before?.productId) ids.add(before.productId as string);
  if (after?.productId) ids.add(after.productId as string);
  for (const id of ids) {
    const agg = await db.collection('reviews').where('productId', '==', id).where('isPublished', '==', true)
      .aggregate({ count: AggregateField.count(), avg: AggregateField.average('rating') }).get();
    const { count, avg } = agg.data();
    const ref = db.doc(`products/${id}`);
    if ((await ref.get()).exists) await ref.update({ ratingCount: count, ratingAvg: count ? Math.round((avg ?? 0) * 10) / 10 : 0 });
  }
});
