#!/usr/bin/env node
/** Kota Bersalju: senja biru, rumah-rumah berjendela hangat, pohon berlampu, lampu jalan, dan boneka salju. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('kota-bersalju', 83);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, grup, bukit, kotak } = g;
const JALAN = 2920;
lin('langit', [[0, '#1f2f5e'], [0.5, '#4d62a0'], [0.85, '#a58fc0'], [1, '#e9b9c4']]);
lin('salju', [[0, '#eef3fd'], [1, '#b9c8e6']]);
lin('cemara', [[0, '#3d7a68'], [1, '#1f4a48']]);
rad('jendelaG', [[0, '#ffdf94', 0.6], [1, '#ffc86a', 0]]);
rad('lampuG', [[0, '#fff1c4', 0.9], [0.25, '#ffdc8a', 0.45], [1, '#ffdc8a', 0]]);
lin('kacaH', [[0, '#fff0b4'], [1, '#ffbf62']]);
kabur('jauh', 10); kabur('tipis', 20);
add(penuh(0, 2800, 'url(#langit)'));
for (let i = 0; i < 170; i++) add(lonjong(rnd(X0, X1), rnd(0, 1200), rnd(2, 6), rnd(2, 6), '#ffffff', `opacity="${f(rnd(0.3, 0.9))}"`));
add(lonjong(AXIS + 900, 520, 420, 420, 'url(#lampuG)', 'opacity="0.55"'), `<circle cx="${AXIS + 900}" cy="520" r="120" fill="#fff8e0"/><circle cx="${AXIS + 870}" cy="500" r="18" fill="#efe2bc"/><circle cx="${AXIS + 934}" cy="560" r="26" fill="#efe2bc"/>`);
add(bukit(1900, 210, 900, 2900, '#7d86b8', 'filter="url(#jauh)"'), bukit(2060, 120, 620, 2900, '#9aa2cc', 'filter="url(#jauh)"'));
const cemara = (x, y, s, warna = 'url(#cemara)', salju = true) => { const j = [kotak(x - 26 * s, y - 90 * s, 52 * s, 100 * s, '#5a4038')]; for (let k = 0; k < 4; k++) { const w = (330 - k * 66) * s; const b = y - 70 * s - k * 200 * s; const t = b - 330 * s; j.push(bentuk(`M${f(x)} ${f(t)} Q${f(x + w * 0.4)} ${f(b - 120 * s)} ${f(x + w)} ${f(b)} Q${f(x)} ${f(b + 66 * s)} ${f(x - w)} ${f(b)} Q${f(x - w * 0.4)} ${f(b - 120 * s)} ${f(x)} ${f(t)} Z`, warna)); if (salju) j.push(bentuk(`M${f(x)} ${f(t)} Q${f(x + w * 0.34)} ${f(b - 150 * s)} ${f(x + w * 0.72)} ${f(b - 62 * s)} Q${f(x + w * 0.4)} ${f(b - 96 * s)} ${f(x + w * 0.2)} ${f(b - 60 * s)} Q${f(x)} ${f(b - 130 * s)} ${f(x - w * 0.24)} ${f(b - 66 * s)} Q${f(x - w * 0.42)} ${f(b - 100 * s)} ${f(x - w * 0.72)} ${f(b - 62 * s)} Q${f(x - w * 0.34)} ${f(b - 150 * s)} ${f(x)} ${f(t)} Z`, '#f4f8ff', 'opacity="0.95"')); } add(j.join('')); };
for (let i = 0; i < 22; i++) cemara(X0 + i * 540 + rnd(-120, 120), 2560, rnd(0.55, 0.85), '#4f6a92', true);
// Deretan rumah.
const WARNA = [['#c96a5c', '#a24f48'], ['#e0a35e', '#b97f42'], ['#7f9ec4', '#5f7ba4'], ['#d98a94', '#b56874'], ['#8fae96', '#6b8b74'], ['#b996c4', '#9273a0']];
const rumah = (x, w, t, n) => { const [c, d] = WARNA[n % 6]; const y = JALAN - t; const j = [kotak(x, y, w, t, c), kotak(x + w - 40, y, 40, t, d, 'opacity="0.6"')];
  j.push(kotak(x + w * 0.7, y - 420, 90, 260, d), kotak(x + w * 0.7 - 14, y - 440, 118, 44, '#f4f8ff', 'rx="18"'));
  j.push(bentuk(`M${x - 60} ${y + 10} L${x + w / 2} ${y - 460} L${x + w + 60} ${y + 10} Z`, d), bentuk(`M${x - 84} ${y + 26} L${x + w / 2} ${y - 500} L${x + w + 84} ${y + 26} Q${x + w - 10} ${y + 50} ${x + w - 60} ${y - 20} Q${x + w * 0.76} ${y - 110} ${x + w * 0.66} ${y - 150} Q${x + w / 2} ${y - 330} ${x + w * 0.36} ${y - 160} Q${x + w * 0.24} ${y - 100} ${x + w * 0.14} ${y - 10} Q${x} ${y + 60} ${x - 84} ${y + 26} Z`, '#f6f9ff'));
  j.push(`<circle cx="${x + w / 2}" cy="${y - 60}" r="58" fill="url(#kacaH)" stroke="#fff6e6" stroke-width="14"/>`);
  const kol = Math.max(2, Math.round(w / 330)); for (let b = y + 130; b < JALAN - 820; b += 400) for (let k = 0; k < kol; k++) { const jx = x + (w / kol) * (k + 0.5) - 80; const nyala = rnd() < 0.8; if (nyala) j.push(lonjong(jx + 80, b + 110, 240, 260, 'url(#jendelaG)')); j.push(kotak(jx, b, 160, 220, nyala ? 'url(#kacaH)' : '#5a6a96', 'rx="14" stroke="#fff6e6" stroke-width="16"'), kotak(jx + 74, b, 12, 220, '#fff6e6'), kotak(jx, b + 100, 160, 12, '#fff6e6'), kotak(jx - 30, b + 226, 220, 30, '#f6f9ff', 'rx="14"')); }
  // Toko di lantai bawah: etalase, tirai bergaris, pintu berkrans.
  j.push(lonjong(x + w / 2, JALAN - 300, w * 0.75, 460, 'url(#jendelaG)'), kotak(x + 60, JALAN - 560, w - 400, 420, 'url(#kacaH)', 'rx="14" stroke="#6a4636" stroke-width="22"'), kotak(x + w - 290, JALAN - 600, 220, 600, '#6a4636', 'rx="16"'), kotak(x + w - 256, JALAN - 560, 152, 220, 'url(#kacaH)', 'rx="12"'), `<circle cx="${x + w - 180}" cy="${JALAN - 290}" r="48" fill="none" stroke="#3d7a58" stroke-width="28"/><circle cx="${x + w - 180}" cy="${JALAN - 242}" r="16" fill="#e8424f"/>`);
  for (let k = 0; k < 3; k++) { const kx = x + 130 + k * ((w - 540) / 2); j.push(kotak(kx, JALAN - 250, 90, 100, ['#e8424f', '#5d9a7a', '#f2c14e'][k], 'rx="8"'), kotak(kx + 38, JALAN - 250, 14, 100, '#fffaf2'), garis(`M${kx + 45} ${JALAN - 252} q -34 -40 -4 -34 q 36 -8 4 34`, '#fffaf2', 9)); }
  const m = Math.round(w / 130); for (let k = 0; k < m; k++) { const a = x - 20 + (k * (w + 40)) / m; const b = (w + 40) / m; j.push(bentuk(`M${f(a)} ${JALAN - 760} h${f(b)} v150 q${f(-b / 2)} 66 ${f(-b)} 0 Z`, k % 2 ? '#fffaf2' : d)); } j.push(kotak(x - 34, JALAN - 800, w + 68, 60, '#f6f9ff', 'rx="28"'));
  add(j.join('')); };
let n = 0; for (const [d, w, t] of [[-5600, 1000, 1500], [-4540, 900, 1850], [-3580, 1060, 1400], [-2460, 900, 1750], [-1500, 940, 1420], [560, 960, 1560], [1580, 900, 1900], [2540, 1040, 1450], [3640, 920, 1750], [4620, 1100, 1500]]) rumah(AXIS + d, w, t, n++);
// Celah tengah: gang dengan cahaya jauh.
add(lonjong(AXIS, 2560, 620, 640, 'url(#lampuG)', 'opacity="0.5"'));
add(bukit(JALAN - 10, 26, 420, H, '#ffffff'), penuh(JALAN + 24, H - JALAN, 'url(#salju)'));
for (let i = 0; i < 60; i++) add(lonjong(rnd(X0, X1), rnd(3020, H), rnd(100, 340), rnd(8, 22), i % 2 ? '#ffffff' : '#a9bbdf', 'opacity="0.5"'));
for (let i = 0; i < 9; i++) for (const s of [-1, 1]) add(lonjong(AXIS + 640 - i * 14 + s * 44, 2990 + i * 58, 30 + i * 2, 12 + i * 1.4, '#9fb2da', 'opacity="0.75"'));
// Untaian lampu menyeberang jalan.
const bohlam = ['#ffd06a', '#ff8f9a', '#8fd6ff', '#a9e8b4'];
for (const [a, b, y, t] of [[-2460, -560, 1500, 110], [-560, 560, 1330, -90], [560, 2500, 1500, 110], [-4540, -2460, 1450, 120], [2500, 4560, 1450, 120]]) add(g.untai(AXIS + a, y, AXIS + b, y, t, 13, (x, yy, k) => `<circle cx="${f(x)}" cy="${f(yy + 26)}" r="70" fill="url(#lampuG)" opacity="0.7"/><circle cx="${f(x)}" cy="${f(yy + 26)}" r="20" fill="${bohlam[k % 4]}"/>`, '#3a4470'));
// Lampu jalan.
for (const d of [-720, 820, -2560, 2520, -4400, 4560]) { const x = AXIS + d; add(lonjong(x, 3190, 420, 60, '#ffe7a8', 'opacity="0.35" filter="url(#tipis)"'), kotak(x - 13, 1960, 26, 1220, '#2f3658', 'rx="10"'), kotak(x - 44, 3100, 88, 86, '#2f3658', 'rx="16"'), lonjong(x, 1830, 460, 460, 'url(#lampuG)'), bentuk(`M${x - 64} 1740 H${x + 64} L${x + 44} 1950 H${x - 44} Z`, '#fff3c8', 'stroke="#2f3658" stroke-width="14"'), bentuk(`M${x - 90} 1746 Q${x} 1610 ${x + 90} 1746 Z`, '#f6f9ff'), `<circle cx="${x}" cy="2110" r="50" fill="none" stroke="#3d7a58" stroke-width="28"/>`, bentuk(`M${x} 2160 l -44 -22 v 44 Z M${x} 2160 l 44 -22 v 44 Z`, '#e8424f')); }
// Pohon berlampu besar (kiri) dan boneka salju (kanan).
const pohon = (x, s) => { add(lonjong(x, 3200, 420 * s, 50 * s, '#8fa2cf', 'opacity="0.6"')); cemara(x, 3190, 1.22 * s); for (let k = 0; k < 40; k++) { const t = rnd(0, 1); const w = t * 330 * s; const bx = x + rnd(-1, 1) * w * 0.86; const by = 3190 - 1200 * s + t * 1020 * s; add(`<circle cx="${f(bx)}" cy="${f(by)}" r="${f(52 * s)}" fill="url(#lampuG)" opacity="0.55"/><circle cx="${f(bx)}" cy="${f(by)}" r="${f(rnd(12, 22) * s)}" fill="${bohlam[k % 4]}"/>`); } add(`<path d="${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = (i % 2 ? 36 : 86) * s; return `${i ? 'L' : 'M'}${f(x + Math.cos(a) * r)} ${f(3190 - 1235 * s + Math.sin(a) * r)}`; }).join(' ')} Z" fill="#ffd65a" stroke="#fff3c0" stroke-width="10" stroke-linejoin="round"/>`); };
pohon(AXIS - 1160, 0.95); pohon(AXIS + 3380, 1); pohon(AXIS - 3500, 0.9);
const boneka = (x) => add(lonjong(x, 3260, 270, 38, '#8fa2cf', 'opacity="0.6"'), `<circle cx="${x}" cy="3080" r="190" fill="#fbfdff"/><circle cx="${x}" cy="2820" r="130" fill="#ffffff"/>`, garis(`M${x - 160} 3010 L${x - 320} 2880 M${x + 160} 3010 L${x + 320} 2900`, '#6a4636', 18), bentuk(`M${x - 124} 2900 Q${x} 2970 ${x + 124} 2900 L${x + 120} 2944 Q${x} 3010 ${x - 120} 2944 Z`, '#e8424f'), kotak(x + 40, 2930, 54, 170, '#d13440', 'rx="14"'), `<circle cx="${x - 40}" cy="2800" r="14" fill="#2b2f45"/><circle cx="${x + 40}" cy="2800" r="14" fill="#2b2f45"/><circle cx="${x - 70}" cy="2842" r="20" fill="#ffb7c2" opacity="0.8"/><circle cx="${x + 70}" cy="2842" r="20" fill="#ffb7c2" opacity="0.8"/><circle cx="${x}" cy="3060" r="14" fill="#2b2f45"/><circle cx="${x}" cy="3140" r="14" fill="#2b2f45"/>`, bentuk(`M${x - 6} 2814 L${x + 90} 2836 L${x - 4} 2846 Z`, '#f28a3c'), garis(`M${x - 34} 2862 Q${x} 2892 ${x + 34} 2862`, '#2b2f45', 9), kotak(x - 130, 2706, 260, 30, '#3a4470', 'rx="14"'), kotak(x - 82, 2560, 164, 160, '#3a4470', 'rx="16"'), kotak(x - 82, 2660, 164, 34, '#e8424f'));
boneka(AXIS + 1220); boneka(AXIS - 2100);
rad('halo', [[0, '#ffe6c0', 0.36], [1, '#ffe6c0', 0]]);
add(lonjong(AXIS, 1600, 1000, 1500, 'url(#halo)'));
g.bayangKaki('#4a5a90', 0.5);
void def; void grup;
g.simpan();
