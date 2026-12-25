#!/usr/bin/env node
/** Kinjirareta Futari: danau sunyi di waktu fajar, dermaga kayu, dan satu perahu untuk berdua. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { rumput } from './alat/benda.mjs';

const g = kanvas('danau-sunyi', 149);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, grup, bukit, kotak, pakai } = g;
const AIR = 2180;
lin('langit', [[0, '#2f3f78'], [0.4, '#7276b4'], [0.75, '#d7a4c4'], [1, '#ffd9c0']]);
lin('air', [[0, '#f3c4c4'], [0.2, '#a898cc'], [0.6, '#5a6cac'], [1, '#34477f']]);
lin('kayu', [[0, '#c49a7c'], [1, '#8a6250']]);
rad('bulanG', [[0, '#fffaf0', 0.8], [0.4, '#ffe6ee', 0.3], [1, '#ffe6ee', 0]]);
rad('cahaya', [[0, '#fff0c4', 0.95], [0.25, '#ffd98c', 0.42], [1, '#ffd98c', 0]]);
lin('kabut', [[0, '#fff0f4', 0], [0.5, '#fff0f4', 0.6], [1, '#fff0f4', 0]]);
kabur('jauh', 12); kabur('tebal', 26);
add(penuh(0, AIR + 10, 'url(#langit)'));
for (let i = 0; i < 180; i++) add(lonjong(rnd(X0, X1), rnd(0, 1150), rnd(2, 6), rnd(2, 6), '#fff6fb', `opacity="${f(rnd(0.25, 0.9))}"`));
const BX = AXIS + 760;
add(lonjong(BX, 720, 900, 900, 'url(#bulanG)'), `<circle cx="${BX}" cy="720" r="190" fill="#fffaf2"/><circle cx="${BX - 60}" cy="690" r="34" fill="#f0dfe6"/><circle cx="${BX + 60}" cy="780" r="46" fill="#f0dfe6"/><circle cx="${BX + 40}" cy="640" r="20" fill="#f0dfe6"/>`);
const gunung = (y, t, n, c, c2) => { const j = []; for (let i = -1; i <= n; i++) { const x = X0 + (i * (X1 - X0)) / n + rnd(-160, 160); const h = t * rnd(0.7, 1.15); const w = h * 1.5; j.push(bentuk(`M${f(x - w)} ${y} Q${f(x - w * 0.35)} ${f(y - h * 0.5)} ${f(x)} ${f(y - h)} Q${f(x + w * 0.35)} ${f(y - h * 0.5)} ${f(x + w)} ${y} Z`, c)); if (c2) j.push(bentuk(`M${f(x - w * 0.16)} ${f(y - h * 0.77)} Q${f(x - w * 0.06)} ${f(y - h * 0.9)} ${f(x)} ${f(y - h)} Q${f(x + w * 0.07)} ${f(y - h * 0.9)} ${f(x + w * 0.17)} ${f(y - h * 0.76)} L${f(x + w * 0.07)} ${f(y - h * 0.81)} L${f(x)} ${f(y - h * 0.73)} L${f(x - w * 0.08)} ${f(y - h * 0.82)} Z`, c2)); } add(grup('filter="url(#jauh)"', ...j)); };
gunung(AIR, 950, 8, '#8f8cc0', '#fbeaf2'); gunung(AIR, 560, 11, '#7274ae');
for (let i = 0; i < 130; i++) { const x = X0 + i * 88 + rnd(-30, 30); const t = rnd(130, 330); add(bentuk(`M${f(x - t * 0.24)} ${AIR + 6} L${f(x)} ${f(AIR - t)} L${f(x + t * 0.24)} ${AIR + 6} Z`, i % 3 ? '#4a5590' : '#586299')); }
add(penuh(AIR, H - AIR, 'url(#air)'), penuh(AIR - 90, 220, 'url(#kabut)'));
for (let i = 0; i < 170; i++) { const u = rnd(); const y = AIR + 14 + u * u * 1200; add(lonjong(BX + rnd(-1, 1) * (70 + (y - AIR) * 0.32), y, rnd(30, 100) * (0.4 + (y - AIR) / 900), rnd(3, 7), '#fffaf2', `opacity="${f(rnd(0.35, 0.9))}"`)); }
for (let i = 0; i < 280; i++) { const u = rnd(); const y = AIR + 30 + u * 1290; const l = rnd(70, 230) * (0.4 + (y - AIR) / 900); add(garis(`M${f(rnd(X0, X1))} ${f(y)} q ${f(l / 4)} -8 ${f(l / 2)} 0 t ${f(l / 2)} 0`, i % 2 ? '#ffe2ea' : '#2f4280', 5, `opacity="${f(rnd(0.16, 0.42))}"`)); }
// Perahu dayung dengan dua dudukan dan lentera.
const perahu = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s})">${lonjong(0, 40, 520, 40, '#2a3868', 'opacity="0.5"')}<path d="M-470 -150 Q-430 40 -240 50 H240 Q430 40 470 -150 Q240 -80 0 -80 Q-240 -80 -470 -150 Z" fill="#b5705c"/><path d="M-470 -150 Q-240 -80 0 -80 Q240 -80 470 -150 Q450 -96 430 -76 Q220 -20 0 -20 Q-220 -20 -430 -76 Q-450 -96 -470 -150 Z" fill="#e8b090"/><rect x="-220" y="-116" width="150" height="34" rx="10" fill="#fff0e0"/><rect x="70" y="-116" width="150" height="34" rx="10" fill="#fff0e0"/><path d="M-20 -60 L-460 90 M20 -60 L460 90" stroke="#e8cdb0" stroke-width="16" stroke-linecap="round"/><circle cx="-390" cy="-240" r="260" fill="url(#cahaya)"/><rect x="-420" y="-280" width="60" height="86" rx="14" fill="#fff3c8" stroke="#5a4660" stroke-width="10"/><path d="M-390 -290 v -34" stroke="#5a4660" stroke-width="8"/></g>`);
perahu(AXIS - 830, 2640, 0.62); perahu(AXIS + 2450, 2760, 0.95); perahu(AXIS - 3700, 2700, 0.9);
// Angsa berpasangan.
const angsa = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})"><ellipse cx="0" cy="20" rx="170" ry="16" fill="#fff" opacity="0.35"/><path d="M-130 -20 Q-150 -110 -40 -96 Q40 -90 70 -40 Q120 -120 80 -190 Q60 -250 110 -270 Q160 -270 156 -220 Q190 -100 120 -10 Q70 24 -30 20 Q-110 20 -130 -20 Z" fill="#fffdfa"/><path d="M154 -240 L206 -222 L156 -210 Z" fill="#f0995a"/><circle cx="128" cy="-238" r="8" fill="#3a3050"/><path d="M-110 -30 Q-40 -90 40 -30 Q-20 0 -110 -30 Z" fill="#ecdcec"/></g>`);
angsa(AXIS + 700, 2560, 0.55); angsa(AXIS + 1000, 2560, -0.55); angsa(AXIS - 2400, 2520, 0.6); angsa(AXIS - 2070, 2520, -0.6);
// Teratai.
def('<g id="trt"><ellipse rx="130" ry="36" fill="#4f8f86"/><path d="M0 0 L120 -22 L110 20 Z" fill="#6b80bc"/><path d="M-60 -10 Q-70 -80 -20 -40 Q0 -120 26 -40 Q76 -80 60 -10 Q0 24 -60 -10 Z" fill="#ffc4d8"/><path d="M-26 -8 Q-20 -70 0 -84 Q24 -66 28 -8 Q0 8 -26 -8 Z" fill="#fff0f4"/></g>');
for (const [d, y, s] of [[-1050, 2960, 1], [1080, 2960, 1.05], [-1560, 3140, 1.2], [1680, 3120, 1.2], [-2500, 2980, 1.2], [2900, 3140, 1.4], [-3300, 3180, 1.4], [4000, 2960, 1.2], [-4700, 3060, 1.3], [5000, 3200, 1.3]]) add(pakai('trt', AXIS + d, y, s));
// Dermaga: papan dari kejauhan sampai ke kaki Eli.
const lb = (y) => 250 + ((y - 2560) / (H - 2560)) * 560;
for (const [y, t] of [[2640, 130], [2860, 190], [3140, 260]]) for (const s of [-1, 1]) add(kotak(AXIS + s * lb(y) - 24, y - 60, 48, t + 90, '#6d4c4a', 'rx="16"'), lonjong(AXIS + s * lb(y), y + t + 30, 80, 12, '#ffe2ea', 'opacity="0.4"'));
add(bentuk(`M${AXIS - lb(2560)} 2560 L${AXIS + lb(2560)} 2560 L${AXIS + lb(H)} ${H} L${AXIS - lb(H)} ${H} Z`, 'url(#kayu)'));
for (let y = 2590, k = 0; y < H; k++) { add(garis(`M${f(AXIS - lb(y))} ${f(y)} H${f(AXIS + lb(y))}`, '#6d4c4a', f(5 + (y - 2560) / 200), 'opacity="0.75"')); y += 34 + (y - 2560) * 0.075; }
for (const s of [-1, 1]) { add(kotak(AXIS + s * lb(3240) - 34, 2830, 68, 440, '#8a6250', 'rx="20"'), kotak(AXIS + s * lb(3240) - 44, 2816, 88, 40, '#e8cdb0', 'rx="18"'), lonjong(AXIS + s * lb(3240), 2730, 330, 330, 'url(#cahaya)'), kotak(AXIS + s * lb(3240) - 38, 2690, 76, 116, '#fff3c8', 'rx="16" stroke="#5a4660" stroke-width="12"'), garis(`M${AXIS + s * lb(3240) - 24} 2684 q 24 -60 48 0`, '#5a4660', 10)); }
const gelagah = (x, y, n) => { for (let k = 0; k < n; k++) { const a = rnd(-190, 190); const t = rnd(380, 760); const b = rnd(-60, 60); add(garis(`M${f(x + a)} ${y} q ${f(b * 0.2)} ${f(-t * 0.6)} ${f(b)} ${f(-t)}`, k % 2 ? '#4a6a78' : '#5f8486', 12)); if (k % 3 === 0) add(garis(`M${f(x + a + b)} ${f(y - t)} v ${90}`, '#a5705c', 34)); } };
for (const d of [-1900, 2050, -2950, 3350, -4250, 4500, 5500, -5500]) gelagah(AXIS + d, H + 20, 14);
void rumput; void bukit;
rad('halo', [[0, '#fff0f4', 0.45], [1, '#fff0f4', 0]]); add(lonjong(AXIS, 1500, 950, 1500, 'url(#halo)'));
g.bayangKaki('#3a2438', 0.5);
g.simpan();
