#!/usr/bin/env node
/**
 * Baju bergaya Eropa yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/eropa.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Dirndl, Gaun Paris, Gaun Putri Eropa, dan Gaun Desa Bunga. Trench Coat ada di
 * luaran.mjs. Satu fungsi per gaun; warnanya di daftar EROPA paling bawah.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { badan, balon, cermin, datar, denganPola, kerah, luas, rok, svg, titik } from './gaun.mjs';
import { bunga, mawar, pita, rimpel } from './hiasan.mjs';
import { bidang, cat, garis, kancing, lengan, lewat, lipat, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const PUTIH = '#fffaf4';
const EMAS = '#e3bd6c';
const LEHER = 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383';
/** Leher lebih lebar, bersudut lembut. */
const LEBAR = 'Q-94 366 -72 360Q-68 404 -58 424Q0 436 58 424Q68 404 72 360Q94 366 112 383';
// Sampai y 950 mengikuti tepi dalam lengan (tangan bebas); di bawahnya boleh mekar.
const ATAS_ROK = [[628, 85], [650, 99], [675, 119], [700, 135], [730, 151], [760, 166], [795, 184], [830, 198], [870, 208], [910, 215], [950, 222]];
const pola = (BAWAH, ...lanjut) => ({ ATAS: 630, BAWAH, LEBAR: [...ATAS_ROK, ...lanjut] });

const badanan = (c, leher, isi = '', id = 'g') => `<clipPath id="${id}"><path d="${badan(leher)}"/></clipPath><path d="${badan(leher)}" fill="${c.dasar}"/><g clip-path="url(#${id})">${isi}<path d="M130 400L92 420Q92 500 94 556L78 640H140ZM-130 400L-92 420Q-92 500 -94 556L-78 640H-140Z" fill="${c.teduh}" opacity=".85"/><path d="${lipat(62, 630, 56, 580, 64, 520, 6)}${lipat(-62, 630, -56, 580, -64, 520, -6)}" fill="${c.teduh}"/></g><path d="${badan(leher)}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>`;
/** Celemek atau panel: `a` lebar di pinggang dan `b` di keliman, dalam bagian rok. */
const panel = (a, b, v) => {
  const sisi = Array.from({ length: 10 }, (_, i) => { const f = i / 9; return titik(a + (b - a) * f, v * f); });
  return { sisi, d: `${lewat(sisi)}${lewat(datar(v, b, -b, 20), 'L')}${lewat(sisi.map(([x, y]) => [-x, y]).reverse(), 'L')}Z` };
};

const dirndl = ([korset, kain, celemek, aksen]) => denganPola(pola(1072, [1000, 238], [1060, 252], [1110, 262]), () => {
  const [k, r, a, p] = [cat(korset), cat(kain), cat(celemek), cat(PUTIH)];
  const renda = { dasar: PUTIH, teduh: ubah(korset, 0.75), garis: k.garis };
  p.garis = k.garis; p.teduh = '#eadfe2'; p.dalam = '#d5c5cc';
  const { d, sisi } = panel(0.62, 0.55, 0.86);
  const setrip = [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42].map((t) => lewat(Array.from({ length: 8 }, (_, i) => titik(t * (1.12 - 0.12 * (i / 7)), 0.86 * (i / 7))))).join('');
  // Korset: tali bahu, leher hati, sisi badan.
  const kor = 'M64 361L90 367Q88 410 92 440Q104 444 106 446L107 500Q106 555 95 596L86 634Q0 650 -86 634L-95 596Q-106 555 -107 500L-106 446Q-104 444 -92 440Q-88 410 -90 367L-64 361Q-66 420 -58 462Q-30 456 0 476Q30 456 58 462Q66 420 64 361Z';
  const Y = [494, 518, 542, 566, 590, 614];
  let tali = '';
  Y.slice(0, -1).forEach((y, i) => { tali += `M-19 ${y}L19 ${Y[i + 1]}M19 ${y}L-19 ${Y[i + 1]}`; });
  return svg(`${rok(r, {
    bawah: `${rimpel(datar(0.985, -0.985, 0.985, 40), 20, 30, renda)}`,
    isi: `<path d="${lewat(datar(0.915, -1.05, 1.05))}" stroke="${aksen}" stroke-width="7" fill="none"/><path d="${lewat(datar(0.945, -1.05, 1.05))}" stroke="${PUTIH}" stroke-width="2.200" fill="none"/><path d="${lewat(datar(0.885, -1.05, 1.05))}" stroke="${PUTIH}" stroke-width="2.200" fill="none"/>`,
  })}
${rimpel(datar(0.85, -0.55, 0.55, 24), 24, 15, renda, { renda: aksen })}<clipPath id="c"><path d="${d}"/></clipPath><path d="${d}" fill="${a.dasar}"/><g clip-path="url(#c)"><path d="${setrip}" stroke="${ubah(celemek, -0.1)}" stroke-width="5" fill="none"/><path d="${lipat(-40, 650, -76, 800, -84, 1000, 13)}${lipat(40, 650, 76, 800, 84, 1000, -13)}${lipat(-8, 654, -16, 780, -12, 920, 9)}" fill="${a.teduh}"/><path d="${luas(-0.02, 0.05)}" fill="${a.dalam}" opacity=".35"/></g><path d="${lewat(sisi)}${lewat(sisi.map(([x, y]) => [-x, y]))}" fill="none" stroke="${k.garis}" stroke-width="1.500"/>
${[-0.44, -0.22, 0, 0.22, 0.44].map((t, i) => bunga(...titik(t, i % 2 ? 0.72 : 0.77), i % 2 ? 1.25 : 1.7, i * 25, '#fffdf8', aksen)).join('')}
${badanan(p, LEHER.replace(/384/g, '392').replace('396', '424'))}${rimpel([[-46, 362], [-34, 398], [0, 424], [34, 398], [46, 362]], 11, 14, renda)}
<path d="M-46 362Q-34 398 0 424Q34 398 46 362" stroke="${aksen}" stroke-width="2.200" fill="none"/>
<clipPath id="k"><path d="${kor}"/></clipPath><path d="${kor}" fill="${k.dasar}"/><g clip-path="url(#k)"><path d="M130 400L92 420Q92 500 94 556L78 640H140ZM-130 400L-92 420Q-92 500 -94 556L-78 640H-140Z" fill="${k.teduh}"/><path d="M-22 460H22V650H-22Z" fill="${PUTIH}"/><path d="${lipat(60, 636, 50, 560, 58, 470, 5)}${lipat(-60, 636, -50, 560, -58, 470, -5)}" fill="${k.dalam}"/></g><path d="${kor}" fill="none" stroke="${k.garis}" stroke-width="1.700" stroke-linejoin="round"/>
<path d="M69 368Q70 424 63 468Q30 463 23 480V638M-69 368Q-70 424 -63 468Q-30 463 -23 480V638" stroke="${aksen}" stroke-width="3" fill="none" stroke-linejoin="round"/><path d="${tali}" stroke="${k.garis}" stroke-width="4.600" stroke-linecap="round"/><path d="${tali}" stroke="${aksen}" stroke-width="2.600" stroke-linecap="round"/>${Y.map((y) => [-21, 21].map((u) => `<circle cx="${u}" cy="${y}" r="3.400" fill="${EMAS}" stroke="${k.garis}" stroke-width="1"/>`).join('')).join('')}
${cermin(() => `<path d="M74 530Q58 545 64 566Q72 576 70 582" stroke="#7fa877" stroke-width="2" fill="none"/>${bunga(74, 520, 1.25, 10, '#fffdf8', aksen)}${bunga(62, 556, 0.9, 40, '#fffdf8', aksen)}${bunga(72, 590, 1.05, 60, '#fffdf8', aksen)}`)}
${bidang('M-89 626Q0 643 89 626L92 650Q0 668 -92 650Z', a.dasar, k, 1.500)}${pita(-46, 652, 1.05, celemek, k.garis)}${pita(0, 484, 0.55, aksen, k.garis)}
${cermin(balon(p, aksen, renda))}`);
});

const paris = ([kain, aksen, putih = PUTIH]) => denganPola(pola(1016, [1000, 234], [1060, 246]), () => {
  const c = cat(kain);
  const p = { ...cat(putih), teduh: '#e8dde0', garis: c.garis };
  return svg(`${rok(c, { })}<path d="${lewat(datar(0.93, -0.997, 0.997))}" stroke="${putih}" stroke-width="5" fill="none"/><path d="${lewat(datar(0.965, -0.997, 0.997))}" stroke="${putih}" stroke-width="2" fill="none"/>
${badanan(c, LEHER)}${garis('M0 398V624', c, 1.300)}
${cermin((k) => lengan({ longgar: 9, manset: 34, trim: putih }, c, `s${k}`))}
${bidang('M-88 606Q0 624 88 606L91 642Q0 660 -91 642Z', aksen, c, 1.500)}<path d="M-86 613Q0 630 86 613" stroke="${ubah(aksen, 0.35)}" stroke-width="2.200" fill="none"/>${pita(0, 636, 1.15, aksen, c.garis)}
${[456, 494, 532, 570].map((y) => kancing(0, y, EMAS, c, 5)).join('')}${kerah(p, kain)}${pita(0, 408, 0.95, aksen, c.garis)}`);
});

const putri = ([kain, tua, dalam]) => denganPola(pola(1496, [1000, 246], [1080, 274], [1200, 310], [1350, 346], [1520, 378]), () => {
  const c = cat(kain);
  const p = { ...cat(dalam), garis: c.garis };
  const r = { dasar: PUTIH, teduh: ubah(kain, 0.5), garis: c.garis };
  const t = { dasar: ubah(kain, 0.3), teduh: ubah(kain, -0.08), garis: c.garis };
  const { d, sisi } = panel(0.22, 0.56, 1.0);
  const kiri = sisi.map(([x, y]) => [-x, y]);
  let bintik = '';
  for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) {
    const v = 0.17 + j * 0.1;
    const w = 0.2 + 0.34 * v;
    const x = -0.8 + i * 0.4 + (j % 2) * 0.2;
    if (Math.abs(x) < 0.86 && (j > 1 || i % 2 === 0 === (j === 0))) bintik += bunga(...titik(x * w, v), 0.85, i * 31 + j * 17, ubah(tua, 0.4), tua);
  }
  let sulam = '';
  for (const s of [-1, 1]) for (let j = 0; j < 6; j++) sulam += bunga(...titik(s * (j % 2 ? 0.84 : 0.7), 0.3 + j * 0.105), 1.35, j * 29, ubah(kain, 0.55), ubah(kain, -0.25));
  const dada = 'M-56 428Q0 440 56 428Q46 520 22 648Q0 672 -22 648Q-46 520 -56 428Z';
  const siku = (k) => `<clipPath id="q${k}"><path d="M80 340H240V640L190 632Q150 652 100 650Z"/></clipPath>${rimpel([[192, 636], [154, 652], [108, 648]], -44, 8, r, { mekar: 10, renda: tua })}${rimpel([[192, 632], [154, 648], [108, 644]], -27, 8, t, { mekar: 8 })}<g clip-path="url(#q${k})">${lengan({ longgar: 10, manset: 0 }, c, `s${k}`)}</g>${bidang('M193 625Q150 647 106 641L107 652Q152 659 195 636Z', tua, c, 1.300)}${pita(152, 644, 0.6, tua, c.garis)}`;
  return svg(`${rok(c, { bawah: rimpel(datar(0.985, -0.985, 0.985, 50), 24, 40, r, { renda: tua }) })}${sulam}
<clipPath id="c"><path d="${d}"/></clipPath><path d="${d}" fill="${p.dasar}"/><g clip-path="url(#c)"><path d="${lipat(-10, 650, -40, 1000, -120, 1500, 22)}${lipat(10, 650, 46, 1000, 126, 1500, -22)}${lipat(0, 660, -4, 1000, -30, 1500, 16)}${lipat(4, 660, 16, 1000, 50, 1500, -14)}" fill="${p.teduh}" opacity=".7"/></g>${bintik}
${rimpel(datar(0.93, -0.53, 0.53, 30), 52, 20, r, { renda: tua })}${rimpel(datar(0.9, -0.52, 0.52, 30), 34, 20, t)}
<path d="${lewat(sisi)}${lewat(kiri)}" fill="none" stroke="${c.garis}" stroke-width="1.700"/>
${cermin(() => rimpel(sisi, 26, 34, t))}<path d="${lewat(sisi.map(([x, y]) => [x + 2, y]))}${lewat(kiri.map(([x, y]) => [x - 2, y]))}" fill="none" stroke="${tua}" stroke-width="3"/>
${[-1, 1].map((s) => [0.36, 0.62, 0.86].map((v, i) => { const [x, y] = titik(s * (0.22 + 0.34 * v), v); return `${pita(x, y, 0.85 + i * 0.16, tua, c.garis)}${mawar(x, y - 2, 0.95 + i * 0.12, ubah(kain, 0.6), kain, c.garis)}`; }).join('')).join('')}
${badanan(c, LEBAR)}${bidang(dada, p.dasar, c, 1.500)}${cermin(() => rimpel([[22, 648], [38, 560], [49, 480], [57, 426], [70, 390], [74, 362]], 15, 18, t))}
${rimpel([[-70, 370], [-66, 404], [-57, 424], [0, 435], [57, 424], [66, 404], [70, 370]], 13, 26, r)}
${[[456, 0.98], [508, 0.86], [556, 0.72], [600, 0.58]].map(([y, s]) => pita(0, y, s, tua, c.garis)).join('')}${mawar(0, 455, 0.9, ubah(kain, 0.6), kain, c.garis)}
${cermin(siku)}`);
});

const desa = ([kain, warnaBunga, tengah, aksen, kedua = aksen]) => denganPola(pola(1150, [1000, 240], [1060, 256], [1150, 276], [1200, 286]), () => {
  const c = cat(kain);
  const r = { dasar: PUTIH, teduh: ubah(aksen, 0.6), garis: c.garis };
  const k = { dasar: c.dasar, teduh: c.teduh, garis: c.garis };
  const W = [warnaBunga, ubah(warnaBunga, 0.45), kedua];
  const kuntum = (x, y, i, s = 0.82) => `<path d="M${n(x + 6 * s)} ${n(y + 7 * s)}q5 1 7 -3q-5 -2 -7 3Z" fill="#8fb183"/>${bunga(x, y, s * (0.85 + (i % 3) * 0.14), i * 41, W[i % 3], tengah)}`;
  let rokB = '';
  let i = 0;
  for (let v = 0.06; v < 0.95; v += 0.088) { const m = Math.round(5 + v * 5); for (let a = 0; a < m; a++) { i += 1; rokB += kuntum(...titik(-0.93 + (1.86 * (a + (Math.round(v * 11.4) % 2 ? 0.75 : 0.25))) / m, v), i); } }
  let badanB = '';
  for (let y = 452; y < 580; y += 27) for (let u = -88; u <= 90; u += 29) { i += 1; badanB += kuntum(u + (Math.round(y / 27) % 2) * 14, y, i, 0.72); }
  let lenganB = '';
  for (const [x, y] of [[114, 402], [142, 412], [126, 438], [160, 444], [112, 470], [146, 476], [168, 488]]) { i += 1; lenganB += kuntum(x, y, i, 0.72); }
  const undak = [0.36, 0.68].map((v) => `${rimpel(datar(v, -1.0, 1.0, 40), 15, 34, k)}<path d="${lewat(datar(v, -1, 1))}" stroke="${aksen}" stroke-width="3" fill="none"/>`).join('');
  let kerut = '';
  for (let y = 582; y < 630; y += 9) kerut += `M-96 ${y}Q0 ${y + 17} 96 ${y}`;
  return svg(`${rok(c, { bawah: rimpel(datar(0.985, -0.985, 0.985, 50), 26, 36, r, { renda: aksen }) })}${rokB}${undak}
${badanan(c, LEBAR, badanB)}<clipPath id="w"><path d="${badan(LEBAR)}"/></clipPath><g clip-path="url(#w)"><path d="${kerut}" stroke="${c.garis}" stroke-width="1.200" stroke-dasharray="5 2.500" fill="none" opacity=".6"/></g>
${rimpel([[-70, 368], [-66, 404], [-57, 424], [0, 435], [57, 424], [66, 404], [70, 368]], 17, 26, r)}<path d="M-70 368Q-66 406 -57 424Q0 436 57 424Q66 406 70 368" stroke="${aksen}" stroke-width="2.600" fill="none"/>
${bidang('M-88 626Q0 643 88 626L90 640Q0 657 -90 640Z', aksen, c, 1.300)}${pita(0, 452, 0.8, aksen, c.garis)}${[508, 534, 560].map((y) => kancing(0, y, PUTIH, c, 4)).join('')}
${cermin((s) => balon(c, aksen, r, lenganB)(s))}`);
});

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const EROPA = {
  dress_dirndl: [{ 'hijau-tua': ['#4a7d66', '#c9545f', '#fbeedd', '#d9a441'], merah: ['#b8434f', '#4f6f9e', '#fff4e6', '#e3b24e'], pink: ['#e58ba3', '#f7d3da', '#fff9f2', '#c95a7b'], 'biru-muda': ['#6f9ccb', '#cfe0f2', '#fff9f2', '#4a72b8'] }, dirndl],
  'dress_gaun-paris': [{ hitam: ['#4a4552', '#c8414f'], navy: ['#46588f', '#c8414f'], merah: ['#a93b4b', '#3f3a47'], putih: ['#f7ede0', '#4a4552', '#fffdf9'] }, paris],
  'dress_putri-eropa': [{ pink: ['#f2b3c2', '#d4607f', '#fff4ea'], 'biru-muda': ['#a8cbea', '#5785c4', '#fffaf0'], lavender: ['#c6b2ea', '#8768c0', '#fff7fb'], mint: ['#a8d9c6', '#e08098', '#fffaf0'], kuning: ['#f3d68c', '#cf8a4a', '#fffaf0'] }, putri],
  'dress_desa-bunga': [{ putih: ['#fdf3e4', '#ee8f9f', '#d9843f', '#c95f74'], 'biru-muda': ['#c4dcf0', '#fffaf4', '#e9a53f', '#5b86bf', '#f4a7b6'], kuning: ['#f9e3a6', '#fffaf4', '#d9843f', '#d98a4f'], lavender: ['#d9ccf1', '#fffaf4', '#e9b04f', '#8a6cc4', '#a98be0'] }, desa],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(EROPA)) Object.entries(warna).forEach(([w, isi], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(isi).replace('gaun.mjs; ubah', 'eropa.mjs; ubah')));
console.log(`${Object.keys(EROPA).length} gaun Eropa di ${OUT}`);
