/**
 * The 9:16 story card for Omikuji Lembayung (1080×1920), drawn on a canvas
 * before the visitor taps "Kartu Story" (mobile browsers refuse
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
import dusk from '../assets/omikuji/poster-tall.webp';
import dawn from '../assets/omikuji/poster-tall-dawn.webp';
import washi from '../assets/omikuji/washi.webp';
import glyphs from '../assets/omikuji/kanji.webp';
import box from '../assets/omikuji/box-tilted.webp';

/** The characters in kanji.webp, in order: every rank is written with these eight. */
export const RANK_GLYPHS = '大吉中小末凶未分';

const SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';
const KANJI = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif';
const INK = '#2a1b1d';
const SOFT = '#6d5148';
const PLUM = '#4b2150';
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

/** The drawer's photo, or null when it doesn't arrive in time: the card is then the slip alone. */
const loadPhoto = async (no) => {
  const p = photoOf(no);
  if (!p) return null;
  const img = await Promise.race([
    (async () => (p.sets && (await loadImage(p.url.replace(/webp$/, 'avif')))) || loadImage(p.url))(),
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

/** Lays the slip out at width `w`; `paint` draws it with its top left corner at 0, 0. */
export const makeSlip = (x, r, pics, w, { wide, first }) => {
  const mermaid = r.slip.special === 'mermaid';
  const line = mermaid ? '#17786f' : '#a82f20';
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
  rule(22);
  put(text(x, 'Kata Arme', { font: `600 30px ${SANS}`, colour: line, max: inner, lead: 40 }), pad, 22);
  put(text(x, r.slip.arme, { font: `580 ${wide ? 54 : 49}px ${SERIF}`, colour: INK, max: inner - (wide ? 236 : 0), lead: wide ? 62 : 59, even: true }), pad, 6);
  if (!wide) {
    rule(20);
    y += 18;
    [['Lagu', r.song.title], ['Benda', r.item.name], ['Jam live', `${r.hour.late ? 'Lewat tengah malam' : `${r.hour.h}.00-an`}, ${r.hour.n} kali`]].forEach(([label, value]) => {
      const v = text(x, value, { font: `500 29px ${SANS}`, colour: INK, max: inner - 134, lead: 39 });
      parts.push([text(x, label, { font: `700 29px ${SANS}`, colour: PLUM, max: 130, lead: 39 }), pad, y]);
      put(v, pad + 134);
      y += 6;
    });
  }
  const h = Math.round(y + pad - 8);

  return {
    h,
    paint: () => {
      x.save();
      shadow(x, 60, 30, 0.55);
      x.fillStyle = mermaid ? '#c3e0da' : '#f6ecd3';
      x.fillRect(0, 0, w, h);
      x.restore();
      if (pics.washi) {
        x.save();
        x.beginPath();
        x.rect(0, 0, w, h);
        x.clip();
        if (mermaid) x.globalCompositeOperation = 'luminosity';
        for (let a = 0; a < h; a += 640) for (let b = 0; b < w; b += 640) x.drawImage(pics.washi, b, a, 640, 640);
        x.restore();
      }
      // The two folds it had in the drawer.
      [0.355, 0.69].forEach((f) => {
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
  const date = day('long', 'numeric').format(noon(p.date));
  const name = text(x, p.event || 'Eli', { font: `600 31px ${SERIF}`, colour: INK, max: iw - 8, lead: 38 });
  const credit = text(x, `Arsip Armeniaca, ${date}`, { font: `500 25px ${SANS}`, colour: SOFT, max: iw - 8, lead: 34 });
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

/** → a JPEG Blob for a draw result (lib/omikuji drawFor): a PNG of a photo is ten times as heavy. `first`: this visitor's first slip of the year. */
export const drawOmikujiCard = async (r, url, { first = false } = {}) => {
  const [table, paper, strokes, boxImg, arme, photo] = await Promise.all([
    loadImage(r.edition?.hour === 'dawn' ? dawn : dusk),
    loadImage(washi),
    loadImage(glyphs),
    loadImage(box),
    loadImage(`/omikuji/arme/still/${r.tier.sticker}.webp`),
    loadPhoto(r.no),
    ...[`640 60px ${SERIF}`, `500 40px ${SANS}`, `700 40px ${SANS}`].map((f) => document.fonts?.load(f).catch(() => {})),
  ]);
  const c = document.createElement('canvas');
  c.width = STORY_W;
  c.height = STORY_H;
  const x = c.getContext('2d');
  const pics = { washi: paper, glyphs: strokes };
  paintTable(x, table);
  const sticker = (left, top, size) => arme && x.drawImage(arme, left, top, size, size);

  // The longest slips shrink a little, so they never reach the signature.
  if (photo && photo.w > photo.h) {
    // A wide photo: the slip above, the print below, Arme looking over its edge.
    const slip = makeSlip(x, r, pics, 920, { wide: true, first });
    const print = makePrint(x, photo, 880);
    const k = Math.min(1, (FOOT - 58 - TOP - print.h + 30) / slip.h);
    const h = slip.h * k;
    const top = Math.max(TOP, (TOP + FOOT - 58 - h - print.h + 30) / 2);
    place(x, slip, 920, 70 + 460 * (1 - k), top, -0.012, k);
    sticker(738, top + h - 268, 260);
    place(x, print, 880, 128, top + h - 30, 0.018);
  } else if (photo) {
    // An upright photo: slip and print side by side.
    const slip = makeSlip(x, r, pics, 560, { first });
    const print = makePrint(x, photo, 462);
    const k = Math.min(1, (FOOT - 58 - TOP) / slip.h);
    const h = slip.h * k;
    const top = Math.max(TOP, (TOP + FOOT - 58 - h) / 2);
    const at = top + h - print.h - 40;
    place(x, slip, 560, 44, top, -0.014, k);
    sticker(700, at - 236, 280);
    place(x, print, 462, 586, at, 0.03);
  } else {
    const slip = makeSlip(x, r, pics, 600, { first });
    const k = Math.min(1, (FOOT - 58 - TOP) / slip.h);
    const h = slip.h * k;
    const top = Math.max(TOP, (TOP + FOOT - 58 - h) / 2);
    place(x, slip, 600, 200, top, -0.012, k);
    sticker(660, top + h - 270, 320);
  }

  // Signed off with the box itself.
  if (boxImg) x.drawImage(boxImg, 76, FOOT - 34, (170 * boxImg.width) / boxImg.height, 170);
  x.fillStyle = CREAM;
  x.font = `600 50px ${SERIF}`;
  x.fillText('Omikuji Lembayung', 218, FOOT + 24);
  x.font = `700 34px ${SANS}`;
  x.fillText(url.replace(/^https?:\/\//, ''), 218, FOOT + 74);
  x.globalAlpha = 0.78;
  x.font = `500 27px ${SANS}`;
  x.fillText('Karya penggemar, bukan resmi JKT48. Bukan ramalan.', 218, FOOT + 118);
  x.globalAlpha = 1;
  return canvasToBlob(c, 'image/jpeg', 0.92);
};
