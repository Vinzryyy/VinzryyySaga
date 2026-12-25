#!/usr/bin/env node
/** Taman Mawar Malam: bulan besar di belakang, gapura besi bermawar, kastil jauh, lentera, dan kabut. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('taman-mawar', 113);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, pakai, grup, bukit, kotak } = g;
const TANAH = 2900;
lin('langit', [[0, '#120f2e'], [0.45, '#2c2358'], [0.8, '#5d3f7e'], [1, '#8a5a92']]);
rad('bulanG', [[0, '#fbe9ff', 0.75], [0.4, '#d9b0f0', 0.32], [1, '#d9b0f0', 0]]);
rad('bulan', [[0, '#fffaf0'], [0.8, '#f7e6f4'], [1, '#e2c6ea']]);
rad('api', [[0, '#ffe7a8', 0.95], [0.3, '#ffbe6a', 0.45], [1, '#ff9a5a', 0]]);
lin('kabut', [[0, '#c9b0e6', 0], [0.5, '#c9b0e6', 0.4], [1, '#c9b0e6', 0]]);
lin('pagar', [[0, '#2f5246'], [1, '#152a2c']]);
lin('tanah', [[0, '#463a5e'], [1, '#1c1730']]);
kabur('jauh', 9); kabur('tebal', 34);
def('<g id="mawar"><circle r="50" fill="#8f1734"/><path d="M-50 0 A50 50 0 0 1 10 -49 Q-14 -20 -50 0 Z" fill="#d83a5a"/><path d="M12 -49 A50 50 0 0 1 48 16 Q20 -14 12 -49 Z" fill="#c02a4a"/><path d="M47 18 A50 50 0 0 1 -30 40 Q18 40 47 18 Z" fill="#a81e3e"/><path d="M-30 -8 A30 30 0 0 1 24 -18 Q0 -8 -30 -8 Z" fill="#f0647e"/><path d="M-26 4 Q0 30 28 -4 Q22 26 -4 28 Q-22 26 -26 4 Z" fill="#d83a5a"/><circle r="10" cy="-2" fill="#6a0f26"/></g>');
def('<g id="mawarP"><circle r="50" fill="#c9a6d8"/><path d="M-50 0 A50 50 0 0 1 10 -49 Q-14 -20 -50 0 Z" fill="#fff6fb"/><path d="M12 -49 A50 50 0 0 1 48 16 Q20 -14 12 -49 Z" fill="#f3e2f3"/><path d="M47 18 A50 50 0 0 1 -30 40 Q18 40 47 18 Z" fill="#dcc2e6"/><path d="M-30 -8 A30 30 0 0 1 24 -18 Q0 -8 -30 -8 Z" fill="#ffffff"/><path d="M-26 4 Q0 30 28 -4 Q22 26 -4 28 Q-22 26 -26 4 Z" fill="#f3e2f3"/><circle r="10" cy="-2" fill="#a884bc"/></g>');
def('<path id="dn" d="M0 0 Q26 -34 74 -22 Q50 22 0 0 Z"/>');
add(penuh(0, 2950, 'url(#langit)'));
for (let i = 0; i < 260; i++) add(lonjong(rnd(X0, X1), rnd(0, 1900), rnd(2, 6), rnd(2, 6), '#f3e6ff', `opacity="${f(rnd(0.25, 0.95))}"`));
add(lonjong(AXIS, 1080, 2000, 1900, 'url(#bulanG)'), `<circle cx="${AXIS}" cy="1080" r="820" fill="url(#bulan)"/>`);
for (const [x, y, r] of [[-430, 860, 90], [420, 700, 70], [560, 1180, 120], [-520, 1350, 100], [-240, 560, 56], [380, 1560, 60]]) add(`<circle cx="${AXIS + x}" cy="${y}" r="${r}" fill="#dcc2e4" opacity="0.6"/>`);
for (const [d, y, w] of [[-1900, 900, 1500], [1700, 1300, 1700], [-3700, 1350, 1700], [3900, 760, 1600], [500, 1760, 1500]]) add(lonjong(AXIS + d, y, w / 2, 60, '#8a6aa8', 'opacity="0.5" filter="url(#tebal)"'));
// Kastil siluet.
const kastil = (x, s, c) => { const j = []; const m = (a, w, t) => { j.push(kotak(a - w / 2, -t, w, t, c), bentuk(`M${a - w / 2 - 22} ${-t + 4} L${a} ${-t - w * 2.1} L${a + w / 2 + 22} ${-t + 4} Z`, c)); j.push(bentuk(`M${a - 14} ${-t + 130} v -50 q 14 -34 28 0 v 50 Z`, '#ffcf7a', 'opacity="0.95"')); if (t > 700) j.push(bentuk(`M${a - 14} ${-t + 350} v -50 q 14 -34 28 0 v 50 Z`, '#ffcf7a', 'opacity="0.8"')); }; m(-430, 120, 520); m(-250, 150, 800); m(0, 190, 1050); m(240, 140, 720); m(420, 120, 560); j.push(kotak(-430, -430, 860, 430, c)); for (let k = 0; k < 9; k++) j.push(kotak(-430 + k * 98, -480, 56, 60, c)); add(`<g transform="translate(${x} 2620) scale(${s})" filter="url(#jauh)">${j.join('')}</g>`); };
kastil(AXIS + 1900, 1.05, '#2a2150'); kastil(AXIS - 3300, 0.95, '#31275a');
add(bukit(2380, 130, 700, 3000, '#2b2350'), bukit(2520, 60, 420, 3000, '#201a40'));
for (let i = 0; i < 26; i++) { const x = X0 + i * 450 + rnd(-90, 90); if (Math.abs(x - AXIS) < 800) continue; const t = rnd(700, 1150); add(bentuk(`M${f(x - 90)} 2760 Q${f(x - 120)} ${f(2760 - t * 0.5)} ${f(x)} ${f(2760 - t)} Q${f(x + 120)} ${f(2760 - t * 0.5)} ${f(x + 90)} 2760 Z`, i % 2 ? '#1b2c3a' : '#22374a')); }
add(penuh(TANAH, H - TANAH, 'url(#tanah)'));
// Pagar tanaman bermawar.
const semak = (xa, xb, atas) => { add(kotak(xa, atas + 40, xb - xa, 3130 - atas - 40, 'url(#pagar)', 'rx="40"')); const n = Math.round((xb - xa) / 60); for (let i = 0; i < n; i++) add(lonjong(xa + ((i + 0.5) * (xb - xa)) / n, atas + 50 + rnd(-24, 24), rnd(56, 84), rnd(50, 70), i % 2 ? '#2f5246' : '#3b6552')); for (let i = 0; i < n * 5; i++) add(pakai('dn', rnd(xa + 20, xb - 60), rnd(atas + 30, 3110), rnd(0.6, 1), rnd(0, 360), `fill="${['#3f6e58', '#2a4a42', '#4f8468'][i % 3]}"`)); const m = Math.round(((xb - xa) * (3100 - atas)) / 42000); for (let i = 0; i < m; i++) add(pakai(i % 4 === 3 ? 'mawarP' : 'mawar', rnd(xa + 50, xb - 50), rnd(atas + 40, 3080), rnd(0.75, 1.25), rnd(0, 360))); };
semak(AXIS - 2350, AXIS - 960, 2380); semak(AXIS + 960, AXIS + 2350, 2380); semak(X0 - 60, AXIS - 3000, 2300); semak(AXIS + 3000, X1 + 60, 2300);
// Gapura besi di tengah, dililit mawar.
const G = 900;
for (const s of [-1, 1]) add(kotak(AXIS + s * G - 24, 1240, 48, 1930, '#17142a', 'rx="16"'), kotak(AXIS + s * (G - 150) - 14, 1400, 28, 1770, '#17142a'), kotak(AXIS + s * G - 70, 3090, 140, 90, '#2a2440', 'rx="14"'), lonjong(AXIS + s * G, 1210, 46, 46, '#c9a24a'));
add(garis(`M${AXIS - G} 1260 Q${AXIS} -900 ${AXIS + G} 1260`, '#17142a', 44), garis(`M${AXIS - G + 150} 1400 Q${AXIS} -500 ${AXIS + G - 150} 1400`, '#17142a', 26));
for (const s of [-1, 1]) for (let y = 1560; y < 3000; y += 320) add(garis(`M${AXIS + s * G} ${y} q ${-s * 150} 60 ${-s * 150} 150 M${AXIS + s * (G - 150)} ${y} q ${s * 150} 60 ${s * 150} 150`, '#17142a', 14));
const titik = []; for (let k = 0; k <= 40; k++) { const t = k / 40; titik.push([(1 - t) ** 2 * (AXIS - G) + 2 * (1 - t) * t * AXIS + t * t * (AXIS + G), (1 - t) ** 2 * 1260 + 2 * (1 - t) * t * -900 + t * t * 1260]); }
for (const s of [-1, 1]) for (let y = 1320; y < 3080; y += 74) titik.push([AXIS + s * G + rnd(-30, 30), y]);
titik.forEach(([x, y], i) => { for (let k = 0; k < 4; k++) add(pakai('dn', x + rnd(-50, 50), y + rnd(-50, 50), rnd(0.9, 1.4), rnd(0, 360), `fill="${['#3f6e58', '#2a4a42', '#4f8468'][(i + k) % 3]}"`)); if (i % 2 === 0) add(pakai(i % 6 === 4 ? 'mawarP' : 'mawar', x + rnd(-26, 26), y + rnd(-26, 26), rnd(0.9, 1.45), rnd(0, 360))); });
// Jalan batu.
for (let r = 0; r < 8; r++) { const y = TANAH + 40 + r * 40 + r * r * 5; const w = 420 + r * 120; const n = 4 + (r % 2); for (let k = 0; k < n; k++) add(kotak(AXIS - w + (k * 2 * w) / n + 8, y, (2 * w) / n - 16, 34 + r * 9, ['#6d5f8a', '#5c5078', '#7a6b96'][(k + r) % 3], `rx="${16 + r * 2}" opacity="0.85"`)); }
// Lentera berdiri dan lilin.
for (const d of [-640, 640, -2680, 2680, -4600, 4600]) { const x = AXIS + d; const k = Math.abs(d) < 700 ? 0.8 : 1.2; add(`<g transform="translate(${x} 3230) scale(${k})"><circle cx="0" cy="-170" r="520" fill="url(#api)"/><ellipse cx="0" cy="6" rx="130" ry="20" fill="#0f0c1e" opacity="0.6"/><path d="M-84 0 H84 L70 -40 H-70 Z M-78 -270 L0 -350 L78 -270 Z" fill="#1c1830"/><rect x="-62" y="-270" width="124" height="232" fill="#ffd98a" opacity="0.4"/><rect x="-24" y="-130" width="48" height="92" rx="8" fill="#fff4e0"/><path d="M0 -210 Q34 -160 0 -134 Q-34 -160 0 -210 Z" fill="#fff0b0"/><path d="M-62 -270 V-40 M62 -270 V-40 M0 -350 v -30" stroke="#1c1830" stroke-width="14"/><circle cx="0" cy="-400" r="24" fill="none" stroke="#1c1830" stroke-width="12"/></g>`); }
for (let i = 0; i < 80; i++) { const x = rnd(X0, X1); add(lonjong(x, rnd(3150, H), rnd(14, 26), rnd(7, 12), i % 4 ? '#c02a4a' : '#f3e2f3', `opacity="0.85" transform="rotate(${f(rnd(-30, 30))} ${f(x)} 3300)"`)); }
add(penuh(2620, 620, 'url(#kabut)'), grup('filter="url(#tebal)" opacity="0.32"', ...Array.from({ length: 12 }, () => lonjong(rnd(X0, X1), rnd(2860, 3240), rnd(500, 1100), rnd(40, 90), '#d9c4f0'))));
g.bayangKaki('#0f0a20', 0.6);
g.simpan();
