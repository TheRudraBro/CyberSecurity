import type { PlayerCustomization, Product } from './types';

const STOP = new Set(['jersey', 'jerseys', 'kit', 'kits', 'shirt', 'shirts', 'edition', 'the', 'and', 'for']);
const norm = (s: string) => s.toLowerCase().replace(/[\u2013\u2014/\\]/g, '-').replace(/[^a-z0-9\- ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** 26/27 -> "26-27 2026-27 2026 26 27" so natural queries like "2026-27" or "26-27" both match. */
function seasonForms(season: string) {
  const s = norm(season);
  const m = /^(\d{2,4})-(\d{2,4})$/.exec(s);
  if (!m) return s.length === 4 ? `${s} ${s.slice(2)}` : s;
  const a = m[1].length === 2 ? `20${m[1]}` : m[1];
  const b = m[2].slice(-2);
  const a2 = m[1].slice(-2);
  const old = parseInt(a2, 10) > 60 ? `19${a2}` : a;
  return `${a2}-${b} ${old}-${b} ${old} ${a2} ${b}`;
}

const kitWords: Record<string, string> = { home: 'home', away: 'away', third: 'third 3rd' };
const editionWords: Record<string, string> = { player: 'player edition match authentic', fan: 'fan edition replica supporter', retro: 'retro vintage classic throwback' };

export function productHaystack(p: Product, categoryName = '') {
  return norm([
    p.name, p.clubOrCountry, seasonForms(p.season), kitWords[p.kitType], editionWords[p.edition],
    p.entityType === 'national' ? 'national team country' : 'club', categoryName,
  ].join(' '));
}

const tokens = (q: string) => norm(q).split(' ').filter((t) => t && !STOP.has(t));

export interface SearchResult { products: Product[]; players: PlayerCustomization[]; teams: string[]; partial: boolean }

export function search(products: Product[], players: PlayerCustomization[], q: string, categoryNames: Record<string, string> = {}): SearchResult {
  const toks = tokens(q);
  if (!toks.length) return { products: [], players: [], teams: [], partial: false };
  const matchedPlayers = players.filter((pl) => {
    const h = norm(`${pl.playerName} ${pl.playerNumber}`);
    return toks.some((t) => t.length > 1 && h.includes(t)) && toks.filter((t) => !/^\d+$/.test(t)).every((t) => h.includes(t) || STOP.has(t) || ['home', 'away', 'third'].includes(t));
  });
  const playerTeams = new Set(matchedPlayers.flatMap((pl) => (pl.teams ?? []).map((t) => t.toLowerCase())));
  const scored = products.map((p) => {
    const h = productHaystack(p, categoryNames[p.categoryId]);
    let hit = 0;
    let score = 0;
    for (const t of toks) {
      if (h.includes(t)) { hit++; score += norm(p.clubOrCountry).includes(t) ? 3 : 2; if (norm(p.name).startsWith(t)) score += 1; }
    }
    if (playerTeams.has(p.clubOrCountry.toLowerCase())) { hit = Math.max(hit, 1); score += 2; }
    score += Math.min((p.soldCount ?? 0) / 500, 0.5);
    return { p, hit, score };
  });
  let results = scored.filter((r) => r.hit === toks.length || (matchedPlayers.length && r.hit > 0 && playerTeams.has(r.p.clubOrCountry.toLowerCase())));
  let partial = false;
  if (!results.length) { results = scored.filter((r) => r.hit > 0 && r.hit >= Math.ceil(toks.length / 2)); partial = results.length > 0; }
  results.sort((a, b) => b.score - a.score);
  const names = [...new Set(products.map((p) => p.clubOrCountry))];
  const teams = names.filter((n) => toks.some((t) => norm(n).includes(t))).slice(0, 4);
  return { products: results.map((r) => r.p), players: matchedPlayers, teams, partial };
}

/** Case-insensitive team names ordered by closeness, used for "Did you mean" on empty results. */
export function closestTeams(products: Product[], q: string) {
  const t = norm(q).replace(/\d+/g, '').trim();
  const names = [...new Set(products.map((p) => p.clubOrCountry))];
  if (!t) return names.slice(0, 6);
  const dist = (a: string, b: string) => {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return dp[a.length][b.length];
  };
  return names.map((n) => ({ n, d: Math.min(...t.split(' ').map((w) => dist(w, norm(n).split(' ')[0]))) })).sort((a, b) => a.d - b.d).slice(0, 5).map((x) => x.n);
}
