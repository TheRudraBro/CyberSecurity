import type { CartItem, NameNumber, Patch, PlayerCustomization, Product, Sleeve, StoreSettings } from './types';

/** Keep in sync with functions/src/lib.ts. The server recalculates every order. */
export function basePrice(p: Product, s: StoreSettings, sleeve: Sleeve) {
  const list = p.prices?.[sleeve] ?? s.defaultPrices[p.edition][sleeve];
  const disc = p.discountPrices?.[sleeve];
  const price = disc && disc > 0 && disc < list ? disc : list;
  return { list, price };
}

export function fromPrice(p: Product, s: StoreSettings) {
  const opts = p.sleeveOptions.length ? p.sleeveOptions : (['half'] as Sleeve[]);
  const all = opts.map((o) => basePrice(p, s, o));
  return all.reduce((a, b) => (b.price < a.price ? b : a));
}

export const playerLabel = (pl: PlayerCustomization) => `${pl.playerName} ${pl.playerNumber}`;

export function nameNumberInfo(nn: NameNumber, players: PlayerCustomization[], s: StoreSettings) {
  if (nn.mode === 'none') return { label: '', price: 0, valid: true };
  if (nn.mode === 'custom') return { label: `${nn.name.toUpperCase()} ${nn.number}`, price: s.customNameNumberPrice, valid: true };
  const pl = players.find((x) => x.id === nn.id);
  return pl ? { label: playerLabel(pl), price: pl.price, valid: true } : { label: 'Unavailable player', price: 0, valid: false };
}

export interface Breakdown {
  lines: { label: string; amount: number }[];
  unit: number;
  valid: boolean;
}

export function breakdown(
  p: Product, s: StoreSettings, players: PlayerCustomization[], patches: Patch[],
  sel: { sleeve: Sleeve; nameNumber: NameNumber; patchIds: string[] },
): Breakdown {
  const lines: Breakdown['lines'] = [];
  let valid = true;
  const base = basePrice(p, s, sel.sleeve).price;
  lines.push({ label: `${p.edition === 'player' ? 'Player Edition' : p.edition === 'fan' ? 'Fan Edition' : 'Retro Edition'} ${sel.sleeve === 'half' ? 'Half' : 'Full'} Sleeve`, amount: base });
  const nn = nameNumberInfo(sel.nameNumber, players, s);
  if (!nn.valid) valid = false;
  if (nn.label && nn.price) lines.push({ label: sel.nameNumber.mode === 'custom' ? `Custom: ${nn.label}` : nn.label, amount: nn.price });
  for (const id of sel.patchIds) {
    const pa = patches.find((x) => x.id === id);
    if (!pa) { valid = false; continue; }
    lines.push({ label: pa.name, amount: pa.price });
  }
  return { lines, unit: lines.reduce((a, l) => a + l.amount, 0), valid };
}

export function priceCartItem(item: CartItem, p: Product | undefined, s: StoreSettings, players: PlayerCustomization[], patches: Patch[]) {
  if (!p || !p.isActive || !p.sleeveOptions.includes(item.sleeve)) return null;
  return breakdown(p, s, players, patches, item);
}

export const makeLineId = (productId: string, sleeve: Sleeve, size: string, nn: NameNumber, patchIds: string[]) =>
  [
    productId, sleeve, size,
    nn.mode === 'none' ? 'none' : nn.mode === 'imported' ? `imp:${nn.id}` : `cus:${nn.name.trim().toUpperCase()}:${nn.number.trim()}`,
    [...patchIds].sort().join('+') || 'nopatch',
  ].join('|').replace(/[/.]/g, '_');
