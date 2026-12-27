/** Gambar krayon anak-anak di dinding Nenek: Gerbang, jalan, dan titik kecil di bangku. */
import { makeRng } from '../kit/rng';
import { GAMBAR } from './rumahNenek';

const WARNA = [
  ['#d8513f', '#fdf3dd', '#7fb069'],
  ['#e07a3a', '#e4f2f7', '#8fbf72'],
  ['#c23b3b', '#fff6d6', '#6fa85c'],
  ['#d95f76', '#f3ecfb', '#9cc27a'],
  ['#cf4a2f', '#e9f6ea', '#7db26a'],
  ['#e08a2f', '#fdeee6', '#88b76a'],
  ['#8a5a44', '#fbf6ea', '#a9b86a'],
];
/** Gambar krayon: Gerbang, jalan, dan titik kecil di bangku. Yang ketujuh paling berantakan. */
export function gambarKrayon(i, skala = 1) {
  const [, , w, h] = GAMBAR[i];
  const c = document.createElement('canvas');
  const W = 512;
  const H = Math.round((512 * h) / w);
  c.width = W * skala;
  c.height = H * skala;
  const g = c.getContext('2d');
  g.scale(skala, skala);
  const [merah, langit, rumput] = WARNA[i];
  const rng = makeRng(300 + i * 17);
  const kacau = i === 6 ? 15 : 4;
  const lantai = H * 0.74;
  g.fillStyle = langit;
  g.fillRect(0, 0, W, H);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const garis = (pts, warna, tebal) => {
    g.strokeStyle = warna;
    for (let k = 0; k < 3; k++) {
      g.globalAlpha = 0.72;
      g.lineWidth = tebal * (0.8 + rng() * 0.3);
      g.beginPath();
      pts.forEach(([x, y], n) => g[n ? 'lineTo' : 'moveTo'](x + (rng() - 0.5) * kacau, y + (rng() - 0.5) * kacau));
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  for (let y = lantai + 6; y < H; y += 9) garis([[0, y], [W * 0.5, y + 4], [W, y]], rumput, 11);
  garis([[W * 0.5, lantai], [W * (0.42 + 0.1 * rng()), H]], '#d9b27a', 46);
  // Matahari dan awan.
  const mx = i % 2 ? W * 0.85 : W * 0.14;
  g.fillStyle = '#f5c542';
  g.beginPath();
  g.arc(mx, H * 0.17, 27, 0, 7);
  g.fill();
  for (let k = 0; k < 9; k++) garis([[mx + Math.cos(k * 0.7) * 36, H * 0.17 + Math.sin(k * 0.7) * 36], [mx + Math.cos(k * 0.7) * 54, H * 0.17 + Math.sin(k * 0.7) * 54]], '#f5c542', 5);
  // Gerbang.
  const x = W * (0.5 + (i % 3 - 1) * 0.03);
  const b = W * 0.17;
  const atas = H * (0.26 + 0.03 * (i % 2));
  const miring = i === 6 ? 26 : 0;
  garis([[x - b, lantai + 6], [x - b + miring, atas]], merah, 20);
  garis([[x + b, lantai + 6], [x + b + miring, atas + miring * 0.4]], merah, 20);
  garis([[x - b * 1.6 + miring, atas - 8], [x + miring, atas + 4], [x + b * 1.6 + miring, atas - 8 + miring * 0.6]], merah, 22);
  garis([[x - b * 1.25 + miring, atas + H * 0.12], [x + b * 1.25 + miring, atas + H * 0.12]], merah, 14);
  // Bangku dan titik kecil yang selalu ada di sana.
  const bx = x + b * 1.95;
  garis([[bx - 30, lantai + 4], [bx + 30, lantai + 4]], '#8a5a34', 9);
  garis([[bx - 22, lantai + 6], [bx - 22, lantai + 24]], '#8a5a34', 6);
  garis([[bx + 22, lantai + 6], [bx + 22, lantai + 24]], '#8a5a34', 6);
  g.fillStyle = '#5b4a8a';
  g.beginPath();
  g.arc(bx, lantai - 12, i === 6 ? 17 : 11, 0, 7);
  g.fill();
  for (let k = 0; k < 4; k++) {
    const fx = W * (0.06 + 0.075 * k);
    garis([[fx, lantai + 30], [fx, lantai + 12]], '#5d9150', 4);
    g.fillStyle = ['#f08aa0', '#f5c542', '#ffffff', '#f0803c'][(k + i) % 4];
    g.beginPath();
    g.arc(fx, lantai + 9, 7, 0, 7);
    g.fill();
  }
  return c;
}
