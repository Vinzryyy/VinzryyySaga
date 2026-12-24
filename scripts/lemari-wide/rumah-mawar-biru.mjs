#!/usr/bin/env node
/** Blue Rose: rumah kaca di malam berbulan, penuh mawar biru. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { simbolDaun, simbolMawar } from './alat/benda.mjs';

const g = kanvas('rumah-mawar-biru', 179);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, kotak, pakai, grup } = g;
const LANTAI = 2880;
lin('langit', [[0, '#1a2a5e'], [0.5, '#3f62a4'], [1, '#9cc4e4']]);
lin('lantai', [[0, '#8fa6c8'], [1, '#44587f']]);
lin('daunP', [[0, '#3f8a84'], [1, '#1f4e5c']]);
lin('air', [[0, '#d6f2ff'], [1, '#7fbce6']]);
rad('bulanG', [[0, '#f4fbff', 0.85], [0.35, '#cfe6ff', 0.35], [1, '#cfe6ff', 0]]);
rad('cahaya', [[0, '#fff3cc', 0.95], [0.3, '#ffdf9a', 0.4], [1, '#ffdf9a', 0]]);
kabur('jauh', 10); kabur('lunak', 26);
def(simbolDaun);
def(simbolMawar('mb', ['#1f3f9c', '#4a7ae4', '#345fd0', '#2a4eb4', '#8fb4ff', '#16286a']));
def(simbolMawar('mm', ['#7fa8e0', '#dcecff', '#bcd6fa', '#a0c2f0', '#ffffff', '#5a82c4']));
add(penuh(0, 2950, 'url(#langit)'));
for (let i = 0; i < 260; i++) add(lonjong(rnd(X0, X1), rnd(0, 1700), rnd(2, 6), rnd(2, 6), '#f0f8ff', `opacity="${f(rnd(0.3, 0.95))}"`));
const BX = AXIS + 780; add(lonjong(BX, 800, 1000, 1000, 'url(#bulanG)'), `<circle cx="${BX}" cy="800" r="220" fill="#f8fcff"/><circle cx="${BX - 70}" cy="750" r="38" fill="#d9e6f6"/><circle cx="${BX + 60}" cy="870" r="54" fill="#d9e6f6"/>`);
for (let i = 0; i < 40; i++) add(lonjong(X0 + i * 290 + rnd(-80, 80), 2360, rnd(200, 330), rnd(260, 520), i % 2 ? '#2f5a7c' : '#3a6a88', 'filter="url(#jauh)"'));
// Rangka kaca: tiang, lengkung besar, dan kaca berkilau.
const R = '#e6f0fa'; const R2 = '#a4bcd8';
const petak = [-5700, -4300, -3000, -1000, 1000, 3000, 4300, 5700];
for (let k = 0; k < petak.length - 1; k++) { const a = AXIS + petak[k]; const b = AXIS + petak[k + 1]; const m = (a + b) / 2; const t = k === 3 ? -260 : 60; const y = (u) => (1 - u) ** 2 * 980 + 2 * (1 - u) * u * t + u * u * 980; const n = Math.round((b - a) / 330); add(bentuk(`M${a} 2500 V980 Q${m} ${t} ${b} 980 V2500 Z`, '#dff0ff', 'opacity="0.1"'), garis(`M${a} 980 Q${m} ${t} ${b} 980`, R, 46), garis(`M${a} 1010 Q${m} ${t + 40} ${b} 1010`, R2, 10)); for (let q = 1; q < n; q++) { const u = q / n; if (k === 3 && Math.abs(u - 0.5) < 0.2) continue; add(garis(`M${f(a + (b - a) * u)} ${f(y(u))} V2500`, R, 16, 'opacity="0.85"')); } if (k !== 3) add(garis(`M${a} 980 H${b}`, R, 22), garis(`M${a} 1740 H${b}`, R, 16, 'opacity="0.85"')); for (let q = 0; q < 3; q++) { const x = rnd(a + 60, b - 420); if (k === 3) continue; add(bentuk(`M${f(x)} 1700 L${f(x + 220)} 1020 h90 L${f(x + 90)} 1700 Z`, '#ffffff', 'opacity="0.16"')); } }
add(kotak(X0, 2460, X1 - X0, 440, '#c4d4e8'), penuh(2440, 34, R), penuh(2860, 30, R2));
for (let x = X0; x < X1; x += 300) add(kotak(x, 2520, 250, 310, 'none', `rx="10" stroke="${R2}" stroke-width="9" opacity="0.7"`));
for (const d of petak) add(kotak(AXIS + d - 44, 940, 88, 2010, R, 'rx="10"'), kotak(AXIS + d + 14, 940, 26, 2010, R2, 'opacity="0.7"'));
add(penuh(LANTAI, H - LANTAI, 'url(#lantai)'));
const p = (y) => 230 + ((y - LANTAI) / (H - LANTAI)) * 190; const T = [LANTAI, 2940, 3020, 3130, 3280, 3507];
for (let r = 0; r < 5; r++) for (let k = -28; k < 28; k++) if ((k + r) % 2 === 0) add(bentuk(`M${f(AXIS + k * p(T[r]))} ${T[r]} H${f(AXIS + (k + 1) * p(T[r]))} L${f(AXIS + (k + 1) * p(T[r + 1]))} ${T[r + 1]} H${f(AXIS + k * p(T[r + 1]))} Z`, '#c4d6ee', 'opacity="0.36"'));
// Rumpun mawar biru.
const W = ['#2f7a78', '#1f5a64', '#4a9a90'];
const rumpun = (x, y, w, t, n) => { for (let k = 0; k < n * 1.2; k++) { const u = rnd(-1, 1); const h = Math.sqrt(1 - u * u * 0.8); add(lonjong(x + u * w, y - rnd(0.1, 0.86) * t * h, rnd(80, 130), rnd(66, 100), k % 2 ? 'url(#daunP)' : '#2f6c74')); } for (let k = 0; k < n * 3; k++) { const u = rnd(-1, 1); const h = Math.sqrt(1 - u * u * 0.8); add(pakai('dn', x + u * w, y - rnd(0.08, 0.98) * t * h, rnd(0.8, 1.3), rnd(0, 360), `fill="${W[k % 3]}"`)); } for (let k = 0; k < n * 1.5; k++) { const u = rnd(-0.96, 0.96); const h = Math.sqrt(1 - u * u * 0.8); add(pakai(k % 4 === 3 ? 'mm' : 'mb', x + u * w, y - rnd(0.12, 0.97) * t * h, rnd(0.95, 1.6), rnd(0, 360))); } };
const bak = (x, w) => add(lonjong(x, 3226, w * 1.12, 40, '#26355c', 'opacity="0.45"'), kotak(x - w, 2990, w * 2, 236, '#f2f7fd', 'rx="24"'), kotak(x - w - 24, 2960, w * 2 + 48, 60, '#ffffff', 'rx="22"'), kotak(x - w + 40, 3060, w * 2 - 80, 120, 'none', `rx="14" stroke="${R2}" stroke-width="10"`));
for (const [d, w, t, n] of [[-1130, 380, 760, 24], [1150, 400, 780, 24], [-2150, 440, 980, 28], [2260, 460, 1000, 28], [-3500, 520, 900, 30], [3640, 520, 900, 30], [-4900, 520, 1000, 30], [5000, 520, 960, 30]]) { rumpun(AXIS + d, 3010, w, t, n); bak(AXIS + d, w); }
// Mawar merambat di lengkung tengah.
for (let k = 0; k <= 34; k++) { const u = k / 34; const x = (1 - u) ** 2 * (AXIS - 1000) + 2 * (1 - u) * u * AXIS + u * u * (AXIS + 1000); const y = (1 - u) ** 2 * 980 + 2 * (1 - u) * u * -260 + u * u * 980; for (let q = 0; q < 4; q++) add(pakai('dn', x + rnd(-60, 60), y + rnd(-50, 60), rnd(0.9, 1.5), rnd(0, 360), `fill="${W[q % 3]}"`)); add(pakai(k % 3 === 1 ? 'mm' : 'mb', x + rnd(-24, 24), y + rnd(-20, 30), rnd(1, 1.6), rnd(0, 360))); }
for (const s of [-1, 1]) for (let y = 1060; y < 2300; y += 92) { const x = AXIS + s * 1000 + rnd(-44, 44); for (let q = 0; q < 3; q++) add(pakai('dn', x + rnd(-50, 50), y + rnd(-40, 40), rnd(0.9, 1.4), rnd(0, 360), `fill="${W[q]}"`)); add(pakai(Math.round(y) % 3 ? 'mb' : 'mm', x, y, rnd(0.95, 1.4), rnd(0, 360))); }
for (const d of [-640, 640, -1680, 1720, -2800, 2900, -4200, 4300]) { const x = AXIS + d; const y = Math.abs(d) < 700 ? 3150 : 3180; add(lonjong(x, y - 120, 330, 330, 'url(#cahaya)'), lonjong(x, y + 4, 90, 14, '#26355c', 'opacity="0.5"'), kotak(x - 48, y - 196, 96, 190, '#fff3c8', 'rx="16" stroke="#4a6494" stroke-width="14"'), bentuk(`M${x - 66} ${y - 196} L${x} ${y - 262} L${x + 66} ${y - 196} Z`, '#4a6494'), kotak(x - 58, y - 14, 116, 20, '#4a6494', 'rx="8"')); }
for (let i = 0; i < 90; i++) { const x = rnd(X0, X1); const y = rnd(3180, H); add(lonjong(x, y, rnd(14, 26), rnd(7, 12), i % 3 ? '#4a7ae4' : '#dcecff', `opacity="0.9" transform="rotate(${f(rnd(-30, 30))} ${f(x)} ${f(y)})"`)); }
add(grup('filter="url(#lunak)" opacity="0.16"', bentuk(`M${BX - 200} 900 H${BX + 200} L${AXIS + 900} ${H} H${AXIS - 700} Z`, '#e6f4ff')));
rad('halo', [[0, '#e8f5ff', 0.62], [0.6, '#e0f0ff', 0.28], [1, '#e0f0ff', 0]]); add(lonjong(AXIS, 1600, 920, 1600, 'url(#halo)'));
g.bayangKaki('#1a2650', 0.5);
g.simpan();
