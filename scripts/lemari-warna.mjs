#!/usr/bin/env node
/**
 * Warna lain untuk baju polos komisi: tiap warna satu berkas `<file>-<id>.png`
 * di assets/lemari, dibuat dari gambar aslinya. Terang-gelap aslinya dipetakan
 * ke warna baru, jadi garis, lipatan, dan bayangannya sama persis. Jalankan
 * lagi setelah gambar aslinya berubah (mis. scripts/lemari-neck.mjs), lalu
 * `npm run build-lemari`. Daftar warnanya di `colorways` (src/data/lemari.js).
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'assets/lemari');
// tangga: [terang asli, bagian dari warna baru]; di atas 1 bercampur putih.
const BAJU = [
  {
    file: 'top_kaos-hitam',
    tangga: [[30, 0.26], [50, 0.45], [63, 0.8], [71, 0.9], [81, 1], [90, 1.08], [110, 1.3]],
    warna: { putih: '#f1eef2', pink: '#f2b3c7', lavender: '#c3b1e6', 'biru-muda': '#aacbee', mint: '#a9dcca', kuning: '#f3dc97', merah: '#a12c3a', navy: '#34436f' },
  },
  {
    file: 'legs_kaus-kaki-putih',
    tangga: [[60, 0.3], [149, 0.52], [205, 0.85], [246, 1], [255, 1.15]],
    warna: { pink: '#f6bccd', lavender: '#cdbdec', 'biru-muda': '#b5d3f2', mint: '#b3e2d1', kuning: '#f6e2a4' },
  },
  {
    file: 'legs_kaus-kaki-hitam',
    tangga: [[28, 0.3], [42, 0.6], [64, 0.84], [83, 1], [100, 1.1]],
    warna: { merah: '#9a2d3b', navy: '#34436f', 'hijau-tua': '#33614f', cokelat: '#7a5644' },
  },
];

const nilai = (tangga, l) => {
  if (l <= tangga[0][0]) return tangga[0][1];
  for (let i = 1; i < tangga.length; i++) {
    const [b, vb] = tangga[i];
    const [a, va] = tangga[i - 1];
    if (l <= b) return va + ((vb - va) * (l - a)) / (b - a);
  }
  return tangga.at(-1)[1];
};

for (const { file, tangga, warna } of BAJU) {
  const { data, info } = await sharp(resolve(SRC, `${file}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const [id, hex] of Object.entries(warna)) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const out = Buffer.from(data);
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      const v = nilai(tangga, data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
      for (let k = 0; k < 3; k++) out[i + k] = Math.round(v <= 1 ? c[k] * v : c[k] + (255 - c[k]) * Math.min(1, v - 1));
    }
    await sharp(out, { raw: info }).png({ compressionLevel: 9 }).toFile(resolve(SRC, `${file}-${id}.png`));
    console.log(`${file}-${id}`);
  }
}
