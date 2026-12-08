#!/usr/bin/env node
/**
 * Lemari Eli: Eli's neck in front of the back of a collar.
 *
 *   node scripts/lemari-neck.mjs && npm run build-lemari
 *
 * A garment drawn or rendered without a body (the VRoid renders, some of the
 * commissioned everyday clothes) shows the inside of its own back through the
 * neckline: a flat panel or collar band across Eli's neck, as if the clothes
 * didn't go round it. On a person that part is behind the neck and chest.
 * This cuts it out of the layer, so base_body's neck and chest show through
 * and the collar's front edges (and the back of the collar beside the neck)
 * stay. Each cut is traced along the garment's own front edges, in
 * base_body's canvas pixels (1240 × 1754, which every file here uses), and
 * applies to all of an item's colourways (same render, other colours).
 *
 * `fill` puts another layer into the cut, under what is left of the garment:
 * the cardigan is worn over the commissioned black tee (Kaos Hitam), whose
 * crew neck then shows in the cardigan's neckline.
 *
 * Edits assets/lemari/*.png in place and is safe to run again: a file whose
 * cut is already done is left alone. Run it again after re-rendering a VRoid
 * set (scripts/lemari-vroid) or replacing one of these drawings, then check
 * the neck at 1:1. See docs/lemari-eli.md (Leher).
 */

import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = resolve(ROOT, 'assets/lemari');
const W = 1240;
const H = 1754;

const colourways = (file, ids) => [file, ...ids.map((id) => `${file}-${id}`)];

const CUTS = [
  {
    // The blouse's stand collar: its grey inside, between the collar's front
    // edges down to the V, and the white top edge of its back across the neck.
    files: ['dress_pinafore-hitam'],
    polys: [[[553, 328], [613, 328], [614, 346], [614, 362], [611, 370], [607, 380], [599, 395], [590, 410], [585, 426], [581, 426], [576, 410], [567, 395], [559, 380], [555, 370], [552, 362], [552, 346]]],
  },
  {
    // The shirt collar's inside, the triangle above the bow.
    files: ['dress_kardigan-peach'],
    polys: [[[553, 330], [614, 330], [614, 342], [611, 349], [588, 382], [583, 386], [578, 382], [556, 349], [553, 342]]],
  },
  {
    // The back of the yukata's collar, between the two collar bands down to
    // where they cross.
    files: ['dress_yukata-biru'],
    polys: [[[553, 330], [609, 330], [609, 342], [608, 344], [599, 368], [584, 390], [582, 393], [579.5, 390], [571, 375], [561.5, 359], [553, 345]]],
  },
  {
    // The square neckline: the beige inside of the top's back, all of it.
    files: ['top_rib-krem'],
    polys: [[[530, 352], [634, 352], [635, 368], [636, 395], [630, 403], [583, 404], [536, 403], [529, 395], [528, 368]]],
  },
  {
    // The inner shirt's collar seen from behind (the grey band) and the hood's
    // back across the neck; the shirt's front and the hood on the shoulders stay.
    files: ['dress_jaket-lavender'],
    polys: [[[553, 334], [613, 334], [613, 349], [617, 351], [617, 362], [609, 366], [583, 367], [557, 366], [550, 362], [550, 351], [553, 349]]],
  },
  {
    // The round collar's inside, the V between its two front edges above the brooch.
    files: colourways('dress_celemek-renda', ['pink', 'lavender', 'mint', 'kuning']),
    polys: [[[553, 348], [613, 348], [616, 357], [586, 389], [583, 391], [580, 389], [551, 357]]],
  },
  {
    // The mandarin collar's inside, between its gold-piped front edges down to
    // the frog closure, with the piping of its back across the neck.
    files: colourways('dress_lolita-cheongsam', ['pink', 'lavender', 'biru-muda', 'kuning', 'merah', 'hitam', 'navy']),
    polys: [[[553, 338], [613, 338], [616, 349], [614, 354], [600, 362], [592.5, 366], [590, 370], [589.5, 384], [576.5, 384], [576.5, 370], [573, 366], [566, 362], [554, 354], [550, 349]]],
  },
  {
    // The cardigan's neckline down to its front edge (traced from the drawn
    // line, one pixel above it), keeping a band of the back of its collar on
    // each shoulder that ends at the neck. The black tee fills it.
    files: ['top_kardigan-krem'],
    fill: 'top_kaos-hitam',
    polys: [[[484, 386], [488, 383], [500, 380], [512, 377], [524, 375], [536, 374], [542, 368], [553, 352], [613, 352], [624, 368], [632, 375], [644, 377], [656, 378], [668, 381], [676, 382], [680, 386], [676, 393], [672, 399], [668, 403], [664, 407], [660, 410], [656, 413], [652, 415], [648, 418], [644, 420], [640, 422], [636, 424], [632, 426], [628, 427], [624, 429], [620, 430], [616, 431], [612, 432], [608, 433], [604, 435], [600, 436], [596, 439], [592, 442], [588, 445], [584, 449], [580, 447], [576, 443], [572, 441], [568, 438], [564, 436], [560, 434], [556, 433], [552, 432], [548, 431], [544, 430], [540, 429], [536, 427], [532, 426], [528, 424], [524, 422], [520, 420], [516, 418], [512, 416], [508, 413], [504, 410], [500, 407], [496, 403], [492, 399], [488, 393], [484, 386]]],
  },
];

const rgba = async (file) => {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`${file}: ${info.width}×${info.height}, expected base_body's ${W}×${H}`);
  return data;
};

/** Coverage of the polygons per pixel, 0..1, anti-aliased. */
const coverage = async (polys) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${polys.map((p) => `<polygon points="${p.map(([x, y]) => `${x},${y}`).join(' ')}" fill="#fff"/>`).join('')}</svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const m = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = data[i * 4 + 3] / 255;
  return m;
};

/** The garment with the cut made (alpha capped by 1 - coverage) and `fill` put under it inside the cut. */
const cut = (garment, m, fill) => {
  const out = Buffer.from(garment);
  for (let i = 0; i < W * H; i++) {
    if (!m[i]) continue;
    const j = i * 4;
    const a = Math.min(garment[j + 3], Math.round(255 * (1 - m[i])));
    out[j + 3] = a;
    if (!fill) continue;
    const ga = a / 255;
    const fa = (fill[j + 3] / 255) * m[i];
    const oa = ga + fa * (1 - ga);
    if (!oa) continue;
    for (let k = 0; k < 3; k++) out[j + k] = Math.round((garment[j + k] * ga + fill[j + k] * fa * (1 - ga)) / oa);
    out[j + 3] = Math.round(oa * 255);
  }
  return out;
};

/** Done before: every pixel fully inside the cut already is what the cut makes it. */
const alreadyCut = (garment, m, fill) => {
  for (let i = 0; i < W * H; i++) {
    if (m[i] < 1) continue;
    const j = i * 4;
    if (!fill) {
      if (garment[j + 3]) return false;
    } else if (fill[j + 3] ? [0, 1, 2, 3].some((k) => Math.abs(garment[j + k] - fill[j + k]) > 1) : garment[j + 3]) {
      return false;
    }
  }
  return true;
};

let changed = 0;
for (const { files, polys, fill: fillFile } of CUTS) {
  const m = await coverage(polys);
  const fill = fillFile ? await rgba(resolve(SRC, `${fillFile}.png`)) : null;
  for (const name of files) {
    const path = resolve(SRC, `${name}.png`);
    if (!existsSync(path)) throw new Error(`missing ${path}`);
    const garment = await rgba(path);
    if (alreadyCut(garment, m, fill)) {
      console.log(`${name}.png`.padEnd(44), 'already done');
      continue;
    }
    await sharp(cut(garment, m, fill), { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(path);
    console.log(`${name}.png`.padEnd(44), fillFile ? `cut, ${fillFile} put in` : 'cut');
    changed++;
  }
}
console.log(changed ? `${changed} file(s) changed; now run npm run build-lemari` : 'nothing to do');
