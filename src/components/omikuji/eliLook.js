/**
 * Eli as the acrylic stand on the omikuji table, wearing what the visitor
 * last dressed her in at Lemari Eli (same browser, lib/lemari). Draws two
 * pictures: the whole figure with its sticker edge, and a strip of faces
 * (closed eyes, then one per mood) for the same clothes.
 *
 * Behind import(): the wardrobe's data is big, and only a visitor who has
 * dressed Eli needs it. Everyone else gets the ready-made yukata pictures
 * (assets/omikuji/eli-yukata, made by this same code).
 */

import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import base from '../../assets/omikuji/eli-base.webp';
import Wajah from '../lemari/Wajah';
import { BASE_LAYERS, fullSrc } from '../../data/lemari';
import { bacaFilter, warnai } from '../../lib/lemariGambar';
import { bacaWajah } from '../../lib/lemariGaya';
import { gayaPilihan, layersFor } from '../../lib/lemari';
import { FACES, FIGURE } from './stage/layout';

const { w: W, h: H, pad: PAD, body: BODY, face: FACE, base: BASE } = FIGURE;

const blank = (w = W, h = H) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};

const load = (src) => new Promise((ok, no) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => no(new Error(`omikuji: ${src}`));
  img.src = src;
});

/** One of Lemari Eli's faces as a picture of the whole canvas, or null for the face she was drawn with. */
const face = async (id) => {
  const box = document.createElement('div');
  const root = createRoot(box);
  flushSync(() => root.render(createElement(Wajah, { ekspresi: id, diam: true })));
  const svg = box.querySelector('svg')?.cloneNode(true);
  root.unmount();
  if (!svg) return null;
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', W);
  svg.setAttribute('height', BODY);
  svg.removeAttribute('class');
  return load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`);
};

/** Every layer she wears (not the room behind her), drawn to our size and coloured once, so each face only has to be stacked. */
const layersOf = async (outfit) => {
  const list = layersFor({ ...outfit, bg: null });
  const images = await Promise.all(list.map((l) => load(fullSrc(l.file))));
  return list.map(({ file, filter }, i) => {
    const [c, g] = blank();
    g.imageSmoothingQuality = 'high';
    g.drawImage(images[i], 0, PAD, W, BODY);
    const steps = filter ? bacaFilter(filter) : [];
    if (steps.length) {
      const px = g.getImageData(0, 0, W, H);
      warnai(px.data, steps);
      g.putImageData(px, 0, 0);
    }
    return { c, skin: Object.values(BASE_LAYERS).includes(file) };
  });
};

const stack = (layers, over) => {
  const [c, g] = blank();
  layers.forEach((l) => {
    g.drawImage(l.c, 0, 0);
    if (l.skin && over) g.drawImage(over, 0, PAD, W, BODY);
  });
  return c;
};

/** The figure's outline, `r` pixels wider all round, in one colour. */
const grown = (figure, r, colour) => {
  const [c, g] = blank();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    g.drawImage(figure, Math.cos(a) * r, Math.sin(a) * r);
  }
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = colour;
  g.fillRect(0, 0, W, H);
  return c;
};

/** Cut like a printed acrylic charm: a white edge round the figure, then clear plastic with a bright rim, standing on its base. */
const charm = (figure, stand) => {
  const [c, g] = blank();
  const edge = grown(figure, 6.5, '#fffaf4');
  const plastic = grown(edge, 12.5, '#ffe9df');
  const [rim, r] = blank();
  r.drawImage(plastic, 0, 0);
  r.globalCompositeOperation = 'destination-out';
  r.drawImage(grown(edge, 11, '#000'), 0, 0);
  g.drawImage(stand, ...BASE);
  g.globalAlpha = 0.09;
  g.drawImage(plastic, 0, 0);
  g.globalAlpha = 0.34;
  g.drawImage(rim, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(edge, 0, 0);
  g.drawImage(figure, 0, 0);
  return c;
};

/** Both pictures of one outfit. `mine` is the face the visitor chose for her, if any. */
export const drawEli = async (outfit, mine = null) => {
  const [stand, layers, own, ...others] = await Promise.all([load(base), layersOf(outfit), mine ? face(mine) : null, ...FACES.map(face)]);
  const [x, y, w, h] = FACE;
  const [faces, g] = blank(w * FACES.length, h);
  // the clothes come on top again: a hood or a hat may cover part of the face
  others.forEach((over, i) => g.drawImage(stack(layers, over), x, y, w, h, i * w, 0, w, h));
  return { figure: charm(stack(layers, own), stand), faces, blinks: !mine || mine === 'senyum' };
};

/** The visitor's own look, or null when Eli was never dressed here. */
export const drawSavedLook = async () => {
  const outfit = gayaPilihan();
  return outfit ? drawEli(outfit, bacaWajah()) : null;
};
