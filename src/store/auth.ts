import { create } from "zustand";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { toast } from "sonner";
import { auth, db, googleProvider } from "@/lib/firebase";
import type { UserProfile } from "@/lib/types";

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  ready: boolean;
  init: () => () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  google: () => Promise<void>;
  reset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const inflight = new Map<string, Promise<void>>();
function ensureProfile(u: User, name?: string) {
  const existing = inflight.get(u.uid);
  if (existing) return existing;
  const p = (async () => {
    const ref = doc(db, "users", u.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: u.uid,
        name: u.displayName || name || "",
        email: u.email || "",
        phone: "",
        photoURL: u.photoURL || "",
        role: "customer",
        disabled: false,
        createdAt: serverTimestamp(),
      });
    }
  })().finally(() => setTimeout(() => inflight.delete(u.uid), 2000));
  inflight.set(u.uid, p);
  return p;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  isAdmin: false,
  ready: false,
  init: () => {
    let unsubProfile = () => {};
    const unsub = onAuthStateChanged(auth, async (user) => {
      unsubProfile();
      if (!user) {
        set({ user: null, profile: null, isAdmin: false, ready: true });
        return;
      }
      set({ user, ready: false });
      try {
        const token = await user.getIdTokenResult(true);
        const claimAdmin = token.claims.admin === true;
        await ensureProfile(user);
        unsubProfile = onSnapshot(
          doc(db, "users", user.uid),
          (s) => {
            const profile = s.exists()
              ? ({ ...s.data(), uid: s.id } as UserProfile)
              : null;
            if (profile?.disabled) {
              toast.error("This account has been disabled. Contact support.");
              signOut(auth);
              return;
            }
            const isAdmin = claimAdmin || profile?.role === "admin";
            set({ profile, isAdmin, ready: true });
          },
          (e) => {
            console.error("Profile snapshot failed", e);
            set({ isAdmin: claimAdmin, ready: true });
          }
        );
      } catch (e) {
        console.error("Auth init failed", e);
        set({ ready: true });
      }
    });
    return () => {
      unsub();
      unsubProfile();
    };
  },
  signIn: async (email, password) => {
    await signInWithEmailAndPassword(auth, email, password);
  },
  signUp: async (name, email, password) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    await ensureProfile(cred.user, name);
    await updateDoc(doc(db, "users", cred.user.uid), { name });
  },
  google: async () => {
    await signInWithPopup(auth, googleProvider);
  },
  reset: async (email) => {
    await sendPasswordResetEmail(auth, email);
  },
  logout: async () => {
    await signOut(auth);
  },
}));