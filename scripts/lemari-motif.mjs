#!/usr/bin/env node
/**
 * Kaos bermotif, digambar di atas Kaos Polos putih (komisi): garis, lipatan,
 * dan bayangannya dipakai apa adanya, motifnya dikalikan ke terang-gelapnya.
 *
 *   node scripts/lemari-motif.mjs && npm run build-lemari
 *
 * Satu berkas per warna: top_kaos-<motif>.png (warna pertama) dan
 * top_kaos-<motif>-<warna>.png. Jalankan lagi setelah scripts/lemari-warna.mjs
 * mengubah top_kaos-hitam-putih.png. Piksel base_body di web: 1240 × 1754.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'assets/lemari');
const [W, H, AX] = [1240, 1754, 582.35];
const TERANG = 239; // terang kain kaos putihnya

// Lengan kiri layar (kanannya cermin), mansetnya, dan ban leher; dijiplak dari garis kaosnya.
const LENGAN = 'M463 389L488 453L478 487L476 505L481 527L491 557L487 582L415 575L415 380Z';
const MANSET = 'M420 528L429 535Q452 558 491 563L489 590L410 580Z';
const LEHER = 'M521 366L524 375L533 387L544 394L557.7 401.3L570 404.6L582 405.6L595 404.4L607 401L623 393L637 381L643.5 369L630 340L535 340Z';

const cermin = (g) => `<g>${g}</g><g transform="translate(${2 * AX} 0) scale(-1 1)">${g}</g>`;
const kain = (dasar, badan, lengan, tepi) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><clipPath id="l"><path d="${LENGAN}"/></clipPath><rect width="${W}" height="${H}" fill="${dasar}"/>${badan}${cermin(`<g clip-path="url(#l)"><path d="${LENGAN}" fill="${dasar}"/>${lengan}</g><path d="${MANSET}" fill="${tepi}"/>`)}<path d="${LEHER}" fill="${tepi}"/></svg>`;

const garis = (dasar, warna) => {
  const pita = (d) => `<path d="${d}" stroke="${warna}" stroke-width="11" fill="none"/>`;
  let badan = '';
  for (let y = 396; y < 740; y += 25) {
    const k = 8 + (y - 396) * 0.085; // makin ke bawah makin melengkung, seperti kelimannya
    badan += pita(`M440 ${y - k * 1.2}Q${AX} ${y + k * 1.4} 725 ${y - k * 1.2}`);
  }
  let lengan = '';
  for (let i = 0; i < 8; i++) lengan += pita(`M${405 + i * 3} ${510 - i * 25}Q450 ${544 - i * 25} 505 ${546 - i * 25}`);
  return kain(dasar, badan, lengan, dasar);
};

const hati = (dasar, warna, tepi) => kain(dasar, `<path transform="translate(624 452) scale(1.45)" d="M0 9C-14 -1 -10 -11 -4.5 -10C-2 -9.6 -.6 -8 0 -6.4C.6 -8 2 -9.6 4.5 -10C10 -11 14 -1 0 9Z" fill="${warna}"/>`, '', tepi);

const BIJI = [[-4, -1.5], [3.8, -1.5], [0, 2.4], [-2.6, 5.4], [3, 5.2]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx=".9" ry="1.3"/>`).join('');
const buah = (x, y, putar) => `<g transform="translate(${x} ${y}) rotate(${putar})"><path d="M0 11C-7 7 -10 0 -8.5 -4.5C-7 -8.5 -2.5 -8 0 -6.5C2.5 -8 7 -8.5 8.5 -4.5C10 0 7 7 0 11Z" fill="#ec5f74"/><g fill="#fff0c9">${BIJI}</g><path d="M0 -5.2L-3.4 -3.6L-3.6 -6.6L-7 -7.4L-3 -9L0 -12L3 -9L7 -7.4L3.6 -6.6L3.4 -3.6Z" fill="#6db07a"/></g>`;
const stroberi = (dasar, tepi) => {
  let badan = '';
  for (let j = 0; j < 11; j++) for (let i = -4; i <= 4; i++) {
    const x = AX + (i + (j % 2 ? 0.5 : 0)) * 36;
    badan += buah(x, 428 + j * 30 + (1 - ((x - AX) / 110) ** 2) * j * 1.6, (i * 37 + j * 53) % 2 ? 12 : -14);
  }
  let lengan = '';
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) lengan += buah(412 + (i + (j % 2 ? 0.5 : 0)) * 33 - j * 1.5, 408 + j * 28 + i * 7, (i + j) % 2 ? 20 : -6);
  return kain(dasar, badan, lengan, tepi);
};

const KAOS = {
  garis: { pink: garis('#fff7f8', '#f3a5bd'), 'biru-muda': garis('#f8fbff', '#97c0ea'), lavender: garis('#fbf8ff', '#bda6e6') },
  hati: { putih: hati('#fdfbfb', '#ee7f9d', '#f3a5bd'), pink: hati('#f9cad8', '#fffafa', '#fff4f6'), lavender: hati('#d9cbf3', '#fffafa', '#fbf8ff') },
  stroberi: { putih: stroberi('#fffaf5', '#ec7f90'), pink: stroberi('#fcdbe3', '#fff6f7'), kuning: stroberi('#fcefc0', '#fffaf0') },
};

const rgba = (x) => sharp(x).ensureAlpha().raw().toBuffer();
const polos = await rgba(resolve(SRC, 'top_kaos-hitam-putih.png'));
for (const [motif, warna] of Object.entries(KAOS)) {
  for (const [i, [id, svg]] of Object.entries(warna).entries()) {
    const m = await rgba(Buffer.from(svg));
    const out = Buffer.from(polos);
    for (let p = 0; p < out.length; p += 4) {
      if (!out[p + 3]) continue;
      const v = Math.min(1.03, (out[p] * 0.299 + out[p + 1] * 0.587 + out[p + 2] * 0.114) / TERANG);
      for (let k = 0; k < 3; k++) out[p + k] = Math.min(255, Math.round(m[p + k] * v));
    }
    const nama = `top_kaos-${motif}${i ? `-${id}` : ''}`;
    await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(resolve(SRC, `${nama}.png`));
    console.log(nama);
  }
}
