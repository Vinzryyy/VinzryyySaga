#!/usr/bin/env node
/**
 * Baju tradisional Indonesia, digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/nusantara.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Baju Bodo, Baju Kurung Minang, Kebaya Bali, Kebaya Encim, Baju Dayak, Kebaya
 * Ulos, Busana Aceh, serta Suntiang, Bunga Kamboja, dan Ikat Kepala Dayak.
 * Terinspirasi busana daerahnya, bukan salinan satu busana adat tertentu.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cermin, datar, denganPola, luas, rok, svg, titik } from './gaun.mjs';
import { bunga, rimpel } from './hiasan.mjs';
import { bidang, cat, garis, lengan, lewat, lipat, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const EMAS = '#e6bd5f';
const EMAS_TUA = '#a87a34';
const PUTIH = '#fffaf2';
const BULAT = 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383';
const lancip = (y) => `Q-84 362 -50 352Q-34 400 0 ${y}Q34 400 50 352Q84 362 112 383`;
const SEMPIT = { ATAS: 640, BAWAH: 1512, LEBAR: [[628, 92], [694, 124], [780, 154], [850, 167], [920, 168], [1010, 162], [1100, 154], [1190, 146], [1280, 142], [1400, 138], [1540, 136]] };

const isi = (c, d, id, dalam = '', w = 1.7) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#${id})">${dalam}</g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="${w}" stroke-linejoin="round"/>`;
/** Atasan setangkup; `bawah` = lengkung keliman ke tengah. */
const atasan = (sisi, leher, bawah = 10) => { const [u, y] = sisi.at(-1); return `${lewat(sisi)}Q0 ${y + bawah * 2} ${-u} ${y}${lewat(sisi.slice(0, -1).reverse().map(([a, b]) => [-a, b]), 'L')}${leher}Z`; };
const teduhSisi = (c, sisi) => `<path d="${[1, -1].map((k) => `${lewat(sisi.map(([u, y]) => [k * (u - 17), y]))}L${k * 260} ${sisi.at(-1)[1] + 60}V380Z`).join('')}" fill="${c.teduh}"/>`;
const lipatan = (c, y1, y2, s = 1) => `<path d="${[-1, 1].map((k) => lipat(k * 74, y1, k * 100, (y1 + y2) / 2, k * 112, y2, 10 * k * s) + lipat(k * 34, y1 + 10, k * 46, (y1 + y2) / 2, k * 50, y2, 8 * k * s)).join('')}" fill="${c.teduh}"/>`;
const butir = (x, y, r, w = EMAS, g = EMAS_TUA) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${w}" stroke="${g}" stroke-width="1"/>`;
/** Kalung melengkung dari (−w, y) turun `dl`. */
const kalung = (y, dl, w, k, r = 3.4, warna = EMAS) => Array.from({ length: k + 1 }, (_, i) => { const u = -w + (2 * w * i) / k; return butir(u, y + dl * (1 - (u / w) ** 2), r, warna); }).join('');
const belah = (x, y, a, b, w, g = 'none') => `<path d="M${n(x)} ${n(y - b)}L${n(x + a)} ${n(y)}L${n(x)} ${n(y + b)}L${n(x - a)} ${n(y)}Z" fill="${w}" stroke="${g}" stroke-width="1"/>`;
const mekar = (x, y, s, w = EMAS) => `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" d="M0 -8Q3 -3 8 0Q3 3 0 8Q-3 3 -8 0Q-3 -3 0 -8Z" fill="${w}"/>`;
const lurus = (v, w, t) => `<path d="${lewat(datar(v, -1.05, 1.05))}" stroke="${w}" stroke-width="${t}" fill="none"/>`;
const tumpal = (y1, y2, w, g, jarak = 26) => { let d = ''; for (let i = -7; i <= 7; i++) d += `M${i * jarak - jarak / 2} ${y2}L${i * jarak} ${y1}L${i * jarak + jarak / 2} ${y2}`; return `<path d="${d}" fill="${w}" stroke="${g}" stroke-width="1.400"/>`; };
const wiru = (c, x = 10) => `<path d="M${x} 640Q${x - 5} 1160 ${x + 2} 1524L${x + 18} 1524Q${x + 14} 1160 ${x + 16} 640Z" fill="${c.garis}" opacity=".12"/><path d="M${x} 640Q${x - 5} 1160 ${x + 2} 1524" stroke="${c.garis}" stroke-width="1.400" fill="none" opacity=".8"/>`;
const kisi = (y1, y2, dx, dy, f) => { let o = ''; for (let r = 0, y = y1; y <= y2; y += dy, r++) for (let u = -210 + (r % 2) * (dx / 2); u <= 210; u += dx) o += f(u, y, r); return o; };
const kainSongket = (b, w = EMAS) => rok(b, { isi: `${kisi(660, 1400, 44, 38, (u, y) => belah(u, y, 13, 15, 'none', w) + belah(u, y, 5, 6, w))}<path d="${luas(0.86, 1.05)}" fill="${b.dalam}"/>${lurus(0.862, w, 4)}${lurus(0.885, w, 1.6)}${tumpal(1440, 1512, w, b.dalam)}` });
const lenganPanjang = (c, o) => cermin((k) => lengan({ longgar: 8, manset: 14, trim: c.terang, ...o }, c, `s${k}`));

/** Sulawesi Selatan: atasan kotak longgar berlengan pendek, sarung kotak-kotak. */
const bodo = ([hex, kain, garisK]) => denganPola(SEMPIT, () => {
  const c = cat(hex);
  const b = cat(kain);
  let kotak = '';
  for (let u = -190; u <= 190; u += 38) kotak += `<path d="M${u} 630V1530" stroke="${garisK}" stroke-width="9" opacity=".5"/><path d="M${u + 12} 630V1530" stroke="${EMAS}" stroke-width="2"/>`;
  for (let y = 770; y <= 1520; y += 42) kotak += `<path d="M-200 ${y}Q0 ${y + 14} 200 ${y}" stroke="${garisK}" stroke-width="9" opacity=".5" fill="none"/><path d="M-200 ${y + 12}Q0 ${y + 26} 200 ${y + 12}" stroke="${EMAS}" stroke-width="2" fill="none"/>`;
  const sisi = [[112, 383], [112, 440], [120, 520], [128, 600], [136, 680], [146, 768]];
  const L = 'M104 380C134 384 164 402 180 440Q196 496 200 588Q152 610 104 594C98 520 96 440 98 396Z';
  const tabur = [[-60, 470], [62, 470], [0, 520], [-84, 540], [84, 545], [-40, 590], [44, 596], [-96, 630], [98, 640], [0, 650], [-54, 690], [58, 696], [-108, 716], [112, 724], [6, 730]];
  return svg(`${rok(b, { isi: kotak })}${wiru(b)}
${isi(c, atasan(sisi, BULAT, 8), 'g', `${teduhSisi(c, sisi)}${lipatan(c, 560, 780)}${tabur.map(([x, y]) => mekar(x, y, 0.95)).join('')}<path d="M-160 754Q0 770 160 754" stroke="${EMAS}" stroke-width="8" fill="none"/>`)}
${cermin((k) => isi(c, L, `l${k}`, `<path d="M98 390L118 400Q114 500 122 610H90Z" fill="${c.teduh}"/><path d="${lipat(126, 398, 142, 480, 140, 596, 9)}${lipat(156, 420, 172, 500, 174, 596, 8)}" fill="${c.teduh}"/>${[[140, 440], [160, 500], [126, 510], [178, 545], [146, 560]].map(([x, y]) => mekar(x, y, 0.85)).join('')}<path d="M100 584Q152 599 202 577" stroke="${EMAS}" stroke-width="7" fill="none"/>`))}
<path d="M-48 354Q-34 384 0 396Q34 384 48 354" fill="none" stroke="${EMAS_TUA}" stroke-width="8"/><path d="M-48 354Q-34 384 0 396Q34 384 48 354" fill="none" stroke="${EMAS}" stroke-width="5.400"/>
${kalung(398, 48, 62, 15)}${kalung(402, 96, 74, 21, 3.8)}<path d="M0 494L17 514Q0 548 -17 514Z" fill="${EMAS}" stroke="${EMAS_TUA}" stroke-width="1.400"/>${butir(0, 515, 5, garisK)}
${cermin(() => [778, 789, 800, 811].map((y, i) => `<path d="M${176 + i * 4} ${y}Q${196 + i * 4} ${y + 11} ${213 + i * 3.500} ${y - 4}" stroke="${EMAS_TUA}" stroke-width="6.600" fill="none" stroke-linecap="round"/><path d="M${176 + i * 4} ${y}Q${196 + i * 4} ${y + 11} ${213 + i * 3.500} ${y - 4}" stroke="${EMAS}" stroke-width="4.400" fill="none" stroke-linecap="round"/>`).join(''))}`);
});

/** Minangkabau: baju kurung bertabur emas, songket, dan selendang di bahu. */
const minang = ([hex, kain]) => denganPola(SEMPIT, () => {
  const c = cat(hex);
  const b = cat(kain);
  const sisi = [[112, 383], [108, 440], [112, 520], [116, 600], [132, 694], [152, 780], [168, 870], [172, 960], [172, 1030]];
  const D = atasan(sisi, lancip(440), 8);
  const sel = 'M-112 383Q-84 362 -62 355C-40 470 60 620 196 760L176 860C40 740 -84 560 -112 383Z';
  let anyam = '';
  for (let i = 0; i < 15; i++) { const t = i / 14; const x = -84 + 262 * t; const y = 392 + 410 * t ** 0.92; anyam += belah(x, y, 11, 13, EMAS, EMAS_TUA) + belah(x, y, 4, 5, b.dasar); }
  return svg(`${kainSongket(b)}${isi(c, D, 'g', `${teduhSisi(c, sisi)}${lipatan(c, 640, 1040, 1.3)}${kisi(430, 970, 62, 46, (u, y) => mekar(u, y, 1.05))}<path d="M-190 1008Q0 1024 190 1008" stroke="${EMAS}" stroke-width="26" fill="none"/>${Array.from({ length: 19 }, (_, i) => { const u = -171 + i * 19; return belah(u, 1016 - (u / 190) ** 2 * 8, 6, 8, c.dasar); }).join('')}`)}
<path d="M-50 352Q-34 400 0 440Q34 400 50 352" fill="none" stroke="${EMAS_TUA}" stroke-width="11"/><path d="M-50 352Q-34 400 0 440Q34 400 50 352" fill="none" stroke="${EMAS}" stroke-width="8"/>${kalung(420, 60, 58, 15, 4)}${kalung(424, 104, 66, 19, 4.4)}
<clipPath id="ds"><path d="${D}"/></clipPath><g clip-path="url(#ds)">${isi(b, sel, 'sl', `${anyam}<path d="M-102 380C-74 556 48 732 182 846M-70 360C-44 470 58 624 196 772" stroke="${EMAS}" stroke-width="4" fill="none"/>`)}</g>
${lenganPanjang(c, { longgar: 14, manset: 30, trim: EMAS, lenganHias: () => [[132, 430], [150, 480], [126, 520], [154, 560], [140, 610], [166, 650], [168, 710], [198, 720]].map(([x, y]) => mekar(x, y, 1)).join('') })}`);
});

/** Bali: kebaya renda pendek, selendang di pinggang, kamen endek. */
const bali = ([hex, kain, sel]) => denganPola(SEMPIT, () => {
  const c = cat(hex);
  const b = cat(kain);
  const s = cat(sel);
  const terang = ubah(kain, 0.6);
  const endek = kisi(760, 1420, 48, 46, (u, y) => `<path d="M${u - 20} ${y}L${u - 10} ${y - 9}L${u} ${y - 18}L${u + 10} ${y - 9}L${u + 20} ${y}L${u + 10} ${y + 9}L${u} ${y + 18}L${u - 10} ${y + 9}Z" fill="none" stroke="${terang}" stroke-width="3" stroke-dasharray="5 1.500"/>${belah(u, y, 7, 7, EMAS)}`);
  const sisi = [[112, 383], [106, 440], [107, 500], [105, 556], [96, 604], [100, 640], [128, 700], [150, 764]];
  const kembang = [[-72, 420], [76, 430], [-48, 470], [50, 476], [-78, 520], [80, 530], [-30, 540], [34, 556], [-70, 580], [66, 590], [-60, 700], [70, 706], [-104, 730], [110, 736], [-20, 730], [28, 740]];
  const rd = { dasar: ubah(hex, 0.55), teduh: ubah(hex, 0.15), garis: c.garis };
  return svg(`${rok(b, { isi: `${endek}<path d="${luas(0.93, 1.05)}" fill="${b.dalam}"/>${lurus(0.93, EMAS, 4)}${lurus(0.955, EMAS, 1.6)}` })}<path d="M-60 700Q30 1060 92 1512L128 1512Q70 1040 -20 700Z" fill="${b.dalam}" opacity=".32"/><path d="M-20 700Q70 1040 128 1514" stroke="${EMAS}" stroke-width="3.400" fill="none"/>
${isi(c, atasan(sisi, lancip(436), 8), 'g', `${teduhSisi(c, sisi)}${lipatan(c, 660, 780)}${kembang.map(([x, y], i) => bunga(x, y, 1.7, i * 35, ubah(hex, 0.6), ubah(hex, -0.25))).join('')}`)}${rimpel([[-150, 764], [-80, 774], [0, 778], [80, 774], [150, 764]], -8, 24, rd)}${garis('M0 436V772', c, 1.2)}
${cermin(() => `<path d="M50 352Q34 400 0 436" fill="none" stroke="${c.garis}" stroke-width="10"/><path d="M50 352Q34 400 0 436" fill="none" stroke="${ubah(hex, 0.55)}" stroke-width="7.400"/>`)}${[448, 498, 548].map((y) => butir(0, y, 5)).join('')}
${lenganPanjang(c, { manset: 14, trim: ubah(hex, 0.55), lenganHias: () => [[126, 424], [142, 480], [122, 530], [150, 574], [142, 630], [170, 682], [190, 738]].map(([x, y], i) => bunga(x, y, 1.6, i * 30, ubah(hex, 0.6), ubah(hex, -0.25))).join('') })}
${bidang('M-101 592Q0 616 101 592L108 660Q0 690 -108 660Z', s.dasar, s)}<path d="M-102 610Q0 634 102 610M-104 628Q0 654 104 628M-106 645Q0 672 106 645" stroke="${s.dalam}" stroke-width="1.800" fill="none"/><path d="M-101 597Q0 621 101 597M-108 655Q0 685 108 655" stroke="${EMAS}" stroke-width="3" fill="none"/>
${bidang('M58 634C76 690 84 770 78 850L42 856C50 776 48 700 44 640Z', s.dasar, s)}${bidang('M72 632C104 684 118 744 116 806L84 814C88 744 74 686 56 640Z', s.terang, s)}<path d="M78 840L42 846M116 796L85 804" stroke="${EMAS}" stroke-width="4"/>${bidang('M46 622Q62 610 78 622Q86 636 76 648Q60 656 46 646Q40 634 46 622Z', s.dasar, s)}`);
});

/** Betawi dan pesisir: kebaya putih berbordir warna, sarung buketan. */
const encim = ([hex, kain, a, b2]) => denganPola(SEMPIT, () => {
  const c = cat(hex);
  const b = cat(kain);
  const daun = '#6fa86c';
  const buket = (x, y, s, i) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})"><path d="M0 44C-4 20 -20 14 -27 4M0 44C4 20 18 18 25 8M0 44V-14" stroke="${daun}" stroke-width="3" fill="none"/><path d="M-4 32C-24 38 -34 28 -34 28C-20 18 -8 22 -4 32ZM4 30C24 38 36 26 36 26C22 16 8 20 4 30ZM-3 2C-16 0 -20 -12 -20 -12C-8 -14 -2 -8 -3 2ZM3 0C16 -2 20 -14 20 -14C8 -16 2 -10 3 0Z" fill="${daun}" stroke="${b.dalam}" stroke-width=".8"/>${bunga(0, -24, 2.3, i * 20, [a, PUTIH, b2][i % 3], EMAS)}${bunga(-28, 2, 1.6, 20, [PUTIH, b2, a][i % 3], EMAS)}${bunga(27, 6, 1.6, 50, [b2, a, PUTIH][i % 3], EMAS)}</g>`;
  const sisi = [[112, 383], [106, 440], [107, 500], [105, 556], [96, 604], [98, 636], [126, 694], [150, 764], [160, 800]];
  const D = `${lewat(sisi)}Q90 820 22 850Q8 858 0 876Q-8 858 -22 850Q-90 820 -160 800${lewat(sisi.slice(0, -1).reverse().map(([u, y]) => [-u, y]), 'L')}${lancip(470)}Z`;
  const rangkai = (T, s = 1.9) => T.map(([x, y], i) => `<path d="M${x - 11} ${y + 5}q-7 -9 2 -13q7 6 -2 13ZM${x + 11} ${y - 5}q7 9 -2 13q-7 -6 2 -13Z" fill="${daun}"/>${bunga(x, y, s, i * 37, i % 2 ? b2 : a, EMAS)}`).join('');
  return svg(`${rok(b, { isi: `${[[-112, 900], [-40, 960], [96, 930], [-100, 1060], [-34, 1130], [94, 1100], [-104, 1230], [-40, 1300], [90, 1270], [-96, 1400], [100, 1420]].map(([x, y], i) => buket(x, y, 0.95, i)).join('')}<path d="M10 780H62V1530H16Z" fill="${b.dalam}"/>${Array.from({ length: 21 }, (_, i) => `<path d="M10 ${800 + i * 36}L32 ${818 + i * 36}L10 ${836 + i * 36}ZM62 ${800 + i * 36}L40 ${818 + i * 36}L62 ${836 + i * 36}Z" fill="${i % 2 ? a : EMAS}"/>`).join('')}<path d="${luas(0.945, 1.05)}" fill="${b2}"/>${lurus(0.945, PUTIH, 3)}` })}
<path d="M-52 366Q0 480 52 366L58 640H-58Z" fill="${ubah(a, 0.55)}"/>${isi(c, D, 'g', `${teduhSisi(c, sisi)}${lipatan(c, 650, 830)}`)}
${rangkai([[-140, 786], [-112, 794], [-84, 803], [-56, 813], [-30, 828], [30, 828], [56, 813], [84, 803], [112, 794], [140, 786]])}${rangkai([[-22, 800], [22, 800], [-20, 762], [20, 762], [-19, 724], [19, 724], [-19, 686], [19, 686]], 1.6)}${cermin(() => rangkai([[56, 384], [45, 414], [31, 443]], 1.6))}${rangkai([[-19, 500], [19, 500], [-19, 542], [19, 542], [-19, 588], [19, 588], [-19, 636], [19, 636]], 1.5)}${garis('M0 470V872', c, 1.3)}
${[492, 560, 628].map((y) => butir(0, y, 5)).join('')}<path d="M0 497Q7 525 0 555M0 565Q7 594 0 623" stroke="${EMAS}" stroke-width="1.600" fill="none"/>
${lenganPanjang(c, { manset: 0, lenganHias: () => rangkai([[166, 752], [186, 746], [206, 738], [172, 776], [192, 770], [212, 762]], 1.6) })}`);
});

/** Kalimantan: rompi dan rok hitam dengan sulur manik. */
const dayak = ([hex, a, b2]) => {
  const c = cat(hex);
  const T = { ATAS: 676, BAWAH: 1086, LEBAR: [[660, 108], [694, 124], [733, 141], [795, 168], [850, 182], [930, 190], [1086, 198]] };
  return denganPola(T, () => {
    const sulur = (d, w, t = 7) => `<path d="${d}" stroke="${PUTIH}" stroke-width="${t + 4}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${w}" stroke-width="${t}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="#fff" stroke-width="1.400" stroke-dasharray="1 5" fill="none" opacity=".75" stroke-linecap="round"/>`;
    const sisi = [[112, 383], [100, 430], [104, 500], [102, 560], [92, 620], [104, 660], [118, 704]];
    const D = atasan(sisi, lancip(446), 8);
    const pinggir = Array.from({ length: 23 }, (_, i) => { const u = -121 + i * 11; return belah(u, 697 + 6 * (1 - (u / 120) ** 2), 5, 7, [a, b2, PUTIH][i % 3]); }).join('');
    const bawah = datar(0.9, -1, 1, 30).map(([x, y], i) => belah(x, y, 6, 9, [a, b2, PUTIH][i % 3])).join('');
    const rumbai = datar(1, -0.985, 0.985, 40).map(([x, y], i) => `<path d="M${n(x)} ${n(y)}V${n(y + 24)}" stroke="${[a, b2, PUTIH][i % 3]}" stroke-width="3.400"/>${butir(x, y + 27, 3.4, [b2, PUTIH, a][i % 3], c.garis)}`).join('');
    return svg(`${rumbai}${rok(c, { isi: `${lurus(0.82, a, 5)}${lurus(0.98, b2, 6)}${bawah}` })}${cermin(() => sulur('M12 960C12 890 40 850 78 862C108 874 104 916 76 916C58 914 58 892 74 892', a) + sulur('M22 962C60 962 80 940 118 938C156 938 164 976 138 984C120 986 116 966 130 962', b2) + sulur('M100 846C108 806 138 800 146 822C150 838 134 844 128 834', PUTIH, 4))}${sulur('M0 984V820M0 850L-14 834M0 850L14 834', b2, 6)}${belah(0, 806, 12, 16, a, PUTIH)}
${isi(c, D, 'g', `${teduhSisi(c, sisi)}${pinggir}<path d="M-130 680Q0 698 130 680" stroke="${b2}" stroke-width="4" fill="none"/>`)}
${cermin(() => sulur('M14 650C14 590 34 556 62 560C88 566 84 600 62 598C48 596 50 578 62 580', a) + sulur('M18 534C24 494 48 470 72 482C92 494 82 520 64 514C54 508 60 496 68 500', b2) + sulur('M84 412C70 420 66 438 78 446', PUTIH, 4))}${sulur('M0 656V500', b2, 6)}${belah(0, 484, 10, 14, a, PUTIH)}
<path d="M-50 352Q-34 400 0 446Q34 400 50 352" fill="none" stroke="${PUTIH}" stroke-width="13"/><path d="M-50 352Q-34 400 0 446Q34 400 50 352" fill="none" stroke="${a}" stroke-width="9"/><path d="M-50 352Q-34 400 0 446Q34 400 50 352" fill="none" stroke="${b2}" stroke-width="4" stroke-dasharray="6 6"/>
${cermin(() => `<path d="M112 383L100 430L104 500L103 540" stroke="${a}" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M112 383L100 430L104 500L103 540" stroke="${PUTIH}" stroke-width="2.400" stroke-dasharray="5 5" fill="none"/>`)}${kalung(410, 56, 60, 17, 4.2, b2)}${kalung(414, 90, 70, 21, 4.2, a)}`);
  });
};

/** Batak: kebaya polos dengan ulos di bahu dan di pinggang. */
const batak = ([hex, kain, a]) => denganPola(SEMPIT, () => {
  const c = cat(hex);
  const b = cat(kain);
  const pita = (v) => `${lurus(v, a, 26)}${lurus(v - 0.021, PUTIH, 2.6)}${lurus(v + 0.021, PUTIH, 2.6)}${datar(v, -1, 1, 18).map(([x, y]) => belah(x, y, 8, 9, PUTIH) + belah(x, y, 3.4, 4, b.dasar)).join('')}`;
  let lajur = '';
  for (let u = -180; u <= 180; u += 30) lajur += `<path d="M${u} 640V1530" stroke="${a}" stroke-width="5"/><path d="M${u + 7} 640V1530M${u - 7} 640V1530" stroke="${PUTIH}" stroke-width="1.300" stroke-dasharray="6 4"/>`;
  const sisi = [[112, 383], [106, 440], [107, 500], [105, 556], [96, 604], [98, 636], [126, 694], [152, 768]];
  const D = atasan(sisi, lancip(436), 10);
  // Ulos: tersampir di bahu kiri layar, jatuh lurus di depan.
  const U = 'M-116 392Q-92 362 -60 354C-52 470 -40 620 -46 850L-134 846C-128 700 -96 560 -116 392Z';
  const rumbai = Array.from({ length: 13 }, (_, i) => `<path d="M${-132 + i * 7} 846q${i % 2 ? 3 : -3} 16 0 34" stroke="${i % 3 ? a : PUTIH}" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('');
  const kerawang = [[74, 440], [84, 500], [60, 540], [82, 590], [40, 610], [70, 690], [108, 730], [30, 720], [-20, 560], [-14, 700]].map(([x, y]) => mekar(x, y, 1.1)).join('');
  return svg(`${datar(1, -0.98, 0.98, 34).map(([x, y], i) => `<path d="M${n(x)} ${n(y - 4)}V${n(y + 26)}" stroke="${i % 3 ? a : PUTIH}" stroke-width="3" stroke-linecap="round"/>`).join('')}${rok(b, { isi: `${lajur}<path d="${luas(0.8, 1.05)}" fill="${b.dasar}"/>${pita(0.84)}${pita(0.93)}` })}
${isi(c, D, 'g', `${teduhSisi(c, sisi)}${lipatan(c, 650, 800)}${kerawang}<path d="M-170 756Q0 780 170 756" stroke="${EMAS}" stroke-width="5" fill="none"/>`)}${garis('M0 436V776', c, 1.3)}${[456, 522, 588].map((y) => butir(0, y, 5.4)).join('')}
<path d="M-50 352Q-34 400 0 436Q34 400 50 352" fill="none" stroke="${EMAS_TUA}" stroke-width="8"/><path d="M-50 352Q-34 400 0 436Q34 400 50 352" fill="none" stroke="${EMAS}" stroke-width="5.400"/>
${lenganPanjang(c, { manset: 12, trim: EMAS, lenganHias: () => [[132, 440], [148, 520], [130, 580], [164, 650], [186, 720]].map(([x, y]) => mekar(x, y, 1.1)).join('') })}
${rumbai}${isi(b, U, 'u', `<path d="M-104 370C-84 540 -114 700 -120 846M-82 360C-70 540 -84 700 -90 850M-68 356C-54 540 -58 700 -62 850" stroke="${a}" stroke-width="7" fill="none"/><path d="M-94 364C-76 540 -98 700 -105 846M-75 358C-62 540 -70 700 -76 850" stroke="${PUTIH}" stroke-width="1.800" stroke-dasharray="7 4" fill="none"/>${[770, 815].map((y) => `<path d="M-140 ${y}H-40" stroke="${a}" stroke-width="24"/><path d="M-140 ${y - 14}H-40M-140 ${y + 14}H-40" stroke="${PUTIH}" stroke-width="2"/>${[-124, -106, -88, -70, -52].map((x) => belah(x, y, 7, 8, PUTIH)).join('')}`).join('')}`)}`);
});

/** Aceh: tunik berpinggang emas, songket sebatas lutut, celana panjang. */
const aceh = ([hex, kain, cel, emas = EMAS]) => {
  const c = cat(hex);
  const b = cat(kain);
  const l = cat(cel);
  const T = { ATAS: 640, BAWAH: 1060, LEBAR: [[628, 92], [694, 126], [780, 158], [850, 176], [930, 184], [1060, 186]] };
  return denganPola(T, () => {
    const LUAR = [[118, 900], [160, 1000], [156, 1100], [146, 1200], [138, 1300], [128, 1400], [118, 1500], [116, 1556]];
    const DALAM = [[34, 1556], [32, 1500], [28, 1400], [22, 1300], [16, 1200], [12, 1100], [8, 1000], [6, 900]];
    const kaki = (k) => isi(l, `${lewat(LUAR)}Q76 1566 34 1556${lewat(DALAM, 'L')}Z`, `k${k}`, `<path d="${lewat(DALAM.map(([u, y]) => [u + 16, y]))}L0 900V1570Z" fill="${l.teduh}"/><path d="${lipat(140, 1190, 100, 1220, 50, 1206, 9)}${lipat(130, 1360, 90, 1386, 44, 1374, 8)}" fill="${l.teduh}"/><path d="M20 1512Q76 1524 130 1512V1570H20Z" fill="${EMAS}"/>${[40, 58, 76, 94, 112].map((u) => belah(u, 1540, 7, 13, l.dasar)).join('')}<path d="M20 1500Q76 1512 130 1500" stroke="${EMAS}" stroke-width="3" fill="none"/>`);
    const sisi = [[112, 383], [106, 440], [107, 500], [104, 560], [96, 606], [98, 640], [128, 700], [156, 780], [170, 850]];
    const sulur = 'M20 470C54 462 74 484 60 502C48 514 34 502 44 494M22 560C56 552 80 572 66 592C54 604 38 592 48 584';
    return svg(`${cermin(kaki)}${rok(b, { isi: `${kisi(700, 960, 40, 34, (u, y) => belah(u, y, 12, 13, 'none', EMAS) + belah(u, y, 4.5, 5, EMAS))}<path d="${luas(0.86, 1.06)}" fill="${b.dalam}"/>${lurus(0.86, EMAS, 4)}${tumpal(1012, 1058, EMAS, b.dalam, 24)}` })}
${isi(c, atasan(sisi, BULAT, 8), 'g', `${teduhSisi(c, sisi)}${lipatan(c, 660, 870, 1.2)}<path d="M-190 832Q0 850 190 832" stroke="${emas}" stroke-width="16" fill="none"/><path d="M-12 390H12V860H-12Z" fill="${emas}"/><path d="M0 400V860" stroke="${c.dasar}" stroke-width="2"/>${[[-70, 730], [70, 730], [-120, 780], [120, 780], [-54, 790], [54, 790]].map(([x, y]) => mekar(x, y, 1.2, emas)).join('')}`)}
${cermin(() => `<path d="${sulur}" stroke="${emas}" stroke-width="4" fill="none" stroke-linecap="round"/>${mekar(78, 440, 1.2, emas)}${mekar(82, 540, 1.1, emas)}`)}
${bidang('M-48 354Q-34 384 0 396Q34 384 48 354L60 360Q50 398 0 416Q-50 398 -60 360Z', emas, c, 1.4)}
${bidang('M-101 604Q0 626 101 604L106 648Q0 674 -106 648Z', EMAS, { garis: EMAS_TUA }, 1.5)}${[-84, -64, -44, 44, 64, 84].map((u) => belah(u, 638 - (u / 100) ** 2 * 11, 7, 10, c.dasar, EMAS_TUA)).join('')}${bidang('M0 606L30 624L30 650L0 672L-30 650L-30 624Z', ubah(EMAS, 0.3), { garis: EMAS_TUA }, 1.5)}${bunga(0, 638, 3, 0, c.dasar, EMAS)}
${lenganPanjang(c, { manset: 26, trim: emas, lenganHias: () => [[134, 440], [146, 520], [132, 590], [166, 660], [184, 720]].map(([x, y]) => mekar(x, y, 1.1, emas)).join('') })}${kalung(420, 44, 52, 13, 4)}`);
  });
};

const kutub = (r, a, cy = 172) => [r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
const kuntum = (x, y, r, t, w, inti, g) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(t)})" stroke="${g}" stroke-width="1.200">${[0, 72, 144, 216, 288].map((q) => `<circle transform="rotate(${q})" cy="${n(-r * 0.58)}" r="${n(r * 0.46)}" fill="${w}"/>`).join('')}<circle r="${n(r * 0.32)}" fill="${inti}"/></g>`;
/** Suntiang: kipas bunga keemasan dari telinga ke telinga. */
const suntiang = ([w, a]) => {
  const c = { garis: ubah(w, -0.5) };
  const busur = (r, s, k, f) => Array.from({ length: k }, (_, i) => { const t = -s + (2 * s * i) / (k - 1); return f(...kutub(r, t), t, i); }).join('');
  const [x1, y1] = kutub(124, 82);
  const [x2, y2] = kutub(72, 62);
  return svg(`${busur(146, 78, 23, (x, y, t, i) => { const [p, q] = kutub(118, t); return `<path d="M${n(p)} ${n(q)}L${n(x)} ${n(y)}" stroke="${c.garis}" stroke-width="2.400"/>${i % 2 ? mekar(x, y, 1.1, w) : butir(x, y, 5, w, c.garis)}`; })}
<path d="M${n(-x1)} ${n(y1)}A124 124 0 0 1 ${n(x1)} ${n(y1)}Q100 160 ${n(x2)} ${n(y2)}A84 84 0 0 0 ${n(-x2)} ${n(y2)}Q-100 160 ${n(-x1)} ${n(y1)}Z" fill="${ubah(w, -0.3)}" stroke="${c.garis}" stroke-width="1.600" stroke-linejoin="round"/>
${busur(120, 78, 15, (x, y, t, i) => kuntum(x, y, 11.5, t, i % 2 ? ubah(w, 0.3) : w, a, c.garis))}${busur(101, 72, 13, (x, y, t) => kuntum(x, y, 9.5, t, a, ubah(w, 0.4), c.garis))}${busur(84, 62, 13, (x, y, t) => butir(x, y, 5.6, ubah(w, 0.35), c.garis))}
${cermin(() => [[100, 168, 5], [108, 164, 4], [92, 166, 4]].map(([x, y, k]) => Array.from({ length: k }, (_, i) => butir(x, y + i * 11, 3.6, i === k - 1 ? a : w, c.garis)).join('')).join(''))}`);
};
/** Deretan bunga kamboja dan daun emas di atas kepala. */
const kamboja = ([w, inti]) => svg(`${[-56, -42, -28, -14, 0, 14, 28, 42, 56].map((t) => { const [x, y] = kutub(112, t); return `<g transform="translate(${n(x)} ${n(y)}) rotate(${t})"><path d="M0 8Q-9 -8 0 ${t ? -24 : -32}Q9 -8 0 8Z" fill="${EMAS}" stroke="${EMAS_TUA}" stroke-width="1.300"/><path d="M0 4V-16" stroke="${EMAS_TUA}" stroke-width="1"/></g>`; }).join('')}${[-66, -44, -22, 0, 22, 44, 66].map((t) => { const [x, y] = kutub(97, t); return `<g transform="translate(${n(x)} ${n(y)}) rotate(${t}) scale(${t ? 0.9 : 1.1})">${[0, 72, 144, 216, 288].map((r) => `<path transform="rotate(${r})" d="M0 0C-10 -6 -9 -18 0 -19C8 -18 9 -7 0 0Z" fill="${w}" stroke="#a87a62" stroke-width="1.200"/><path transform="rotate(${r})" d="M0 -1C-4 -4 -4 -9 0 -11C4 -9 4 -4 0 -1Z" fill="${inti}"/>`).join('')}</g>`; }).join('')}`);
/** Ikat kepala manik dengan bulu. */
const ikatDayak = ([hex, a, b2]) => {
  const c = cat(hex);
  const bulu = [[-34, 0.9], [-17, 1], [0, 1.1], [17, 1], [34, 0.9]].map(([t, s]) => { const [x, y] = kutub(72, t * 0.9); return `<g transform="translate(${n(x)} ${n(y)}) rotate(${t}) scale(${s})"><path d="M0 14C-13 -8 -13 -50 0 -74C13 -50 13 -8 0 14Z" fill="${PUTIH}" stroke="#5a4a50" stroke-width="1.500"/><path d="M-9.500 -36Q0 -30 9.500 -36Q9 -52 0 -72Q-9 -52 -9.500 -36Z" fill="#4a4048"/><path d="M0 12V-66" stroke="#8a7a80" stroke-width="1.200"/></g>`; }).join('');
  const D = 'M-101 142Q-50 124 0 119Q50 124 101 142L102 172Q50 154 0 149Q-50 154 -102 172Z';
  return svg(`${bulu}${isi(c, D, 'i', `<path d="M-101 147Q-50 129 0 124Q50 129 101 147" stroke="${a}" stroke-width="4" fill="none"/><path d="M-102 167Q-50 149 0 144Q50 149 102 167" stroke="${b2}" stroke-width="4" fill="none"/>${Array.from({ length: 13 }, (_, i) => { const u = -96 + i * 16; return belah(u, 134 + (u / 101) ** 2 * 23, 6, 6.5, [a, PUTIH, b2][i % 3]); }).join('')}`)}${belah(0, 134, 13, 16, a, PUTIH)}${belah(0, 134, 5, 7, b2)}`);
};

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const NUSANTARA = {
  'dress_baju-bodo': [{ pink: ['#f28fae', '#7d3a5c', '#e06c8c'], 'hijau-tua': ['#4d9a74', '#7a3340', '#c4545c'], kuning: ['#f6cf5e', '#4c5a94', '#7f9ad6'], 'biru-muda': ['#86b8ec', '#443f78', '#8a6cc0'] }, bodo],
  'dress_kurung-minang': [{ merah: ['#b93444', '#6e2836'], navy: ['#3d4f8c', '#8a3040'], 'hijau-tua': ['#2f7358', '#7a3038'], hitam: ['#453f4b', '#a03540'] }, minang],
  'dress_kebaya-bali': [{ putih: ['#fdf7ee', '#b8503f', '#f0b83e'], kuning: ['#f8d76f', '#3f7a66', '#d9543f'], 'biru-muda': ['#94c0ee', '#4a4d8e', '#f2c14a'], pink: ['#f7a9bf', '#7a4a86', '#f2c14a'] }, bali],
  'dress_kebaya-encim': [{ putih: ['#fffaf2', '#3f8fa6', '#ee6f86', '#f29a4a'], pink: ['#fbcbd6', '#5a9a7c', '#e2557a', '#f4b04e'], 'biru-muda': ['#c6dff6', '#d9657a', '#5a84d0', '#f29ab0'], kuning: ['#fbe59c', '#6a74bc', '#ee7a5a', '#f2a0b4'] }, encim],
  'dress_baju-dayak': [{ hitam: ['#403a45', '#e2504a', '#f4c542'], merah: ['#a8323c', '#f4c542', '#5aa9a0'], navy: ['#38487e', '#f08a3e', '#6cc0d8'] }, dayak],
  'dress_kebaya-ulos': [{ merah: ['#c23c4a', '#43353d', '#c9414c'], navy: ['#435594', '#4a2f38', '#cf4a50'], putih: ['#fbf2e4', '#5a2a34', '#d0504e'], hitam: ['#494350', '#7a2734', '#e06a58'] }, batak],
  'dress_busana-aceh': [{ hitam: ['#453f4b', '#9c3442', '#5a5260'], kuning: ['#f3c64e', '#7a2f3c', '#443d49', '#a83645'], merah: ['#bb3646', '#3b3a56', '#443d49'], 'hijau-tua': ['#2f7a5c', '#7a2f3c', '#443d49'] }, aceh],
  'acc-head_suntiang': [{ kuning: ['#edc25c', '#c9414c'], pink: ['#efb7a0', '#d9587c'], abu: ['#cfcdd6', '#5a7ac0'] }, suntiang],
  'acc-head_bunga-kamboja': [{ putih: ['#fffaf2', '#f8c94c'], pink: ['#f9b6c8', '#f8d06a'], kuning: ['#fbe08a', '#f0944a'] }, kamboja],
  'acc-head_ikat-dayak': [{ hitam: ['#403a45', '#e2504a', '#f4c542'], merah: ['#a8323c', '#f4c542', '#5aa9a0'], navy: ['#38487e', '#f08a3e', '#6cc0d8'] }, ikatDayak],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(NUSANTARA)) Object.entries(warna).forEach(([w, x], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(x).replace('gaun.mjs; ubah', 'nusantara.mjs; ubah')));
console.log(`${Object.keys(NUSANTARA).length} barang nusantara di ${OUT}`);
