import { Timestamp } from 'firebase/firestore';
import { STORE_REVIEWS } from '@/data/storeData';
import type { Order, OrderStatus, PaymentStatus, Review } from '@/lib/types';

const ORDERS_KEY = 'orbric:orders';
const REVIEWS_KEY = 'orbric:reviews';
const NOTES_KEY = 'orbric:order-notes';

export interface LocalOrderNote {
  id: string;
  orderId: string;
  text: string;
  by: string;
  createdAtMs: number;
}

type StoredOrder = Omit<Order, 'createdAt' | 'updatedAt' | 'statusHistory'> & {
  createdAtMs: number;
  statusHistory: { status: OrderStatus; atMs: number; note?: string }[];
};

type StoredReview = Omit<Review, 'createdAt'> & {
  createdAtMs: number;
};

function hydrateOrder(raw: StoredOrder): Order {
  return {
    ...raw,
    createdAt: Timestamp.fromMillis(raw.createdAtMs || Date.now()),
    statusHistory: (raw.statusHistory ?? []).map((h) => ({
      status: h.status,
      at: Timestamp.fromMillis(h.atMs || raw.createdAtMs || Date.now()),
      note: h.note,
    })),
  };
}

function hydrateReview(raw: StoredReview): Review {
  return {
    ...raw,
    createdAt: Timestamp.fromMillis(raw.createdAtMs || Date.now()),
  };
}

function readRawOrders(): StoredOrder[] {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    return raw ? (JSON.parse(raw) as StoredOrder[]) : [];
  } catch {
    return [];
  }
}

function writeRawOrders(list: StoredOrder[]) {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event('orbric:orders-updated'));
  } catch {
    // ignore storage quota error
  }
}

export function getLocalOrders(): Order[] {
  return readRawOrders()
    .map(hydrateOrder)
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}

export function getLocalOrderById(orderId: string): Order | undefined {
  return getLocalOrders().find((o) => o.orderId === orderId || o.id === orderId);
}

export function saveLocalOrder(
  data: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'statusHistory'>
): Order {
  const now = Date.now();
  const stored: StoredOrder = {
    ...data,
    id: data.orderId,
    createdAtMs: now,
    statusHistory: [
      {
        status: data.orderStatus,
        atMs: now,
        note: 'Order placed and awaiting bKash verification.',
      },
    ],
  };

  writeRawOrders([stored, ...readRawOrders()]);
  return hydrateOrder(stored);
}

export function updateLocalOrderPayment(
  orderId: string,
  action: 'verify' | 'reject',
  note?: string
): Order | undefined {
  const list = readRawOrders();
  const now = Date.now();
  let updated: StoredOrder | undefined;

  const nextList = list.map((o) => {
    if (o.id !== orderId && o.orderId !== orderId) return o;
    const paymentStatus: PaymentStatus = action === 'verify' ? 'verified' : 'rejected';
    const orderStatus: OrderStatus = action === 'verify' ? 'payment_verified' : 'rejected';
    updated = {
      ...o,
      paymentStatus,
      orderStatus,
      stockState: action === 'reject' ? 'released' : o.stockState,
      statusHistory: [
        ...(o.statusHistory ?? []),
        {
          status: orderStatus,
          atMs: now,
          note: note?.trim() || (action === 'verify' ? 'bKash advance payment verified.' : 'Payment rejected.'),
        },
      ],
    };
    return updated;
  });

  writeRawOrders(nextList);
  return updated ? hydrateOrder(updated) : undefined;
}

export function updateLocalOrderStatus(
  orderId: string,
  status: OrderStatus,
  note?: string
): Order | undefined {
  const list = readRawOrders();
  const now = Date.now();
  let updated: StoredOrder | undefined;

  const nextList = list.map((o) => {
    if (o.id !== orderId && o.orderId !== orderId) return o;
    updated = {
      ...o,
      orderStatus: status,
      stockState:
        status === 'delivered'
          ? 'committed'
          : status === 'cancelled' || status === 'rejected'
            ? 'released'
            : o.stockState,
      statusHistory: [
        ...(o.statusHistory ?? []),
        {
          status,
          atMs: now,
          note: note?.trim() || undefined,
        },
      ],
    };
    return updated;
  });

  writeRawOrders(nextList);
  return updated ? hydrateOrder(updated) : undefined;
}

export function getLocalOrderNotes(orderId: string): LocalOrderNote[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as LocalOrderNote[];
    return all.filter((n) => n.orderId === orderId).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export function addLocalOrderNote(orderId: string, text: string, by: string): LocalOrderNote {
  const note: LocalOrderNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId,
    text: text.trim(),
    by,
    createdAtMs: Date.now(),
  };
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    const all = raw ? (JSON.parse(raw) as LocalOrderNote[]) : [];
    localStorage.setItem(NOTES_KEY, JSON.stringify([note, ...all]));
  } catch {
    // ignore
  }
  return note;
}

export function getAllReviews(productId?: string): Review[] {
  let local: Review[] = [];
  try {
    const raw = localStorage.getItem(REVIEWS_KEY);
    if (raw) {
      local = (JSON.parse(raw) as StoredReview[]).map(hydrateReview);
    }
  } catch {
    local = [];
  }

  const combined = [...local, ...STORE_REVIEWS].filter((r) => r.isPublished);
  const filtered = productId ? combined.filter((r) => r.productId === productId) : combined;
  return filtered.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
}

export function addLocalReview(input: {
  productId: string;
  productName: string;
  customerName: string;
  rating: number;
  reviewText: string;
  images: string[];
  orderId?: string;
}): Review {
  const now = Date.now();
  const stored: StoredReview = {
    id: `rev-${now}-${Math.random().toString(36).slice(2, 7)}`,
    productId: input.productId,
    productName: input.productName,
    orderId: input.orderId ?? '',
    userId: 'local-customer',
    customerName: input.customerName.trim(),
    customerPhoto: '',
    rating: input.rating,
    reviewText: input.reviewText.trim(),
    images: input.images,
    isPublished: true,
    createdAtMs: now,
  };

  try {
    const existing = JSON.parse(localStorage.getItem(REVIEWS_KEY) || '[]') as StoredReview[];
    localStorage.setItem(REVIEWS_KEY, JSON.stringify([stored, ...existing]));
    window.dispatchEvent(new Event('orbric:reviews-updated'));
  } catch {
    // ignore storage quota error
  }

  return hydrateReview(stored);
}

export function fileToCompressedDataUrl(file: File, maxDim = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not process image'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to read image'));
    };
    img.src = url;
  });
}