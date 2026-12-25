#!/usr/bin/env node
/** Manazashi Sayonara: halte kecil di sore yang hujan, jalan basah, dan bus yang sudah menjauh. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { lampu } from './alat/benda.mjs';

const g = kanvas('halte-hujan', 139);
const { add, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, grup, kotak } = g;
const JALAN = 2700; const TROTOAR = 3080;
lin('langit', [[0, '#6b6a9c'], [0.5, '#a58bb4'], [1, '#e8b8b4']]);
lin('aspal', [[0, '#6d6a8c'], [1, '#4b4a6c']]);
lin('trotoar', [[0, '#b9aabf'], [1, '#86799a']]);
lin('awanM', [[0, '#b3a5cc'], [1, '#7f7aa8']]);
lin('kaca', [[0, '#e4eefc', 0.55], [1, '#c4d2ee', 0.3]]);
rad('cahaya', [[0, '#fff0c4', 0.95], [0.25, '#ffd98c', 0.42], [1, '#ffd98c', 0]]);
rad('merah', [[0, '#ff7a7a', 0.8], [1, '#ff7a7a', 0]]);
kabur('tipis', 7);
add(penuh(0, 2750, 'url(#langit)'));
for (let i = 0; i < 18; i++) add(g.awan(X0 + i * 650 + rnd(-140, 140), rnd(220, 640), rnd(210, 310), 'url(#awanM)', 'opacity="0.8" filter="url(#tipis)"'));
// Deretan toko sore hari.
const C = [['#c98f96', '#a56f7c'], ['#d9b08c', '#b58a6c'], ['#8f9cc4', '#6f7ba6'], ['#b9a0c9', '#957caa'], ['#9ab8b4', '#769692']];
for (let x = X0 - 100, k = 0; x < X1; k++) { const w = rnd(620, 860); const t = rnd(1150, 1650); const [c, d] = C[k % 5]; const y = JALAN - t; const j = [kotak(x, y, w, t, c), kotak(x - 16, y - 40, w + 32, 50, d)]; for (let b = y + 100; b < JALAN - 780; b += 330) for (let a = 0; a < 3; a++) j.push(kotak(x + w * (0.1 + a * 0.3), b, w * 0.2, 200, rnd() < 0.6 ? '#ffe3a4' : '#6d6a94', 'rx="10" stroke="#fff4e4" stroke-width="12"')); j.push(kotak(x + 50, JALAN - 500, w * 0.55, 380, '#ffe3a4', 'rx="12" stroke="#fff4e4" stroke-width="16"'), kotak(x + w * 0.7, JALAN - 520, w * 0.22, 520, d, 'rx="12"')); const n = 8; for (let a = 0; a < n; a++) j.push(bentuk(`M${f(x + (a * w) / n)} ${JALAN - 680} h${f(w / n)} v120 q${f(-w / n / 2)} 54 ${f(-w / n)} 0 Z`, a % 2 ? '#fff4e4' : d)); add(grup('filter="url(#tipis)"', ...j)); x += w + 16; }
add(penuh(JALAN - 40, 60, '#8d7f9e'), penuh(JALAN, 400, 'url(#aspal)'));
for (let x = X0; x < X1; x += 520) add(kotak(x, 2880, 280, 22, '#e6dcea', 'rx="8" opacity="0.8"'));
// Pantulan jendela di aspal basah.
for (let i = 0; i < 90; i++) { const x = rnd(X0, X1); add(kotak(x, rnd(2720, 2860), rnd(20, 60), rnd(60, 190), i % 3 ? '#ffdca0' : '#ffb8b0', `opacity="${f(rnd(0.12, 0.34))}" rx="16" filter="url(#tipis)"`)); }
// Bus yang menjauh (kanan).
const bus = (x) => add(`<g transform="translate(${x} 2900)">${lonjong(560, 10, 700, 40, '#33325a', 'opacity="0.5"')}<rect x="0" y="-820" width="1150" height="740" rx="80" fill="#fff4e4"/><rect x="0" y="-370" width="1150" height="190" fill="#5f8fc0"/><rect x="60" y="-740" width="1030" height="300" rx="34" fill="#54638f"/>${[0, 1, 2, 3].map((k) => `<rect x="${90 + k * 250}" y="-715" width="220" height="250" rx="22" fill="#ffe8b0"/>`).join('')}<rect x="-14" y="-300" width="34" height="80" rx="12" fill="#e8404a"/><circle cx="260" cy="-60" r="100" fill="#33325a"/><circle cx="260" cy="-60" r="44" fill="#a9a6c4"/><circle cx="890" cy="-60" r="100" fill="#33325a"/><circle cx="890" cy="-60" r="44" fill="#a9a6c4"/></g>`, lonjong(x, 2640, 210, 170, 'url(#merah)'));
bus(AXIS + 2300); bus(AXIS - 4700);
add(penuh(TROTOAR - 26, 50, '#dccfe0'), penuh(TROTOAR, H - TROTOAR, 'url(#trotoar)'));
for (const y of [3190, 3320]) add(penuh(y, 5, '#6f6388', 'opacity="0.5"'));
for (let i = -30; i <= 30; i++) add(garis(`M${AXIS + i * 220} ${TROTOAR + 24} L${AXIS + i * 290} ${H}`, '#6f6388', 5, 'opacity="0.4"'));
for (const [d, y, r] of [[-640, 3420, 320], [780, 3330, 360], [-2100, 3400, 460], [2300, 3400, 480], [-3700, 3300, 460], [3900, 3300, 460]]) add(lonjong(AXIS + d, y, r, r * 0.12, '#d5cbe8', 'opacity="0.75"'), garis(`M${AXIS + d - r * 0.35} ${y} a ${r * 0.24} ${r * 0.034} 0 1 0 ${r * 0.48} 0 a ${r * 0.24} ${r * 0.034} 0 1 0 ${-r * 0.48} 0`, '#ffffff', 4, 'opacity="0.8"'));
// Halte: atap, kaca, bangku berpayung (kiri).
const halte = (x) => add(lonjong(x + 560, 3200, 700, 40, '#4b4a6c', 'opacity="0.4"'), kotak(x + 40, 1860, 1040, 1080, 'url(#kaca)'), bentuk(`M${x + 200} 2930 L${x + 470} 1870 H${x + 620} L${x + 350} 2930 Z`, '#ffffff', 'opacity="0.25"'), ...[30, 540, 1060].map((d) => kotak(x + d, 1800, 34, 1390, '#4a5c8c', 'rx="10"')), kotak(x - 70, 1720, 1270, 96, '#4a6ca4', 'rx="40"'), kotak(x - 70, 1790, 1270, 24, '#38528a', 'rx="12"'), kotak(x + 130, 2790, 860, 54, '#c98d64', 'rx="20"'), garis(`M${x + 240} 2840 V3180 M${x + 880} 2840 V3180`, '#4a5c8c', 26), lonjong(x + 560, 1880, 520, 200, 'url(#cahaya)', 'opacity="0.8"'), kotak(x + 340, 1814, 440, 22, '#fff6d8', 'rx="10"'));
halte(AXIS - 1860); halte(AXIS + 4100);
add(garis(`M${AXIS - 1010} 2780 L${AXIS - 960} 2390 q 6 -46 40 -40 q 30 8 24 44`, '#f0e2c4', 17), bentuk(`M${AXIS - 1040} 2786 L${AXIS - 985} 2470 L${AXIS - 930} 2482 L${AXIS - 990} 2790 Z`, '#e8707f'));
// Papan halte bergambar bus.
const papan = (x) => add(lonjong(x, 3210, 90, 16, '#4b4a6c', 'opacity="0.4"'), kotak(x - 13, 1700, 26, 1500, '#4a5c8c', 'rx="8"'), `<circle cx="${x}" cy="1640" r="168" fill="#fff8ec" stroke="#4a6ca4" stroke-width="28"/>`, kotak(x - 84, 1560, 168, 130, '#4a6ca4', 'rx="24"'), kotak(x - 64, 1580, 128, 54, '#fff8ec', 'rx="8"'), `<circle cx="${x - 46}" cy="1698" r="20" fill="#4a6ca4"/><circle cx="${x + 46}" cy="1698" r="20" fill="#4a6ca4"/>`, kotak(x - 110, 1900, 220, 320, '#fff8ec', 'rx="14" stroke="#4a6ca4" stroke-width="12"'), ...[0, 1, 2, 3, 4].map((k) => kotak(x - 80, 1940 + k * 52, k % 2 ? 110 : 160, 16, '#b9aacb', 'rx="8"')));
papan(AXIS + 730); papan(AXIS - 2700);
add(lampu(g, AXIS + 1420, 3180, 1500, '#4a5078', 'cahaya'), lampu(g, AXIS - 3300, 3180, 1500, '#4a5078', 'cahaya'), lampu(g, AXIS + 3650, 3180, 1500, '#4a5078', 'cahaya'));
for (let i = 0; i < 250; i++) { const x = rnd(X0, X1); const y = rnd(0, 3200); const l = rnd(70, 170); add(garis(`M${f(x)} ${f(y)} l ${f(-l * 0.08)} ${f(l)}`, '#f3ecff', 4, `opacity="${f(rnd(0.16, 0.42))}"`)); }
rad('halo', [[0, '#fff0ec', 0.45], [1, '#fff0ec', 0]]); add(lonjong(AXIS, 1500, 950, 1500, 'url(#halo)'));
g.bayangKaki('#352f55', 0.5);
g.simpan();
