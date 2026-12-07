#!/usr/bin/env node
/**
 * Festival Prambanan, versi lebar → assets/lemari/wide/bg_festival-prambanan.svg
 *
 *   node scripts/lemari-wide/festival-prambanan.mjs && node scripts/build-lemari-assets.mjs
 *
 * Satuan dan aturan sama dengan teater.mjs: kanvas ilustrator 2480×3507,
 * figur di sumbu x 1166, telapak kaki di y 3296; kanvas lebar setinggi
 * kanvas itu, berpusat di x 1240, lebar 3,2× tinggi.
 *
 * Isinya: panggung festival terbuka saat senja yang berhujan. Langit
 * biru-ungu ke jingga, siluet candi bertingkat di cakrawala (yang besar
 * di kiri-kanan, tengah dibiarkan rendah di belakang figur), pohon,
 * lampu penonton sebagai titik cahaya di lapangan, rangka panggung dengan
 * lampu dan berkas berwarna, lampu untai, lantai basah dengan pantulan,
 * dan garis hujan. Tanpa orang, tulisan, atau logo.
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
const HORIZON = 2420;
const FLOOR_BACK = 2900;
const APRON = 3430;
const VP = { x: AXIS, y: 1450 };
const f = (n) => Math.round(n * 10) / 10;

const out = [];
const add = (s) => out.push(s);

let seed = 23;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const DOTS = ['#ffd58a', '#ff9fc0', '#9fd8ff', '#ffffff', '#c8a8ff'];

add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X0} 0 ${W} ${H}">`);
add(`<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0c1130"/><stop offset="0.35" stop-color="#232456"/><stop offset="0.58" stop-color="#4f3468"/><stop offset="0.66" stop-color="#9a5a78"/><stop offset="0.7" stop-color="#e09a7a"/><stop offset="0.72" stop-color="#3a2a4a"/><stop offset="1" stop-color="#1a1528"/>
  </linearGradient>
  <radialGradient id="sunset" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffc08a" stop-opacity="0.55"/><stop offset="0.5" stop-color="#ff8a8a" stop-opacity="0.18"/><stop offset="1" stop-color="#ff8a8a" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="cloud" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2a2a58" stop-opacity="0.9"/><stop offset="1" stop-color="#3c3466" stop-opacity="0.5"/>
  </linearGradient>
  <linearGradient id="candiFar" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3b2b55"/><stop offset="1" stop-color="#4c3560"/>
  </linearGradient>
  <linearGradient id="candiNear" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1f1733"/><stop offset="1" stop-color="#2a1e3d"/>
  </linearGradient>
  <linearGradient id="field" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1c1630"/><stop offset="1" stop-color="#0f0c1c"/>
  </linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#5e5a70"/><stop offset="0.5" stop-color="#c8c4d8"/><stop offset="1" stop-color="#5e5a70"/>
  </linearGradient>
  <linearGradient id="metalH" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#c8c4d8"/><stop offset="1" stop-color="#4e4a60"/>
  </linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2a2340"/><stop offset="0.4" stop-color="#352b4c"/><stop offset="1" stop-color="#120e1e"/>
  </linearGradient>
  <linearGradient id="floorShade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#05040a" stop-opacity="0.85"/><stop offset="0.3" stop-color="#05040a" stop-opacity="0"/><stop offset="0.7" stop-color="#05040a" stop-opacity="0"/><stop offset="1" stop-color="#05040a" stop-opacity="0.85"/>
  </linearGradient>
  <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffe6d0" stop-opacity="0.55"/><stop offset="0.6" stop-color="#ffc0b0" stop-opacity="0.18"/><stop offset="1" stop-color="#ffc0b0" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="lip" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#15101f"/><stop offset="1" stop-color="#06050b"/>
  </linearGradient>
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#e0c8ff" stop-opacity="0"/><stop offset="0.75" stop-color="#e0c8ff" stop-opacity="0.08"/><stop offset="1" stop-color="#e0c8ff" stop-opacity="0.14"/>
  </linearGradient>
  <radialGradient id="bulb" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff4d0"/><stop offset="0.35" stop-color="#ffcf7a" stop-opacity="0.8"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/>
  </radialGradient>`);
const BEAMC = ['#ff9fc0', '#ffd58a', '#9fc8ff', '#d0a8ff', '#ffb08a'];
BEAMC.forEach((c, i) => {
  add(`  <linearGradient id="beam${i}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c}" stop-opacity="0.4"/><stop offset="0.6" stop-color="${c}" stop-opacity="0.12"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="lens${i}" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="refl${i}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c}" stop-opacity="0.16"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </linearGradient>`);
});
DOTS.forEach((c, i) => {
  add(`  <radialGradient id="glow${i}" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.3" stop-color="${c}" stop-opacity="0.9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </radialGradient>`);
});
add(`</defs>`);

// 1. Langit senja + matahari terbenam di balik cakrawala.
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#sky)"/>`);
add(`<ellipse cx="${AXIS}" cy="${HORIZON}" rx="3600" ry="900" fill="url(#sunset)"/>`);
// Bintang tipis di langit atas.
for (let i = 0; i < 160; i++) {
  const x = X0 + rnd() * W;
  const y = 60 + rnd() * 1100;
  add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + rnd() * 4)}" fill="#ffffff" fill-opacity="${f(0.2 + rnd() * 0.5)}"/>`);
}
// Awan hujan berlapis.
for (let i = 0; i < 26; i++) {
  const x = X0 + rnd() * W;
  const y = 300 + rnd() * 900;
  add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(500 + rnd() * 900)}" ry="${f(90 + rnd() * 140)}" fill="url(#cloud)" opacity="${f(0.35 + rnd() * 0.4)}"/>`);
}

// 2. Siluet candi bertingkat (gaya Prambanan: menara runcing, bertingkat).
const candi = (cx, base, h, w, fill) => {
  const tiers = 7;
  let d = `M${f(cx - w / 2)} ${base}`;
  // Kaki candi.
  const footH = h * 0.18;
  d += ` L${f(cx - w / 2)} ${f(base - footH)} L${f(cx - w * 0.4)} ${f(base - footH)}`;
  let y = base - footH;
  let hw = w * 0.4;
  const tierH = (h * 0.72) / tiers;
  const left = [];
  const right = [];
  for (let k = 0; k < tiers; k++) {
    const nhw = hw * 0.8;
    left.push(`L${f(cx - hw)} ${f(y - tierH * 0.65)} L${f(cx - hw * 1.08)} ${f(y - tierH * 0.7)} L${f(cx - nhw)} ${f(y - tierH)}`);
    right.unshift(`L${f(cx + nhw)} ${f(y - tierH)} L${f(cx + hw * 1.08)} ${f(y - tierH * 0.7)} L${f(cx + hw)} ${f(y - tierH * 0.65)} L${f(cx + hw)} ${f(y)}`);
    y -= tierH;
    hw = nhw;
  }
  const tip = base - h;
  d += ' ' + left.join(' ') + ` L${f(cx)} ${f(tip)} ` + right.join(' ');
  d += ` L${f(cx + w * 0.4)} ${f(base - footH)} L${f(cx + w / 2)} ${f(base - footH)} L${f(cx + w / 2)} ${base} Z`;
  return `<path d="${d}" fill="${fill}"/>`;
};
// Barisan jauh (kecil, pucat), tersebar; dekat tengah lebih rendah.
for (let x = X0 + 200; x < X1; x += 520 + rnd() * 400) {
  const dist = Math.abs(x - AXIS);
  const hh = dist < 900 ? 260 + rnd() * 120 : 380 + rnd() * 320;
  add(candi(x, HORIZON + 20, hh, hh * 0.55, 'url(#candiFar)'));
}
// Candi besar di kiri dan kanan (pusat kompleks).
for (const side of [-1, 1]) {
  const base = AXIS + side * 2700;
  add(candi(base, HORIZON + 40, 1250, 640, 'url(#candiNear)'));
  add(candi(base - side * 620, HORIZON + 40, 820, 440, 'url(#candiNear)'));
  add(candi(base + side * 600, HORIZON + 40, 900, 460, 'url(#candiNear)'));
  add(candi(base + side * 1500, HORIZON + 40, 700, 380, 'url(#candiNear)'));
}

// 3. Pohon di tepi.
const tree = (x, base, s) => {
  const blobs = [];
  for (let k = 0; k < 6; k++) blobs.push(`<circle cx="${f(x + (rnd() - 0.5) * s * 1.2)}" cy="${f(base - s * 0.9 - rnd() * s * 0.8)}" r="${f(s * (0.35 + rnd() * 0.25))}"/>`);
  return `<g fill="#140f22"><rect x="${f(x - s * 0.06)}" y="${f(base - s)}" width="${f(s * 0.12)}" height="${f(s)}"/>${blobs.join('')}</g>`;
};
for (const side of [-1, 1]) {
  for (let k = 0; k < 6; k++) add(tree(AXIS + side * (3700 + k * 520 + rnd() * 200), HORIZON + 60, 380 + rnd() * 220));
}

// 4. Lapangan penonton: titik lampu ponsel/lightstick (tanpa siluet).
add(`<rect x="${X0}" y="${HORIZON + 40}" width="${W}" height="${FLOOR_BACK - HORIZON - 40}" fill="url(#field)"/>`);
const crowd = [];
for (let i = 0; i < 900; i++) {
  const x = X0 + rnd() * W;
  const t = rnd();
  const y = HORIZON + 70 + t * t * (FLOOR_BACK - HORIZON - 90);
  const c = Math.floor(rnd() * DOTS.length);
  crowd.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(4 + t * 12 + rnd() * 4)}" fill="url(#glow${c})" opacity="${f(0.4 + rnd() * 0.5)}"/>`);
}
add(crowd.join(''));
add(`<rect x="${X0}" y="1500" width="${W}" height="${FLOOR_BACK - 1500}" fill="url(#haze)"/>`);

// 5. Rangka panggung: menara kiri-kanan + truss atas, lampu, berkas.
const TRUSS_Y = 240;
const towers = [AXIS - 1950, AXIS + 1950];
const truss = (x, y, w, h, vertical) => {
  const s = [];
  if (vertical) {
    s.push(`<rect x="${x}" y="${y}" width="14" height="${h}" fill="url(#metal)"/><rect x="${x + w - 14}" y="${y}" width="14" height="${h}" fill="url(#metal)"/>`);
    let d = `M${x + 7} ${y}`;
    for (let yy = y; yy < y + h; yy += w) d += ` L${x + w - 7} ${yy + w / 2} L${x + 7} ${yy + w}`;
    s.push(`<path d="${d}" fill="none" stroke="#a8a4b8" stroke-width="6"/>`);
  } else {
    s.push(`<rect x="${x}" y="${y}" width="${w}" height="14" fill="url(#metalH)"/><rect x="${x}" y="${y + h - 14}" width="${w}" height="14" fill="url(#metalH)"/>`);
    let d = `M${x} ${y + 7}`;
    for (let xx = x; xx < x + w; xx += h) d += ` L${xx + h / 2} ${y + h - 7} L${xx + h} ${y + 7}`;
    s.push(`<path d="${d}" fill="none" stroke="#a8a4b8" stroke-width="6"/>`);
  }
  return s.join('');
};
const beams = [];
const fixtures = [];
const refl = [];
let li = 0;
for (let x = towers[0] + 260; x < towers[1]; x += 520) {
  const c = li % BEAMC.length;
  li++;
  const tilt = (AXIS - x) * 0.28 + (li % 2 ? 200 : -200);
  const top = TRUSS_Y + 150;
  const endY = FLOOR_BACK + 80;
  const half = 260;
  beams.push(`<polygon points="${f(x - 30)},${top} ${f(x + 30)},${top} ${f(x + tilt + half)},${endY} ${f(x + tilt - half)},${endY}" fill="url(#beam${c})"/>`);
  refl.push(`<polygon points="${f(x + tilt - half)},${FLOOR_BACK + 20} ${f(x + tilt + half)},${FLOOR_BACK + 20} ${f(x + tilt + half * 0.5)},${APRON} ${f(x + tilt - half * 0.5)},${APRON}" fill="url(#refl${c})"/>`);
  const ang = (Math.atan2(tilt, endY - top) * 180) / Math.PI;
  fixtures.push(`<g transform="rotate(${f(-ang)} ${x} ${TRUSS_Y + 100})">
    <rect x="${x - 10}" y="${TRUSS_Y + 70}" width="20" height="40" fill="#1a1622"/>
    <path d="M${x - 50} ${TRUSS_Y + 100} h100 l-12 70 h-76 z" fill="#2a2634" stroke="#0b0a10" stroke-width="5"/>
    <ellipse cx="${x}" cy="${TRUSS_Y + 172}" rx="80" ry="38" fill="url(#lens${c})"/>
  </g>`);
}
add(beams.join(''));
add(truss(towers[0] - 60, TRUSS_Y, towers[1] - towers[0] + 120, 90, false));
for (const tx of towers) add(truss(tx - 45, TRUSS_Y, 90, FLOOR_BACK - TRUSS_Y, true));
add(fixtures.join(''));
// Menara lampu tambahan di kejauhan (kiri-kanan) dengan lampu kecil.
for (const side of [-1, 1]) {
  for (const dx of [3300, 4500]) {
    const x = AXIS + side * dx;
    add(truss(x - 30, 900, 60, HORIZON - 860, true));
    add(`<ellipse cx="${x}" cy="890" rx="70" ry="34" fill="url(#lens${dx === 3300 ? 1 : 3})"/>`);
  }
}

// 6. Lampu untai melengkung dari menara ke kejauhan.
const garland = (xa, ya, xb, yb, sag) => {
  const pts = [];
  for (let k = 0; k <= 22; k++) {
    const t = k / 22;
    const x = xa + (xb - xa) * t;
    const y = ya + (yb - ya) * t + Math.sin(Math.PI * t) * sag;
    pts.push([x, y]);
  }
  const path = `<path d="M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')}" fill="none" stroke="#0e0b16" stroke-width="5"/>`;
  return path + pts.slice(1, -1).map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y + 10)}" r="30" fill="url(#bulb)"/>`).join('');
};
add(garland(towers[0], 900, AXIS - 3300, 1000, 160));
add(garland(AXIS - 3300, 1000, AXIS - 4500, 1000, 140));
add(garland(towers[1], 900, AXIS + 3300, 1000, 160));
add(garland(AXIS + 3300, 1000, AXIS + 4500, 1000, 140));

// 7. Lantai panggung basah berperspektif + pantulan.
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#floor)"/>`);
const planks = [];
const PLANK = 260;
for (let xf = AXIS - Math.ceil((AXIS - X0) / PLANK) * PLANK; xf <= X1; xf += PLANK) {
  const t = (APRON - FLOOR_BACK) / (APRON - VP.y);
  const xb = xf + (VP.x - xf) * t;
  planks.push(`M${f(xf)} ${APRON} L${f(xb)} ${FLOOR_BACK}`);
}
add(`<path d="${planks.join(' ')}" stroke="#0c0914" stroke-opacity="0.45" stroke-width="5" fill="none"/>`);
add(refl.join(''));
// Genangan kecil memantulkan cahaya.
for (let i = 0; i < 18; i++) {
  const x = X0 + rnd() * W;
  if (Math.abs(x - AXIS) < 600) continue;
  const y = FLOOR_BACK + 80 + rnd() * (APRON - FLOOR_BACK - 120);
  add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(160 + rnd() * 260)}" ry="${f(14 + rnd() * 18)}" fill="#c8b8ff" fill-opacity="${f(0.08 + rnd() * 0.1)}"/>`);
}
add(`<rect x="${X0}" y="${FLOOR_BACK - 3}" width="${W}" height="8" fill="#ffc8a8" fill-opacity="0.22"/>`);
add(`<ellipse cx="${AXIS}" cy="3080" rx="1000" ry="120" fill="url(#pool)" opacity="0.45"/>`);
add(`<ellipse cx="${AXIS}" cy="3300" rx="720" ry="105" fill="url(#pool)"/>`);
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#floorShade)"/>`);
add(`<rect x="${X0}" y="${APRON}" width="${W}" height="12" fill="#c8c4d8" fill-opacity="0.7"/>`);
add(`<rect x="${X0}" y="${APRON + 12}" width="${W}" height="${H - APRON - 12}" fill="url(#lip)"/>`);

// 8. Hujan: garis miring tipis di seluruh kanvas.
const rain = [];
for (let i = 0; i < 1400; i++) {
  const x = X0 + rnd() * W;
  const y = rnd() * H;
  const len = 50 + rnd() * 70;
  rain.push(`M${f(x)} ${f(y)} l${f(-len * 0.22)} ${f(len)}`);
}
add(`<path d="${rain.join(' ')}" stroke="#d8d4ff" stroke-opacity="0.28" stroke-width="3" stroke-linecap="round" fill="none"/>`);

add(`</svg>`);

const file = resolve(ROOT, 'assets/lemari/wide/bg_festival-prambanan.svg');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${out.join('\n')}\n`);
console.log(`Wrote ${file} (${W}×${H}, ${(out.join('').length / 1024).toFixed(0)} KB)`);
