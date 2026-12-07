#!/usr/bin/env node
/**
 * Seitansai, versi lebar → assets/lemari/wide/bg_seitansai.svg
 *
 *   node scripts/lemari-wide/seitansai.mjs && node scripts/build-lemari-assets.mjs
 *
 * Satuan dan aturan sama dengan teater.mjs: kanvas ilustrator Lemari
 * (2480×3507), figur Eli di sumbu x 1166, telapak kaki di y 3296. Kanvas
 * lebar ini setinggi kanvas itu, berpusat di x 1240, lebarnya 3,2× tinggi.
 *
 * Isinya: panggung teater yang didandani untuk show ulang tahun. Dinding
 * mawar tua berpanel, layar latar keemasan dengan bunga aprikot samar,
 * untaian bintang dan bendera kecil melintang di atas, gugus balon di
 * kiri-kanan, papan bunga (hanakan) bertiang, meja kue bertingkat dan
 * tumpukan kado, lampu hias, konfeti, lantai kayu dengan lingkar sorot
 * di kaki dan lampu kaki. Tengah dibiarkan lapang untuk figur. Tanpa
 * tulisan, tanpa tirai (halaman memasang tirainya sendiri).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const H = 3507;
const CX = 1240; // tengah kanvas figur
const AXIS = 1166; // sumbu figur
const W = Math.round(H * 3.2);
const X0 = CX - W / 2;
const X1 = X0 + W;
const FLOOR_BACK = 2960; // garis belakang lantai panggung
const APRON = 3430; // tepi depan panggung
const VP = { x: AXIS, y: 1450 }; // titik hilang lantai
const f = (n) => Math.round(n * 10) / 10;

const out = [];
const add = (s) => out.push(s);

// Pseudo-acak tetap (gambar sama tiap build).
let seed = 15;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const BALLOON = [
  ['#f6a764', '#fbd0a4', '#b8652c'], // aprikot
  ['#e8879a', '#f8c4cf', '#a54459'], // mawar
  ['#d9ac45', '#f6dd94', '#93701f'], // emas
  ['#fbeedd', '#ffffff', '#c9b393'], // krem
  ['#9e2d3e', '#d8707f', '#5e1420'], // burgundy
];

add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X0} 0 ${W} ${H}">`);
add(`<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1c080c"/><stop offset="0.5" stop-color="#3a1419"/><stop offset="0.85" stop-color="#521c22"/><stop offset="1" stop-color="#3a1418"/>
  </linearGradient>
  <linearGradient id="panel" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#000" stop-opacity="0.35"/><stop offset="0.08" stop-color="#7a3036" stop-opacity="0.2"/><stop offset="0.5" stop-color="#000" stop-opacity="0"/><stop offset="0.92" stop-color="#000" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0.4"/>
  </linearGradient>
  <radialGradient id="cyc" cx="0.5" cy="0.6" r="0.62">
    <stop offset="0" stop-color="#f0b07a"/><stop offset="0.4" stop-color="#b8584e"/><stop offset="0.8" stop-color="#5a1c26"/><stop offset="1" stop-color="#3a1018"/>
  </radialGradient>
  <linearGradient id="cycEdge" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1c080c" stop-opacity="0.85"/><stop offset="0.25" stop-color="#1c080c" stop-opacity="0"/><stop offset="0.85" stop-color="#1c080c" stop-opacity="0"/><stop offset="1" stop-color="#3a1418" stop-opacity="0.7"/>
  </linearGradient>
  <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffe2a8" stop-opacity="0.5"/><stop offset="0.55" stop-color="#ffb890" stop-opacity="0.16"/><stop offset="1" stop-color="#ffb890" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffe6b8" stop-opacity="0.05"/><stop offset="0.5" stop-color="#ffe6b8" stop-opacity="0.16"/><stop offset="1" stop-color="#ffe6b8" stop-opacity="0.3"/>
  </linearGradient>
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffd8c8" stop-opacity="0"/><stop offset="0.7" stop-color="#ffd8c8" stop-opacity="0.06"/><stop offset="1" stop-color="#ffd8c8" stop-opacity="0.12"/>
  </linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4e2818"/><stop offset="0.35" stop-color="#6e3d24"/><stop offset="1" stop-color="#30180d"/>
  </linearGradient>
  <linearGradient id="floorShade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#0c0504" stop-opacity="0.8"/><stop offset="0.3" stop-color="#0c0504" stop-opacity="0"/><stop offset="0.7" stop-color="#0c0504" stop-opacity="0"/><stop offset="1" stop-color="#0c0504" stop-opacity="0.8"/>
  </linearGradient>
  <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffeac0" stop-opacity="0.6"/><stop offset="0.6" stop-color="#ffd9a0" stop-opacity="0.2"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="shadow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#000" stop-opacity="0.45"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="trim" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f3d58a"/><stop offset="0.5" stop-color="#c9a24a"/><stop offset="1" stop-color="#7a5a20"/>
  </linearGradient>
  <linearGradient id="lip" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2a130c"/><stop offset="1" stop-color="#0d0605"/>
  </linearGradient>
  <radialGradient id="foot" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff3d6" stop-opacity="0.95"/><stop offset="0.3" stop-color="#ffd890" stop-opacity="0.5"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="bulb" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fffbe8"/><stop offset="0.3" stop-color="#ffd98a" stop-opacity="0.9"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fbe3a0"/><stop offset="0.5" stop-color="#d9ac45"/><stop offset="1" stop-color="#93701f"/>
  </linearGradient>
  <linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff4ea"/><stop offset="1" stop-color="#e9cbbd"/>
  </linearGradient>
  <linearGradient id="cake" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#f3d9cf"/><stop offset="0.45" stop-color="#fff6f0"/><stop offset="1" stop-color="#e2bfb3"/>
  </linearGradient>`);
BALLOON.forEach(([base, hi, dark], i) => {
  add(`  <radialGradient id="bal${i}" cx="0.36" cy="0.32" r="0.75">
    <stop offset="0" stop-color="${hi}"/><stop offset="0.45" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/>
  </radialGradient>`);
});
add(`</defs>`);

// 1. Dinding + panel beludru.
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#wall)"/>`);
for (let x = X0; x < X1; x += 560) add(`<rect x="${x}" y="300" width="560" height="${FLOOR_BACK - 300}" fill="url(#panel)"/>`);

// 2. Layar latar keemasan + bunga aprikot samar + halo di belakang figur.
const CYC = { x: AXIS - 2000, y: 520, w: 4000, h: FLOOR_BACK - 520 };
add(`<rect x="${CYC.x}" y="${CYC.y}" width="${CYC.w}" height="${CYC.h}" rx="40" fill="url(#cyc)"/>`);
add(`<rect x="${CYC.x}" y="${CYC.y}" width="${CYC.w}" height="${CYC.h}" rx="40" fill="url(#cycEdge)"/>`);
add(`<rect x="${CYC.x - 26}" y="${CYC.y - 26}" width="${CYC.w + 52}" height="${CYC.h + 26}" rx="52" fill="none" stroke="#1c080c" stroke-width="40"/>`);
add(`<rect x="${CYC.x - 8}" y="${CYC.y - 8}" width="${CYC.w + 16}" height="${CYC.h + 8}" rx="44" fill="none" stroke="#c9a24a" stroke-opacity="0.45" stroke-width="6"/>`);
/** Bunga aprikot lima kelopak. */
const blossom = (cx, cy, r, rot, op, fill = '#ffd0dc') => {
  const petals = [];
  for (let k = 0; k < 5; k++) {
    const a = ((rot + k * 72) * Math.PI) / 180;
    const px = cx + Math.cos(a) * r * 0.55;
    const py = cy + Math.sin(a) * r * 0.55;
    petals.push(`<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(r * 0.48)}" ry="${f(r * 0.36)}" transform="rotate(${f((a * 180) / Math.PI)} ${f(px)} ${f(py)})"/>`);
  }
  return `<g fill="${fill}" fill-opacity="${op}" stroke="#ffe4ea" stroke-opacity="${op * 0.9}" stroke-width="4">${petals.join('')}<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.16)}" fill="#ffe9a8" fill-opacity="${Math.min(1, op * 2)}"/></g>`;
};
for (let i = 0; i < 30; i++) {
  const x = CYC.x + 120 + rnd() * (CYC.w - 240);
  const y = CYC.y + 160 + rnd() * (CYC.h - 760);
  if (Math.abs(x - AXIS) < 560 && y < 2400) continue;
  add(blossom(x, y, 60 + rnd() * 110, rnd() * 72, 0.07 + rnd() * 0.08));
}
add(`<ellipse cx="${AXIS}" cy="1400" rx="1200" ry="1300" fill="url(#halo)"/>`);
// Sorot utama dari atas ke figur.
add(`<polygon points="${AXIS - 160},0 ${AXIS + 160},0 ${AXIS + 760},${FLOOR_BACK + 300} ${AXIS - 760},${FLOOR_BACK + 300}" fill="url(#cone)"/>`);
add(`<rect x="${X0}" y="1500" width="${W}" height="${FLOOR_BACK - 1500}" fill="url(#haze)"/>`);

// 3. Untaian lampu hias melengkung di dinding (di luar layar).
const swag = (xa, xb, y, sag) => {
  const mx = (xa + xb) / 2;
  return { d: `M${f(xa)} ${f(y)} Q${f(mx)} ${f(y + sag * 2)} ${f(xb)} ${f(y)}`, at: (t) => ({ x: xa + (xb - xa) * t, y: y + sag * 4 * t * (1 - t) }) };
};
for (const side of [-1, 1]) {
  for (let k = 0; k < 4; k++) {
    const xa = AXIS + side * (2150 + k * 900);
    const xb = xa + side * 900;
    for (const y of [700, 1250]) {
      const s = swag(Math.min(xa, xb), Math.max(xa, xb), y, 130);
      add(`<path d="${s.d}" fill="none" stroke="#2a1410" stroke-width="5"/>`);
      for (let j = 1; j < 9; j++) {
        const p = s.at(j / 9);
        add(`<circle cx="${f(p.x)}" cy="${f(p.y + 14)}" r="46" fill="url(#bulb)"/><circle cx="${f(p.x)}" cy="${f(p.y + 14)}" r="9" fill="#fff6d8"/>`);
      }
    }
  }
}

// 4. Untaian bintang + bendera kecil melintang di atas (berulang ke tepi).
const STAR = (cx, cy, r, fill) => {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    pts.push(`${f(cx + Math.cos(a) * rr)},${f(cy + Math.sin(a) * rr)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="#7a5a20" stroke-width="3"/>`;
};
const FLAG = ['#e8879a', '#d9ac45', '#f6a764', '#9e2d3e', '#fbeedd'];
const SPAN = 1300;
for (let xa = AXIS - Math.ceil((AXIS - X0) / SPAN) * SPAN; xa < X1; xa += SPAN) {
  // Bendera segitiga (lebih tinggi).
  const s1 = swag(xa, xa + SPAN, 150, 110);
  add(`<path d="${s1.d}" fill="none" stroke="#c9a24a" stroke-width="6"/>`);
  for (let j = 0; j < 9; j++) {
    const p = s1.at((j + 0.5) / 9);
    const c = FLAG[(((j + Math.round(xa / SPAN)) % FLAG.length) + FLAG.length) % FLAG.length];
    add(`<polygon points="${f(p.x - 52)},${f(p.y)} ${f(p.x + 52)},${f(p.y)} ${f(p.x)},${f(p.y + 120)}" fill="${c}" stroke="#00000033" stroke-width="3"/>`);
  }
  // Bintang dan bulatan (lebih rendah).
  const s2 = swag(xa + SPAN / 2, xa + SPAN * 1.5, 420, 120);
  add(`<path d="${s2.d}" fill="none" stroke="#c9a24a" stroke-opacity="0.8" stroke-width="5"/>`);
  for (let j = 0; j < 10; j++) {
    const p = s2.at((j + 0.5) / 10);
    add(j % 2 ? `<circle cx="${f(p.x)}" cy="${f(p.y + 30)}" r="26" fill="#f6a764" stroke="#b8652c" stroke-width="3"/>` : STAR(p.x, p.y + 34, 46, 'url(#gold)'));
  }
}

// 5. Benda di lantai: papan bunga, meja kue, kado, gugus balon.
const props = [];
const front = [];
/** Satu balon dengan tali. */
const balloon = (x, y, r, ci, stringTo) => {
  const g = [];
  g.push(`<path d="M${f(x)} ${f(y + r * 1.15)} C${f(x - 40)} ${f(y + r * 2)} ${f(x + 50)} ${f((y + stringTo) / 2)} ${f(x + (rnd() - 0.5) * 60)} ${f(stringTo)}" fill="none" stroke="#f3e0c0" stroke-opacity="0.7" stroke-width="4"/>`);
  g.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r * 1.18)}" fill="url(#bal${ci})"/>`);
  g.push(`<path d="M${f(x - 18)} ${f(y + r * 1.22)} l18 -26 l18 26 z" fill="url(#bal${ci})"/>`);
  g.push(`<ellipse cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.45)}" rx="${f(r * 0.18)}" ry="${f(r * 0.3)}" fill="#fff" fill-opacity="0.45" transform="rotate(-25 ${f(x - r * 0.35)} ${f(y - r * 0.45)})"/>`);
  return g.join('');
};
const cluster = (cx, topY, n, anchorY) => {
  const items = [];
  for (let k = 0; k < n; k++) {
    const x = cx + (rnd() - 0.5) * 520;
    const y = topY + rnd() * 700 + (k % 3) * 120;
    items.push([y, balloon(x, y, 120 + rnd() * 60, Math.floor(rnd() * BALLOON.length), anchorY)]);
  }
  items.sort((a, b) => a[0] - b[0]);
  // Pemberat di lantai.
  return items.map((i) => i[1]).join('') + `<path d="M${cx - 60} ${anchorY} h120 l-20 ${FLOOR_BACK + 120 - anchorY} h-80 z" fill="url(#gold)" opacity="0"/><ellipse cx="${cx}" cy="${anchorY + 6}" rx="70" ry="22" fill="#2a130c"/><path d="M${cx - 50} ${anchorY} q50 -70 100 0 z" fill="url(#gold)"/>`;
};
/** Papan bunga (hanakan) bertiang tiga. */
const hanakan = (cx, cy, r, footY) => {
  const g = [];
  g.push(`<ellipse cx="${cx}" cy="${footY + 10}" rx="${r * 1.1}" ry="40" fill="url(#shadow)"/>`);
  g.push(`<path d="M${cx} ${cy} L${cx - r * 0.75} ${footY} M${cx} ${cy} L${cx + r * 0.75} ${footY} M${cx} ${cy} L${cx} ${footY}" stroke="url(#gold)" stroke-width="18" stroke-linecap="round"/>`);
  // Pita panjang.
  g.push(`<path d="M${cx - 60} ${cy + r * 0.6} l-50 ${r * 1.5} l50 -40 l30 50 z" fill="#9e2d3e"/><path d="M${cx + 60} ${cy + r * 0.6} l50 ${r * 1.5} l-50 -40 l-30 50 z" fill="#c4485c"/>`);
  const COL = ['#fbeedd', '#f6a764', '#e8879a', '#9e2d3e', '#fff8f0', '#f3c46a'];
  const n = 22;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    g.push(blossom(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 120, rnd() * 72, 1, COL[k % COL.length]));
  }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + 0.2;
    g.push(blossom(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, 90, rnd() * 72, 1, COL[(k + 2) % COL.length]));
  }
  g.push(`<circle cx="${cx}" cy="${cy}" r="${r * 0.4}" fill="#fff6ea" stroke="url(#gold)" stroke-width="16"/>`);
  g.push(STAR(cx, cy, r * 0.26, 'url(#gold)'));
  return g.join('');
};
/** Meja dengan kue bertingkat. */
const cakeTable = (cx, footY) => {
  const g = [];
  const tw = 620;
  const top = footY - 560;
  g.push(`<ellipse cx="${cx}" cy="${footY + 10}" rx="${tw * 0.7}" ry="50" fill="url(#shadow)"/>`);
  g.push(`<path d="M${cx - tw / 2} ${top} h${tw} l40 560 h${-tw - 80} z" fill="url(#cloth)"/>`);
  for (let k = 0; k < 7; k++) g.push(`<path d="M${cx - tw / 2 - 30 + k * ((tw + 60) / 6)} ${top + 40} q${(tw + 60) / 12} 90 ${(tw + 60) / 6} 0" fill="none" stroke="#e8879a" stroke-width="10"/>`);
  g.push(`<rect x="${cx - tw / 2 - 10}" y="${top - 16}" width="${tw + 20}" height="26" rx="10" fill="#f8e6da"/>`);
  // Tiga tingkat kue.
  const tiers = [
    [420, 230],
    [310, 200],
    [200, 170],
  ];
  let y = top - 16;
  tiers.forEach(([w, h], i) => {
    y -= h;
    g.push(`<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="18" fill="url(#cake)"/>`);
    g.push(`<path d="M${cx - w / 2} ${y + 26} ${Array.from({ length: 8 }, (_, k) => `q${w / 16} 50 ${w / 8} 0`).join(' ')}" fill="none" stroke="${i === 1 ? '#f6a764' : '#e8879a'}" stroke-width="16" stroke-linecap="round"/>`);
    g.push(`<rect x="${cx - w / 2}" y="${y + h - 22}" width="${w}" height="22" rx="8" fill="#d9ac45" opacity="0.7"/>`);
  });
  // Lilin dan nyala.
  for (const dx of [-60, 0, 60]) {
    g.push(`<rect x="${cx + dx - 10}" y="${y - 110}" width="20" height="110" rx="6" fill="#fbeedd" stroke="#e8879a" stroke-width="4"/>`);
    g.push(`<circle cx="${cx + dx}" cy="${y - 140}" r="60" fill="url(#bulb)"/><ellipse cx="${cx + dx}" cy="${y - 136}" rx="12" ry="24" fill="#fff4c0"/>`);
  }
  g.push(blossom(cx - 120, y + 10, 70, 10, 1, '#e8879a'), blossom(cx + 110, y + 20, 60, 40, 1, '#f6a764'));
  return g.join('');
};
/** Tumpukan kado. */
const gifts = (cx, footY) => {
  const g = [`<ellipse cx="${cx}" cy="${footY + 8}" rx="330" ry="44" fill="url(#shadow)"/>`];
  const boxes = [
    [-150, 300, 260, '#e8879a', '#d9ac45'],
    [140, 260, 220, '#d9ac45', '#9e2d3e'],
    [-40, 200, 190, '#fbeedd', '#e8879a', 1],
  ];
  for (const [dx, w, h, c, rib, stack] of boxes) {
    const by = stack ? footY - 260 - h : footY - h;
    const x = cx + dx - w / 2;
    g.push(`<rect x="${x}" y="${by}" width="${w}" height="${h}" rx="10" fill="${c}" stroke="#00000033" stroke-width="4"/>`);
    g.push(`<rect x="${x - 10}" y="${by}" width="${w + 20}" height="${h * 0.22}" rx="8" fill="${c}" stroke="#00000033" stroke-width="4"/>`);
    g.push(`<rect x="${cx + dx - 18}" y="${by}" width="36" height="${h}" fill="${rib}"/>`);
    g.push(`<path d="M${cx + dx} ${by} c-80 -90 -140 -10 0 0 c80 -90 140 -10 0 0" fill="none" stroke="${rib}" stroke-width="18"/>`);
  }
  return g.join('');
};
// Penempatan: simetris kira-kira, berulang ke tepi.
for (const side of [-1, 1]) {
  props.push(cluster(AXIS + side * 1400, 720, 7, FLOOR_BACK + 40));
  props.push(hanakan(AXIS + side * 1080, 2000, 300, FLOOR_BACK + 220));
  props.push(cakeTable(AXIS + side * 2000, FLOOR_BACK + 160));
  props.push(cluster(AXIS + side * 2650, 600, 8, FLOOR_BACK + 60));
  props.push(hanakan(AXIS + side * 3300, 1900, 320, FLOOR_BACK + 240));
  props.push(gifts(AXIS + side * 3950, FLOOR_BACK + 220));
  props.push(cluster(AXIS + side * 4600, 650, 8, FLOOR_BACK + 60));
  props.push(hanakan(AXIS + side * 5250, 1950, 300, FLOOR_BACK + 230));
}

// 6. Lantai kayu berperspektif.
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#floor)"/>`);
const planks = [];
const PLANK = 240;
for (let xf = AXIS - Math.ceil((AXIS - X0) / PLANK) * PLANK; xf <= X1; xf += PLANK) {
  const t = (APRON - FLOOR_BACK) / (APRON - VP.y);
  const xb = xf + (VP.x - xf) * t;
  planks.push(`M${f(xf)} ${APRON} L${f(xb)} ${FLOOR_BACK}`);
}
add(`<path d="${planks.join(' ')}" stroke="#140906" stroke-opacity="0.45" stroke-width="5" fill="none"/>`);
for (let k = 1; k < 8; k++) {
  const y = FLOOR_BACK + (APRON - FLOOR_BACK) * Math.pow(k / 8, 1.6);
  add(`<rect x="${X0}" y="${f(y)}" width="${W}" height="3" fill="#140906" fill-opacity="0.22"/>`);
}
add(`<rect x="${X0}" y="${FLOOR_BACK - 4}" width="${W}" height="10" fill="#ffcf9a" fill-opacity="0.2"/>`);
add(`<ellipse cx="${AXIS}" cy="3300" rx="720" ry="105" fill="url(#pool)"/>`);
add(props.join(''));
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#floorShade)" opacity="0.7"/>`);

// 7. Konfeti beterbangan (tidak di wajah figur).
const CONF = ['#f6dd94', '#f8c4cf', '#fbd0a4', '#fff6e0', '#e8879a'];
for (let i = 0; i < 520; i++) {
  const x = X0 + rnd() * W;
  const y = 380 + rnd() * (FLOOR_BACK - 300);
  if (Math.abs(x - AXIS) < 420 && y > 500 && y < 3300) continue;
  const c = CONF[Math.floor(rnd() * CONF.length)];
  front.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(10 + rnd() * 16)}" height="${f(24 + rnd() * 20)}" rx="3" fill="${c}" fill-opacity="${f(0.45 + rnd() * 0.45)}" transform="rotate(${f(rnd() * 180)} ${f(x)} ${f(y)})"/>`);
}
add(front.join(''));

// 8. Tepi panggung: trim emas, bibir gelap, lampu kaki.
add(`<rect x="${X0}" y="${APRON}" width="${W}" height="18" fill="url(#trim)"/>`);
add(`<rect x="${X0}" y="${APRON + 18}" width="${W}" height="${H - APRON - 18}" fill="url(#lip)"/>`);
for (let x = AXIS - Math.ceil((AXIS - X0) / 330) * 330 + 165; x < X1; x += 330) {
  add(`<ellipse cx="${x}" cy="${APRON + 2}" rx="120" ry="34" fill="url(#foot)"/>`);
  add(`<rect x="${x - 26}" y="${APRON + 18}" width="52" height="14" rx="5" fill="#1a0d08"/>`);
}

add(`</svg>`);

const file = resolve(ROOT, 'assets/lemari/wide/bg_seitansai.svg');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${out.join('\n')}\n`);
console.log(`Wrote ${file} (${W}×${H}, ${(out.join('').length / 1024).toFixed(0)} KB)`);
