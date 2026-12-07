#!/usr/bin/env node
/**
 * Kamar Live, versi lebar → assets/lemari/wide/bg_kamar-live.svg
 *
 *   node scripts/lemari-wide/kamar-live.mjs && node scripts/build-lemari-assets.mjs
 *
 * Satuan dan aturan sama dengan teater.mjs: kanvas ilustrator 2480×3507,
 * sumbu figur x 1166, telapak kaki y 3296; kanvas lebar setinggi itu,
 * berpusat di x 1240, lebar 3,2× tinggi.
 *
 * Isinya: sudut kamar untuk live, dinding pink bertotol, untaian lampu
 * peri di atas, ring light di kiri figur dan cermin rias pink berlampu di
 * kanan (seperti di bg_kamar-live.svg), rak boneka, jendela malam
 * berbintang, kasur dengan bantal dan boneka, meja dengan ponsel di
 * tripod, lampu berdiri, bingkai hati di dinding, lantai kayu dan karpet
 * bulu bundar di kaki figur. Tanpa tulisan atau logo.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const H = 3507;
const CX = 1240;
const AXIS = 1166;
const W = Math.round(H * 3.2);
const X0 = CX - W / 2;
const X1 = X0 + W;
const FLOOR = 3170;
const f = (n) => Math.round(n * 10) / 10;

const out = [];
const add = (s) => out.push(s);
let seed = 23;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X0} 0 ${W} ${H}">`);
add(`<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d9e0"/><stop offset="1" stop-color="#eec3ce"/></linearGradient>
  <linearGradient id="wallSide" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#6a2a3e" stop-opacity="0.35"/><stop offset="0.3" stop-color="#6a2a3e" stop-opacity="0"/><stop offset="0.7" stop-color="#6a2a3e" stop-opacity="0"/><stop offset="1" stop-color="#6a2a3e" stop-opacity="0.35"/>
  </linearGradient>
  <pattern id="dots" width="140" height="140" patternUnits="userSpaceOnUse"><circle cx="35" cy="35" r="12" fill="#ffffff" opacity="0.45"/><circle cx="105" cy="105" r="12" fill="#ffffff" opacity="0.45"/></pattern>
  <radialGradient id="warm" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff4e6" stop-opacity="0.75"/><stop offset="1" stop-color="#fff4e6" stop-opacity="0"/></radialGradient>
  <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2c3a2"/><stop offset="1" stop-color="#c49a72"/></linearGradient>
  <linearGradient id="floorShade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#4a2a1a" stop-opacity="0.4"/><stop offset="0.3" stop-color="#4a2a1a" stop-opacity="0"/><stop offset="0.7" stop-color="#4a2a1a" stop-opacity="0"/><stop offset="1" stop-color="#4a2a1a" stop-opacity="0.4"/>
  </linearGradient>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f7fb"/><stop offset="1" stop-color="#cfd9e6"/></linearGradient>
  <radialGradient id="bulb" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff6d6" stop-opacity="0.95"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>
  <radialGradient id="ringglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0.7" stop-color="#fffaf0" stop-opacity="0"/><stop offset="0.82" stop-color="#fffaf0" stop-opacity="0.6"/><stop offset="1" stop-color="#fffaf0" stop-opacity="0"/></radialGradient>
  <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2a5a"/><stop offset="1" stop-color="#7a5a8e"/></linearGradient>
  <radialGradient id="rug" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff6f8"/><stop offset="0.8" stop-color="#fbe2e8"/><stop offset="1" stop-color="#f4c9d4"/></radialGradient>
  <radialGradient id="shadow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#7a2e3e" stop-opacity="0.26"/><stop offset="1" stop-color="#7a2e3e" stop-opacity="0"/></radialGradient>
  <linearGradient id="duvet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf3f5"/><stop offset="1" stop-color="#efcdd6"/></linearGradient>
  <linearGradient id="lampShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3dc"/><stop offset="1" stop-color="#f3d2a8"/></linearGradient>
</defs>`);

// 1. Dinding + totol + gelap tipis ke tepi.
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#wall)"/>`);
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#dots)"/>`);
add(`<ellipse cx="${AXIS}" cy="1500" rx="1700" ry="1500" fill="url(#warm)"/>`);
// Lis bawah dinding.
add(`<rect x="${X0}" y="${FLOOR - 60}" width="${W}" height="60" fill="#f9e6ea"/><rect x="${X0}" y="${FLOOR - 64}" width="${W}" height="8" fill="#e7b9c5"/>`);

// 2. Lantai kayu.
add(`<rect x="${X0}" y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="url(#wood)"/>`);
for (const y of [3260, 3360, 3460]) add(`<rect x="${X0}" y="${y}" width="${W}" height="5" fill="#a97f58" fill-opacity="0.3"/>`);
for (let x = X0 + 200; x < X1; x += 640) add(`<rect x="${x + ((x / 640) % 2) * 320}" y="${FLOOR}" width="4" height="${H - FLOOR}" fill="#a97f58" fill-opacity="0.2"/>`);

// 3. Untaian lampu peri, melengkung per bentang.
const SPAN = 2480;
for (let sx = AXIS - 1240 - SPAN * 3; sx < X1; sx += SPAN) {
  add(`<path d="M${sx} 230 Q ${sx + SPAN / 2} 390 ${sx + SPAN} 230" fill="none" stroke="#7a5a4a" stroke-width="5" opacity="0.6"/>`);
  for (let k = 1; k < 18; k++) {
    const t = k / 18;
    const x = sx + SPAN * t;
    const y = (1 - t) * (1 - t) * 230 + 2 * (1 - t) * t * 390 + t * t * 230 + 36;
    add(`<circle cx="${f(x)}" cy="${f(y)}" r="58" fill="url(#bulb)"/><circle cx="${f(x)}" cy="${f(y)}" r="14" fill="#fff3c4"/>`);
  }
}

// 4. Ring light (kiri figur, seperti versi sempit).
const RL = AXIS - 836;
add(`<circle cx="${RL}" cy="1820" r="300" fill="url(#ringglow)"/>`);
add(`<circle cx="${RL}" cy="1820" r="220" fill="none" stroke="#fffaf0" stroke-width="44"/>`);
add(`<circle cx="${RL}" cy="1820" r="220" fill="none" stroke="#e9dccb" stroke-width="6" opacity="0.8"/>`);
add(`<rect x="${RL - 10}" y="2040" width="20" height="980" fill="#8d8d99"/><line x1="${RL}" y1="3010" x2="${RL - 130}" y2="3190" stroke="#8d8d99" stroke-width="16"/><line x1="${RL}" y1="3010" x2="${RL + 130}" y2="3190" stroke="#8d8d99" stroke-width="16"/>`);
add(`<rect x="${RL - 40}" y="1760" width="80" height="140" rx="14" fill="#2c2a33"/><rect x="${RL - 32}" y="1770" width="64" height="120" rx="10" fill="#3d4a66"/>`);

// 5. Meja rias + cermin pink berlampu (kanan figur, seperti versi sempit).
const MX = AXIS + 894; // tengah cermin (2060 di versi sempit)
add(`<path d="M${MX - 330} 2092 V 1546 A 330 330 0 0 1 ${MX + 330} 1546 V 2092 Z" fill="#f2a7b8"/>`);
add(`<path d="M${MX - 260} 2040 V 1546 A 260 260 0 0 1 ${MX + 260} 1546 V 2040 Z" fill="url(#glass)"/>`);
add(`<path d="M${MX - 200} 1936 L ${MX + 140} 1494" stroke="#ffffff" stroke-width="40" opacity="0.5" stroke-linecap="round"/>`);
const mb = [];
for (let k = 0; k <= 8; k++) {
  const a = Math.PI + (k / 8) * Math.PI;
  mb.push([MX + Math.cos(a) * 300, 1546 + Math.sin(a) * 300]);
}
for (const y of [1666, 1806, 1946]) mb.push([MX - 300, y], [MX + 300, y]);
for (const [x, y] of mb) add(`<circle cx="${f(x)}" cy="${f(y)}" r="44" fill="url(#bulb)"/><circle cx="${f(x)}" cy="${f(y)}" r="17" fill="#fff6d6"/>`);
add(`<rect x="${MX - 400}" y="2092" width="800" height="44" rx="10" fill="#fbe1e7"/><rect x="${MX - 370}" y="2136" width="28" height="1034" fill="#e8c2cc"/><rect x="${MX + 342}" y="2136" width="28" height="1034" fill="#e8c2cc"/>`);
add(`<rect x="${MX - 360}" y="2136" width="720" height="240" rx="8" fill="#f8d5de"/><circle cx="${MX - 180}" cy="2256" r="14" fill="#e7b9c5"/><circle cx="${MX + 180}" cy="2256" r="14" fill="#e7b9c5"/>`);
add(`<rect x="${MX - 150}" y="2002" width="44" height="90" rx="10" fill="#c9a0dc"/><rect x="${MX - 90}" y="2032" width="60" height="60" rx="14" fill="#f0a060"/><rect x="${MX + 10}" y="1982" width="34" height="110" rx="8" fill="#8a2a33"/>`);
add(`<ellipse cx="${MX}" cy="3180" rx="460" ry="34" fill="url(#shadow)"/>`);

// Boneka beruang & kelinci.
const bear = (x, y, s = 1, c = '#e8cfa8', d = '#c9a27a') => add(`<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-46" cy="-36" r="24" fill="${c}"/><circle cx="46" cy="-36" r="24" fill="${c}"/><circle cx="-46" cy="-36" r="12" fill="${d}"/><circle cx="46" cy="-36" r="12" fill="${d}"/><ellipse cx="0" cy="74" rx="62" ry="56" fill="${c}"/><circle cx="0" cy="0" r="58" fill="${c}"/><ellipse cx="0" cy="14" rx="22" ry="16" fill="${d}"/><circle cx="-20" cy="-10" r="6" fill="#3a2818"/><circle cx="20" cy="-10" r="6" fill="#3a2818"/></g>`);
const bunny = (x, y, s = 1) => add(`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-26" cy="-90" rx="18" ry="60" fill="#fdf2f4"/><ellipse cx="26" cy="-90" rx="18" ry="60" fill="#fdf2f4"/><ellipse cx="-26" cy="-90" rx="8" ry="40" fill="#f4b8c6"/><ellipse cx="26" cy="-90" rx="8" ry="40" fill="#f4b8c6"/><circle cx="0" cy="0" r="54" fill="#fdf2f4"/><ellipse cx="0" cy="90" rx="60" ry="52" fill="#fdf2f4"/><circle cx="-18" cy="-6" r="6" fill="#3a2818"/><circle cx="18" cy="-6" r="6" fill="#3a2818"/></g>`);

// 6. Rak boneka (kiri atas, seperti versi sempit) + rak kedua di kanan atas.
const shelfAt = (x) => {
  add(`<rect x="${x}" y="1010" width="560" height="30" rx="8" fill="#c79b74"/><rect x="${x + 30}" y="1040" width="24" height="60" fill="#b0855f"/><rect x="${x + 506}" y="1040" width="24" height="60" fill="#b0855f"/>`);
};
shelfAt(AXIS - 1116);
bear(AXIS - 966, 876);
bunny(AXIS - 766, 880);
add(`<rect x="${AXIS - 666}" y="900" width="70" height="110" rx="12" fill="#f0a060"/><path d="M${AXIS - 631} 900 q -40 -80 -10 -140 q 30 60 10 140" fill="#7bb08a"/><path d="M${AXIS - 631} 900 q 40 -70 20 -130 q -30 50 -20 130" fill="#8fc49d"/>`);
shelfAt(AXIS + 1500);
['#c9a0dc', '#8a2a33', '#f2c9cf', '#b6c4a8', '#f0a060', '#a8cbf1'].forEach((c, i) => add(`<rect x="${AXIS + 1540 + i * 50}" y="${1010 - 160 - (i % 3) * 18}" width="44" height="${160 + (i % 3) * 18}" rx="5" fill="${c}"/>`));
bear(AXIS + 1940, 876, 0.9, '#f6c9d4', '#e79aac');

// 7. Bingkai hati & bintang di dinding.
const frame = (x, y, w, h, inner) => add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#fff8f4" stroke="#d9a5b2" stroke-width="16"/>${inner}`);
const heart = (cx, cy, r, c) => `<path d="M${cx} ${cy + r * 0.9} C ${cx - r * 1.6} ${cy - r * 0.2} ${cx - r * 0.6} ${cy - r * 1.3} ${cx} ${cy - r * 0.4} C ${cx + r * 0.6} ${cy - r * 1.3} ${cx + r * 1.6} ${cy - r * 0.2} ${cx} ${cy + r * 0.9} Z" fill="${c}"/>`;
frame(AXIS - 2350, 760, 300, 380, heart(AXIS - 2200, 950, 70, '#f08aa0'));
frame(AXIS - 1980, 880, 240, 240, `<circle cx="${AXIS - 1860}" cy="1000" r="64" fill="#ffd9a0"/>`);
frame(AXIS + 2550, 820, 280, 340, heart(AXIS + 2690, 990, 62, '#c9a0dc'));

// 8. Jendela malam berbintang (kiri jauh) dengan tirai gulung (bukan tirai panggung).
const WX = AXIS - 3700;
add(`<rect x="${WX - 520}" y="700" width="1040" height="1300" rx="20" fill="#f9eef0" stroke="#e2b6c2" stroke-width="20"/>`);
add(`<rect x="${WX - 480}" y="740" width="1000" height="1220" fill="url(#night)" transform="translate(-20 0)"/>`);
for (let i = 0; i < 26; i++) add(`<circle cx="${f(WX - 470 + rnd() * 940)}" cy="${f(800 + rnd() * 1050)}" r="${f(3 + rnd() * 6)}" fill="#fff6d6" opacity="${f(0.5 + rnd() * 0.5)}"/>`);
add(`<circle cx="${WX + 250}" cy="980" r="90" fill="#fff3c4"/><circle cx="${WX + 290}" cy="950" r="80" fill="url(#night)"/>`);
add(`<rect x="${WX - 8}" y="740" width="16" height="1220" fill="#f9eef0"/><rect x="${WX - 500}" y="1340" width="1000" height="16" fill="#f9eef0"/>`);
add(`<rect x="${WX - 540}" y="660" width="1080" height="120" rx="14" fill="#fbe1e7"/><rect x="${WX - 540}" y="770" width="1080" height="10" fill="#e7b9c5"/>`);
add(`<rect x="${WX - 560}" y="1990" width="1120" height="40" rx="10" fill="#f6dbe2"/>`);
bunny(WX - 300, 1890, 0.7);
add(`<rect x="${WX + 160}" y="1900" width="90" height="90" rx="16" fill="#f0a060"/><path d="M${WX + 205} 1900 q -50 -100 -10 -170 q 40 80 10 170" fill="#7bb08a"/>`);

// 9. Kasur dengan bantal & boneka (kiri jauh, di depan dinding).
const BX = AXIS - 3500;
add(`<ellipse cx="${BX}" cy="3200" rx="1200" ry="70" fill="url(#shadow)"/>`);
add(`<rect x="${BX - 1150}" y="2200" width="160" height="1000" rx="30" fill="#e7b9c5"/>`);
add(`<rect x="${BX - 1100}" y="2560" width="2050" height="420" rx="60" fill="url(#duvet)"/>`);
add(`<rect x="${BX - 1100}" y="2900" width="2050" height="280" rx="30" fill="#e2a9b8"/>`);
add(`<ellipse cx="${BX - 720}" cy="2520" rx="300" ry="120" fill="#fff8fa" stroke="#efc6d0" stroke-width="8"/>`);
add(`<ellipse cx="${BX - 340}" cy="2540" rx="260" ry="110" fill="#fbe4ea" stroke="#efc6d0" stroke-width="8"/>`);
add(`<path d="M${BX - 1100} 2700 Q${BX - 100} 2640 ${BX + 950} 2700" stroke="#efc6d0" stroke-width="10" fill="none"/>`);
bear(BX + 140, 2450, 1.25);
bunny(BX + 480, 2460, 1.1);
for (let i = 0; i < 7; i++) add(heart(BX - 900 + i * 280, 2800 + (i % 2) * 40, 26, '#f6b8c6'));

// 10. Meja dengan ponsel di tripod + lampu berdiri (kanan jauh).
const DX = AXIS + 3300;
add(`<ellipse cx="${DX}" cy="3190" rx="900" ry="60" fill="url(#shadow)"/>`);
add(`<rect x="${DX - 800}" y="2300" width="1600" height="56" rx="14" fill="#f3d6dd"/><rect x="${DX - 760}" y="2356" width="36" height="830" fill="#e3b7c3"/><rect x="${DX + 724}" y="2356" width="36" height="830" fill="#e3b7c3"/>`);
add(`<rect x="${DX - 700}" y="2356" width="520" height="420" rx="12" fill="#f8dfe5"/><rect x="${DX - 700}" y="2560" width="520" height="8" fill="#e3b7c3"/><circle cx="${DX - 440}" cy="2460" r="12" fill="#d79aab"/><circle cx="${DX - 440}" cy="2670" r="12" fill="#d79aab"/>`);
// ponsel di tripod mini + lampu kecil
add(`<path d="M${DX - 60} 2300 L${DX} 2160 L${DX + 60} 2300 M${DX} 2160 V2300" stroke="#3a3540" stroke-width="10" fill="none"/>`);
add(`<rect x="${DX - 70}" y="1900" width="140" height="260" rx="22" fill="#2c2a33"/><rect x="${DX - 58}" y="1914" width="116" height="232" rx="16" fill="#f7c1cf"/>${heart(DX, 2030, 30, '#fff')}`);
add(`<circle cx="${DX + 330}" cy="2150" r="110" fill="url(#ringglow)"/><circle cx="${DX + 330}" cy="2150" r="80" fill="none" stroke="#fffaf0" stroke-width="18"/><rect x="${DX + 324}" y="2230" width="12" height="70" fill="#8d8d99"/>`);
add(`<rect x="${DX + 520}" y="2210" width="120" height="90" rx="14" fill="#c9a0dc"/><rect x="${DX + 540}" y="2190" width="80" height="24" rx="10" fill="#b384c9"/>`);
// lampu berdiri
const LX = DX + 1250;
add(`<ellipse cx="${LX}" cy="1650" rx="500" ry="560" fill="url(#warm)"/>`);
add(`<path d="M${LX - 200} 1560 L${LX + 200} 1560 L${LX + 140} 1300 L${LX - 140} 1300 Z" fill="url(#lampShade)" stroke="#e2c099" stroke-width="6"/>`);
add(`<rect x="${LX - 10}" y="1560" width="20" height="1590" fill="#b89a7a"/><ellipse cx="${LX}" cy="3170" rx="150" ry="30" fill="#a07e5e"/>`);

// 11. Karpet bulu bundar + bayangan di kaki figur.
add(`<ellipse cx="${AXIS}" cy="3330" rx="820" ry="160" fill="url(#rug)"/>`);
add(`<ellipse cx="${AXIS}" cy="3330" rx="740" ry="128" fill="none" stroke="#f6c9d4" stroke-width="10" stroke-dasharray="4 26" stroke-linecap="round"/>`);
add(`<ellipse cx="${AXIS}" cy="3302" rx="470" ry="60" fill="url(#shadow)"/>`);
add(`<rect x="${X0}" y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="url(#floorShade)"/>`);
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#wallSide)"/>`);

add(`</svg>`);

const file = resolve(ROOT, 'assets/lemari/wide/bg_kamar-live.svg');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${out.join('\n')}\n`);
console.log(`Wrote ${file} (${W}×${H}, ${(out.join('').length / 1024).toFixed(0)} KB)`);
