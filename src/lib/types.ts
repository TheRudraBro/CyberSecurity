import type { Timestamp } from 'firebase/firestore';

export type Edition = 'player' | 'fan' | 'retro';
export type Sleeve = 'half' | 'full';
export type KitType = 'home' | 'away' | 'third';
export type EntityType = 'club' | 'national';
export type DeliveryZone = 'insideDhaka' | 'outsideDhaka' | 'subcity';
export type PaymentStatus = 'pending_verification' | 'verified' | 'rejected';
export type OrderStatus =
  | 'pending_payment_verification' | 'payment_verified' | 'confirmed' | 'processing'
  | 'shipped' | 'delivered' | 'cancelled' | 'rejected';

export interface Category {
  id: string; name: string; slug: string; description: string; image: string;
  order: number; isActive: boolean; isDemo?: boolean;
}

export interface Product {
  id: string; name: string; slug: string; categoryId: string;
  clubOrCountry: string; entityType: EntityType; season: string; kitType: KitType; edition: Edition;
  description: string; images: string[];
  sleeveOptions: Sleeve[];
  prices?: Partial<Record<Sleeve, number>>;
  discountPrices?: Partial<Record<Sleeve, number>>;
  sizesAndStock: Record<string, number>;
  reserved?: Record<string, number>;
  isFeatured: boolean; isBestSeller: boolean; isTrending: boolean; isActive: boolean; isDemo?: boolean;
  ratingAvg?: number; ratingCount?: number; soldCount?: number;
  createdAt?: Timestamp;
}

export interface Patch { id: string; name: string; image: string; price: number; isActive: boolean; isDemo?: boolean }
export interface PlayerCustomization {
  id: string; playerName: string; playerNumber: string; price: number; teams?: string[]; isActive: boolean; isDemo?: boolean;
}

export interface Banner { id: string; title: string; subtitle: string; image: string; link: string; cta: string }

export interface StoreSettings {
  storeName: string; tagline: string; logoUrl: string; accentColor: string;
  contact: { phone: string; email: string; address: string; hours: string };
  social: { facebook: string; instagram: string; youtube: string; x: string };
  deliveryCharges: Record<DeliveryZone, number>;
  advancePayment: number; bkashNumber: string; customNameNumberPrice: number;
  sizes: string[];
  defaultPrices: Record<Edition, Record<Sleeve, number>>;
  banners: Banner[];
}

export type NameNumber =
  | { mode: 'none' }
  | { mode: 'imported'; id: string }
  | { mode: 'custom'; name: string; number: string };

export interface CartItem {
  lineId: string; productId: string; slug: string; name: string; image: string;
  edition: Edition; sleeve: Sleeve; size: string; quantity: number;
  nameNumber: NameNumber; patchIds: string[];
}

export interface UserProfile {
  uid: string; name: string; email: string; phone: string; photoURL: string;
  role: 'customer' | 'admin'; disabled: boolean; createdAt?: Timestamp;
}

export interface Address {
  id: string; label: string; fullName: string; phone: string;
  division: string; district: string; thana: string; road: string; house: string; instructions?: string;
}

export interface OrderLine {
  productId: string; slug: string; name: string; image: string; edition: Edition;
  sleeve: Sleeve; size: string; quantity: number;
  basePrice: number; nameNumberLabel: string; nameNumberPrice: number;
  patches: { id: string; name: string; price: number }[];
  unitPrice: number; lineTotal: number;
}

export interface Order {
  id: string; orderId: string; userId: string;
  customerDetails: { fullName: string; phone: string; email: string };
  deliveryAddress: { division: string; district: string; thana: string; road: string; house: string; instructions?: string };
  deliveryZone: DeliveryZone;
  items: OrderLine[];
  subtotal: number; deliveryCharge: number; total: number; advanceAmount: number; remainingAmount: number;
  transactionId: string; paymentMethod: 'bkash';
  paymentStatus: PaymentStatus; orderStatus: OrderStatus;
  stockState: 'reserved' | 'committed' | 'released';
  statusHistory: { status: OrderStatus; at: Timestamp; note?: string }[];
  createdAt: Timestamp; updatedAt?: Timestamp;
}

export interface Review {
  id: string; productId: string; productName: string; orderId: string; userId: string;
  customerName: string; customerPhoto: string; rating: number; reviewText: string; images: string[];
  isPublished: boolean; reportCount?: number; isDemo?: boolean; createdAt: Timestamp;
}

export interface AppNotification {
  id: string; userId: string; title: string; body: string; orderId?: string; read: boolean; createdAt: Timestamp;
}
