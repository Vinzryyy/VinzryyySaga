#!/usr/bin/env node
/** Ladang Bunga Matahari: siang cerah, jalan setapak di tengah, barisan bunga makin besar ke depan. */
import { AXIS, H, KAKI, X0, X1, f, kanvas } from './alat/kanvas.mjs';

const g = kanvas('bunga-matahari', 11);
const { add, def, rnd, lin, rad, kabur, penuh, lonjong, garis, bentuk, pakai, grup, bukit, awan } = g;
const CAKRA = 2290;
lin('langit', [[0, '#4fb0e6'], [0.45, '#9ad7f3'], [0.85, '#e6f6f5'], [1, '#fff3cf']]);
rad('surya', [[0, '#fffdf0', 1], [0.16, '#fff3b8', 0.95], [0.4, '#ffe48a', 0.35], [1, '#ffe48a', 0]]);
lin('awanW', [[0, '#ffffff'], [1, '#dcecf6']]);
lin('jalan', [[0, '#ecd19a'], [1, '#c99a5c']]);
lin('daunT', [[0, '#8fc257'], [1, '#4d8a35']]);
rad('biji', [[0, '#a8692c'], [0.55, '#6b3d18'], [1, '#4a280f']]);
lin('padang', [[0, '#d9c653'], [0.35, '#8fb544'], [1, '#4f8a38']]);
kabur('jauh', 9);
// Satu tangkai: batang + daun + kepala bunga (kepala di 0,0, tinggi batang 900).
const kelopak = (n, r, w, c, geser = 0) => Array.from({ length: n }, (_, k) => `<ellipse cx="0" cy="${-r}" rx="${w}" ry="${r * 0.52}" fill="${c}" transform="rotate(${f((k / n) * 360 + geser)})"/>`).join('');
def(`<g id="kepala">${kelopak(16, 132, 34, '#f2a71b')}${kelopak(16, 122, 30, '#ffcb35', 11)}<circle r="86" fill="url(#biji)"/>${Array.from({ length: 34 }, (_, k) => { const r = 12 + k * 1.95; const a = k * 2.4; return `<circle cx="${f(Math.cos(a) * r)}" cy="${f(Math.sin(a) * r)}" r="5" fill="#c98a3c" opacity="0.65"/>`; }).join('')}</g>`);
def(`<g id="tangkai"><path d="M0 40 Q26 480 0 980" stroke="#5f9a3c" stroke-width="30" fill="none" stroke-linecap="round"/><path d="M10 420 Q190 250 330 380 Q210 500 10 420 Z" fill="url(#daunT)"/><path d="M12 640 Q-190 480 -330 610 Q-190 720 12 640 Z" fill="url(#daunT)"/><path d="M14 420 Q170 370 300 382 M8 640 Q-160 590 -300 610" stroke="#b7db83" stroke-width="7" fill="none" opacity="0.7"/><use href="#kepala"/></g>`);
def('<g id="titik"><rect x="-5" y="0" width="10" height="70" fill="#5b8c3a"/><circle r="30" fill="#ffc62f"/><circle r="13" fill="#6b3d18"/></g>');

add(penuh(0, CAKRA + 20, 'url(#langit)'));
add(lonjong(AXIS + 1020, 640, 1500, 1500, 'url(#surya)'));
add(lonjong(AXIS + 1020, 640, 150, 150, '#fffdf2'));
for (const [x, y, s, o] of [[-4300, 760, 250, 0.95], [-2700, 420, 190, 0.9], [-1330, 880, 230, 0.95], [-700, 330, 120, 0.8], [2050, 1050, 250, 0.95], [3500, 560, 230, 0.9], [4900, 980, 270, 0.95], [1250, 1420, 120, 0.7]]) add(awan(AXIS + x, y, s, 'url(#awanW)', `opacity="${o}"`));
for (let i = 0; i < 5; i++) add(garis(`M${AXIS - 900 + i * 95} ${1230 + (i % 2) * 60} q 26 -26 48 0 q 22 -26 48 0`, '#4a7f9c', 8, 'opacity="0.7"'));
add(bukit(2090, 90, 900, CAKRA + 60, '#a9cfae', 'filter="url(#jauh)"'), bukit(2180, 60, 620, CAKRA + 80, '#86b975'));
// Kincir di bukit kiri.
const kx = AXIS - 1010;
add(bentuk(`M${kx - 70} 2200 L${kx - 44} 1790 L${kx + 44} 1790 L${kx + 70} 2200 Z`, '#fbf3e4'), bentuk(`M${kx - 62} 1796 Q${kx} 1690 ${kx + 62} 1796 Z`, '#c65b4c'), g.kotak(kx - 18, 2110, 36, 90, '#8a5a3c', 'rx="16"'), g.kotak(kx - 13, 1890, 26, 40, '#7fb6cf', 'rx="8"'));
for (let k = 0; k < 4; k++) add(`<g transform="translate(${kx} 1800) rotate(${22 + k * 90})"><rect x="-5" y="-240" width="10" height="240" fill="#8a5a3c"/><rect x="5" y="-232" width="44" height="170" fill="#fffaf0" stroke="#d8c4a4" stroke-width="5"/></g>`);
add(penuh(CAKRA, H - CAKRA, 'url(#padang)'));
// Jalan setapak.
const lebar = (y) => 70 + ((y - CAKRA) / (H - CAKRA)) ** 1.25 * 1000;
add(bentuk(`M${AXIS - 60} ${CAKRA} Q${AXIS - 230} 2820 ${AXIS - lebar(H)} ${H} L${AXIS + lebar(H)} ${H} Q${AXIS + 230} 2820 ${AXIS + 60} ${CAKRA} Z`, 'url(#jalan)'));
for (let i = 0; i < 46; i++) { const y = rnd(2560, H); add(lonjong(AXIS + rnd(-0.75, 0.75) * lebar(y), y, rnd(14, 44) * (y / H), rnd(5, 11), i % 3 ? '#b98a50' : '#f7e3b8', 'opacity="0.55"')); }
// Barisan jauh (titik) lalu tangkai yang makin besar.
for (let r = 0; r < 9; r++) {
  const y = CAKRA + 4 + r * 15 + r * r * 2.2;
  const s = 0.36 + r * 0.1;
  const j = [];
  for (let x = X0; x < X1; x += 62 * s + 12) { const xx = x + rnd(-10, 10); if (Math.abs(xx - AXIS) > lebar(y) + 30 * s) j.push(pakai('titik', xx, y + rnd(-6, 6), s)); }
  add(j.join(''));
}
const baris = (y, s, jarak, sisa, lain = '') => {
  const j = [];
  for (const arah of [-1, 1]) for (let d = sisa; d < 5900; d += jarak * rnd(0.8, 1.2)) j.push(pakai('tangkai', AXIS + arah * d, y + rnd(-50, 50) * s, s * rnd(0.9, 1.1) * 1, rnd(-9, 9)));
  add(lain ? grup(lain, ...j) : j.join(''));
};
baris(2440, 0.36, 130, 210);
baris(2430, 0.5, 185, 330);
baris(2380, 0.72, 270, 520);
baris(2330, 1.0, 390, 800);
baris(2640, 1.3, 620, 1080);
// Rumput di tepi jalan.
for (let i = 0; i < 150; i++) { const y = rnd(3000, H); const a = i % 2 ? 1 : -1; const x = AXIS + a * (lebar(y) + rnd(-20, 160)); add(garis(`M${f(x)} ${f(y)} q ${f(rnd(-20, 20))} -40 ${f(rnd(-36, 36))} ${f(rnd(-110, -60))}`, i % 3 ? '#5d9a3e' : '#8fc257', 9)); }
rad('hangat', [[0, '#fff1b8', 0.4], [1, '#fff1b8', 0]]);
add(lonjong(AXIS, 1500, 1500, 1500, 'url(#hangat)'));
g.bayangKaki('#5a3512', 0.42);
void KAKI;
g.simpan();
