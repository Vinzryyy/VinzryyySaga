#!/usr/bin/env node
/**
 * Baju kantoran, digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/kantoran.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Kemeja, Blus Pita, Batik Jumat, Rompi, Blazer Panjang, Celana Bahan, Rok
 * Span Midi, dan Kartu Pegawai. Batiknya bunga renggang karangan sendiri.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cermin, svg } from './gaun.mjs';
import { pita } from './hiasan.mjs';
import { bidang, cat, garis, jahit, kancing, lengan, lewat, lipat, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const PUTIH = '#fffaf2';
const EMAS = '#e0b567';
const PERAK = '#d9d6de';
const isi = (c, d, id, dalam = '', w = 1.7) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#${id})">${dalam}</g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="${w}" stroke-linejoin="round"/>`;
const setangkup = (sisi, atas, dalam = 10) => { const [u, y] = sisi.at(-1); return `${lewat(sisi)}Q0 ${y + dalam * 2} ${-u} ${y}${lewat(sisi.slice(0, -1).reverse().map(([a, b]) => [-a, b]), 'L')}${atas}Z`; };
const teduhSisi = (c, sisi, t = 15) => `<path d="${[1, -1].map((k) => `${lewat(sisi.map(([u, y]) => [k * (u - t), y]))}L${k * 260} ${sisi.at(-1)[1] + 60}V380Z`).join('')}" fill="${c.teduh}"/>`;
const kerut = (c, w = c.teduh) => `<path d="${[-1, 1].map((k) => lipat(k * 104, 480, k * 82, 498, k * 58, 492, 7 * k) + lipat(k * 100, 610, k * 76, 638, k * 52, 642, 7 * k)).join('')}" fill="${w}"/>`;
const BADAN = [[112, 383], [106, 440], [107, 500], [105, 560], [101, 612], [110, 664], [120, 704], [126, 730]];
const lancip = (y) => `Q-84 362 -50 352Q-34 400 0 ${y}Q34 400 50 352Q84 362 112 383`;
/** Rusuk rajut tegak di pita y1–y2. */
const rusuk = (c, w, y1, y2, lengkung = 0, j = 7) => { let d = ''; for (let u = -w; u <= w; u += j) { const e = lengkung * (1 - (u / w) ** 2); d += `M${u} ${n(y1 + e)}V${n(y2 + e)}`; } return `<path d="${d}" stroke="${c.dalam}" stroke-width="1.500" opacity=".6"/>`; };
/** Titik rajut halus. */
const rajut = (c, y1, y2, w = 170) => { let d = ''; for (let y = y1, r = 0; y < y2; y += 15, r++) for (let u = -w + (r % 2) * 9; u < w; u += 18) d += `M${u} ${y}l3.500 5l3.500 -5`; return `<path d="${d}" stroke="${c.dalam}" stroke-width="1.300" fill="none" opacity=".42" stroke-linecap="round"/>`; };

const kaki = (c, LUAR, DALAM, id, dalam) => { const y0 = LUAR.at(-1)[0]; const [a, b] = [LUAR.at(-1)[1], DALAM.at(-1)[1]]; return isi(c, `${lewat(LUAR.map(([y, u]) => [u, y]))}Q${(a + b) / 2} ${y0 + 11} ${b} ${y0}${lewat([...DALAM].reverse().map(([y, u]) => [u, y]), 'L')}Z`, id, `<path d="${lewat(DALAM.map(([y, u]) => [u + 16, y]))}L0 ${y0 + 30}V700Z" fill="${c.teduh}"/>${dalam}`); };

/** Kerah kemeja, dua sisi. */
const kerah = (c) => cermin(() => `${bidang('M0 412Q34 390 47 347Q68 350 84 366Q76 404 48 432L30 406Q18 412 0 412Z', c.dasar, c, 1.6)}${jahit('M48 422Q70 398 77 369', c.garis, 0.7)}`);
const LEHER = 'Q-84 362 -48 352Q-30 400 0 420Q30 400 48 352Q84 362 112 383';
const kilau = (d, w = 9, o = 0.35) => `<path d="${d}" stroke="#fff" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${o}"/>`;
const sabuk = (c, kulit) => { const k = cat(kulit); return `${bidang('M-113 679Q0 698 113 679L119 716Q0 746 -119 716Z', c.terang, c, 1.5)}${bidang('M-113 692Q0 720 113 692L117 709Q0 738 -117 709Z', k.dasar, k, 1.3)}${bidang('M-15 708H15V735H-15Z', EMAS, k, 1.5)}${bidang('M-9 713H9V729H-9Z', k.dasar, k, 1.1)}`; };

const kemeja = ([hex, garisW]) => {
  const c = cat(hex);
  const sisi = [[112, 383], [107, 440], [107, 520], [104, 600], [113, 680], [128, 752]];
  const salur = (x0, x1) => { let d = ''; for (let u = x0; u <= x1; u += 13) d += `M${u} 340V800`; return garisW ? `<path d="${d}" stroke="${garisW}" stroke-width="2.600"/>` : ''; };
  return svg(`${isi(c, setangkup(sisi, LEHER, 10), 'g', `${salur(-156, 156)}${teduhSisi(c, sisi).replace('/>', ' opacity=".6"/>')}${kerut(c)}`)}
${cermin((k) => lengan({ longgar: 4, manset: 30, trim: c.terang, lenganHias: () => `<g transform="rotate(-12 130 400)">${salur(40, 300)}</g>` }, c, `l${k}`))}<path d="M-11 414V771M11 414V771" stroke="${c.garis}" stroke-width="1.200"/>${[452, 508, 564, 620, 676, 732].map((y) => kancing(0, y, PUTIH, c, 5)).join('')}
${bidang('M42 478H88V524L65 536L42 524Z', c.dasar, c, 1.4)}${jahit('M46 488H84', c.garis, 0.7)}${kerah(c)}`);
};

const blusPita = ([hex]) => {
  const c = cat(hex);
  return svg(`${isi(c, setangkup(BADAN, LEHER, 8), 'g', `${teduhSisi(c, BADAN)}<path d="${[-1, 1].map((k) => lipat(k * 60, 420, k * 74, 560, k * 66, 740, 11 * k) + lipat(k * 92, 440, k * 88, 520, k * 80, 600, 7 * k)).join('')}" fill="${c.teduh}"/>${kilau('M44 560Q50 630 46 700')}${kilau('M-44 560Q-50 630 -46 700')}`)}
${cermin((k) => lengan({ longgar: 9, manset: 32, trim: c.terang, lenganHias: () => `<path d="${lipat(136, 400, 160, 540, 184, 700, 10)}${lipat(160, 420, 192, 570, 214, 740, 9)}" fill="${c.teduh}"/>${kilau('M150 480Q164 580 188 690', 8)}` }, c, `l${k}`))}
<path d="M-48 352Q-30 400 0 420Q30 400 48 352" stroke="${c.garis}" stroke-width="15" fill="none"/><path d="M-48 352Q-30 400 0 420Q30 400 48 352" stroke="${c.terang}" stroke-width="12" fill="none"/>
${bidang('M2 430C22 480 40 540 44 612L22 630L4 610C4 540 -2 486 -10 440Z', c.dasar, c, 1.6)}${bidang('M-2 430C-20 470 -34 520 -40 578L-20 592L-6 576C0 520 4 480 8 440Z', c.terang, c, 1.6)}${cermin(() => `${bidang('M0 428C16 400 54 392 72 412C80 434 72 456 60 462C36 464 14 450 0 434Z', c.dasar, c, 1.6)}<path d="M10 430Q36 420 60 428M12 437Q34 446 54 450" stroke="${c.dalam}" stroke-width="1.700" fill="none"/>`)}${bidang('M-13 418Q0 412 13 418Q17 432 13 446Q0 452 -13 446Q-17 432 -13 418Z', c.dasar, c, 1.6)}`);
};

const batik = ([hex, motif, isen]) => {
  const c = cat(hex);
  // Bunga batik renggang: kembang, sulur berdaun, dan titik isen di selanya.
  const kembang = (x, y, r, z) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${z})"><path d="M0 16C4 30 16 36 28 32M0 -16C-4 -30 -16 -36 -28 -32" stroke="${isen}" stroke-width="2.400" fill="none" stroke-linecap="round"/><path d="M12 29C14 18 26 16 32 20C28 30 20 32 12 29ZM-12 -29C-14 -18 -26 -16 -32 -20C-28 -30 -20 -32 -12 -29Z" fill="${isen}"/>${[0, 72, 144, 216, 288].map((q) => `<g transform="rotate(${q})"><path d="M0 -2C-10 -7 -9 -19 0 -20C9 -19 10 -7 0 -2Z" fill="${motif}"/><path d="M0 -7V-14" stroke="${c.dasar}" stroke-width="1.800" stroke-linecap="round"/></g>`).join('')}<circle r="4" fill="${isen}" stroke="${c.dasar}" stroke-width="1.400"/></g>`;
  const taburan = (x0) => { let o = ''; for (let r = 0, y = 392; y < 800; y += 62, r++) for (let u = x0 + (r % 2) * 41, i = r; u < x0 + 500; u += 82, i++) o += `${kembang(u, y, (i * 67) % 180, 0.92)}${[[41, -5], [47, 3], [36, 4]].map(([p, q]) => `<circle cx="${u + p}" cy="${y + q}" r="1.900" fill="${motif}" opacity=".8"/>`).join('')}`; return o; };
  const sisi = [[112, 383], [112, 440], [115, 520], [114, 600], [120, 680], [133, 756]];
  const L = 'M106 381C134 384 154 408 163 446C172 490 182 540 190 588Q150 606 108 590C98 530 94 450 100 396Z';
  const t = cat(isen);
  return svg(`${isi(c, setangkup(sisi, LEHER, 9), 'g', `${taburan(-205)}${teduhSisi({ teduh: c.garis }, sisi).replace('/>', ' opacity=".22"/>')}`)}
${cermin((k) => `${isi(c, L, `l${k}`, `${taburan(62)}<path d="M100 396L116 402Q112 480 124 610H90Z" fill="${c.garis}" opacity=".22"/><path d="M96 574Q150 592 200 570V620H96Z" fill="${isen}"/><path d="M96 574Q150 592 200 570" stroke="${c.garis}" stroke-width="1.300" fill="none"/>`)}`)}
<path d="M-12 416H12V774Q0 776 -12 774Z" fill="${isen}" stroke="${c.garis}" stroke-width="1.300"/>${[456, 514, 572, 630, 688, 746].map((y) => kancing(0, y, motif, c, 5)).join('')}<path d="M-48 352Q-30 400 0 420Q30 400 48 352" stroke="${t.garis}" stroke-width="19" fill="none"/><path d="M-48 352Q-30 400 0 420Q30 400 48 352" stroke="${isen}" stroke-width="16" fill="none"/>`);
};

const rompiKantor = ([hex, kem]) => {
  const c = cat(hex);
  const k = cat(kem);
  const sisi = [[92, 374], [90, 404], [95, 432], [107, 454], [110, 520], [107, 600], [114, 676], [128, 742]];
  const d = `${lewat(sisi)}L62 790L4 752L-4 752L-62 790L-128 742${lewat(sisi.slice(0, -1).reverse().map(([u, y]) => [-u, y]), 'L')}L-60 358Q-46 460 0 536Q46 460 60 358Z`;
  let pin = '';
  for (let u = -152; u <= 152; u += 16) pin += `M${u} 350V800`;
  return svg(`${isi(k, setangkup(BADAN.slice(0, 6), LEHER, 4), 'k', `<path d="M130 400L94 420V700H150V400ZM-130 400L-94 420V700H-150V400Z" fill="${k.teduh}"/>`)}${garis('M0 414V545', k, 1.2)}${[446, 490].map((y) => kancing(0, y, PUTIH, k, 4.4)).join('')}
${cermin((s) => lengan({ longgar: 14, manset: 30, trim: k.dasar }, k, `l${s}`))}${isi(c, d, 'g', `<path d="${pin}" stroke="${c.terang}" stroke-width="1.300" opacity=".55"/>${teduhSisi(c, sisi).replace('/>', ' opacity=".8"/>')}<path d="${[-1, 1].map((q) => lipat(q * 58, 540, q * 48, 640, q * 60, 760, 7 * q)).join('')}" fill="${c.teduh}"/>`, 1.8)}
${garis('M0 536V752', c, 1.5)}${[560, 612, 664, 716].map((y) => kancing(8, y, EMAS, c, 6)).join('')}${cermin(() => `${bidang('M52 676L100 668L102 682L54 690Z', c.terang, c, 1.3)}`)}${kerah(k)}`);
};

const blazerPanjang = ([hex, dalamW]) => {
  const c = cat(hex);
  const sisi = [[112, 383], [119, 440], [126, 520], [127, 600], [140, 690], [158, 770], [168, 822]];
  const panel = `M50 354Q84 362 112 383${lewat(sisi, 'L')}Q110 846 60 830Q38 800 38 740Q36 640 40 600Q42 480 36 392Z`;
  return svg(`${cermin((k) => `${isi(c, panel, `p${k}`, `<path d="M102 400Q108 600 130 850H190V400Z" fill="${c.teduh}"/><path d="${lipat(74, 600, 84, 700, 98, 820, 9)}" fill="${c.teduh}"/>`)}`)}${cermin((k) => lengan({ longgar: 21, manset: 0, ujungLengan: () => [0, 1, 2].map((i) => kancing(197 - i * 5, 786 - i * 12, dalamW, c, 3.6)).join('') }, c, `l${k}`))}
${cermin(() => `${bidang('M50 350Q78 354 96 372L108 446L80 452L92 470Q70 550 40 622Q32 500 38 400Z', c.terang, c, 1.7)}${jahit('M90 380L100 440L72 447L83 470Q66 530 45 588', c.garis, 0.6)}${bidang('M72 704L136 694L141 717L77 728Z', c.terang, c, 1.4)}`)}${kancing(52, 648, dalamW, c, 7.500)}<path d="M66 510L96 505L97 511L67 516Z" fill="${c.dalam}"/>`);
};

const celanaBahan = ([hex, kulit]) => {
  const c = cat(hex);
  const LUAR = [[690, 116], [740, 144], [795, 166], [850, 176], [950, 176], [1100, 168], [1300, 158], [1450, 150], [1560, 146]];
  const DALAM = [[690, 0], [905, 0], [950, 6], [1100, 13], [1300, 24], [1450, 30], [1560, 33]];
  return svg(`${cermin((k) => kaki(c, LUAR, DALAM, `c${k}`, `<path d="${lipat(66, 728, 74, 800, 82, 900, 9)}${lipat(40, 730, 46, 780, 50, 840, 7)}${lipat(16, 900, 62, 922, 118, 902, 9)}" fill="${c.teduh}"/><path d="M84 900Q96 1200 90 1566" stroke="${c.dalam}" stroke-width="2" fill="none"/><path d="M90 900Q102 1200 96 1566" stroke="${c.terang}" stroke-width="3" fill="none" opacity=".8"/>`))}${cermin(() => garis('M104 728Q122 770 156 798', c, 1.4))}${garis('M0 736V905', c, 1.4)}${sabuk(c, kulit)}`);
};

const rokSpan = ([hex, kulit]) => {
  const c = cat(hex);
  const L = [[111, 688], [142, 733], [169, 795], [180, 850], [182, 950], [177, 1080], [172, 1196]];
  return svg(`${isi(c, setangkup(L, 'Q0 716 111 688', 9), 'r', `${teduhSisi(c, L, 22).replace('V380Z', 'V680Z')}<path d="${[-1, 1].map((k) => lipat(k * 60, 728, k * 74, 800, k * 78, 880, 8 * k) + lipat(k * 40, 960, k * 60, 1080, k * 54, 1220, 10 * k)).join('')}" fill="${c.teduh}"/><path d="M96 1040L120 1240H70Z" fill="${c.dalam}"/>`)}${garis('M96 736V1040L111 1201M96 1040L81 1204', c, 1.5)}${sabuk(c, kulit)}`);
};

const kartu = ([hex, aks]) => {
  const c = cat(hex);
  const tali = 'M52 352Q50 440 8 540M-52 352Q-50 440 -8 540';
  return svg(`<path d="${tali}" stroke="${c.garis}" stroke-width="11" fill="none"/><path d="${tali}" stroke="${c.dasar}" stroke-width="8" fill="none"/><path d="${tali}" stroke="${PUTIH}" stroke-width="1.600" stroke-dasharray="4 7" fill="none"/>${bidang('M-11 532H11L7 552H-7Z', PERAK, c, 1.4)}${bidang('M-40 556Q-40 550 -34 550H34Q40 550 40 556V652Q40 658 34 658H-34Q-40 658 -40 652Z', PUTIH, c, 1.7)}<path d="M-39 558Q-39 551 -33 551H33Q39 551 39 558V575H-39Z" fill="${c.dasar}"/><path d="M-9 560H9" stroke="${PUTIH}" stroke-width="5" stroke-linecap="round"/><circle cy="602" r="18" fill="${aks}" stroke="${c.garis}" stroke-width="1.400"/><circle cx="-6" cy="600" r="2.200" fill="${c.garis}"/><circle cx="6" cy="600" r="2.200" fill="${c.garis}"/><path d="M-5 607Q0 612 5 607" stroke="${c.garis}" stroke-width="1.700" fill="none" stroke-linecap="round"/><path d="M-22 632H22M-14 643H14" stroke="${c.dalam}" stroke-width="4.200" stroke-linecap="round" opacity=".7"/>`);
};

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const TREN = {
  'top_kemeja-kantor': [{ 'biru-muda': ['#fffaf2', '#a9caef'], putih: ['#fffaf2', null], pink: ['#fbd3da', null], navy: ['#4c5f96', null] }, kemeja],
  'top_blus-pita-satin': [{ putih: ['#fbf0dc'], 'biru-muda': ['#a9caef'], merah: ['#a8455a'], 'hijau-tua': ['#5f9a80'] }, blusPita],
  'top_batik-jumat': [{ navy: ['#46588f', '#fffaf2', '#a9caef'], 'biru-muda': ['#b5d2f2', '#fffaf2', '#5f88c8'], merah: ['#97475a', '#fdeef0', '#eaa9b8'], turquoise: ['#4a9a96', '#fffaf2', '#b4e2da'] }, batik],
  'top_rompi-kantor': [{ abu: ['#8d8f9c', '#fffaf2'], cokelat: ['#a98261', '#fffaf2'], navy: ['#46568a', '#d7e6f8'], hitam: ['#4a4551', '#fffaf2'] }, rompiKantor],
  'outer_blazer-panjang': [{ putih: ['#efe2cb', '#96694c'], 'biru-muda': ['#a3c4ea', '#fffaf2'], abu: ['#a3a5b0', '#4a4551'], cokelat: ['#a97f5e', '#5f4032'] }, blazerPanjang],
  'bottom_celana-bahan': [{ hitam: ['#4a4551', '#96694c'], putih: ['#efe2cb', '#96694c'], navy: ['#46568a', '#5f4032'], abu: ['#9a9ca8', '#4a4551'] }, celanaBahan],
  'bottom_rok-span': [{ hitam: ['#4a4551', '#96694c'], navy: ['#46568a', '#5f4032'], cokelat: ['#b08a68', '#5f4032'], abu: ['#9a9ca8', '#4a4551'] }, rokSpan],
  'acc-neck_kartu-pegawai': [{ 'biru-muda': ['#6f9fdc', '#fbe08a'], kuning: ['#f3c652', '#a9caef'], turquoise: ['#4fb0aa', '#fbe08a'], merah: ['#d9606c', '#fbe08a'] }, kartu],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(TREN)) Object.entries(warna).forEach(([w, x], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(x).replace('gaun.mjs; ubah', 'kantoran.mjs; ubah')));
console.log(`${Object.keys(TREN).length} barang kantoran di ${OUT}`);
