/**
 * Right-sized logo files, cut from the 2481×943 master
 * public/logo-armeniaca.png (157 KB). The master stays in public/ because
 * outside links point at it, but no page should load it: it used to be the
 * favicon and the preloader image, and was preloaded on every visit.
 *
 * Writes to public/:
 *   favicon-32.png, favicon-48.png  browser tab icons
 *   apple-touch-icon.png            180×180 home-screen icon (iOS wants it
 *                                   square and opaque; it rounds the corners)
 *   logo-armeniaca-760.webp         preloader (max 380 CSS px wide), navbar
 *                                   (40 px tall) and the Wishes watermark: 2×
 *   logo-armeniaca-1344.webp        About page wordmark (max-w-2xl, 672 px): 2×
 *
 * The logo is white line art on transparency, so the icons put it on the
 * preloader's brown gradient (white alone vanishes on a light tab bar), and
 * trim its empty margins so the wordmark is as large as the square allows.
 * The display logos keep the master's exact proportions, since pages size
 * them with aspect-ratio: 2481 / 943. Lossless WebP: the art is one colour
 * plus alpha, which lossless packs smaller than lossy or PNG.
 *
 * Run after changing the master:  node scripts/build-logo-assets.mjs
 */

import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const MASTER = path.join(publicDir, 'logo-armeniaca.png');

// The preloader's backdrop colours (index.html #preloader).
const TILE_TOP = '#5C4A3A';
const TILE_BOTTOM = '#3D342B';

const tileSvg = (size, radius) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${TILE_TOP}"/><stop offset="1" stop-color="${TILE_BOTTOM}"/>` +
    `</linearGradient></defs>` +
    `<rect width="${size}" height="${size}" rx="${radius}" fill="url(#g)"/></svg>`,
);

const ICONS = [
  // file, square size, side padding, corner radius (0 = full bleed)
  ['favicon-32.png', 32, 1, 6],
  ['favicon-48.png', 48, 2, 9],
  ['apple-touch-icon.png', 180, 12, 0],
];

const DISPLAY = [
  ['logo-armeniaca-760.webp', 760],
  ['logo-armeniaca-1344.webp', 1344],
];

const trimmed = await sharp(MASTER).trim().png().toBuffer();
for (const [file, size, pad, radius] of ICONS) {
  const logo = await sharp(trimmed).resize({ width: size - 2 * pad }).png().toBuffer();
  const { height } = await sharp(logo).metadata();
  const png = await sharp(tileSvg(size, radius))
    .composite([{ input: logo, left: pad, top: Math.round((size - height) / 2) }])
    .png({ palette: true, effort: 10, compressionLevel: 9 })
    .toBuffer();
  await writeFile(path.join(publicDir, file), png);
  console.log(`public/${file}: ${size}×${size}, ${png.length} bytes`);
}

for (const [file, width] of DISPLAY) {
  const webp = await sharp(MASTER).resize({ width }).webp({ lossless: true, effort: 6 }).toBuffer();
  const { height } = await sharp(webp).metadata();
  await writeFile(path.join(publicDir, file), webp);
  console.log(`public/${file}: ${width}×${height}, ${webp.length} bytes`);
}
