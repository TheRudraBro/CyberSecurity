/**
 * Server-side copies of the pricing, validation and delivery-zone rules.
 * The browser never decides what an order costs: placeOrder recalculates everything here.
 * Keep in sync with src/lib/pricing.ts, validation.ts and bd-locations.ts.
 */
export type Edition = 'player' | 'fan' | 'retro';
export type Sleeve = 'half' | 'full';
export type Zone = 'insideDhaka' | 'outsideDhaka' | 'subcity';
export type OrderStatus = 'pending_payment_verification' | 'payment_verified' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'rejected';

export const NAME_RE = /^[A-Za-z][A-Za-z .'-]{0,11}$/;
export const NUMBER_RE = /^(?:[0-9]|[1-9][0-9])$/;
export const PHONE_RE = /^(?:\+?88)?01[3-9]\d{8}$/;
export const TRX_RE = /^[A-Za-z0-9]{8,14}$/;
export const SIZE_RE = /^[A-Za-z0-9]{1,6}$/;

export interface Settings {
  deliveryCharges: Record<Zone, number>;
  advancePayment: number;
  customNameNumberPrice: number;
  defaultPrices: Record<Edition, Record<Sleeve, number>>;
}

export const DEFAULT_SETTINGS: Settings = {
  deliveryCharges: { insideDhaka: 70, outsideDhaka: 130, subcity: 100 },
  advancePayment: 200,
  customNameNumberPrice: 250,
  defaultPrices: { player: { half: 1150, full: 1250 }, fan: { half: 850, full: 950 }, retro: { half: 1350, full: 1450 } },
};

export function mergeSettings(d: Partial<Settings> | undefined): Settings {
  const s = d ?? {};
  return {
    deliveryCharges: { ...DEFAULT_SETTINGS.deliveryCharges, ...s.deliveryCharges },
    advancePayment: s.advancePayment ?? DEFAULT_SETTINGS.advancePayment,
    customNameNumberPrice: s.customNameNumberPrice ?? DEFAULT_SETTINGS.customNameNumberPrice,
    defaultPrices: {
      player: { ...DEFAULT_SETTINGS.defaultPrices.player, ...s.defaultPrices?.player },
      fan: { ...DEFAULT_SETTINGS.defaultPrices.fan, ...s.defaultPrices?.fan },
      retro: { ...DEFAULT_SETTINGS.defaultPrices.retro, ...s.defaultPrices?.retro },
    },
  };
}

const DHAKA_OUTER = ['savar', 'dhamrai', 'keraniganj', 'nawabganj', 'dohar'];
export function classifyZone(district: string, thana: string): Zone {
  const d = district.trim().toLowerCase();
  if (d === 'dhaka') return DHAKA_OUTER.includes(thana.trim().toLowerCase()) ? 'subcity' : 'insideDhaka';
  if (d === 'gazipur' || d === 'narayanganj') return 'subcity';
  return 'outsideDhaka';
}

export interface ProductData {
  name: string; slug: string; edition: Edition; isActive: boolean; sleeveOptions: Sleeve[];
  prices?: Partial<Record<Sleeve, number>>; discountPrices?: Partial<Record<Sleeve, number>>;
  sizesAndStock: Record<string, number>; reserved?: Record<string, number>; images: string[];
}

export function basePrice(p: ProductData, s: Settings, sleeve: Sleeve) {
  const list = p.prices?.[sleeve] ?? s.defaultPrices[p.edition][sleeve];
  const disc = p.discountPrices?.[sleeve];
  return disc && disc > 0 && disc < list ? disc : list;
}

export const ALLOWED_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending_payment_verification: ['cancelled'], // payment must be verified or rejected through verifyPayment
  payment_verified: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
};

export const STATUS_COPY: Record<string, { title: string; body: (id: string) => string }> = {
  payment_verified: { title: 'Payment verified', body: (id) => `We verified your advance payment for order ${id}.` },
  confirmed: { title: 'Order confirmed', body: (id) => `Order ${id} is confirmed and your jerseys are reserved.` },
  processing: { title: 'Order is being prepared', body: (id) => `We are preparing order ${id}.` },
  shipped: { title: 'Order shipped', body: (id) => `Order ${id} is on its way. Keep the remaining amount ready for delivery.` },
  delivered: { title: 'Order delivered', body: (id) => `Order ${id} was delivered. You can now review your jerseys.` },
  cancelled: { title: 'Order cancelled', body: (id) => `Order ${id} was cancelled.` },
  rejected: { title: 'Payment rejected', body: (id) => `We could not verify the payment for order ${id}.` },
};
