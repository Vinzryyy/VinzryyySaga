#!/usr/bin/env node
/** Junjou Shugi (Prinsip Kesucian Hati): aula berjendela kaca patri, hati putih di tengahnya, bunga lili dan lilin. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('aula-kaca-patri', 173);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, kotak, pakai } = g;
const LANTAI = 2880;
lin('dinding', [[0, '#d9cbe4'], [1, '#f2e4e6']]);
lin('tiang', [[0, '#c4b4d4'], [0.35, '#fffaf8'], [1, '#c9b8d2']], true);
lin('lantai', [[0, '#e6d6e2'], [1, '#b49cba']]);
lin('karpet', [[0, '#a83450'], [1, '#d04a62']]);
rad('cahaya', [[0, '#fff3cc', 0.95], [0.3, '#ffdf9a', 0.4], [1, '#ffdf9a', 0]]);
kabur('sinar', 30); kabur('lunak', 18);
add(penuh(0, LANTAI, 'url(#dinding)'));
for (let y = 200, r = 0; y < LANTAI; y += 210, r++) { add(penuh(y, 5, '#b9a6c8', 'opacity="0.4"')); for (let x = X0 + (r % 2) * 230; x < X1; x += 460) add(kotak(x, y, 5, 210, '#b9a6c8', 'opacity="0.4"')); }
// Kaca patri: kepingan warna disusun mengelilingi hati, dibingkai lengkung runcing.
const W1 = ['#f48aa4', '#ffcf7a', '#8fd0e8', '#b79cf0', '#a4deb4', '#ffb08a', '#f7b6d6', '#7fb4ec'];
const jendela = (cx, w, y0, y1, n) => { const l = w / 2; const P = `M${cx - l} ${y1} V${y0 + w * 0.75} Q${cx - l} ${y0 + w * 0.2} ${cx} ${y0} Q${cx + l} ${y0 + w * 0.2} ${cx + l} ${y0 + w * 0.75} V${y1} Z`; def(`<clipPath id="jd${n}"><path d="${P}"/></clipPath>`); const hy = y0 + (y1 - y0) * 0.42; const j = [bentuk(P, '#fff0c8')]; const R = Math.hypot(w, y1 - y0); const m = 20;
  for (let r = 4; r >= 0; r--) for (let k = 0; k < m; k++) { const a = ((k + (r % 2) / 2) / m) * 6.2832; const b = ((k + 1 + (r % 2) / 2) / m) * 6.2832; const q = R * (0.16 + r * 0.15); j.push(bentuk(`M${cx} ${f(hy)} L${f(cx + Math.cos(a) * q)} ${f(hy + Math.sin(a) * q)} L${f(cx + Math.cos(b) * q)} ${f(hy + Math.sin(b) * q)} Z`, W1[(k * 3 + r * 5) % 8], `stroke="#5a4a72" stroke-width="${f(w * 0.011)}"`)); }
  const s = w * 0.0021; j.push(`<path transform="translate(${cx} ${f(hy)}) scale(${f(s * 100) / 100})" d="M0 150 C-250 -20 -150 -210 0 -92 C150 -210 250 -20 0 150 Z" fill="#fffdf8" stroke="#5a4a72" stroke-width="12"/><path transform="translate(${cx} ${f(hy)}) scale(${f(s * 100) / 100})" d="M0 -92 V150 M-160 -50 L0 20 L160 -50" stroke="#5a4a72" stroke-width="7" fill="none" opacity="0.55"/>`);
  add(bentuk(P, '#fff', 'stroke="#fffaf6" stroke-width="86" stroke-linejoin="round"'), `<g clip-path="url(#jd${n})">${j.join('')}</g>`, bentuk(P, 'none', 'stroke="#a892ba" stroke-width="22" stroke-linejoin="round"'), kotak(cx - l - 80, y1, w + 160, 60, '#fffaf6', 'rx="14"'), kotak(cx - l - 80, y1 + 52, w + 160, 12, '#b9a6c8')); };
jendela(AXIS, 1240, 160, 2240, 0); [-1640, 1640, -2880, 2880, -4120, 4120, -5360, 5360].forEach((d, i) => jendela(AXIS + d, 760, 560, 2240, i + 1));
// Berkas cahaya berwarna dari jendela ke lantai.
for (const [d, c] of [[-1640, '#f48aa4'], [1640, '#8fd0e8'], [-2880, '#ffcf7a'], [2880, '#b79cf0'], [-4120, '#8fd0e8'], [4120, '#f48aa4']]) add(bentuk(`M${AXIS + d - 330} 900 H${AXIS + d + 330} L${AXIS + d * 0.82 + 560} ${H} H${AXIS + d * 0.82 - 560} Z`, c, 'opacity="0.17" filter="url(#sinar)"'));
add(penuh(LANTAI - 90, 90, '#c4b0d0'), penuh(LANTAI - 100, 16, '#fffaf6'), penuh(LANTAI, H - LANTAI, 'url(#lantai)'));
for (let i = -26; i <= 26; i++) add(garis(`M${AXIS + i * 260} ${LANTAI} L${AXIS + i * 420} ${H}`, '#9c84a8', 5, 'opacity="0.5"')); for (const y of [2960, 3070, 3210, 3390]) add(penuh(y, 5, '#9c84a8', 'opacity="0.5"'));
for (let i = 0; i < 70; i++) add(lonjong(rnd(X0, X1), rnd(2930, H), rnd(60, 180), rnd(12, 26), W1[i % 8], 'opacity="0.3" filter="url(#lunak)"'));
add(bentuk(`M${AXIS - 330} ${LANTAI} H${AXIS + 330} L${AXIS + 640} ${H} H${AXIS - 640} Z`, 'url(#karpet)'), garis(`M${AXIS - 296} ${LANTAI} L${AXIS - 580} ${H} M${AXIS + 296} ${LANTAI} L${AXIS + 580} ${H}`, '#ffd98c', 14));
for (const d of [-1000, 1000, -2260, 2260, -3500, 3500, -4740, 4740]) { const x = AXIS + d; add(lonjong(x, 3110, 190, 28, '#6a5480', 'opacity="0.4"'), kotak(x - 82, 0, 164, 3040, 'url(#tiang)'), ...[-40, 0, 40].map((a) => kotak(x + a - 4, 330, 8, 2620, '#b9a6c8', 'opacity="0.6"')), kotak(x - 126, 230, 252, 90, '#fffaf6', 'rx="20"'), kotak(x - 110, 310, 220, 34, '#e0c47c', 'rx="14"'), kotak(x - 126, 2990, 252, 116, '#fffaf6', 'rx="18"'), kotak(x - 110, 2962, 220, 34, '#e0c47c', 'rx="14"')); }
def('<g id="lili"><path d="M0 0 Q-20 200 0 420" stroke="#5d9a6c" stroke-width="16" fill="none"/><path d="M-6 260 Q-110 180 -150 60 Q-20 130 -2 240 Z" fill="#6fb07c"/><path d="M0 30 Q-90 -20 -140 -130 Q-60 -120 -30 -50 Q-40 -150 0 -200 Q40 -150 30 -50 Q60 -120 140 -130 Q90 -20 0 30 Z" fill="#fffefb"/><path d="M0 20 Q-20 -90 0 -180 M0 20 Q-60 -40 -110 -112 M0 20 Q60 -40 110 -112" stroke="#ecd2e2" stroke-width="7" fill="none"/><path d="M0 0 L-24 -86 M0 0 L0 -100 M0 0 L24 -86" stroke="#f0b84c" stroke-width="7"/><circle cx="-24" cy="-90" r="10" fill="#f0a03c"/><circle cy="-104" r="10" fill="#f0a03c"/><circle cx="24" cy="-90" r="10" fill="#f0a03c"/></g>');
const vas = (x, y, s) => { add(lonjong(x, y, 210 * s, 26 * s, '#6a5480', 'opacity="0.4"')); for (const [a, b, r] of [[-120, -760, -20], [110, -780, 18], [-50, -860, -8], [50, -870, 8], [0, -960, 0]]) add(pakai('lili', x + a * s, y + b * s, s * 0.92, r)); add(`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-110 -470 H110 Q70 -400 120 -260 Q150 -90 70 0 H-70 Q-150 -90 -120 -260 Q-70 -400 -110 -470 Z" fill="#fffaf6"/><path d="M-126 -240 Q0 -200 126 -240 M-120 -200 Q0 -160 122 -200" stroke="#e0c47c" stroke-width="13" fill="none"/><path d="M60 -440 Q40 -380 86 -250 Q110 -100 50 -6 H70 Q150 -90 120 -260 Q70 -400 110 -470 Z" fill="#d9c6e0" opacity="0.7"/></g>`); };
for (const [d, s] of [[-660, 0.72], [660, 0.72], [-1640, 1], [1640, 1], [-2880, 1], [2880, 1], [-4120, 1], [4120, 1]]) vas(AXIS + d, 3210, s);
const lilin = (x, t) => add(lonjong(x, 3150 - t - 130, 260, 260, 'url(#cahaya)'), kotak(x - 9, 3150 - t, 18, t, '#e0c47c'), kotak(x - 70, 3130, 140, 26, '#e0c47c', 'rx="12"'), kotak(x - 44, 3150 - t - 12, 88, 18, '#e0c47c', 'rx="9"'), kotak(x - 20, 3150 - t - 110, 40, 100, '#fffdf6', 'rx="8"'), bentuk(`M${x} ${3150 - t - 186} q 30 44 0 70 q -30 -26 0 -70 Z`, '#ffb84c'));
for (const d of [-1230, 1230, -2060, 2060, -2480, 2480, -3300, 3300, -3720, 3720]) lilin(AXIS + d, 820);
rad('halo', [[0, '#fffaf2', 0.62], [0.7, '#fffaf2', 0.25], [1, '#fffaf2', 0]]); add(lonjong(AXIS, 1300, 900, 1400, 'url(#halo)'));
g.bayangKaki('#5a1a30', 0.5);
g.simpan();
