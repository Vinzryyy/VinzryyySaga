#!/usr/bin/env node
/**
 * Baju bertema yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/cerita.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Gaun Putri Duyung, Kebaya Modern, Piyama Beruang, Gaun Majalah Putri, Boots
 * Motor, Kaos Loreng, Rok Panjang Tebal, Celana Basket, Kupluk, Gelang Tumpuk,
 * dan Layangan. Jaket Kulit ada di luaran.mjs.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { badan, balon, cermin, datar, denganPola, kerah, luas, rok, svg, titik } from './gaun.mjs';
import { bunga, pita, rimpel } from './hiasan.mjs';
import { bidang, cat, garis, jahit, kancing, lengan, lewat, lipat, mutiara, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const PUTIH = '#fffaf4';
const EMAS = '#e3bd6c';
const LEHER = 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383';
const SISI_TEDUH = 'M130 400L92 420Q92 500 94 556L78 640H140ZM-130 400L-92 420Q-92 500 -94 556L-78 640H-140Z';
const isi = (c, d, id, dalam = '', w = 1.7) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#${id})">${dalam}</g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="${w}" stroke-linejoin="round"/>`;
/** Bentuk setangkup dari sisi kanan. */
const setangkup = (sisi, atas, dalam = 10) => { const [u, y] = sisi.at(-1); return `${lewat(sisi)}Q0 ${y + dalam} ${-u} ${y}${lewat(sisi.slice(0, -1).reverse().map(([a, b]) => [-a, b]), 'L')}${atas}Z`; };
const kilau = (x, y, s, w = '#fffdf6') => `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" d="M0 -9Q1.500 -1.500 9 0Q1.500 1.500 0 9Q-1.500 1.500 -9 0Q-1.500 -1.500 0 -9Z" fill="${w}"/>`;

/** Kerang kipas; pusatnya di pangkal. */
const kerang = (x, y, s, w, g) => { let r = ''; for (const a of [-54, -36, -18, 0, 18, 36, 54]) r += `M0 0L${n(40 * Math.sin((a * Math.PI) / 180))} ${n(-40 * Math.cos((a * Math.PI) / 180))}`; return `<g transform="translate(${x} ${y}) scale(${s})" stroke="${g}" stroke-width="${n(1.5 / s)}" stroke-linejoin="round"><path d="M-8 6H8L12 14H-12Z" fill="${ubah(w, -0.12)}"/><path d="M0 8C-20 2 -42 -10 -42 -24C-38 -32 -32 -32 -29 -31C-27 -40 -18 -42 -13 -39C-9 -46 9 -46 13 -39C18 -42 27 -40 29 -31C32 -32 38 -32 42 -24C42 -10 20 2 0 8Z" fill="${w}"/><path d="${r}" fill="none" stroke="${ubah(w, -0.3)}" stroke-width="${n(1.3 / s)}"/><path d="M-30 -22Q-22 -34 -10 -35" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></g>`; };

const duyung = ([hex, sirip, krg]) => {
  const c = cat(hex);
  const s = cat(sirip);
  const sisi = [[112, 383], [106, 440], [107, 500], [106, 555], [96, 596], [92, 632], [122, 694], [152, 780], [165, 850], [165, 920], [156, 1010], [143, 1100], [131, 1190], [125, 1280], [114, 1370], [100, 1440], [92, 1486]];
  const d = setangkup(sisi, LEHER, 8);
  let sisik = '';
  for (let r = 0, y = 640; y < 1500; y += 21, r++) for (let u = -180 + (r % 2) * 15; u < 190; u += 30) sisik += `M${u - 15} ${y}Q${u - 14} ${y + 21} ${u} ${y + 22}Q${u + 14} ${y + 21} ${u + 15} ${y}`;
  let kilap = '';
  for (let i = 0; i < 46; i++) { const y = 700 + ((i * 61) % 760); kilap += `<path d="M${((i * 53) % 250) - 125} ${y}q6 8 14 0" stroke="${i % 3 ? '#ffffff' : krg}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>`; }
  // Sirip ekor: dua lembar lebar dan satu lembar belakang yang menutup kaki.
  const helai = (k) => { const D = 'M-6 1456C40 1450 96 1462 142 1500C196 1546 246 1584 292 1600C262 1652 206 1690 150 1692C132 1704 112 1706 96 1698C70 1708 44 1700 28 1688C10 1640 -8 1540 -6 1456Z'; let u = ''; for (const [a, b, e, f] of [[84, 1500, 250, 1622], [66, 1506, 196, 1668], [46, 1510, 140, 1684], [30, 1512, 88, 1690], [14, 1514, 44, 1680]]) u += `M${a} ${b}Q${n((a + e) / 2 - 8)} ${n((b + f) / 2 + 16)} ${e} ${f}`; return isi(s, D, `f${k}`, `<path d="M150 1692C120 1640 80 1560 20 1470L-10 1470L20 1700Z" fill="${s.teduh}" opacity=".28"/><path d="M286 1602C240 1580 190 1548 140 1506" stroke="#fff" stroke-width="9" fill="none" opacity=".45"/><path d="${u}" stroke="${s.dalam}" stroke-width="2" fill="none" opacity=".75"/>`); };
  const belakang = isi({ ...s, dasar: s.teduh }, 'M-84 1470H84L104 1694Q52 1718 0 1700Q-52 1718 -104 1694Z', 'fb');
  const pinggul = (k) => { const D = 'M88 640C116 658 144 688 162 734C158 748 150 752 143 750C144 762 136 770 128 767C126 780 118 785 110 780C102 740 94 690 84 660Z'; return isi(s, D, `p${k}`, `<path d="M92 656Q126 694 143 750M90 660Q114 706 128 767M88 664Q102 720 110 780" stroke="${s.dalam}" stroke-width="1.700" fill="none" opacity=".8"/>`, 1.4); };
  const untai = (p) => p.map(([x, y], i) => mutiara(x, y, c, i % 3 ? 3.2 : 4.4)).join('');
  const lengkung = (y, dl, w, k) => Array.from({ length: k + 1 }, (_, i) => { const u = -w + (2 * w * i) / k; return [u, y + dl * (1 - (u / w) ** 2)]; });
  return svg(`${belakang}${cermin(helai)}
${isi(c, d, 'e', `<path d="${sisik}" fill="none" stroke="${c.dalam}" stroke-width="1.600" opacity=".7"/>${kilap}<path d="M200 640L132 700Q150 860 140 960L104 1280L78 1490H200ZM-200 640L-132 700Q-150 860 -140 960L-104 1280L-78 1490H-200Z" fill="${c.dalam}" opacity=".3"/><path d="M-130 330H130V636Q0 664 -130 636Z" fill="${ubah(hex, 0.5)}"/><path d="${SISI_TEDUH}" fill="${ubah(hex, 0.2)}"/><path d="${[-1, 1].map((k) => lipat(k * 50, 470, k * 64, 540, k * 48, 636, 6 * k) + lipat(k * 22, 520, k * 28, 580, k * 22, 646, 4 * k)).join('')}" fill="${ubah(hex, 0.2)}"/>`)}
${rimpel([[-94, 1480], [0, 1490], [94, 1480]], 30, 9, { dasar: ubah(sirip, 0.35), teduh: sirip, garis: c.garis }, { mekar: 8 })}${cermin(pinggul)}${bidang('M-95 622Q0 646 95 622L97 648Q0 674 -97 648Z', ubah(hex, -0.12), c, 1.500)}${untai(lengkung(636, 20, 88, 17))}${kerang(0, 664, 0.62, krg, c.garis)}
${cermin((k) => rimpel([[50, 356], [82, 364], [110, 382], [120, 412], [116, 452]], -24, 9, { dasar: ubah(sirip, 0.25), teduh: sirip, garis: c.garis }, { mekar: 6 }))}
${untai(lengkung(404, 58, 78, 15))}${untai(lengkung(396, 96, 92, 19))}${kerang(0, 462, 0.95, krg, c.garis)}${mutiara(0, 474, c, 6)}${[[62, 560, 0.9], [-56, 590, 0.7], [-70, 520, 0.6], [30, 880, 1.3], [-52, 1010, 1.1], [44, 1210, 1], [-20, 1340, 0.9]].map((q) => kilau(...q)).join('')}`);
};

const SEMPIT = { ATAS: 640, BAWAH: 1512, LEBAR: [[628, 92], [694, 124], [780, 154], [850, 167], [920, 168], [1010, 162], [1100, 154], [1190, 146], [1280, 142], [1400, 138], [1540, 136]] };
const kebaya = ([hex, kain, aksen]) => denganPola(SEMPIT, () => {
  const c = cat(hex);
  const b = cat(kain);
  const terang = ubah(kain, 0.62);
  // Batik: kawung di seluruh kain, tumpal bunga di keliman, wiru di tengah.
  let kawung = '';
  for (let r = 0, y = 800; y < 1430; y += 34, r++) for (let u = -170; u <= 170; u += 34) kawung += `<g transform="translate(${u} ${y})">${[45, 135, 225, 315].map((a) => `<ellipse cx="0" cy="-11" rx="5.400" ry="9" transform="rotate(${a})"/>`).join('')}<circle r="2" fill="${aksen}" stroke="none"/></g>`;
  let tumpal = '';
  for (let i = -6; i <= 6; i++) tumpal += `M${i * 26 - 13} 1512L${i * 26} 1452L${i * 26 + 13} 1512`;
  const sisi = [[112, 383], [106, 440], [107, 500], [105, 556], [95, 596], [94, 632], [126, 694], [156, 768], [168, 822]];
  const d = `${lewat(sisi)}Q90 846 20 872Q8 880 0 892Q-8 880 -20 872Q-90 846 -168 822${lewat(sisi.slice(0, -1).reverse().map(([u, y]) => [-u, y]), 'L')}Q-84 362 -50 352Q-34 400 0 456Q34 400 50 352Q84 362 112 383Z`;
  const kembang = [[-74, 420, 1.1], [78, 446, 0.9], [-62, 500, 0.9], [66, 520, 1.1], [-74, 570, 0.8], [60, 596, 0.8], [-66, 660, 1], [84, 680, 1.1], [-104, 730, 1.1], [46, 730, 0.9], [-48, 770, 0.9], [116, 770, 1], [-130, 796, 0.8], [76, 806, 0.9], [-84, 822, 0.8], [28, 836, 0.8]];
  const rd = { dasar: ubah(hex, 0.5), teduh: ubah(hex, 0.15), garis: c.garis };
  const bros = (y, s) => `<g transform="translate(0 ${y}) scale(${s})">${bunga(0, 0, 1.6, 0, EMAS, '#b98a3e')}<circle r="3" fill="${aksen}" stroke="${c.garis}" stroke-width=".8"/></g>`;
  return svg(`${rok(b, { isi: `<g fill="${terang}" stroke="${b.dalam}" stroke-width=".9">${kawung}</g><path d="${luas(0.935, 1.05)}" fill="${ubah(kain, -0.22)}"/><path d="${tumpal}" fill="${aksen}" stroke="${terang}" stroke-width="1.600"/><path d="${lewat(datar(0.93, -1.05, 1.05))}" stroke="${EMAS}" stroke-width="3" fill="none"/>` })}<path d="M-12 800Q-16 1160 -10 1524M8 800Q4 1160 10 1526M26 800Q24 1160 28 1524" stroke="${b.garis}" stroke-width="1.300" fill="none" opacity=".75"/><path d="M8 800Q4 1160 10 1524L24 1524Q20 1160 22 800Z" fill="${b.garis}" opacity=".14"/>
<path d="M-54 366Q0 470 54 366L58 640H-58Z" fill="${aksen}"/>
${isi(c, d, 'g', `<path d="M130 400L93 420Q92 500 94 556L82 632L124 760L150 840H190V400ZM-130 400L-93 420Q-92 500 -94 556L-82 632L-124 760L-150 840H-190V400Z" fill="${c.teduh}"/><path d="${[-1, 1].map((k) => lipat(k * 84, 640, k * 116, 730, k * 128, 830, 11 * k) + lipat(k * 40, 650, k * 60, 740, k * 64, 850, 9 * k)).join('')}" fill="${c.teduh}"/>${kembang.map(([x, y, s], i) => bunga(x, y, s * 1.25, i * 40, ubah(hex, 0.62), ubah(hex, -0.22))).join('')}`)}
${rimpel([[-168, 822], [-90, 846], [-20, 870], [0, 890]], -9, 13, rd, { tepi: 1.1 })}${rimpel([[0, 890], [20, 870], [90, 846], [168, 822]], -9, 13, rd, { tepi: 1.1 })}
${garis('M0 456V888', c, 1.3)}${cermin(() => `<path d="M50 352Q34 400 0 456" fill="none" stroke="${c.garis}" stroke-width="11"/><path d="M50 352Q34 400 0 456" fill="none" stroke="${ubah(hex, 0.5)}" stroke-width="8.400"/><path d="M50 352Q34 400 0 456" fill="none" stroke="${EMAS}" stroke-width="1.800"/>`)}
${cermin((k) => lengan({ longgar: 7, manset: 12, trim: ubah(hex, 0.5), lenganHias: () => [[126, 420, 1], [140, 476, 1.1], [120, 530, 0.9], [148, 570, 1], [142, 630, 0.9], [170, 680, 1.1], [190, 736, 1], [182, 780, 0.8]].map(([x, y, s], i) => bunga(x, y, s * 1.2, i * 30, ubah(hex, 0.62), ubah(hex, -0.22))).join('') }, c, `s${k}`))}
${bros(474, 1.15)}${bros(534, 1)}${bros(594, 0.9)}<path d="M0 482Q10 506 0 526M0 542Q8 564 0 586" stroke="${EMAS}" stroke-width="1.600" fill="none"/>`);
});

/** Kepala beruang kecil. */
const beruang = (x, y, s, w, g, putar = 0) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${putar}) scale(${s})" stroke="${g}" stroke-width="${n(1.2 / s)}"><circle cx="-9" cy="-9" r="5.400" fill="${w}"/><circle cx="9" cy="-9" r="5.400" fill="${w}"/><g stroke="none" fill="${ubah(w, 0.5)}"><circle cx="-9" cy="-9" r="2.600"/><circle cx="9" cy="-9" r="2.600"/></g><ellipse rx="13.500" ry="12" fill="${w}"/><ellipse cy="4.500" rx="6" ry="4.600" fill="${ubah(w, 0.7)}" stroke="none"/><g stroke="none" fill="${g}"><circle cx="-5.500" cy="-1.500" r="1.500"/><circle cx="5.500" cy="-1.500" r="1.500"/><ellipse cy="2.600" rx="2" ry="1.400"/></g><path d="M-2.500 6Q0 8 2.500 6" fill="none" stroke-width="${n(0.9 / s)}" stroke-linecap="round"/></g>`;
const piyama = ([hex, bear, tepi]) => {
  const c = cat(hex);
  const LUAR = [[690, 118], [760, 152], [850, 178], [960, 178], [1080, 170], [1190, 160], [1300, 152], [1400, 146], [1500, 142], [1556, 140]];
  const DALAM = [[690, 0], [850, 0], [920, 0], [950, 6], [1040, 8], [1190, 14], [1300, 18], [1400, 22], [1500, 25], [1556, 26]];
  const celana = `${lewat(LUAR.map(([y, u]) => [u, y]))}Q84 1566 26 1556${lewat([...DALAM].reverse().map(([y, u]) => [u, y]), 'L')}Z`;
  const taburK = [[60, 900], [128, 940], [88, 1010], [36, 1070], [138, 1080], [84, 1140], [130, 1210], [44, 1230], [92, 1290], [128, 1360], [50, 1370], [92, 1440], [126, 1490], [48, 1498]];
  const kaki = (k) => `${isi(c, celana, `c${k}`, `<path d="${lewat(DALAM.map(([y, u]) => [u + 17, y]))}L0 1560V700Z" fill="${c.teduh}"/><path d="${lipat(20, 1100, 80, 1130, 150, 1110, 10)}${lipat(30, 1330, 84, 1360, 142, 1340, 10)}${lipat(28, 1480, 70, 1500, 110, 1486, 8)}${lipat(150, 1200, 110, 1230, 70, 1226, 8)}" fill="${c.teduh}"/>${taburK.map(([x, y], i) => beruang(x, y, 0.95, bear, c.garis, (i * 37) % 40 - 20)).join('')}<path d="M20 1536Q84 1546 146 1536V1570H20Z" fill="${tepi}"/><path d="M20 1536Q84 1546 146 1536" stroke="${c.garis}" stroke-width="1.200" fill="none"/>`)}`;
  const sisi = [[112, 383], [106, 440], [110, 500], [112, 560], [114, 622], [128, 694], [146, 752], [154, 780]];
  const d = setangkup(sisi, 'Q-84 362 -48 354Q-30 400 0 440Q30 400 48 354Q84 362 112 383', 12);
  const tabur = [[-72, 440], [76, 420], [-46, 500], [-88, 560], [44, 480], [-40, 610], [82, 640], [40, 690], [-84, 670], [-44, 730], [108, 720], [-116, 740], [70, 752]];
  const krh = 'M0 440Q34 404 50 351Q74 356 90 370Q92 400 62 424L52 410Q34 436 0 452Z';
  return svg(`${cermin(kaki)}${isi(c, d, 'g', `<path d="M130 400L93 420Q92 520 98 600L124 790H170V400ZM-130 400L-93 420Q-92 520 -98 600L-124 790H-170V400Z" fill="${c.teduh}"/><path d="${[-1, 1].map((k) => lipat(k * 104, 480, k * 80, 500, k * 54, 494, 8 * k) + lipat(k * 60, 690, k * 72, 740, k * 70, 790, 8 * k)).join('')}" fill="${c.teduh}"/>${tabur.map(([x, y], i) => beruang(x, y, 0.95, bear, c.garis, (i * 43) % 44 - 22)).join('')}`)}
<path d="M0 446V790" stroke="${c.garis}" stroke-width="1.300"/><path d="M9 446V789" stroke="${tepi}" stroke-width="2.600"/>${[482, 556, 630, 704].map((y) => kancing(-1, y, bear, c, 5.4)).join('')}
${bidang('M42 520H92V570Q92 584 78 584H56Q42 584 42 570Z', ubah(hex, 0.35), c, 1.300)}<path d="M42 531H92" stroke="${tepi}" stroke-width="3"/>${beruang(67, 556, 1.25, bear, c.garis)}
${cermin((k) => lengan({ longgar: 17, manset: 24, trim: tepi, lenganHias: () => [[132, 430], [122, 490], [156, 520], [138, 580], [166, 630], [160, 690], [200, 712], [194, 764]].map(([x, y], i) => beruang(x, y, 0.9, bear, c.garis, (i * 51) % 50 - 25)).join('') }, c, `s${k}`))}
${cermin(() => `${bidang(krh, ubah(hex, 0.35), c, 1.500)}<path d="M50 358Q70 362 83 374Q82 396 62 414L52 402Q36 426 8 442" stroke="${tepi}" stroke-width="2.600" fill="none"/>`)}${pita(0, 452, 0.66, tepi, c.garis)}`);
};

const putri = ([hex, tua]) => {
  const c = cat(hex);
  const p = { ...cat('#fffcfa'), teduh: ubah(hex, 0.45), garis: c.garis };
  const r = { dasar: '#fffcfa', teduh: ubah(hex, 0.35), garis: c.garis };
  const LH = 'Q-86 362 -66 360C-70 400 -40 432 0 424C40 432 70 400 66 360Q86 362 112 383';
  // Tirai rok: dua lembar terbuka di tengah, memperlihatkan lapisan rimpel.
  const tepiT = Array.from({ length: 18 }, (_, i) => { const v = i / 17; return titik(0.05 + 0.62 * v ** 1.25, v * 0.95); });
  const tirai = (k) => { const D = `${lewat(tepiT)}${lewat(datar(0.95, 0.67, 1, 8), 'L')}${lewat(Array.from({ length: 10 }, (_, i) => titik(1, 0.95 - (i / 9) * 0.95)), 'L')}Z`; return `${isi(c, D, `t${k}`, `<path d="${[[0.4, 0.62], [0.62, 0.8], [0.84, 0.94]].map(([a, b]) => lipat(...titik(a * 0.8, 0.06), ...titik(b * 0.92, 0.5), ...titik(b, 0.98), 10)).join('')}" fill="${c.teduh}"/>${[[0.5, 0.45], [0.74, 0.6], [0.8, 0.26], [0.86, 0.82], [0.66, 0.8]].map(([t, v], i) => kilau(...titik(t, v), [1, 0.8, 0.7, 1, 0.7][i])).join('')}`)}${rimpel([...tepiT].reverse(), 13, 14, r)}`; };
  const lapis = [0.3, 0.5, 0.7, 0.88].reverse().map((v, i) => rimpel(datar(v, -0.72, 0.72, 30), 44, 13, { dasar: i % 2 ? '#fffcfa' : ubah(hex, 0.62), teduh: ubah(hex, 0.3), garis: c.garis })).join('');
  return svg(`${rok({ ...p, dasar: '#fffcfa', dalam: ubah(hex, 0.1) }, { bawah: rimpel(datar(0.97, -0.985, 0.985, 40), 34, 26, r, { renda: tua }) })}${lapis}${cermin(tirai)}
${isi(c, `M112 383C106 420 108 480 107 540Q100 590 88 632Q0 650 -88 632Q-100 590 -107 540C-108 480 -106 420 -112 383${LH}Z`, 'g', `<path d="${SISI_TEDUH}" fill="${c.teduh}"/><path d="M-36 410Q-30 540 0 660Q30 540 36 410Z" fill="#fffcfa"/>`)}
<path d="M-36 424Q-30 540 0 646Q30 540 36 424" fill="none" stroke="${c.garis}" stroke-width="1.300"/><path d="M-30 460L28 484M30 460L-28 484M-25 498L22 522M25 498L-22 522M-19 536L16 560M19 536L-16 560" stroke="${tua}" stroke-width="2.600" stroke-linecap="round"/>
${rimpel([[-66, 362], [-60, 398], [-34, 420], [0, 424], [34, 420], [60, 398], [66, 362]], 13, 17, r)}${cermin(balon(c, p.dasar, r, [[128, 420], [154, 456], [122, 480]].map(([x, y]) => kilau(x, y, 0.8)).join('')))}
${bidang('M-90 616Q0 636 90 616L92 644Q0 664 -92 644Z', tua, c, 1.500)}${pita(0, 634, 1.45, tua, c.garis)}${mutiara(0, 636, c, 6)}${cermin(() => pita(...titik(0.42, 0.52).map(n), 0.72, tua, c.garis))}${pita(0, 428, 0.7, tua, c.garis)}`);
};

const bootsMotor = (hex) => {
  const c = cat(hex);
  const sol = cat('#3d3943');
  const LUAR = [[120, 1242], [125, 1290], [122, 1350], [114, 1420], [108, 1480], [110, 1530], [117, 1572], [127, 1612], [129, 1640]];
  const DALAM = [[27, 1640], [30, 1606], [37, 1566], [40, 1526], [40, 1480], [38, 1420], [34, 1350], [32, 1290], [32, 1242]];
  const d = `${lewat(LUAR)}L27 1640${lewat(DALAM, 'L')}Q74 1254 120 1242Z`;
  const tali = (y, a, b) => `${bidang(`M${a} ${y}Q${(a + b) / 2} ${y + 9} ${b} ${y - 2}V${y + 15}Q${(a + b) / 2} ${y + 26} ${a} ${y + 17}Z`, c.teduh, c, 1.300)}<rect x="${(a + b) / 2 + 8}" y="${y + 1}" width="19" height="21" rx="3" fill="${EMAS}" stroke="${c.garis}" stroke-width="1.200"/><rect x="${(a + b) / 2 + 13}" y="${y + 6}" width="9" height="11" fill="${c.dalam}"/>`;
  const satu = (k) => `<path d="M22 1632H133L135 1668Q134 1678 124 1680H33Q22 1680 21 1670Z" fill="${sol.dasar}" stroke="${c.garis}" stroke-width="1.600" stroke-linejoin="round"/><path d="M26 1650H131" stroke="${sol.terang}" stroke-width="2"/><path d="M36 1680V1668M54 1680V1668M72 1680V1668M90 1680V1668M108 1680V1668" stroke="${c.garis}" stroke-width="1.600"/>${isi(c, d, `z${k}`, `<path d="${lewat(DALAM.map(([u, y]) => [u + 14, y]))}L0 1240V1650Z" fill="${c.teduh}"/><path d="${lipat(112, 1470, 84, 1488, 48, 1478, 9)}${lipat(108, 1510, 80, 1526, 46, 1518, 8)}${lipat(116, 1390, 90, 1404, 60, 1398, 7)}" fill="${c.dalam}"/><path d="M106 1270Q110 1340 101 1410" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".3"/><path d="M98 1584Q112 1592 116 1606" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".34"/><path d="M28 1618Q78 1604 130 1618V1650H28Z" fill="${c.teduh}" opacity=".7"/>`)}${garis('M30 1604Q78 1588 124 1604', c, 1.200)}${tali(1262, 31, 123)}${tali(1330, 32, 123)}${tali(1536, 40, 111)}<path d="M50 1300Q56 1420 58 1530" stroke="${c.garis}" stroke-width="4" fill="none"/><path d="M50 1300Q56 1420 58 1530" stroke="#d9d4dc" stroke-width="2.200" stroke-dasharray="2.500 2" fill="none"/>`;
  return svg(cermin(satu));
};

const loreng = ([hex, a, b, d2]) => {
  const c = cat(hex);
  const sisi = [[112, 383], [104, 440], [107, 500], [104, 560], [100, 612], [110, 664], [120, 704], [126, 730]];
  const noda = (T, w) => `<path d="${T.map(([x, y, s, f]) => `M${x - 24 * s} ${y}C${x - 26 * s} ${y - 14 * s} ${x - 8 * s} ${y - 10 * s * f} ${x} ${y - 16 * s}C${x + 12 * s} ${y - 20 * s} ${x + 30 * s} ${y - 12 * s} ${x + 26 * s} ${y}C${x + 34 * s} ${y + 10 * s} ${x + 12 * s} ${y + 8 * s * f} ${x + 6 * s} ${y + 15 * s}C${x - 6 * s} ${y + 20 * s} ${x - 14 * s} ${y + 8 * s} ${x - 24 * s} ${y}Z`).join('')}" fill="${w}"/>`;
  const G = (k, o) => Array.from({ length: k }, (_, i) => [-125 + ((i * 0.618 + o * 0.27) % 1) * 250, 384 + ((i + 0.5) / k) * 350, 0.78 + ((i * 7 + o) % 5) * 0.14, i % 2 ? 1.4 : 0.4]);
  const motif = `${noda(G(19, 1), a)}${noda(G(15, 5), b)}${noda(G(13, 8), d2)}`;
  const L = 'M108 380C128 386 146 408 153 446Q159 484 162 522Q130 536 96 526C93 482 96 430 102 396Z';
  return svg(`${isi(c, setangkup(sisi, LEHER, 10), 'g', `${motif}<path d="M130 400L93 420Q92 500 92 560L90 620L108 740H150V400ZM-130 400L-93 420Q-92 500 -92 560L-90 620L-108 740H-150V400Z" fill="${c.garis}" opacity=".16"/><path d="${[-1, 1].map((k) => lipat(k * 104, 470, k * 82, 490, k * 56, 484, 7 * k) + lipat(k * 100, 610, k * 76, 640, k * 52, 646, 7 * k)).join('')}" fill="${c.garis}" opacity=".16"/>`)}${jahit('M-120 720Q0 730 120 720', c.garis, 0.6)}
${cermin((k) => `${isi(c, L, `s${k}`, `<g transform="translate(130 20)">${motif}</g><path d="M96 526C93 482 96 430 102 396L116 400C108 440 110 490 114 540Z" fill="${c.garis}" opacity=".18"/>`)}${jahit('M99 515Q130 526 160 511', c.garis, 0.6)}`)}<path d="M-48 354Q-34 384 0 396Q34 384 48 354" fill="none" stroke="${c.garis}" stroke-width="11"/><path d="M-48 354Q-34 384 0 396Q34 384 48 354" fill="none" stroke="${b}" stroke-width="8"/>`);
};

const rokPanjang = (hex) => denganPola({ ATAS: 685, BAWAH: 1400, LEBAR: [[684, 111], [733, 138], [795, 172], [850, 194], [910, 208], [1000, 226], [1100, 240], [1250, 256], [1440, 272]] }, () => {
  const c = cat(hex);
  let rusuk = '';
  for (let t = -0.96; t <= 0.97; t += 0.064) rusuk += lewat(Array.from({ length: 9 }, (_, j) => titik(t, 0.05 + j * 0.12)));
  return svg(`${rok(c, { isi: `<path d="${rusuk}" stroke="${c.dalam}" stroke-width="1.300" fill="none" opacity=".45"/>` })}${jahit(lewat(datar(0.965, -0.985, 0.985)), c.garis, 0.7)}<path d="${luas(-0.004, 0.044, -1, 1)}" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.500" stroke-linejoin="round"/>${[-0.62, 0.62].map((t) => { const [x, y] = titik(t, 0.02); return `<path d="M${n(x - 4)} ${n(y - 18)}h8v38h-8Z" fill="${c.terang}" stroke="${c.garis}" stroke-width="1.200"/>`; }).join('')}
${[0.02, 0.1, 0.19, 0.28, 0.37, 0.46].map((v) => { const [x, y] = titik(0, v); return kancing(x, n(y), ubah(hex, 0.55), c, 5.6); }).join('')}${garis(lewat(Array.from({ length: 9 }, (_, i) => titik(0.045, 0.045 + i * 0.119))), c, 1.200)}${[-1, 1].map((s) => { const [x, y] = titik(s * 0.55, 0.15); return `${bidang(`M${n(x - 27)} ${n(y)}h54v50q0 12 -12 14h-30q-12 -2 -12 -14Z`, c.dasar, c, 1.400)}${bidang(`M${n(x - 29)} ${n(y - 5)}h58v16l-29 9l-29 -9Z`, c.terang, c, 1.300)}${kancing(n(x), n(y + 8), ubah(hex, 0.55), c, 3.6)}`; }).join('')}`);
});

const basket = ([hex, strip]) => {
  const c = cat(hex);
  const LUAR = [[688, 111], [733, 139], [795, 170], [850, 184], [930, 190], [1020, 194], [1100, 197]];
  const DALAM = [[688, 0], [850, 0], [905, 0], [940, 8], [1020, 9], [1100, 10]];
  const d = `${lewat(LUAR.map(([y, u]) => [u, y]))}Q104 1118 10 1104${lewat([...DALAM].reverse().map(([y, u]) => [u, y]), 'L')}Z`;
  const kaki = (k) => isi(c, d, `k${k}`, `<path d="M0 700V1110H34Q22 980 14 860Z" fill="${c.teduh}"/><path d="${lipat(20, 900, 70, 960, 90, 1106, 14)}${lipat(130, 780, 116, 900, 128, 1106, 12)}" fill="${c.teduh}"/><path d="${lewat(LUAR.map(([y, u]) => [u - 13, y]))}" stroke="${strip}" stroke-width="15" fill="none"/><path d="${lewat(LUAR.map(([y, u]) => [u - 27, y]))}" stroke="${strip}" stroke-width="3" fill="none"/><path d="M0 1086Q104 1100 210 1080" stroke="${strip}" stroke-width="13" fill="none"/>`);
  return svg(`${cermin(kaki)}${garis('M0 712V900', c, 1.300)}${bidang('M-111 684Q0 714 111 684L122 710Q0 742 -122 710Z', c.dasar, c, 1.600)}<path d="${Array.from({ length: 29 }, (_, i) => { const u = -106 + i * 7.6; const y = 698 - (u / 111) ** 2 * 13; return `M${n(u)} ${n(y + 5)}L${n(u * 1.07)} ${n(y + 24)}`; }).join('')}" stroke="${c.dalam}" stroke-width="1.100" opacity=".7"/><path d="M-6 714Q-18 750 -14 784M6 714Q16 744 11 772" stroke="${c.garis}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-6 714Q-18 750 -14 784M6 714Q16 744 11 772" stroke="${PUTIH}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
};

const kupluk = (hex) => {
  const c = cat(hex);
  const d = 'M-94 150C-104 96 -66 54 -4 52C62 50 104 92 95 150Q0 128 -94 150Z';
  const lipatan = [[-99, 176], [-50, 160], [0, 155], [50, 160], [99, 176]];
  const atas = [[-101, 140], [-50, 123], [0, 118], [50, 123], [101, 140]];
  const pinggir = `${lewat(atas)}L103 172Q102 178 98 178${lewat([...lipatan].reverse().slice(1, -1).concat([[-98, 178]]), 'L')}Q-103 178 -103 172Z`;
  let rib = '';
  for (let i = -9; i <= 9; i++) { const a = i * 10.6; const e = -1 * (1 - (i / 9.5) ** 2); rib += `M${n(a * 0.98)} ${n(140 + e * 20)}Q${n(a * 1.04)} 92 ${n(a * 0.34)} 55`; }
  let ribP = '';
  for (let i = -12; i <= 12; i++) { const u = i * 8.1; const y = 118 + (u / 101) ** 2 * 22; ribP += `M${n(u)} ${n(y + 4)}L${n(u * 0.99)} ${n(y + 34)}`; }
  return svg(`<g transform="rotate(-2 0 140)">${isi(c, d, 'k', `<path d="${rib}" stroke="${c.dalam}" stroke-width="2.200" fill="none" opacity=".55"/><path d="M96 60Q112 120 92 160H60Q92 110 66 62Z" fill="${c.teduh}" opacity=".8"/><path d="M-72 104Q-60 76 -30 66" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".28"/>`)}${isi({ ...c, dasar: ubah(hex, 0.14) }, pinggir, 'p', `<path d="${ribP}" stroke="${c.dalam}" stroke-width="2" fill="none" opacity=".6"/>`)}<path d="M52 134L78 139L76 160L51 155Z" fill="${PUTIH}" stroke="${c.garis}" stroke-width="1.200" stroke-linejoin="round"/>${bunga(64, 147, 0.95, 0, '#f7b58a', '#d9704a')}</g>`);
};

/** Tumpukan gelang di pergelangan kanan layar; pergelangannya u 193-222 di y 816. */
const gelang = ([a, b, d2]) => {
  const g = '#5a4040';
  const lingkar = (y, w, t, u1, u2) => `<path d="M${u1} ${y}Q${(u1 + u2) / 2} ${y + 11} ${u2} ${y - 5}" stroke="${g}" stroke-width="${t + 2.4}" fill="none" stroke-linecap="round"/><path d="M${u1} ${y}Q${(u1 + u2) / 2} ${y + 11} ${u2} ${y - 5}" stroke="${w}" stroke-width="${t}" fill="none" stroke-linecap="round"/><path d="M${u1 + 5} ${y + 1.5}Q${u1 + 11} ${y + 4.500} ${u1 + 17} ${y + 4}" stroke="#fff" stroke-width="${n(t * 0.34)}" fill="none" opacity=".75" stroke-linecap="round"/>`;
  const manik = Array.from({ length: 6 }, (_, i) => { const u = 182 + i * 6.3; const k = i / 5; return `<circle cx="${n(u)}" cy="${n(791 + 20 * k * (1 - k) - 5 * k)}" r="3.900" fill="${[a, PUTIH, d2][i % 3]}" stroke="${g}" stroke-width="1"/>`; }).join('');
  return svg(`${lingkar(778, EMAS, 3.2, 173, 212)}${manik}${lingkar(804, b, 5.4, 187, 218)}${lingkar(813, EMAS, 3, 190, 221)}${lingkar(821, a, 5.4, 192, 224)}<path d="M204 828V836M213 827V838" stroke="${g}" stroke-width="1.200"/><g transform="translate(203 840) scale(.42)"><path d="M0 8C-14 -2 -12 -12 -5 -11C-2 -10.500 -.6 -8 0 -6C.6 -8 2 -10.500 5 -11C12 -12 14 -2 0 8Z" fill="${d2}" stroke="${g}" stroke-width="2.400"/></g><g transform="translate(214 843) scale(.5)" stroke="${g}" stroke-width="2.200"><circle r="8" fill="${EMAS}"/><path d="M0 1V8" /></g>`);
};

const layangan = ([a, b, d2]) => {
  const g = '#5a4040';
  const [x, y] = [344, 520];
  const W = [['0 -92', '62 -18', a], ['62 -18', '0 92', b], ['0 92', '-62 -18', a], ['-62 -18', '0 -92', b]];
  const ekor = 'M344 612C366 646 326 676 350 712C370 742 334 764 348 796';
  return svg(`<path d="M218 868C262 800 282 690 344 540" stroke="#fffaf4" stroke-width="3.400" fill="none"/><path d="M218 868C262 800 282 690 344 540" stroke="${g}" stroke-width="1.500" fill="none"/>
<path d="${ekor}" stroke="${g}" stroke-width="2" fill="none"/>${[[350, 642, 24], [340, 680, -30], [354, 722, 30], [343, 760, -20], [348, 796, 10]].map(([u, v, r], i) => `<g transform="translate(${u} ${v}) rotate(${r})"><path d="M0 0L-15 -8V8ZM0 0L15 -8V8Z" fill="${[d2, a, b][i % 3]}" stroke="${g}" stroke-width="1.400" stroke-linejoin="round"/><circle r="2.600" fill="${g}"/></g>`).join('')}
<g transform="translate(${x} ${y}) rotate(12)">${W.map(([p, q, w]) => `<path d="M0 -18L${p}L${q}Z" fill="${w}"/>`).join('')}<path d="M0 -92L62 -18L0 92L-62 -18Z" fill="none" stroke="${g}" stroke-width="2.200" stroke-linejoin="round"/><path d="M0 -92V92M-62 -18Q0 -34 62 -18" stroke="${g}" stroke-width="1.600" fill="none"/>${bunga(0, -20, 2.9, 0, PUTIH, d2)}</g>
<g transform="translate(214 866) rotate(-24)"><rect x="-13" y="-7" width="26" height="14" rx="4" fill="#d9a86c" stroke="${g}" stroke-width="1.500"/><path d="M-6 -7V7M-1 -7V7M4 -7V7" stroke="#fffaf4" stroke-width="2"/></g>`);
};

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const CERITA = {
  'dress_putri-duyung': [{ turquoise: ['#4fc3bd', '#8fe0dc', '#f9b9c6'], 'biru-muda': ['#7fb2ea', '#b9d6f7', '#f9c4d0'], lavender: ['#a994e0', '#d0c0f4', '#f7c1d6'], kuning: ['#f0c95e', '#fae39f', '#f7b08a'], pink: ['#f29bb2', '#fbc8d4', '#fff0e2'] }, duyung],
  dress_kebaya: [{ 'biru-muda': ['#8fb9ea', '#46609c', '#f0c065'], turquoise: ['#6fcac2', '#2f6d73', '#f2b46a'], kuning: ['#f5d47c', '#8a5638', '#e2785a'], putih: ['#fbf3e8', '#8a5a48', '#d99a4e'], merah: ['#c9505e', '#5a3a44', '#ecbf62'] }, kebaya],
  'dress_piyama-beruang': [{ asli: ['#fdf3e2', '#c58f63', '#e59a86'], 'biru-muda': ['#cfe3f7', '#c08a5e', '#6f96cc'], kuning: ['#fbe6a6', '#c08a5e', '#e39a4e'], lavender: ['#ded2f5', '#b98a70', '#9179c8'] }, piyama],
  'dress_majalah-putri': [{ 'biru-muda': ['#8fbdf0', '#4d78c4'], kuning: ['#f8d977', '#dd9440'], lavender: ['#bda7ec', '#7a5cc0'], turquoise: ['#7fd4cc', '#2f8f90'], pink: ['#f7a9c0', '#d9587c'] }, putri],
  'shoes_boots-motor': [{ hitam: '#4a4551', cokelat: '#8a5a40', putih: '#f4ecdf', merah: '#a83c48' }, bootsMotor],
  'top_kaos-loreng': [{ olive: ['#a3a878', '#737a4c', '#c9b98c', '#4f5238'], cokelat: ['#c9a883', '#94694a', '#ead6b4', '#60453a'], 'biru-muda': ['#a9c6e4', '#6f93c0', '#e3eef8', '#4a6694'], pink: ['#f4bccb', '#e48aa3', '#fde6ea', '#b8607c'] }, loreng],
  'bottom_rok-panjang-tebal': [{ cokelat: '#8a6148', olive: '#7d8054', hitam: '#4a4551', navy: '#46588f' }, rokPanjang],
  'bottom_celana-basket': [{ navy: ['#46588f', '#f4dc8f'], kuning: ['#f4cb52', '#fffaf0'], merah: ['#c4414f', '#fffaf0'], hitam: ['#4a4551', '#8fbdf0'] }, basket],
  'acc-head_kupluk': [{ abu: '#a3a3ab', cokelat: '#8a6148', kuning: '#f0c95e', turquoise: '#62c3bc', pink: '#f3a5ba', hitam: '#4a4551' }, kupluk],
  'acc-hand_gelang-tumpuk': [{ asli: ['#f3a5ba', '#7fb6ea', '#f6c844'], turquoise: ['#62c9c1', '#f9b9c6', '#a994e0'], merah: ['#c4414f', '#f0a060', '#f6c844'] }, gelang],
  'acc-hand_layangan': [{ asli: ['#f46d5e', '#f9cf5a', '#5fa8e6'], 'biru-muda': ['#6fa8e8', '#fffaf0', '#f9b04e'], pink: ['#f58fae', '#fdebc4', '#9a7fe0'] }, layangan],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(CERITA)) Object.entries(warna).forEach(([w, x], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(x).replace('gaun.mjs; ubah', 'cerita.mjs; ubah')));
console.log(`${Object.keys(CERITA).length} barang cerita di ${OUT}`);
