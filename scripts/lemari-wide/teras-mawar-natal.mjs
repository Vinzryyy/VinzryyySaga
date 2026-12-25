#!/usr/bin/env node
/** Manatsu no Christmas Rose: teras putih di tepi laut musim panas, semak mawar Natal (hellebore) bersalju. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { simbolDaun } from './alat/benda.mjs';

const g = kanvas('teras-mawar-natal', 151);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, kotak, pakai, awan } = g;
const LAUT = 1980; const LANTAI = 2900;
lin('langit', [[0, '#5a8fd0'], [0.5, '#a9cdf0'], [0.85, '#f7d9e4'], [1, '#ffe6d0']]);
lin('laut', [[0, '#a4dce4'], [0.4, '#4fb0c8'], [1, '#2f86ac']]);
lin('awanW', [[0, '#ffffff'], [1, '#e4def0']]);
lin('batu', [[0, '#fffaf6'], [1, '#d9cfdc']]);
lin('lantai', [[0, '#f0e6ec'], [1, '#c4b4cc']]);
lin('hijau', [[0, '#5d9a7c'], [1, '#2f6058']]);
rad('surya', [[0, '#fffbe4', 1], [0.2, '#fff0b8', 0.7], [1, '#ffe8b8', 0]]);
rad('cahaya', [[0, '#fff0c4', 0.9], [0.25, '#ffd98c', 0.4], [1, '#ffd98c', 0]]);
kabur('tipis', 7);
def(simbolDaun);
const kel = (c) => Array.from({ length: 5 }, (_, k) => `<path d="M0 0 Q-46 -34 -22 -72 Q0 -92 22 -72 Q46 -34 0 0 Z" fill="${c}" transform="rotate(${k * 72})"/>`).join('');
const helebor = (id, c, c2, t) => def(`<g id="${id}">${kel(c)}<g transform="scale(0.62) rotate(36)">${kel(c2)}</g><circle r="19" fill="${t}"/>${Array.from({ length: 9 }, (_, k) => `<circle cx="${f(Math.cos(k * 0.7) * 27)}" cy="${f(Math.sin(k * 0.7) * 27)}" r="6" fill="#f2cc5a"/>`).join('')}</g>`);
helebor('hb', '#ffffff', '#f6eaf2', '#b9cf6a'); helebor('hm', '#d64a6c', '#ee8aa0', '#f4e0a0');
add(penuh(0, LAUT + 10, 'url(#langit)'), lonjong(AXIS - 820, 760, 1300, 1300, 'url(#surya)'), `<circle cx="${AXIS - 820}" cy="760" r="150" fill="#fffdf0"/>`);
for (const [d, y, s] of [[950, 700, 190], [-2300, 520, 230], [2300, 1050, 250], [-3700, 1050, 250], [3900, 560, 240], [5000, 1200, 220], [-5000, 560, 220], [-1700, 1350, 150]]) add(awan(AXIS + d, y, s, 'url(#awanW)', 'opacity="0.92"'));
add(bentuk(`M${AXIS + 1500} ${LAUT + 4} Q${AXIS + 2100} 1720 ${AXIS + 2900} 1830 Q${AXIS + 3500} 1740 ${AXIS + 4100} ${LAUT + 4} Z`, '#8fb0cc', 'opacity="0.8"'), penuh(LAUT, 960, 'url(#laut)'));
for (let i = 0; i < 260; i++) { const u = rnd(); const y = LAUT + 14 + u * 760; const l = rnd(60, 200) * (0.4 + (y - LAUT) / 500); add(garis(`M${f(rnd(X0, X1))} ${f(y)} q ${f(l / 4)} -9 ${f(l / 2)} 0 t ${f(l / 2)} 0`, i % 3 ? '#e4faff' : '#2a7aa0', 5, `opacity="${f(rnd(0.3, 0.65))}"`)); }
for (let i = 0; i < 90; i++) { const u = rnd(); const y = LAUT + 8 + u * 640; add(lonjong(AXIS - 820 + rnd(-1, 1) * (60 + (y - LAUT) * 0.5), y, rnd(20, 70), rnd(3, 6), '#fffbe4', 'opacity="0.8"')); }
const bx = AXIS + 760; add(bentuk(`M${bx - 8} 1760 V1970 H${bx - 140} Q${bx - 80} 1860 ${bx - 8} 1760 Z`, '#ffffff'), bentuk(`M${bx + 8} 1800 Q${bx + 90} 1880 ${bx + 96} 1970 H${bx + 8} Z`, '#ffd4dc'), bentuk(`M${bx - 150} 1984 H${bx + 116} L${bx + 76} 2030 H${bx - 110} Z`, '#c8586c'));
// Lantai teras + pagar langkan.
add(penuh(LANTAI, H - LANTAI, 'url(#lantai)'));
for (let r = 0; r < 6; r++) add(penuh(LANTAI + 60 + r * 60 + r * r * 14, 5, '#a896b4', 'opacity="0.5"'));
for (let i = -30; i <= 30; i++) add(garis(`M${AXIS + i * 230} ${LANTAI} L${AXIS + i * 350} ${H}`, '#a896b4', 5, 'opacity="0.45"'));
for (let x = X0; x < X1; x += 150) add(bentuk(`M${f(x + 40)} 2860 Q${f(x + 6)} 2760 ${f(x + 46)} 2660 Q${f(x + 62)} 2600 ${f(x + 40)} 2540 H${f(x + 100)} Q${f(x + 78)} 2600 ${f(x + 94)} 2660 Q${f(x + 134)} 2760 ${f(x + 100)} 2860 Z`, 'url(#batu)'));
add(penuh(2470, 80, 'url(#batu)'), penuh(2550, 12, '#c4b4cc'), penuh(2850, 70, 'url(#batu)'), penuh(2912, 12, '#b3a2bc'));
const salju = (x, y, w, h = 34) => { let d = `M${f(x)} ${y} Q${f(x)} ${y - h} ${f(x + h)} ${y - h} H${f(x + w - h)} Q${f(x + w)} ${y - h} ${f(x + w)} ${y}`; const n = Math.max(2, Math.round(w / 110)); for (let k = n; k > 0; k--) d += ` q${f(-w / n / 2)} ${f(rnd(22, 62))} ${f(-w / n)} 0`; return bentuk(`${d} Z`, '#ffffff'); };
for (let x = X0; x < X1; x += 940) add(salju(x + rnd(0, 120), 2478, rnd(420, 760)));
// Pilar dan lengkung gazebo.
const PIL = [-5000, -3500, -2150, -960, 960, 2150, 3500, 5000];
for (const d of PIL) { const x = AXIS + d; add(lonjong(x, 3130, 170, 26, '#8f7ea0', 'opacity="0.4"'), kotak(x - 62, 640, 124, 2440, 'url(#batu)'), kotak(x + 24, 640, 38, 2440, '#c9bccf', 'opacity="0.7"'), kotak(x - 100, 3040, 200, 90, 'url(#batu)', 'rx="14"'), kotak(x - 96, 600, 192, 70, 'url(#batu)', 'rx="14"')); }
for (let k = 0; k < PIL.length - 1; k++) { const a = AXIS + PIL[k]; const b = AXIS + PIL[k + 1]; add(garis(`M${a} 640 Q${(a + b) / 2} ${k === 3 ? 60 : 160} ${b} 640`, '#f4ecf2', 70), garis(`M${a} 676 Q${(a + b) / 2} ${k === 3 ? 100 : 200} ${b} 676`, '#c9bccf', 12)); }
add(penuh(0, 150, 'url(#batu)'), penuh(150, 16, '#c9bccf'));
for (const d of PIL) add(salju(AXIS + d - 110, 604, 220, 30));
// Sulur mawar Natal pada pilar tengah + lengkungnya.
const rangkai = (x, y, i) => { for (let k = 0; k < 3; k++) add(pakai('dn', x + rnd(-40, 40), y + rnd(-40, 40), rnd(0.9, 1.4), rnd(0, 360), `fill="${['#5d9a7c', '#3f7a68', '#7ab894'][(i + k) % 3]}"`)); add(pakai(i % 4 === 1 ? 'hm' : 'hb', x + rnd(-24, 24), y + rnd(-24, 24), rnd(0.62, 0.95), rnd(0, 72))); };
for (const s of [-1, 1]) for (let y = 720, i = 0; y < 2980; y += 105, i++) rangkai(AXIS + s * 960 + Math.sin(y * 0.008) * 46, y, i);
for (let k = 0; k <= 22; k++) { const t = k / 22; rangkai((1 - t) ** 2 * (AXIS - 960) + 2 * (1 - t) * t * AXIS + t * t * (AXIS + 960), (1 - t) ** 2 * 640 + 2 * (1 - t) * t * 60 + t * t * 640, k); }
// Semak di pot besar, bersalju di puncaknya.
const pot = (x, s) => { add(lonjong(x, 3270, 330 * s, 40 * s, '#8f7ea0', 'opacity="0.45"')); for (let k = 0; k < 16; k++) add(lonjong(x + rnd(-230, 230) * s, 3270 - rnd(420, 700) * s, rnd(90, 130) * s, rnd(70, 110) * s, k % 2 ? 'url(#hijau)' : '#4a8a72')); for (let k = 0; k < 5; k++) add(lonjong(x + (k - 2) * 100 * s, 3270 - (730 - Math.abs(k - 2) * 46) * s, 92 * s, 40 * s, '#ffffff')); for (let k = 0; k < 15; k++) add(pakai(k % 4 === 3 ? 'hm' : 'hb', x + rnd(-260, 260) * s, 3270 - rnd(380, 690) * s, rnd(0.8, 1.15) * s, rnd(0, 72))); add(bentuk(`M${f(x - 200 * s)} ${f(3270 - 380 * s)} H${f(x + 200 * s)} L${f(x + 140 * s)} 3270 H${f(x - 140 * s)} Z`, 'url(#batu)'), kotak(x - 226 * s, 3270 - 420 * s, 452 * s, 66 * s, 'url(#batu)', 'rx="20"'), salju(x - 220 * s, 3270 - 410 * s, 440 * s, 22)); };
for (const [d, s] of [[-700, 0.62], [700, 0.62], [-1560, 1.1], [1560, 1.1], [-2820, 1.1], [2820, 1.1], [-4250, 1.1], [4250, 1.1]]) pot(AXIS + d, s);
for (let i = 0; i < 150; i++) { const r = rnd(5, 15); add(`<circle cx="${f(rnd(X0, X1))}" cy="${f(rnd(100, 3300))}" r="${f(r)}" fill="#ffffff" opacity="${f(rnd(0.5, 0.95))}"/>`); }
for (let i = 0; i < 26; i++) add(lonjong(rnd(X0, X1), rnd(3020, H), rnd(90, 260), rnd(8, 20), '#ffffff', 'opacity="0.75"'));
rad('halo', [[0, '#fffaf4', 0.5], [1, '#fffaf4', 0]]); add(lonjong(AXIS, 1500, 900, 1400, 'url(#halo)'));
g.bayangKaki('#5a4670', 0.42);
g.simpan();
