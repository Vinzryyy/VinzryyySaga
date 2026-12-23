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
 * `garis` redraws an outline (polylines) where a cut made a new edge.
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
  {
    // Tudung hoodie kucing: bagian dalamnya, supaya wajah dan rambut Eli di dalam tudung kelihatan.
    files: ['top_hoodie-kucing'],
    polys: [[[581.7, 367.5], [567.7, 363.2], [557.6, 358.9], [518.2, 354.6], [511.2, 350.3], [508.8, 346.1], [505.7, 341.8], [503.0, 337.5], [497.9, 333.2], [487.0, 328.9], [482.0, 324.6], [479.6, 320.3], [476.5, 316.1], [473.4, 311.8], [468.3, 307.5], [465.2, 303.6], [463.6, 299.3], [463.6, 295.0], [464.4, 290.7], [464.8, 286.4], [465.6, 282.2], [466.4, 277.9], [467.9, 273.6], [469.5, 269.3], [470.6, 265.0], [471.4, 260.7], [472.2, 256.4], [473.8, 252.1], [474.9, 247.9], [475.7, 243.6], [476.5, 239.7], [478.1, 235.4], [479.2, 231.1], [480.8, 226.8], [482.0, 222.5], [482.7, 218.2], [483.1, 214.0], [483.9, 209.7], [485.5, 205.4], [486.6, 201.1], [488.2, 196.8], [489.7, 192.5], [491.3, 188.2], [493.3, 183.9], [496.0, 179.7], [499.1, 175.8], [502.2, 171.5], [506.1, 167.2], [509.2, 162.9], [513.1, 158.6], [517.4, 154.3], [522.5, 150.0], [527.5, 145.8], [531.8, 141.5], [538.1, 137.2], [543.1, 132.9], [548.2, 128.6], [554.0, 124.3], [561.5, 120.0], [571.2, 116.1], [593.4, 116.1], [604.0, 120.0], [611.4, 124.3], [617.2, 128.6], [622.3, 132.9], [627.3, 137.2], [634.0, 141.5], [637.9, 145.8], [642.9, 150.0], [648.0, 154.3], [652.3, 158.6], [656.2, 162.9], [659.3, 167.2], [662.8, 171.5], [666.3, 175.8], [669.4, 179.7], [672.2, 183.9], [674.1, 188.2], [675.7, 192.5], [677.2, 196.8], [678.8, 201.1], [680.0, 205.4], [681.1, 209.7], [682.3, 214.0], [682.7, 218.2], [683.5, 222.5], [684.6, 226.8], [685.8, 231.1], [687.4, 235.4], [688.5, 239.7], [689.7, 243.6], [690.5, 247.9], [691.6, 252.1], [693.2, 256.4], [693.6, 260.7], [694.8, 265.0], [695.9, 269.3], [697.1, 273.6], [699.1, 277.9], [699.8, 282.2], [700.6, 286.4], [701.0, 290.7], [701.8, 295.0], [701.4, 299.3], [700.2, 303.6], [696.7, 307.5], [692.0, 311.8], [688.5, 316.1], [685.8, 320.3], [683.5, 324.6], [678.4, 328.9], [667.5, 333.2], [662.4, 337.5], [659.3, 341.8], [656.6, 346.1], [654.2, 350.3], [647.6, 354.6], [608.2, 358.9], [597.7, 363.2], [583.7, 367.5]], [[414.2, 329], [415.6, 345], [416.4, 358], [416.4, 364.6], [423.5, 367.8], [432.5, 372.8], [440, 379], [434, 381.6], [428, 389.5], [422.6, 401], [418.6, 412], [414.4, 420], [409.4, 432], [403.4, 446], [399.8, 458], [399, 480], [398.4, 498.4], [360, 480], [360, 330], [400, 318]], [[750.5, 329], [749.1, 345], [748.3, 358], [748.3, 364.6], [741.2, 367.8], [732.2, 372.8], [724.7, 379], [730.7, 381.6], [736.7, 389.5], [742.1, 401], [746.1, 412], [750.3, 420], [755.3, 432], [761.3, 446], [764.9, 458], [765.7, 480], [766.3, 498.4], [804.7, 480], [804.7, 330], [764.7, 318]]],
    // Kain samping tudung (menjuntai sampai dada untuk menutupi rambut) ikut dibuang, jadi tudungnya
    // berhenti di bahu dan rambut Eli terurai di belakangnya; tepi barunya digaris lagi.
    garis: [[[414.8, 326], [415.8, 345], [417, 361]], [[424, 399], [419.6, 411], [415.6, 420.5]], [[749.9, 326], [748.9, 345], [747.7, 361]], [[740.7, 399], [745.1, 411], [749.1, 420.5]]],
  },
  {
    // Gaun kotak navy: bagian dalam kerah belakang, di antara kedua tepi kerah depan.
    files: ['dress_kotak-navy'],
    polys: [[[551, 333], [614, 333], [614.8, 347], [610.6, 353.6], [604.4, 359.8], [596.4, 365.8], [588.6, 369.6], [582.3, 370.4], [576, 369.6], [568.2, 365.8], [560.2, 359.8], [554, 353.6], [549.8, 347]]],
  },
  {
    // Gaun halter hitam: bagian dalam kerah dan tepi belakangnya di depan leher.
    files: ['dress_halter-hitam'],
    polys: [[[578.2, 384.6], [575.5, 382.3], [573.1, 380.0], [571.2, 378.0], [568.9, 375.7], [567.3, 373.7], [565.0, 371.4], [563.4, 369.4], [561.5, 367.1], [559.9, 365.2], [557.9, 362.8], [556.8, 360.9], [555.2, 358.5], [554.0, 356.6], [552.1, 354.2], [550.9, 352.3], [550.5, 350.0], [550.5, 342], [615.8, 342], [614.9, 350.0], [614.9, 352.3], [613.3, 354.2], [611.8, 356.6], [610.6, 358.5], [609.0, 360.9], [607.5, 362.8], [605.9, 365.2], [604.4, 367.1], [602.4, 369.4], [600.8, 371.4], [598.5, 373.7], [596.9, 375.7], [594.6, 378.0], [592.7, 380.0], [590.3, 382.3], [587.6, 384.6]]],
  },
  {
    // Kargo pendek hitam: bagian dalam pinggang belakang, supaya perut Eli yang kelihatan.
    files: ['bottom_kargo-pendek-hitam'],
    polys: [[[486, 664], [679, 664], [680, 675], [658.9, 693.5], [635.7, 702.6], [607.8, 706.8], [580, 707.6], [552.1, 706], [528.9, 701.3], [505.7, 692], [485, 675]]],
  },
  {
    // Bagian belakang rok yang tergambar menjuntai di bawah tepi depannya, dengan lipatan di dalamnya.
    files: ['dress_renda-putih'],
    polys: [[[262, 1390.6], [275, 1391.3], [283, 1390.9], [300, 1391.9], [318, 1391.9], [323, 1389.7], [328, 1387.6], [340, 1389.5], [360, 1393.7], [378, 1397.3], [395, 1400.3], [415, 1401.7], [432, 1402.5], [437, 1403.3], [466, 1393.9], [490, 1391.3], [515, 1389.9], [565, 1391.3], [599.7, 1391.3], [649.7, 1389.9], [674.7, 1391.3], [698.7, 1393.9], [727.7, 1403.3], [732.7, 1402.5], [749.7, 1401.7], [769.7, 1400.3], [786.7, 1397.3], [804.7, 1393.7], [824.7, 1389.5], [836.7, 1387.6], [841.7, 1389.7], [846.7, 1391.9], [864.7, 1391.9], [881.7, 1390.9], [889.7, 1391.3], [902.7, 1390.6], [902.7, 1470], [262, 1470]]],
    garis: [[[436.5, 1402.2], [450, 1398.4], [466.5, 1392.8]], [[728.2, 1402.2], [714.7, 1398.4], [698.2, 1392.8]]],
  },
  {
    // Sisi dalam bagian belakang di bawah karet pinggang, dan di kedua ujung lengan.
    files: ['top_sweater-rajut-krem'],
    polys: [[[439.6, 771], [443, 768.1], [460, 765.7], [478, 762.7], [500, 761.3], [520, 758.9], [545, 755.9], [565, 755.3], [582.3, 753.7], [582.4, 753.7], [599.7, 755.3], [619.7, 755.9], [644.7, 758.9], [664.7, 761.3], [686.7, 762.7], [704.7, 765.7], [721.7, 768.1], [725.1, 771], [725.7, 795], [439, 795]], [[348, 814], [355, 815.3], [359, 816.5], [367, 816.3], [375, 813.7], [382, 819.9], [391, 827.3], [398, 833.3], [404, 834], [404, 844], [348, 844]], [[816.7, 814], [809.7, 815.3], [805.7, 816.5], [797.7, 816.3], [789.7, 813.7], [782.7, 819.9], [773.7, 827.3], [766.7, 833.3], [760.7, 834], [760.7, 844], [816.7, 844]]],
    garis: [[[439.4, 768], [439.4, 772], [438.6, 781]], [[439.4, 770.6], [443, 766.8]], [[351, 813.4], [355, 814.2]], [[398, 832.2], [402, 831.6]], [[725.3, 768], [725.3, 772], [726.1, 781]], [[725.3, 770.6], [721.7, 766.8]], [[813.7, 813.4], [809.7, 814.2]], [[766.7, 832.2], [762.7, 831.6]]],
  },
  {
    // Sisi dalam kedua lubang kaki.
    files: ['bottom_celana-pendek-putih'],
    polys: [[[364, 1008], [380, 1008.5], [393, 1007.5], [405, 1006.5], [420, 1006.5], [440, 1008.5], [470, 1010.1], [500, 1012.1], [530, 1014.5], [555, 1016.5], [565, 1018.5], [571, 1021.5], [580, 1022.5], [580, 1050], [364, 1050]], [[800.7, 1008], [784.7, 1008.5], [771.7, 1007.5], [759.7, 1006.5], [744.7, 1006.5], [724.7, 1008.5], [694.7, 1010.1], [664.7, 1012.1], [634.7, 1014.5], [609.7, 1016.5], [599.7, 1018.5], [593.7, 1021.5], [584.7, 1022.5], [584.7, 1050], [800.7, 1050]]],
    garis: [[[371.2, 1006.5], [380, 1007]], [[570.5, 1019.8], [575.8, 1021]], [[793.5, 1006.5], [784.7, 1007]], [[594.2, 1019.8], [588.9, 1021]]],
  },
];

const rgba = async (file) => {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`${file}: ${info.width}×${info.height}, expected base_body's ${W}×${H}`);
  return data;
};

/** Coverage of the polygons per pixel, 0..1, anti-aliased. */
const svgGaris = (garis) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><g fill="none" stroke="#3b3b40" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${garis.map((g) => `<polyline points="${g.join(' ')}"/>`).join('')}</g></svg>`);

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
const alreadyCut = (garment, m, fill, tinta) => {
  for (let i = 0; i < W * H; i++) {
    if (m[i] < 1 || tinta?.[i * 4 + 3]) continue; // garis baru memang ada isinya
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
for (const { files, polys, fill: fillFile, garis } of CUTS) {
  const m = await coverage(polys);
  const fill = fillFile ? await rgba(resolve(SRC, `${fillFile}.png`)) : null;
  const tinta = garis && await sharp(svgGaris(garis)).ensureAlpha().raw().toBuffer();
  for (const name of files) {
    const path = resolve(SRC, `${name}.png`);
    if (!existsSync(path)) throw new Error(`missing ${path}`);
    const garment = await rgba(path);
    if (alreadyCut(garment, m, fill, tinta)) {
      console.log(`${name}.png`.padEnd(44), 'already done');
      continue;
    }
    const hasil = sharp(cut(garment, m, fill), { raw: { width: W, height: H, channels: 4 } });
    if (garis) hasil.composite([{ input: svgGaris(garis) }]);
    await hasil.png({ compressionLevel: 9 }).toFile(path);
    console.log(`${name}.png`.padEnd(44), fillFile ? `cut, ${fillFile} put in` : 'cut');
    changed++;
  }
}
// Eli untuk baju bertudung: base_body tanpa ujung rambut yang keluar di samping lengan, di bawah tepi tudung.
{
  const kiri = [[340, 322], [418, 322], [422, 364], [430, 368], [446, 382], [434, 392], [424, 414], [416, 432], [406, 460], [405, 500], [340, 500]];
  const kanan = kiri.map(([x, y]) => [1164.7 - x, y]);
  const tanpaRambut = cut(await rgba(resolve(SRC, 'base_body.png')), await coverage([kiri, kanan]), null);
  await sharp(tanpaRambut, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(resolve(SRC, 'base_body-tudung.png'));
  // Lengan panjang: hanya ikal di ujung rambut yang dibuang; di samping lengan ia tampak seperti coretan lepas.
  const ikal = [[380, 472], [412, 472], [412, 496], [380, 496]];
  const tanpaIkal = cut(await rgba(resolve(SRC, 'base_body.png')), await coverage([ikal, ikal.map(([x, y]) => [1164.7 - x, y])]), null);
  await sharp(tanpaIkal, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(resolve(SRC, 'base_body-lengan.png'));
  console.log('base_body-tudung.png'.padEnd(44), 'written from base_body');
}

console.log(changed ? `${changed} file(s) changed; now run npm run build-lemari` : 'nothing to do');
