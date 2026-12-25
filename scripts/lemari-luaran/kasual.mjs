#!/usr/bin/env node
/**
 * Baju kasual yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/kasual.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Overall Denim, Kemeja Kotak, Tank Top Lucu, Jins Longgar, dan Jersey Basket.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cermin, svg } from './gaun.mjs';
import { bidang, cat, garis, jahit, kancing, lengan, lewat, lipat, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const PUTIH = '#fffaf2';
const EMAS = '#e0b567';
const BULAT = 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383';
const isi = (c, d, id, dalam = '', w = 1.7) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#${id})">${dalam}</g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="${w}" stroke-linejoin="round"/>`;
const setangkup = (sisi, atas, dalam = 10) => { const [u, y] = sisi.at(-1); return `${lewat(sisi)}Q0 ${y + dalam * 2} ${-u} ${y}${lewat(sisi.slice(0, -1).reverse().map(([a, b]) => [-a, b]), 'L')}${atas}Z`; };
const teduhSisi = (c, sisi) => `<path d="${[1, -1].map((k) => `${lewat(sisi.map(([u, y]) => [k * (u - 15), y]))}L${k * 260} ${sisi.at(-1)[1] + 60}V380Z`).join('')}" fill="${c.teduh}"/>`;

/** Satu kaki celana denim; benang jahitan keemasan. */
const kakiDenim = (c, LUAR, DALAM, id, lipatBawah) => {
  const [y0] = LUAR.at(-1);
  const d = `${lewat(LUAR.map(([y, u]) => [u, y]))}Q${(LUAR.at(-1)[1] + DALAM.at(-1)[1]) / 2} ${y0 + 12} ${DALAM.at(-1)[1]} ${y0}${lewat([...DALAM].reverse().map(([y, u]) => [u, y]), 'L')}Z`;
  const manset = lipatBawah ? `<path d="M0 ${y0 - 46}Q90 ${y0 - 34} 210 ${y0 - 46}V${y0 + 30}H0Z" fill="${ubah(c.dasar, 0.42)}"/><path d="M0 ${y0 - 46}Q90 ${y0 - 34} 210 ${y0 - 46}" stroke="${c.garis}" stroke-width="1.500" fill="none"/>${jahit(`M0 ${y0 - 8}Q90 ${y0 + 4} 210 ${y0 - 8}`, c.garis, 0.6)}` : jahit(`M0 ${y0 - 14}Q90 ${y0 - 2} 210 ${y0 - 14}`, EMAS, 0.9);
  return isi(c, d, id, `<path d="M82 790Q74 920 92 1060Q98 1180 112 1330Q132 1160 128 1020Q122 880 82 790Z" fill="${c.terang}" opacity=".5"/><path d="${lewat(DALAM.map(([y, u]) => [u + 17, y]))}L0 ${y0 + 30}V700Z" fill="${c.teduh}"/><path d="${lipat(14, 900, 60, 924, 118, 900, 10)}${lipat(20, 1160, 78, 1192, 140, 1168, 11)}${lipat(170, 1230, 120, 1262, 66, 1254, 10)}${lipat(30, 1400, 86, 1432, 150, 1412, 10)}" fill="${c.teduh}"/>${jahit(lewat(LUAR.map(([y, u]) => [u - 9, y])), EMAS, 0.9)}${manset}`);
};

const overall = ([hex, kaos, strip]) => {
  const c = cat(hex);
  const k = cat(kaos);
  const LUAR = [[690, 122], [740, 146], [795, 168], [850, 178], [950, 178], [1100, 170], [1250, 164], [1400, 160], [1500, 158]];
  const DALAM = [[690, 0], [850, 0], [905, 0], [950, 7], [1100, 12], [1250, 16], [1400, 20], [1500, 22]];
  const garisK = Array.from({ length: 20 }, (_, i) => `<path d="M-220 ${372 + i * 22}Q0 ${388 + i * 22} 220 ${372 + i * 22}" stroke="${strip}" stroke-width="8" fill="none"/>`).join('');
  const sisi = [[112, 383], [106, 440], [108, 500], [108, 560], [104, 620], [110, 680]];
  const L = 'M108 380C128 386 148 408 155 446Q162 490 165 532Q132 546 96 536C93 482 96 430 102 396Z';
  const dada = 'M-64 462Q0 470 64 462Q66 520 84 560Q98 590 106 634L126 706Q0 736 -126 706L-106 634Q-98 590 -84 560Q-66 520 -64 462Z';
  const saku = (u, y, a, t) => `${bidang(`M${u - a} ${y}H${u + a}V${y + t - 12}L${u} ${y + t}L${u - a} ${y + t - 12}Z`, c.dasar, c, 1.4)}${jahit(`M${u - a + 5} ${y + 8}H${u + a - 5}M${u - a + 5} ${y + 5}V${y + t - 16}L${u} ${y + t - 6}L${u + a - 5} ${y + t - 16}V${y + 5}`, EMAS, 0.9)}`;
  return svg(`${isi(k, setangkup(sisi, BULAT, 6), 'k', `${garisK}<path d="M130 400L93 420Q92 540 94 690H150V400ZM-130 400L-93 420Q-92 540 -94 690H-150V400Z" fill="${k.garis}" opacity=".13"/>`)}
${cermin((s) => isi(k, L, `l${s}`, `${garisK}<path d="M96 536C93 482 96 430 102 396L115 400C108 440 110 490 114 550Z" fill="${k.garis}" opacity=".15"/>`))}<path d="M-48 354Q-34 384 0 396Q34 384 48 354" fill="none" stroke="${k.garis}" stroke-width="10"/><path d="M-48 354Q-34 384 0 396Q34 384 48 354" fill="none" stroke="${strip}" stroke-width="7"/>
${cermin((s) => kakiDenim(c, LUAR, DALAM, `c${s}`, true))}${isi(c, dada, 'd', `<path d="M-50 480Q-70 600 -50 720H-130V480ZM50 480Q70 600 50 720H130V480Z" fill="${c.teduh}" opacity=".55"/>${jahit('M-58 470Q0 478 58 470M-59 470Q-60 524 -78 562Q-92 592 -100 636M59 470Q60 524 78 562Q92 592 100 636', EMAS, 0.9)}`)}${saku(0, 512, 38, 66)}
<path d="M-105 632Q0 656 105 632L112 660Q0 686 -112 660Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.500"/>${jahit('M-104 638Q0 662 104 638M-109 655Q0 680 109 655', EMAS, 0.9)}${garis('M0 676V900', c, 1.3)}
${cermin(() => `${bidang('M64 357L88 368L62 486H38Z', c.dasar, c, 1.5)}${jahit('M69 362L43 482M83 370L57 482', EMAS, 0.8)}<rect x="37" y="474" width="26" height="22" rx="4" fill="none" stroke="${c.garis}" stroke-width="6"/><rect x="37" y="474" width="26" height="22" rx="4" fill="none" stroke="${EMAS}" stroke-width="3.400"/>${kancing(50, 486, EMAS, c, 5)}<path d="M66 684Q82 740 148 742" stroke="${c.garis}" stroke-width="1.500" fill="none"/>${jahit('M72 684Q88 732 146 734', EMAS, 0.9)}${kancing(116, 664, EMAS, c, 4.2)}`)}
<g transform="translate(0 545) scale(1.500)"><path d="M0 -9L2.700 -3L9 -2.500L4 1.700L5.700 8L0 4.500L-5.700 8L-4 1.700L-9 -2.500L-2.700 -3Z" fill="${strip}" stroke="${c.garis}" stroke-width="1" stroke-linejoin="round"/></g>`);
};

const kotak = ([hex, a, b]) => {
  const c = cat(hex);
  let P = '';
  for (let u = -240; u <= 240; u += 44) P += `<path d="M${u} 330V860" stroke="${a}" stroke-width="16" opacity=".55"/><path d="M${u + 22} 330V860" stroke="${b}" stroke-width="2.600"/>`;
  for (let y = 350; y <= 860; y += 44) P += `<path d="M-250 ${y}H250" stroke="${a}" stroke-width="16" opacity=".55"/><path d="M-250 ${y + 22}H250" stroke="${b}" stroke-width="2.600"/>`;
  const sisi = [[112, 383], [118, 440], [126, 520], [130, 600], [134, 690], [142, 770], [146, 812]];
  const panel = `M50 354Q84 362 112 383${lewat(sisi, 'L')}Q100 836 40 816Q34 700 38 600Q42 480 36 392Z`;
  return svg(`${cermin((k) => `${isi(c, panel, `p${k}`, `${P}<path d="M100 400Q112 600 122 830H170V400Z" fill="${c.garis}" opacity=".14"/><path d="${lipat(76, 520, 92, 660, 88, 820, 11)}" fill="${c.garis}" opacity=".14"/><path d="M36 392Q42 480 38 600Q34 700 40 816L56 820Q50 700 54 600Q58 480 50 392Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.200"/>`)}${[450, 520, 590, 660, 730].map((y) => kancing(47, y, PUTIH, c, 3.8)).join('')}${isi(c, 'M61 490H97V536L79 547L61 536Z', `s${k}`, `<g transform="translate(10 6)">${P}</g>`, 1.3)}<path d="M61 500H97" stroke="${c.garis}" stroke-width="1"/>`)}
${cermin((k) => lengan({ longgar: 20, manset: 24, trim: c.dasar, lenganHias: () => `<g transform="rotate(-14 130 400)">${P}</g>` }, c, `l${k}`))}
${cermin(() => `${bidang('M36 392Q44 368 48 350Q74 352 94 368Q92 398 66 422Z', c.dasar, c, 1.6)}${jahit('M42 390Q50 370 54 358Q74 360 87 371Q85 394 66 413', c.garis, 0.7)}`)}`);
};

const muka = (x, y, s, g = '#5a4040') => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-9" r="2.200" fill="${g}"/><circle cx="9" r="2.200" fill="${g}"/><path d="M-4 3Q0 7 4 3" stroke="${g}" stroke-width="1.800" fill="none" stroke-linecap="round"/><ellipse cx="-14" cy="4" rx="3.400" ry="2" fill="#f49a9a" opacity=".8"/><ellipse cx="14" cy="4" rx="3.400" ry="2" fill="#f49a9a" opacity=".8"/></g>`;
const GAMBAR = {
  telur: `<path d="M-46 4C-56 -22 -30 -40 -10 -34C10 -48 44 -36 44 -12C58 2 46 28 24 26C8 42 -16 36 -22 26C-38 28 -46 18 -46 4Z" fill="#fff" stroke="#5a4040" stroke-width="2"/><circle cx="0" cy="-4" r="21" fill="#f9c23c" stroke="#d9912e" stroke-width="1.600"/><path d="M-12 -14Q-7 -20 0 -20" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>${muka(0, -4, 0.85)}`,
  lemon: `<path d="M-50 0C-42 -6 -36 -32 0 -34C36 -32 42 -6 50 0C42 6 36 32 0 34C-36 32 -42 6 -50 0Z" fill="#fbd23c" stroke="#5a4040" stroke-width="2"/><path d="M-26 -16Q-14 -26 2 -26" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/><path d="M40 -12Q46 -34 66 -32Q62 -12 40 -12Z" fill="#7db56c" stroke="#5a4040" stroke-width="1.800"/>${muka(0, 2, 1.1)}`,
  awan: `<path d="M-36 24C-58 22 -56 -6 -36 -6C-34 -28 -8 -36 4 -20C20 -34 42 -18 36 -2C56 0 54 24 36 24Z" fill="#fff" stroke="#5a4040" stroke-width="2"/>${muka(0, 6, 1.1)}<path d="M-22 34V44M0 36V48M22 34V44" stroke="#6fa3e0" stroke-width="4" stroke-linecap="round"/>`,
  roti: `<path d="M-38 -8C-50 -34 -16 -42 0 -38C16 -42 50 -34 38 -8V30Q38 36 32 36H-32Q-38 36 -38 30Z" fill="#fbe3b4" stroke="#a8683c" stroke-width="5" stroke-linejoin="round"/>${muka(0, 6, 1.1)}<path d="M-10 -26q4 -5 8 0t8 0" stroke="#d9a05c" stroke-width="2" fill="none"/>`,
};
const tank = ([hex, tepi, g]) => {
  const c = cat(hex);
  const sisi = [[86, 366], [85, 392], [92, 418], [107, 436], [106, 500], [102, 560], [96, 612], [104, 660], [116, 700], [122, 722]];
  const leher = 'L-58 358Q-54 412 0 416Q54 412 58 358Z';
  const d = setangkup(sisi, leher, 6);
  return svg(`${isi(c, d, 'g', `${teduhSisi(c, sisi)}<path d="${[-1, 1].map((k) => lipat(k * 100, 470, k * 78, 488, k * 56, 480, 7 * k) + lipat(k * 98, 610, k * 74, 640, k * 50, 644, 7 * k) + lipat(k * 60, 660, k * 66, 690, k * 62, 726, 6 * k)).join('')}" fill="${c.teduh}"/>`)}${jahit('M-117 712Q0 724 117 712', c.garis, 0.7)}
<path d="M-58 358Q-54 412 0 416Q54 412 58 358" stroke="${c.garis}" stroke-width="9" fill="none"/><path d="M-58 358Q-54 412 0 416Q54 412 58 358" stroke="${tepi}" stroke-width="6" fill="none"/>${cermin(() => `<path d="M86 366Q84 392 92 418Q98 430 107 436" stroke="${c.garis}" stroke-width="8" fill="none"/><path d="M86 366Q84 392 92 418Q98 430 107 436" stroke="${tepi}" stroke-width="5.200" fill="none"/>`)}<g transform="translate(0 540) scale(1.080)">${GAMBAR[g]}</g>`);
};

const jins = (hex) => {
  const c = cat(hex);
  const LUAR = [[688, 112], [733, 141], [795, 170], [850, 182], [950, 185], [1100, 183], [1300, 182], [1450, 183], [1588, 186]];
  const DALAM = [[688, 0], [850, 0], [905, 0], [950, 6], [1100, 9], [1300, 10], [1450, 10], [1588, 9]];
  return svg(`${cermin((k) => `${kakiDenim(c, LUAR, DALAM, `c${k}`, false)}<path d="M62 708Q80 768 158 772" stroke="${c.garis}" stroke-width="1.600" fill="none"/>${jahit('M69 710Q88 758 156 763', EMAS, 0.9)}${kancing(72, 726, EMAS, c, 2.6)}${kancing(150, 767, EMAS, c, 2.6)}`)}
${garis('M0 712V905', c, 1.4)}${jahit('M16 716V826Q14 852 2 862', EMAS, 0.9)}${bidang('M-112 684Q0 712 112 684L120 710Q0 742 -120 710Z', c.dasar, c, 1.6)}${jahit('M-111 690Q0 718 111 690M-117 705Q0 736 117 705', EMAS, 0.9)}${[-78, -34, 34, 78].map((u) => { const y = 692 + 14 * (1 - (u / 112) ** 2) - 5; return `<rect x="${u - 4.5}" y="${n(y - 7)}" width="9" height="35" rx="2" fill="${c.terang}" stroke="${c.garis}" stroke-width="1.200"/>`; }).join('')}${kancing(0, 713, EMAS, c, 6)}`);
};

const jersey = ([hex, strip]) => {
  const c = cat(hex);
  const sisi = [[94, 370], [92, 396], [98, 420], [116, 440], [122, 520], [126, 600], [132, 690], [142, 770], [146, 800]];
  const leher = 'L-52 355Q-40 400 0 430Q40 400 52 355Z';
  return svg(`${isi(c, setangkup(sisi, leher, 9), 'g', `${teduhSisi(c, sisi)}<path d="${lewat(sisi.slice(3).map(([u, y]) => [u - 13, y]))}" stroke="${strip}" stroke-width="13" fill="none"/><path d="${lewat(sisi.slice(3).map(([u, y]) => [13 - u, y]))}" stroke="${strip}" stroke-width="13" fill="none"/><path d="M-160 786Q0 806 160 786" stroke="${strip}" stroke-width="11" fill="none"/><path d="${[-1, 1].map((k) => lipat(k * 96, 490, k * 78, 512, k * 58, 506, 7 * k) + lipat(k * 60, 640, k * 72, 710, k * 68, 800, 9 * k) + lipat(k * 24, 690, k * 28, 740, k * 26, 800, 6 * k)).join('')}" fill="${c.teduh}"/>`)}
<path d="M-52 355Q-40 400 0 430Q40 400 52 355" stroke="${c.garis}" stroke-width="13" fill="none"/><path d="M-52 355Q-40 400 0 430Q40 400 52 355" stroke="${strip}" stroke-width="10" fill="none"/>${cermin(() => `<path d="M94 370Q90 400 98 420Q105 432 116 440" stroke="${c.garis}" stroke-width="11" fill="none"/><path d="M94 370Q90 400 98 420Q105 432 116 440" stroke="${strip}" stroke-width="8" fill="none"/>`)}
<g transform="translate(0 566) scale(5.600)"><path d="M0 -10L3 -3.300L10 -2.800L4.500 1.900L6.300 9L0 5L-6.300 9L-4.500 1.900L-10 -2.800L-3 -3.300Z" fill="${strip}" stroke="${c.garis}" stroke-width=".36" stroke-linejoin="round"/><path d="M0 -6.600L2 -1.900L6.500 -1.500L3 1.500L4.100 6L0 3.500L-4.100 6L-3 1.500L-6.500 -1.500L-2 -1.900Z" fill="none" stroke="${c.dasar}" stroke-width=".6"/></g>`);
};

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const KASUAL = {
  dress_overall: [{ 'biru-muda': ['#8db5e0', '#fffaf0', '#f4cb52'], navy: ['#4c6296', '#fffaf0', '#e58a9c'], hitam: ['#4c4853', '#fffaf0', '#8fbdf0'], putih: ['#f4ead8', '#fffaf0', '#7fb2e6'] }, overall],
  'outer_kemeja-kotak': [{ 'biru-muda': ['#a9ccf2', '#5f8fd0', '#f7d25c'], kuning: ['#fbe08a', '#eda944', '#5f8fd0'], merah: ['#e88a86', '#b83a48', '#fff1dc'], 'hijau-tua': ['#a9d0ac', '#4f8a68', '#fbe08a'] }, kotak],
  'top_tank-lucu': [{ putih: ['#fffaf2', '#7fb2e6', 'lemon'], kuning: ['#fbdc7c', '#fffaf2', 'telur'], 'biru-muda': ['#a9ccf2', '#fffaf2', 'awan'], mint: ['#b5e2cf', '#fffaf2', 'roti'] }, tank],
  'bottom_jins-longgar': [{ 'biru-muda': '#93b8e0', navy: '#4c6296', hitam: '#4c4853', putih: '#f4ead8' }, jins],
  'top_jersey-basket': [{ navy: ['#46588f', '#f4dc8f'], kuning: ['#f4cb52', '#fffaf0'], merah: ['#c4414f', '#fffaf0'], hitam: ['#4a4551', '#8fbdf0'] }, jersey],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(KASUAL)) Object.entries(warna).forEach(([w, x], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(x).replace('gaun.mjs; ubah', 'kasual.mjs; ubah')));
console.log(`${Object.keys(KASUAL).length} barang kasual di ${OUT}`);
