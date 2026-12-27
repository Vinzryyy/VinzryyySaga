#!/usr/bin/env node
/**
 * Lemari Eli assets: assets/lemari/*.{png,svg} → public/minigames/lemari/
 *
 *   node scripts/build-lemari-assets.mjs
 *
 * Every layer is drawn on the same canvas as base_body (same aspect ratio,
 * clothes already in place over the body), so the game just stacks the
 * files at 0,0. This script:
 *   - refuses any file whose aspect ratio differs from base_body (a layer
 *     on the wrong canvas would sit visibly off the body);
 *   - writes full/<name>.webp at the web canvas size: base_body's size,
 *     halved (or more) while it is taller than MAX_HEIGHT;
 *   - writes thumb/<name>.webp: the item cropped to its own pixels and fit
 *     into 240×240, for the wardrobe grid;
 *   - writes mini/<name>.webp: the whole canvas 300 px tall, for the looks
 *     saved on the "Gayaku" shelf, and src/data/lemariWarna.json: each
 *     layer's main colour, which Acak uses to match clothes;
 *   - writes full/<name>-kiri.webp for every hand accessory: the item on
 *     the other wrist. Hand accessories are drawn on the right wrist as seen
 *     on screen, and base_body's arms are mirror images about the figure's
 *     centre line, so the copy is the item mirrored about that line. An item
 *     whose mirror image would read wrong (the watch face) comes with its
 *     own <name>-kiri file, which is used instead;
 *   - takes <name>-belakang.png as the part of <name> that hangs behind Eli
 *     (a train): a layer of its own, but one thumbnail for both;
 *   - deletes built files whose source is gone;
 *   - writes wide/<name>.webp from assets/lemari/wide/<name>.svg: a
 *     background's wide version for the dressing room, as tall as that
 *     background in source units and centred on it (so its floor meets the
 *     figure's feet), rendered WIDE_HEIGHT px tall;
 *   - writes manifest.json ({ canvas, files, wide }) which tests check data
 *     against.
 *
 * Naming: <slot>_<id>.png, e.g. dress_ntmu-isshou.png, shoes_boots-hitam.png,
 * bg_teater.svg; base_body.png is the body layer. A full look from the
 * illustrator (dress and shoes in one file) is split first with
 * scripts/split-lemari-look.mjs. See docs/lemari-eli.md.
 */

import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tulisVersi } from './lemari-versi.mjs';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = resolve(ROOT, 'assets/lemari');
const OUT = resolve(ROOT, 'public/minigames/lemari');
const THUMB = 240;
const MINI_HEIGHT = 300;
const ASPECT_TOLERANCE = 0.005;
// The stage is at most 680 px tall and the card figure about 1040 px, so
// 1800 px stays sharp on 2x screens. Whole steps (1/2, 1/3) keep lines crisp.
const MAX_HEIGHT = 1800;
// Hand accessories get a copy for the other wrist (SIDE_SLOTS, SIDE_SUFFIX in
// src/data/lemari.js). The figure's centre line is x 1166 of base_body's 2480.
const MIRRORED = /^acc-hand_/;
const SIDE_SUFFIX = '-kiri';
// The part of an item drawn behind Eli (BACK_SUFFIX in src/data/lemari.js).
const BACK_SUFFIX = '-belakang';
const FIGURE_AXIS = 1166 / 2480;
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
// Wide backgrounds: the room's stage is at most ~700 px tall, so 1400 px is sharp on 2x screens.
const WIDE_SRC = resolve(SRC, 'wide');
const WIDE_HEIGHT = 1400;

const files = readdirSync(SRC).filter((f) => /\.(png|svg)$/i.test(f)).sort();
if (!files.includes('base_body.png')) {
  console.error('assets/lemari/base_body.png is missing: every layer is measured against it.');
  process.exit(1);
}

const base = await sharp(resolve(SRC, 'base_body.png')).metadata();
const step = Math.max(1, Math.ceil(base.height / MAX_HEIGHT));
const canvas = { width: Math.round(base.width / step), height: Math.round(base.height / step) };
const aspect = base.width / base.height;

mkdirSync(resolve(OUT, 'full'), { recursive: true });
mkdirSync(resolve(OUT, 'thumb'), { recursive: true });
mkdirSync(resolve(OUT, 'mini'), { recursive: true });

/** The layer's main colour as [hue 0-360, saturation 0-100, lightness 0-100], from its opaque pixels. */
const warna = {};
const mainColour = async (png) => {
  const { data } = await sharp(png).resize({ height: MINI_HEIGHT }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [r, g, b, count] = [0, 0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    count++;
  }
  if (!count) return [0, 0, 50];
  [r, g, b] = [r, g, b].map((v) => v / count / 255);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [l, d] = [(max + min) / 2, max - min];
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), Math.round(d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0), Math.round(l * 100)];
};
const mini = (png, name) => sharp(png).resize({ height: MINI_HEIGHT }).webp({ quality: 80 }).toFile(resolve(OUT, 'mini', `${name}.webp`));

const names = new Set(files.map((f) => basename(f, extname(f))));
// x → 2·axis − x on the web canvas: flop (x → width − x), then shift left by width − 2·axis.
const shift = Math.round(canvas.width * (1 - 2 * FIGURE_AXIS));
const mirrored = async (png) => {
  const flopped = await sharp(png).flop().png().toBuffer();
  return sharp(flopped)
    .extract({ left: shift, top: 0, width: canvas.width - shift, height: canvas.height })
    .extend({ right: shift, background: CLEAR });
};

const errors = [];
const built = {};
const buildLayer = async (file) => {
  const name = basename(file, extname(file));
  const isSvg = /\.svg$/i.test(file);
  // SVGs are drawn at the source canvas size; render them at least as large as the web canvas.
  const density = isSvg ? Math.max(72, Math.ceil((72 * canvas.width) / (await sharp(resolve(SRC, file)).metadata()).width)) : undefined;
  const buf = await sharp(resolve(SRC, file), isSvg ? { density } : {}).png().toBuffer();
  const meta = await sharp(buf).metadata();
  const ratio = meta.width / meta.height;
  if (Math.abs(ratio - aspect) / aspect > ASPECT_TOLERANCE) {
    errors.push(`${file}: ${meta.width}×${meta.height} is not on the base canvas (${canvas.width}×${canvas.height} ratio).`);
    return;
  }
  // Resize in its own pass: sharp runs resize before other steps in one pipeline.
  const full = await sharp(buf).resize(canvas.width, canvas.height, { fit: 'fill' }).png().toBuffer();
  await sharp(full).webp({ quality: 88, alphaQuality: 100 }).toFile(resolve(OUT, 'full', `${name}.webp`));
  await mini(full, name);
  const isBack = name.endsWith(BACK_SUFFIX) && names.has(name.slice(0, -BACK_SUFFIX.length));
  if (name !== 'base_body' && !isBack) warna[name] = await mainColour(full);
  built[name] = { width: canvas.width, height: canvas.height };
  console.log(`  ${name}  ${meta.width}×${meta.height} → ${canvas.width}×${canvas.height}`);
  // A side copy (a hand accessory's own file for the other wrist) only ever shows on the stage, so it
  // needs no thumbnail. Any other name that happens to end in "-kiri" is an item of its own and gets one.
  if (name.endsWith(SIDE_SUFFIX) && MIRRORED.test(name) && names.has(name.slice(0, -SIDE_SUFFIX.length))) return;
  if (isBack) return;
  // Thumbnail: crop to the item's own pixels (backgrounds stay whole), with the part behind Eli when it has one.
  const whole = names.has(`${name}${BACK_SUFFIX}`) ? await sharp(resolve(SRC, `${name}${BACK_SUFFIX}.png`)).composite([{ input: buf }]).png().toBuffer() : buf;
  const thumbSrc = name.startsWith('bg_') ? sharp(buf) : sharp(whole).trim({ threshold: 1 });
  await thumbSrc
    .resize(THUMB, THUMB, { fit: 'contain', background: CLEAR })
    .webp({ quality: 85 })
    .toFile(resolve(OUT, 'thumb', `${name}.webp`));
  if (MIRRORED.test(name) && !names.has(`${name}${SIDE_SUFFIX}`)) {
    const other = await (await mirrored(full)).png().toBuffer();
    await sharp(other).webp({ quality: 88, alphaQuality: 100 }).toFile(resolve(OUT, 'full', `${name}${SIDE_SUFFIX}.webp`));
    await mini(other, `${name}${SIDE_SUFFIX}`);
    built[`${name}${SIDE_SUFFIX}`] = { width: canvas.width, height: canvas.height };
    console.log(`  ${name}${SIDE_SUFFIX}  mirrored for the other wrist`);
  }
};

// Four layers at a time; the lists are written in file order, so a rebuild
// gives the same files whatever finishes first.
const queue = [...files];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) await buildLayer(queue.shift());
}));
const manifest = {};
for (const file of files) {
  const name = basename(file, extname(file));
  for (const key of [name, `${name}${SIDE_SUFFIX}`]) if (built[key]) manifest[key] = built[key];
}

if (errors.length) {
  console.error(`\n${errors.length} file(s) rejected:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}

// Wide backgrounds (assets/lemari/wide/bg_*.svg), checked against the base canvas height.
const wide = {};
mkdirSync(resolve(OUT, 'wide'), { recursive: true });
const wideFiles = existsSync(WIDE_SRC) ? readdirSync(WIDE_SRC).filter((f) => /^bg_.*\.svg$/i.test(f)).sort() : [];
for (const file of wideFiles) {
  const name = basename(file, extname(file));
  const meta = await sharp(resolve(WIDE_SRC, file)).metadata();
  const narrow = files.find((f) => basename(f, extname(f)) === name);
  if (!narrow || !manifest[name]) {
    errors.push(`wide/${file}: no ${name} background to widen.`);
    continue;
  }
  // Same units as the background it widens, or the floor misses the feet.
  const units = (await sharp(resolve(SRC, narrow)).metadata()).height;
  if (meta.height !== units) {
    errors.push(`wide/${file}: ${meta.height} units tall, ${narrow} is ${units}.`);
    continue;
  }
  const density = (72 * WIDE_HEIGHT) / meta.height;
  const width = Math.round((meta.width * WIDE_HEIGHT) / meta.height);
  await sharp(resolve(WIDE_SRC, file), { density })
    .resize(width, WIDE_HEIGHT, { fit: 'fill' })
    .webp({ quality: 84 })
    .toFile(resolve(OUT, 'wide', `${name}.webp`));
  wide[name] = { width, height: WIDE_HEIGHT };
  console.log(`  wide/${name}  ${meta.width}×${meta.height} → ${width}×${WIDE_HEIGHT}`);
}
if (errors.length) {
  console.error(`\n${errors.length} file(s) rejected:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
for (const f of readdirSync(resolve(OUT, 'wide'))) {
  if (f.endsWith('.webp') && !wide[basename(f, '.webp')]) {
    rmSync(resolve(OUT, 'wide', f));
    console.log(`  removed wide/${f}`);
  }
}

// Built files whose source was removed or renamed would otherwise stay in public/.
for (const dir of ['full', 'thumb', 'mini']) {
  for (const f of readdirSync(resolve(OUT, dir))) {
    if (f.endsWith('.webp') && !manifest[basename(f, '.webp')]) {
      rmSync(resolve(OUT, dir, f));
      console.log(`  removed ${dir}/${f}`);
    }
  }
}

writeFileSync(resolve(ROOT, 'src/data/lemariWarna.json'), `{\n${Object.keys(manifest).filter((k) => warna[k]).map((k) => [k, warna[k]]).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
writeFileSync(resolve(OUT, 'manifest.json'), `${JSON.stringify({ canvas, files: manifest, wide }, null, 2)}\n`);
tulisVersi();
console.log(`Wrote ${Object.keys(manifest).length} layer(s) to public/minigames/lemari/.`);
