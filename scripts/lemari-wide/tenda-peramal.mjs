#!/usr/bin/env node
/** Onna no Ko no Dairokkan (indra keenam): tenda peramal, bola kristal, kartu bintang, dan kucing yang tahu segalanya. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { bintang, hati } from './alat/benda.mjs';

const g = kanvas('tenda-peramal', 181);
const { add, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, kotak } = g;
const LANTAI = 2960;
lin('kain', [[0, '#4a2a7c'], [1, '#7a4aa8']]);
lin('kain2', [[0, '#5a358e'], [1, '#9460c0']]);
lin('tirai', [[0, '#c8568c'], [1, '#e88aa8']]);
lin('langit', [[0, '#1d2358'], [1, '#5a5aa8']]);
lin('emas', [[0, '#ffe9a4'], [1, '#d9a040']]);
rad('kristal', [[0, '#ffffff', 0.95], [0.4, '#ffc4ec', 0.9], [0.8, '#9c8cf4', 0.9], [1, '#6a5cd8', 0.95]]);
rad('gK', [[0, '#ffc4f4', 0.8], [0.4, '#d89cff', 0.35], [1, '#d89cff', 0]]);
rad('cahaya', [[0, '#fff3cc', 0.95], [0.3, '#ffdf9a', 0.4], [1, '#ffdf9a', 0]]);
kabur('lunak', 14);
// Dinding tenda: lajur kain yang berkumpul ke puncak.
add(g.penuh(0, LANTAI + 20, 'url(#kain)'));
for (let k = -52, i = 0; k < 52; k++, i++) add(bentuk(`M${AXIS + k * 150} -40 h150 L${AXIS + (k + 1) * 330} ${LANTAI + 20} h-330 Z`, i % 2 ? 'url(#kain)' : 'url(#kain2)'));
for (let k = -30; k < 30; k += 2) add(garis(`M${AXIS + k * 150 + 75} 0 L${AXIS + k * 330 + 165} ${LANTAI}`, '#3a1f66', 12, 'opacity="0.3" filter="url(#lunak)"'));
for (let i = 0; i < 110; i++) { const x = rnd(X0, X1); const y = rnd(500, 2800); add(bintang(x, y, rnd(12, 30), '#ffe9a4', `opacity="${f(rnd(0.35, 0.85))}"`)); }
// Bukaan tenda: langit berbintang dan bulan sabit di belakang Eli.
const buka = `M${AXIS - 800} ${LANTAI + 10} V1200 Q${AXIS - 800} 260 ${AXIS} 180 Q${AXIS + 800} 260 ${AXIS + 800} 1200 V${LANTAI + 10} Z`;
add(bentuk(buka, 'url(#langit)', 'stroke="url(#emas)" stroke-width="44"'));
for (let i = 0; i < 80; i++) { const x = AXIS + rnd(-720, 720); add(lonjong(x, rnd(560, 2500), rnd(3, 7), rnd(3, 7), '#fff6e0', `opacity="${f(rnd(0.4, 1))}"`)); }
add(lonjong(AXIS + 560, 1560, 420, 420, 'url(#cahaya)', 'opacity="0.6"'), bentuk(`M${AXIS + 530} 1400 A170 170 0 1 0 ${AXIS + 710} 1640 A134 134 0 1 1 ${AXIS + 530} 1400 Z`, 'url(#emas)'));
const rasi = [[-600, 900], [-470, 780], [-520, 1080], [-640, 1240], [-480, 1330]]; add(garis(`M${rasi.map(([a, b]) => `${AXIS + a} ${b}`).join(' L')}`, '#cfd4ff', 6, 'opacity="0.7"'), ...rasi.map(([a, b]) => bintang(AXIS + a, b, 26, '#fffaf0')));
for (let i = 0; i < 9; i++) add(lonjong(AXIS - 760 + i * 190, 2900, 200, rnd(200, 330), i % 2 ? '#2f3474' : '#3a3f84'));
// Tirai merah jambu di kiri kanan bukaan, diikat emas.
for (const s of [-1, 1]) { const x = (d) => AXIS + s * d; add(bentuk(`M${x(120)} 170 Q${x(700)} 200 ${x(1130)} 420 V${LANTAI + 40} H${x(800)} Q${x(960)} 2400 ${x(1000)} 1960 Q${x(760)} 1300 ${x(120)} 170 Z`, 'url(#tirai)')); for (const [a, b] of [[420, 1010], [620, 1036], [820, 1062], [980, 1090]]) add(garis(`M${x(a)} ${a * 0.18 + 160} Q${x(b - 30)} 1200 ${x(b)} 1960 Q${x(b - 40)} 2500 ${x(b - 90)} ${LANTAI + 20}`, '#a83c70', 12, 'opacity="0.45"')); add(kotak(s < 0 ? x(1140) : x(984), 1910, 156, 80, 'url(#emas)', 'rx="30"'), garis(`M${x(1060)} 1980 V2140`, '#ffdf8c', 14), bentuk(`M${x(1030)} 2130 h${s * 60} l${s * 16} 130 h${-s * 92} Z`, 'url(#emas)')); }
// Pelisir emas di atas.
for (let x = X0, k = 0; x < X1; x += 260, k++) add(bentuk(`M${f(x)} 0 h260 v150 q-130 190 -260 0 Z`, k % 2 ? '#c8568c' : '#e88aa8'), garis(`M${f(x)} 150 q130 190 260 0`, '#ffdf8c', 14), bintang(x + 130, 296, 32, '#ffdf8c'));
for (const [d, y, s] of [[-680, 520, 0.7], [660, 480, 0.7], [-1480, 720, 1], [1500, 760, 1], [-2300, 560, 1], [2350, 600, 1], [-3250, 740, 1], [3300, 720, 1], [-4300, 560, 1], [4350, 600, 1]]) { const x = AXIS + d; add(garis(`M${x} 200 V${y - 60}`, '#ffdf8c', 7), lonjong(x, y + 40, 330 * s, 330 * s, 'url(#cahaya)'), bintang(x, y + 40, 100 * s, '#fff3c8', `stroke="#e8b048" stroke-width="${f(16 * s)}"`)); }
// Lantai karpet bulan bintang.
add(penuh(LANTAI, H - LANTAI, '#5a3a86'), penuh(LANTAI, 16, '#3a1f66'));
for (let i = 0; i < 200; i++) add(lonjong(rnd(X0, X1), rnd(LANTAI + 20, H), rnd(30, 90), rnd(4, 8), '#7a55a8', 'opacity="0.5"'));
add(lonjong(AXIS, 3290, 1080, 200, 'url(#emas)'), lonjong(AXIS, 3290, 1030, 184, '#c8568c'), lonjong(AXIS, 3290, 900, 156, '#3f3a94'), lonjong(AXIS, 3290, 870, 148, '#4a46a8')); for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; add(`<g transform="translate(${f(AXIS + Math.cos(a) * 965)} ${f(3290 + Math.sin(a) * 170)}) scale(1 0.42)">${bintang(0, 0, 38, '#ffe9a4')}</g>`); }
// Rak ramuan, lalu meja dan kucing di depannya.
const rak = (x) => { add(kotak(x, 1700, 860, 40, '#c08a5c', 'rx="10"'), kotak(x, 2150, 860, 40, '#c08a5c', 'rx="10"'), kotak(x - 10, 1400, 30, 1580, '#8a5a4a'), kotak(x + 840, 1400, 30, 1580, '#8a5a4a')); for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) { const a = x + 110 + k * 160; const y = 1700 + r * 450; const c = ['#ff9cb8', '#8fd0ff', '#ffdf8c', '#b0ecc0', '#c8a4ff'][(k + r * 2) % 5]; add((k + r) % 3 ? `<path d="M${a - 24} ${y - 190} h48 v60 q56 40 50 90 q-4 40 -40 40 h-68 q-36 0 -40 -40 q-6 -50 50 -90 Z" fill="#fff" opacity="0.35"/><path d="M${a - 68} ${y - 70} h136 q14 70 -34 70 h-68 q-48 0 -34 -70 Z" fill="${c}"/><rect x="${a - 30}" y="${y - 214}" width="60" height="34" rx="10" fill="#c08a5c"/>` : kotak(a - 60, y - 220, 44, 220, c, 'rx="6"') + kotak(a - 12, y - 190, 40, 190, '#fff0dc', 'rx="6"') + kotak(a + 32, y - 230, 44, 230, '#c8568c', 'rx="6"')); } };
rak(AXIS + 1700); rak(AXIS - 3500); rak(AXIS + 4700);
// Meja bola kristal (kanan) dengan kartu.
const kartu = (x, y, r, k) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-54" y="-84" width="108" height="168" rx="14" fill="#fffaf0"/><rect x="-42" y="-72" width="84" height="144" rx="10" fill="${['#5a46b0', '#c8568c', '#3f7ac0'][k]}"/>${k === 1 ? hati(0, 0, 32, '#ffe9a4') : k ? bintang(0, 0, 36, '#ffe9a4') : '<path d="M8 -34 A34 34 0 1 0 30 22 A27 27 0 1 1 8 -34 Z" fill="#ffe9a4"/>'}</g>`;
const meja = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s})">${lonjong(0, 6, 470, 44, '#20123c', 'opacity="0.5"')}<path d="M-380 -560 Q0 -500 380 -560 L440 -10 Q330 40 220 -6 Q110 44 0 0 Q-110 44 -220 -6 Q-330 40 -440 -10 Z" fill="#3f3a94"/><path d="M-390 -560 Q0 -500 390 -560 L404 -400 Q300 -300 200 -386 Q100 -290 0 -376 Q-100 -290 -200 -386 Q-300 -300 -404 -400 Z" fill="#c8568c"/><path d="M-404 -400 Q-300 -300 -200 -386 Q-100 -290 0 -376 Q100 -290 200 -386 Q300 -300 404 -400" stroke="#ffdf8c" stroke-width="13" fill="none"/><ellipse cy="-562" rx="390" ry="58" fill="#e88aa8"/>${[-260, 0, 260].map((a) => bintang(a, -170, 44, '#ffe9a4')).join('')}<circle cy="-790" r="480" fill="url(#gK)"/><path d="M-130 -574 Q0 -640 130 -574 L150 -548 Q0 -510 -150 -548 Z" fill="url(#emas)"/><circle cy="-770" r="186" fill="url(#kristal)"/>${hati(0, -760, 74, '#ffffff', 'opacity="0.75"')}<path d="M-120 -850 Q-90 -910 -30 -922" stroke="#fff" stroke-width="20" fill="none" stroke-linecap="round"/>${kartu(-270, -630, -14, 0)}${kartu(250, -636, 10, 1)}${kartu(345, -616, 24, 2)}</g>`);
meja(AXIS + 1010, 3230, 0.92); meja(AXIS - 2350, 3230, 1.05); meja(AXIS + 3900, 3230, 1.05);
// Kucing hitam di atas bantal (kiri).
const kucing = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s})">${lonjong(0, 4, 340, 34, '#20123c', 'opacity="0.5"')}<path d="M-300 -60 Q-320 -150 -180 -140 H180 Q320 -150 300 -60 Q320 20 180 8 H-180 Q-320 20 -300 -60 Z" fill="#e8b048"/><path d="M-300 -60 H300" stroke="#fff0c0" stroke-width="10"/><path d="M130 -160 Q330 -170 300 -330 Q290 -400 340 -420" stroke="#33264e" stroke-width="46" fill="none" stroke-linecap="round"/><path d="M-150 -120 Q-190 -380 0 -420 Q190 -380 150 -120 Z" fill="#33264e"/><circle cx="0" cy="-460" r="140" fill="#33264e"/><path d="M-130 -500 L-120 -650 L-30 -582 Z M130 -500 L120 -650 L30 -582 Z" fill="#33264e"/><path d="M-106 -556 L-102 -616 L-58 -580 Z M106 -556 L102 -616 L58 -580 Z" fill="#c8568c"/><ellipse cx="-54" cy="-470" rx="32" ry="36" fill="#ffe28c"/><ellipse cx="54" cy="-470" rx="32" ry="36" fill="#ffe28c"/><ellipse cx="-54" cy="-470" rx="11" ry="30" fill="#20123c"/><ellipse cx="54" cy="-470" rx="11" ry="30" fill="#20123c"/><path d="M-12 -426 H12 L0 -412 Z" fill="#ff9cb8"/><path d="M0 -412 q -18 24 -36 8 M0 -412 q 18 24 36 8" stroke="#ff9cb8" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-120 -350 Q0 -300 120 -350" stroke="#c8568c" stroke-width="24" fill="none"/>${bintang(0, -306, 34, '#ffe28c')}<path d="M-50 -130 V-200 M50 -130 V-200" stroke="#4a3a6a" stroke-width="12" stroke-linecap="round"/></g>`);
kucing(AXIS - 830, 3220, 0.82); kucing(AXIS + 2500, 3240, 1); kucing(AXIS - 4100, 3240, 1);
rad('halo', [[0, '#ffe0f4', 0.5], [1, '#ffe0f4', 0]]); add(lonjong(AXIS, 1650, 860, 1500, 'url(#halo)'));
g.bayangKaki('#1a1038', 0.6);
g.simpan();
