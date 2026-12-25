#!/usr/bin/env node
/** Renai Kinshi Jourei: gang malam markas geng, rambu "dilarang jatuh cinta", dan neon hati yang tetap menyala. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { bintang, hati } from './alat/benda.mjs';

const g = kanvas('gang-rahasia', 167);
const { add, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, kotak, grup } = g;
const TANAH = 2960;
lin('langit', [[0, '#1c1440'], [0.6, '#4a2a72'], [1, '#c0588c']]);
lin('bata', [[0, '#5a3560'], [1, '#7a4468']]);
lin('aspal', [[0, '#5a4470'], [1, '#2a2040']]);
rad('gPink', [[0, '#ff6fa8', 0.75], [0.5, '#ff6fa8', 0.25], [1, '#ff6fa8', 0]]);
rad('gBiru', [[0, '#6fd8ff', 0.6], [0.5, '#6fd8ff', 0.2], [1, '#6fd8ff', 0]]);
rad('gKuning', [[0, '#ffdf8c', 0.8], [0.4, '#ffc870', 0.3], [1, '#ffc870', 0]]);
kabur('tipis', 8); kabur('neon', 9);
add(penuh(0, 3000, 'url(#langit)'));
for (let i = 0; i < 120; i++) add(lonjong(rnd(X0, X1), rnd(0, 1100), rnd(2, 6), rnd(2, 6), '#fff0fa', `opacity="${f(rnd(0.3, 0.9))}"`));
// Kota di ujung gang.
for (let x = AXIS - 900; x < AXIS + 900;) { const w = rnd(130, 240); const t = rnd(500, 1200); const j = [kotak(x, 2720 - t, w, t + 260, '#38245e')]; for (let b = 2760 - t; b < 2560; b += 86) for (let a = x + 24; a < x + w - 40; a += 58) if (rnd() < 0.5) j.push(kotak(a, b, 28, 42, i2(rnd()), 'opacity="0.9"')); add(grup('filter="url(#tipis)"', ...j)); x += w + 6; }
function i2(u) { return u < 0.6 ? '#ffd98c' : '#ff9cc4'; }
add(lonjong(AXIS, 2500, 900, 800, 'url(#gKuning)', 'opacity="0.6"'));
// Tembok bata kiri dan kanan.
const tembok = (xa, xb) => { add(kotak(xa, 0, xb - xa, TANAH + 10, 'url(#bata)')); for (let y = 0, r = 0; y < TANAH; y += 84, r++) { add(garis(`M${f(xa)} ${y} H${f(xb)}`, '#3c2450', 6, 'opacity="0.55"')); for (let x = Math.ceil(xa / 190) * 190 + (r % 2) * 95; x < xb; x += 190) { if (rnd() < 0.7) add(garis(`M${f(x)} ${y} v84`, '#3c2450', 6, 'opacity="0.55"')); if (rnd() < 0.1) add(kotak(x + 6, y + 6, Math.min(178, xb - x - 8), 72, rnd() < 0.5 ? '#96587c' : '#4c2c58', 'opacity="0.75"')); } } };
tembok(X0 - 10, AXIS - 640); tembok(AXIS + 640, X1 + 10);
for (const s of [-1, 1]) add(kotak(s < 0 ? AXIS - 690 : AXIS + 640, 0, 50, TANAH, '#96587c', 'opacity="0.6"'));
add(penuh(TANAH, H - TANAH, 'url(#aspal)'), kotak(X0, TANAH - 40, AXIS - 640 - X0, 70, '#8c6a94'), kotak(AXIS + 640, TANAH - 40, X1 - AXIS - 640, 70, '#8c6a94'));
const pantul = (x, y, w, c, o = 0.4) => add(lonjong(x, y, w, w * 0.12, c, `opacity="${o}" filter="url(#neon)"`));
// Neon: garis tebal kabur di bawah, garis terang di atas.
const H1 = (x, y, s) => `M${x} ${y + 80 * s} C${x - 150 * s} ${y - 14 * s} ${x - 88 * s} ${y - 126 * s} ${x} ${y - 54 * s} C${x + 88 * s} ${y - 126 * s} ${x + 150 * s} ${y - 14 * s} ${x} ${y + 80 * s} Z`;
const neon = (d, c, c2, w = 18) => garis(d, c, w * 2.4, 'opacity="0.65" filter="url(#neon)"') + garis(d, c, w) + garis(d, c2, w * 0.4);
const neonHati = (x, y, s) => add(lonjong(x, y, 420 * s, 420 * s, 'url(#gPink)'), neon(H1(x, y, 2 * s), '#ff5f9c', '#ffe4ee'), neon(H1(x, y, 1.2 * s), '#ff5f9c', '#ffe4ee', 12));
const larang = (x, y, r) => add(`<circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf6"/>`, hati(x, y + 6, r * 0.62, '#4a3560'), `<circle cx="${x}" cy="${y}" r="${r - 18}" fill="none" stroke="#e8364a" stroke-width="36"/>`, garis(`M${x - r * 0.6} ${y - r * 0.6} L${x + r * 0.6} ${y + r * 0.6}`, '#e8364a', 34));
neonHati(AXIS - 900, 980, 0.72); neonHati(AXIS + 2250, 1080, 1.1); neonHati(AXIS - 3500, 980, 1.1);
add(lonjong(AXIS + 930, 1020, 380, 380, 'url(#gBiru)'), neon(`M${AXIS + 830} 1150 V1000 H${AXIS + 1030} V1150 Z M${AXIS + 870} 1000 V950 a60 60 0 0 1 120 0 V1000`, '#5fd0ff', '#eafaff', 16), neon(H1(AXIS + 930, 1084, 0.4), '#ff5f9c', '#ffe4ee', 9));
larang(AXIS - 930, 1720, 170); larang(AXIS + 3300, 1500, 210); larang(AXIS - 2350, 1500, 200);
// Pintu markas, jendela, poster bintang, dan kabel lampu.
const pintu = (x) => add(kotak(x - 40, 1880, 680, 1080, '#2e1c44', 'rx="16"'), kotak(x, 1920, 600, 1040, '#b84a68', 'rx="10"'), ...[0, 1].map((k) => kotak(x + 40 + k * 270, 1980, 240, 400, '#94364f', 'rx="10"')), ...[0, 1].map((k) => kotak(x + 40 + k * 270, 2440, 240, 440, '#94364f', 'rx="10"')), `<circle cx="${x + 290}" cy="2420" r="26" fill="#ffd98c"/>`, lonjong(x + 300, 1780, 460, 360, 'url(#gKuning)'), bentuk(`M${x + 190} 1800 q 110 -140 220 0 Z`, '#ffcf7a'), kotak(x - 40, 2950, 680, 30, '#8c6a94'));
pintu(AXIS + 1560); pintu(AXIS - 3000); pintu(AXIS + 4200);
const poster = (x, y, r, c, k) => add(`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-120" y="-165" width="240" height="330" rx="8" fill="${c}"/>${k ? bintang(0, -20, 84, '#fffaf0') : hati(0, -20, 74, '#fffaf0')}<rect x="-80" y="90" width="160" height="18" rx="8" fill="#fffaf0" opacity="0.8"/><rect x="-54" y="122" width="108" height="14" rx="7" fill="#fffaf0" opacity="0.6"/></g>`);
for (const [d, y, r, c, k] of [[840, 1640, -5, '#e8707f', 1], [1130, 1700, 6, '#5a7ad0', 0], [-1350, 1760, 5, '#e8a04c', 1], [-1660, 1690, -6, '#8a5ad0', 0], [-4200, 1700, 5, '#e8707f', 1], [3700, 1800, -5, '#5a7ad0', 1], [-4600, 1760, -4, '#e8a04c', 0]]) poster(AXIS + d, y, r, c, k);
for (const [a, b, y, t] of [[-3400, -640, 640, 150], [640, 3400, 640, 150], [-640, 640, 560, -40], [-5600, -3400, 640, 130], [3400, 5600, 640, 130]]) add(g.untai(AXIS + a, y, AXIS + b, y, t, 12, (x, yy) => `<circle cx="${f(x)}" cy="${f(yy + 26)}" r="96" fill="url(#gKuning)"/><circle cx="${f(x)}" cy="${f(yy + 26)}" r="22" fill="#fff3c8"/>`, '#2e1c44'));
// Sepeda motor retro.
const motor = (x, s, c) => add(`<g transform="translate(${x} 3170) scale(${s})">${lonjong(330, 6, 460, 34, '#150e28', 'opacity="0.6"')}${[40, 620].map((a) => `<circle cx="${a}" cy="-125" r="125" fill="#1f1632"/><circle cx="${a}" cy="-125" r="80" fill="#c4b8d8"/><circle cx="${a}" cy="-125" r="26" fill="#1f1632"/><path d="M${a - 80} -125 h160 M${a} -205 v160 M${a - 56} -181 l112 112 M${a + 56} -181 l-112 112" stroke="#7a6a94" stroke-width="8"/>`).join('')}<path d="M40 -125 L220 -300 H460 L620 -125 M620 -125 L540 -430" stroke="#c4b8d8" stroke-width="26" fill="none" stroke-linecap="round"/><rect x="220" y="-280" width="220" height="150" rx="36" fill="#8a7aa8"/><path d="M400 -160 H60" stroke="#e6def0" stroke-width="32" stroke-linecap="round"/><path d="M230 -330 Q300 -440 470 -430 Q540 -420 530 -340 L440 -300 H250 Z" fill="${c}"/><path d="M-10 -350 Q80 -390 240 -350 Q250 -310 200 -300 H30 Z" fill="#2e1c44"/><path d="M540 -430 L500 -540 L410 -560" stroke="#e6def0" stroke-width="20" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="575" cy="-420" r="50" fill="#fff3c8"/><circle cx="600" cy="-420" r="200" fill="url(#gKuning)"/>${hati(370, -370, 34, '#fffaf0')}</g>`);
motor(AXIS + 640, 0.98, '#e8506c'); motor(AXIS - 2250, 1.1, '#5a9ad8'); motor(AXIS + 2850, 1.1, '#e8a04c'); motor(AXIS - 4500, 1.1, '#e8506c');
// Peti kayu dan kaleng semprot (kiri).
const peti = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="-260" width="300" height="260" rx="10" fill="#c08a5c"/><path d="M0 -170 H300 M0 -86 H300 M20 -250 L280 -10" stroke="#8a5a3c" stroke-width="16"/><rect x="0" y="-260" width="300" height="260" rx="10" fill="none" stroke="#8a5a3c" stroke-width="18"/></g>`);
add(lonjong(AXIS - 960, 3190, 380, 34, '#150e28', 'opacity="0.5"')); peti(AXIS - 1280, 3190, 1); peti(AXIS - 960, 3190, 0.95); peti(AXIS - 1150, 2930, 0.9);
for (const [d, c] of [[-1090, '#ff7fae'], [-985, '#6fd8ff'], [-940, '#ffd98c']]) add(kotak(AXIS + d, 2590, 56, 106, c, 'rx="10"'), kotak(AXIS + d + 14, 2562, 28, 32, '#fffaf0', 'rx="6"'));
pantul(AXIS - 900, 3330, 360, '#ff6fa8'); pantul(AXIS + 930, 3350, 380, '#6fd8ff'); pantul(AXIS + 2250, 3330, 480, '#ff6fa8'); pantul(AXIS - 3500, 3330, 480, '#ff6fa8'); pantul(AXIS, 3080, 560, '#ffc870', 0.35);
for (let i = 0; i < 60; i++) add(lonjong(rnd(X0, X1), rnd(3020, H), rnd(60, 220), rnd(4, 10), i % 2 ? '#8c6a94' : '#1c142e', 'opacity="0.35"'));
rad('halo', [[0, '#ffd8ec', 0.46], [1, '#ffd8ec', 0]]); add(lonjong(AXIS, 1650, 900, 1500, 'url(#halo)'));
g.bayangKaki('#120a22', 0.6);
g.simpan();
