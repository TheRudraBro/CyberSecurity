import { create } from "zustand";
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

export const useCatalogStore = create<CatalogState>((set) => ({
  categories: STORE_CATEGORIES.filter((c) => c.isActive).sort(
    (a, b) => a.order - b.order,
  ),
  products: STORE_PRODUCTS.filter((p) => p.isActive),
  patches: STORE_PATCHES.filter((p) => p.isActive),
  players: STORE_PLAYERS.filter((p) => p.isActive),
  settings: STORE_SETTINGS,
  ready: true,
  error: null,
  init: () => {
    const rgb = hexToRgbTriplet(STORE_SETTINGS.accentColor);
    if (rgb) document.documentElement.style.setProperty("--accent", rgb);
    document.title = `${STORE_SETTINGS.storeName} | ${STORE_SETTINGS.tagline
      .replace(/\.$/, "")
      .toLowerCase()
      .replace(/^./, (c) => c.toUpperCase())}`;
    set({
      categories: STORE_CATEGORIES.filter((c) => c.isActive).sort(
        (a, b) => a.order - b.order,
      ),
      products: STORE_PRODUCTS.filter((p) => p.isActive),
      patches: STORE_PATCHES.filter((p) => p.isActive),
      players: STORE_PLAYERS.filter((p) => p.isActive),
      settings: STORE_SETTINGS,
      ready: true,
    });
    return () => {};
  },
}));
