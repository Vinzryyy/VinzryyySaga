#!/usr/bin/env node
/** Sahabat atau Cinta: taman sore, jalan bercabang dua, satu ke ayunan berdua, satu ke bangku berhati. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { bintang, hati, lampu, pohon, rumput } from './alat/benda.mjs';

const g = kanvas('taman-dua-jalan', 197);
const { add, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, kotak, awan, bukit, grup } = g;
const CAKRA = 2360;
lin('langit', [[0, '#8f8cd4'], [0.45, '#e8a4c4'], [0.8, '#ffcfa4'], [1, '#ffe8b8']]);
lin('awanS', [[0, '#fff0ec'], [1, '#f4b4c0']]);
lin('padang', [[0, '#b4cc74'], [1, '#6c9a58']]);
lin('jalan', [[0, '#fbdcb4'], [1, '#dcae8c']]);
rad('surya', [[0, '#fffbe4', 1], [0.2, '#ffecb0', 0.75], [1, '#ffd49c', 0]]);
rad('cahaya', [[0, '#fff3cc', 0.9], [0.3, '#ffdf9a', 0.36], [1, '#ffdf9a', 0]]);
kabur('jauh', 9);
add(penuh(0, CAKRA + 30, 'url(#langit)'), lonjong(AXIS, 1900, 1900, 1500, 'url(#surya)'));
for (const [d, y, s] of [[-900, 620, 170], [930, 820, 170], [-2300, 460, 230], [2300, 460, 220], [-3700, 940, 240], [3800, 900, 240], [5000, 460, 220], [-5100, 520, 220], [1650, 1300, 120], [-1700, 1240, 130]]) add(awan(AXIS + d, y, s, 'url(#awanS)', 'opacity="0.88"'));
const M = [['#e48aa8', '#f2a8bc', '#ffcad4'], ['#d8946c', '#ecae80', '#ffcc9c'], ['#8fae6c', '#a8c480', '#c4dc9c']];
for (let i = 0; i < 18; i++) add(grup('filter="url(#jauh)"', pohon(g, X0 + 200 + i * 660 + rnd(-90, 90), CAKRA + 20, rnd(0.5, 0.72), M[i % 3], '#96706c')));
add(bukit(CAKRA, 26, 700, H, 'url(#padang)'));
// Jalan: satu di kaki Eli, terbelah ke kiri dan ke kanan.
for (const s of [-1, 1]) { const x = (d) => AXIS + s * d; add(bentuk(`M${x(0)} 2990 Q${x(420)} 2820 ${x(880)} 2720 Q${x(1350)} 2600 ${x(1500)} ${CAKRA + 30} L${x(1590)} ${CAKRA + 30} Q${x(1560)} 2700 ${x(1160)} 2840 Q${x(760)} 2980 ${x(560)} 3180 L${x(0)} 3260 Z`, 'url(#jalan)')); }
add(bentuk(`M${AXIS - 566} 3170 Q${AXIS} 2900 ${AXIS + 566} 3170 Q${AXIS + 700} 3330 ${AXIS + 820} ${H} H${AXIS - 820} Q${AXIS - 700} 3330 ${AXIS - 566} 3170 Z`, 'url(#jalan)'));
for (let i = 0; i < 40; i++) { const y = rnd(3080, H); add(lonjong(AXIS + rnd(-1, 1) * (330 + (y - 3080)), y, rnd(12, 34), rnd(5, 9), i % 3 ? '#c48f74' : '#fff0d8', 'opacity="0.6"')); }
const dJalan = (x, y) => { const d = Math.abs(x - AXIS); return d < 640 + (y - 3100) * 0.55 && y > 2960 || (d < 1650 && y < 3240 && y > 2360); };
add(rumput(g, 2500, 2950, 360, ['#d4e08c', '#8cb060'], [30, 60], dJalan), rumput(g, 3020, H + 20, 560, ['#d8e894', '#5c8c4c', '#8cb060'], [50, 120], dJalan));
const bunga = (n) => { for (let i = 0; i < n; i++) { const x = rnd(X0, X1); const y = rnd(2560, 3420); if (dJalan(x, y)) continue; const s = 0.45 + (y - 2500) / 1100; const c = ['#fffaf4', '#f492b0', '#ffd98c', '#c4a4ec'][i % 4]; add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})"><path d="M0 0 V56" stroke="#5c8c4c" stroke-width="8"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${f(Math.cos((a * Math.PI) / 180) * 19)}" cy="${f(Math.sin((a * Math.PI) / 180) * 19)}" r="16" fill="${c}"/>`).join('')}<circle r="12" fill="#f0a03c"/></g>`); } };
bunga(190);
// Kiri: ayunan berdua (sahabat).
const ayunan = (x, y, s) => { const k = (a, r, c) => `<g transform="translate(${a} -1080) rotate(${r})"><path d="M-80 0 V800 M80 0 V800" stroke="#f4e4cc" stroke-width="11"/><rect x="-110" y="792" width="220" height="42" rx="16" fill="${c}"/></g>`; add(`<g transform="translate(${x} ${y}) scale(${s})">${lonjong(0, 6, 620, 36, '#4a5c34', 'opacity="0.4"')}<path d="M-560 0 L-440 -1090 L-330 0 M560 0 L440 -1090 L330 0" stroke="#e8707f" stroke-width="42" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M-500 -1090 H500" stroke="#d85a70" stroke-width="48" stroke-linecap="round"/>${k(-190, 7, '#ffd07a')}${k(190, -6, '#7fc4e4')}${[-360, -180, 0, 180, 360].map((a, i) => bintang(a, -1090, 30, i % 2 ? '#fffaf0' : '#ffe49c')).join('')}</g>`); };
ayunan(AXIS - 1130, 3090, 0.84); ayunan(AXIS + 2900, 3130, 1); ayunan(AXIS - 4500, 3110, 1);
// Kanan: bangku berhati di bawah pohon merah jambu (cinta).
const bangku = (x, y, s) => { add(pohon(g, x + 330 * s, y - 60, 1.18 * s, M[0], '#8a6460')); add(`<g transform="translate(${x} ${y}) scale(${s})">${lonjong(0, 6, 470, 32, '#4a5c34', 'opacity="0.4"')}<path d="M-330 0 V-560 M330 0 V-560" stroke="#8a5f58" stroke-width="34" stroke-linecap="round"/><path d="M-360 -590 Q0 -690 360 -590 V-520 Q0 -620 -360 -520 Z" fill="#fff4e8"/><rect x="-360" y="-460" width="720" height="58" rx="18" fill="#fff4e8"/><rect x="-390" y="-270" width="780" height="66" rx="22" fill="#ffe4d4"/><path d="M-300 -210 V0 M300 -210 V0" stroke="#8a5f58" stroke-width="34" stroke-linecap="round"/>${hati(0, -520, 118, '#f0607c')}<rect x="-190" y="-350" width="70" height="84" rx="14" fill="#fffaf4"/><rect x="-190" y="-326" width="70" height="26" fill="#f492b0"/><rect x="-90" y="-350" width="70" height="84" rx="14" fill="#fffaf4"/><rect x="-90" y="-326" width="70" height="26" fill="#7fc4e4"/></g>`); };
bangku(AXIS + 1040, 3110, 0.86); bangku(AXIS - 2900, 3130, 1); bangku(AXIS + 4500, 3130, 1);
// Penunjuk jalan di pertigaan: bintang ke kiri, hati ke kanan (jauh di belakang Eli agak ke kanan).
const tanda = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s})">${lonjong(0, 4, 90, 14, '#4a5c34', 'opacity="0.4"')}<rect x="-18" y="-760" width="36" height="764" rx="10" fill="#96685c"/><path d="M20 -720 H-190 L-260 -650 L-190 -580 H20 Z" fill="#ffe49c" stroke="#96685c" stroke-width="13" stroke-linejoin="round"/><path d="M-20 -550 H190 L260 -480 L190 -410 H-20 Z" fill="#ffd0dc" stroke="#96685c" stroke-width="13" stroke-linejoin="round"/>${bintang(-100, -648, 48, '#7fb4dc')}${hati(100, -480, 46, '#f0607c')}</g>`);
tanda(AXIS + 560, 2930, 0.9);
for (const d of [-1900, 1900, -3700, 3700]) add(lampu(g, AXIS + d, 3010, 1300, '#6a5470', 'cahaya', 0.8));
for (let i = 0; i < 120; i++) { const x = rnd(X0, X1); const y = rnd(3000, H); add(lonjong(x, y, rnd(12, 22), rnd(6, 10), i % 3 ? '#f8b4c8' : '#fff0ec', `opacity="0.9" transform="rotate(${f(rnd(-30, 30))} ${f(x)} ${f(y)})"`)); }
rad('halo', [[0, '#fff8ec', 0.48], [1, '#fff8ec', 0]]); add(lonjong(AXIS, 1500, 950, 1500, 'url(#halo)'));
void kotak;
g.bayangKaki('#5a3a34', 0.42);
g.simpan();
