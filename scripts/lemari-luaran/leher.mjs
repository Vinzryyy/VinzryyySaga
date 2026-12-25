#!/usr/bin/env node
/**
 * Hiasan leher yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/leher.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mawar, rimpel, sebar } from './hiasan.mjs';
import { AX, cat, garis, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const cermin = (g) => `${g}<g transform="scale(-1 1)">${g}</g>`;
const PASTEL = { pink: '#f3a5ba', lavender: '#bfa9e8', 'biru-muda': '#a3c8ee', mint: '#9fd8c4' };

/** Pita satin: dua daun lebar berkilap, dua ekor panjang. */
const satin = (hex) => {
  const c = cat(hex);
  const kilap = hex === '#4a4552' ? '#8f889b' : '#ffffff';
  return `${cermin(`<path d="M2 408C10 428 22 452 34 474L22 471L13 482C6 458 0 432 -3 410Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.5" stroke-linejoin="round"/><path d="M4 412C10 432 16 452 22 470L13 480C7 456 3 434 0 414Z" fill="${c.teduh}"/>
<path d="M0 402C10 384 32 372 50 374C58 380 59 410 54 424C36 432 12 422 0 406Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 376C56 386 57 408 53 422C46 410 45 388 50 376Z" fill="${c.dalam}"/><path d="M6 406C20 416 38 420 48 418C46 412 45 406 45 402C32 408 18 408 6 402Z" fill="${c.teduh}"/><path d="M14 392Q28 381 42 380Q43 384 43 387Q28 388 14 397Z" fill="${kilap}" opacity=".55"/>`)}${garis('M8 402Q20 397 32 396M-8 402Q-20 397 -32 396M9 407Q20 411 30 411M-9 407Q-20 411 -30 411', c, 1)}
<path d="M-9 393Q0 389 9 393Q12 403 9 414Q0 418 -9 414Q-12 403 -9 393Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.5"/><path d="M-5 396Q0 394 5 396L5 400Q0 398 -5 400Z" fill="${kilap}" opacity=".6"/>${garis('M-4 404Q-5 409 -4 414M3 403Q4 409 3 415', c, 0.8)}`;
};

/** Dasi panjang bergaris miring, dengan bunga aprikot kecil di ujungnya. */
const dasi = ([hex, s1, s2]) => {
  const c = cat(hex);
  const d = 'M-9 396L9 396L21 628L0 658L-21 628Z';
  let g = '';
  for (let y = 380; y < 700; y += 38) g += `<path d="M-30 ${y + 22}L30 ${y - 14}" stroke="${s1}" stroke-width="9"/><path d="M-30 ${y + 34}L30 ${y - 2}" stroke="${s2}" stroke-width="2.4"/>`;
  return `${cermin(`<path d="M7 388C18 380 27 366 30.500 347L36.500 351C35 372 26 388 10 398Z" fill="${c.teduh}" stroke="${c.garis}" stroke-width="1.4" stroke-linejoin="round"/>`)}
<clipPath id="d"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#d)">${g}<path d="M9 396L21 628L0 658L8 620Z" fill="${c.dalam}" opacity=".28"/><path d="M-12 398H12L11 410Q0 416 -11 410Z" fill="${c.garis}" opacity=".35"/></g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.6" stroke-linejoin="round"/>
<clipPath id="s"><path d="M-14 380Q0 376 14 380L10 403Q0 407 -10 403Z"/></clipPath><path d="M-14 380Q0 376 14 380L10 403Q0 407 -10 403Z" fill="${c.dasar}"/><g clip-path="url(#s)"><path d="M-20 402L20 380" stroke="${s1}" stroke-width="7"/><path d="M-20 411L20 389" stroke="${s2}" stroke-width="2"/></g><path d="M-14 380Q0 376 14 380L10 403Q0 407 -10 403Z" fill="none" stroke="${c.garis}" stroke-width="1.5" stroke-linejoin="round"/>`;
};

/** Choker renda: pita di leher, renda ke bawah, mawar di tengah, butir mutiara. */
const choker = ([hex, bunga2]) => {
  const c = cat(hex);
  const r = { ...c, dasar: ubah(hex, hex === '#4a4552' ? 0.12 : 0.5) };
  const p = [[-36, 352], [-24, 361], [-12, 365.5], [0, 367], [12, 365.5], [24, 361], [36, 352]];
  const mutiara = sebar([[-31, 371], [-16, 382], [0, 386], [16, 382], [31, 371]], 8).map(([x, y], i) => (i === 4 ? '' : `<circle cx="${n(x)}" cy="${n(y)}" r="2.3" fill="#fffaf2" stroke="${c.garis}" stroke-width=".8"/>`)).join('');
  return `<g transform="translate(0 52) scale(.8 .84)">${rimpel(p, 13, 11, r, { tepi: 1.1, renda: hex === '#4a4552' ? '#b9b0c4' : hex })}<path d="M-37 344Q0 366 37 344L36 353Q0 375 -36 353Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.4" stroke-linejoin="round"/><path d="M-34 349Q0 369 34 349" stroke="${ubah(hex, 0.45)}" stroke-width="1.2" stroke-dasharray="2.5 2.5" fill="none"/>${mutiara}
${[-1, 1].map((s) => `<path d="M${s * 6} 370Q${s * 17} 360 ${s * 23} 368Q${s * 18} 379 ${s * 6} 374Z" fill="#8fbf86" stroke="${c.garis}" stroke-width="1.1" stroke-linejoin="round"/>`).join('')}${mawar(0, 370, 0.92, bunga2, ubah(bunga2, -0.3), c.garis)}<path d="M0 384v8" stroke="${c.garis}" stroke-width="1"/><path d="M0 391C5 398 5 403 0 404C-5 403 -5 398 0 391Z" fill="${ubah(bunga2, 0.3)}" stroke="${c.garis}" stroke-width="1"/></g>`;
};

const pas = (f) => Object.fromEntries(Object.entries(PASTEL).map(([w, hex]) => [w, f(hex)]));
const LEHER = {
  'pita-satin': [{ asli: '#4a4552', ...PASTEL }, satin],
  'dasi-panjang': [{ asli: ['#4b5590', '#8d6cb4', '#f3c6d6'], ...pas((h) => [h, ubah(h, -0.2), '#fffaf4']) }, dasi],
  'choker-renda-mawar': [{ asli: ['#4a4552', '#c9485f'], ...pas((h) => [h, ubah(h, -0.12)]) }, choker],
};
mkdirSync(OUT, { recursive: true });
for (const [id, [warna, buat]] of Object.entries(LEHER)) Object.entries(warna).forEach(([w, isi], i) => writeFileSync(resolve(OUT, `acc-neck_${id}${i ? `-${w}` : ''}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3507" viewBox="0 0 1240 1753.5">
<!-- Dibuat oleh scripts/lemari-luaran/leher.mjs; ubah di sana. -->
<g transform="translate(${AX} 0)">${buat(isi)}</g>
</svg>\n`));
console.log(`${Object.keys(LEHER).length} hiasan leher di ${OUT}`);
