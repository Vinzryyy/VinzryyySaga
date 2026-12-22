/**
 * The 9:16 story card for Omikuji Lembayung (1080×1920 PNG), drawn on a
 * canvas before the visitor taps "Kartu Story" (mobile browsers refuse
 * navigator.share after an await; see lib/storyCard.js).
 *
 * A dusk sky, the slip in the middle (number, rank, Arme's line, the
 * pantun kilat, the three chips), Arme below, and the short address plus
 * the fan-made line printed at the foot, because Stories drop links.
 */

import { STORY_H, STORY_W, wrapLines } from './storyCard';
import { kanjiNumber } from './omikuji';
import { LIVE_HOURS_TOTAL } from '../data/omikuji';

const SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';
const KANJI = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif';

const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Sets the largest font, from `size` px down, at which `text` fits in `max` px. */
const fitFont = (x, text, max, size, font) => {
  let px = size;
  x.font = font(px);
  while (px > 24 && x.measureText(text).width > max) {
    px -= 2;
    x.font = font(px);
  }
};

/** → HTMLCanvasElement for a draw result (lib/omikuji drawFor). */
export const drawOmikujiCard = async (r, url) => {
  try {
    await Promise.all([document.fonts?.load(`800 60px ${SERIF}`), document.fonts?.load(`700 40px ${SANS}`)]);
  } catch {
    /* system fonts then */
  }
  const W = STORY_W;
  const H = STORY_H;
  const mermaid = r.slip.special === 'mermaid';
  const accent = mermaid ? '#1f9e93' : '#b8392a';
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');

  const sky = x.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#24152f');
  sky.addColorStop(0.55, '#5e2a4c');
  sky.addColorStop(1, '#c96b45');
  x.fillStyle = sky;
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#fdf6e3';
  for (let i = 0; i < 70; i++) {
    x.globalAlpha = 0.2 + ((i * 37) % 60) / 100;
    x.beginPath();
    x.arc((i * 157) % W, (i * 263) % 700, 1.5 + (i % 3), 0, Math.PI * 2);
    x.fill();
  }
  x.globalAlpha = 1;

  x.textAlign = 'center';
  x.fillStyle = '#dfae42';
  x.font = `800 34px ${SANS}`;
  const number = r.day ? ` #${r.day}` : '';
  const header = mermaid ? 'OMIKUJI LEMBAYUNG · EDISI PUTRI DUYUNG' : `OMIKUJI LEMBAYUNG${number}${r.edition ? ` · ${r.edition.name.toUpperCase()}` : ''}`;
  x.fillText(header, W / 2, 180);

  // The slip. Positions assume Arme's line wraps to at most two lines and
  // each pantun line fits on one (true for every slip at these sizes); a
  // third line would push the rest down.
  const sx = 150;
  const sy = 230;
  const sw = W - 300;
  x.font = `600 46px ${SERIF}`;
  const armeLines = wrapLines(x, r.slip.arme, sw - 160).slice(0, 3);
  const extra = Math.max(0, armeLines.length - 2) * 58;
  const sh = 1210 + extra;
  x.fillStyle = mermaid ? '#f1fbf8' : '#fbf3df';
  x.fillRect(sx, sy, sw, sh);
  x.strokeStyle = accent;
  x.lineWidth = 6;
  x.strokeRect(sx + 18, sy + 18, sw - 36, sh - 36);
  x.lineWidth = 2;
  x.strokeRect(sx + 30, sy + 30, sw - 60, sh - 60);
  const rule = (y) => {
    x.strokeStyle = mermaid ? '#bfe3dc' : '#e6d6b2';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(sx + 80, y);
    x.lineTo(sx + sw - 80, y);
    x.stroke();
  };

  x.fillStyle = '#6b5552';
  x.font = `600 30px ${SANS}`;
  x.fillText(`第${kanjiNumber(r.no)}番 · No. ${r.no} dari 100`, W / 2, sy + 96);
  x.fillStyle = accent;
  x.font = `800 ${r.tier.kanji.length > 2 ? 140 : 190}px ${KANJI}`;
  x.fillText(r.tier.kanji, W / 2, sy + 300);
  x.fillStyle = '#3a2a2c';
  fitFont(x, r.tier.name, sw - 140, 50, (px) => `800 ${px}px ${SERIF}`);
  x.fillText(r.tier.name, W / 2, sy + 382);
  rule(sy + 428);

  x.fillStyle = accent;
  x.font = `800 28px ${SANS}`;
  x.fillText('KATA ARME', W / 2, sy + 492);
  x.fillStyle = '#3a2a2c';
  x.font = `600 46px ${SERIF}`;
  armeLines.forEach((l, i) => x.fillText(l, W / 2, sy + 552 + i * 58));

  const y0 = sy + extra;
  x.fillStyle = accent;
  x.font = `800 26px ${SANS}`;
  x.fillText('PANTUN KILAT', W / 2, y0 + 680);
  x.fillStyle = '#5a4446';
  x.font = `italic 500 36px ${SERIF}`;
  x.fillText(r.pantun[0], W / 2, y0 + 730);
  x.fillText(r.pantun[1], W / 2, y0 + 776);
  rule(y0 + 822);

  const chip = (label, value, y) => {
    x.fillStyle = mermaid ? '#1f8f86' : '#6e3a6b';
    x.font = `800 30px ${SANS}`;
    x.fillText(label, W / 2, y);
    x.fillStyle = '#3a2a2c';
    x.font = `600 40px ${SANS}`;
    x.fillText(value, W / 2, y + 46);
  };
  chip('Lagu unit', r.song.title, y0 + 880);
  chip('Benda', r.item.name, y0 + 984);
  chip('Jam live Eli', `${r.hour.late ? 'lewat tengah malam' : `${r.hour.h}.00-an`} · ${r.hour.n} dari ${LIVE_HOURS_TOTAL} live`, y0 + 1088);

  // The edition's hanko, tilted in the slip's top corner.
  if (r.edition) {
    x.save();
    x.translate(sx + sw - 96, sy + 100);
    x.rotate(-0.21);
    x.strokeStyle = accent;
    x.lineWidth = 5;
    x.beginPath();
    x.arc(0, 0, 56, 0, Math.PI * 2);
    x.stroke();
    x.lineWidth = 2;
    x.beginPath();
    x.arc(0, 0, 47, 0, Math.PI * 2);
    x.stroke();
    x.fillStyle = accent;
    x.font = `900 ${r.edition.stamp.length > 2 ? 32 : 42}px ${SERIF}`;
    x.fillText(r.edition.stamp, 0, 8);
    x.font = `800 13px ${SANS}`;
    x.fillText(r.edition.stampSub, 0, 30);
    x.restore();
  }

  const img = await loadImage(`/omikuji/arme/still/${r.tier.sticker}.webp`);
  const size = extra ? 170 : 200;
  if (img) x.drawImage(img, W / 2 - size / 2, sy + sh + 30, size, size);

  x.fillStyle = '#fdf6e3';
  x.font = `800 40px ${SANS}`;
  x.fillText(url.replace(/^https?:\/\//, ''), W / 2, H - 170);
  x.globalAlpha = 0.75;
  x.font = `600 28px ${SANS}`;
  x.fillText('Karya penggemar · bukan resmi JKT48 · bukan ramalan', W / 2, H - 115);
  x.globalAlpha = 1;
  return c;
};
