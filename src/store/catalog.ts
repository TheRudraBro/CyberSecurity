import { create } from "zustand";
import { collection, doc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEFAULT_SETTINGS } from "@/lib/constants";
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

const mapDocs = <T>(s: { docs: { id: string; data: () => unknown }[] }) =>
  s.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T);

export const useCatalogStore = create<CatalogState>((set) => ({
  categories: [],
  products: [],
  patches: [],
  players: [],
  settings: DEFAULT_SETTINGS,
  ready: false,
  error: null,
  init: () => {
    const loaded = new Set<string>();
    const mark = (k: string) => {
      loaded.add(k);
      if (loaded.size >= 3) set({ ready: true });
    };
    const fail = (e: Error) => {
      console.error(e);
      set({ error: e.message, ready: true });
    };
    const active = (c: string) =>
      query(collection(db, c), where("isActive", "==", true));
    const subs = [
      onSnapshot(
        active("products"),
        (s) => {
          set({ products: mapDocs<Product>(s) });
          mark("p");
        },
        fail,
      ),
      onSnapshot(
        active("categories"),
        (s) => {
          set({
            categories: mapDocs<Category>(s).sort((a, b) => a.order - b.order),
          });
          mark("c");
        },
        fail,
      ),
      onSnapshot(
        doc(db, "settings", "store"),
        (s) => {
          const d = (s.data() ?? {}) as Partial<StoreSettings>;
          const settings: StoreSettings = {
            ...DEFAULT_SETTINGS,
            ...d,
            contact: { ...DEFAULT_SETTINGS.contact, ...d.contact },
            social: { ...DEFAULT_SETTINGS.social, ...d.social },
            deliveryCharges: {
              ...DEFAULT_SETTINGS.deliveryCharges,
              ...d.deliveryCharges,
            },
            defaultPrices: {
              player: {
                ...DEFAULT_SETTINGS.defaultPrices.player,
                ...d.defaultPrices?.player,
              },
              fan: {
                ...DEFAULT_SETTINGS.defaultPrices.fan,
                ...d.defaultPrices?.fan,
              },
              retro: {
                ...DEFAULT_SETTINGS.defaultPrices.retro,
                ...d.defaultPrices?.retro,
              },
            },
            banners: d.banners ?? [],
          };
          set({ settings });
          const rgb = hexToRgbTriplet(settings.accentColor);
          if (rgb) document.documentElement.style.setProperty("--accent", rgb);
          document.title = `${settings.storeName} | ${settings.tagline
            .replace(/\.$/, "")
            .toLowerCase()
            .replace(/^./, (c) => c.toUpperCase())}`;
          mark("s");
        },
        fail,
      ),
      onSnapshot(
        active("patches"),
        (s) => set({ patches: mapDocs<Patch>(s) }),
        fail,
      ),
      onSnapshot(
        active("playerCustomizations"),
        (s) => set({ players: mapDocs<PlayerCustomization>(s) }),
        fail,
      ),
    ];
    return () => subs.forEach((u) => u());
  },
}));
