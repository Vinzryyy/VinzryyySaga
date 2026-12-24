#!/usr/bin/env node
/** Usotsuki na Dachou: sabana hangat dengan burung unta yang pura-pura sembunyi. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { rumput } from './alat/benda.mjs';

const g = kanvas('sabana-unta', 157);
const { add, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, bukit, awan } = g;
const CAKRA = 2300;
lin('langit', [[0, '#5fb4dc'], [0.45, '#b4e0e6'], [0.8, '#ffe9b8'], [1, '#ffd08c']]);
lin('padang', [[0, '#f0c868'], [0.5, '#e0a94c'], [1, '#c0803a']]);
lin('awanW', [[0, '#ffffff'], [1, '#ffeccf']]);
lin('jalan', [[0, '#f8dfa4'], [1, '#e0b070']]);
rad('surya', [[0, '#fffbe0', 1], [0.2, '#fff0ac', 0.75], [1, '#ffe09a', 0]]);
kabur('jauh', 10);
add(penuh(0, CAKRA + 20, 'url(#langit)'), lonjong(AXIS + 860, 880, 1500, 1500, 'url(#surya)'), `<circle cx="${AXIS + 860}" cy="880" r="180" fill="#fffdf0"/>`);
for (const [d, y, s] of [[-900, 620, 180], [-2300, 900, 240], [2200, 560, 220], [3500, 1050, 250], [-3800, 520, 230], [4900, 640, 230], [-5000, 1100, 230]]) add(awan(AXIS + d, y, s, 'url(#awanW)', 'opacity="0.95"'));
add(bentuk(`M${AXIS - 4300} ${CAKRA} L${AXIS - 3200} 1560 Q${AXIS - 2900} 1450 ${AXIS - 2600} 1560 L${AXIS - 1300} ${CAKRA} Z`, '#a9a8c0', 'filter="url(#jauh)" opacity="0.8"'), bentuk(`M${AXIS - 3260} 1600 L${AXIS - 3200} 1560 Q${AXIS - 2900} 1450 ${AXIS - 2600} 1560 L${AXIS - 2520} 1605 L${AXIS - 2720} 1650 L${AXIS - 2860} 1600 L${AXIS - 3040} 1660 Z`, '#fffdf8', 'filter="url(#jauh)"'));
add(bukit(2200, 60, 900, 2420, '#d8b878', 'filter="url(#jauh)"'), bukit(CAKRA - 20, 26, 700, H, 'url(#padang)'));
const akasia = (x, y, s) => { const j = [lonjong(x, y + 6, 420 * s, 30 * s, '#8a5428', 'opacity="0.35"'), garis(`M${x} ${y} Q${f(x + 30 * s)} ${f(y - 420 * s)} ${f(x - 20 * s)} ${f(y - 700 * s)} M${f(x + 6 * s)} ${f(y - 500 * s)} L${f(x - 300 * s)} ${f(y - 900 * s)} M${f(x + 10 * s)} ${f(y - 480 * s)} L${f(x + 330 * s)} ${f(y - 880 * s)} M${f(x - 10 * s)} ${f(y - 680 * s)} L${f(x + 40 * s)} ${f(y - 960 * s)}`, '#7a5038', f(46 * s))]; for (const [a, b, w, c] of [[-280, -950, 400, '#5f8a3c'], [330, -930, 420, '#5f8a3c'], [30, -1040, 560, '#74a048'], [-160, -1100, 340, '#8fbc58'], [220, -1110, 330, '#8fbc58']]) j.push(lonjong(x + a * s, y + b * s, w * s, 92 * s, c)); add(j.join('')); };
akasia(AXIS - 1230, 2500, 0.85); akasia(AXIS + 2150, 2560, 1.15); akasia(AXIS - 3300, 2600, 1.15); akasia(AXIS + 4300, 2500, 1); akasia(AXIS - 5000, 2480, 0.9);
// Jalan tanah dan rumput kering.
const lb = (y) => 60 + ((y - CAKRA) / (H - CAKRA)) ** 1.3 * 1050;
add(bentuk(`M${AXIS - 60} ${CAKRA} Q${AXIS - 210} 2860 ${AXIS - lb(H)} ${H} H${AXIS + lb(H)} Q${AXIS + 210} 2860 ${AXIS + 60} ${CAKRA} Z`, 'url(#jalan)'));
const kosong = (x, y) => Math.abs(x - AXIS) < lb(y) + 20;
add(rumput(g, 2400, 2700, 420, ['#fbe08c', '#c99a3c', '#a8b04c'], [30, 70], kosong));
// Burung unta: berdiri, atau kepalanya "bersembunyi" di pasir.
const bulu = (n, r, R, c) => Array.from({ length: n }, (_, k) => { const a = (k / n) * 6.283; return `<circle cx="${f(Math.cos(a) * r)}" cy="${f(Math.sin(a) * r * 0.72)}" r="${R}" fill="${c}"/>`; }).join('');
const badan = `<path d="M-60 60 L-80 420 L-150 440 M50 70 L60 420 L-10 440" stroke="#f0a888" stroke-width="30" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(190 -70) rotate(-24)">${bulu(9, 60, 46, '#fffaf0')}</g>${bulu(14, 190, 74, '#4a3a4c')}<ellipse rx="215" ry="150" fill="#5a485c"/><path d="M-120 -40 Q0 60 150 -20 M-90 30 Q20 110 140 40" stroke="#7a667c" stroke-width="16" fill="none" stroke-linecap="round"/>`;
const berdiri = (x, y, s, arah) => add(`<g transform="translate(${x} ${y}) scale(${arah * s} ${s})">${lonjong(0, 440, 300, 28, '#8a5428', 'opacity="0.4"')}${badan}<path d="M-180 -30 Q-300 -120 -270 -330 Q-256 -440 -290 -520" stroke="#f3b494" stroke-width="54" fill="none" stroke-linecap="round"/><g transform="translate(-180 -50)">${bulu(8, 46, 34, '#fffaf0')}</g><circle cx="-296" cy="-560" r="76" fill="#f3b494"/><path d="M-350 -566 L-446 -536 Q-430 -500 -340 -516 Z" fill="#f0903c"/><path d="M-438 -532 Q-390 -520 -346 -536" stroke="#b8602a" stroke-width="7" fill="none"/><circle cx="-316" cy="-584" r="26" fill="#fff"/><circle cx="-322" cy="-582" r="15" fill="#2e2434"/><circle cx="-327" cy="-588" r="5" fill="#fff"/><path d="M-346 -612 l -14 -16 M-326 -620 l -4 -20 M-304 -618 l 8 -18" stroke="#2e2434" stroke-width="7" stroke-linecap="round"/><circle cx="-280" cy="-540" r="18" fill="#ff9c9c" opacity="0.7"/><path d="M-290 -632 q -10 -50 20 -66 M-272 -632 q 14 -40 44 -44" stroke="#5a485c" stroke-width="13" fill="none" stroke-linecap="round"/></g>`);
const sembunyi = (x, y, s, arah) => add(`<g transform="translate(${x} ${y}) scale(${arah * s} ${s})">${lonjong(0, 440, 300, 28, '#8a5428', 'opacity="0.4"')}${badan}<path d="M-180 -10 Q-350 20 -340 220 L-336 430" stroke="#f3b494" stroke-width="54" fill="none" stroke-linecap="round"/><g transform="translate(-184 -16)">${bulu(8, 46, 34, '#fffaf0')}</g><path d="M-470 450 Q-430 370 -336 366 Q-240 370 -200 450 Z" fill="#e8bc78"/><path d="M-440 448 Q-400 400 -336 398 Q-270 400 -232 448 Z" fill="#f8dfa4"/><path d="M-230 330 q 30 -30 10 -64 M-450 330 q -30 -30 -10 -64" stroke="#fffaf0" stroke-width="12" fill="none" stroke-linecap="round"/></g>`);
sembunyi(AXIS - 780, 2860, 0.78, -1); berdiri(AXIS + 830, 2820, 0.92, 1); berdiri(AXIS - 2350, 2880, 1.05, -1); sembunyi(AXIS + 1950, 2920, 1.05, 1); berdiri(AXIS + 3200, 2860, 1, -1); sembunyi(AXIS - 3850, 2920, 1.05, 1); berdiri(AXIS + 4900, 2900, 1.05, 1); berdiri(AXIS - 5000, 2860, 0.95, -1);
add(rumput(g, 2950, 3240, 560, ['#fbe08c', '#d0a044', '#a8b04c'], [60, 130], kosong), rumput(g, 3300, H + 40, 620, ['#ffe9a4', '#b88a38', '#94a044'], [90, 200], kosong));
for (let i = 0; i < 40; i++) { const y = rnd(2600, H); add(lonjong(AXIS + rnd(-0.8, 0.8) * lb(y), y, rnd(14, 40) * (y / H), rnd(5, 10), i % 3 ? '#c99458' : '#fff0c8', 'opacity="0.55"')); }
for (let i = 0; i < 5; i++) add(garis(`M${AXIS - 520 + i * 100} ${1300 + (i % 2) * 60} q 26 -26 48 0 q 22 -26 48 0`, '#7a6a5a', 8, 'opacity="0.6"'));
rad('halo', [[0, '#fff8dc', 0.42], [1, '#fff8dc', 0]]); add(lonjong(AXIS, 1500, 950, 1500, 'url(#halo)'));
g.bayangKaki('#6a3a18', 0.42);
g.simpan();
