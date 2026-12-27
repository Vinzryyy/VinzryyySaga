#!/usr/bin/env node
/**
 * Lemari Eli: put one of the illustrator's everyday clothes on base_body's canvas.
 *
 *   node scripts/lemari-kiriman/tempatkan.mjs <drawing.png> <name>
 *   e.g. node scripts/lemari-kiriman/tempatkan.mjs ~/Downloads/Tops.png top_hanbok-merah
 *
 * These come on a 3072 × 4096 canvas, drawn around the same base. On
 * base_body's 2480 × 3507 canvas that is scale 1 / 1.283 at (−31, 159),
 * found by fitting the first tights to the base's legs. Writes
 * assets/lemari/<name>.png at web size (1240 × 1754); the original stays
 * outside the repo, which is public. Then: cut away the inside of a collar
 * or waistband (scripts/lemari-neck.mjs) and run npm run build-lemari.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

export const ASET = resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari');
export const KIRIMAN = { width: 3072, height: 4096 };
const SKALA = 1.283;
const GESER = { x: -31, y: 159 };
const KANVAS = { width: 2480, height: 3507 };

/** `gambar` (a file, or raw pixels with sharp's options) → assets/lemari/<nama>.png. */
export const tempatkan = async (gambar, nama, opsi) => {
  const { width, height } = opsi?.raw || (await sharp(gambar).metadata());
  if (width !== KIRIMAN.width || height !== KIRIMAN.height) throw new Error(`${nama}: ${width}×${height}, expected ${KIRIMAN.width}×${KIRIMAN.height}`);
  const [w, h] = [Math.round(width / SKALA), Math.round(height / SKALA)];
  const kecil = await sharp(gambar, opsi).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
  const isi = await sharp(kecil).extract({ left: -GESER.x, top: 0, width: w + GESER.x, height: h }).png().toBuffer();
  const penuh = await sharp({ create: { ...KANVAS, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: isi, left: 0, top: GESER.y }]).png().toBuffer();
  await sharp(penuh).resize(1240, 1754, { fit: 'fill' }).png({ compressionLevel: 9 }).toFile(resolve(ASET, `${nama}.png`));
  console.log(`assets/lemari/${nama}.png`);
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [gambar, nama] = process.argv.slice(2);
  if (!gambar || !/^[a-z][a-z-]*_[a-z0-9-]+$/.test(nama || '')) {
    console.error('Usage: node scripts/lemari-kiriman/tempatkan.mjs <drawing.png> <slot>_<id>');
    process.exit(1);
  }
  await tempatkan(gambar, nama);
}
