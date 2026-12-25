#!/usr/bin/env node
/** Kafe Manis: jendela besar, konter kue, papan menu bergambar, lampu gantung, lantai catur. */
import { AXIS, H, X0, X1, W, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('kafe-manis', 53);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, pakai, grup, awan, kotak } = g;
const LANTAI = 3060;
lin('dinding', [[0, '#fdeedd'], [1, '#f7dcc4']]);
lin('panel', [[0, '#b9d3bd'], [1, '#93b79b']]);
lin('langit', [[0, '#a9dbf2'], [1, '#fdf1da']]);
lin('kayu', [[0, '#c98d5c'], [1, '#9c6238']]);
lin('konter', [[0, '#fff5ea'], [1, '#f3d3c4']]);
lin('etalase', [[0, '#e6f4f6'], [1, '#fff3e2']]);
rad('lampu', [[0, '#fff2c6', 0.85], [0.4, '#ffe09a', 0.3], [1, '#ffe09a', 0]]);
rad('hangat', [[0, '#fff6e2', 0.7], [1, '#fff6e2', 0]]);
kabur('luar', 10);
def('<g id="stroberi"><path d="M0 34 C-40 10 -36 -26 0 -24 C36 -26 40 10 0 34 Z" fill="#e8424f"/><path d="M-20 -22 L0 -34 L20 -22 L0 -14 Z" fill="#5d9a3e"/><circle cx="-10" cy="-2" r="3" fill="#ffe3a0"/><circle cx="10" cy="0" r="3" fill="#ffe3a0"/><circle cx="0" cy="14" r="3" fill="#ffe3a0"/></g>');
def('<g id="kue"><path d="M-110 0 L-110 -90 Q0 -120 110 -90 L110 0 Z" fill="#ffe2b8"/><path d="M-110 -46 H110" stroke="#f08a9c" stroke-width="18"/><path d="M-116 -84 Q-116 -140 0 -140 Q116 -140 116 -84 Q92 -56 70 -84 Q46 -52 22 -84 Q0 -54 -24 -84 Q-48 -52 -70 -84 Q-94 -56 -116 -84 Z" fill="#fffaf2"/><use href="#stroberi" transform="translate(0 -160)"/></g>');
def('<g id="cangkir"><path d="M-60 -90 H60 Q56 0 24 0 H-24 Q-56 0 -60 -90 Z" fill="#fffaf2"/><path d="M58 -76 q 48 4 34 40 q -10 22 -44 18" fill="none" stroke="#fffaf2" stroke-width="13"/><path d="M-59 -60 H59" stroke="#f2a7b8" stroke-width="13"/></g>');
def('<g id="cup"><path d="M-70 0 L-54 80 H54 L70 0 Z" fill="#f2a7b8"/><path d="M-50 4 L-40 78 M-18 4 L-14 78 M18 4 L14 78 M50 4 L40 78" stroke="#dd8298" stroke-width="7"/><path d="M-78 6 Q-84 -50 -36 -52 Q-30 -104 8 -104 Q44 -100 40 -54 Q86 -48 78 6 Z" fill="#fff6ea"/><use href="#stroberi" transform="translate(4 -118) scale(0.8)"/></g>');
add(penuh(0, LANTAI, 'url(#dinding)'));
for (let x = X0; x < X1; x += 190) add(kotak(x, 0, 80, 2300, '#ffffff', 'opacity="0.28"'));
// Jendela besar dengan jalan berpohon di luar.
const jendela = (x, w) => { const j = [kotak(x, 760, w, 1400, 'url(#langit)')]; const id = `kj${Math.round(x)}`; def(`<clipPath id="${id}"><rect x="${x}" y="760" width="${w}" height="1400"/></clipPath>`); j.push(awan(x + w * 0.3, 1020, 84, '#ffffff', 'opacity="0.85"'), awan(x + w * 0.8, 1180, 64, '#ffffff', 'opacity="0.75"')); for (let i = 0; i < 6; i++) j.push(kotak(x + i * w / 5 - 80, 1420 + (i % 3) * 90, w / 5 + 30, 800, ['#f3c1a8', '#f7dfb4', '#d9b7c9', '#bcd4d8'][i % 4]), ...[0, 1, 2].map((r) => kotak(x + i * w / 5, 1520 + (i % 3) * 90 + r * 170, 70, 96, '#fff6dc', 'rx="8"'))); for (let i = 0; i < 9; i++) j.push(lonjong(x + rnd(0, w), rnd(1880, 2020), rnd(120, 200), rnd(110, 170), i % 2 ? '#8fc27c' : '#a9d391')); add(grup(`clip-path="url(#${id})"`, grup('filter="url(#luar)"', ...j))); add(kotak(x, 760, w, 1400, 'none', 'stroke="#fffaf2" stroke-width="44"'), ...Array.from({ length: Math.round(w / 520) - 1 }, (_, k) => kotak(x + ((k + 1) * w) / Math.round(w / 520) - 12, 760, 24, 1400, '#fffaf2')), kotak(x, 1130, w, 22, '#fffaf2'), kotak(x - 60, 2150, w + 120, 56, '#c98d5c', 'rx="12"')); let d = `M${x - 70} 560 H${x + w + 70} L${x + w + 40} 800`; const n = Math.round(w / 170); for (let k = n; k > 0; k--) { const a = x + 40 - 80 + ((k - 0.5) * (w + 80)) / n; const b = x - 40 + ((k - 1) * (w + 80)) / n; d += ` Q${f(a)} 880 ${f(b)} 800`; } add(bentuk(`${d} Z`, '#f2a7b8')); for (let k = 0; k < n; k += 2) add(bentuk(`M${f(x - 70 + (k * (w + 140)) / n)} 560 H${f(x - 70 + ((k + 1) * (w + 140)) / n)} L${f(x - 40 + ((k + 1) * (w + 80)) / n)} 800 Q${f(x - 40 + ((k + 0.5) * (w + 80)) / n)} 880 ${f(x - 40 + (k * (w + 80)) / n)} 800 Z`, '#fffaf2')); };
jendela(AXIS - 2350, 1560); jendela(AXIS - 5000, 1900); jendela(AXIS + 3700, 1700);
// Papan menu bergambar (kanan) + rak cangkir.
const PM = AXIS + 560;
add(kotak(PM, 760, 1180, 760, '#8a5a3a', 'rx="24"'), kotak(PM + 36, 796, 1108, 688, '#38453f', 'rx="10"'), garis(`M${PM + 400} 880 q 60 -50 120 0 t 120 0 t 120 0`, '#ffe3a0', 9));
add(grup('opacity="0.95"', pakai('cangkir', PM + 210, 1110, 1.05), pakai('kue', PM + 590, 1120, 1), pakai('cup', PM + 960, 1070, 1.0)));
for (let k = 0; k < 3; k++) add(garis(`M${PM + 120 + k * 370} 1200 h 190 M${PM + 120 + k * 370} 1250 h 130`, '#f7efe0', 9, 'opacity="0.7"'), garis(`M${PM + 150 + k * 370} 1370 c -34 -34 -70 6 0 50 c 70 -44 34 -84 0 -50`, ['#f2a7b8', '#ffd05a', '#a9d391'][k], 9));
const rak = (x, w, y = 1700) => { add(kotak(x, y, w, 36, 'url(#kayu)', 'rx="8"')); for (let k = 0; k < Math.floor(w / 190); k++) { const xx = x + 110 + k * 190; if (k % 3 === 2) add(kotak(xx - 52, y - 150, 104, 150, '#fffaf2', 'rx="20" opacity="0.95"'), kotak(xx - 46, y - 80, 92, 74, ['#c98d5c', '#f2a7b8', '#a9d391'][k % 3 === 2 ? Math.floor(k / 3) % 3 : 0], 'rx="14"'), kotak(xx - 58, y - 172, 116, 34, '#b87446', 'rx="12"')); else add(pakai('cangkir', xx, y, 0.95)); } };
rak(PM + 10, 1160); rak(AXIS + 2200, 1240, 1240); rak(AXIS + 2200, 1240, 1640);
// Panel hijau bawah dinding.
add(penuh(2280, LANTAI - 2280, 'url(#panel)'), penuh(2250, 44, '#fffaf2'));
for (let x = X0 + 40; x < X1; x += 420) add(kotak(x, 2400, 340, 520, 'none', 'rx="10" stroke="#d8e8d6" stroke-width="10" opacity="0.8"'));
add(penuh(LANTAI - 60, 60, '#fffaf2'));
// Lantai catur berperspektif.
add(penuh(LANTAI, H - LANTAI, '#fbeadb'));
const T = [LANTAI, 3110, 3180, 3280, 3410, 3600];
for (let r = 0; r < 5; r++) for (let k = -30; k < 30; k++) if ((k + r) % 2 === 0) { const p = (y) => 210 + ((y - LANTAI) / (H - LANTAI)) * 130; const [a, b] = [p(T[r]), p(T[r + 1])]; add(bentuk(`M${f(AXIS + k * a)} ${T[r]} L${f(AXIS + (k + 1) * a)} ${T[r]} L${f(AXIS + (k + 1) * b)} ${T[r + 1]} L${f(AXIS + k * b)} ${T[r + 1]} Z`, '#e9a9a4', 'opacity="0.75"')); }
// Konter + etalase kue (kanan).
const K = AXIS + 760;
add(lonjong(K + 1000, 3230, 1260, 60, '#8a4a3a', 'opacity="0.3"'), kotak(K, 2300, 2100, 920, 'url(#konter)', 'rx="26"'), kotak(K - 40, 2240, 2180, 70, 'url(#kayu)', 'rx="20"'));
add(kotak(K + 60, 2400, 1300, 640, 'url(#etalase)', 'rx="22" stroke="#d9a07c" stroke-width="16"'), kotak(K + 70, 2700, 1280, 18, '#d9a07c'));
for (let k = 0; k < 5; k++) add(pakai(k % 2 ? 'cup' : 'kue', K + 200 + k * 256, k % 2 ? 2618 : 2696, 0.95), pakai(k % 2 ? 'kue' : 'cup', K + 200 + k * 256, k % 2 ? 3024 : 2946, 0.95));
add(bentuk(`M${K + 140} 3030 L${K + 420} 2410 H${K + 560} L${K + 280} 3030 Z`, '#ffffff', 'opacity="0.28"'));
for (let k = 0; k < 3; k++) add(kotak(K + 1440 + k * 210, 2410, 170, 620, 'none', 'rx="10" stroke="#e8b8a4" stroke-width="10"'));
add(pakai('kue', K + 300, 2210, 1.25), bentuk(`M${K + 110} 2236 Q${K + 110} 1900 ${K + 300} 1900 Q${K + 490} 1900 ${K + 490} 2236 Z`, '#ffffff', 'opacity="0.35" stroke="#ffffff" stroke-width="8"'), `<circle cx="${K + 300}" cy="1886" r="20" fill="#d9a441"/>`, kotak(K + 90, 2216, 420, 26, '#fffaf2', 'rx="12"'));
add(kotak(K + 1180, 1830, 620, 410, '#e6e0dc', 'rx="40"'), kotak(K + 1180, 1830, 620, 96, '#d06a72', 'rx="40"'), kotak(K + 1260, 2010, 460, 230, '#5a4a48', 'rx="16"'), `<circle cx="${K + 1300}" cy="1970" r="24" fill="#fffaf2"/><circle cx="${K + 1680}" cy="1970" r="24" fill="#fffaf2"/>`, kotak(K + 1420, 2010, 140, 60, '#c8c0bc', 'rx="10"'), pakai('cangkir', K + 1490, 2236, 0.9), pakai('cangkir', K + 1330, 1830, 0.7), pakai('cangkir', K + 1480, 1830, 0.7), pakai('cangkir', K + 1630, 1830, 0.7));
// Meja bundar + dua kursi (kiri).
const meja = (x) => { for (const a of [-1, 1]) add(lonjong(x + a * 470, 3240, 210, 28, '#8a4a3a', 'opacity="0.3"'), garis(`M${x + a * 470 - 130} 3236 L${x + a * 470 - 100} 2830 M${x + a * 470 + 130} 3236 L${x + a * 470 + 100} 2830`, '#8a5a3a', 26), lonjong(x + a * 470, 2820, 170, 44, '#e98a98'), garis(`M${x + a * 600} 2810 Q${x + a * 660} 2500 ${x + a * 590} 2330 Q${x + a * 500} 2270 ${x + a * 470} 2360`, '#8a5a3a', 24)); add(lonjong(x, 3290, 330, 40, '#8a4a3a', 'opacity="0.35"'), kotak(x - 20, 2560, 40, 690, '#b0b0b6'), lonjong(x, 3266, 190, 34, '#9a9aa2'), lonjong(x, 2566, 430, 74, '#b87f54'), lonjong(x, 2546, 430, 74, '#efc79f'), lonjong(x - 150, 2540, 150, 30, '#f7dfe2'), pakai('kue', x - 150, 2536, 0.9), pakai('cangkir', x + 150, 2548, 0.95), garis(`M${x + 130} 2430 q -24 -40 0 -80 q 24 -40 0 -80 M${x + 176} 2430 q -24 -40 0 -80`, '#ffffff', 9, 'opacity="0.75"')); };
meja(AXIS - 1220); meja(AXIS - 3300); meja(AXIS + 4500);
// Lampu gantung, tanaman gantung.
for (const [d, y] of [[-620, 560], [560, 520], [1620, 560], [-1500, 480], [2400, 520], [3300, 560], [-3600, 500], [4300, 520], [-4700, 560]]) { const x = AXIS + d; add(garis(`M${x} 0 V${y - 120}`, '#6a4a3a', 10), lonjong(x, y + 90, 420, 420, 'url(#lampu)'), bentuk(`M${x - 150} ${y} Q${x - 130} ${y - 150} ${x} ${y - 150} Q${x + 130} ${y - 150} ${x + 150} ${y} Z`, d % 4 ? '#93b79b' : '#e98a98'), `<circle cx="${x}" cy="${y + 12}" r="44" fill="#fff6d2"/>`); }
for (const d of [-1010, 1020, -2700, 2900]) { const x = AXIS + d; add(garis(`M${x} 0 V330`, '#a8845e', 8), bentuk(`M${x - 90} 330 H${x + 90} L${x + 64} 450 H${x - 64} Z`, '#d98a5c')); for (let k = 0; k < 9; k++) { const l = rnd(160, 420); const a = (k - 4) * 26; add(garis(`M${f(x + a * 0.6)} 334 Q${f(x + a * 2)} 380 ${f(x + a * 1.9)} ${f(400 + l * 0.6)}`, '#6fa566', 9)); for (let m = 0; m < 4; m++) add(lonjong(x + a * 1.8 + rnd(-10, 10), 390 + m * l * 0.17, 24, 15, m % 2 ? '#8fc27c' : '#6fa566', `transform="rotate(${f(rnd(-40, 40))} ${f(x + a * 1.8)} ${f(390 + m * l * 0.17)})"`)); } }
add(lonjong(AXIS, 1400, 1150, 1400, 'url(#hangat)'));
g.bayangKaki('#7a3a30', 0.36);
void W;
g.simpan();
