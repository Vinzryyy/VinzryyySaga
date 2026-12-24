/** Small drawn textures: the bamboo stick with its number and the folded paper strip. */

import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from 'three';
import { kanjiNumber } from '../../../lib/omikuji';

const KANJI = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif';

const texture = (canvas) => {
  const t = new CanvasTexture(canvas);
  t.colorSpace = NoColorSpace;
  t.premultiplyAlpha = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 4;
  return t;
};

const blank = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};

const speckle = (g, w, h, n, colour, long) => {
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = colour;
  g.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, l = long * (0.3 + r());
    g.globalAlpha = 0.05 + r() * 0.12;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 3, y + l);
    g.stroke();
  }
  g.globalAlpha = 1;
};

/** The numbered bamboo stick. Its number reads from the box outwards: upright while the box is held upside down, so drawn upside down here. */
export function stickTexture(no) {
  const [c, g] = blank(96, 1024);
  g.translate(96, 1024);
  g.rotate(Math.PI);
  const b = g.createLinearGradient(0, 0, 96, 0);
  [[0, '#a87a45'], [0.12, '#d9b47c'], [0.5, '#e8cb98'], [0.88, '#d3ab70'], [1, '#976a39']].forEach(([p, k]) => b.addColorStop(p, k));
  g.fillStyle = b;
  g.fillRect(0, 0, 96, 1024);
  speckle(g, 96, 1024, 150, '#6b4320', 190);
  // painted end, the one that comes out first
  g.fillStyle = '#a12c20';
  g.fillRect(0, 972, 96, 52);
  g.fillStyle = '#3a1713';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 66px ${KANJI}`;
  const letters = [...`${kanjiNumber(no)}番`];
  const step = Math.min(78, 360 / letters.length);
  letters.forEach((k, i) => g.fillText(k, 48, 940 - (letters.length - i - 0.5) * step));
  return texture(c);
}

/** The folded slip as it stands in the drawer. */
export function stripTexture(ribbon = false) {
  const [c, g] = blank(256, 384);
  g.fillStyle = '#f1e5c9';
  g.fillRect(0, 0, 256, 384);
  speckle(g, 256, 384, 260, '#8a6a3a', 26);
  const f = g.createLinearGradient(0, 0, 0, 384);
  [[0, 'rgba(120,80,40,.0)'], [0.32, 'rgba(120,80,40,.16)'], [0.335, 'rgba(255,250,235,.5)'], [0.35, 'rgba(120,80,40,0)'], [0.66, 'rgba(120,80,40,.16)'], [0.675, 'rgba(255,250,235,.5)'], [0.69, 'rgba(120,80,40,0)'], [1, 'rgba(120,80,40,.12)']].forEach(([p, k]) => f.addColorStop(p, k));
  g.fillStyle = f;
  g.fillRect(0, 0, 256, 384);
  g.strokeStyle = '#a82f20';
  g.lineWidth = 5;
  g.strokeRect(15, 15, 226, 354);
  g.lineWidth = 1.6;
  g.strokeRect(23, 23, 210, 338);
  g.fillStyle = ribbon ? '#8d5fa6' : '#a82f20';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 62px ${KANJI}`;
  [...'おみくじ'].forEach((k, i) => g.fillText(k, 128, 84 + i * 72));
  return texture(c);
}

/** The open book: a blank page with a thin frame, and the plum paper inside its cover. */
export function pageTexture(inside = false) {
  const [c, g] = blank(256, 384);
  g.fillStyle = inside ? '#7b3d5c' : '#efe2c5';
  g.fillRect(0, 0, 256, 384);
  speckle(g, 256, 384, 320, inside ? '#f0c9a0' : '#8a6a3a', 24);
  if (!inside) {
    g.strokeStyle = 'rgba(168,47,32,.45)';
    g.lineWidth = 2;
    g.strokeRect(17, 17, 222, 350);
  }
  // the fold in the middle of the book lies in shadow
  const f = g.createLinearGradient(0, 0, 70, 0);
  f.addColorStop(0, 'rgba(50,20,20,.55)');
  f.addColorStop(1, 'rgba(50,20,20,0)');
  g.fillStyle = f;
  g.fillRect(0, 0, 70, 384);
  return texture(c);
}
