import { create } from 'zustand';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { makeLineId } from '@/lib/pricing';
import type { CartItem } from '@/lib/types';

export type NewCartItem = Omit<CartItem, 'lineId'>;
const MAX_QTY = 10;
const PENDING_KEY = 'orbric:pending-cart';
const GUEST_KEY = 'orbric:guest-cart';

/** Guest added a configured jersey: keep it through sign-in so nothing is lost. */
export const savePendingItem = (item: NewCartItem, returnTo: string) => {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ item, returnTo }));
  } catch {
    // ignore storage errors on restricted mobile browsers
  }
};

export const takePendingItem = (): { item: NewCartItem; returnTo: string } | null => {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const hasPendingItem = () => {
  try {
    return !!sessionStorage.getItem(PENDING_KEY);
  } catch {
    return false;
  }
};

const readGuestCart = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeGuestCart = (items: CartItem[]) => {
  try {
    if (items.length === 0) localStorage.removeItem(GUEST_KEY);
    else localStorage.setItem(GUEST_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota / private mode errors
  }
};

const stripUndefined = <T>(val: T): T => {
  if (Array.isArray(val)) return val.map(stripUndefined) as unknown as T;
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) out[k] = stripUndefined(v);
    }
    return out as T;
  }
  return val;
};

const isPermissionError = (err: unknown): boolean => {
  const code = (err as { code?: string })?.code ?? '';
  const msg = (err as { message?: string })?.message ?? '';
  return code === 'permission-denied' || code === 'unauthenticated' || /permission/i.test(msg);
};

interface CartState {
  items: CartItem[];
  ready: boolean;
  uid: string | null;
  init: (uid: string | null) => () => void;
  add: (item: NewCartItem) => Promise<void>;
  replace: (oldLineId: string, item: NewCartItem) => Promise<void>;
  setQty: (lineId: string, qty: number) => Promise<void>;
  remove: (lineId: string) => Promise<void>;
  clearLocal: () => void;
}

const merge = (items: CartItem[], item: NewCartItem): CartItem[] => {
  const lineId = makeLineId(item.productId, item.sleeve, item.size, item.nameNumber, item.patchIds);
  const i = items.findIndex((x) => x.lineId === lineId);
  if (i >= 0) {
    return items.map((x, k) => (k === i ? { ...x, quantity: Math.min(MAX_QTY, x.quantity + item.quantity) } : x));
  }
  return [...items, { ...item, lineId, quantity: Math.min(MAX_QTY, item.quantity) }];
};

export const useCartStore = create<CartState>((set, get) => {
  const persist = async (rawItems: CartItem[]) => {
    const items = stripUndefined(rawItems);
    const uid = get().uid;
    set({ items });
    writeGuestCart(items);
    if (!uid) return;
    try {
      await setDoc(doc(db, 'carts', uid), { items, updatedAt: serverTimestamp() });
      writeGuestCart([]);
    } catch (err) {
      if (isPermissionError(err)) return;
      throw err;
    }
  };

  return {
    items: [],
    ready: false,
    uid: null,
    init: (uid) => {
      if (!uid) {
        set({ items: readGuestCart(), ready: true, uid: null });
        return () => {};
      }
      set({ uid, ready: false });
      let mergedGuest = false;
      return onSnapshot(
        doc(db, 'carts', uid),
        async (s) => {
          const remote = (s.data()?.items ?? []) as CartItem[];
          if (!mergedGuest) {
            mergedGuest = true;
            const guest = readGuestCart();
            if (guest.length > 0) {
              let combined = [...remote];
              for (const g of guest) {
                combined = merge(combined, g);
              }
              const clean = stripUndefined(combined);
              set({ items: clean, ready: true });
              try {
                await setDoc(doc(db, 'carts', uid), { items: clean, updatedAt: serverTimestamp() });
                writeGuestCart([]);
              } catch {
                writeGuestCart(clean);
              }
              return;
            }
          }
          const localFallback = remote.length > 0 ? remote : readGuestCart();
          set({ items: localFallback, ready: true });
        },
        () => set({ items: readGuestCart(), ready: true })
      );
    },
    add: (item) => persist(merge(get().items, item)),
    replace: (oldId, item) => persist(merge(get().items.filter((x) => x.lineId !== oldId), item)),
    setQty: (lineId, qty) =>
      persist(get().items.map((x) => (x.lineId === lineId ? { ...x, quantity: Math.max(1, Math.min(MAX_QTY, qty)) } : x))),
    remove: (lineId) => persist(get().items.filter((x) => x.lineId !== lineId)),
    clearLocal: () => {
      writeGuestCart([]);
      set({ items: [] });
    },
  };
});