import type {
  DeliveryZone,
  Edition,
  KitType,
  OrderStatus,
  PaymentStatus,
  Sleeve,
  StoreSettings,
} from "./types";

export const EDITION_LABEL: Record<Edition, string> = {
  player: "Player Edition",
  fan: "Fan Edition",
  retro: "Retro Edition",
};
export const SLEEVE_LABEL: Record<Sleeve, string> = {
  half: "Half sleeve",
  full: "Full sleeve",
};
export const KIT_LABEL: Record<KitType, string> = {
  home: "Home",
  away: "Away",
  third: "Third",
};
export const ZONE_LABEL: Record<DeliveryZone, string> = {
  insideDhaka: "Inside Dhaka",
  outsideDhaka: "Outside Dhaka",
  subcity: "Subcity",
};
export const ZONE_HINT: Record<DeliveryZone, string> = {
  insideDhaka: "Dhaka city areas",
  outsideDhaka: "Everywhere else in Bangladesh",
  subcity:
    "Savar, Keraniganj, Dhamrai, Nawabganj, Dohar, Gazipur and Narayanganj",
};

export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; tone: string }
> = {
  pending_payment_verification: {
    label: "Pending payment verification",
    tone: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
  },
  payment_verified: {
    label: "Payment verified",
    tone: "bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-200",
  },
  confirmed: {
    label: "Confirmed",
    tone: "bg-indigo-100 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-200",
  },
  processing: {
    label: "Processing",
    tone: "bg-violet-100 text-violet-900 dark:bg-violet-500/20 dark:text-violet-200",
  },
  shipped: {
    label: "Shipped",
    tone: "bg-blue-100 text-blue-900 dark:bg-blue-500/20 dark:text-blue-200",
  },
  delivered: {
    label: "Delivered",
    tone: "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200",
  },
  cancelled: {
    label: "Cancelled",
    tone: "bg-zinc-200 text-zinc-800 dark:bg-zinc-500/30 dark:text-zinc-200",
  },
  rejected: {
    label: "Rejected",
    tone: "bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-200",
  },
};
export const PAYMENT_STATUS: Record<
  PaymentStatus,
  { label: string; tone: string }
> = {
  pending_verification: {
    label: "Pending verification",
    tone: ORDER_STATUS.pending_payment_verification.tone,
  },
  verified: { label: "Verified", tone: ORDER_STATUS.delivered.tone },
  rejected: { label: "Rejected", tone: ORDER_STATUS.rejected.tone },
};
export const TIMELINE: OrderStatus[] = [
  "pending_payment_verification",
  "payment_verified",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

/** Valid next statuses an admin can move an order to (mirrors Cloud Functions). */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  payment_verified: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  pending_payment_verification: ["cancelled"],
};

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "ORBRIC",
  tagline: "THE HOME OF FOOTBALL CULTURE.",
  logoUrl: "",
  accentColor: "#4F0800",
  contact: { phone: "", email: "", address: "Dhaka, Bangladesh", hours: "" },
  social: { facebook: "", instagram: "", youtube: "", x: "" },
  deliveryCharges: { insideDhaka: 70, outsideDhaka: 130, subcity: 100 },
  advancePayment: 200,
  bkashNumber: "01568931456",
  customNameNumberPrice: 250,
  sizes: ["S", "M", "L", "XL", "XXL"],
  defaultPrices: {
    player: { half: 1150, full: 1250 },
    fan: { half: 850, full: 950 },
    retro: { half: 1350, full: 1450 },
  },
  banners: [],
};
