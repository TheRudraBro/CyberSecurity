import { fromPrice } from "./pricing";
import type { Product, StoreSettings } from "./types";

export interface Filters {
  category: string[];
  team: string[];
  club: string[];
  season: string[];
  kit: string[];
  sleeve: string[];
  edition: string[];
  size: string[];
  min: string;
  max: string;
  sort: string;
}
const LIST_KEYS = [
  "category",
  "team",
  "club",
  "season",
  "kit",
  "sleeve",
  "edition",
  "size",
] as const;
export const EMPTY_FILTERS: Filters = {
  category: [],
  team: [],
  club: [],
  season: [],
  kit: [],
  sleeve: [],
  edition: [],
  size: [],
  min: "",
  max: "",
  sort: "newest",
};

export const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "popular", label: "Most Popular" },
];

export function parseFilters(sp: URLSearchParams): Filters {
  const f: Filters = { ...EMPTY_FILTERS };
  for (const k of LIST_KEYS)
    f[k] = (sp.get(k) ?? "").split("~").filter(Boolean);
  f.min = sp.get("min") ?? "";
  f.max = sp.get("max") ?? "";
  f.sort = SORTS.some((s) => s.value === sp.get("sort"))
    ? (sp.get("sort") as string)
    : "newest";
  return f;
}
export function toParams(f: Filters, extra: Record<string, string> = {}) {
  const sp = new URLSearchParams(extra);
  for (const k of LIST_KEYS) if (f[k].length) sp.set(k, f[k].join("~"));
  if (f.min) sp.set("min", f.min);
  if (f.max) sp.set("max", f.max);
  if (f.sort !== "newest") sp.set("sort", f.sort);
  return sp;
}
export const activeFilterCount = (f: Filters) =>
  LIST_KEYS.reduce((a, k) => a + f[k].length, 0) +
  (f.min ? 1 : 0) +
  (f.max ? 1 : 0);

export function matchesCategory(p: Product, catId: string): boolean {
  if (p.categoryId === catId) return true;
  if (catId === "player-edition") return p.edition === "player";
  if (catId === "fan-edition") return p.edition === "fan";
  if (catId === "national-kit")
    return p.entityType === "national" && p.edition !== "retro";
  if (catId === "club-kit")
    return p.entityType === "club" && p.edition !== "retro";
  if (catId === "club-retro")
    return p.entityType === "club" && p.edition === "retro";
  if (catId === "national-retro")
    return p.entityType === "national" && p.edition === "retro";
  return false;
}

export function applyFilters(
  products: Product[],
  f: Filters,
  s: StoreSettings,
) {
  const min = f.min ? Number(f.min) : 0;
  const max = f.max ? Number(f.max) : Infinity;
  const out = products.filter((p) => {
    if (f.category.length && !f.category.some((c) => matchesCategory(p, c)))
      return false;
    if (
      f.team.length &&
      !(p.entityType === "national" && f.team.includes(p.clubOrCountry))
    )
      return false;
    if (
      f.club.length &&
      !(p.entityType === "club" && f.club.includes(p.clubOrCountry))
    )
      return false;
    if (f.season.length && !f.season.includes(p.season)) return false;
    if (f.kit.length && !f.kit.includes(p.kitType)) return false;
    if (
      f.sleeve.length &&
      !f.sleeve.some((x) => p.sleeveOptions.includes(x as "half" | "full"))
    )
      return false;
    if (f.edition.length && !f.edition.includes(p.edition)) return false;
    if (f.size.length && !f.size.some((x) => (p.sizesAndStock[x] ?? 0) > 0))
      return false;
    const price = fromPrice(p, s).price;
    return price >= min && price <= max;
  });
  return sortProducts(out, f.sort, s);
}

export function sortProducts(list: Product[], sort: string, s: StoreSettings) {
  const a = [...list];
  const t = (p: Product) => p.createdAt?.toMillis?.() ?? 0;
  if (sort === "price-asc")
    a.sort((x, y) => fromPrice(x, s).price - fromPrice(y, s).price);
  else if (sort === "price-desc")
    a.sort((x, y) => fromPrice(y, s).price - fromPrice(x, s).price);
  else if (sort === "popular")
    a.sort((x, y) => (y.soldCount ?? 0) - (x.soldCount ?? 0));
  else a.sort((x, y) => t(y) - t(x));
  return a;
}

export const totalStock = (p: Product) =>
  Object.values(p.sizesAndStock ?? {}).reduce((a, n) => a + Math.max(0, n), 0);
export const orderedSizes = (p: Product, s: StoreSettings) => {
  const keys = Object.keys(p.sizesAndStock ?? {});
  return [
    ...s.sizes.filter((x) => keys.includes(x)),
    ...keys.filter((k) => !s.sizes.includes(k)),
  ];
};
