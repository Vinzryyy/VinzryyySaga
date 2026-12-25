#!/usr/bin/env node
/**
 * Leg warmer rajut yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/kaki.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Dari bawah lutut sampai menutup mulut sepatu; kerutnya menumpuk ke bawah.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AX, bidang, cat, garis, lewat, n } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const WARNA = { putih: '#fbf5ec', pink: '#f7bfce', lavender: '#cdbdf0', hitam: '#514c5a' };
// Tepi dalam dan luar kaki per ketinggian; menggembung di tiap kerutan.
const TEPI = [[1246, 25, 124], [1268, 24, 125], [1296, 28, 125], [1330, 26, 129], [1352, 34, 124], [1384, 31, 127], [1404, 40, 119], [1432, 34, 123], [1450, 43, 114], [1476, 35, 119], [1494, 41, 110], [1516, 32, 113], [1532, 33, 111]];
const diantara = (y) => {
  const i = Math.max(1, TEPI.findIndex(([b]) => y <= b));
  const [a, b] = [TEPI[i - 1], TEPI[i]];
  const f = (y - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
};
const LENGKUNG = 9; // garis mendatar melengkung ke bawah di depan
const titik = (k, y) => { const [a, b] = diantara(y); return [a + (b - a) * k, y + LENGKUNG * 4 * k * (1 - k)]; };
const datar = (y, a = 0, b = 1) => Array.from({ length: 9 }, (_, i) => titik(a + ((b - a) * i) / 8, y));

const kaki = (c, k) => {
  const d = `${lewat(datar(1246))}${lewat(TEPI.map(([y, , b]) => [b, y]), 'L')}${lewat(datar(1532).reverse(), 'L')}${lewat([...TEPI].reverse().map(([y, a]) => [a, y]), 'L')}Z`;
  let rusuk = '';
  for (let i = 1; i < 13; i++) rusuk += lewat(Array.from({ length: 28 }, (_, j) => titik(i / 13, 1246 + (286 * j) / 27)));
  let kerut = '';
  let tepi = '';
  [1352, 1404, 1450, 1494].forEach((y, i) => {
    const kiri = i % 2;
    const [a, b] = kiri ? [0, 0.72] : [0.26, 1];
    const p = datar(y, a, b);
    kerut += `${lewat(p)}${lewat(p.map(([x, v], j) => [x, v + 11 * Math.sin((Math.PI * j) / 8) + (j === (kiri ? 0 : 8) ? 8 : 0)]).reverse(), 'L')}Z`;
    tepi += lewat(p);
    tepi += lewat(datar(y + 9, kiri ? 0.8 : 0, kiri ? 1 : 0.18));
  });
  const [atas, bawah] = [datar(1268), datar(1512)];
  return `<clipPath id="k${k}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#k${k})"><path d="${lewat(TEPI.map(([y, a]) => [a + 12, y]))}L0 1540L0 1240Z" fill="${c.teduh}"/><path d="${lewat(TEPI.map(([y, , b]) => [b - 9, y]))}L${n(150)} 1540L150 1240Z" fill="${c.teduh}" opacity=".7"/><path d="${rusuk}" stroke="${c.dalam}" stroke-width="1.500" fill="none" opacity=".55"/><path d="${kerut}" fill="${c.dalam}" opacity=".55"/></g>${garis(tepi, c, 1.2)}<path d="${lewat(atas)}${lewat(bawah)}" stroke="${c.garis}" stroke-width="1.100" fill="none" opacity=".75"/>${bidang(d, 'none', c, 1.7)}`;
};

mkdirSync(OUT, { recursive: true });
Object.entries(WARNA).forEach(([w, hex], i) => {
  const c = cat(hex);
  writeFileSync(resolve(OUT, `legs_leg-warmer${i ? `-${w}` : ''}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3507" viewBox="0 0 1240 1753.5">
<!-- Dibuat oleh scripts/lemari-luaran/kaki.mjs; ubah di sana. -->
<g transform="translate(${AX} 0)">${kaki(c, 'a')}<g transform="scale(-1 1)">${kaki(c, 'b')}</g></g>
</svg>\n`);
});
console.log(`1 leg warmer di ${OUT}`);
