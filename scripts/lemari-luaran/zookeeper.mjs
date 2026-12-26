#!/usr/bin/env node
/**
 * Baju penjaga kebun binatang, digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/zookeeper.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Seragam, Topi Safari, Boots Karet, dan Ember Pakan. Tanpa nama atau logo
 * kebun binatang mana pun.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cermin, svg } from './gaun.mjs';
import { bidang, cat, garis, jahit, kancing, lewat, lipat, n, ubah } from './luaran.mjs';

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


const DAUN = '#7fae6a';
/** Jejak kaki hewan. */
const jejak = (x, y, z, w) => `<g transform="translate(${x} ${y}) scale(${z})" fill="${w}"><path d="M0 2C8 2 13 9 11 15C9 20 4 17 0 17C-4 17 -9 20 -11 15C-13 9 -8 2 0 2Z"/><ellipse cx="-12" cy="0" rx="4" ry="5.500" transform="rotate(-24 -12 0)"/><ellipse cx="-4.500" cy="-7" rx="4" ry="6"/><ellipse cx="4.500" cy="-7" rx="4" ry="6"/><ellipse cx="12" cy="0" rx="4" ry="5.500" transform="rotate(24 12 0)"/></g>`;

const seragam = ([hex, bawah, syal]) => {
  const c = cat(hex);
  const b = cat(bawah);
  const y = cat(syal);
  const kulit = cat('#8a5a40');
  const sisi = [[112, 383], [110, 440], [111, 520], [106, 590], [104, 640], [112, 690]];
  const LUAR = [[690, 114], [740, 144], [795, 168], [850, 178], [950, 180], [1040, 178], [1120, 174]];
  const DALAM = [[690, 0], [905, 0], [950, 6], [1040, 14], [1120, 20]];
  const L = 'M106 381C134 384 154 408 163 446C172 490 180 535 187 578Q148 596 108 581C98 530 94 450 100 396Z';
  return svg(`${cermin((k) => kaki(b, LUAR, DALAM, `c${k}`, `<path d="${lipat(60, 730, 70, 800, 74, 880, 8)}${lipat(16, 900, 62, 922, 118, 902, 10)}${lipat(40, 1120, 50, 1040, 44, 980, 8)}" fill="${b.teduh}"/><path d="M0 1086Q100 1104 200 1080V1150H0Z" fill="${b.terang}"/><path d="M0 1086Q100 1104 200 1080" stroke="${b.garis}" stroke-width="1.300" fill="none"/>`))}${cermin(() => `${garis('M104 726Q122 772 160 796', b, 1.4)}${bidang('M112 886L178 878L181 968Q182 980 170 982L128 986Q116 986 115 974Z', b.dasar, b, 1.4)}${bidang('M109 876L180 867L181 892L146 908L110 900Z', b.terang, b, 1.4)}${kancing(146, 897, EMAS, b, 4)}`)}${garis('M0 716V905', b, 1.4)}
${isi(c, setangkup(sisi, LEHER, 10), 'g', `${teduhSisi(c, sisi)}${kerut(c)}`)}${cermin((k) => `${isi(c, L, `l${k}`, `<path d="M100 396L116 402Q112 480 124 610H90Z" fill="${c.teduh}"/><path d="M90 548Q150 566 200 544V610H90Z" fill="${c.terang}"/><path d="M90 548Q150 566 200 544" stroke="${c.garis}" stroke-width="1.300" fill="none"/>`)}${bidang('M62 362L112 380L136 396L130 408L104 396L58 378Z', c.terang, c, 1.3)}${kancing(121, 398, EMAS, c, 4)}`)}
<path d="M-10 420V700M10 420V700" stroke="${c.garis}" stroke-width="1.200"/>${[520, 572, 624].map((v) => kancing(0, v, EMAS, c, 5)).join('')}${cermin(() => `${bidang('M36 508H90V566Q90 574 82 574H44Q36 574 36 566Z', c.dasar, c, 1.4)}${bidang('M33 500H93V518L63 530L33 518Z', c.terang, c, 1.4)}${kancing(63, 520, EMAS, c, 3.8)}`)}
${bidang('M-88 542H-38V562H-88Z', PUTIH, c, 1.3)}${jejak(-78, 551, 0.42, DAUN)}<path d="M-66 549H-46M-66 555H-52" stroke="${c.dalam}" stroke-width="2.600" stroke-linecap="round"/><circle cx="140" cy="492" r="19" fill="${DAUN}" stroke="${c.garis}" stroke-width="1.500"/><circle cx="140" cy="492" r="15" fill="none" stroke="${PUTIH}" stroke-width="1.300" stroke-dasharray="3 2.500"/>${jejak(140, 489, 0.72, PUTIH)}
${bidang('M-107 676Q0 704 107 676L117 708Q0 738 -117 708Z', kulit.dasar, kulit, 1.6)}${jahit('M-107 684Q0 711 107 684M-113 702Q0 731 113 702', EMAS, 0.7)}${bidang('M-17 690H17V726H-17Z', EMAS, kulit, 1.6)}${bidang('M-10 697H10V719H-10Z', kulit.dasar, kulit, 1.2)}
<g transform="translate(-84 716)"><circle r="11" fill="none" stroke="${kulit.garis}" stroke-width="5"/><circle r="11" fill="none" stroke="${PERAK}" stroke-width="2.800"/>${[[-14, EMAS], [6, PERAK], [24, EMAS]].map(([r, w]) => `<g transform="rotate(${r}) translate(0 11)"><path d="M-2.500 0H2.500V26H8V31H2.500V36H-2.500Z" fill="${w}" stroke="${kulit.garis}" stroke-width="1.100" stroke-linejoin="round"/><circle r="5.500" fill="${w}" stroke="${kulit.garis}" stroke-width="1.100"/></g>`).join('')}</g>
${cermin(() => bidang('M0 412Q34 390 47 347Q68 350 84 366Q76 404 48 432L30 406Q18 412 0 412Z', c.terang, c, 1.6))}${cermin(() => bidang('M4 432C18 450 34 474 38 500L18 494L6 504C6 480 2 456 -4 440Z', y.teduh, y, 1.5))}${bidang('M-50 372Q-30 404 0 416Q30 404 50 372L56 388Q34 426 0 440Q-34 426 -56 388Z', y.dasar, y, 1.6)}${[[-36, 400], [34, 402], [-18, 419], [20, 418]].map(([p, q], i) => `<circle cx="${p}" cy="${q}" r="2.600" fill="${PUTIH}" opacity=".${9 - i % 2}"/>`).join('')}${bidang('M-13 420Q0 414 13 420Q17 434 13 446Q0 452 -13 446Q-17 434 -13 420Z', y.dasar, y, 1.6)}`);
};

const topiSafari = ([hex, pitaW]) => {
  const c = cat(hex);
  const p = cat(pitaW);
  const LIDAH = 'M-158 158C-150 132 -100 118 0 118C100 118 150 132 158 158C120 178 60 184 0 184C-60 184 -120 178 -158 158Z';
  const MAHKOTA = 'M-96 148C-98 104 -84 62 -52 50C-30 43 -14 54 0 54C14 54 30 43 52 50C84 62 98 104 96 148C60 162 -60 162 -96 148Z';
  return svg(`<g transform="rotate(-3 0 140)">${isi(c, LIDAH, 'l', `<path d="M-160 150Q0 186 160 150V130H-160Z" fill="${c.dalam}" opacity=".55"/>`)}${jahit('M-146 160C-100 174 -50 177 0 177C50 177 100 174 146 160', c.garis, 0.7)}${isi(c, MAHKOTA, 'm', `<path d="M58 40Q84 100 74 170H120V40Z" fill="${c.teduh}"/><path d="M-12 52Q-4 84 -26 100M12 52Q6 78 22 92" stroke="${c.dalam}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/><path d="M-76 96Q-68 72 -48 64" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".25"/><path d="M-110 118Q0 146 110 118V170H-110Z" fill="${p.dasar}"/><path d="M-110 118Q0 146 110 118" stroke="${c.garis}" stroke-width="1.400" fill="none"/>`)}
<g transform="translate(66 128) rotate(24)"><path d="M0 14C-16 0 -14 -24 0 -40C14 -24 16 0 0 14Z" fill="${DAUN}" stroke="${c.garis}" stroke-width="1.500"/><path d="M0 12V-30M0 -4L-7 -12M0 -4L7 -12M0 -15L-6 -22M0 -15L6 -22" stroke="${PUTIH}" stroke-width="1.500" fill="none"/></g><circle cx="66" cy="136" r="7" fill="${EMAS}" stroke="${c.garis}" stroke-width="1.300"/></g>`);
};

const bootsKaret = (hex) => {
  const c = cat(hex);
  const sol = cat(ubah(hex, -0.4));
  return svg(cermin((k) => {
    const d = 'M34 1300Q77 1316 121 1300C121 1360 117 1430 112 1490C112 1524 128 1556 134 1600Q138 1634 126 1650H30Q20 1630 25 1600C32 1556 42 1524 40 1490C38 1430 34 1360 34 1300Z';
    return `${bidang('M35 1300Q78 1284 120 1300Q78 1318 35 1300Z', c.dalam, c, 1.5)}${isi(c, d, `z${k}`, `<path d="M20 1290H46Q50 1400 54 1490Q54 1570 48 1660H20Z" fill="${c.teduh}"/><path d="M20 1334Q78 1350 134 1332V1290H20Z" fill="${c.terang}"/><path d="M20 1334Q78 1350 134 1332" stroke="${c.garis}" stroke-width="1.300" fill="none"/><path d="${lipat(114, 1484, 84, 1500, 46, 1488, 9)}${lipat(114, 1514, 86, 1530, 44, 1520, 7)}" fill="${c.dalam}"/><path d="M108 1356Q108 1410 102 1460" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".45"/><path d="M98 1564Q114 1576 117 1600" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".45"/>`)}${bidang('M23 1632Q78 1650 134 1632L135 1654Q130 1670 78 1672Q28 1670 22 1654Z', sol.dasar, c, 1.6)}${jejak(78, 1392, 1, PUTIH)}`;
  }));
};

const ember = (hex) => {
  const c = cat(hex);
  const g = c.garis;
  const wortel = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-3 -40Q-16 -58 -12 -70Q-2 -62 0 -44Q2 -66 12 -74Q16 -58 4 -40Z" fill="${DAUN}" stroke="${g}" stroke-width="1.300" stroke-linejoin="round"/><path d="M-13 -36Q0 -46 13 -36Q14 0 0 34Q-14 0 -13 -36Z" fill="#f59a4c" stroke="${g}" stroke-width="1.500" stroke-linejoin="round"/><path d="M-10 -22H-1M10 -10H2" stroke="#d97a30" stroke-width="2" stroke-linecap="round"/></g>`;
  const pisang = '<path d="M250 962C262 940 266 922 262 902L271 899C284 926 280 958 264 984Z" fill="#fbd95e" stroke="G" stroke-width="1.500" stroke-linejoin="round"/><path d="M262 902L271 899L269 890L262 892Z" fill="#8a5a40" stroke="G" stroke-width="1.100"/>'.replaceAll('G', g);
  return svg(`<path d="M194 984C194 910 202 880 219 874C250 878 288 910 294 984" stroke="${g}" stroke-width="5.500" fill="none"/><path d="M194 984C194 910 202 880 219 874C250 878 288 910 294 984" stroke="${PERAK}" stroke-width="3" fill="none"/>
<g transform="translate(22 0)">${bidang('M168 984Q222 966 276 984Q222 1004 168 984Z', c.dalam, c, 1.5)}${wortel(196, 976, -16)}${wortel(222, 970, 6)}${pisang}${isi(c, 'M168 984Q222 1004 276 984L262 1078Q222 1094 182 1078Z', 'e', `<path d="M248 980L236 1100H290V980Z" fill="${c.teduh}"/><path d="M184 1006L192 1062" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".4"/>`)}<path d="M166 984Q222 1006 278 984" stroke="${g}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M166 984Q222 1006 278 984" stroke="${c.terang}" stroke-width="6" fill="none" stroke-linecap="round"/>${jejak(222, 1038, 1.25, PUTIH)}</g>
<g transform="translate(219 876)"><rect x="-15" y="-6" width="30" height="12" rx="5" fill="#c98f5a" stroke="${g}" stroke-width="1.400"/></g>`);
};

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const TREN = {
  'dress_penjaga-satwa': [{ cokelat: ['#dcbf92', '#7f8658', '#5fa08a'], 'biru-muda': ['#a9caef', '#46588f', '#f3c652'], 'hijau-tua': ['#8fae80', '#a98261', '#f3c652'] }, seragam],
  'acc-head_topi-safari': [{ cokelat: ['#dcbf92', '#8a5a40'], 'biru-muda': ['#a9caef', '#46588f'], 'hijau-tua': ['#8fae80', '#7a5a42'] }, topiSafari],
  'shoes_boots-karet': [{ 'hijau-tua': '#5f9a72', 'biru-muda': '#7fb2ea', kuning: '#f3c652', merah: '#d9606c' }, bootsKaret],
  'acc-hand_ember-pakan': [{ 'biru-muda': '#7fb2ea', kuning: '#f3c652', mint: '#8fd3bb' }, ember],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(TREN)) Object.entries(warna).forEach(([w, x], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(x).replace('gaun.mjs; ubah', 'zookeeper.mjs; ubah')));
console.log(`${Object.keys(TREN).length} barang zoo keeper di ${OUT}`);
