import { describe, expect, it } from 'vitest';
import { basePrice, breakdown, makeLineId } from './pricing';
import { classifyZone } from './bd-locations';
import { closestTeams, search } from './search';
import { customizeSchema, PHONE_RE, TRX_RE } from './validation';
import { DEFAULT_SETTINGS } from './constants';
import type { Patch, PlayerCustomization, Product } from './types';

const base: Product = {
  id: 'rm-pe', name: 'Real Madrid Home 26/27 Player Edition', slug: 'rm-pe', categoryId: 'player-edition', clubOrCountry: 'Real Madrid', entityType: 'club',
  season: '26/27', kitType: 'home', edition: 'player', description: '', images: [], sleeveOptions: ['half', 'full'], sizesAndStock: { S: 5, M: 10 },
  isFeatured: false, isBestSeller: false, isTrending: false, isActive: true,
};
const make = (o: Partial<Product>): Product => ({ ...base, ...o });
const patches: Patch[] = [
  { id: 'ucl', name: 'UEFA Champions League Patch', image: '', price: 100, isActive: true },
  { id: 'll', name: 'La Liga Patch', image: '', price: 100, isActive: true },
];
const players: PlayerCustomization[] = [
  { id: 'ronaldo-7', playerName: 'Ronaldo', playerNumber: '7', price: 250, teams: ['Portugal'], isActive: true },
  { id: 'messi-10', playerName: 'Messi', playerNumber: '10', price: 250, teams: ['Argentina'], isActive: true },
];
const S = DEFAULT_SETTINGS;

describe('default sleeve pricing', () => {
  it('matches the price table', () => {
    expect(basePrice(make({}), S, 'half').price).toBe(1150);
    expect(basePrice(make({}), S, 'full').price).toBe(1250);
    expect(basePrice(make({ edition: 'fan' }), S, 'half').price).toBe(850);
    expect(basePrice(make({ edition: 'fan' }), S, 'full').price).toBe(950);
    expect(basePrice(make({ edition: 'retro' }), S, 'half').price).toBe(1350);
    expect(basePrice(make({ edition: 'retro' }), S, 'full').price).toBe(1450);
  });
  it('product price overrides defaults and valid discounts apply', () => {
    const p = make({ prices: { full: 1300 }, discountPrices: { full: 1200, half: 2000 } });
    expect(basePrice(p, S, 'full')).toEqual({ list: 1300, price: 1200 });
    expect(basePrice(p, S, 'half').price).toBe(1150); // discount above list is ignored
  });
});

describe('customization total (spec example)', () => {
  it('Player Edition Full + Ronaldo 7 + UCL + La Liga = 1700', () => {
    const b = breakdown(make({}), S, players, patches, { sleeve: 'full', nameNumber: { mode: 'imported', id: 'ronaldo-7' }, patchIds: ['ucl', 'll'] });
    expect(b.unit).toBe(1700);
    expect(b.valid).toBe(true);
    expect(b.lines.map((l) => l.amount)).toEqual([1250, 250, 100, 100]);
    const delivery = 70, advance = 200;
    expect(b.unit + delivery).toBe(1770);
    expect(b.unit + delivery - advance).toBe(1570);
  });
  it('custom name and number costs the configured price', () => {
    const b = breakdown(make({}), S, players, patches, { sleeve: 'half', nameNumber: { mode: 'custom', name: 'Sakib', number: '10' }, patchIds: [] });
    expect(b.unit).toBe(1400);
  });
  it('flags unavailable options', () => {
    expect(breakdown(make({}), S, players, patches, { sleeve: 'half', nameNumber: { mode: 'imported', id: 'gone' }, patchIds: [] }).valid).toBe(false);
    expect(breakdown(make({}), S, players, patches, { sleeve: 'half', nameNumber: { mode: 'none' }, patchIds: ['gone'] }).valid).toBe(false);
  });
});

describe('cart line identity', () => {
  it('different size or customization makes a separate line', () => {
    const none = { mode: 'none' } as const;
    const a = makeLineId('p', 'full', 'M', none, []);
    expect(makeLineId('p', 'full', 'L', none, [])).not.toBe(a);
    expect(makeLineId('p', 'full', 'M', { mode: 'custom', name: 'A', number: '1' }, [])).not.toBe(a);
    expect(makeLineId('p', 'full', 'M', none, ['ucl'])).not.toBe(a);
    expect(makeLineId('p', 'full', 'M', none, ['ucl', 'll'])).toBe(makeLineId('p', 'full', 'M', none, ['ll', 'ucl']));
  });
});

describe('delivery zones', () => {
  it('classifies addresses', () => {
    expect(classifyZone('Dhaka', 'Dhanmondi')).toBe('insideDhaka');
    expect(classifyZone('Dhaka', 'Savar')).toBe('subcity');
    expect(classifyZone('Gazipur', 'Tongi')).toBe('subcity');
    expect(classifyZone('Narayanganj', 'Sonargaon')).toBe('subcity');
    expect(classifyZone('Chattogram', 'Pahartali')).toBe('outsideDhaka');
  });
});

describe('validation', () => {
  const ok = { sleeve: 'full', size: 'M', mode: 'custom', customName: 'MESSI', customNumber: '10', patchIds: [], quantity: 1 };
  it('requires a size and validates custom name and number', () => {
    expect(customizeSchema.safeParse(ok).success).toBe(true);
    expect(customizeSchema.safeParse({ ...ok, size: '' }).success).toBe(false);
    expect(customizeSchema.safeParse({ ...ok, customName: '' }).success).toBe(false);
    expect(customizeSchema.safeParse({ ...ok, customName: 'A very long name here' }).success).toBe(false);
    expect(customizeSchema.safeParse({ ...ok, customNumber: '100' }).success).toBe(false);
    expect(customizeSchema.safeParse({ ...ok, mode: 'imported', importedId: '' }).success).toBe(false);
  });
  it('validates phone and bKash transaction id', () => {
    expect(PHONE_RE.test('01712345678')).toBe(true);
    expect(PHONE_RE.test('+8801712345678')).toBe(true);
    expect(PHONE_RE.test('0212345678')).toBe(false);
    expect(TRX_RE.test('8N7A6D5EE4')).toBe(true);
    expect(TRX_RE.test('abc')).toBe(false);
  });
});

describe('search', () => {
  const catalog = [
    make({ id: '1', name: 'Real Madrid Home 26/27 Player Edition' }),
    make({ id: '2', name: 'Real Madrid Away 26/27 Fan Edition', kitType: 'away', edition: 'fan' }),
    make({ id: '3', name: 'Argentina Home 2026', clubOrCountry: 'Argentina', entityType: 'national', season: '2026', edition: 'fan' }),
    make({ id: '4', name: 'Manchester United Retro 1998/99', clubOrCountry: 'Manchester United', season: '1998/99', edition: 'retro' }),
    make({ id: '5', name: 'Brazil 2002 Retro', clubOrCountry: 'Brazil', entityType: 'national', season: '2002', edition: 'retro' }),
    make({ id: '6', name: 'Portugal Home 2026', clubOrCountry: 'Portugal', entityType: 'national', season: '2026', edition: 'fan' }),
  ];
  const ids = (q: string) => search(catalog, players, q).products.map((p) => p.id);
  it('finds natural queries', () => {
    expect(ids('Real Madrid 26-27 Home Player')).toEqual(['1']);
    expect(ids('real madrid 2026-27 away fan')).toEqual(['2']);
    expect(ids('Argentina 2026 Home')).toEqual(['3']);
    expect(ids('Manchester United Retro')).toEqual(['4']);
    expect(ids('Brazil National Kit')).toEqual(['5']);
  });
  it('finds jerseys for an imported player print', () => {
    expect(ids('Ronaldo 7 Jersey')).toContain('6');
    expect(search(catalog, players, 'Ronaldo 7 Jersey').players[0].id).toBe('ronaldo-7');
  });
  it('falls back to close matches and suggests teams', () => {
    const r = search(catalog, players, 'Barcelona 25-26 Away Fan');
    expect(r.partial || r.products.length === 0).toBe(true);
    expect(closestTeams(catalog, 'Argentna')[0]).toBe('Argentina');
  });
});
