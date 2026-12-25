#!/usr/bin/env node
/** Bawah Laut: berkas cahaya dari permukaan, terumbu warna-warni, ubur-ubur, ikan, kerang mutiara. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('bawah-laut', 101);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, pakai, bukit } = g;
const DASAR = 3030;
lin('air', [[0, '#8fe6e6'], [0.25, '#3fb6cf'], [0.65, '#1f7fb0'], [1, '#1c4f8a']]);
lin('berkas', [[0, '#f2fffb', 0.55], [1, '#d6fbff', 0]]);
lin('pasir', [[0, '#f3dcae'], [1, '#b9946c']]);
lin('ubur', [[0, '#ffd7ee', 0.95], [1, '#d59af0', 0.75]]);
rad('gel', [[0, '#ffffff', 0.05], [0.75, '#e6fbff', 0.2], [1, '#ffffff', 0.75]]);
rad('mutiara', [[0, '#ffffff'], [0.6, '#fff0f4'], [1, '#e6c4dc']]);
rad('atas', [[0, '#f6fffa', 0.9], [1, '#c8fbf4', 0]]);
rad('uburG', [[0, '#ffc4f0', 0.4], [1, '#ffc4f0', 0]]);
kabur('jauh', 12); kabur('sinar', 18);
add(penuh(0, H, 'url(#air)'));
add(lonjong(AXIS + 200, -60, 3400, 760, 'url(#atas)'));
for (let i = 0; i < 26; i++) { const x = rnd(X0, X1); add(garis(`M${f(x)} ${f(rnd(20, 190))} q 90 -40 180 0 t 180 0 t 180 0`, '#ffffff', 10, `opacity="${f(rnd(0.25, 0.6))}"`)); }
for (let i = 0; i < 13; i++) { const x = AXIS + (i - 6) * 820 + rnd(-160, 160); const w = rnd(110, 330); add(bentuk(`M${f(x)} -20 H${f(x + w)} L${f(x + w * 2.3 - (i - 6) * -90)} 2800 H${f(x - w * 1.1 + (i - 6) * 90)} Z`, 'url(#berkas)', `opacity="${f(rnd(0.4, 0.85))}" filter="url(#sinar)"`)); }
// Batuan dan istana karang jauh.
add(bukit(2250, 240, 760, 3300, '#2f86b4', 'opacity="0.55" filter="url(#jauh)"'));
const menara = (x, w, t) => add(`<g opacity="0.5" filter="url(#jauh)" fill="#7cc4dc"><rect x="${x - w / 2}" y="${2700 - t}" width="${w}" height="${t}" rx="20"/><path d="M${x - w / 2 - 24} ${2712 - t} Q${x} ${2560 - t - w} ${x + w / 2 + 24} ${2712 - t} Z"/><circle cx="${x}" cy="${2600 - t - w * 0.6}" r="22"/></g>`);
for (const o of [-1150, 2900]) { menara(AXIS + o - 230, 130, 620); menara(AXIS + o, 190, 940); menara(AXIS + o + 240, 130, 700); menara(AXIS + o + 100, 460, 330); }
add(bukit(2560, 180, 640, 3300, '#24689e', 'opacity="0.8"'));
// Rumput laut bergelombang.
const rumput = (x, y, t, w, c) => { let d = `M${f(x - w / 2)} ${y}`; const n = 6; const sisi = []; for (let k = 1; k <= n; k++) { const yy = y - (t * k) / n; const ox = Math.sin(k * 1.25 + x * 0.01) * 52; sisi.push([x + ox, yy, (w / 2) * (1 - k / (n + 0.4))]); } let [px, py] = [x - w / 2, y]; for (const [a, b, q] of sisi) { d += ` Q${f(px + (k0(px, a)))} ${f((py + b) / 2)} ${f(a - q)} ${f(b)}`; [px, py] = [a - q, b]; } [px, py] = [sisi[n - 1][0], sisi[n - 1][1]]; for (const [a, b, q] of [...sisi].reverse().slice(1)) { d += ` Q${f(px + 20)} ${f((py + b) / 2)} ${f(a + q)} ${f(b)}`; [px, py] = [a + q, b]; } add(bentuk(`${d} L${f(x + w / 2)} ${y} Z`, c)); };
const k0 = (a, b) => (b - a) * 0.2 - 16;
for (let i = 0; i < 70; i++) { const x = rnd(X0, X1); if (Math.abs(x - AXIS) < 620) continue; rumput(x, 3090, rnd(500, 1400), rnd(50, 86), ['#2f9a7c', '#4cb888', '#237f78', '#6fcf96'][i % 4]); }
add(bukit(DASAR, 34, 700, H + 20, 'url(#pasir)'));
for (let i = 0; i < 90; i++) add(garis(`M${f(rnd(X0, X1))} ${f(rnd(3120, H))} q 60 -22 120 0 t 120 0`, i % 2 ? '#fff3d0' : '#a98260', 6, 'opacity="0.45"'));
for (let i = 0; i < 26; i++) add(garis(`M${f(rnd(X0, X1))} ${f(rnd(3080, 3440))} q 80 -46 170 0 t 170 0 t 170 0`, '#e8fff6', 14, 'opacity="0.24" filter="url(#jauh)"'));
// Karang.
const kipas = (x, y, s, c, c2) => { const j = []; const cabang = (a, b, sudut, p, l) => { if (l === 0) return; const nx = a + Math.cos(sudut) * p; const ny = b + Math.sin(sudut) * p; j.push(`M${f(a)} ${f(b)} L${f(nx)} ${f(ny)}`); cabang(nx, ny, sudut - 0.38, p * 0.78, l - 1); cabang(nx, ny, sudut + 0.36, p * 0.8, l - 1); }; cabang(x, y, -Math.PI / 2, 150 * s, 6); add(garis(j.join(' '), c, f(34 * s)), garis(j.slice(-40).join(' '), c2, f(12 * s))); };
const otak = (x, y, r, c, c2) => { add(bentuk(`M${x - r} ${y} A${r} ${r * 0.86} 0 0 1 ${x + r} ${y} Z`, c)); for (let k = 0; k < 5; k++) add(garis(`M${f(x - r * 0.8 + k * r * 0.36)} ${y - 8} q ${f(r * 0.14)} ${f(-r * 0.3)} 0 ${f(-r * 0.42)} q ${f(-r * 0.1)} ${f(-r * 0.2)} ${f(r * 0.1)} ${f(-r * 0.24)}`, c2, f(r * 0.06), 'opacity="0.8"')); };
const tabung = (x, y, s, c, c2) => { for (const [d, t] of [[-120, 300], [-44, 470], [44, 380], [122, 240]]) add(bentuk(`M${x + d * s - 34 * s} ${y} L${x + d * s - 46 * s} ${y - t * s} H${x + d * s + 46 * s} L${x + d * s + 34 * s} ${y} Z`, c), lonjong(x + d * s, y - t * s, 46 * s, 17 * s, c2)); };
const R = [['#ff7f8f', '#ffc0c4'], ['#ff9a5a', '#ffd0a0'], ['#c98af0', '#ecc8ff'], ['#ffcf5a', '#fff0b0'], ['#ff8fc4', '#ffd0ea'], ['#5ad0c0', '#c0f6ea']];
[-820, 880, -1430, 1500, -2050, 2150, -2700, 2800, -3400, 3500, -4100, 4200, -4800, 4950].forEach((d, i) => { const [c, c2] = R[i % 6]; const [e, e2] = R[(i + 2) % 6]; const [h, h2] = R[(i + 4) % 6]; const x = AXIS + d; const s = Math.abs(d) < 1000 ? 0.92 : 1.3; kipas(x + 60 * s, 3150, s, c, c2); tabung(x - 210 * s, 3190, 0.9 * s, e, e2); otak(x + 230 * s, 3210, 150 * s, h, h2); });
// Kerang raksasa dengan mutiara (kiri depan) + peti kecil bintang laut.
const kerang = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="70" rx="330" ry="40" fill="#7a5a4a" opacity="0.35"/><path d="M-290 -10 Q-330 -300 -170 -330 Q-120 -410 0 -390 Q120 -410 170 -330 Q330 -300 290 -10 Z" fill="#ffc4d6"/><path d="M0 -10 V-386 M-90 -10 L-150 -326 M90 -10 L150 -326 M-190 -10 L-270 -220 M190 -10 L270 -220" stroke="#f093b0" stroke-width="16"/><path d="M-300 -10 Q0 -70 300 -10 Q270 90 0 90 Q-270 90 -300 -10 Z" fill="#ffb0c8"/><ellipse cx="0" cy="-10" rx="250" ry="34" fill="#fff0f5"/><circle cx="0" cy="-70" r="82" fill="url(#mutiara)"/><circle cx="-26" cy="-98" r="18" fill="#ffffff"/></g>`);
kerang(AXIS - 1080, 3330, 0.95); kerang(AXIS + 2480, 3350, 1.05); kerang(AXIS - 3800, 3350, 1);
def(`<path id="bl" d="M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 34 : 86; return `${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`; }).join(' L')} Z" fill="#ff9a6a" stroke="#ff9a6a" stroke-width="24" stroke-linejoin="round"/>`);
for (const [d, y, r] of [[760, 3400, 14], [-620, 3440, -20], [1800, 3420, 30], [-2500, 3400, 0], [3700, 3420, 12]]) add(pakai('bl', AXIS + d, y, 0.7, r));
// Ikan, ubur-ubur, gelembung.
const ikan = (x, y, s, c, c2, arah) => add(`<g transform="translate(${x} ${y}) scale(${arah * s} ${s})"><path d="M86 0 L170 -66 Q150 0 170 66 Z" fill="${c2}"/><path d="M-20 -58 Q30 -120 70 -40 Z M-10 58 Q30 104 56 40 Z" fill="${c2}"/><ellipse cx="0" cy="0" rx="112" ry="66" fill="${c}"/><path d="M-34 -62 Q-6 0 -34 62 Q-6 66 10 64 Q36 0 10 -65 Q-10 -68 -34 -62 Z" fill="#fff8ee" opacity="0.92"/><circle cx="-66" cy="-12" r="14" fill="#2a2440"/><circle cx="-70" cy="-17" r="5" fill="#fff"/><path d="M-104 14 q 14 10 22 0" stroke="#2a2440" stroke-width="5" fill="none"/></g>`);
for (const [d, y, s, n, a] of [[-900, 1700, 1, 1, 1], [-1240, 1960, 0.7, 0, 1], [900, 1900, 0.9, 4, -1], [1260, 1600, 0.72, 3, -1], [-2300, 1300, 1.2, 4, 1], [-2800, 1700, 0.9, 3, 1], [2200, 1200, 1.2, 1, -1], [2700, 1750, 1, 0, -1], [3900, 1300, 1.1, 5, -1], [-4000, 1500, 1.2, 1, 1], [4700, 1900, 1, 4, -1]]) ikan(AXIS + d, y, s, ...R[n], a);
for (let i = 0; i < 34; i++) { const [cx, cy] = i < 17 ? [AXIS - 1700, 900] : [AXIS + 1650, 760]; const x = cx + rnd(-420, 420); const y = cy + rnd(-150, 150); add(bentuk(`M${f(x)} ${f(y)} q 32 -24 66 0 l 24 -18 v 36 l -24 -18 q -34 24 -66 0 Z`, '#d9f7ff', 'opacity="0.75"')); }
const ubur = (x, y, s) => { const j = [`<circle r="330" fill="url(#uburG)"/>`]; for (let k = -3; k <= 3; k++) j.push(garis(`M${k * 40} 20 q ${26 - k * 4} 90 0 180 t 0 ${150 + (k % 2) * 60}`, k % 2 ? '#f6c4f0' : '#ffe2f6', 11, 'opacity="0.8"')); j.push('<path d="M-170 20 Q-180 -170 0 -176 Q180 -170 170 20 Q142 60 112 24 Q84 60 56 24 Q28 60 0 24 Q-28 60 -56 24 Q-84 60 -112 24 Q-142 60 -170 20 Z" fill="url(#ubur)"/><ellipse cx="-60" cy="-100" rx="46" ry="26" fill="#fff" opacity="0.6" transform="rotate(-28 -60 -100)"/><path d="M-60 -24 q 14 -14 28 0 M32 -24 q 14 -14 28 0" stroke="#7a4a90" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-10 -8 q 10 10 20 0" stroke="#7a4a90" stroke-width="7" fill="none" stroke-linecap="round"/>'); add(`<g transform="translate(${x} ${y}) scale(${s})">${j.join('')}</g>`); };
ubur(AXIS + 880, 880, 0.95); ubur(AXIS - 960, 900, 0.72); ubur(AXIS - 3100, 900, 1.2); ubur(AXIS + 3200, 820, 1.2); ubur(AXIS + 4500, 1200, 0.9);
for (let i = 0; i < 130; i++) { const x = rnd(X0, X1); const r = rnd(10, 52); add(`<circle cx="${f(x)}" cy="${f(rnd(200, 2900))}" r="${f(r)}" fill="url(#gel)" opacity="0.8"/>`); }
rad('halo', [[0, '#effffb', 0.5], [1, '#effffb', 0]]);
add(lonjong(AXIS, 1300, 1000, 1500, 'url(#halo)'));
g.bayangKaki('#4a3a4a', 0.42);
g.simpan();
