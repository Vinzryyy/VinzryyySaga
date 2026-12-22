/**
 * Shrinks the heavy photos in public/archive and public/archive/x in place.
 *
 * Takes each .webp that is over 200 KB or larger than 1600 px wide / 2048 px
 * on its long side, and re-encodes it at quality 75, lower only while it is
 * still over 600 KB. A photo is replaced only when that saves at least 20%,
 * so running it again leaves the finished ones alone. Photos that get smaller
 * dimensions are updated in src/data/galleryData.js too.
 *
 * Run: node scripts/recompress-archive.mjs [--dry]
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GALLERY = path.join(ROOT, 'src/data/galleryData.js');
const HEAVY = 200_000;
const TOO_HEAVY = 600_000;
const dry = process.argv.includes('--dry');
sharp.concurrency(1);

const files = ['public/archive', 'public/archive/x'].flatMap((dir) =>
  readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.webp')).map((f) => `${dir}/${f}`));
const done = [];

const shrink = async (file) => {
  const src = readFileSync(path.join(ROOT, file));
  const { width, height, pages } = await sharp(src).metadata();
  if (pages > 1) return;
  const fits = width <= 1600 && height <= 2048;
  if (src.length < HEAVY && fits) return;
  let out;
  for (const quality of [75, 68, 60, 52]) {
    out = await sharp(src)
      .resize({ width: 1600, height: 2048, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 6 })
      .toBuffer({ resolveWithObject: true });
    if (out.data.length <= TOO_HEAVY) break;
  }
  if (out.data.length > src.length * 0.8) return;
  if (!dry) writeFileSync(path.join(ROOT, file), out.data);
  done.push({ url: `/${file.replace(/^public\//, '')}`, before: src.length, after: out.data.length, width: out.info.width, height: out.info.height, resized: !fits });
};

let next = 0;
await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 2) }, async () => {
  while (next < files.length) await shrink(files[next++]);
}));

let gallery = readFileSync(GALLERY, 'utf8');
let entries = 0;
for (const { url, width, height } of done.filter((d) => d.resized)) {
  const at = new RegExp(`("url": "${url.replaceAll('.', '\\.')}"[^}]*?"dimensions": \\{\\s*"width": )\\d+(,\\s*"height": )\\d+`, 'g');
  gallery = gallery.replace(at, (_, a, b) => { entries += 1; return `${a}${width}${b}${height}`; });
}
if (!dry && entries) writeFileSync(GALLERY, gallery);

const mb = (key) => (done.reduce((sum, d) => sum + d[key], 0) / 1e6).toFixed(1);
console.log(`${dry ? '[dry] ' : ''}${done.length} photos: ${mb('before')} MB -> ${mb('after')} MB, ${entries} gallery sizes updated`);
