#!/usr/bin/env node
/**
 * Meet & Greet, versi lebar → assets/lemari/wide/bg_meet-greet.svg
 *
 *   node scripts/lemari-wide/meet-greet.mjs && node scripts/build-lemari-assets.mjs
 *
 * Satuan dan aturan sama dengan teater.mjs: kanvas ilustrator Lemari
 * (2480×3507), figur Eli di sumbu x 1166, telapak kaki di y 3296. Kanvas
 * lebar ini setinggi kanvas itu, berpusat di x 1240, lebarnya 3,2× tinggi.
 *
 * Isinya: ruang meet & greet yang hangat. Dinding krem-pink dengan lis
 * dan panel bawah, papan foto pastel berbingkai emas di belakang figur,
 * pilar pink, bendera kecil dan untaian lampu peri, bingkai foto di
 * dinding berisi gambar bunga/bintang/hati (tanpa orang), meja bertaplak
 * dengan vas bunga dan kartu, tiang antrean emas bertali beludru, balon
 * pastel, lantai kayu terang dengan karpet bundar di bawah kaki. Tanpa
 * tulisan, tanpa tirai.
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
const FLOOR_BACK = 3010; // garis dinding–lantai
const VP = { x: AXIS, y: 1500 };
const f = (n) => Math.round(n * 10) / 10;

const out = [];
const add = (s) => out.push(s);

let seed = 23;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const BALLOON = [
  ['#f7b6c2', '#fde3e8', '#d47f92'],
  ['#fbd2a8', '#fff0de', '#d99a63'],
  ['#fff4ea', '#ffffff', '#d8c3b0'],
  ['#e5c46a', '#f8e6ae', '#a8862e'],
];

add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X0} 0 ${W} ${H}">`);
add(`<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fbe6df"/><stop offset="0.6" stop-color="#fff3ec"/><stop offset="1" stop-color="#f4d9cf"/>
  </linearGradient>
  <pattern id="paper" width="220" height="220" patternUnits="userSpaceOnUse">
    <rect width="220" height="220" fill="none"/>
    <circle cx="55" cy="55" r="9" fill="#f2c2c8" fill-opacity="0.45"/><circle cx="165" cy="165" r="9" fill="#f2c2c8" fill-opacity="0.45"/>
    <path d="M165 40 l6 14 15 2 -11 10 3 15 -13 -7 -13 7 3 -15 -11 -10 15 -2z" fill="#e8c77a" fill-opacity="0.35"/>
  </pattern>
  <linearGradient id="wains" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f6cfd3"/><stop offset="1" stop-color="#ebb7bf"/>
  </linearGradient>
  <linearGradient id="board" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fdeeee"/><stop offset="1" stop-color="#f7d6d6"/>
  </linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fffaf0" stop-opacity="0.85"/><stop offset="0.6" stop-color="#fff0e4" stop-opacity="0.3"/><stop offset="1" stop-color="#fff0e4" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="pillar" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#e9a9b4"/><stop offset="0.35" stop-color="#fbe0e5"/><stop offset="0.7" stop-color="#f4c3cc"/><stop offset="1" stop-color="#d98d9b"/>
  </linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fbe3a0"/><stop offset="0.5" stop-color="#d9ac45"/><stop offset="1" stop-color="#93701f"/>
  </linearGradient>
  <linearGradient id="goldV" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#93701f"/><stop offset="0.4" stop-color="#fbe3a0"/><stop offset="1" stop-color="#a8862e"/>
  </linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#e2c09c"/><stop offset="1" stop-color="#c79c74"/>
  </linearGradient>
  <linearGradient id="floorShade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#7a4a30" stop-opacity="0.35"/><stop offset="0.3" stop-color="#7a4a30" stop-opacity="0"/><stop offset="0.7" stop-color="#7a4a30" stop-opacity="0"/><stop offset="1" stop-color="#7a4a30" stop-opacity="0.35"/>
  </linearGradient>
  <radialGradient id="rug" cx="0.5" cy="0.45" r="0.55">
    <stop offset="0" stop-color="#fbe2e6"/><stop offset="0.8" stop-color="#f3c3cc"/><stop offset="1" stop-color="#e3a2b0"/>
  </radialGradient>
  <radialGradient id="shadow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#6a3a2a" stop-opacity="0.35"/><stop offset="1" stop-color="#6a3a2a" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="bulb" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fffbe8"/><stop offset="0.3" stop-color="#ffe2a0" stop-opacity="0.9"/><stop offset="1" stop-color="#ffcf80" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff6f2"/><stop offset="1" stop-color="#f2d2cf"/>
  </linearGradient>
  <linearGradient id="rope" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#c0485c"/><stop offset="1" stop-color="#7a1c2c"/>
  </linearGradient>`);
BALLOON.forEach(([base, hi, dark], i) => {
  add(`  <radialGradient id="bal${i}" cx="0.36" cy="0.32" r="0.75">
    <stop offset="0" stop-color="${hi}"/><stop offset="0.45" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/>
  </radialGradient>`);
});
add(`</defs>`);

const blossom = (cx, cy, r, rot, op, fill = '#f7b6c2', stroke = '#ffffff') => {
  const petals = [];
  for (let k = 0; k < 5; k++) {
    const a = ((rot + k * 72) * Math.PI) / 180;
    const px = cx + Math.cos(a) * r * 0.55;
    const py = cy + Math.sin(a) * r * 0.55;
    petals.push(`<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(r * 0.48)}" ry="${f(r * 0.36)}" transform="rotate(${f((a * 180) / Math.PI)} ${f(px)} ${f(py)})"/>`);
  }
  return `<g fill="${fill}" fill-opacity="${op}" stroke="${stroke}" stroke-opacity="${op * 0.9}" stroke-width="4">${petals.join('')}<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.17)}" fill="#e8b84a" fill-opacity="${Math.min(1, op * 2)}"/></g>`;
};
const STAR = (cx, cy, r, fill, op = 1) => {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    pts.push(`${f(cx + Math.cos(a) * rr)},${f(cy + Math.sin(a) * rr)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" fill-opacity="${op}"/>`;
};
const heart = (cx, cy, r, fill) => `<path d="M${f(cx)} ${f(cy + r * 0.9)} C${f(cx - r * 1.6)} ${f(cy - r * 0.2)} ${f(cx - r * 0.7)} ${f(cy - r * 1.3)} ${f(cx)} ${f(cy - r * 0.45)} C${f(cx + r * 0.7)} ${f(cy - r * 1.3)} ${f(cx + r * 1.6)} ${f(cy - r * 0.2)} ${f(cx)} ${f(cy + r * 0.9)}z" fill="${fill}"/>`;

// 1. Dinding: kertas dinding bertitik, lis atas, panel bawah.
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#wall)"/>`);
add(`<rect x="${X0}" y="0" width="${W}" height="${FLOOR_BACK}" fill="url(#paper)"/>`);
add(`<rect x="${X0}" y="2300" width="${W}" height="${FLOOR_BACK - 2300}" fill="url(#wains)"/>`);
add(`<rect x="${X0}" y="2280" width="${W}" height="30" fill="#fff6f2"/><rect x="${X0}" y="2306" width="${W}" height="8" fill="#d99aa6" fill-opacity="0.6"/>`);
for (let x = AXIS - Math.ceil((AXIS - X0) / 440) * 440; x < X1; x += 440) {
  add(`<rect x="${x + 40}" y="2380" width="360" height="${FLOOR_BACK - 2460}" rx="12" fill="none" stroke="#fff4f2" stroke-opacity="0.75" stroke-width="10"/>`);
}
add(`<rect x="${X0}" y="${FLOOR_BACK - 60}" width="${W}" height="60" fill="#fff4f0"/><rect x="${X0}" y="${FLOOR_BACK - 64}" width="${W}" height="8" fill="#d99aa6" fill-opacity="0.5"/>`);
add(`<rect x="${X0}" y="0" width="${W}" height="70" fill="#fff6f2"/><rect x="${X0}" y="70" width="${W}" height="10" fill="#e3b4bc"/>`);

// 2. Papan foto di belakang figur.
const B = { x: AXIS - 760, y: 420, w: 1520, h: FLOOR_BACK - 420 - 70 };
add(`<rect x="${B.x - 40}" y="${B.y - 40}" width="${B.w + 80}" height="${B.h + 40}" rx="70" fill="#f0c7cd"/>`);
add(`<rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="50" fill="url(#board)" stroke="url(#gold)" stroke-width="16"/>`);
add(`<rect x="${B.x + 50}" y="${B.y + 50}" width="${B.w - 100}" height="${B.h - 100}" rx="34" fill="none" stroke="#e3bd6a" stroke-opacity="0.7" stroke-width="6"/>`);
add(`<ellipse cx="${AXIS}" cy="1500" rx="900" ry="1250" fill="url(#glow)"/>`);
for (let i = 0; i < 26; i++) {
  const x = B.x + 120 + rnd() * (B.w - 240);
  const y = B.y + 120 + rnd() * (B.h - 400);
  if (Math.abs(x - AXIS) < 430 && y < 2600) continue;
  add(i % 3 ? STAR(x, y, 26 + rnd() * 26, '#e3bd6a', 0.75) : blossom(x, y, 70 + rnd() * 40, rnd() * 72, 0.35));
}

// 3. Pilar pink di kiri-kanan papan (dan berulang ke tepi).
const pillar = (cx) => {
  const w = 220;
  return `<rect x="${cx - w / 2}" y="200" width="${w}" height="${FLOOR_BACK - 260}" fill="url(#pillar)"/>
  ${Array.from({ length: 4 }, (_, k) => `<rect x="${cx - w / 2 + 34 + k * 48}" y="300" width="10" height="${FLOOR_BACK - 460}" rx="5" fill="#ffffff" fill-opacity="0.35"/>`).join('')}
  <rect x="${cx - w / 2 - 30}" y="170" width="${w + 60}" height="60" rx="10" fill="url(#gold)"/>
  <rect x="${cx - w / 2 - 20}" y="230" width="${w + 40}" height="30" fill="#fbe0e5"/>
  <rect x="${cx - w / 2 - 30}" y="${FLOOR_BACK - 120}" width="${w + 60}" height="70" rx="10" fill="url(#gold)"/>`;
};
const PILLARS = [-1, 1].flatMap((s) => [1000, 2600, 4200].map((d) => AXIS + s * d));
for (const x of PILLARS) add(pillar(x));

// 4. Bingkai foto di dinding (di antara pilar).
const COLS = ['#fde3e8', '#fff0de', '#e9f1fb', '#fdf6dc', '#f1e6fb'];
const frame = (cx, cy, w, h, k) => {
  const g = [`<rect x="${cx - w / 2 + 14}" y="${cy - h / 2 + 18}" width="${w}" height="${h}" rx="8" fill="#c9888f" fill-opacity="0.25"/>`];
  g.push(`<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="8" fill="${k % 2 ? 'url(#gold)' : '#fffaf6'}"/>`);
  const m = 26;
  g.push(`<rect x="${cx - w / 2 + m}" y="${cy - h / 2 + m}" width="${w - 2 * m}" height="${h - 2 * m - (k % 2 ? 0 : 50)}" fill="${COLS[k % COLS.length]}"/>`);
  const ic = cy - (k % 2 ? 0 : 25);
  const r = Math.min(w, h) * 0.22;
  if (k % 3 === 0) g.push(blossom(cx, ic, r * 1.4, k * 13, 0.9));
  else if (k % 3 === 1) g.push(STAR(cx, ic, r, '#e3bd6a'));
  else g.push(heart(cx, ic, r * 0.8, '#f09aac'));
  return g.join('');
};
let fk = 0;
for (const side of [-1, 1]) {
  for (const [d0, d1] of [
    [1110, 2490],
    [2710, 4090],
    [4310, 5600],
  ]) {
    const a = AXIS + side * d0;
    const b = AXIS + side * d1;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const span = hi - lo;
    // Gugus bingkai: tiga di atas, dua di bawah.
    const row1 = [0.2, 0.5, 0.8];
    row1.forEach((t, i) => add(frame(lo + span * t, 820 + (i % 2) * 70, 300, 360, fk++)));
    [0.33, 0.67].forEach((t) => add(frame(lo + span * t, 1330, 360, 300, fk++)));
  }
}

// 5. Bendera kecil + untaian lampu peri melintang.
const swag = (xa, xb, y, sag) => ({ d: `M${f(xa)} ${f(y)} Q${f((xa + xb) / 2)} ${f(y + sag * 2)} ${f(xb)} ${f(y)}`, at: (t) => ({ x: xa + (xb - xa) * t, y: y + sag * 4 * t * (1 - t) }) });
const FLAG = ['#f6a764', '#d9ac45', '#9e2d3e', '#f7b6c2', '#e8879a'];
const SPAN = 1300;
for (let xa = AXIS - Math.ceil((AXIS - X0) / SPAN) * SPAN; xa < X1; xa += SPAN) {
  const s1 = swag(xa, xa + SPAN, 100, 90);
  add(`<path d="${s1.d}" fill="none" stroke="#c9a24a" stroke-width="6"/>`);
  for (let j = 0; j < 9; j++) {
    const p = s1.at((j + 0.5) / 9);
    add(`<polygon points="${f(p.x - 50)},${f(p.y)} ${f(p.x + 50)},${f(p.y)} ${f(p.x)},${f(p.y + 115)}" fill="${FLAG[(((j + Math.round(xa / SPAN)) % FLAG.length) + FLAG.length) % FLAG.length]}"/>`);
  }
  const s2 = swag(xa + SPAN / 2, xa + SPAN * 1.5, 330, 110);
  add(`<path d="${s2.d}" fill="none" stroke="#8a6a5a" stroke-opacity="0.6" stroke-width="4"/>`);
  for (let j = 1; j < 12; j++) {
    const p = s2.at(j / 12);
    add(`<circle cx="${f(p.x)}" cy="${f(p.y + 12)}" r="40" fill="url(#bulb)"/><circle cx="${f(p.x)}" cy="${f(p.y + 12)}" r="8" fill="#fff7dc"/>`);
  }
}
// Lampu peri menjuntai di pilar.
for (const x of PILLARS) {
  for (let k = 0; k < 14; k++) {
    const y = 330 + k * 180;
    const dx = Math.sin(k * 1.3) * 70;
    add(`<circle cx="${f(x + dx)}" cy="${y}" r="36" fill="url(#bulb)"/><circle cx="${f(x + dx)}" cy="${y}" r="7" fill="#fff7dc"/>`);
  }
}

// 6. Lantai kayu terang berperspektif.
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${H - FLOOR_BACK}" fill="url(#floor)"/>`);
const planks = [];
for (let xf = AXIS - Math.ceil((AXIS - X0) / 220) * 220; xf <= X1; xf += 220) {
  const t = (H - FLOOR_BACK) / (H - VP.y);
  planks.push(`M${f(xf)} ${H} L${f(xf + (VP.x - xf) * t)} ${FLOOR_BACK}`);
}
add(`<path d="${planks.join(' ')}" stroke="#a87650" stroke-opacity="0.45" stroke-width="5" fill="none"/>`);
for (let k = 1; k < 8; k++) {
  const y = FLOOR_BACK + (H - FLOOR_BACK) * Math.pow(k / 8, 1.5);
  add(`<rect x="${X0}" y="${f(y)}" width="${W}" height="3" fill="#a87650" fill-opacity="0.3"/>`);
}
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${H - FLOOR_BACK}" fill="url(#floorShade)"/>`);
// Karpet bundar di bawah kaki + bayangan.
add(`<ellipse cx="${AXIS}" cy="3290" rx="760" ry="150" fill="url(#rug)"/>`);
add(`<ellipse cx="${AXIS}" cy="3290" rx="700" ry="128" fill="none" stroke="#fff4f6" stroke-width="10" stroke-dasharray="26 18"/>`);
add(`<ellipse cx="${AXIS}" cy="3300" rx="330" ry="50" fill="url(#shadow)"/>`);

// 7. Meja bertaplak dengan vas bunga dan kartu.
const table = (cx, footY) => {
  const tw = 900;
  const top = footY - 520;
  const g = [`<ellipse cx="${cx}" cy="${footY + 10}" rx="${tw * 0.62}" ry="54" fill="url(#shadow)"/>`];
  g.push(`<path d="M${cx - tw / 2} ${top} h${tw} l40 520 h${-tw - 80} z" fill="url(#cloth)"/>`);
  for (let k = 0; k < 8; k++) g.push(`<path d="M${cx - tw / 2 - 30 + (k * (tw + 60)) / 8} ${top + 40} q${(tw + 60) / 16} 80 ${(tw + 60) / 8} 0" fill="none" stroke="#f09aac" stroke-width="10"/>`);
  g.push(`<rect x="${cx - tw / 2 - 10}" y="${top - 16}" width="${tw + 20}" height="26" rx="10" fill="#fbe6e4"/>`);
  // Vas.
  const vx = cx - 230;
  g.push(`<path d="M${vx - 70} ${top - 16} q-30 -140 20 -230 h100 q50 90 20 230 z" fill="#e9f1fb" stroke="#b9c8dc" stroke-width="5"/>`);
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.32;
    const ex = vx + Math.cos(a) * 260;
    const ey = top - 250 + Math.sin(a) * 200;
    g.push(`<path d="M${vx} ${top - 230} Q${f(vx + Math.cos(a) * 80)} ${top - 330} ${f(ex)} ${f(ey)}" stroke="#7aa070" stroke-width="8" fill="none"/>`);
    g.push(blossom(ex, ey, 70, k * 20, 1, ['#f7b6c2', '#fbd2a8', '#fff4ea', '#e8879a'][k % 4], '#ffffff'));
  }
  // Kartu dan pena.
  g.push(`<rect x="${cx + 60}" y="${top - 46}" width="170" height="40" rx="6" fill="#fffaf6" stroke="#e3bd6a" stroke-width="4" transform="rotate(-6 ${cx + 145} ${top - 26})"/>`);
  g.push(`<rect x="${cx + 120}" y="${top - 70}" width="170" height="40" rx="6" fill="#fde3e8" stroke="#e3bd6a" stroke-width="4" transform="rotate(5 ${cx + 205} ${top - 50})"/>`);
  g.push(`<rect x="${cx + 280}" y="${top - 40}" width="140" height="14" rx="7" fill="#9e2d3e" transform="rotate(-18 ${cx + 350} ${top - 33})"/>`);
  return g.join('');
};
/** Tiang antrean emas. */
const post = (x, footY) => `<ellipse cx="${x}" cy="${footY + 6}" rx="80" ry="22" fill="url(#shadow)"/><ellipse cx="${x}" cy="${footY}" rx="62" ry="18" fill="url(#gold)"/><rect x="${x - 13}" y="${footY - 470}" width="26" height="470" fill="url(#goldV)"/><circle cx="${x}" cy="${footY - 480}" r="30" fill="url(#gold)"/>`;
const rope = (xa, xb, footY) => `<path d="M${xa} ${footY - 440} Q${(xa + xb) / 2} ${footY - 250} ${xb} ${footY - 440}" fill="none" stroke="url(#rope)" stroke-width="24" stroke-linecap="round"/>`;
/** Balon pastel. */
const balloon = (x, y, r, ci, toY) => `<path d="M${f(x)} ${f(y + r * 1.15)} C${f(x - 40)} ${f(y + r * 2)} ${f(x + 40)} ${f((y + toY) / 2)} ${f(x)} ${f(toY)}" fill="none" stroke="#c9a9a0" stroke-width="4"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r * 1.18)}" fill="url(#bal${ci})"/><path d="M${f(x - 16)} ${f(y + r * 1.2)} l16 -24 l16 24z" fill="url(#bal${ci})"/><ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.45)}" rx="${f(r * 0.18)}" ry="${f(r * 0.3)}" fill="#fff" fill-opacity="0.55"/>`;

for (const side of [-1, 1]) {
  // Gugus balon di dekat pilar dalam, terikat ke tiang antrean.
  const bx = AXIS + side * 1420;
  for (let k = 0; k < 6; k++) add(balloon(bx + (rnd() - 0.5) * 360, 1700 + rnd() * 500, 110 + rnd() * 40, Math.floor(rnd() * BALLOON.length), FLOOR_BACK + 30));
  add(table(AXIS + side * 3400, FLOOR_BACK + 190));
  for (let k = 0; k < 5; k++) add(balloon(AXIS + side * 4900 + (rnd() - 0.5) * 360, 1650 + rnd() * 500, 110 + rnd() * 40, Math.floor(rnd() * BALLOON.length), FLOOR_BACK + 30));
}
// Tali antrean: dua jalur di tiap sisi, menjauh dari figur.
for (const side of [-1, 1]) {
  const xs = [1250, 1800, 2350].map((d) => AXIS + side * d);
  const xs2 = [4300, 4850, 5400].map((d) => AXIS + side * d);
  for (const row of [xs, xs2]) {
    const fy = FLOOR_BACK + 300;
    for (let k = 0; k < row.length - 1; k++) add(rope(row[k], row[k + 1], fy));
    for (const x of row) add(post(x, fy));
  }
}

add(`</svg>`);

const file = resolve(ROOT, 'assets/lemari/wide/bg_meet-greet.svg');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${out.join('\n')}\n`);
console.log(`Wrote ${file} (${W}×${H}, ${(out.join('').length / 1024).toFixed(0)} KB)`);
