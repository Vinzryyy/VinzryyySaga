/**
 * The 9:16 story cards for Omikuji Lembayung (1080×1920), the daily slip and
 * the paper for 2027, drawn on a canvas before the visitor taps "Kartu Story" (mobile browsers refuse
 * navigator.share after an await; see lib/storyCard.js).
 *
 * The slip as the page shows it and the photo of Eli from the same drawer,
 * held in front of the table: the stage's own first picture, out of focus.
 * The photo is never cropped and carries its credit. What matters stays
 * between y 200 and y 1690, clear of the story apps' own buttons, and the
 * short address is printed because stories drop links.
 */

import { canvasToBlob, STORY_H, STORY_W, wrapLines } from './storyCard';
import { LADDER, TIERS } from '../data/omikuji';
import { photoOf } from '../data/omikujiPhotos';
import { BLOOM_NAMES, FULL, YEAR } from '../data/omikujiTahun';
import { SPOT, SPOTS, STEPS, stepOf } from '../components/omikuji/branchSpots';
import { OMEN_PICTURES } from '../components/omikuji/omenPictures';
import { branchWords } from './omikujiTahun';
import dusk from '../assets/omikuji/poster-tall.webp';
import dawn from '../assets/omikuji/poster-tall-dawn.webp';
import washi from '../assets/omikuji/washi.webp';
import glyphs from '../assets/omikuji/kanji.webp';
import box from '../assets/omikuji/box-tilted.webp';
import branch from '../assets/omikuji/ranting.webp';
import branchAvif from '../assets/omikuji/ranting.avif';
import blossoms from '../assets/omikuji/kembang.webp';
import blossomsAvif from '../assets/omikuji/kembang.avif';

/** The characters in kanji.webp, in order: every rank is written with these eight. */
export const RANK_GLYPHS = '大吉中小末凶未分';

const SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';
const KANJI = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif';
const INK = '#2a1b1d';
const SOFT = '#6d5148';
const RED = '#a82f20';
const TOP = 150;
const FOOT = 1606;
const CREAM = '#fdf6e3';
const PETAL = 'M0 -2.6 C -14 -7.8 -13 -25.4 -1.8 -25.2 Q 0 -22.9 1.8 -25.2 C 13 -25.4 14 -7.8 0 -2.6Z';
const day = (month, year) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month, year, timeZone: 'Asia/Jakarta' });
const noon = (date) => new Date(`${date}T12:00:00+07:00`);

const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** The lighter AVIF, or the WebP where that is not understood. */
const loadEither = async (avif, webp) => (await loadImage(avif)) || loadImage(webp);

/** The drawer's photo, or null when it doesn't arrive in time: the card is then the slip alone. */
const loadPhoto = async (no) => {
  const p = photoOf(no);
  if (!p) return null;
  const img = await Promise.race([
    p.sets ? loadEither(p.url.replace(/webp$/, 'avif'), p.url) : loadImage(p.url),
    new Promise((resolve) => { setTimeout(resolve, 9000, null); }),
  ]);
  return img && { ...p, img };
};

const shadow = (x, blur, y, alpha) => {
  x.shadowColor = `rgba(18, 4, 14, ${alpha})`;
  x.shadowBlur = blur;
  x.shadowOffsetY = y;
};

/** Text measured now and painted later, so the paper can be cut to its content. `even`: lines of about the same length. */
const text = (x, words, { font, colour, max, lead, even = false }) => {
  x.font = font;
  let lines = wrapLines(x, words, max);
  for (let w = max - 8; even && lines.length > 1 && w > max * 0.45; w -= 8) {
    const next = wrapLines(x, words, w);
    if (next.length > lines.length || next.some((l) => x.measureText(l).width > w)) break;
    lines = next;
  }
  return {
    h: lines.length * lead,
    paint: (left, top) => {
      x.font = font;
      x.fillStyle = colour;
      lines.forEach((l, i) => x.fillText(l, left, top + lead * (i + 0.76)));
    },
  };
};

/** The table a hand's length behind the slip: drawn small, then large again, which blurs it in every browser. */
const paintTable = (x, img) => {
  x.fillStyle = '#4a2038';
  x.fillRect(0, 0, STORY_W, STORY_H);
  if (img) {
    const h = img.height * 0.945;
    const w = (h * STORY_W) / STORY_H;
    let from = img;
    let crop = [(img.width - w) * 0.62, 0, w, h];
    for (const k of [0.5, 0.25, 0.125, 0.25, 0.5]) {
      const c = document.createElement('canvas');
      c.width = STORY_W * k;
      c.height = STORY_H * k;
      const y = c.getContext('2d');
      y.imageSmoothingQuality = 'high';
      y.drawImage(from, ...crop, 0, 0, c.width, c.height);
      from = c;
      crop = [0, 0, c.width, c.height];
    }
    x.imageSmoothingQuality = 'high';
    x.drawImage(from, ...crop, 0, 0, STORY_W, STORY_H);
  }
  const g = x.createLinearGradient(0, 1380, 0, STORY_H);
  g.addColorStop(0, 'rgba(24, 8, 18, 0)');
  g.addColorStop(0.42, 'rgba(24, 8, 18, 0.72)');
  g.addColorStop(1, 'rgba(24, 8, 18, 0.88)');
  x.fillStyle = g;
  x.fillRect(0, 1380, STORY_W, STORY_H - 1380);
};

/** The rank, one glyph under the other, in the slip's own red. */
const rankGlyphs = (img, kanji, size, colour) => {
  const c = document.createElement('canvas');
  const list = [...kanji];
  c.width = size;
  c.height = size * list.length;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  list.forEach((k, i) => x.drawImage(img, RANK_GLYPHS.indexOf(k) * img.height, 0, img.height, img.height, 0, i * size, size, size));
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = colour;
  x.fillRect(0, 0, c.width, c.height);
  return c;
};

const paintStamp = (x, r, colour, cx, cy, size) => {
  x.save();
  x.translate(cx, cy);
  x.rotate(0.157);
  x.scale(size / 100, size / 100);
  x.globalAlpha = 0.9;
  x.strokeStyle = colour;
  x.fillStyle = colour;
  x.textAlign = 'center';
  const ring = (radius, line) => {
    x.lineWidth = line;
    x.beginPath();
    x.arc(0, 0, radius, 0, Math.PI * 2);
    x.stroke();
  };
  ring(46, 2.6);
  if (r.edition) {
    const { stamp, stampSub } = r.edition;
    ring(40.5, 1);
    x.font = `700 ${stamp.length > 2 ? 27 : 38}px ${SERIF}`;
    x.fillText(stamp, 0, stamp.length > 2 ? 6 : 9);
    x.font = `700 11px ${SANS}`;
    x.fillText(stampSub[0] + stampSub.slice(1).toLowerCase(), 0, 26);
  } else {
    x.font = `700 13px ${SANS}`;
    x.fillText(day('short').format(noon(r.date)), 0, 33);
    x.translate(0, -7);
    const blossom = new Path2D();
    for (let i = 0; i < 5; i++) blossom.addPath(new Path2D(PETAL), new DOMMatrix().rotate(72 * i));
    x.fill(blossom);
  }
  x.restore();
};

/** The bare paper: washi, its folds and the double border. */
const paintPaper = (x, w, h, { line, grain, folds, mermaid = false }) => {
  x.save();
  shadow(x, 60, 30, 0.55);
  x.fillStyle = mermaid ? '#c3e0da' : '#f6ecd3';
  x.fillRect(0, 0, w, h);
  x.restore();
  if (grain) {
    x.save();
    x.beginPath();
    x.rect(0, 0, w, h);
    x.clip();
    if (mermaid) x.globalCompositeOperation = 'luminosity';
    for (let a = 0; a < h; a += 640) for (let b = 0; b < w; b += 640) x.drawImage(grain, b, a, 640, 640);
    x.restore();
  }
  // Where it was folded in the drawer.
  folds.forEach((f) => {
    const at = h * f;
    const g = x.createLinearGradient(0, at - 34, 0, at + 34);
    g.addColorStop(0, 'rgba(120, 70, 30, 0)');
    g.addColorStop(0.49, 'rgba(120, 70, 30, 0.1)');
    g.addColorStop(0.51, 'rgba(255, 252, 240, 0.3)');
    g.addColorStop(1, 'rgba(255, 252, 240, 0)');
    x.fillStyle = g;
    x.fillRect(0, at - 34, w, 68);
  });
  x.strokeStyle = line;
  x.lineWidth = 4.5;
  x.strokeRect(16, 16, w - 32, h - 32);
  x.lineWidth = 2;
  x.strokeRect(26, 26, w - 52, h - 52);
};

/** How much of a picture is empty above what it shows, from 0 to 1. */
const airAbove = (img) => {
  const n = 100;
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, n, n);
  const { data } = x.getImageData(0, 0, n, n);
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) return Math.floor(i / 4 / n) / n;
  return 0;
};

/** Lays the slip out at width `w`; `paint` draws it with its top left corner at 0, 0. */
const makeSlip = (x, r, pics, w, { wide, first }) => {
  const mermaid = r.slip.special === 'mermaid';
  const line = mermaid ? '#17786f' : RED;
  const pad = 56;
  const inner = w - pad * 2;
  const kanji = [...r.tier.kanji];
  const size = wide ? [230, 188, 146, 118][kanji.length - 1] : [262, 204, 160, 126][kanji.length - 1];
  const beside = pad + size + (wide ? 40 : 26);
  const parts = []; // [block, left, top]
  let y = pad + 4;
  const put = (block, left, gap = 0) => {
    parts.push([block, left, y + gap]);
    y += gap + block.h;
  };

  const top = y;
  const narrow = w - pad - beside;
  const heading = () => {
    put(text(x, r.tier.name, { font: `640 ${wide ? 54 : 44}px ${SERIF}`, colour: INK, max: wide ? narrow : inner, lead: wide ? 60 : 50, even: true }), wide ? beside : pad, wide ? 2 : 22);
    put(text(x, r.tier.read, { font: `600 30px ${SANS}`, colour: SOFT, max: inner, lead: 42 }), wide ? beside : pad, 2);
  };
  if (wide) {
    put(text(x, `Nomor ${r.no} dari 100`, { font: `600 32px ${SANS}`, colour: SOFT, max: narrow - 130, lead: 44 }), beside, 6);
    heading();
  } else {
    const big = r.no > 99 ? 104 : 128;
    put(text(x, 'Nomor', { font: `600 30px ${SANS}`, colour: SOFT, max: narrow, lead: 40 }), beside, Math.max(120, size * kanji.length - 216));
    put(text(x, String(r.no), { font: `640 ${big}px ${SERIF}`, colour: INK, max: narrow, lead: 122 }), beside - 4, 10);
    put(text(x, 'dari 100', { font: `600 30px ${SANS}`, colour: SOFT, max: narrow, lead: 40 }), beside, 4);
    y = Math.max(y, top + size * kanji.length);
    heading();
  }

  // The ladder, with today's step underlined.
  const step = wide ? 32 : 27;
  const gap = wide ? 26 : 18;
  const steps = [...LADDER].reverse();
  put({
    h: step * 1.9,
    paint: (left, t) => {
      let at = left;
      steps.forEach((id) => {
        const on = id === r.tier.id;
        x.font = `${on ? 800 : 600} ${step}px ${KANJI}`;
        x.fillStyle = on ? line : '#7c6354';
        const wd = x.measureText(TIERS[id].kanji).width;
        x.fillText(TIERS[id].kanji, at, t + step * 1.1);
        if (on) x.fillRect(at, t + step * 1.36, wd, 4);
        at += wd + gap;
      });
    },
  }, wide ? beside : pad, wide ? 12 : 10);
  const remarks = [
    r.tier.offLadder && 'Kertas langka, di luar tangga',
    mermaid && 'Edisi Putri Duyung, cuma satu di antara seratus',
    r.tier.rare && !mermaid && !r.tier.offLadder && 'Kertas langka',
    first && 'Kertas pertamaku di 2027',
  ].filter(Boolean);
  remarks.forEach((t) => put(text(x, t, { font: `700 29px ${SANS}`, colour: line, max: wide ? narrow : inner, lead: 40 }), wide ? beside : pad));
  if (wide) {
    // The words stand level with the middle of the rank.
    const spare = Math.max(0, top + size * kanji.length - y);
    parts.forEach((p) => { p[2] += spare / 2; });
    y += spare;
  }

  const rules = [];
  const rule = (before) => {
    y += before;
    rules.push(y);
  };
  // The superstition of the day: the same for everyone who compares, but each with its own ending.
  rule(20);
  const { sign, belief, end } = r.omen;
  const figure = wide ? 214 : 250;
  const side = wide ? pad + figure + 18 : pad;
  const max = wide ? 408 : inner; // Arme sits in the corner of the wide one
  put(text(x, 'Takhayul hari ini', { font: `600 30px ${SANS}`, colour: line, max: inner, lead: 40 }), side, 20);
  const omen = { h: figure, paint: (left, t) => pics.omen && x.drawImage(pics.omen, left, t, figure, figure) };
  if (wide) parts.push([omen, pad - 10, y + 6]);
  else put(omen, pad + (inner - figure) / 2, pics.omen ? 16 - airAbove(pics.omen) * figure : 0); // a gecko is flat, a broom is not
  put(text(x, sign, { font: `640 ${wide ? 42 : 40}px ${SERIF}`, colour: INK, max, lead: 47, even: true }), side, wide ? 4 : 2);
  put(text(x, `${belief}.`, { font: `500 28px ${SANS}`, colour: SOFT, max, lead: 37, even: true }), side, 3);
  put(text(x, 'Kata Arme', { font: `600 28px ${SANS}`, colour: line, max, lead: 38 }), side, 12);
  put(text(x, `“${end}”`, { font: `580 ${wide ? 42 : 43}px ${SERIF}`, colour: INK, max, lead: 50, even: true }), side);
  const h = Math.round(y + pad - 8);

  return {
    h,
    paint: () => {
      paintPaper(x, w, h, { line, grain: pics.washi, folds: [0.355, 0.69], mermaid });
      x.globalAlpha = 0.4;
      x.fillStyle = line;
      rules.forEach((t) => x.fillRect(pad, t, inner, 2));
      x.globalAlpha = 1;
      if (pics.glyphs) x.drawImage(rankGlyphs(pics.glyphs, r.tier.kanji, size, line), pad - 6, top);
      parts.forEach(([block, left, t]) => block.paint(left, t));
      paintStamp(x, r, line, w - 88, 88, 142);
    },
  };
};

/** A print of the whole photo with its credit on the white edge. */
const makePrint = (x, p, w) => {
  const edge = 16;
  const iw = w - edge * 2;
  const ih = Math.round((iw * p.h) / p.w);
  const name = text(x, p.event || 'Eli', { font: `600 31px ${SERIF}`, colour: INK, max: iw - 8, lead: 38 });
  // the month in full where it fits on the line
  const [long, short] = ['long', 'short'].map((month) => text(x, `Arsip Armeniaca, ${day(month, 'numeric').format(noon(p.date))}`, {
    font: `500 25px ${SANS}`, colour: SOFT, max: iw - 8, lead: 34,
  }));
  const credit = long.h > short.h ? short : long;
  const h = edge + ih + 16 + name.h + credit.h + 18;
  return {
    h,
    paint: () => {
      x.save();
      shadow(x, 54, 26, 0.55);
      x.fillStyle = '#fbf6ea';
      x.fillRect(0, 0, w, h);
      x.restore();
      x.imageSmoothingQuality = 'high';
      x.drawImage(p.img, edge, edge, iw, ih);
      name.paint(edge + 4, edge + ih + 16);
      credit.paint(edge + 4, edge + ih + 16 + name.h);
    },
  };
};

/** Paints `thing` with its top left corner at `left`, `top`, turned by `angle` about its middle. */
const place = (x, thing, w, left, top, angle, scale = 1) => {
  x.save();
  x.translate(left + (w * scale) / 2, top + (thing.h * scale) / 2);
  x.rotate(angle);
  x.scale(scale, scale);
  x.translate(-w / 2, -thing.h / 2);
  thing.paint();
  x.restore();
};

/** Signed off with the box itself. */
const signOff = (x, boxImg, name, url) => {
  if (boxImg) x.drawImage(boxImg, 76, FOOT - 34, (170 * boxImg.width) / boxImg.height, 170);
  x.fillStyle = CREAM;
  x.font = `600 50px ${SERIF}`;
  x.fillText(name, 218, FOOT + 24);
  x.font = `700 34px ${SANS}`;
  x.fillText(url.replace(/^https?:\/\//, ''), 218, FOOT + 74);
  x.globalAlpha = 0.78;
  x.font = `500 27px ${SANS}`;
  x.fillText('Karya penggemar, bukan resmi JKT48. Bukan ramalan.', 218, FOOT + 118);
  x.globalAlpha = 1;
};

/** An empty card. */
const blank = () => {
  const c = document.createElement('canvas');
  c.width = STORY_W;
  c.height = STORY_H;
  return c;
};

/** The whole card at once, from its layers. */
const flatten = ({ back, things, sign }) => {
  const c = blank();
  const x = c.getContext('2d');
  [back, ...things, sign].forEach((paint) => paint(x));
  return canvasToBlob(c, 'image/jpeg', 0.92);
};

/**
 * The card in layers, each a function that paints onto a 1080×1920 context: `back` (the table),
 * `things` (slip, print, Arme; from below to above) and `sign`. The film (lib/omikujiFilm.js) lays them down one by one.
 */
export const omikujiCardLayers = async (r, url, { first = false } = {}) => {
  const [table, paper, strokes, boxImg, arme, omen, photo] = await Promise.all([
    loadImage(r.edition?.hour === 'dawn' ? dawn : dusk),
    loadImage(washi),
    loadImage(glyphs),
    loadImage(box),
    loadImage(`/omikuji/arme/still/${r.tier.sticker}.webp`),
    loadImage(OMEN_PICTURES[r.omen.id]),
    loadPhoto(r.no),
    ...[`640 60px ${SERIF}`, `500 40px ${SANS}`, `700 40px ${SANS}`].map((f) => document.fonts?.load(f).catch(() => {})),
  ]);
  const m = blank().getContext('2d'); // to measure with
  const pics = { washi: paper, glyphs: strokes, omen };
  const things = [];
  const lay = (make, w, left, top, angle, scale) => things.push((x) => place(x, make(x), w, left, top, angle, scale));
  const sticker = (left, top, size) => arme && things.push((x) => x.drawImage(arme, left, top, size, size));

  // The longest slips shrink a little, so they never reach the signature.
  if (photo && photo.w > photo.h) {
    // A wide photo: the slip above, the print below, Arme looking over its edge.
    const makeA = (x) => makeSlip(x, r, pics, 920, { wide: true, first });
    const makeB = (x) => makePrint(x, photo, 880);
    const slip = makeA(m);
    const print = makeB(m);
    const k = Math.min(1, (FOOT - 58 - TOP - print.h + 30) / slip.h);
    const h = slip.h * k;
    const top = Math.max(TOP, (TOP + FOOT - 58 - h - print.h + 30) / 2);
    lay(makeA, 920, 70 + 460 * (1 - k), top, -0.012, k);
    sticker(738, top + h - 268, 260);
    lay(makeB, 880, 128, top + h - 30, 0.018);
  } else if (photo) {
    // An upright photo: slip and print side by side.
    const makeA = (x) => makeSlip(x, r, pics, 560, { first });
    const makeB = (x) => makePrint(x, photo, 462);
    const slip = makeA(m);
    const print = makeB(m);
    const k = Math.min(1, (FOOT - 58 - TOP) / slip.h);
    const h = slip.h * k;
    const top = Math.max(TOP, (TOP + FOOT - 58 - h) / 2);
    const at = top + h - print.h - 40;
    lay(makeA, 560, 44, top, -0.014, k);
    sticker(700, at - 236, 280);
    lay(makeB, 462, 586, at, 0.03);
  } else {
    const makeA = (x) => makeSlip(x, r, pics, 600, { first });
    const slip = makeA(m);
    const k = Math.min(1, (FOOT - 58 - TOP) / slip.h);
    const h = slip.h * k;
    const top = Math.max(TOP, (TOP + FOOT - 58 - h) / 2);
    lay(makeA, 600, 200, top, -0.012, k);
    sticker(660, top + h - 270, 320);
  }

  return { back: (x) => paintTable(x, table), things, sign: (x) => signOff(x, boxImg, 'Omikuji Lembayung', url) };
};

/** → a JPEG Blob for a draw result (lib/omikuji drawFor): a PNG of a photo is ten times as heavy. `first`: this visitor's first slip of the year. */
export const drawOmikujiCard = async (r, url, options) => flatten(await omikujiCardLayers(r, url, options));

// ── The paper for 2027 ──────────────────────────────────────────────

/** The branch at width `w`, twice as wide as high, with the months written above and below it. */
const paintBranch = (x, pics, r, left, top, w) => {
  if (pics.branch) x.drawImage(pics.branch, left, top, w, w / 2);
  const cell = pics.blossoms ? pics.blossoms.width / STEPS : 0;
  const size = (w * SPOT) / 100;
  r.months.forEach((m, i) => {
    const [a, b] = SPOTS[i];
    if (cell) x.drawImage(pics.blossoms, stepOf(m.bloom) * cell, i * cell, cell, cell, left + (w * a) / 100, top + (w * b) / 100, size, size);
  });
  x.textAlign = 'center';
  r.months.forEach((m, i) => {
    const at = left + (w * (SPOTS[i][0] + SPOT / 2)) / 100;
    const name = m.name.slice(0, 3);
    const base = i % 2 ? top + w / 2 - 6 : top + 24;
    const best = i === r.best;
    x.font = `${m.bloom === FULL ? 800 : 600} 32px ${SANS}`;
    if (best) {
      const wide = x.measureText(name).width + 28;
      x.fillStyle = RED;
      x.beginPath();
      x.roundRect?.(at - wide / 2, base - 33, wide, 46, 7);
      x.fill();
    }
    x.fillStyle = best && x.roundRect ? '#fff8e8' : m.bloom === FULL ? RED : SOFT;
    x.fillText(name, at, base);
  });
  x.textAlign = 'left';
};

/**
 * One big paper: the rank, the branch, the superstition of its best month
 * with that figure, and the print of Eli. An upright print stands in the
 * paper's corner with the words beside it, a wide one lies across the paper
 * with the words above.
 */
const makeYearSlip = (x, r, pics, w, print) => {
  const pad = 56;
  const inner = w - pad * 2;
  const kanji = [...r.tier.kanji];
  const size = [160, 102, 72, 56][kanji.length - 1];
  const parts = [];
  let y = pad;
  const put = (block, left, gap = 0) => {
    parts.push([block, left, y + gap]);
    y += gap + block.h;
  };
  const beside = pad + size + 30;
  const narrow = w - pad - beside - 130;
  put(text(x, `${YEAR}-ku menurut takhayul`, { font: `700 34px ${SANS}`, colour: SOFT, max: narrow, lead: 42 }), beside, 6);
  put(text(x, r.tier.name, { font: `640 54px ${SERIF}`, colour: INK, max: narrow + 60, lead: 58, even: true }), beside, 2);
  put(text(x, `${r.tier.read}, kertas nomor ${r.no}`, { font: `600 30px ${SANS}`, colour: SOFT, max: narrow + 100, lead: 42 }), beside, 2);
  const spare = Math.max(0, pad + size * kanji.length - y);
  parts.forEach((p) => { p[2] += spare / 2; });
  y += spare + 18;
  const rule = y;
  const [head] = branchWords(r, 'ku');
  const title = text(x, head, { font: `640 58px ${SERIF}`, colour: INK, max: inner + 40, lead: 66 });
  y += 14;
  const titleAt = y;
  y += title.h + 22;
  const branchAt = y;
  const bw = 800;
  y += bw / 2 + 22;

  const low = y;
  const across = print && print.w > 500;
  const beneath = print && !across; // a narrow column: the figure above its words
  const star = r.months[r.star];
  const column = beneath ? inner - print.w + 34 : inner - 268;
  const words = [
    [`${star.name}, ${BLOOM_NAMES[star.bloom]}`, `700 29px ${SANS}`, RED, 40, 0],
    [star.sign, `640 44px ${SERIF}`, INK, 49, 0],
    [`${star.belief}.`, `500 28px ${SANS}`, SOFT, 37, 4, false],
    ['Kata Arme', `600 28px ${SANS}`, RED, 38, 16],
    [`“${star.end}”`, `580 ${beneath ? 41 : 44}px ${SERIF}`, INK, beneath ? 49 : 52, 0],
  ].map(([t, font, colour, lead, gap, even = true]) => [text(x, t, { font, colour, max: column, lead, even }), gap]);
  const tall = words.reduce((sum, [block, gap]) => sum + block.h + gap, 0);
  // as big as the print beside it allows
  const fig = beneath ? Math.min(360, Math.max(230, print.h - tall - 8)) : 244;
  y += beneath ? fig + 14 : 18;
  words.forEach(([block, gap]) => put(block, beneath ? pad : pad + 268, gap));
  const figure = [beneath ? pad + (column - fig) / 2 : pad - 8, low + (beneath ? 10 : Math.max(8, (y - low - fig) / 2)), fig];
  y = across ? Math.max(y, low + fig + 12) + 26 : y;
  // Arme sits in the room that is left beside the print
  const spot = beneath ? Math.min(170, low + print.h - y - 6) : 0;
  const printAt = across ? [(w - print.w) / 2, y] : print && [w - print.w + 22, low + 26];
  const sticker = spot > 96 && [pad + (column - spot) / 2, y + 12, spot];
  if (print) y = Math.max((across ? y : low) + print.h, sticker ? 0 : y);
  if (!print) y = Math.max(low + fig + 12, y);
  const h = Math.round(across ? y - 46 : y + 52); // a wide print hangs over the lower edge
  return {
    h,
    reach: Math.max(h, y + 8),
    paint: () => {
      paintPaper(x, w, h, { line: RED, grain: pics.washi, folds: [(low - 6) / h] });
      x.globalAlpha = 0.4;
      x.fillStyle = RED;
      x.fillRect(pad, rule, inner, 2);
      x.globalAlpha = 1;
      if (pics.glyphs) x.drawImage(rankGlyphs(pics.glyphs, r.tier.kanji, size, RED), pad - 6, pad);
      parts.forEach(([block, left, t]) => block.paint(left, t));
      x.textAlign = 'center';
      title.paint(w / 2, titleAt);
      x.textAlign = 'left';
      paintBranch(x, pics, r, (w - bw) / 2, branchAt, bw);
      paintStamp(x, { edition: { stamp: String(YEAR), stampSub: 'Setahun' } }, RED, w - 88, 88, 142);
      if (pics.omen) x.drawImage(pics.omen, ...figure, fig);
      if (pics.arme && sticker) x.drawImage(pics.arme, ...sticker, spot);
      if (print) place(x, print, print.w, ...printAt, across ? 0.012 : 0.026);
    },
  };
};

/** The same layers for the paper of 2027 (lib/omikujiTahun yearSlip). */
export const yearCardLayers = async (r, url) => {
  const [table, paper, strokes, boxImg, arme, omen, twig, sheet, photo] = await Promise.all([
    loadImage(dawn),
    loadImage(washi),
    loadImage(glyphs),
    loadImage(box),
    loadImage(`/omikuji/arme/still/${r.tier.sticker}.webp`),
    loadImage(OMEN_PICTURES[r.months[r.star].omen]),
    loadEither(branchAvif, branch),
    loadEither(blossomsAvif, blossoms),
    loadPhoto(r.no),
    ...[`640 60px ${SERIF}`, `500 40px ${SANS}`, `700 40px ${SANS}`].map((f) => document.fonts?.load(f).catch(() => {})),
  ]);
  const m = blank().getContext('2d'); // to measure with
  const pw = photo && (photo.w > photo.h ? 720 : 420);
  const make = (x) => makeYearSlip(x, r, { washi: paper, glyphs: strokes, arme, omen, branch: twig, blossoms: sheet }, 920, photo && { ...makePrint(x, photo, pw), w: pw });
  const slip = make(m);
  const k = Math.min(1, (FOOT - 58 - TOP) / slip.reach);
  const top = Math.max(TOP, (TOP + FOOT - 58 - slip.reach * k) / 2);
  return {
    back: (x) => paintTable(x, table),
    things: [(x) => place(x, make(x), 920, 80 + 460 * (1 - k), top, -0.01, k)],
    sign: (x) => signOff(x, boxImg, `Cek keberuntunganmu di ${YEAR}`, url),
  };
};

/** → a JPEG Blob for the paper of 2027. */
export const drawYearCard = async (r, url) => flatten(await yearCardLayers(r, url));
