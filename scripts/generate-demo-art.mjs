// Generates illustrative jersey artwork (SVG) for the demo catalogue.
// Output: public/demo/{jerseys,categories,banners,patches} and public/brand/hero.svg
import { mkdirSync, writeFileSync } from "node:fs";
import { PRODUCTS, CATEGORIES, PATCHES } from "./demo-data.mjs";

const out = (p, s) => {
  mkdirSync(p.split("/").slice(0, -1).join("/"), { recursive: true });
  writeFileSync(p, s);
};
const lum = (h) => {
  const n = parseInt(h.slice(1), 16);
  return (
    (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) /
    255
  );
};
const shade = (h, a) => {
  const n = parseInt(h.slice(1), 16);
  const f = (c) => Math.round(a < 0 ? c * (1 + a) : c + (255 - c) * a);
  return (
    "#" +
    [(n >> 16) & 255, (n >> 8) & 255, n & 255]
      .map((c) => f(c).toString(16).padStart(2, "0"))
      .join("")
  );
};
const hash = (s) =>
  [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

function bodyPath(collar, back) {
  const top = back
    ? "L282 38 Q252 30 200 30 Q148 30 118 38 Z"
    : collar === "v"
      ? "L282 38 L200 100 L118 38 Z"
      : collar === "polo"
        ? "L282 38 L214 90 L186 90 L118 38 Z"
        : "L282 38 Q252 80 200 80 Q148 80 118 38 Z";
  return `M118 38 L58 66 L8 146 L58 184 L92 142 L92 396 Q92 408 104 408 L296 408 Q308 408 308 396 L308 142 L342 184 L392 146 L342 66 ${top}`;
}
function neckHole(collar) {
  const arc = "M118 38 Q148 14 200 14 Q252 14 282 38 ";
  return (
    arc +
    (collar === "v"
      ? "L200 100 Z"
      : collar === "polo"
        ? "L214 90 L186 90 Z"
        : "Q252 80 200 80 Q148 80 118 38 Z")
  );
}
function patternSvg(p, c2, accent) {
  let s = "";
  if (p === "stripes")
    for (let i = 1; i < 12; i += 2)
      s += `<rect x="${8 + i * 32}" y="0" width="32" height="420" fill="${c2}"/>`;
  else if (p === "hoops")
    for (let y = 70; y < 420; y += 80)
      s += `<rect x="0" y="${y}" width="400" height="40" fill="${c2}"/>`;
  else if (p === "sash")
    s = `<polygon points="70,40 160,40 350,420 260,420" fill="${c2}"/>`;
  else if (p === "band")
    s = `<rect x="0" y="150" width="400" height="44" fill="${c2}"/><rect x="0" y="202" width="400" height="8" fill="${accent}"/>`;
  else if (p === "zigzag")
    s = `<polyline points="92,190 146,146 200,190 254,146 308,190" fill="none" stroke="${c2}" stroke-width="26" stroke-linejoin="miter"/><polyline points="92,226 146,182 200,226 254,182 308,226" fill="none" stroke="${accent}" stroke-width="12"/>`;
  else if (p === "pin")
    for (let x = 14; x < 400; x += 18)
      s += `<rect x="${x}" y="0" width="4" height="420" fill="${c2}" opacity=".55"/>`;
  return s;
}

export function jersey(
  look,
  { uid, back = false, number = "10", season = "", retro = false },
) {
  const [c1, c2, accent] = look.c;
  const collar = look.collar || "crew";
  const ink =
    lum(c1) > 0.62 ? (lum(accent) < 0.5 ? accent : "#111111") : "#FFFFFF";
  const trim =
    look.pattern === "stripes" || look.pattern === "solid" ? accent : accent;
  const body = bodyPath(collar, back);
  const hole = !back
    ? `<path d="${neckHole(collar)}" fill="${shade(c1, -0.45)}"/>`
    : "";
  let collarSvg = "";
  if (back)
    collarSvg = `<path d="M118 38 Q148 30 200 30 Q252 30 282 38" fill="none" stroke="${trim}" stroke-width="10" stroke-linecap="round"/>`;
  else if (collar === "crew")
    collarSvg = `<path d="M118 38 Q148 80 200 80 Q252 80 282 38" fill="none" stroke="${trim}" stroke-width="10" stroke-linecap="round"/>`;
  else if (collar === "v")
    collarSvg = `<path d="M118 38 L200 100 L282 38" fill="none" stroke="${trim}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>`;
  else
    collarSvg = `<path d="M118 38 L190 92 L176 106 L102 56 Z" fill="${trim}" stroke="${shade(trim, -0.3)}" stroke-width="2"/><path d="M282 38 L210 92 L224 106 L298 56 Z" fill="${trim}" stroke="${shade(trim, -0.3)}" stroke-width="2"/><path d="M200 90 V150" stroke="${shade(c1, -0.25)}" stroke-width="14"/><circle cx="200" cy="110" r="4" fill="${ink}"/><circle cx="200" cy="132" r="4" fill="${ink}"/>`;
  const sleeve = look.sleeve
    ? `<rect x="0" y="0" width="92" height="420" fill="${look.sleeve}"/><rect x="308" y="0" width="100" height="420" fill="${look.sleeve}"/>`
    : "";
  const front = back
    ? `<text x="200" y="118" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="28" letter-spacing="5" fill="${ink}">ORBRIC</text><text x="200" y="258" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="150" fill="${ink}">${number}</text>`
    : `<circle cx="262" cy="122" r="17" fill="none" stroke="${ink}" stroke-width="5"/><circle cx="262" cy="122" r="5" fill="${ink}"/><path d="M128 130 L146 108" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>${retro ? `<text x="292" y="386" text-anchor="end" font-family="Arial, sans-serif" font-weight="700" font-size="15" fill="${ink}" opacity=".8">${season.split("/")[0]}</text>` : ""}`;
  return `<defs>
<clipPath id="cp${uid}"><path d="${body}"/></clipPath>
<linearGradient id="sh${uid}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
<linearGradient id="hl${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
${hole}
<path d="${body}" fill="${c1}"/>
<g clip-path="url(#cp${uid})">
${patternSvg(look.pattern, c2, accent)}${sleeve}
<rect x="92" y="394" width="216" height="16" fill="${trim}"/>
<path d="M126 170 Q146 270 120 380" stroke="#000" stroke-opacity=".06" stroke-width="14" fill="none"/>
<path d="M276 190 Q258 280 282 372" stroke="#000" stroke-opacity=".06" stroke-width="12" fill="none"/>
<rect width="400" height="420" fill="url(#sh${uid})"/><rect width="400" height="420" fill="url(#hl${uid})"/>
</g>
<path d="M8 146 L58 184" stroke="${trim}" stroke-width="12" stroke-linecap="butt"/><path d="M392 146 L342 184" stroke="${trim}" stroke-width="12"/>
${collarSvg}
${front}
<path d="${body}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="2" stroke-linejoin="round"/>`;
}

const number = (slug) => ["7", "9", "10", "11", "8", "20"][hash(slug) % 6];
const prodLook = (p) => ({
  c: p.c,
  pattern: p.pattern,
  collar: p.collar,
  sleeve: p.sleeve,
});
const bgFor = (p) => (p.edition === "retro" ? "#EFE9DD" : "#F3F3F1");

function productSvg(p, back) {
  const uid = (back ? "b" : "f") + hash(p.slug);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 720" role="img" aria-label="${p.name}${back ? " back" : ""}">
<rect width="600" height="720" fill="${bgFor(p)}"/><circle cx="300" cy="350" r="250" fill="#fff" opacity=".55"/>
<ellipse cx="300" cy="640" rx="190" ry="16" fill="#000" opacity=".1"/>
<g transform="translate(60 108) scale(1.2)">${jersey(prodLook(p), { uid, back, number: number(p.slug), season: p.season, retro: p.edition === "retro" })}</g></svg>`;
}

for (const p of PRODUCTS) {
  out(`public/demo/jerseys/${p.slug}-front.svg`, productSvg(p, false));
  out(`public/demo/jerseys/${p.slug}-back.svg`, productSvg(p, true));
}

const bySlug = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]));
for (const c of CATEGORIES) {
  const [a, b] = c.art.map((s) => bySlug[s]);
  out(
    `public/demo/categories/${c.id}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="${c.bg}"/><circle cx="560" cy="300" r="230" fill="#fff" opacity=".5"/>
<g transform="translate(70 130) rotate(-8 200 210) scale(.9)">${jersey(prodLook(a), { uid: "a" + c.id, season: a.season, retro: a.edition === "retro" })}</g>
<g transform="translate(380 80) rotate(7 200 210) scale(1)">${jersey(prodLook(b), { uid: "b" + c.id, season: b.season, retro: b.edition === "retro" })}</g></svg>`,
  );
}

// Hero: neutral composition, no background so it sits on the page panel.
const hero = [
  "argentina-home-2026",
  "real-madrid-home-2627",
  "brazil-home-2026",
].map((s) => bySlug[s]);
out(
  "public/brand/hero.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900"><circle cx="470" cy="470" r="380" fill="#4F0800"/>
<g transform="translate(40 250) rotate(-14 200 210) scale(.82)">${jersey(prodLook(hero[1]), { uid: "h1" })}</g>
<g transform="translate(470 230) rotate(12 200 210) scale(.86)">${jersey(prodLook(hero[2]), { uid: "h2" })}</g>
<g transform="translate(215 120) scale(1.2)">${jersey(prodLook(hero[0]), { uid: "h0" })}</g></svg>`,
);

// Banners
const banner = (file, bg, slugs) => {
  const ps = slugs.map((s) => bySlug[s]);
  out(
    `public/demo/banners/${file}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500" preserveAspectRatio="xMaxYMid slice"><rect width="1200" height="500" fill="${bg}"/><circle cx="900" cy="250" r="270" fill="#fff" opacity=".4"/>
<g transform="translate(640 70) rotate(-9 200 210) scale(.8)">${jersey(prodLook(ps[0]), { uid: "x" + file, season: ps[0].season, retro: ps[0].edition === "retro" })}</g>
<g transform="translate(850 40) rotate(8 200 210) scale(.86)">${jersey(prodLook(ps[1]), { uid: "y" + file, season: ps[1].season, retro: ps[1].edition === "retro" })}</g></svg>`,
  );
};
banner("retro", "#E9E0CC", ["ac-milan-retro-1988", "brazil-retro-2002"]);
banner("custom", "#DDE6F4", [
  "real-madrid-player-edition-2627",
  "barcelona-player-edition-2627",
]);

// Patch badges (generic shapes, not official marks)
for (const p of PATCHES) {
  const [bg, fg] = p.colors;
  const dots = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return `<circle cx="${60 + Math.cos(a) * 44}" cy="${60 + Math.sin(a) * 44}" r="3.2" fill="${fg}" opacity=".85"/>`;
  }).join("");
  out(
    `public/demo/patches/${p.id}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="${bg}"/><circle cx="60" cy="60" r="50" fill="none" stroke="${fg}" stroke-width="2" opacity=".6"/>${dots}<text x="60" y="71" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${p.abbr.length > 2 ? 26 : 32}" fill="${fg}">${p.abbr}</text></svg>`,
  );
}
console.log(
  `Generated art for ${PRODUCTS.length} products, ${CATEGORIES.length} categories, ${PATCHES.length} patches.`,
);
