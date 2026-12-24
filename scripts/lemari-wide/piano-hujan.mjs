#!/usr/bin/env node
/** Ame no Pianist: piano besar di alun-alun taman, malam, hujan, dan genangan yang memantulkan lampu. */
import { AXIS, H, X0, X1, f, kanvas } from './alat/kanvas.mjs';
import { lampu, pohon } from './alat/benda.mjs';

const g = kanvas('piano-hujan', 131);
const { add, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, grup, bukit, kotak } = g;
const TANAH = 2820;
lin('langit', [[0, '#16213f'], [0.55, '#2f4872'], [1, '#6b83a8']]);
lin('tanah', [[0, '#5d7196'], [1, '#2a3859']]);
lin('putih', [[0, '#ffffff'], [1, '#c3cfe4']]);
lin('awanH', [[0, '#5a6f96'], [1, '#33476f']]);
rad('cahaya', [[0, '#ffeebc', 0.95], [0.25, '#ffd98c', 0.45], [1, '#ffd98c', 0]]);
rad('genang', [[0, '#a9c4ea', 0.85], [0.8, '#8aa9d6', 0.6], [1, '#7f9ecb', 0.25]]);
kabur('jauh', 16); kabur('tipis', 7);
add(penuh(0, 2900, 'url(#langit)'));
for (let i = 0; i < 17; i++) add(g.awan(X0 + i * 700 + rnd(-140, 140), rnd(260, 640), rnd(230, 330), 'url(#awanH)', 'opacity="0.75" filter="url(#tipis)"'));
// Gedung jauh berjendela kabur, lalu pepohonan.
for (let x = X0, k = 0; x < X1; k++) { const w = rnd(300, 520); const t = rnd(700, 1350); const j = [kotak(x, 2700 - t, w, t + 60, k % 2 ? '#3a5280' : '#334a76')]; for (let b = 2760 - t; b < 2480; b += 130) for (let a = x + 50; a < x + w - 70; a += 100) if (rnd() < 0.42) j.push(kotak(a, b, 44, 66, '#ffdf9c', `opacity="${f(rnd(0.35, 0.85))}"`)); add(grup('filter="url(#tipis)"', ...j)); x += w + 20; }
for (let i = 0; i < 15; i++) { const x = X0 + 250 + i * 790 + rnd(-120, 120); if (Math.abs(x - AXIS) < 500) continue; add(grup('filter="url(#tipis)"', pohon(g, x, 2800, rnd(0.75, 0.95), ['#1f3a4c', '#2a4d5c', '#376470'], '#263350'))); }
add(bukit(TANAH - 130, 22, 300, 2960, '#274557'));
add(penuh(TANAH, H - TANAH, 'url(#tanah)'));
for (let r = 0; r < 8; r++) { const y = TANAH + 10 + r * 34 + r * r * 7; add(penuh(y, 4 + r * 0.6, '#253456', 'opacity="0.4"')); }
for (let i = -30; i <= 30; i++) add(garis(`M${AXIS + i * 200} ${TANAH} L${AXIS + i * 330} ${H}`, '#253456', 5, 'opacity="0.35"'));
for (const [d, y, r] of [[-620, 3380, 380], [760, 3400, 420], [-1700, 3240, 480], [1900, 3260, 460], [-3000, 3380, 560], [3200, 3400, 540], [4600, 3220, 460], [-4500, 3220, 480], [80, 3010, 260]]) add(lonjong(AXIS + d, y, r, r * 0.13, 'url(#genang)'), lonjong(AXIS + d + r * 0.1, y, r * 0.5, r * 0.04, '#ffeebc', 'opacity="0.45"'), garis(`M${AXIS + d - r * 0.4} ${y - 4} a ${r * 0.24} ${r * 0.035} 0 1 0 ${r * 0.48} 0 a ${r * 0.24} ${r * 0.035} 0 1 0 ${-r * 0.48} 0`, '#eaf3ff', 4, 'opacity="0.7"'));
for (const d of [-900, 1740, -2650, 3350, -4400, 4950]) add(lampu(g, AXIS + d, 3120, 1560, '#1d2a49', 'cahaya'), lonjong(AXIS + d, 3180, 420, 60, 'url(#cahaya)', 'opacity="0.6"'));
// Piano besar putih (kanan), bangku kecil, dan kertas nada.
const piano = (x, y, s) => add(`<g transform="translate(${x} ${y}) scale(${s})">${lonjong(420, 14, 620, 50, '#141d38', 'opacity="0.45"')}
<path d="M90 0 L70 -330 H130 L122 0 Z M430 0 L420 -330 H480 L468 0 Z M770 0 L752 -330 H812 L806 0 Z" fill="#b4c2dc"/>
<path d="M190 -640 L700 -1290 Q960 -1180 900 -780 L860 -630 Z" fill="#dfe7f5"/><path d="M230 -650 L700 -1240 Q900 -1140 852 -790 L820 -640 Z" fill="#8fa3c8"/><path d="M640 -640 L650 -1090" stroke="#c9a24a" stroke-width="14"/>
<path d="M0 -560 H60 Q120 -650 240 -650 H860 Q930 -560 900 -470 Q880 -330 740 -330 H60 Q10 -330 0 -380 Z" fill="url(#putih)"/><path d="M60 -400 H760" stroke="#aebddb" stroke-width="10"/>
<rect x="-70" y="-500" width="260" height="60" rx="12" fill="#ffffff"/>${Array.from({ length: 12 }, (_, k) => `<path d="M${-62 + k * 21} -500 v 40" stroke="${k % 3 ? '#22304f' : '#c3cfe4'}" stroke-width="${k % 3 ? 10 : 4}"/>`).join('')}
<path d="M130 -660 L150 -860 H330 L310 -660 Z" fill="#fffdf4"/><path d="M170 -800 h130 M166 -760 h130 M162 -720 h130" stroke="#8fa3c8" stroke-width="6"/><circle cx="210" cy="-762" r="11" fill="#22304f"/><path d="M220 -762 v -50" stroke="#22304f" stroke-width="6"/></g>`);
piano(AXIS + 640, 3190, 1); piano(AXIS - 3900, 3190, 1.05);
add(lonjong(AXIS + 560, 3300, 170, 22, '#141d38', 'opacity="0.4"'), garis(`M${AXIS + 470} 3296 V3080 M${AXIS + 650} 3296 V3080`, '#b4c2dc', 22), kotak(AXIS + 440, 3040, 240, 56, '#d86a80', 'rx="24"'));
// Payung terbuka tergeletak (kiri).
const payung = (x, y, s, c, c2) => add(`<g transform="translate(${x} ${y}) scale(${s}) rotate(-18)"><path d="M0 -20 V230 q 0 44 -40 40 q -34 -6 -30 -40" fill="none" stroke="#f0e2c4" stroke-width="16" stroke-linecap="round"/><path d="M-330 0 Q-300 -300 0 -310 Q300 -300 330 0 Q270 -54 220 0 Q165 -54 110 0 Q55 -54 0 0 Q-55 -54 -110 0 Q-165 -54 -220 0 Q-270 -54 -330 0 Z" fill="${c}"/><path d="M-110 0 Q-100 -230 0 -310 Q100 -230 110 0 Q55 -54 0 0 Q-55 -54 -110 0 Z" fill="${c2}"/><path d="M0 -310 v -34" stroke="#f0e2c4" stroke-width="14"/></g>`);
add(lonjong(AXIS - 720, 3260, 330, 34, '#141d38', 'opacity="0.4"')); payung(AXIS - 700, 3060, 0.9, '#d8506a', '#f08a9c');
for (let i = 0; i < 26; i++) { const x = rnd(X0, X1); const y = rnd(700, 2300); if (Math.abs(x - AXIS) < 420) continue; const s = rnd(0.7, 1.2); add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)}) rotate(${f(rnd(-14, 14))})" fill="#dbe8ff" opacity="${f(rnd(0.3, 0.6))}"><ellipse rx="26" ry="19" transform="rotate(-20)"/><path d="M20 -4 V-120 Q60 -100 62 -56 Q48 -84 28 -84 V-4 Z"/></g>`); }
for (let i = 0; i < 260; i++) { const x = rnd(X0, X1); const y = rnd(0, 3200); const l = rnd(70, 170); add(garis(`M${f(x)} ${f(y)} l ${f(-l * 0.08)} ${f(l)}`, '#d5e5ff', 4, `opacity="${f(rnd(0.14, 0.4))}"`)); }
rad('halo', [[0, '#dbe9ff', 0.42], [1, '#dbe9ff', 0]]); add(lonjong(AXIS, 1500, 1000, 1500, 'url(#halo)'));
g.bayangKaki('#0f1730', 0.55);
g.simpan();
