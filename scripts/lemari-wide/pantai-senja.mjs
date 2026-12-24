#!/usr/bin/env node
/** Pantai Senja: matahari hampir tenggelam, laut berkilau, pasir basah, kerang, dan payung pantai. */
import { AXIS, H, X0, X1, W, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('pantai-senja', 29);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, pakai, grup, awan, kotak } = g;
const CAKRA = 2120;
const PASIR = 2790;
const SX = AXIS + 760;
lin('langit', [[0, '#5a4a92'], [0.3, '#a8629f'], [0.58, '#ef8a86'], [0.82, '#ffc07a'], [1, '#ffe7a6']]);
rad('surya', [[0, '#fff8da', 1], [0.12, '#ffeaa0', 0.9], [0.4, '#ffbe6a', 0.4], [1, '#ff9a6a', 0]]);
lin('laut', [[0, '#ffc98c'], [0.12, '#e38f8f'], [0.5, '#8a6aa8'], [1, '#4f8fae']]);
lin('basah', [[0, '#c98f7c'], [1, '#e9bd92']]);
lin('pasir', [[0, '#f4d2a2'], [1, '#e0ac74']]);
lin('awanS', [[0, '#ffd3b8'], [1, '#d982a0']]);
kabur('lembut', 14);
add(penuh(0, CAKRA + 10, 'url(#langit)'));
for (let i = 0; i < 60; i++) add(lonjong(rnd(X0, X1), rnd(40, 800), rnd(3, 7), rnd(3, 7), '#fff3dc', `opacity="${f(rnd(0.25, 0.8))}"`));
add(lonjong(SX, CAKRA - 150, 2100, 1700, 'url(#surya)'));
for (const [x, y, w, h, o] of [[-3900, 700, 1500, 60, 0.6], [-2600, 1150, 1700, 70, 0.7], [-1100, 860, 900, 46, 0.65], [1500, 980, 1400, 60, 0.7], [3300, 660, 1700, 72, 0.6], [4400, 1240, 1500, 60, 0.7], [250, 1420, 700, 34, 0.6], [-1650, 1500, 1100, 44, 0.6]]) add(grup(`fill="url(#awanS)" opacity="${o}" filter="url(#lembut)"`, `<ellipse cx="${AXIS + x}" cy="${y}" rx="${w / 2}" ry="${h}"/><ellipse cx="${AXIS + x + w * 0.2}" cy="${y - h * 0.7}" rx="${w / 4}" ry="${h * 0.9}"/>`));
add(awan(AXIS - 3300, 1760, 150, 'url(#awanS)', 'opacity="0.55"'), awan(AXIS + 3900, 1800, 170, 'url(#awanS)', 'opacity="0.5"'));
add(`<circle cx="${SX}" cy="${CAKRA - 130}" r="230" fill="#fff6cf"/>`);
// Pulau jauh + perahu layar.
add(bentuk(`M${AXIS - 2900} ${CAKRA + 4} Q${AXIS - 2500} 1930 ${AXIS - 2050} 2040 Q${AXIS - 1700} 1960 ${AXIS - 1240} ${CAKRA + 4} Z`, '#a8648e', 'opacity="0.8"'), bentuk(`M${AXIS + 2600} ${CAKRA + 4} Q${AXIS + 3200} 1900 ${AXIS + 4000} ${CAKRA + 4} Z`, '#b5708f', 'opacity="0.75"'));
add(penuh(CAKRA, H - CAKRA, 'url(#laut)'));
const bx = AXIS - 760;
add(bentuk(`M${bx - 10} 1880 L${bx - 10} 2100 L${bx - 150} 2100 Q${bx - 90} 1980 ${bx - 10} 1880 Z`, '#fff3e2'), bentuk(`M${bx + 6} 1920 Q${bx + 90} 2010 ${bx + 100} 2100 L${bx + 6} 2100 Z`, '#ffd9c4'), bentuk(`M${bx - 160} 2112 L${bx + 120} 2112 L${bx + 80} 2160 L${bx - 120} 2160 Z`, '#7a3f56'));
// Kilau matahari di air, menyebar ke depan.
for (let i = 0; i < 190; i++) { const u = rnd(); const y = CAKRA + 8 + u * u * (PASIR - CAKRA - 40); const s = 40 + (y - CAKRA) * 0.75; add(lonjong(SX + rnd(-1, 1) * s, y, rnd(20, 60) * (0.5 + (y - CAKRA) / 700), rnd(2.5, 6) * (0.7 + (y - CAKRA) / 600), '#fff1bf', `opacity="${f(rnd(0.4, 0.95))}"`)); }
for (let i = 0; i < 260; i++) { const u = rnd(); const y = CAKRA + 20 + u * u * (PASIR - CAKRA - 60); const l = rnd(60, 190) * (0.4 + (y - CAKRA) / 600); const x = rnd(X0, X1); add(garis(`M${f(x)} ${f(y)} q ${f(l / 4)} ${f(-l * 0.07)} ${f(l / 2)} 0 q ${f(l / 4)} ${f(l * 0.07)} ${f(l / 2)} 0`, i % 3 ? '#ffd9b4' : '#6a4f8e', f(3 + (y - CAKRA) / 130), `opacity="${f(rnd(0.2, 0.5))}"`)); }
// Garis ombak: busa, pasir basah, pasir kering.
const tepi = (y, tinggi, langkah, d0 = rnd(0, 1)) => { let d = ''; for (let x = X0 - 200, k = 0; x < X1 + 400; x += langkah, k++) d += `${k ? ` Q${f(x - langkah / 2)} ${f(y + (k % 2 ? tinggi : -tinggi) + d0 * 20)}` : 'M'} ${f(x)} ${f(y + rnd(-10, 10))}`; return d; };
const tutup = (d) => `${d} L${X1 + 500} ${H} L${X0 - 300} ${H} Z`;
const A = tepi(PASIR - 60, 46, 520);
add(garis(A, '#ffe9d6', 26, 'opacity="0.75"'));
const B = tepi(PASIR + 20, 60, 640);
add(bentuk(tutup(B), '#fff6ea'), `<g transform="translate(0 34)">${bentuk(tutup(B), 'url(#basah)')}</g>`);
for (let i = 0; i < 130; i++) add(lonjong(rnd(X0, X1), PASIR + rnd(10, 52), rnd(8, 26), rnd(5, 12), '#ffffff', 'opacity="0.8"'));
add(lonjong(SX - 120, PASIR + 130, 700, 60, '#ffe6b4', 'opacity="0.45" filter="url(#lembut)"'));
add(bentuk(tutup(tepi(PASIR + 230, 40, 900)), 'url(#pasir)'));
for (let i = 0; i < 420; i++) { const y = rnd(PASIR + 280, H); add(lonjong(rnd(X0, X1), y, rnd(3, 8), rnd(2, 5), i % 2 ? '#b98254' : '#fff0d0', 'opacity="0.55"')); }
// Kerang, bintang laut.
def('<g id="kerang"><path d="M0 40 C-70 30 -84 -40 -46 -66 C-20 -84 20 -84 46 -66 C84 -40 70 30 0 40 Z" fill="#ffd9d2" stroke="#e39a96" stroke-width="7"/><path d="M0 36 L-44 -58 M0 36 L-16 -72 M0 36 L16 -72 M0 36 L44 -58" stroke="#e39a96" stroke-width="6" fill="none"/></g>');
def(`<g id="bintangLaut"><path d="M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 34 : 86; return `${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`; }).join(' L')} Z" fill="#ff8f6a" stroke="#ff8f6a" stroke-width="22" stroke-linejoin="round"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-44" r="6" fill="#ffd2b0" transform="rotate(${a})"/>`).join('')}</g>`);
for (const [x, y, s, r, n] of [[-720, 3250, 0.95, -14, 'kerang'], [-560, 3400, 0.6, 20, 'kerang'], [690, 3390, 0.9, 12, 'bintangLaut'], [900, 3210, 0.6, -30, 'kerang'], [-1500, 3300, 1, 8, 'bintangLaut'], [1900, 3360, 1, -10, 'kerang'], [-2900, 3380, 1, 16, 'kerang'], [3300, 3300, 1.1, 24, 'bintangLaut']]) add(lonjong(AXIS + x, y + 44 * s, 90 * s, 18 * s, '#a86f48', 'opacity="0.35"'), pakai(n, AXIS + x, y, s, r));
// Payung + kursi santai (kanan) dan pohon kelapa (kiri).
const payung = (px, s = 1) => add(`<g transform="translate(${px} 3230) scale(${s})">${lonjong(40, 6, 620, 46, '#a86f48', 'opacity="0.35"')}<path d="M0 0 L-46 -1240" stroke="#fff3e2" stroke-width="24"/><path d="M-560 -1010 Q-420 -1420 -60 -1400 Q320 -1400 470 -960 Q200 -1040 -46 -1016 Q-300 -1060 -560 -1010 Z" fill="#ff7f7a"/><path d="M-300 -1034 Q-280 -1330 -60 -1400 Q-200 -1300 -170 -1026 Z M70 -1016 Q80 -1300 -60 -1400 Q230 -1330 250 -1000 Z" fill="#fff3e2"/><circle cx="-60" cy="-1412" r="22" fill="#fff3e2"/><path d="M90 0 L190 -210 L560 -210 L640 0 M190 -210 L20 -560" stroke="#8a5a44" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M10 -570 L190 -236 L600 -236 L600 -200 L170 -200 L-30 -552 Z" fill="#8fd0d6"/></g>`);
payung(AXIS + 1540); payung(AXIS - 3500, 0.95);
const kelapa = (x, s, arah) => { const L = [-168, -140, -108, -74, -40, -8].map((a) => `<g transform="translate(${arah * 330} -1880) rotate(${a})"><path d="M0 0 Q330 -150 720 90 Q360 -10 0 40 Z" fill="#5a3a5e"/><path d="M0 10 Q330 -100 700 86" stroke="#8a5a7e" stroke-width="8" fill="none"/></g>`).join(''); add(`<g transform="translate(${x} 3180) scale(${s})">${lonjong(30, 0, 330, 40, '#a86f48', 'opacity="0.35"')}<path d="M-60 0 Q${arah * 70 - 46} -1000 ${arah * 330 - 24} -1890 L${arah * 330 + 24} -1890 Q${arah * 70 + 50} -960 70 0 Z" fill="#6e4660"/>${Array.from({ length: 12 }, (_, k) => `<path d="M${f(-46 + arah * (k * k * 1.7 + k * 5))} ${-120 - k * 140} l ${96 - k * 4} -12" stroke="#8a5a78" stroke-width="9"/>`).join('')}${L}<circle cx="${arah * 300}" cy="-1850" r="52" fill="#4a2f4e"/><circle cx="${arah * 372}" cy="-1836" r="48" fill="#5a3a5e"/></g>`); };
kelapa(AXIS - 1500, 1, 1); kelapa(AXIS + 3200, 1.05, -1); kelapa(AXIS + 4300, 0.85, 1);
rad('hangat', [[0, '#ffe2b0', 0.32], [1, '#ffe2b0', 0]]);
add(lonjong(AXIS, 1500, 1300, 1500, 'url(#hangat)'));
g.bayangKaki('#7a4326', 0.45);
void W; void kotak;
g.simpan();
