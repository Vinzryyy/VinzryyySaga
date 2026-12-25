/** Benda kecil yang dipakai beberapa latar lagu. Semua mengembalikan teks SVG. */
import { X0, X1, f } from './kanvas.mjs';

export const bintang = (x, y, r, warna, lain = '') => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const q = i % 2 ? r * 0.46 : r; return `${i ? 'L' : 'M'}${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)}`; }).join(' ')} Z" fill="${warna}" stroke-linejoin="round" ${lain}/>`;
export const hati = (x, y, r, warna, lain = '') => `<path transform="translate(${f(x)} ${f(y)}) scale(${f(r * 10) / 1000})" d="M0 80 C-150 -14 -88 -126 0 -54 C88 -126 150 -14 0 80 Z" fill="${warna}" ${lain}/>`;
/** Mawar dari lima warna: dasar, tiga kelopak, inti. Dipasang lewat <use>. */
export const simbolMawar = (id, [a, b, c, d, e, i]) => `<g id="${id}"><circle r="50" fill="${a}"/><path d="M-50 0 A50 50 0 0 1 10 -49 Q-14 -20 -50 0 Z" fill="${b}"/><path d="M12 -49 A50 50 0 0 1 48 16 Q20 -14 12 -49 Z" fill="${c}"/><path d="M47 18 A50 50 0 0 1 -30 40 Q18 40 47 18 Z" fill="${d}"/><path d="M-30 -8 A30 30 0 0 1 24 -18 Q0 -8 -30 -8 Z" fill="${e}"/><path d="M-26 4 Q0 30 28 -4 Q22 26 -4 28 Q-22 26 -26 4 Z" fill="${b}"/><circle r="10" cy="-2" fill="${i}"/></g>`;
export const simbolDaun = '<path id="dn" d="M0 0 Q26 -34 74 -22 Q50 22 0 0 Z"/>';
/** Pohon rindang: batang dan tajuk tiga lapis. `W` = [gelap, tengah, terang]. */
export const pohon = (g, x, y, s, W, batang = '#7a5440') => {
  const { rnd, bentuk, garis, lonjong } = g;
  const j = [bentuk(`M${f(x - 50 * s)} ${y} Q${f(x - 18 * s)} ${f(y - 500 * s)} ${f(x - 30 * s)} ${f(y - 900 * s)} H${f(x + 30 * s)} Q${f(x + 16 * s)} ${f(y - 460 * s)} ${f(x + 58 * s)} ${y} Z`, batang), garis(`M${f(x)} ${f(y - 640 * s)} L${f(x - 250 * s)} ${f(y - 960 * s)} M${f(x)} ${f(y - 580 * s)} L${f(x + 260 * s)} ${f(y - 920 * s)}`, batang, f(34 * s))];
  for (let l = 0; l < 3; l++) for (let i = 0; i < 26 - l * 5; i++) { const a = rnd(0, 6.283); const r = Math.sqrt(rnd()) * (1 - l * 0.14); j.push(lonjong(x + Math.cos(a) * r * 540 * s - l * 44 * s, y - 1180 * s + Math.sin(a) * r * 400 * s - l * 66 * s, rnd(100, 175) * s * (1 - l * 0.2), rnd(84, 140) * s * (1 - l * 0.2), W[l])); }
  return j.join('');
};
/** Rumput di sepanjang satu garis. */
export const rumput = (g, y0, y1, n, W, t = [50, 110], lewati = () => false) => {
  const j = [];
  for (let i = 0; i < n; i++) { const x = g.rnd(X0, X1); const y = g.rnd(y0, y1); if (lewati(x, y)) continue; j.push(g.garis(`M${f(x)} ${f(y)} q ${f(g.rnd(-16, 16))} -40 ${f(g.rnd(-34, 34))} ${f(-g.rnd(...t))}`, W[i % W.length], 9)); }
  return j.join('');
};
/** Lampu taman tinggi dengan cahaya (`gG` = id gradien cahaya). */
export const lampu = (g, x, y, t, tiang, gG, k = 1) => [g.lonjong(x, y - t, 480 * k, 480 * k, `url(#${gG})`), g.kotak(x - 13, y - t + 100, 26, t - 100, tiang, 'rx="10"'), g.kotak(x - 48, y - 80, 96, 84, tiang, 'rx="16"'), g.bentuk(`M${x - 66} ${y - t - 100} H${x + 66} L${x + 44} ${y - t + 106} H${x - 44} Z`, '#fff3c8', `stroke="${tiang}" stroke-width="14"`), g.bentuk(`M${x - 92} ${y - t - 94} Q${x} ${y - t - 220} ${x + 92} ${y - t - 94} Z`, tiang)].join('');
