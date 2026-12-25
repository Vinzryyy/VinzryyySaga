#!/usr/bin/env node
/** Negeri Awan: langit permen, pelangi, bulan sabit, bintang gantung, istana mungil, berdiri di atas awan. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('negeri-awan', 97);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, pakai, kotak } = g;
lin('langit', [[0, '#a9b6f2'], [0.35, '#d3bdf3'], [0.65, '#fbcbe0'], [1, '#fff0dc']]);
lin('a1', [[0, '#ffffff'], [1, '#f3d5ec']]);
lin('a2', [[0, '#fff7fb'], [1, '#d9cbf5']]);
lin('a3', [[0, '#ffffff'], [0.6, '#ffe6f0'], [1, '#e9d3f6']]);
[['d1', '#eedcf6'], ['d2', '#fbe6f2'], ['d3', '#fff0f6']].forEach(([n, c]) => lin(n, [[0, c, 0], [0.45, c, 1]]));
lin('bulan', [[0, '#fff6cf'], [1, '#ffd98a']]);
rad('sinar', [[0, '#fffdf4', 0.85], [1, '#fffdf4', 0]]);
rad('kilau', [[0, '#fff6c8', 0.7], [1, '#fff6c8', 0]]);
kabur('lembut', 7); kabur('jauh', 13);
def(`<path id="bintang" d="${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 46 : 92; return `${i ? 'L' : 'M'}${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`; }).join(' ')} Z" stroke-width="30" stroke-linejoin="round"/>`);
def('<path id="hati" d="M0 60 C-110 -10 -66 -94 0 -40 C66 -94 110 -10 0 60 Z"/>');
add(penuh(0, H, 'url(#langit)'));
add(lonjong(AXIS, 1500, 2700, 1900, 'url(#sinar)', 'opacity="0.7"'));
// Pelangi.
['#ff9fb4', '#ffc795', '#ffeb9e', '#b5e8b8', '#a5d6f7', '#c9b4f5'].forEach((c, i) => add(`<circle cx="${AXIS}" cy="2700" r="${2080 - i * 76}" fill="none" stroke="${c}" stroke-width="80" opacity="0.62"/>`));
for (let i = 0; i < 150; i++) add(lonjong(rnd(X0, X1), rnd(40, 2100), rnd(3, 9), rnd(3, 9), '#ffffff', `opacity="${f(rnd(0.4, 0.95))}"`));
// Awan gumpal acak: alas dari banyak lingkaran.
const gumpal = (x, y, w, h, warna, n, lain = '') => { const j = []; for (let k = 0; k < n; k++) { const t = k / (n - 1); const p = Math.sin(t * Math.PI); const r = h * (0.34 + 0.5 * p) * rnd(0.82, 1.14); j.push(`<circle cx="${f(x - w / 2 + t * w)}" cy="${f(y - p * h * 0.42 + rnd(-14, 14))}" r="${f(r)}"/>`); } add(`<g fill="${warna}" ${lain}>${j.join('')}<rect x="${f(x - w / 2)}" y="${f(y)}" width="${w}" height="${f(h * 0.36)}" rx="${f(h * 0.18)}"/></g>`); };
for (const [d, y, w, h] of [[-4500, 1300, 1300, 330], [-2900, 760, 1100, 260], [3000, 900, 1200, 300], [4700, 1500, 1400, 340], [-1500, 1650, 800, 210], [1700, 1720, 860, 220]]) gumpal(AXIS + d, y, w, h, 'url(#a2)', 9, 'opacity="0.8" filter="url(#lembut)"');
// Bulan sabit dengan kelinci tidur (kanan atas).
const BX = AXIS + 940; const BY = 700;
add(lonjong(BX, BY, 620, 620, 'url(#kilau)'), bentuk(`M${BX - 40} ${BY - 300} A300 300 0 1 0 ${BX + 270} ${BY + 130} A236 236 0 1 1 ${BX - 40} ${BY - 300} Z`, 'url(#bulan)'));
add(`<g transform="translate(${BX - 10} ${BY + 160})"><ellipse cx="0" cy="0" rx="120" ry="74" fill="#ffffff"/><circle cx="-104" cy="-28" r="66" fill="#ffffff"/><ellipse cx="-90" cy="-104" rx="22" ry="66" fill="#ffffff" transform="rotate(34 -90 -104)"/><ellipse cx="-128" cy="-100" rx="22" ry="66" fill="#ffffff" transform="rotate(12 -128 -100)"/><ellipse cx="-124" cy="-98" rx="10" ry="44" fill="#ffc4d6" transform="rotate(12 -128 -100)"/><circle cx="118" cy="-26" r="34" fill="#ffeaf2"/><path d="M-138 -24 q 12 12 24 0 M-100 -20 q 12 12 24 0" stroke="#7a5a86" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="-140" cy="-2" r="13" fill="#ffb7cc" opacity="0.8"/><circle cx="-76" cy="0" r="13" fill="#ffb7cc" opacity="0.8"/></g>`);
// Bintang dan hati bergantung dari atas.
const P = ['#ffe08a', '#ffb3cd', '#b9d4ff', '#d9c2ff', '#ffd0a8'];
for (let k = 0; k < 34; k++) { const x = X0 + 180 + k * 332 + rnd(-60, 60); const j = 260 + rnd(0, 760) * (Math.abs(x - AXIS) < 620 ? 0.12 : 1); if (Math.abs(x - BX) < 380) continue; add(garis(`M${f(x)} 0 V${f(j)}`, '#ffffff', 6, 'opacity="0.75"'), lonjong(x, j + 60, 190, 190, 'url(#kilau)', 'opacity="0.6"'), pakai(k % 3 === 2 ? 'hati' : 'bintang', x, j + 70, rnd(0.62, 1), rnd(-14, 14), `fill="${P[k % 5]}" stroke="${P[k % 5]}"`)); }
// Istana mungil di atas awan (kiri) dan satu lagi jauh di kanan.
const istana = (x, y, s) => { const j = []; const menara = (a, w, t, c) => j.push(kotak(a - w / 2, -t, w, t, '#fff6fa'), kotak(a - w / 2 + w * 0.72, -t, w * 0.28, t, '#f0d6ea'), bentuk(`M${a - w / 2 - 26} ${-t + 8} L${a} ${-t - w * 1.5} L${a + w / 2 + 26} ${-t + 8} Z`, c), garis(`M${a} ${-t - w * 1.5} v -70`, '#e9b35a', 9), bentuk(`M${a} ${-t - w * 1.5 - 70} l 70 24 l -70 24 Z`, '#ff9fb4'), bentuk(`M${a - 20} ${-t + 130} v -44 a20 22 0 0 1 40 0 v 44 Z`, '#b89ae0')); menara(-250, 130, 420, '#b9a0ee'); menara(250, 130, 420, '#b9a0ee'); j.push(kotak(-220, -300, 440, 300, '#fffafc')); for (let k = 0; k < 6; k++) j.push(kotak(-220 + k * 78, -340, 46, 46, '#fffafc')); menara(-104, 116, 560, '#ff9fc0'); menara(112, 116, 520, '#ff9fc0'); menara(0, 160, 700, '#a5b8f5'); j.push(bentuk('M-64 0 V-130 A64 64 0 0 1 64 -130 V0 Z', '#d0a0c8'), pakai('hati', 0, -470, 0.5, 0, 'fill="#ff9fb4"')); add(`<g transform="translate(${x} ${y}) scale(${s})">${j.join('')}</g>`); };
gumpal(AXIS - 960, 2480, 1300, 330, 'url(#a2)', 9); istana(AXIS - 1000, 2330, 0.98); gumpal(AXIS - 960, 2540, 1500, 260, 'url(#a1)', 11);
gumpal(AXIS + 3300, 2260, 1500, 360, 'url(#a2)', 9); istana(AXIS + 3300, 2080, 1.15); gumpal(AXIS + 3300, 2320, 1700, 280, 'url(#a1)', 11);
// Balon udara (kanan).
const balon = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-230 0 C-230 -310 230 -310 230 0 C230 170 90 260 60 330 H-60 C-90 260 -230 170 -230 0 Z" fill="#ffb3cd"/><path d="M-120 -40 C-120 -300 -20 -236 0 -234 C20 -236 120 -300 120 -40 C120 160 40 260 30 330 H-30 C-40 260 -120 160 -120 -40 Z" fill="#fff4f8"/><path d="M-46 -20 C-46 -210 46 -210 46 -20 C46 160 18 260 14 330 H-14 C-18 260 -46 160 -46 -20 Z" fill="#c9b4f5"/><path d="M-54 334 L-46 430 M54 334 L46 430" stroke="#c98d5c" stroke-width="8"/><rect x="-60" y="430" width="120" height="86" rx="16" fill="#d9a06a"/><rect x="-68" y="424" width="136" height="22" rx="10" fill="#b87f4c"/></g>`);
balon(AXIS + 1160, 1640, 0.9); balon(AXIS - 2350, 1100, 1.05); balon(AXIS + 4300, 900, 0.8);
// Hamparan awan sampai ke depan; Eli berdiri di gumpalan terdepan.
for (const [y, h, w, langkah, tinggi] of [[2700, 0.75, 'url(#a2)', 420, 260], [2900, 0.9, 'url(#a1)', 460, 250], [3130, 1, 'url(#a3)', 520, 230]]) { const j = []; for (let x = X0 - 200; x < X1 + 300; x += langkah * rnd(0.55, 0.85)) j.push(`<circle cx="${f(x)}" cy="${f(y + rnd(-50, 50) + (Math.abs(x - AXIS) < 640 && y > 3000 ? 110 : 0))}" r="${f(tinggi * rnd(0.72, 1.12))}"/>`); add(`<g fill="${w}" opacity="${h}">${j.join('')}</g>`, penuh(y + 20, H - y, y > 3000 ? 'url(#d3)' : y > 2800 ? 'url(#d2)' : 'url(#d1)')); }
for (let i = 0; i < 46; i++) add(lonjong(rnd(X0, X1), rnd(3270, H), rnd(120, 320), rnd(12, 30), i % 2 ? '#ffffff' : '#ecd2ee', 'opacity="0.7" filter="url(#lembut)"'));
for (let i = 0; i < 26; i++) { const x = rnd(X0, X1); if (Math.abs(x - AXIS) < 520) continue; add(pakai(i % 2 ? 'bintang' : 'hati', x, rnd(3010, 3380), rnd(0.32, 0.6), rnd(-30, 30), `fill="${P[i % 5]}" stroke="${P[i % 5]}"`)); }
rad('halo', [[0, '#fffaf0', 0.6], [1, '#fffaf0', 0]]);
add(lonjong(AXIS, 1500, 900, 1300, 'url(#halo)'));
g.bayangKaki('#a884c4', 0.5);
g.simpan();
