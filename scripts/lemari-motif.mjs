#!/usr/bin/env node
/**
 * Kaos bermotif, atasan pelaut, dan cheongsam, digambar di atas Kaos Polos putih (komisi): garis, lipatan,
 * dan bayangannya dipakai apa adanya, motifnya dikalikan ke terang-gelapnya.
 *
 *   node scripts/lemari-motif.mjs && npm run build-lemari
 *
 * Satu berkas per warna: top_<nama>.png (warna pertama) dan
 * top_<nama>-<warna>.png. Jalankan lagi setelah scripts/lemari-warna.mjs
 * mengubah top_kaos-hitam-putih.png. Piksel base_body di web: 1240 × 1754.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { bunga, pita } from './lemari-luaran/hiasan.mjs';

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

// Atasan yang bentuknya berubah: selain kainnya, ada lapisan `atas` (kerah, pita, kancing) di atas kaosnya.
const lapis = (isi) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><g transform="translate(${AX} 0)">${isi}</g></svg>`;
const dua = (g) => `<g>${g}</g><g transform="scale(-1 1)">${g}</g>`;

/** Kerah pelaut lebar dengan dua garis, bintang di sudutnya, dan pita besar di dada. */
const pelaut = (kerah, strip, simpul, tepi) => ({
  kain: kain('#fdfcfb', '', '', kerah),
  atas: lapis(`${dua(`<path d="M33 352Q62 358 100 380Q106 398 101 424Q58 446 0 486V452Q34 412 33 352Z" fill="${kerah}" stroke="${tepi}" stroke-width="1.6" stroke-linejoin="round"/><path d="M39 360Q43 412 2 459L12 469Q56 418 46 362Z" fill="#fff" opacity=".12"/><path d="M95 386Q99 400 94 419Q54 439 4 473M88 388Q91 400 87 414Q50 432 7 460" fill="none" stroke="${strip}" stroke-width="2.6" stroke-linejoin="round"/><path d="M77 389l2.4 5l5.500 .7l-4 3.800l1 5.500l-4.900 -2.700l-4.900 2.700l1 -5.500l-4 -3.800l5.500 -.7Z" fill="${strip}"/>`)}${pita(0, 484, 1.02, simpul, tepi)}`),
});

/** Cheongsam pendek: kerah tegak, bukaan miring berkancing simpul, dan ranting bunga aprikot. */
const cheongsam = (dasar, benang, tepi) => {
  const teduh = 'rgba(60,30,60,.13)';
  const simpul = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})" stroke-linecap="round" fill="none"><path d="M-12 0C-16 -6 -21 -3 -17 0C-21 3 -16 6 -12 0H12C16 -6 21 -3 17 0C21 3 16 6 12 0" stroke="${tepi}" stroke-width="4.600"/><path d="M-12 0C-16 -6 -21 -3 -17 0C-21 3 -16 6 -12 0H12C16 -6 21 -3 17 0C21 3 16 6 12 0" stroke="${benang}" stroke-width="2.800"/><circle r="3.400" fill="${benang}" stroke="${tepi}" stroke-width="1"/></g>`;
  const T = [[-66, 692, 1], [-50, 676, 1.5], [-22, 694, 1.05], [2, 668, 1.35], [-66, 640, 1], [-34, 646, 0.85]];
  return {
    kain: kain(dasar, '', '', benang),
    atas: lapis(`<path d="M-62 369Q-40 361 -34 356H34Q40 361 64 370Q56 414 0 424Q-56 414 -64 370Z" fill="${dasar}"/><path d="M-36 366Q0 388 36 366L40 374Q0 402 -40 374Z" fill="${teduh}"/>
<path d="M-33 341Q0 358 33 341L38 367Q0 387 -38 367Z" fill="${dasar}" stroke="${tepi}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-32 345Q0 362 32 345M-37 363Q0 383 37 363" fill="none" stroke="${benang}" stroke-width="2.200"/><path d="M0 354V377" stroke="${tepi}" stroke-width="1.200"/>
<path d="M0 379C6 412 44 424 93 452" fill="none" stroke="${tepi}" stroke-width="5.400"/><path d="M0 379C6 412 44 424 93 452" fill="none" stroke="${benang}" stroke-width="3.200"/>
${simpul(0, 367, 0)}${simpul(20, 412, 55)}${simpul(62, 435, 62)}
<path d="M-66 692C-62 688 -56 684 -50 676C-36 690 -28 694 -22 694C-10 684 -4 676 2 668M-50 676C-60 660 -64 650 -66 640M-50 676C-42 664 -38 654 -34 646" fill="none" stroke="${tepi}" stroke-width="2" stroke-linecap="round" opacity=".75"/>${T.map(([x, y, k], i) => bunga(x, y, k, i * 31, benang)).join('')}${bunga(-52, 440, 1.15, 12, benang)}${bunga(-66, 458, 0.75, 40, benang)}`),
  };
};

const KAOS = {
  garis: { pink: garis('#fff7f8', '#f3a5bd'), 'biru-muda': garis('#f8fbff', '#97c0ea'), lavender: garis('#fbf8ff', '#bda6e6') },
  hati: { putih: hati('#fdfbfb', '#ee7f9d', '#f3a5bd'), pink: hati('#f9cad8', '#fffafa', '#fff4f6'), lavender: hati('#d9cbf3', '#fffafa', '#fbf8ff') },
  stroberi: { putih: stroberi('#fffaf5', '#ec7f90'), pink: stroberi('#fcdbe3', '#fff6f7'), kuning: stroberi('#fcefc0', '#fffaf0') },
};

/** Nama berkas → warna → { kain, atas }. */
const ATASAN = {
  'atasan-pelaut': { navy: pelaut('#46588f', '#fffaf0', '#e8788f', '#2b2f4a'), pink: pelaut('#f3a9bd', '#fffafa', '#e8788f', '#5d3448'), lavender: pelaut('#b7a4e2', '#fffaff', '#f3a5bd', '#443660') },
  'cheongsam-aprikot': { pink: cheongsam('#f7bfcd', '#fff3ee', '#6b3a4c'), mint: cheongsam('#b5e3d4', '#fff6ee', '#3f5a55'), merah: cheongsam('#b84a58', '#f6d59a', '#4d1f2b') },
  ...Object.fromEntries(Object.entries(KAOS).map(([motif, warna]) => [`kaos-${motif}`, Object.fromEntries(Object.entries(warna).map(([id, svg]) => [id, { kain: svg }]))])),
};

const rgba = (x) => sharp(x).ensureAlpha().raw().toBuffer();
const polos = await rgba(resolve(SRC, 'top_kaos-hitam-putih.png'));
for (const [berkas, warna] of Object.entries(ATASAN)) {
  for (const [i, [id, { kain: svg, atas }]] of Object.entries(warna).entries()) {
    const m = await rgba(Buffer.from(svg));
    const out = Buffer.from(polos);
    for (let p = 0; p < out.length; p += 4) {
      if (!out[p + 3]) continue;
      const v = Math.min(1.03, (out[p] * 0.299 + out[p + 1] * 0.587 + out[p + 2] * 0.114) / TERANG);
      for (let k = 0; k < 3; k++) out[p + k] = Math.min(255, Math.round(m[p + k] * v));
    }
    const nama = `top_${berkas}${i ? `-${id}` : ''}`;
    await sharp(out, { raw: { width: W, height: H, channels: 4 } }).composite(atas ? [{ input: Buffer.from(atas) }] : []).png({ compressionLevel: 9 }).toFile(resolve(SRC, `${nama}.png`));
    console.log(nama);
  }
}
