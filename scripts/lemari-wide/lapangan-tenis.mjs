#!/usr/bin/env node
/** Wimbledon e Tsureteitte: lapangan tenis rumput, tribun kecil, dan kereta pagi yang lewat di belakangnya. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { pohon } from './alat/benda.mjs';

const g = kanvas('lapangan-tenis', 163);
const { add, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, kotak, awan, grup, bukit } = g;
const RUMPUT = 2420;
lin('langit', [[0, '#62b8e8'], [0.6, '#bfe6f6'], [1, '#fff6dc']]);
lin('awanW', [[0, '#ffffff'], [1, '#dcecf6']]);
lin('rumput', [[0, '#7cc060'], [1, '#4c9a44']]);
lin('pagar', [[0, '#3f8a58'], [1, '#2a6446']]);
rad('surya', [[0, '#fffbe4', 1], [0.2, '#fff0b8', 0.6], [1, '#fff0b8', 0]]);
kabur('tipis', 6);
add(penuh(0, RUMPUT, 'url(#langit)'), lonjong(AXIS - 820, 620, 1200, 1200, 'url(#surya)'), `<circle cx="${AXIS - 820}" cy="620" r="140" fill="#fffef4"/>`);
for (const [d, y, s] of [[820, 560, 170], [-2200, 760, 230], [2300, 420, 220], [3600, 860, 240], [-3700, 440, 220], [5000, 480, 220], [-5000, 900, 220], [-560, 1180, 100], [1500, 1120, 130]]) add(awan(AXIS + d, y, s, 'url(#awanW)', 'opacity="0.95"'));
add(bukit(1850, 60, 800, RUMPUT, '#a9d6a0', 'filter="url(#tipis)"'));
for (let i = 0; i < 16; i++) add(grup('filter="url(#tipis)"', pohon(g, X0 + 200 + i * 740 + rnd(-90, 90), 1990, rnd(0.5, 0.68), ['#5a9a58', '#74b468', '#94cc80'])));
// Jalur kereta di atas tanggul + kereta pagi.
add(penuh(1900, 60, '#c9b69a'), penuh(1888, 14, '#8a7a68'));
const kx = AXIS - 3300; const kn = 4100;
add(kotak(kx, 1560, kn, 316, '#fff8ea', 'rx="60"'), kotak(kx, 1760, kn, 60, '#4f9ad0'), kotak(kx + 40, 1536, kn - 80, 40, '#a9b6c4', 'rx="18"'));
for (let x = kx + 110; x < kx + kn - 190; x += 210) add(kotak(x, 1612, 160, 120, '#8fc4de', 'rx="18"'), bentuk(`M${x + 30} 1728 L${x + 74} 1616 H${x + 108} L${x + 64} 1728 Z`, '#ffffff', 'opacity="0.5"'));
for (let k = 1; k < 4; k++) add(kotak(kx + (k * kn) / 4 - 14, 1560, 28, 316, '#a9b6c4'));
// Tribun hijau, pagar tanaman, dan bendera segitiga.
const tribun = (x, w) => { for (let r = 0; r < 4; r++) { add(kotak(x + r * 40, 2300 - r * 105, w - r * 80, 110, r % 2 ? '#2f7a56' : '#3a8a62')); for (let a = x + r * 40 + 60; a < x + w - r * 40 - 80; a += 112) add(kotak(a, 2262 - r * 105, 78, 70, r % 2 ? '#fffaf0' : '#f4e6f6', 'rx="14"')); } add(kotak(x - 30, 1810, w + 60, 50, '#5a4a8c', 'rx="14"')); const n = Math.round(w / 130); for (let k = 0; k < n; k++) add(bentuk(`M${f(x - 30 + (k * (w + 60)) / n)} 1856 h${f((w + 60) / n)} v44 q${f(-(w + 60) / n / 2)} 44 ${f(-(w + 60) / n)} 0 Z`, k % 2 ? '#fffaf0' : '#5a4a8c')); add(kotak(x, 1850, 26, 460, '#fffaf0'), kotak(x + w - 26, 1850, 26, 460, '#fffaf0')); };
tribun(AXIS + 1450, 1700); tribun(AXIS - 3100, 1700); tribun(AXIS + 3600, 1700); tribun(AXIS - 5300, 1700);
add(kotak(X0, 2210, X1 - X0, 260, 'url(#pagar)')); for (let i = 0; i < 260; i++) add(lonjong(rnd(X0, X1), rnd(2200, 2236), rnd(40, 80), rnd(24, 44), i % 2 ? '#3f8a58' : '#52a06a')); for (let i = 0; i < 170; i++) add(`<circle cx="${f(rnd(X0, X1))}" cy="${f(rnd(2230, 2420))}" r="${f(rnd(12, 22))}" fill="${['#ffffff', '#e6b8ec', '#b48ad8'][i % 3]}"/>`);
// Lapangan rumput bergaris dua warna, garis putih berperspektif.
add(penuh(RUMPUT, H - RUMPUT, 'url(#rumput)'));
for (let k = -20; k < 20; k += 2) add(bentuk(`M${AXIS + k * 190} ${RUMPUT} h190 L${AXIS + (k + 1) * 400} ${H} h-400 Z`, '#94d474', 'opacity="0.45"'));
const px = (d, y) => AXIS + d * (1 + ((y - RUMPUT) / (H - RUMPUT)) * 1.1);
for (const d of [-1500, -1130, 1130, 1500]) add(garis(`M${px(d, RUMPUT + 40)} ${RUMPUT + 40} L${px(d, H)} ${H}`, '#ffffff', 20));
add(garis(`M${px(-1500, RUMPUT + 40)} ${RUMPUT + 40} H${px(1500, RUMPUT + 40)}`, '#ffffff', 9), garis(`M${px(-1130, 3130)} 3130 H${px(1130, 3130)}`, '#ffffff', 17), garis(`M${AXIS} 2780 V3130`, '#ffffff', 13));
// Net melintang di belakang Eli.
const N = 2790; const NA = 2440; const lebarN = 2150;
let jaring = ''; for (let x = -lebarN; x <= lebarN; x += 46) jaring += `M${AXIS + x} ${NA + 40} V${N} `; for (let y = NA + 70; y < N; y += 40) jaring += `M${AXIS - lebarN} ${y} H${AXIS + lebarN} `;
add(penuh(N + 2, 0, '#000'), lonjong(AXIS, N + 14, lebarN, 18, '#2a6a34', 'opacity="0.4"'), garis(jaring, '#f4fbf4', 4, 'opacity="0.62"'), kotak(AXIS - lebarN, NA, lebarN * 2, 52, '#ffffff'), kotak(AXIS - 24, NA, 48, N - NA, '#ffffff'), ...[-1, 1].map((s) => kotak(AXIS + s * lebarN - 26, NA - 50, 52, N - NA + 66, '#5a4a8c', 'rx="18"')));
// Kursi wasit (kanan), bangku + tas raket (kiri), bola-bola.
const wx = AXIS + 960;
add(lonjong(wx, 3110, 300, 30, '#2a6a34', 'opacity="0.45"'), garis(`M${wx - 200} 3100 L${wx - 110} 2000 M${wx + 200} 3100 L${wx + 110} 2000 M${wx - 184} 2900 H${wx + 184} M${wx - 164} 2660 H${wx + 164} M${wx - 146} 2420 H${wx + 146}`, '#fffaf0', 32), kotak(wx - 160, 1980, 320, 50, '#5a4a8c', 'rx="16"'), kotak(wx - 140, 1640, 280, 330, '#5a4a8c', 'rx="40"'), bentuk(`M${wx - 330} 1480 Q${wx} 1180 ${wx + 330} 1480 Q${wx} 1420 ${wx - 330} 1480 Z`, '#3a8a62'), bentuk(`M${wx - 110} 1440 Q${wx} 1220 ${wx + 110} 1440 Q${wx} 1420 ${wx - 110} 1440 Z`, '#fffaf0'), garis(`M${wx} 1440 V1660`, '#fffaf0', 16));
const raket = (x, y, r, s) => add(`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><ellipse cy="-330" rx="130" ry="170" fill="#ffffff" fill-opacity="0.25" stroke="#d8506a" stroke-width="26"/><path d="M-80 -440 V-220 M-40 -480 V-180 M0 -490 V-170 M40 -480 V-180 M80 -440 V-220 M-110 -400 H110 M-122 -350 H122 M-122 -300 H122 M-108 -250 H108" stroke="#fffdf4" stroke-width="6"/><path d="M-60 -178 L0 -90 L60 -178" stroke="#d8506a" stroke-width="20" fill="none"/><rect x="-18" y="-96" width="36" height="210" rx="16" fill="#4a3a6c"/></g>`);
const bk = AXIS - 1130; add(lonjong(bk, 3200, 460, 34, '#2a6a34', 'opacity="0.45"'), kotak(bk - 400, 2900, 800, 56, '#fffaf0', 'rx="18"'), garis(`M${bk - 320} 2950 V3190 M${bk + 320} 2950 V3190`, '#e0d4c4', 34)); add(kotak(bk - 330, 2690, 400, 212, '#5a4a8c', 'rx="50"'), garis(`M${bk - 230} 2694 q 100 -130 200 0`, '#fffaf0', 18), kotak(bk - 330, 2780, 400, 26, '#a9d86a')); raket(bk + 240, 2830, 12, 0.92);
const bola = (x, y, r) => add(lonjong(x, y + r, r * 1.2, r * 0.26, '#2a6a34', 'opacity="0.45"'), `<circle cx="${x}" cy="${y}" r="${r}" fill="#dff05a"/><path d="M${x - r * 0.9} ${y - r * 0.4} q ${r * 0.9} ${r * 0.5} ${r * 0.5} ${r * 1.3} M${x + r * 0.9} ${y + r * 0.4} q ${-r * 0.9} ${-r * 0.5} ${-r * 0.5} ${-r * 1.3}" stroke="#ffffff" stroke-width="${f(r * 0.13)}" fill="none"/>`);
for (const [d, y, r] of [[-660, 3370, 44], [640, 3400, 46], [820, 3290, 38], [-1750, 3340, 46], [2000, 3300, 46], [3100, 3380, 48], [-3000, 3300, 46]]) bola(AXIS + d, y, r);
rad('halo', [[0, '#fffdf0', 0.42], [1, '#fffdf0', 0]]); add(lonjong(AXIS, 1500, 950, 1500, 'url(#halo)'));
g.bayangKaki('#1f4a28', 0.42);
g.simpan();
