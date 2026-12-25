#!/usr/bin/env node
/** Festival Kembang Api: malam musim panas, lampion, kedai-kedai bergaris, kembang api di atas bukit. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('kembang-api', 67);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, grup, bukit, kotak } = g;
const TANAH = 2860;
lin('langit', [[0, '#0d1238'], [0.5, '#26286a'], [0.85, '#5a3f86'], [1, '#a35f8e']]);
lin('tanah', [[0, '#6a5570'], [1, '#33283f']]);
rad('lampionG', [[0, '#ffb45a', 0.55], [1, '#ff8a4a', 0]]);
rad('kedaiG', [[0, '#ffe2a0', 0.9], [0.5, '#ffb45a', 0.35], [1, '#ffb45a', 0]]);
lin('lampion', [[0, '#ff7a55'], [0.5, '#ffb36a'], [1, '#e8483e']]);
lin('lampionP', [[0, '#ffe6c0'], [0.5, '#fff9e6'], [1, '#ffd08a']]);
lin('dalam', [[0, '#ffe9b4'], [1, '#f2a866']]);
kabur('tipis', 7); kabur('banyak', 22);
def('<g id="lpn"><circle r="190" fill="url(#lampionG)"/><rect x="-26" y="-86" width="52" height="18" rx="6" fill="#2e2232"/><ellipse rx="66" ry="76" fill="url(#lampion)"/><path d="M-60 -30 Q0 -18 60 -30 M-66 0 Q0 14 66 0 M-60 32 Q0 46 60 32" stroke="#b8322e" stroke-width="5" fill="none" opacity="0.6"/><rect x="-26" y="70" width="52" height="16" rx="6" fill="#2e2232"/></g>');
def('<g id="lpp"><circle r="190" fill="url(#lampionG)"/><rect x="-26" y="-86" width="52" height="18" rx="6" fill="#2e2232"/><ellipse rx="66" ry="76" fill="url(#lampionP)"/><path d="M-60 -30 Q0 -18 60 -30 M-66 0 Q0 14 66 0 M-60 32 Q0 46 60 32" stroke="#d99a5a" stroke-width="5" fill="none" opacity="0.6"/><rect x="-26" y="70" width="52" height="16" rx="6" fill="#2e2232"/></g>');
add(penuh(0, 2700, 'url(#langit)'));
for (let i = 0; i < 260; i++) add(lonjong(rnd(X0, X1), rnd(0, 1500), rnd(2, 5), rnd(2, 5), '#dfe4ff', `opacity="${f(rnd(0.25, 0.9))}"`));
// Kembang api: cincin garis yang menebal di ujung.
const letus = (x, y, R, warna, warna2, n = 34) => { const j = [lonjong(x, y, R * 1.25, R * 1.25, `url(#k${warna.slice(1)})`)]; rad(`k${warna.slice(1)}`, [[0, warna, 0.42], [1, warna, 0]]); for (const [r0, r1, c, m, geser] of [[0.3, 1, warna, n, 0], [0.14, 0.62, warna2, Math.round(n * 0.7), 0.08]]) for (let k = 0; k < m; k++) { const a = (k / m) * 6.283 + geser; const r = R * r1 * rnd(0.92, 1.04); const [c1, s1] = [Math.cos(a), Math.sin(a)]; const jatuh = R * 0.07 * r1; j.push(garis(`M${f(x + c1 * R * r0)} ${f(y + s1 * R * r0)} Q${f(x + c1 * r * 0.75)} ${f(y + s1 * r * 0.75)} ${f(x + c1 * r)} ${f(y + s1 * r + jatuh)}`, c, f(R * 0.013), 'opacity="0.85"'), `<circle cx="${f(x + c1 * r)}" cy="${f(y + s1 * r + jatuh)}" r="${f(R * 0.02)}" fill="#fff8e0"/>`); } j.push(`<circle cx="${x}" cy="${y}" r="${f(R * 0.05)}" fill="#fffbe8"/>`); add(j.join('')); };
letus(AXIS - 780, 760, 470, '#ff8fb0', '#ffe39a'); letus(AXIS + 830, 560, 400, '#8fd6ff', '#ffffff'); letus(AXIS + 690, 1420, 250, '#ffd06a', '#ff9a6a', 26);
letus(AXIS - 2350, 620, 560, '#ffd06a', '#ff8fb0', 38); letus(AXIS + 2450, 820, 600, '#d6a0ff', '#ffe39a', 40); letus(AXIS - 3900, 980, 420, '#8fe8c0', '#ffffff'); letus(AXIS + 4250, 560, 480, '#ff9a7a', '#ffe39a'); letus(AXIS - 1560, 1400, 220, '#c9b0ff', '#ffffff', 24); letus(AXIS + 1650, 1420, 210, '#ff8fb0', '#ffffff', 24);
add(bukit(2150, 130, 1000, 2900, '#2b2458'), bukit(2330, 70, 560, 2900, '#1f1a44'));
for (let i = 0; i < 200; i++) add(lonjong(rnd(X0, X1), rnd(2330, 2560), rnd(4, 9), rnd(4, 9), i % 3 ? '#ffd68a' : '#ffb0c0', `opacity="${f(rnd(0.4, 0.95))}"`));
add(penuh(2560, 320, '#2a2146'));
add(penuh(TANAH, H - TANAH, 'url(#tanah)'));
// Jalan batu berpantulan cahaya kedai.
for (let r = 0; r < 7; r++) { const y = TANAH + 14 + r * 34 + r * r * 9; const w = 150 + r * 46; for (let k = -40; k < 40; k++) { const x = AXIS + (k + (r % 2) / 2) * w; if (x < X0 - w || x > X1) continue; add(kotak(x + 6, y, w - 12, 26 + r * 13, r % 2 ? '#84698a' : '#785f82', `rx="${10 + r * 2}" opacity="${f(rnd(0.35, 0.75))}"`)); } }
// Kedai bergaris.
const BUAH = ['#ff6a6a', '#ffd05a', '#8fd6ff', '#ffb0cc', '#a9e0a0'];
const kedai = (x, c, jual) => { const w = 1040; add(lonjong(x + w / 2, 3150, 1100, 330, 'url(#kedaiG)', 'opacity="0.55"'), kotak(x + 30, 2010, 34, 1130, '#5a3a34'), kotak(x + w - 64, 2010, 34, 1130, '#5a3a34'), kotak(x + 60, 2050, w - 120, 620, 'url(#dalam)'), lonjong(x + w / 2, 2300, 620, 420, 'url(#kedaiG)'));
  if (jual === 'permen') for (let k = 0; k < 7; k++) add(garis(`M${x + 170 + k * 118} 2660 V2420`, '#c98d5c', 12), `<circle cx="${x + 170 + k * 118}" cy="2390" r="46" fill="#e8313e"/><circle cx="${x + 155 + k * 118}" cy="2374" r="12" fill="#ffd2d2"/>`);
  else if (jual === 'topeng') for (let k = 0; k < 4; k++) { const mx = x + 220 + k * 200; add(bentuk(`M${mx - 60} 2250 L${mx - 50} 2150 L${mx - 12} 2204 H${mx + 12} L${mx + 50} 2150 L${mx + 60} 2250 Q${mx + 56} 2350 ${mx} 2374 Q${mx - 56} 2350 ${mx - 60} 2250 Z`, '#fffaf2'), garis(`M${mx - 36} 2256 q 14 -14 28 0 M${mx + 8} 2256 q 14 -14 28 0`, '#3a2a34', 8), lonjong(mx, 2310, 9, 7, '#e8313e'), bentuk(`M${mx - 46} 2170 L${mx - 40} 2212 L${mx - 24} 2204 Z M${mx + 46} 2170 L${mx + 40} 2212 L${mx + 24} 2204 Z`, '#ff8f9a')); for (let k = 0; k < 6; k++) add(`<circle cx="${x + 180 + k * 134}" cy="2590" r="52" fill="${BUAH[k % 5]}"/><path d="M${x + 132 + k * 134} 2590 q 48 -24 96 0" stroke="#fff" stroke-width="7" fill="none" opacity="0.8"/>`); }
  else for (let k = 0; k < 5; k++) { const mx = x + 190 + k * 166; add(bentuk(`M${mx - 50} 2560 H${mx + 50} L${mx + 32} 2662 H${mx - 32} Z`, '#fffaf2'), `<circle cx="${mx}" cy="2520" r="58" fill="#f4faff"/>`, bentuk(`M${mx - 56} 2508 Q${mx} 2420 ${mx + 56} 2508 Q${mx + 20} 2540 ${mx} 2512 Q${mx - 24} 2546 ${mx - 56} 2508 Z`, BUAH[k])); }
  add(kotak(x, 2660, w, 60, '#a8663e', 'rx="10"'), kotak(x + 30, 2720, w - 60, 430, c), ...Array.from({ length: 5 }, (_, k) => kotak(x + 30 + k * 196 + 98, 2720, 98, 430, '#fffaf2', 'opacity="0.92"')));
  const n = 8; for (let k = 0; k < n; k++) { const a = x - 70 + (k * (w + 140)) / n; const b = (w + 140) / n; add(bentuk(`M${f(x + 40 + (k * (w - 80)) / n)} 1720 H${f(x + 40 + ((k + 1) * (w - 80)) / n)} L${f(a + b)} 2010 Q${f(a + b / 2)} 2110 ${f(a)} 2010 Z`, k % 2 ? '#fffaf2' : c)); } };
kedai(AXIS - 2080, '#e8483e', 'permen'); kedai(AXIS + 1010, '#4a7fd0', 'topeng'); kedai(AXIS - 3700, '#e8a030', 'serut'); kedai(AXIS + 2620, '#d8568a', 'serut'); kedai(AXIS - 5300, '#4a9a86', 'topeng'); kedai(AXIS + 4240, '#e8483e', 'permen');
// Tiang dan untaian lampion.
const P = [-5700, -3980, -2370, -960, 960, 2335, 3950, 5700];
const T = 1180;
for (let i = 0; i < P.length - 1; i++) add(g.untai(AXIS + P[i], T, AXIS + P[i + 1], T, i === 3 ? -230 : 120, i === 3 ? 8 : 6, (x, y, k) => `<use href="#${k % 2 ? 'lpn' : 'lpp'}" transform="translate(${f(x)} ${f(y + 90)}) scale(${i === 3 ? 0.8 : 0.95})"/>`, '#2e2232'));
for (const d of P.slice(1, -1)) add(kotak(AXIS + d - 16, T - 40, 32, 2010, '#2e2232', 'rx="12"'), lonjong(AXIS + d, 3150, 70, 16, '#1c1528', 'opacity="0.6"'));
rad('halo', [[0, '#ffcf9a', 0.34], [1, '#ffcf9a', 0]]);
add(lonjong(AXIS, 1700, 1150, 1500, 'url(#halo)'), lonjong(AXIS, 3300, 1100, 170, '#ffcf8a', 'opacity="0.2" filter="url(#banyak)"'));
g.bayangKaki('#150d24', 0.6);
void grup;
g.simpan();
