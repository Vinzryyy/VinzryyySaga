/**
 * Tekstur HP untuk model Kereta Kenangan (Tahap 5): `<nama>.webp` →
 * `<nama>-m.webp` setengah resolusi. Di HP model memakai versi ini dan
 * melewati tekstur relief (-n.webp), jadi memori GPU kira-kira seperenam.
 *
 *   node scripts/mobile-textures.mjs [nama ...]
 * Tanpa argumen: semua model Kereta Kenangan.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'public', 'models');
const ALL = [
  'stasiun-kota',
  'kereta',
  'linimasa',
  'penanda',
  'kisah-kota',
  'kisah-panggung',
  'teater',
  'sanggar',
  'rumah-nenek',
  'rumah-tetangga',
  'dapur-selai',
  'bengkel-lentera',
  ...['tunas', 'sorot', 'langit', 'mimpi'].map((g) => `stasiun-pulau-${g}`),
  ...['tunas', 'sorot', 'langit'].map((g) => `bab-pulau-${g}`),
  'pulau-tunas-kota',
  'pulau-tunas-langit',
  'pulau-sorot-konser',
  ...['toko', 'isi', 'stasiun', 'alam', 'ikon', 'lapang', 'timur', 'kampung'].map((g) => `pulau-bandung-${g}`),
];

const names = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
for (const n of names) {
  const src = path.join(DIR, `${n}.webp`);
  const meta = await sharp(src).metadata();
  const w = Math.round(meta.width / 2);
  const out = path.join(DIR, `${n}-m.webp`);
  const info = await sharp(src).resize(w, w, { kernel: 'lanczos3' }).webp({ quality: 80 }).toFile(out);
  console.log(`${n}-m.webp ${w}px ${(info.size / 1024).toFixed(0)} KB`);
}
