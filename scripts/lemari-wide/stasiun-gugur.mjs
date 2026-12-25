#!/usr/bin/env node
/** Stasiun Musim Gugur: peron kecil beratap kayu, maple jingga, bangku dengan koper, kereta menunggu di seberang. */
import { AXIS, H, X0, X1, W, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('stasiun-gugur', 41);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, pakai, grup, bukit, kotak } = g;
const PERON = 2960;
lin('langit', [[0, '#9cc4d8'], [0.5, '#f0dcc0'], [1, '#ffd9a0']]);
lin('peron', [[0, '#d9cbb8'], [1, '#b19c86']]);
lin('kayu', [[0, '#8a5a3c'], [1, '#5f3a28']]);
lin('kayuD', [[0, '#5f3a28'], [0.5, '#8f6142'], [1, '#5f3a28']], true);
lin('bodi', [[0, '#fff4dc'], [1, '#efd9b4']]);
lin('kaca', [[0, '#cfe6ee'], [1, '#f7dcae']]);
rad('sinar', [[0, '#fff3cf', 0.8], [1, '#ffe2a0', 0]]);
kabur('jauh', 16); kabur('tipis', 6);
def('<g id="daun"><path d="M0 -58 L14 -26 L46 -40 L36 -8 L62 6 L30 18 L34 46 L4 32 L0 66 L-4 32 L-34 46 L-30 18 L-62 6 L-36 -8 L-46 -40 L-14 -26 Z"/></g>');
add(penuh(0, 2700, 'url(#langit)'));
add(lonjong(AXIS + 500, 900, 2300, 1700, 'url(#sinar)'));
add(bukit(1900, 150, 1100, 2700, '#d79a72', 'filter="url(#jauh)" opacity="0.75"'), bukit(2080, 120, 760, 2700, '#c97a4e', 'filter="url(#jauh)"'));
// Pohon maple: tajuk dari gumpalan daun, tiga warna.
const WARNA = [['#b8402e', '#d9583a', '#f0834a'], ['#c9682c', '#e98f38', '#ffbd5a'], ['#a8342e', '#cf4b38', '#ee7a50'], ['#d08a2c', '#efb040', '#ffd873']];
const pohon = (x, y, s, w, lain = '') => { const j = [bentuk(`M${f(x - 46 * s)} ${y} Q${f(x - 20 * s)} ${f(y - 560 * s)} ${f(x - 30 * s)} ${f(y - 1000 * s)} L${f(x + 30 * s)} ${f(y - 1000 * s)} Q${f(x + 16 * s)} ${f(y - 500 * s)} ${f(x + 52 * s)} ${y} Z`, '#6a4636'), garis(`M${f(x)} ${f(y - 700 * s)} L${f(x - 260 * s)} ${f(y - 1060 * s)} M${f(x)} ${f(y - 640 * s)} L${f(x + 270 * s)} ${f(y - 1010 * s)}`, '#6a4636', f(34 * s))];
  for (let l = 0; l < 3; l++) for (let i = 0; i < 26 - l * 4; i++) { const a = rnd(0, 6.283); const r = Math.sqrt(rnd()) * (1 - l * 0.12); j.push(lonjong(x + Math.cos(a) * r * 560 * s - l * 40 * s, y - 1270 * s + Math.sin(a) * r * 430 * s - l * 70 * s, rnd(90, 170) * s * (1 - l * 0.2), rnd(76, 130) * s * (1 - l * 0.2), WARNA[w][l], `opacity="${l ? 0.9 : 1}"`)); }
  add(grup(lain, ...j)); };
for (let i = 0; i < 13; i++) pohon(X0 + 300 + i * 900 + rnd(-140, 140), 2640, rnd(0.85, 1.1), i % 4, 'filter="url(#tipis)"');
// Pagar kayu, semak, rel, dan bantalan di seberang peron.
for (let x = X0; x < X1; x += 130) add(kotak(x, 2380, 34, 290, '#a87a58'));
add(penuh(2430, 30, '#b98a66'), penuh(2560, 30, '#b98a66'));
add(penuh(2660, 310, '#8d7a6c'));
for (let i = 0; i < 500; i++) add(lonjong(rnd(X0, X1), rnd(2670, 2950), rnd(8, 20), rnd(5, 11), i % 2 ? '#a5917f' : '#75645a'));
for (let x = X0; x < X1; x += 190) add(kotak(x, 2760, 96, 130, '#5a4034', 'rx="6"'));
add(penuh(2768, 14, '#d8d2ca'), penuh(2782, 8, '#6a625c'), penuh(2856, 18, '#e6e0d8'), penuh(2874, 10, '#6a625c'));
// Kereta kecil krem-marun di kanan, dan satu lagi jauh di kiri.
const kereta = (x, n) => { const j = [kotak(x, 1560, n, 1140, 'url(#bodi)', 'rx="70"'), kotak(x, 2250, n, 330, '#8f2f38'), kotak(x, 2220, n, 22, '#d9a441'), kotak(x + 30, 1520, n - 60, 70, '#6a4a44', 'rx="30"')]; for (let k = x + 130; k < x + n - 380; k += 470) { if (Math.round((k - x) / 470) % 3 === 1) j.push(kotak(k, 1720, 330, 900, '#7a2832', 'rx="16"'), kotak(k + 26, 1780, 132, 460, 'url(#kaca)', 'rx="14"'), kotak(k + 172, 1780, 132, 460, 'url(#kaca)', 'rx="14"')); else j.push(kotak(k, 1770, 340, 360, 'url(#kaca)', 'rx="26" stroke="#7a5a44" stroke-width="16"'), kotak(k + 162, 1770, 14, 360, '#7a5a44'), bentuk(`M${k + 30} 2110 L${k + 130} 1790 L${k + 190} 1790 L${k + 90} 2110 Z`, '#ffffff', 'opacity="0.4"')); } for (let k = x + 200; k < x + n - 100; k += 380) j.push(`<circle cx="${k}" cy="2740" r="78" fill="#3a302e"/><circle cx="${k}" cy="2740" r="34" fill="#8a7c74"/>`); add(j.join('')); };
kereta(AXIS + 1330, 5200);
// Peron: tepi, garis kuning pemandu, ubin.
add(penuh(PERON - 40, 60, '#8f7a68'), penuh(PERON, H - PERON, 'url(#peron)'), penuh(PERON, 16, '#efe4d4'));
add(penuh(PERON + 60, 74, '#f0b93a')); for (let x = X0; x < X1; x += 74) add(kotak(x, PERON + 60, 6, 74, '#c48f22'), `<circle cx="${f(x + 40)}" cy="${PERON + 84}" r="10" fill="#ffd66e"/><circle cx="${f(x + 40)}" cy="${PERON + 112}" r="10" fill="#ffd66e"/>`);
for (const y of [3190, 3300, 3430]) add(penuh(y, 5, '#8f7a68', 'opacity="0.55"'));
for (let i = -26; i <= 26; i++) add(garis(`M${AXIS + i * 210} ${PERON + 134} L${AXIS + i * 290} ${H}`, '#8f7a68', 5, 'opacity="0.45"'));
// Tiang kayu + atap peron dengan papan bergambar daun.
for (const d of [-5000, -3600, -2250, -1010, 1290, 2350, 3700, 5050]) { const x = AXIS + d; add(lonjong(x, 3180, 130, 24, '#5a4034', 'opacity="0.35"'), kotak(x - 44, 420, 88, 2760, 'url(#kayuD)'), kotak(x - 66, 3080, 132, 100, '#5f3a28', 'rx="8"'), garis(`M${x} 860 L${x - 300} 470 M${x} 860 L${x + 300} 470`, '#6e452e', 46)); }
add(penuh(0, 330, '#4e2f22'), penuh(330, 100, 'url(#kayu)'), penuh(430, 18, '#3c2419'));
for (let x = X0; x < X1; x += 260) add(kotak(x, 0, 60, 330, '#6a4230'), kotak(x, 330, 60, 120, '#9a6a48'));
const PX = AXIS + 860;
add(garis(`M${PX - 210} 440 V640 M${PX + 210} 440 V640`, '#3c2c26', 14), kotak(PX - 300, 640, 600, 260, '#fff6e2', 'rx="26" stroke="#8f2f38" stroke-width="20"'), kotak(PX - 290, 800, 580, 40, '#d9a441'), pakai('daun', PX - 170, 726, 1, 14, 'fill="#d9583a"'), pakai('daun', PX, 722, 1.1, -8, 'fill="#efb040"'), pakai('daun', PX + 170, 726, 1, 20, 'fill="#a8342e"'));
const JX = AXIS - 1630;
add(garis(`M${JX} 440 V600`, '#3c2c26', 16), `<circle cx="${JX}" cy="770" r="176" fill="#3c2c26"/><circle cx="${JX}" cy="770" r="150" fill="#fffaf0"/>`, Array.from({ length: 12 }, (_, k) => `<rect x="${JX - 6}" y="640" width="12" height="${k % 3 ? 22 : 36}" fill="#3c2c26" transform="rotate(${k * 30} ${JX} 770)"/>`).join(''), garis(`M${JX} 770 L${JX - 52} 716 M${JX} 770 L${JX + 82} 720`, '#8f2f38', 14));
// Bangku + koper + syal (kiri), mesin minuman (kanan).
const bangku = (x) => add(lonjong(x, 3170, 480, 34, '#5a4034', 'opacity="0.35"'), kotak(x - 440, 2560, 880, 50, '#a8663e', 'rx="14"'), kotak(x - 440, 2640, 880, 50, '#94552f', 'rx="14"'), kotak(x - 470, 2830, 940, 64, '#b87446', 'rx="18"'), ...[-390, 340].map((d) => kotak(x + d, 2540, 40, 620, '#4a3a34', 'rx="10"')));
bangku(AXIS - 1420); bangku(AXIS + 2850); bangku(AXIS - 4300);
const KX = AXIS - 1240;
add(kotak(KX, 2570, 300, 262, '#8f2f38', 'rx="30"'), garis(`M${KX + 100} 2572 v -44 h 100 v 44`, '#5a1c24', 18), kotak(KX + 50, 2570, 26, 262, '#d9a441'), kotak(KX + 224, 2570, 26, 262, '#d9a441'));
const MX = AXIS + 1560;
add(lonjong(MX + 260, 3170, 380, 34, '#5a4034', 'opacity="0.4"'), kotak(MX, 1960, 520, 1200, '#c8453e', 'rx="30"'), kotak(MX + 40, 2010, 440, 620, '#fff8ea', 'rx="16"'));
for (let r = 0; r < 3; r++) { for (let k = 0; k < 5; k++) add(kotak(MX + 66 + k * 80, 2050 + r * 190, 54, 120, ['#7fb6cf', '#f0a060', '#8fc49d', '#f2a7b8', '#ffd05a'][(k + r * 2) % 5], 'rx="14"'), kotak(MX + 72 + k * 80, 2040 + r * 190, 42, 18, '#fffdf8', 'rx="6"')); add(kotak(MX + 50, 2176 + r * 190, 420, 12, '#c9b79c')); }
add(kotak(MX + 60, 2920, 400, 130, '#5a1c24', 'rx="16"'), kotak(MX + 370, 2690, 70, 130, '#fff8ea', 'rx="12"'));
// Daun gugur di peron.
for (let i = 0; i < 230; i++) { const y = rnd(PERON + 20, H); const x = rnd(X0, X1); if (Math.abs(x - AXIS) < 330 && y > 3200 && y < 3360) continue; add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(rnd(0.5, 1))} ${f(rnd(0.25, 0.5))}) rotate(${f(rnd(0, 360))})"><use href="#daun" fill="${['#d9583a', '#efb040', '#a8342e', '#e98f38', '#ffbd5a'][i % 5]}"/></g>`); }
add(bentuk(`M${AXIS - 300} 450 L${AXIS + 1100} 450 L${AXIS + 500} ${H} L${AXIS - 1500} ${H} Z`, '#fff0c4', 'opacity="0.13"'));
rad('hangat', [[0, '#ffeec4', 0.38], [1, '#ffeec4', 0]]);
add(lonjong(AXIS, 1500, 1200, 1500, 'url(#hangat)'));
g.bayangKaki('#4a2c1c', 0.42);
void W;
g.simpan();
