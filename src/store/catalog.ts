import { create } from "zustand";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  STORE_CATEGORIES,
  STORE_PATCHES,
  STORE_PLAYERS,
  STORE_PRODUCTS,
  STORE_SETTINGS,
} from "@/data/storeData";
import type {
  Category,
  Patch,
  PlayerCustomization,
  Product,
  StoreSettings,
} from "@/lib/types";
import { hexToRgbTriplet } from "@/lib/utils";

interface CatalogState {
  categories: Category[];
  products: Product[];
  patches: Patch[];
  players: PlayerCustomization[];
  settings: StoreSettings;
  ready: boolean;
  error: string | null;
  init: () => () => void;
}

function mergeById<T extends { id: string; isActive?: boolean; isDemo?: boolean }>(
  baseList: T[],
  remoteList: (T & { isDeleted?: boolean })[]
): T[] {
  const map = new Map<string, T>();
  for (const item of baseList) {
    map.set(item.id, item);
  }
  for (const remote of remoteList) {
    if (remote.isDeleted) {
      map.delete(remote.id);
    } else {
      const existing = map.get(remote.id);
      map.set(
        remote.id,
        existing ? { ...existing, ...remote, isDemo: false } : remote
      );
    }
  }
  return Array.from(map.values()).filter((item) => item.isActive !== false);
}

function applyThemeAndTitle(settings: StoreSettings) {
  const rgb = hexToRgbTriplet(settings.accentColor);
  if (rgb) document.documentElement.style.setProperty("--accent", rgb);
  document.title = `${settings.storeName} | ${settings.tagline
    .replace(/\.$/, "")
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase())}`;
}

export const useCatalogStore = create<CatalogState>((set) => ({
  categories: STORE_CATEGORIES.filter((c) => c.isActive).sort(
    (a, b) => a.order - b.order
  ),
  products: STORE_PRODUCTS.filter((p) => p.isActive),
  patches: STORE_PATCHES.filter((p) => p.isActive),
  players: STORE_PLAYERS.filter((p) => p.isActive),
  settings: STORE_SETTINGS,
  ready: true,
  error: null,
  init: () => {
    applyThemeAndTitle(STORE_SETTINGS);

    let fsCategories: (Category & { isDeleted?: boolean })[] = [];
    let fsProducts: (Product & { isDeleted?: boolean })[] = [];
    let fsPatches: (Patch & { isDeleted?: boolean })[] = [];
    let fsPlayers: (PlayerCustomization & { isDeleted?: boolean })[] = [];
    let currentSettings: StoreSettings = STORE_SETTINGS;

    const sync = () => {
      const categories = mergeById(STORE_CATEGORIES, fsCategories).sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0)
      );
      const products = mergeById(STORE_PRODUCTS, fsProducts);
      const patches = mergeById(STORE_PATCHES, fsPatches);
      const players = mergeById(STORE_PLAYERS, fsPlayers);

      set({
        categories,
        products,
        patches,
        players,
        settings: currentSettings,
        ready: true,
        error: null,
      });
    };

    const unsubCats = onSnapshot(
      collection(db, "categories"),
      (snap) => {
        fsCategories = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as Category & { isDeleted?: boolean })
        );
        sync();
      },
      (err) => console.error("Categories sync error:", err)
    );

    const unsubProds = onSnapshot(
      collection(db, "products"),
      (snap) => {
        fsProducts = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as Product & { isDeleted?: boolean })
        );
        sync();
      },
      (err) => console.error("Products sync error:", err)
    );

    const unsubPatches = onSnapshot(
      collection(db, "patches"),
      (snap) => {
        fsPatches = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as Patch & { isDeleted?: boolean })
        );
        sync();
      },
      (err) => console.error("Patches sync error:", err)
    );

    const unsubPlayers = onSnapshot(
      collection(db, "players"),
      (snap) => {
        fsPlayers = snap.docs.map(
          (d) =>
            ({ id: d.id, ...d.data() } as PlayerCustomization & {
              isDeleted?: boolean;
            })
        );
        sync();
      },
      (err) => console.error("Players sync error:", err)
    );

    const unsubSettings = onSnapshot(
      doc(db, "settings", "store"),
      (snap) => {
        if (snap.exists()) {
          currentSettings = {
            ...STORE_SETTINGS,
            ...(snap.data() as Partial<StoreSettings>),
          };
          applyThemeAndTitle(currentSettings);
          sync();
        }
      },
      (err) => console.error("Settings sync error:", err)
    );

    return () => {
      unsubCats();
      unsubProds();
      unsubPatches();
      unsubPlayers();
      unsubSettings();
    };
  },
}));