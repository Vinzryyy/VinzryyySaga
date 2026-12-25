#!/usr/bin/env node
/**
 * Topi pet (flat cap) yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/topi.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Satu bentuk, tiga kain: suede polos, kotak-kotak kecil, dan perca.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { svg } from './gaun.mjs';
import { bunga } from './hiasan.mjs';
import { cat, garis, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const MAHKOTA = 'M-96 166C-114 148 -113 114 -86 95C-54 74 50 71 84 92C113 111 114 148 96 166C78 154 44 166 0 167C-44 166 -78 154 -96 166Z';
const LIDAH = 'M-88 153C-74 178 -38 191 0 192C38 191 74 178 88 153L60 146H-60Z';
const JAHITAN = 'M-52 80C-68 104 -72 132 -68 158M52 78C68 102 72 132 68 158';

/** `kain(c)`: motif di atas warna dasar, sudah terpotong ke bentuk topinya. */
const topi = (hex, kain, { lidah = hex, jahit = null, panel = true } = {}) => {
  const c = cat(hex);
  const l = cat(lidah);
  const benang = jahit || c.terang;
  return svg(`<g transform="rotate(-3 0 140)"><clipPath id="m"><path d="${MAHKOTA}"/></clipPath><clipPath id="l"><path d="${LIDAH}"/></clipPath>
<path d="${LIDAH}" fill="${l.dasar}"/><g clip-path="url(#l)">${lidah === hex ? kain(c) : ''}<path d="M-100 150C-44 172 44 172 100 150V140H-100Z" fill="${l.garis}" opacity=".34"/><path d="M-79 166C-40 185 40 185 79 166" stroke="${benang}" stroke-width="1.300" stroke-dasharray="4.500 3.200" fill="none" opacity=".85"/></g><path d="${LIDAH}" fill="none" stroke="${l.garis}" stroke-width="1.700" stroke-linejoin="round"/>
<path d="${MAHKOTA}" fill="${c.dasar}"/><g clip-path="url(#m)">${kain(c)}<path d="M-97 167C-78 154 -44 166 0 167C44 166 78 154 97 167L114 136C92 146 40 154 0 154C-40 154 -92 146 -114 136Z" fill="${c.garis}" opacity=".2"/><path d="M112 96C104 128 92 146 70 166H130V80Z" fill="${c.garis}" opacity=".13"/><path d="M-82 108C-62 92 -34 86 -4 84" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".2"/>
${panel ? garis(JAHITAN, c, 1.300) : ''}<path d="${panel ? 'M-48 80C-64 104 -68 132 -64 158M48 78C64 102 68 132 64 158' : ''}" stroke="${benang}" stroke-width="1.100" stroke-dasharray="4 3" fill="none" opacity=".7"/></g>
<path d="${MAHKOTA}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/></g>`).replace('gaun.mjs; ubah', 'topi.mjs; ubah');
};

/** Bulu suede: bercak halus searah. */
const suede = (hex) =>
  topi(hex, (c) => {
    let d = '';
    for (let i = 0; i < 190; i++) d += `M${n(((i * 47.3) % 224) - 112)} ${n(72 + ((i * 29.7) % 120))}l2.600 1`;
    return `<path d="${d}" stroke="${c.terang}" stroke-width="1.200" fill="none" stroke-linecap="round" opacity=".38"/>`;
  });

/** Kotak-kotak kecil: dua lapis garis yang saling silang. */
const kotak = ([putih, hex]) =>
  topi(putih, () => {
    let tegak = '';
    let datar = '';
    for (let u = -124; u <= 124; u += 9) tegak += `M${u} 56V194`;
    for (let y = 58; y <= 194; y += 9) datar += `M-124 ${y}H124`;
    return `<g stroke="${hex}" stroke-width="4.500" fill="none" opacity=".5"><path d="${tegak}"/><path d="${datar}"/></g>`;
  }, { jahit: ubah(hex, -0.2) });

/** Perca: enam potong kain bergantian, dijahit tangan. */
const perca = ([dasar, tanah, malam, krem]) =>
  topi(dasar, (c) => {
    const potong = [[-124, -88, malam], [-88, -52, dasar], [-52, -14, tanah], [-14, 22, krem], [22, 58, dasar], [58, 92, malam], [92, 126, tanah]];
    let s = '';
    for (const [a, b, w] of potong) {
      s += `<path d="M${a} 56H${b}V194H${a}Z" fill="${w}"/>`;
      if (w === malam) for (let y = 62; y < 194; y += 10) s += `<path d="M${a} ${y}h${b - a}" stroke="${krem}" stroke-width="2.600" stroke-dasharray="5 4" stroke-dashoffset="${(y / 10) % 2 ? 4 : 0}"/>`;
      if (w === krem) for (const [u, y] of [[-3, 82], [11, 102], [-4, 122], [11, 142], [-2, 178]]) s += bunga(u, y, 0.42, u * 9, tanah, dasar);
    }
    let silang = '';
    for (const [a] of potong.slice(1)) for (let y = 66; y < 192; y += 9) silang += `M${a - 4} ${y}l8 4`;
    return `${s}<path d="${silang}" stroke="${c.garis}" stroke-width="1.200" stroke-linecap="round"/>`;
  }, { lidah: tanah, jahit: krem, panel: false });

const TOPI = {
  'acc-head_topi-pet': [{ cokelat: '#6b4a3c', hitam: '#45404a', olive: '#7d8054', merah: '#96404a', 'biru-muda': '#8fb0d4' }, suede],
  'acc-head_topi-pet-kotak': [{ abu: ['#f1eee8', '#85868c'], cokelat: ['#f7eddd', '#a27955'], pink: ['#fff1f3', '#e892ab'], olive: ['#f4f2e2', '#878b58'] }, kotak],
  'acc-head_topi-pet-perca': [{ kuning: ['#efc870', '#a8633f', '#3b4a72', '#fbf1dd'], pink: ['#f3b3c2', '#b8697d', '#7a6aa6', '#fff5ef'], 'biru-muda': ['#a9c9e8', '#5f7fae', '#3b4a72', '#fbf6ea'] }, perca],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(TOPI)) Object.entries(warna).forEach(([w, isi], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(isi)));
console.log(`${Object.keys(TOPI).length} topi di ${OUT}`);
