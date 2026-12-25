#!/usr/bin/env node
/** Kelas Sore: papan tulis bergambar kapur, jendela senja, tirai tertiup, meja kayu, cahaya miring di lantai. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('kelas-sore', 127);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, grup, awan, kotak } = g;
const LANTAI = 2980;
lin('dinding', [[0, '#f6dfc0'], [1, '#eec79e']]);
lin('panel', [[0, '#b9845a'], [1, '#94623e']]);
lin('lantai', [[0, '#c98e5e'], [1, '#93603c']]);
lin('papan', [[0, '#3d6a56'], [1, '#2f5445']]);
lin('langit', [[0, '#8a8fd0'], [0.45, '#f2a08a'], [1, '#ffdc94']]);
lin('tirai', [[0, '#fffaf0', 0.96], [1, '#ffe2bc', 0.9]]);
rad('surya', [[0, '#fff6cf', 1], [0.25, '#ffe09a', 0.7], [1, '#ffc87a', 0]]);
rad('hangat', [[0, '#fff0c8', 0.6], [1, '#fff0c8', 0]]);
lin('kayu', [[0, '#e0ab74'], [1, '#bd824e']]);
kabur('luar', 8); kabur('kapur', 1.6); kabur('sinar', 26);
add(penuh(0, LANTAI, 'url(#dinding)'), penuh(0, 150, '#e6c298'), penuh(150, 14, '#c99a6a'));
// Jendela senja di kiri dan kanan papan.
const jendela = (x, w, sisi) => { const id = `j${Math.round(x)}`.replace('-', 'n'); def(`<clipPath id="${id}"><rect x="${x}" y="560" width="${w}" height="1560"/></clipPath>`); const j = [kotak(x, 560, w, 1560, 'url(#langit)'), lonjong(x + w * 0.5, 1640, 900, 900, 'url(#surya)'), `<circle cx="${x + w * 0.5}" cy="1640" r="120" fill="#fff8dc"/>`, awan(x + w * 0.25, 1040, 100, '#ffd2b8', 'opacity="0.85"'), awan(x + w * 0.8, 1300, 80, '#ffc0a4', 'opacity="0.8"')]; for (let i = 0; i < 9; i++) j.push(kotak(x + (i * w) / 8 - 90, 1800 + ((i * 7) % 4) * 50, w / 8 + 30, 400, i % 2 ? '#9a6a86' : '#84587a')); for (let i = 0; i < 9; i++) j.push(lonjong(x + rnd(0, w), rnd(2050, 2120), rnd(110, 200), rnd(90, 140), '#6a4a66')); add(grup(`clip-path="url(#${id})"`, grup('filter="url(#luar)"', ...j))); add(kotak(x, 560, w, 1560, 'none', 'stroke="#fff6e6" stroke-width="44"')); const n = Math.max(2, Math.round(w / 560)); for (let k = 1; k < n; k++) add(kotak(x + (k * w) / n - 14, 560, 28, 1560, '#fff6e6')); add(kotak(x, 1050, w, 24, '#fff6e6'), kotak(x - 60, 2110, w + 120, 56, '#fffaf0', 'rx="10"'));
  // tirai
  for (const a of sisi) { const tx = a < 0 ? x - 50 : x + w + 50; const d = -a; add(bentuk(`M${tx} 480 H${tx + d * 420} Q${tx + d * 380} 1100 ${tx + d * 300} 1500 Q${tx + d * 330} 1900 ${tx + d * 460} 2260 Q${tx + d * 220} 2320 ${tx} 2280 Z`, 'url(#tirai)')); for (let k = 1; k < 5; k++) add(garis(`M${tx + d * k * 84} 490 Q${tx + d * k * 74} 1200 ${tx + d * k * 60} 1500 Q${tx + d * k * 66} 1900 ${tx + d * k * 90} 2270`, '#eecb9c', 9, 'opacity="0.7"')); } add(kotak(x - 110, 452, w + 220, 40, '#b9845a', 'rx="18"')); };
jendela(AXIS - 3050, 1650, [-1, 1]); jendela(AXIS + 1400, 1650, [-1, 1]); jendela(AXIS - 5600, 1900, [1]); jendela(AXIS + 3700, 1900, [-1]);
// Papan tulis bergambar kapur.
const P = { x: AXIS - 1060, y: 720, w: 2120, h: 1200 };
add(kotak(P.x - 50, P.y - 50, P.w + 100, P.h + 100, '#a8703f', 'rx="20"'), kotak(P.x, P.y, P.w, P.h, 'url(#papan)', 'rx="8"'));
for (let i = 0; i < 14; i++) add(lonjong(P.x + rnd(200, P.w - 200), P.y + rnd(160, P.h - 160), rnd(160, 340), rnd(40, 100), '#ffffff', 'opacity="0.035"'));
const K = (d, c = '#fdfaf0', w = 11) => garis(d, c, w, 'opacity="0.9" filter="url(#kapur)"');
const L = P.x + 330; const T = P.y + 330;
for (let k = 0; k < 5; k++) add(`<ellipse cx="${L}" cy="${T - 88}" rx="50" ry="70" fill="none" stroke="#ffc0cc" stroke-width="11" opacity="0.9" transform="rotate(${k * 72} ${L} ${T})"/>`);
add(`<circle cx="${L}" cy="${T}" r="34" fill="none" stroke="#ffe79a" stroke-width="11"/>`, K(`M${L} ${T + 150} Q${L + 30} ${T + 330} ${L - 10} ${T + 520} M${L + 14} ${T + 330} q 100 -90 170 -20 q -70 80 -170 20`, '#b9ecc0'));
const M = P.x + P.w - 340;
add(K(`M${M - 150} ${T + 40} q -50 -120 60 -130 q 40 -100 140 -40 q 110 -20 90 90 q 70 100 -50 100 h -190 q -70 0 -50 -20`), K(`M${M - 90} ${T + 150} l -24 70 M${M} ${T + 150} l -24 70 M${M + 90} ${T + 150} l -24 70`, '#a9dcf7'), K(`M${M - 150} ${T + 560} L${M} ${T + 330} L${M + 150} ${T + 560} Z M${M - 60} ${T + 560} v -90 h 120 v 90`, '#ffe79a'));
for (const [x, y, c] of [[P.x + 640, P.y + 200, '#ffe79a'], [P.x + P.w - 680, P.y + 260, '#ffc0cc'], [P.x + 620, P.y + 960, '#a9dcf7'], [P.x + P.w - 640, P.y + 940, '#b9ecc0']]) add(`<path d="${Array.from({ length: 11 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 24 : 54; return `${i ? 'L' : 'M'}${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}`; }).join(' ')}" fill="none" stroke="${c}" stroke-width="10" stroke-linejoin="round" opacity="0.9"/>`);
add(kotak(P.x + 60, P.y + P.h + 34, P.w - 120, 34, '#8a5a34', 'rx="10"'), kotak(P.x + 160, P.y + P.h + 14, 150, 24, '#4a5a72', 'rx="8"'), kotak(P.x + 380, P.y + P.h + 20, 80, 14, '#ffffff', 'rx="7"'), kotak(P.x + 480, P.y + P.h + 20, 60, 14, '#ffc0cc', 'rx="7"'), kotak(P.x + P.w - 420, P.y + P.h + 20, 80, 14, '#ffe79a', 'rx="7"'));
// Jam di atas papan, hiasan kertas.
add(`<circle cx="${AXIS + 760}" cy="420" r="150" fill="#6a4630"/><circle cx="${AXIS + 760}" cy="420" r="124" fill="#fffaf0"/>`, Array.from({ length: 12 }, (_, k) => kotak(AXIS + 755, 306, 10, k % 3 ? 18 : 30, '#6a4630', `transform="rotate(${k * 30} ${AXIS + 760} 420)"`)).join(''), garis(`M${AXIS + 760} 420 L${AXIS + 794} 490 M${AXIS + 760} 420 L${AXIS + 760} 324`, '#a83a3a', 12));
for (const [a, b] of [[-1060, -300], [-2900, -1500], [1500, 2900]]) for (let k = 0; k < Math.round((b - a) / 150); k++) add(bentuk(`M${AXIS + a + k * 150} 300 h 130 l -65 130 Z`, ['#f29a9a', '#ffd27a', '#a9d6c0', '#b9b4ea'][k % 4]));
// Panel kayu bawah dan lantai papan.
add(penuh(2300, LANTAI - 2300, 'url(#panel)'), penuh(2280, 34, '#dba877')); for (let x = X0; x < X1; x += 150) add(kotak(x, 2314, 7, LANTAI - 2314, '#7a4e30', 'opacity="0.5"'));
add(penuh(LANTAI - 50, 50, '#7a4e30'), penuh(LANTAI, H - LANTAI, 'url(#lantai)'));
for (let i = -40; i <= 40; i++) add(garis(`M${AXIS + i * 170} ${LANTAI} L${AXIS + i * 262} ${H}`, '#7a4a2c', 6, 'opacity="0.45"'));
for (const [d, s] of [[-2450, 1], [-1700, 1], [1650, -1], [2400, -1], [-4900, 1], [4600, -1]]) add(bentuk(`M${AXIS + d} ${LANTAI + 20} h 500 l ${s * 420} 460 h -720 Z`, '#ffe6a4', 'opacity="0.42" filter="url(#sinar)"'));
// Meja dan kursi murid: baris jauh dan dekat.
const meja = (x, y, s, isi) => { const j = [lonjong(0, 6, 420, 34, '#5a3520', 'opacity="0.35"')]; j.push(garis('M-270 0 V-560 M270 0 V-560 M-230 -14 V-540 M310 -14 V-540', '#8c9098', 24), kotak(-330, -640, 680, 60, 'url(#kayu)', 'rx="16"'), kotak(-300, -580, 620, 130, '#a87444', 'rx="10"'), kotak(-210, -260, 420, 40, '#c9925c', 'rx="14"'), garis('M-180 -230 V0 M180 -230 V0', '#7c8088', 22)); if (isi % 3 === 0) j.push(kotak(-220, -684, 230, 44, '#e8707a', 'rx="8"'), kotak(-206, -720, 210, 38, '#7fb0d8', 'rx="8"'), kotak(90, -700, 26, 60, '#ffd05a'), kotak(126, -712, 26, 72, '#8fc49d')); else if (isi % 3 === 1) j.push(bentuk('M-160 -640 L-20 -662 L120 -640 L120 -656 L-20 -680 L-160 -656 Z', '#fffaf0'), kotak(190, -740, 70, 100, '#9fd2e6', 'rx="16"'), garis('M210 -742 q -20 -90 -40 -120 M226 -742 q 6 -90 30 -130', '#6fa566', 9), `<circle cx="168" cy="-872" r="30" fill="#ffc2cf"/><circle cx="260" cy="-882" r="30" fill="#ffe08a"/>`); else j.push(kotak(-120, -690, 200, 50, '#b9b4ea', 'rx="20"'), `<circle cx="180" cy="-676" r="34" fill="#e8424f"/>`, garis('M180 -706 q 4 -24 18 -30', '#6fa566', 9)); add(`<g transform="translate(${x} ${y}) scale(${s})">${j.join('')}</g>`); };
[-1180, 1180, -1900, 1900, -2650, 2650, -3400, 3400, -4150, 4150, -4900, 4900].forEach((d, i) => meja(AXIS + d, 3130, 0.8, i));
[-1480, 1520, -2520, 2560, -3560, 3600, -4600, 4640].forEach((d, i) => meja(AXIS + d, 3420, 1.16, i + 1));
for (const d of [-1, 1]) add(bentuk(`M${AXIS + d * 2300} 600 L${AXIS + d * 1500} 600 L${AXIS + d * 200} ${H} L${AXIS + d * 1500} ${H} Z`, '#ffeab4', 'opacity="0.16" filter="url(#sinar)"'));
add(lonjong(AXIS, 1500, 1200, 1500, 'url(#hangat)', 'opacity="0.55"'));
g.bayangKaki('#4a2a18', 0.42);
g.simpan();
