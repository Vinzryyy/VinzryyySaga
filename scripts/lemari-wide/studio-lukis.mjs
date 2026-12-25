#!/usr/bin/env node
/** Ai no Iro (Warna Cinta): studio lukis, kanvas-kanvas hati, dan cat yang tumpah jadi pelangi. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { hati } from './alat/benda.mjs';

const g = kanvas('studio-lukis', 191);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, kotak, awan, grup } = g;
const LANTAI = 2920;
lin('dinding', [[0, '#fdf4f0'], [1, '#f4e0dc']]);
lin('langit', [[0, '#8fcdf0'], [1, '#e8f6fb']]);
lin('lantai', [[0, '#e0b48c'], [1, '#b58058']]);
lin('kayu', [[0, '#d9a878'], [1, '#a87448']]);
kabur('luar', 8); kabur('sinar', 28);
const C = ['#f2607c', '#ff9a5c', '#ffcf4c', '#6cc88c', '#5cb4e8', '#a47ce0', '#f78cc0'];
add(penuh(0, LANTAI, 'url(#dinding)'));
// Cat mengalir dari atas dinding.
for (let x = X0, k = 0; x < X1; k++) { const w = rnd(110, 210); const t = rnd(220, 620) * (Math.abs(x + w / 2 - AXIS) < 420 ? 0.55 : 1); add(bentuk(`M${f(x)} 0 h${f(w)} V${f(t)} a${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(-w)} 0 Z`, C[k % 7]), garis(`M${f(x + w * 0.26)} 60 V${f(t - 20)}`, '#ffffff', 13, 'opacity="0.38"')); if (rnd() < 0.5) add(lonjong(x + w / 2, t + w * 0.5 + rnd(60, 150), 17, 26, C[k % 7])); x += w; }
// Jendela besar.
const jendela = (x, w) => { const id = `js${Math.round(x)}`.replace('-', 'n'); def(`<clipPath id="${id}"><rect x="${x}" y="900" width="${w}" height="1300"/></clipPath>`); const j = [kotak(x, 900, w, 1300, 'url(#langit)'), awan(x + w * 0.3, 1200, 110, '#ffffff'), awan(x + w * 0.8, 1420, 80, '#ffffff', 'opacity="0.9"')]; for (let i = 0; i < 9; i++) j.push(lonjong(x + rnd(0, w), rnd(2060, 2200), rnd(130, 220), rnd(120, 190), i % 2 ? '#8fcc84' : '#aede98')); add(grup(`clip-path="url(#${id})"`, grup('filter="url(#luar)"', ...j)), kotak(x, 900, w, 1300, 'none', 'stroke="#ffffff" stroke-width="48"'), ...[1, 2].map((k) => kotak(x + (k * w) / 3 - 12, 900, 24, 1300, '#ffffff')), kotak(x, 1520, w, 24, '#ffffff'), kotak(x - 60, 2190, w + 120, 54, '#d9a878', 'rx="12"')); add(bentuk(`M${x + 60} 2300 H${x + w - 60} L${x + w + 500} ${H} H${x + 300} Z`, '#fff6d8', 'opacity="0.4" filter="url(#sinar)"')); };
jendela(AXIS - 2700, 1300); jendela(AXIS + 2350, 1300); jendela(AXIS - 5300, 1300); jendela(AXIS + 4700, 1300);
// Lukisan di dinding: bercak warna di belakang Eli dan hati di kiri-kanan.
const bercak = (x, y, r, c, n = 13) => { const p = []; for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; const q = r * rnd(0.78, 1.14); p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } let d = `M${f((p[0][0] + p[n - 1][0]) / 2)} ${f((p[0][1] + p[n - 1][1]) / 2)}`; p.forEach(([a, b], k) => { const [c1, c2] = p[(k + 1) % n]; d += ` Q${f(a)} ${f(b)} ${f((a + c1) / 2)} ${f((b + c2) / 2)}`; }); return bentuk(`${d} Z`, c); };
const kanvasLukis = (x, y, w, t, r, isi) => { const id = `kl${Math.round(x)}${Math.round(y)}`.replace('-', 'n'); def(`<clipPath id="${id}"><rect x="${-w / 2}" y="${-t / 2}" width="${w}" height="${t}"/></clipPath>`); add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${r})"><rect x="${-w / 2 - 6}" y="${-t / 2 + 14}" width="${w + 24}" height="${t + 10}" fill="#9a6a5a" opacity="0.28"/><rect x="${-w / 2}" y="${-t / 2}" width="${w}" height="${t}" fill="#fffdfa"/><g clip-path="url(#${id})">${isi}</g><rect x="${-w / 2}" y="${-t / 2}" width="${w}" height="${t}" fill="none" stroke="#e8d4c8" stroke-width="12"/></g>`); };
const isi1 = (w, t, i) => { const s = []; for (let k = 0; k < 7; k++) s.push(bercak(rnd(-w / 2, w / 2), rnd(-t / 2, t / 2), rnd(0.2, 0.34) * w, C[(k + i) % 7])); s.push(hati(0, 0, w * 0.34, '#ffffff')); return s.join(''); };
const isi2 = (w, t, i) => Array.from({ length: 6 }, (_, k) => hati(0, 0, w * (0.5 - k * 0.075), C[(k + i) % 7])).join('');
const isi3 = (w, t, i) => Array.from({ length: 7 }, (_, k) => `<path d="M${-w / 2} ${f(-t / 2 + (k * t) / 7)} q ${w / 4} ${f(-t * 0.06)} ${w / 2} 0 t ${w / 2} 0 v ${f(t / 6)} h ${-w} Z" fill="${C[(k + i) % 7]}"/>`).join('') + hati(0, 0, w * 0.26, '#fffdfa');
const isiSemua = [isi1, isi2, isi3];
[[-830, 1180, 480, 600, -3], [860, 1150, 520, 640, 3], [-960, 1900, 420, 420, 4], [1650, 1200, 560, 700, -2]].forEach(([d, y, w, t, r], i) => kanvasLukis(AXIS + d, y, w, t, r, isiSemua[i % 3](w, t, i)));
add(penuh(2660, 260, '#f9ece6'), penuh(2650, 18, '#e8d0c6'), penuh(LANTAI - 40, 40, '#fffaf6'));
for (let i = 0; i < 90; i++) { const x = rnd(X0, X1); add(`<circle cx="${f(x)}" cy="${f(rnd(2300, 2900))}" r="${f(rnd(6, 20))}" fill="${C[i % 7]}" opacity="0.8"/>`); }
// Lantai dan genangan cat.
add(penuh(LANTAI, H - LANTAI, 'url(#lantai)')); for (let i = -34; i <= 34; i++) add(garis(`M${AXIS + i * 190} ${LANTAI} L${AXIS + i * 300} ${H}`, '#94643e', 6, 'opacity="0.45"'));
const tumpah = (x, y, r, c) => add(`<g transform="translate(${f(x)} ${f(y)}) scale(1 0.24)">${bercak(0, 0, r, c, 11)}<ellipse cx="${f(-r * 0.3)}" cy="${f(-r * 0.4)}" rx="${f(r * 0.26)}" ry="${f(r * 0.14)}" fill="#fff" opacity="0.55"/></g>`);
[[-620, 3400, 210], [-860, 3290, 150], [620, 3420, 240], [860, 3300, 160], [-1500, 3380, 260], [1560, 3400, 250], [-2300, 3260, 230], [2350, 3280, 230], [-3200, 3400, 260], [3200, 3400, 260], [-4200, 3280, 240], [4200, 3300, 240], [5100, 3400, 240], [-5100, 3400, 240]].forEach(([d, y, r], i) => tumpah(AXIS + d, y, r, C[i % 7]));
for (let i = 0; i < 90; i++) add(lonjong(rnd(X0, X1), rnd(2960, H), rnd(8, 24), rnd(4, 8), C[i % 7], 'opacity="0.85"'));
// Kuda-kuda lukis (kanan) dan meja kaleng cat (kiri).
const easel = (x, s, i) => { add(lonjong(x, 3210, 330 * s, 32, '#6a3f24', 'opacity="0.4"'), garis(`M${x - 250 * s} 3200 L${x - 30 * s} ${3200 - 1330 * s} M${x + 250 * s} 3200 L${x + 30 * s} ${3200 - 1330 * s} M${x} 3140 V${3200 - 1430 * s}`, '#a87448', 36 * s)); kanvasLukis(x, 3200 - 850 * s, 640 * s, 700 * s, 0, isiSemua[i](640 * s, 700 * s, i + 2)); add(kotak(x - 350 * s, 3200 - 500 * s, 700 * s, 46 * s, 'url(#kayu)', 'rx="12"')); };
easel(AXIS + 1010, 0.95, 0); easel(AXIS - 1990, 1.05, 1); easel(AXIS + 2150, 1.05, 2); easel(AXIS - 3700, 1.05, 0); easel(AXIS + 3900, 1.05, 1);
const kaleng = (x, y, w, c) => add(kotak(x - w / 2, y - w * 1.05, w, w * 1.05, '#d9dde6', 'rx="10"'), kotak(x - w / 2, y - w * 0.72, w, w * 0.46, c), lonjong(x, y - w * 1.05, w / 2, w * 0.13, '#b4bccb'), lonjong(x, y - w * 1.05, w * 0.43, w * 0.1, c), bentuk(`M${f(x + w * 0.16)} ${f(y - w)} h${f(w * 0.2)} v${f(w * 0.36)} a${f(w * 0.1)} ${f(w * 0.1)} 0 0 1 ${f(-w * 0.2)} 0 Z`, c));
const meja = (x) => { add(lonjong(x, 3210, 460, 34, '#6a3f24', 'opacity="0.4"'), garis(`M${x - 360} 2720 V3190 M${x + 360} 2720 V3190`, '#a87448', 40), kotak(x - 430, 2670, 860, 64, 'url(#kayu)', 'rx="18"'), kotak(x - 360, 2960, 720, 34, 'url(#kayu)', 'rx="10"')); [-320, -170, -20].forEach((d, i) => kaleng(x + d, 2670, 132, C[(i * 2) % 7])); kaleng(x - 95, 2536, 120, C[5]); add(kotak(x + 130, 2500, 150, 170, '#8fd0e0', 'rx="22"')); [[-40, -20, 0], [0, -4, 2], [40, 16, 4], [70, 28, 6]].forEach(([d, r, c]) => add(`<g transform="translate(${x + 200 + d * 0.8} 2520) rotate(${r})"><rect x="-8" y="-190" width="16" height="200" fill="#d9a878"/><rect x="-13" y="-216" width="26" height="34" fill="#b4bccb"/><path d="M-15 -214 Q-22 -270 0 -300 Q22 -270 15 -214 Z" fill="${C[c]}"/></g>`)); [-230, 30, 230].forEach((d, i) => kaleng(x + d, 2960, 116, C[(i + 3) % 7])); };
meja(AXIS - 1120); meja(AXIS + 3050); meja(AXIS - 4600);
rad('halo', [[0, '#fffdf8', 0.72], [0.6, '#fffdf8', 0.4], [1, '#fffdf8', 0]]); add(lonjong(AXIS, 1650, 700, 1400, 'url(#halo)'));
g.bayangKaki('#5a3420', 0.42);
g.simpan();
