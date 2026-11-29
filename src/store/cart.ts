import { create } from 'zustand';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { makeLineId } from '@/lib/pricing';
import type { CartItem } from '@/lib/types';

export type NewCartItem = Omit<CartItem, 'lineId'>;
const MAX_QTY = 10;
const PENDING_KEY = 'orbric:pending-cart';

/** Guest added a configured jersey: keep it through sign-in so nothing is lost. */
export const savePendingItem = (item: NewCartItem, returnTo: string) =>
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ item, returnTo }));
export const takePendingItem = (): { item: NewCartItem; returnTo: string } | null => {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};
export const hasPendingItem = () => !!sessionStorage.getItem(PENDING_KEY);

interface CartState {
  items: CartItem[]; ready: boolean; uid: string | null;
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
  if (i >= 0) return items.map((x, k) => (k === i ? { ...x, quantity: Math.min(MAX_QTY, x.quantity + item.quantity) } : x));
  return [...items, { ...item, lineId, quantity: Math.min(MAX_QTY, item.quantity) }];
};

export const useCartStore = create<CartState>((set, get) => {
  const persist = async (items: CartItem[]) => {
    const uid = get().uid;
    if (!uid) return;
    set({ items });
    await setDoc(doc(db, 'carts', uid), { items, updatedAt: serverTimestamp() });
  };
  return {
    items: [], ready: false, uid: null,
    init: (uid) => {
      if (!uid) { set({ items: [], ready: true, uid: null }); return () => {}; }
      set({ uid, ready: false });
      return onSnapshot(doc(db, 'carts', uid), (s) => set({ items: (s.data()?.items ?? []) as CartItem[], ready: true }), () => set({ ready: true }));
    },
    add: (item) => persist(merge(get().items, item)),
    replace: (oldId, item) => persist(merge(get().items.filter((x) => x.lineId !== oldId), item)),
    setQty: (lineId, qty) => persist(get().items.map((x) => (x.lineId === lineId ? { ...x, quantity: Math.max(1, Math.min(MAX_QTY, qty)) } : x))),
    remove: (lineId) => persist(get().items.filter((x) => x.lineId !== lineId)),
    clearLocal: () => set({ items: [] }),
  };
});
