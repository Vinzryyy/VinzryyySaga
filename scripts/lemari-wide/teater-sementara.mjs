#!/usr/bin/env node
/**
 * Teater Sementara, versi lebar → assets/lemari/wide/bg_teater-sementara.svg
 *
 *   node scripts/lemari-wide/teater-sementara.mjs && node scripts/build-lemari-assets.mjs
 *
 * Satuan dan posisi sama dengan teater.mjs: kanvas 2480×3507, figur di
 * sumbu x 1166 dengan telapak kaki di y 3296; kanvas lebar setinggi itu,
 * berpusat di x 1240, lebar 3,2× tinggi.
 *
 * Isinya: teater darurat (seperti di Surabaya dan Yogyakarta). Dinding
 * tirai hitam kebiruan berlipat, rangka truss aluminium yang kelihatan
 * (portal atas + menara tegak), lampu par kaleng dengan berkas warna,
 * lampu kerja putih di menara, kabel menjuntai, kabut tipis, lantai
 * panggung hitam berperspektif dengan tanda selotip, dan siluet kursi
 * lipat yang ditumpuk di sisi jauh. Tirai depan tidak digambar: halaman
 * memasangnya di tepi layar.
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
const FLOOR_BACK = 2930; // garis belakang lantai
const APRON = 3450; // tepi depan panggung
const VP = { x: AXIS, y: 1500 };
const f = (n) => Math.round(n * 10) / 10;

const out = [];
const add = (s) => out.push(s);

let seed = 11;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X0} 0 ${W} ${H}">`);
add(`<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#07070b"/><stop offset="0.5" stop-color="#11121b"/><stop offset="0.85" stop-color="#1b1c29"/><stop offset="1" stop-color="#14141d"/>
  </linearGradient>
  <linearGradient id="fold" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="0.3" stop-color="#3a3d58" stop-opacity="0.22"/><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/>
  </linearGradient>
  <radialGradient id="wash" cx="0.5" cy="0.55" r="0.5">
    <stop offset="0" stop-color="#5a4a7a" stop-opacity="0.55"/><stop offset="0.5" stop-color="#34304f" stop-opacity="0.3"/><stop offset="1" stop-color="#1a1a28" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffe2b8" stop-opacity="0.3"/><stop offset="0.6" stop-color="#c8a0ff" stop-opacity="0.08"/><stop offset="1" stop-color="#c8a0ff" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="alu" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#5d6170"/><stop offset="0.45" stop-color="#d4d9e4"/><stop offset="1" stop-color="#6b7080"/>
  </linearGradient>
  <linearGradient id="aluH" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#e2e6ef"/><stop offset="0.5" stop-color="#9aa0b0"/><stop offset="1" stop-color="#4d5160"/>
  </linearGradient>
  <linearGradient id="can" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#101016"/><stop offset="0.5" stop-color="#3a3a48"/><stop offset="1" stop-color="#0c0c11"/>
  </linearGradient>
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#c8d0ff" stop-opacity="0"/><stop offset="0.6" stop-color="#c8d0ff" stop-opacity="0.06"/><stop offset="1" stop-color="#e0d8ff" stop-opacity="0.12"/>
  </linearGradient>
  <linearGradient id="deck" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1c1c24"/><stop offset="0.4" stop-color="#2a2a34"/><stop offset="1" stop-color="#0e0e12"/>
  </linearGradient>
  <linearGradient id="deckShade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#050507" stop-opacity="0.9"/><stop offset="0.3" stop-color="#050507" stop-opacity="0"/><stop offset="0.7" stop-color="#050507" stop-opacity="0"/><stop offset="1" stop-color="#050507" stop-opacity="0.9"/>
  </linearGradient>
  <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff0d0" stop-opacity="0.5"/><stop offset="0.6" stop-color="#ffe2a8" stop-opacity="0.16"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="lip" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#16161c"/><stop offset="1" stop-color="#050506"/>
  </linearGradient>
  <radialGradient id="work" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="0.25" stop-color="#eaf0ff" stop-opacity="0.45"/><stop offset="1" stop-color="#eaf0ff" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="workBeam" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#eef2ff" stop-opacity="0.16"/><stop offset="1" stop-color="#eef2ff" stop-opacity="0"/>
  </linearGradient>`);

const LIGHTS = ['#ffe2a8', '#ffa3b6', '#b4cdff', '#ffe2a8', '#d8b0ff', '#ffc870'];
LIGHTS.forEach((c, i) => {
  add(`  <linearGradient id="beam${i}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c}" stop-opacity="0.36"/><stop offset="0.65" stop-color="${c}" stop-opacity="0.1"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="lens${i}" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="spill${i}" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="${c}" stop-opacity="0.28"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </radialGradient>`);
});
add(`</defs>`);

// 1. Dinding tirai hitam berlipat.
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#wall)"/>`);
for (let x = X0; x < X1; x += 150) add(`<rect x="${x}" y="420" width="150" height="${FLOOR_BACK - 420}" fill="url(#fold)"/>`);
// Cahaya ungu redup di belakang figur, bukan layar: cuma tirai yang tersorot.
add(`<ellipse cx="${AXIS}" cy="1900" rx="2300" ry="1500" fill="url(#wash)"/>`);
add(`<ellipse cx="${AXIS}" cy="1450" rx="1000" ry="1100" fill="url(#halo)"/>`);
add(`<rect x="${X0}" y="1600" width="${W}" height="${FLOOR_BACK - 1600}" fill="url(#haze)"/>`);

// 2. Truss: portal atas + menara tegak di beberapa titik.
const trussH = (y, h) => {
  add(`<rect x="${X0}" y="${y}" width="${W}" height="16" fill="url(#aluH)"/>`);
  add(`<rect x="${X0}" y="${y + h - 16}" width="${W}" height="16" fill="url(#aluH)"/>`);
  let z = `M${X0} ${y + 16}`;
  for (let x = X0; x < X1; x += 110) z += ` L${x + 55} ${y + h - 16} L${x + 110} ${y + 16}`;
  add(`<path d="${z}" fill="none" stroke="#b9bfcc" stroke-width="9" opacity="0.9"/>`);
};
const tower = (x, y0, y1) => {
  add(`<rect x="${x - 60}" y="${y0}" width="16" height="${y1 - y0}" fill="url(#alu)"/>`);
  add(`<rect x="${x + 44}" y="${y0}" width="16" height="${y1 - y0}" fill="url(#alu)"/>`);
  let z = `M${x - 44} ${y0}`;
  for (let y = y0; y < y1; y += 120) z += ` L${x + 44} ${y + 60} L${x - 44} ${y + 120}`;
  add(`<path d="${z}" fill="none" stroke="#a9afbd" stroke-width="8" opacity="0.85"/>`);
  // Kaki menara (base plate).
  add(`<rect x="${x - 110}" y="${y1 - 10}" width="220" height="26" rx="4" fill="#3a3c48"/>`);
};
// Menara: sepasang membingkai area tengah, lalu tiap ~1900 ke tepi.
const towers = [];
for (let k = 1; k < 5; k++) {
  towers.push(AXIS - 1500 - (k - 1) * 1900, AXIS + 1500 + (k - 1) * 1900);
}
// Berkas cahaya dulu (di belakang truss).
const beams = [];
const spills = [];
const cans = [];
let li = 0;
for (let x = X0 + 300; x < X1; x += 420) {
  const c = li % LIGHTS.length;
  li++;
  const dist = Math.abs(x - AXIS);
  const tilt = Math.max(-1100, Math.min(1100, (AXIS - x) * 0.4));
  const top = 560;
  const endY = FLOOR_BACK + 140;
  const half = 300 + Math.abs(tilt) * 0.1;
  const lit = dist < 2000 || li % 3 === 0;
  const op = Math.max(0.28, 1 - dist / 4800);
  if (lit) {
    beams.push(`<polygon points="${f(x - 30)},${top} ${f(x + 30)},${top} ${f(x + tilt + half)},${endY} ${f(x + tilt - half)},${endY}" fill="url(#beam${c})" opacity="${f(op)}"/>`);
    spills.push(`<ellipse cx="${f(x + tilt)}" cy="${endY + 30}" rx="${f(half * 1.15)}" ry="60" fill="url(#spill${c})" opacity="${f(op)}"/>`);
  }
  const ang = (Math.atan2(tilt, endY - top) * 180) / Math.PI;
  cans.push(`<g transform="rotate(${f(-ang)} ${x} 470)">
    <path d="M${x - 46} 452 q46 -40 92 0" fill="none" stroke="#1a1a20" stroke-width="10"/>
    <rect x="${x - 40}" y="462" width="80" height="96" rx="12" fill="url(#can)" stroke="#05050a" stroke-width="5"/>
    <ellipse cx="${x}" cy="560" rx="40" ry="12" fill="#22222b"/>
    <ellipse cx="${x}" cy="562" rx="${lit ? 78 : 30}" ry="${lit ? 40 : 14}" fill="url(#lens${c})" opacity="${lit ? 1 : 0.35}"/>
  </g>`);
}
add(beams.join(''));
for (const x of towers) tower(x, 330, FLOOR_BACK + 10);
trussH(310, 140);
add(cans.join(''));
// Kabel menjuntai dari truss ke menara (kurva lembut).
for (const x of towers) {
  const d = x < AXIS ? 1 : -1;
  add(`<path d="M${x + d * 220} 452 q${d * 160} 520 ${d * 40} 1180" fill="none" stroke="#050508" stroke-width="7" opacity="0.8"/>`);
}
// Lampu kerja putih di menara (praktis, menyala).
for (const x of towers) {
  if (Math.abs(x - AXIS) > 4000) continue;
  const d = x < AXIS ? 1 : -1;
  const y = 1250;
  add(`<polygon points="${x + d * 70},${y - 20} ${x + d * 70},${y + 40} ${x + d * 900},${FLOOR_BACK} ${x + d * 260},${FLOOR_BACK}" fill="url(#workBeam)"/>`);
  add(`<ellipse cx="${x + d * 80}" cy="${y + 10}" rx="110" ry="80" fill="url(#work)"/>`);
  add(`<rect x="${x + d * 60 - (d > 0 ? 0 : 50)}" y="${y - 22}" width="50" height="64" rx="8" fill="#20212a" stroke="#45475a" stroke-width="4"/>`);
}

// 3. Siluet kursi lipat bertumpuk di sisi jauh (bentuk sederhana, tidak detail).
const chairStack = (x, n) => {
  for (let k = 0; k < n; k++) {
    const y = FLOOR_BACK - 10 - k * 34;
    add(`<g fill="none" stroke="#3e4052" stroke-width="12" stroke-linecap="round" opacity="${f(0.9 - k * 0.06)}">
      <path d="M${x - 120} ${y} l60 -230 M${x + 120} ${y} l-60 -230 M${x - 100} ${y - 120} h200"/>
      <rect x="${x - 95}" y="${y - 330}" width="190" height="80" rx="14" fill="#262735" stroke="#3e4052"/>
    </g>`);
  }
};
for (const x of [AXIS - 3900, AXIS - 4700, AXIS + 3900, AXIS + 4700]) chairStack(x, 4 + Math.floor(rnd() * 3));

// 4. Lantai panggung hitam (deck) berperspektif.
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#deck)"/>`);
const seams = [];
const P = 600; // panel deck 600-an
for (let xf = AXIS - Math.ceil((AXIS - X0) / P) * P; xf <= X1; xf += P) {
  const t = (APRON - FLOOR_BACK) / (APRON - VP.y);
  const xb = xf + (VP.x - xf) * t;
  seams.push(`M${f(xf)} ${APRON} L${f(xb)} ${FLOOR_BACK}`);
}
add(`<path d="${seams.join(' ')}" stroke="#000" stroke-opacity="0.55" stroke-width="5" fill="none"/>`);
for (let k = 1; k < 4; k++) {
  const y = FLOOR_BACK + (APRON - FLOOR_BACK) * Math.pow(k / 4, 1.5);
  add(`<rect x="${X0}" y="${f(y)}" width="${W}" height="4" fill="#000" fill-opacity="0.4"/>`);
}
add(`<rect x="${X0}" y="${FLOOR_BACK - 4}" width="${W}" height="9" fill="#d0d6ff" fill-opacity="0.14"/>`);
add(spills.join(''));
add(`<ellipse cx="${AXIS}" cy="3300" rx="680" ry="100" fill="url(#pool)"/>`);
// Tanda selotip (X kuning dan garis putih) di lantai, jauh dari kaki.
const tapeX = (x, y, s) => add(`<g fill="#e9d36b" opacity="0.6"><rect x="${x - s}" y="${y - 6}" width="${s * 2}" height="12" transform="rotate(30 ${x} ${y})"/><rect x="${x - s}" y="${y - 6}" width="${s * 2}" height="12" transform="rotate(-30 ${x} ${y})"/></g>`);
tapeX(AXIS - 760, 3260, 44);
tapeX(AXIS + 760, 3260, 44);
tapeX(AXIS - 2100, 3150, 36);
tapeX(AXIS + 2100, 3150, 36);
add(`<rect x="${AXIS - 18}" y="${APRON - 60}" width="36" height="10" fill="#f0f0f0" opacity="0.45"/>`);
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#deckShade)"/>`);

// 5. Tepi depan: bibir hitam dengan strip aluminium tipis.
add(`<rect x="${X0}" y="${APRON}" width="${W}" height="10" fill="#7a7f8e"/>`);
add(`<rect x="${X0}" y="${APRON + 10}" width="${W}" height="${H - APRON - 10}" fill="url(#lip)"/>`);

add(`</svg>`);

const file = resolve(ROOT, 'assets/lemari/wide/bg_teater-sementara.svg');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${out.join('\n')}\n`);
console.log(`Wrote ${file} (${W}×${H}, ${(out.join('').length / 1024).toFixed(0)} KB)`);
