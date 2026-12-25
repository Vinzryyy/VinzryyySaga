#!/usr/bin/env node
/** Nice to Meet You: pagi di puncak bukit, jalan berkelok, sepeda dan ransel teman-teman seperjalanan. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { bintang, hati, pohon, rumput } from './alat/benda.mjs';

const g = kanvas('bukit-perjalanan', 193);
const { add, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, kotak, awan, bukit } = g;
lin('langit', [[0, '#6cc0ec'], [0.55, '#c4ebf4'], [0.85, '#fff0d0'], [1, '#ffe0b8']]);
lin('awanW', [[0, '#ffffff'], [1, '#e0eef8']]);
lin('depan', [[0, '#a8d86c'], [1, '#6ab04c']]);
lin('jalan', [[0, '#fbe6bc'], [1, '#e0b884']]);
rad('surya', [[0, '#fffbe4', 1], [0.2, '#fff0b8', 0.7], [1, '#fff0b8', 0]]);
kabur('jauh', 9);
add(penuh(0, 2600, 'url(#langit)'), lonjong(AXIS + 760, 1300, 1400, 1400, 'url(#surya)'), `<circle cx="${AXIS + 760}" cy="1300" r="170" fill="#fffef2"/>`);
for (const [d, y, s] of [[-820, 540, 170], [1500, 600, 210], [-2300, 860, 240], [2900, 940, 240], [-3800, 480, 220], [4500, 560, 230], [-5100, 940, 220], [-1350, 1300, 120], [600, 260, 90]]) add(awan(AXIS + d, y, s, 'url(#awanW)', 'opacity="0.95"'));
add(bukit(1960, 160, 900, 2700, '#a9cfe0', 'filter="url(#jauh)"'), bukit(2160, 110, 760, 2700, '#a4d4b4', 'filter="url(#jauh)"'), bukit(2330, 70, 700, 2900, '#9ad484'));
// Jalan berkelok menuju kaki langit.
add(bentuk(`M${AXIS + 480} 2310 Q${AXIS + 120} 2360 ${AXIS + 330} 2440 Q${AXIS + 620} 2520 ${AXIS + 60} 2640 L${AXIS + 250} 2660 Q${AXIS + 800} 2530 ${AXIS + 430} 2430 Q${AXIS + 260} 2360 ${AXIS + 510} 2312 Z`, 'url(#jalan)'));
for (const [d, y, s] of [[-900, 2420, 0.26], [-1400, 2380, 0.3], [1500, 2400, 0.32], [2300, 2420, 0.34], [-2600, 2400, 0.34], [-3700, 2390, 0.32], [3500, 2400, 0.32], [4600, 2380, 0.3]]) add(pohon(g, AXIS + d, y, s, ['#5a9a58', '#74b468', '#94cc80']));
const rumah = (x, y, s, c) => add(`<g transform="translate(${x} ${y}) scale(${s})"><rect x="-90" y="-130" width="180" height="130" fill="#fffaf0"/><path d="M-116 -124 L0 -230 L116 -124 Z" fill="${c}"/><rect x="-22" y="-74" width="44" height="74" fill="#a87448"/><rect x="-72" y="-96" width="36" height="36" fill="#8fd0e8"/><rect x="36" y="-96" width="36" height="36" fill="#8fd0e8"/></g>`);
rumah(AXIS - 660, 2400, 0.8, '#e8707f'); rumah(AXIS + 1050, 2420, 0.9, '#f0a04c'); rumah(AXIS - 2000, 2410, 1, '#6c9ad8'); rumah(AXIS + 3000, 2410, 1, '#e8707f');
add(bukit(2660, 34, 800, H, 'url(#depan)'));
const lb = (y) => 150 + ((y - 2640) / (H - 2640)) ** 1.2 * 720;
add(bentuk(`M${AXIS + 40} 2650 Q${AXIS - 260} 2960 ${AXIS - lb(H)} ${H} H${AXIS + lb(H)} Q${AXIS + 330} 2960 ${AXIS + 260} 2662 Z`, 'url(#jalan)'));
for (let i = 0; i < 40; i++) { const y = rnd(2850, H); add(lonjong(AXIS + 40 + rnd(-0.6, 0.6) * lb(y), y, rnd(12, 36), rnd(5, 9), i % 3 ? '#c99c68' : '#fff6de', 'opacity="0.6"')); }
const kosong = (x, y) => Math.abs(x - AXIS) < lb(y) + 60;
add(rumput(g, 2800, H + 20, 620, ['#5fa044', '#c4e88c', '#7ec05a'], [50, 120], kosong));
const bunga = (n, y0, y1) => { for (let i = 0; i < n; i++) { const x = rnd(X0, X1); const y = rnd(y0, y1); if (kosong(x, y)) continue; const c = ['#ffffff', '#ffb0c8', '#ffe07a', '#b8a4f0'][i % 4]; const s = 0.5 + (y - 2700) / 900; add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})"><path d="M0 0 V56" stroke="#5fa044" stroke-width="8"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${f(Math.cos((a * Math.PI) / 180) * 19)}" cy="${f(Math.sin((a * Math.PI) / 180) * 19)}" r="16" fill="${c}"/>`).join('')}<circle r="12" fill="#f0a03c"/></g>`); } };
bunga(170, 2760, 3420);
// Penunjuk arah bergambar (kanan).
const arah = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s})">${lonjong(0, 4, 130, 18, '#3f6a34', 'opacity="0.45"')}<rect x="-26" y="-1240" width="52" height="1244" rx="14" fill="#a87448"/><path d="M-60 -1190 H330 L410 -1100 L330 -1010 H-60 Z" fill="#fff6e2" stroke="#8a5a38" stroke-width="16" stroke-linejoin="round"/><path d="M60 -960 H-330 L-410 -870 L-330 -780 H60 Z" fill="#ffd98c" stroke="#8a5a38" stroke-width="16" stroke-linejoin="round"/><path d="M-60 -730 H270 L350 -640 L270 -550 H-60 Z" fill="#bfe6f4" stroke="#8a5a38" stroke-width="16" stroke-linejoin="round"/>${hati(130, -1100, 60, '#f2607c')}${bintang(-160, -866, 66, '#fff6e2')}<path d="M30 -620 q 30 -50 70 -20 q 30 -46 76 -6 q 40 0 32 34 H40 q -24 0 -10 -8 Z" fill="#ffffff"/></g>`);
arah(AXIS + 1010, 3110, 0.86); arah(AXIS - 2700, 3160, 1); arah(AXIS + 3900, 3140, 1);
// Lima ransel berjajar (kiri) dan sepeda.
const ransel = (x, y, s, c, c2, r = 0) => add(`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${lonjong(0, 4, 150, 18, '#3f6a34', 'opacity="0.4"')}<path d="M-60 -290 q 60 -90 120 0" stroke="${c2}" stroke-width="22" fill="none"/><path d="M-130 -10 V-200 Q-130 -310 0 -310 Q130 -310 130 -200 V-10 Q130 6 110 6 H-110 Q-130 6 -130 -10 Z" fill="${c}"/><path d="M-130 -190 Q0 -120 130 -190 Q126 -310 0 -310 Q-126 -310 -130 -190 Z" fill="${c2}"/><rect x="-86" y="-130" width="172" height="112" rx="22" fill="${c2}"/><rect x="-20" y="-176" width="40" height="54" rx="10" fill="#fff3d0"/>${hati(0, -74, 26, '#fffaf0')}</g>`);
[[-1330, 3090, 0.95, '#f2809a', '#d85a78', -4], [-1080, 3110, 0.92, '#6cb8e8', '#4690c8', 3], [-830, 3130, 0.95, '#ffc85c', '#e8a03c', -2], [-1210, 3260, 1.0, '#8fd08c', '#62ac68', 2], [-930, 3290, 1.02, '#b49cec', '#8c70cc', -3]].forEach(([d, y, s, c, c2, r]) => ransel(AXIS + d, y, s, c, c2, r));
const sepeda = (x, y, s, c) => add(`<g transform="translate(${x} ${y}) scale(${s})">${lonjong(300, 6, 460, 26, '#3f6a34', 'opacity="0.4"')}${[0, 600].map((a) => `<circle cx="${a}" cy="-170" r="164" fill="none" stroke="#4a4458" stroke-width="24"/><path d="M${a} -330 V-10 M${a - 160} -170 H${a + 160} M${a - 113} -283 L${a + 113} -57 M${a + 113} -283 L${a - 113} -57" stroke="#b8b4c8" stroke-width="5"/><circle cx="${a}" cy="-170" r="20" fill="#4a4458"/>`).join('')}<path d="M0 -170 L190 -450 L500 -440 L280 -170 Z M190 -450 L280 -170 M600 -170 L500 -440 L480 -540 M190 -450 L170 -520" stroke="${c}" stroke-width="26" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M90 -530 Q170 -560 250 -520 Q200 -490 110 -500 Z" fill="#6a4a3c"/><path d="M480 -540 Q440 -600 390 -580" stroke="#4a4458" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M530 -560 H700 L676 -430 H554 Z" fill="#d9a878"/><path d="M536 -520 H694 M544 -476 H686" stroke="#a87448" stroke-width="8"/><circle cx="570" cy="-580" r="34" fill="#ffb0c8"/><circle cx="620" cy="-600" r="38" fill="#ffffff"/><circle cx="668" cy="-578" r="32" fill="#ffe07a"/><circle cx="280" cy="-170" r="34" fill="#4a4458"/></g>`);
sepeda(AXIS + 1500, 3240, 0.95, '#f2809a'); sepeda(AXIS - 2300, 3270, 1, '#4fb4b0'); sepeda(AXIS - 4300, 3230, 1, '#ffb04c'); sepeda(AXIS + 2800, 3270, 1, '#6c9ad8'); sepeda(AXIS + 4600, 3260, 1, '#b49cec');
// Layang-layang lima warna.
[[-930, 900, '#f2809a', -14], [1000, 780, '#ffc85c', 12], [-1700, 1500, '#6cb8e8', 10], [1900, 1150, '#b49cec', -10], [-2900, 1350, '#8fd08c', 12], [3400, 1500, '#f2809a', -12], [4900, 1250, '#6cb8e8', 10], [-4500, 1400, '#ffc85c', -8]].forEach(([d, y, c, r]) => add(`<g transform="translate(${AXIS + d} ${y}) rotate(${r})"><path d="M0 -150 L104 0 L0 190 L-104 0 Z" fill="${c}"/><path d="M0 -150 L104 0 H-104 Z" fill="#fff" opacity="0.35"/><path d="M0 -150 V190 M-104 0 H104" stroke="#fffaf0" stroke-width="7"/><path d="M0 190 q 50 70 0 140 t 0 140 t 0 130" stroke="${c}" stroke-width="7" fill="none"/>${[300, 430, 560].map((q) => `<path d="M0 ${q} l -30 -18 v 36 Z M0 ${q} l 30 -18 v 36 Z" fill="${c}"/>`).join('')}</g>`));
rad('halo', [[0, '#fffdf2', 0.45], [1, '#fffdf2', 0]]); add(lonjong(AXIS, 1500, 950, 1500, 'url(#halo)'));
void kotak;
g.bayangKaki('#5a4a24', 0.42);
g.simpan();
