import { create } from 'zustand';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const GUEST_KEY = 'orbric:guest-wishlist';

const readGuestWishlist = (): string[] => {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

const writeGuestWishlist = (ids: string[]) => {
  try {
    if (ids.length === 0) localStorage.removeItem(GUEST_KEY);
    else localStorage.setItem(GUEST_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota / private browser mode errors
  }
};

const isPermissionError = (err: unknown): boolean => {
  const code = (err as { code?: string })?.code ?? '';
  const msg = (err as { message?: string })?.message ?? '';
  return code === 'permission-denied' || code === 'unauthenticated' || /permission/i.test(msg);
};

interface WishlistState {
  ids: string[];
  ready: boolean;
  uid: string | null;
  init: (uid: string | null) => () => void;
  toggle: (productId: string) => Promise<boolean>;
  remove: (productId: string) => Promise<void>;
  clearLocal: () => void;
}

export const useWishlistStore = create<WishlistState>((set, get) => {
  const persist = async (nextIds: string[]) => {
    const uniqueIds = Array.from(new Set(nextIds));
    const uid = get().uid;
    set({ ids: uniqueIds });
    writeGuestWishlist(uniqueIds);
    if (!uid) return;
    try {
      await setDoc(doc(db, 'wishlists', uid), { ids: uniqueIds, updatedAt: serverTimestamp() });
      writeGuestWishlist([]);
    } catch (err) {
      if (isPermissionError(err)) return;
      throw err;
    }
  };

  return {
    ids: [],
    ready: false,
    uid: null,
    init: (uid) => {
      if (!uid) {
        set({ ids: readGuestWishlist(), ready: true, uid: null });
        return () => {};
      }
      set({ uid, ready: false });
      let mergedGuest = false;
      return onSnapshot(
        doc(db, 'wishlists', uid),
        async (snap) => {
          const remote = Array.isArray(snap.data()?.ids) ? (snap.data()?.ids as string[]) : [];
          if (!mergedGuest) {
            mergedGuest = true;
            const guest = readGuestWishlist();
            if (guest.length > 0) {
              const combined = Array.from(new Set([...remote, ...guest]));
              set({ ids: combined, ready: true });
              try {
                await setDoc(doc(db, 'wishlists', uid), { ids: combined, updatedAt: serverTimestamp() });
                writeGuestWishlist([]);
              } catch {
                writeGuestWishlist(combined);
              }
              return;
            }
          }
          const fallback = remote.length > 0 ? remote : readGuestWishlist();
          set({ ids: fallback, ready: true });
        },
        () => set({ ids: readGuestWishlist(), ready: true })
      );
    },
    toggle: async (productId) => {
      const exists = get().ids.includes(productId);
      const next = exists ? get().ids.filter((id) => id !== productId) : [...get().ids, productId];
      await persist(next);
      return !exists;
    },
    remove: async (productId) => {
      await persist(get().ids.filter((id) => id !== productId));
    },
    clearLocal: () => {
      writeGuestWishlist([]);
      set({ ids: [] });
    },
  };
});