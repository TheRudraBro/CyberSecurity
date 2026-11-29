import { create } from 'zustand';
import { arrayRemove, arrayUnion, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface WishlistState {
  ids: string[]; uid: string | null;
  init: (uid: string | null) => () => void;
  toggle: (productId: string) => Promise<boolean>;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  ids: [], uid: null,
  init: (uid) => {
    if (!uid) { set({ ids: [], uid: null }); return () => {}; }
    set({ uid });
    return onSnapshot(doc(db, 'wishlists', uid), (s) => set({ ids: (s.data()?.productIds ?? []) as string[] }), () => {});
  },
  toggle: async (productId) => {
    const { uid, ids } = get();
    if (!uid) return false;
    const has = ids.includes(productId);
    set({ ids: has ? ids.filter((i) => i !== productId) : [...ids, productId] });
    await setDoc(doc(db, 'wishlists', uid), { productIds: has ? arrayRemove(productId) : arrayUnion(productId) }, { merge: true });
    return !has;
  },
}));
