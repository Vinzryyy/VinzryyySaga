#!/usr/bin/env node
/**
 * Gaun yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/gaun.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Gaun Maid: kerah bulat, celemek berenda, bordir bunga aprikot.
 * Hanbok Aprikot: hanbok modern dengan ranting bunga aprikot.
 * Gaun Lolita Kue: krim stroberi meleleh di atas kue lapis.
 * Rok berkumpul memakai titik(t, v): t dari sisi ke sisi, v dari pinggang ke
 * keliman. Lebarnya mengikuti tepi dalam lengan Eli, jadi lengannya bebas.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bunga, pita, rimpel } from './hiasan.mjs';
import { AX, bidang, cat, garis, kancing, lengan, lewat, lipat, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
/** Pola rok: lebar per ketinggian, lalu pinggang dan keliman. */
const BIASA = { ATAS: 630, BAWAH: 922, LEBAR: [[628, 85], [650, 99], [675, 119], [700, 135], [730, 151], [760, 166], [795, 184], [830, 198], [870, 208], [910, 215], [950, 221]] };
const TINGGI = { ATAS: 505, BAWAH: 926, LEBAR: [[500, 106], [560, 109], [610, 116], [660, 129], [720, 151], [780, 175], [850, 200], [900, 214], [950, 226]] };
let pola = BIASA;
const lebar = (y) => {
  const { LEBAR } = pola;
  if (y <= LEBAR[0][0]) return LEBAR[0][1];
  const i = LEBAR.findIndex(([b]) => y <= b);
  if (i < 0) return LEBAR.at(-1)[1];
  const [a, b] = [LEBAR[i - 1], LEBAR[i]];
  return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
};
const titik = (t, v) => {
  const y = pola.ATAS + (pola.BAWAH - pola.ATAS) * v;
  return [t * lebar(y), y + (1 - t * t) * (6 + 14 * v)];
};
const datar = (v, a = -1, b = 1, k = 30) => Array.from({ length: k + 1 }, (_, i) => titik(a + ((b - a) * i) / k, typeof v === 'function' ? v(a + ((b - a) * i) / k) : v));
const tegak = (t, a = 0, b = 1) => Array.from({ length: 10 }, (_, i) => titik(t, a + ((b - a) * i) / 9));
const luas = (v1, v2, a = -1.06, b = 1.06) => `${lewat(datar(v1, a, b))}${lewat(tegak(b, 1, 1).slice(0, 1).concat([titik(b, typeof v2 === 'function' ? v2(b) : v2)]), 'L')}${lewat(datar(v2, a, b).reverse(), 'L')}Z`;

/** Badan gaun: bahu, sisi, pinggang; `leher` = lubang leher dari kanan ke kiri. */
const SISI = [[112, 383], [106, 440], [107, 500], [106, 555], [95, 596], [86, 632]];
const badan = (leher) => `${lewat(SISI)}Q0 648 -86 632${lewat(SISI.slice(0, -1).reverse().map(([u, y]) => [-u, y]), 'L')}${leher}Z`;
/** Lengan balon pendek dengan ban dan rimpel. */
const balon = (c, ban, r, isi = '') => (k) => {
  const d = 'M98 374C118 366 146 376 160 402C180 432 186 474 172 504Q138 520 98 508C88 482 92 420 98 374Z';
  return `${rimpel([[172, 516], [136, 528], [97, 520]], -21, 6, r, { mekar: 8 })}<clipPath id="b${k}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#b${k})">${isi}<path d="${lipat(100, 378, 104, 440, 100, 508, -9)}${lipat(120, 376, 134, 430, 126, 512, 8)}${lipat(144, 384, 168, 440, 154, 512, 8)}${lipat(112, 512, 114, 478, 108, 450, 6)}${lipat(140, 514, 146, 482, 138, 456, 6)}" fill="${c.teduh}"/><path d="M160 408C176 436 180 470 169 500" stroke="${c.terang}" stroke-width="7" fill="none" opacity=".7"/></g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>${garis('M106 380Q112 396 112 414M126 377Q138 392 142 410M106 506Q108 492 106 480M134 511Q138 496 136 484M158 507Q164 492 162 480', c, 0.9)}${bidang('M174 502Q138 518 96 507L95 520Q138 532 173 516Z', ban, c, 1.4)}`;
};
const rok = (c, { isi = '', bawah = '' }) => {
  const d = `${lewat(datar(0))}${lewat(tegak(1), 'L')}${lewat(datar((t) => 1 + (pola.BAWAH > 930 ? 5 / (pola.BAWAH - pola.ATAS) : 0.012) * Math.cos(t * 22), 1, -1, 60), 'L')}${lewat(tegak(-1).reverse(), 'L')}Z`;
  let bayang = '';
  let kerut = '';
  const T = [-0.9, -0.72, -0.5, -0.26, -0.04, 0.2, 0.44, 0.66, 0.86];
  T.forEach((t, i) => {
    const [a, b, e] = [titik(t * 0.96, 0.1 + (i % 3) * 0.05), titik(t + 0.055, 1.03), titik(t - 0.045, 1.03)];
    const m = titik(t * 0.99, 0.6);
    bayang += `M${a.map(n).join(' ')}Q${m.map(n).join(' ')} ${b.map(n).join(' ')}L${e.map(n).join(' ')}Q${n(m[0] - 3)} ${n(m[1])} ${a.map(n).join(' ')}Z`;
    kerut += lewat([titik(t * 0.93 + 0.03, 0.035), titik(t * 0.95 + 0.03, 0.14 + (i % 2) * 0.08)]);
  });
  return `${bawah}<clipPath id="r"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#r)">${isi}<path d="${bayang}" fill="${c.dalam}" opacity=".32"/><path d="${luas(-0.02, 1.05, 0.93, 1.02)}${luas(-0.02, 1.05, -1.02, -0.93)}" fill="${c.dalam}" opacity=".32"/><path d="${luas(-0.05, pola.BAWAH > 930 ? 13 / (pola.BAWAH - pola.ATAS) : 0.045)}" fill="${c.dalam}" opacity=".35"/></g>${garis(kerut, c, 1)}<path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>`;
};
const cermin = (g) => `${g('a')}<g transform="scale(-1 1)">${g('b')}</g>`;
const svg = (isi) => `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3507" viewBox="0 0 1240 1753.5">
<!-- Dibuat oleh scripts/lemari-luaran/gaun.mjs; ubah di sana. -->
<g transform="translate(${AX} 0)">${isi}</g>
</svg>\n`;
/** Kerah bulat kecil; lehernya bebas. */
const kerah = (c, tepi) => cermin(() => `${rimpel([[63, 360], [62, 384], [44, 406], [16, 412], [3, 400]], -8, 8, c, { tepi: 1.1 })}<path d="M1 390C8 376 29 368 34 343Q52 348 64 361C70 386 50 411 25 413C9 414 2 402 1 390Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 396C14 408 54 402 58 366" stroke="${tepi}" stroke-width="2" fill="none"/>`);
const LEHER = 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383';

const maid = ([hex, tua]) => {
  const c = cat(hex);
  const p = { ...cat('#fffcfa'), teduh: ubah(hex, 0.45), dalam: ubah(hex, 0.1), garis: c.garis };
  const r = { dasar: '#fffcfa', teduh: ubah(hex, 0.35), garis: c.garis };
  // Celemek: dari pinggang, bulat, berenda di sekeliling.
  const cel = [[-70, 646], [-98, 706], [-116, 762], [-110, 812], [-78, 846], [-38, 860], [0, 864], [38, 860], [78, 846], [110, 812], [116, 762], [98, 706], [70, 646]];
  const halus = Array.from({ length: 49 }, (_, i) => { const f = (i / 48) * 12; const a = Math.min(Math.floor(f), 11); const e = f - a; const [P, Q, R, S] = [cel[Math.max(0, a - 1)], cel[a], cel[a + 1], cel[Math.min(12, a + 2)]]; return [0, 1].map((k) => 0.5 * (2 * Q[k] + (R[k] - P[k]) * e + (2 * P[k] - 5 * Q[k] + 4 * R[k] - S[k]) * e * e + (3 * Q[k] - P[k] - 3 * R[k] + S[k]) * e ** 3)); });
  const dada = 'M-58 452Q-60 520 -52 566L-58 634Q0 646 58 634L52 566Q60 520 58 452Q30 470 0 454Q-30 470 -58 452Z';
  return svg(`${rok(c, {
    bawah: `${rimpel(datar(0.985, -0.985, 0.985, 40), 30, 26, r)}${rimpel(datar(0.97, -0.97, 0.97, 40), 17, 30, { ...r, dasar: ubah(hex, 0.55) })}`,
    isi: `<path d="${lewat(datar(0.88, -1.02, 1.02))}" stroke="#fffcfa" stroke-width="4" fill="none"/><path d="${lewat(datar(0.915, -1.02, 1.02))}" stroke="#fffcfa" stroke-width="1.8" fill="none"/>`,
  })}
<clipPath id="g"><path d="${badan(LEHER)}"/></clipPath><path d="${badan(LEHER)}" fill="${c.dasar}"/><g clip-path="url(#g)"><path d="M130 400L92 420Q92 500 94 556L78 640H140ZM-130 400L-92 420Q-92 500 -94 556L-78 640H-140Z" fill="${c.teduh}"/></g><path d="${badan(LEHER)}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>
<path d="${dada}" fill="${p.dasar}"/><path d="${lipat(-50, 470, -46, 530, -50, 610, 6)}${lipat(50, 470, 46, 530, 50, 610, -6)}${lipat(-34, 556, 0, 568, 34, 556, 5)}${lipat(-30, 628, -26, 596, -30, 570, 5)}${lipat(30, 628, 26, 596, 30, 570, -5)}" fill="${p.teduh}"/><path d="${dada}" fill="none" stroke="${c.garis}" stroke-width="1.4"/>
${rimpel([[-58, 453], [-30, 466], [0, 454], [30, 466], [58, 453]], 13, 11, r)}
${cermin(() => rimpel([[60, 634], [54, 566], [60, 510], [59, 452], [70, 404], [74, 366]], 17, 13, r))}
${rimpel(halus, 17, 34, r, { renda: tua })}<path d="${lewat(halus)}Z" fill="${p.dasar}"/><path d="${lipat(-54, 660, -72, 740, -66, 830, 12)}${lipat(54, 660, 72, 740, 66, 830, -12)}${lipat(-20, 664, -28, 740, -20, 800, 8)}${lipat(22, 664, 30, 720, 24, 780, -8)}" fill="${p.teduh}"/><path d="${lewat(halus)}" fill="none" stroke="${c.garis}" stroke-width="1.4"/>${garis('M-44 662Q-48 680 -50 700M-16 664Q-18 684 -18 698M16 664Q18 680 18 690M44 662Q48 680 50 704', c, 0.8)}
${[-1, 1].map((s) => `<path d="M${s * 68} 838Q${s * 104} 814 ${s * 100} 762" stroke="${tua}" stroke-width="1.8" fill="none"/>`).join('')}<path d="M-68 838Q0 862 68 838" stroke="${tua}" stroke-width="1.8" fill="none"/>
${[[52, 802, 1.7, 0], [76, 778, 1.15, 30], [28, 824, 1.1, 50], [84, 800, 0.8, 10]].map(([x, y, s, a]) => bunga(x, y, s, a, ubah(hex, 0.1), tua)).join('')}
${bidang('M-88 622Q0 638 88 622L90 646Q0 664 -90 646Z', p.dasar, c, 1.5)}<path d="M-88 641Q0 658 88 641" stroke="${tua}" stroke-width="1.8" fill="none"/>${pita(0, 640, 0.92, tua, c.garis)}
${cermin(balon(c, p.dasar, r))}${kerah(p, tua)}${pita(0, 408, 0.86, tua, c.garis)}${[500, 530].map((y) => kancing(0, y, tua, c, 3.6)).join('')}`);
};

/** Stroberi kecil dengan biji dan daun. */
const stroberi = (x, y, s, a, g) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${a}) scale(${s})"><path d="M0 14C-11 8 -14 -3 -10 -8C-6 -13 6 -13 10 -8C14 -3 11 8 0 14Z" fill="#ec5468" stroke="${g}" stroke-width="1.4" stroke-linejoin="round"/><path d="M-7 -5C-8 0 -6 5 -3 8" stroke="#ff9aa6" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-2 -3v2M4 -2v2M1 4v2M-5 2v1.500M6 4v1.500" stroke="#ffe39a" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -9C-4 -14 -9 -12 -11 -7C-6 -8 -4 -6 0 -5C4 -6 6 -8 11 -7C9 -12 4 -14 0 -9Z" fill="#7cb86a" stroke="${g}" stroke-width="1.2" stroke-linejoin="round"/></g>`;
/** Krim kocok: tiga gulungan mengerucut. */
const krim = (x, y, s, g, t) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" stroke="${g}" stroke-width="1.3" stroke-linejoin="round"><path d="M-14 9C-18 2 -12 -4 -8 -4C-8 -10 -3 -12 1 -18C3 -12 8 -10 8 -4C13 -4 18 2 14 9C8 13 -8 13 -14 9Z" fill="#fffdf8"/><path d="M-10 -1C-3 4 6 2 9 -3M-13 6C-4 10 8 8 14 4" fill="none" stroke="${t}" stroke-width="2"/></g>`;

const kue = ([hex, tua]) => {
  const c = cat(hex);
  const k = { ...cat('#fff9ef'), teduh: '#f3e2cf', dalam: '#e2c9b0', garis: c.garis };
  const spons = '#f6d79c';
  const r = { dasar: '#fffdf8', teduh: ubah(hex, 0.45), garis: c.garis };
  // Lelehan krim: tetes dengan panjang berbeda di sepanjang rok.
  const tetes = [0.6, 0.55, 0.65, 0.56, 0.7, 0.55, 0.63, 0.71, 0.56, 0.66, 0.55, 0.64, 0.57];
  let leleh = lewat(datar(-0.03));
  const N = tetes.length;
  let tepi = '';
  for (let i = 0; i < N; i++) {
    const [b, a] = [1.03 - (2.06 * i) / N, 1.03 - (2.06 * (i + 1)) / N];
    const w = b - a;
    const P = (t, v) => titik(t, v).map(n).join(' ');
    const seg = `L${P(b - w * 0.12, 0.47)}L${P(b - w * 0.16, tetes[i] - 0.05)}C${P(b - w * 0.16, tetes[i] + 0.035)} ${P(a + w * 0.16, tetes[i] + 0.035)} ${P(a + w * 0.16, tetes[i] - 0.05)}L${P(a + w * 0.12, 0.47)}Q${P(a, 0.415)} ${P(a - w * 0.12, 0.47)}`;
    tepi += i ? seg : seg.replace('L', 'M');
  }
  leleh += `L${titik(1.05, 0).map(n).join(' ')}${tepi.replace('M', 'L')}L${titik(-1.05, 0).map(n).join(' ')}Z`;
  let mes = '';
  const W = ['#fffaf0', '#f6c844', '#7fc3ea', '#a98be0', '#8fd6b4'].filter((x) => x !== hex);
  const acak = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; // tetap, bukan Math.random
  for (let i = 0; i < 54; i++) {
    const [x, y] = titik(-0.88 + (((i % 9) + 0.15 + acak(i) * 0.7) / 9) * 1.76, 0.09 + ((Math.floor(i / 9) + 0.1 + acak(i + 99) * 0.8) / 6) * 0.36);
    const a = (i * 67) % 180;
    mes += `<path d="M-4 0H4" transform="translate(${n(x)} ${n(y)}) rotate(${a})" stroke="${W[i % W.length]}" stroke-width="3.6" stroke-linecap="round"/>`;
  }
  let garisK = '';
  for (let i = -3; i <= 3; i++) if (i) garisK += `M${i * 13} 470Q${i * 14} 560 ${i * 11} 640`;
  let setrip = '';
  for (let u = 90; u < 190; u += 16) setrip += `M${u} 360Q${u + 14} 440 ${u - 4} 520`;
  const hiasan = Array.from({ length: 9 }, (_, i) => { const t = -0.93 + (1.86 * i) / 8; const [x, y] = titik(t, 0.865); return i % 2 ? stroberi(x, y - 3, 1.12, t * 14, c.garis) : krim(x, y + 1, 1.12, c.garis, r.teduh); }).join('');
  return svg(`${rok(k, {
    bawah: `${rimpel(datar(0.98, -0.985, 0.985, 40), 31, 22, { dasar: ubah(hex, 0.25), teduh: hex, garis: c.garis }, { renda: '#fffaf0' })}${rimpel(datar(0.97, -0.97, 0.97, 40), 16, 28, r)}`,
    isi: `<path d="${luas(0.4, 0.8)}" fill="${spons}"/><path d="${luas(0.605, 0.655)}" fill="#fffdf8"/><path d="${luas(0.655, 0.69)}" fill="${ubah(hex, -0.02)}"/><path d="${luas(0.79, 0.93)}" fill="#fff9ef"/><path d="${lewat(datar(0.79))}" stroke="${ubah(spons, -0.25)}" stroke-width="1.6" fill="none"/><path d="${tepi}" transform="translate(0 6)" fill="none" stroke="${ubah(spons, -0.3)}" stroke-width="6" opacity=".4"/><path d="${leleh}" fill="${hex}"/><path d="${tepi}" fill="none" stroke="${c.garis}" stroke-width="1.5"/>${mes}<path d="${lewat(datar(0.955, -1.02, 1.02))}" stroke="${tua}" stroke-width="3" fill="none"/>`,
  })}${hiasan}
<clipPath id="g"><path d="${badan(LEHER)}"/></clipPath><path d="${badan(LEHER)}" fill="${c.dasar}"/><g clip-path="url(#g)"><path d="M130 400L92 420Q92 500 94 556L78 640H140ZM-130 400L-92 420Q-92 500 -94 556L-78 640H-140Z" fill="${c.teduh}"/><path d="M-46 380Q-50 540 -36 650H36Q50 540 46 380Z" fill="${k.dasar}"/><path d="${garisK}" stroke="${k.dalam}" stroke-width="1.4" fill="none"/></g><path d="${badan(LEHER)}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>
${cermin(() => `${rimpel([[37, 636], [44, 570], [47, 500], [46, 408]], 12, 13, r)}`)}
${[486, 520, 554].map((y) => pita(0, y, 0.5, tua, c.garis)).join('')}
${bidang('M-88 594Q0 612 88 594L88 634Q0 652 -88 634Z', c.dasar, c, 1.5)}<path d="M-91 600Q0 617 91 600M-87 628Q0 646 87 628" stroke="#fffaf0" stroke-width="2.4" fill="none"/>${krim(0, 632, 1.25, c.garis, r.teduh)}${stroberi(0, 604, 1.0, 0, c.garis)}
${cermin(balon(k, c.dasar, r, `<path d="${setrip}" stroke="${ubah(hex, 0.15)}" stroke-width="6" fill="none"/>`))}${kerah(k, tua)}${pita(0, 410, 1.0, tua, c.garis)}${stroberi(0, 412, 0.62, 0, c.garis)}`);
};

/** Hanbok modern: jeogori pendek, pita goreum di sisi kiri layar, rok pinggang tinggi selutut lebih. */
const hanbok = ([atas, bawah, simpul]) => {
  pola = TINGGI;
  const [a, b] = [cat(atas), cat(bawah)];
  const ranting = [[-0.9, 0.74, 0.9], [-0.7, 0.8, 1.25], [-0.5, 0.75, 1], [-0.3, 0.83, 1.4], [-0.08, 0.79, 1], [0.14, 0.85, 1.3], [0.36, 0.78, 1.05], [0.56, 0.83, 1.4], [0.76, 0.75, 1], [0.91, 0.79, 0.9]];
  const p = ranting.map(([t, v]) => titik(t, v));
  const tipis = [[-0.62, 0.6, 0.8], [-0.2, 0.66, 0.7], [0.24, 0.62, 0.85], [0.66, 0.6, 0.75], [0.46, 0.48, 0.6], [-0.42, 0.46, 0.6]].map(([t, v, s], i) => bunga(...titik(t, v), s, i * 31, ubah(bawah, 0.55), ubah(bawah, -0.12)));
  const badanJ = 'M112 383Q106 412 105 440L109 511Q0 538 -109 511L-105 440Q-106 412 -112 383Q-84 362 -42 350Q-26 392 -3 424Q26 392 42 350Q84 362 112 383Z';
  const kerahKiri = 'M-42 349Q-28 388 -4 420L-13 440Q-44 402 -57 354Z';
  const lebarKanan = 'M42 349Q28 398 -10 438Q-20 449 -27 468L-10 474Q-4 456 8 444Q46 404 58 354Z';
  const isi = `${rok(b, {
    bawah: rimpel(datar(0.985, -0.985, 0.985, 40), 17, 30, { dasar: '#fffaf4', teduh: ubah(bawah, 0.5), garis: b.garis }, { renda: ubah(bawah, -0.1) }),
    isi: `<path d="${lewat(datar(0.935, -1.05, 1.05))}" stroke="#e3bd6c" stroke-width="3.200" fill="none"/><path d="${lewat(datar(0.96, -1.05, 1.05))}" stroke="#e3bd6c" stroke-width="1.400" fill="none"/>`,
  })}${tipis.join('')}<path d="${lewat(p)}" stroke="${ubah(bawah, -0.42)}" stroke-width="2.200" fill="none"/>${p.map(([x, y], i) => bunga(x, y, ranting[i][2] * 1.15, i * 25, '#fff6ef')).join('')}}
<clipPath id="g"><path d="${badanJ}"/></clipPath><path d="${badanJ}" fill="${a.dasar}"/><g clip-path="url(#g)"><path d="M130 400L93 420Q90 470 96 540H140ZM-130 400L-93 420Q-90 470 -96 540H-140Z" fill="${a.teduh}"/><path d="${lipat(80, 440, 66, 470, 72, 512, 7)}${lipat(-78, 440, -64, 470, -70, 512, -7)}${lipat(40, 460, 34, 486, 40, 518, 5)}" fill="${a.teduh}"/></g><path d="${badanJ}" fill="none" stroke="${a.garis}" stroke-width="1.700" stroke-linejoin="round"/>${garis('M-26 470Q-32 494 -32 522', a, 1.2)}
${bidang(kerahKiri, simpul, a, 1.4)}${bidang(lebarKanan, simpul, a, 1.5)}<path d="M-42 349Q-28 388 -5 419L-9 427Q-36 394 -49 351ZM42 349Q28 398 -8 436L0 443Q36 406 50 351Z" fill="#fffdf8" stroke="${a.garis}" stroke-width="1"/>
${cermin((k) => lengan({ longgar: 15, manset: 30, trim: simpul, setrip: [0.93], warnaSetrip: '#fffdf8' }, a, `h${k}`))}
${bidang('M-22 474Q-30 540 -52 604Q-44 610 -32 611Q-16 550 -12 476Z', simpul, a, 1.4)}${bidang('M-14 474Q-10 556 -20 646Q-8 650 3 645Q8 556 -2 474Z', simpul, a, 1.4)}<path d="M-9 482Q-5 560 -13 640M-20 486Q-27 548 -45 600" stroke="${ubah(simpul, -0.25)}" stroke-width="2.200" fill="none"/>
${bidang('M-14 464Q18 440 50 452Q58 462 50 474Q20 484 -12 476Z', simpul, a, 1.5)}<path d="M-8 469Q20 456 44 461Q46 465 43 468Q18 473 -8 472Z" fill="${ubah(simpul, -0.3)}"/>${bidang('M-24 460Q-14 455 -5 461Q-2 470 -6 480Q-15 484 -24 479Q-28 469 -24 460Z', simpul, a, 1.5)}
<path d="M30 478V520" stroke="#e3bd6c" stroke-width="2"/>${bunga(30, 526, 1.5, 0, '#fff3ee')}<path d="M23 540H37L39 584Q30 588 21 584Z" fill="#fff3ee" stroke="${a.garis}" stroke-width="1.200" stroke-linejoin="round"/><path d="M25.500 547L24.500 583M30 547V585M34.500 547L35.500 583" stroke="#e98a6a" stroke-width="1.100"/><path d="M22.500 543H37.500" stroke="#e3bd6c" stroke-width="3.400"/>`;
  pola = BIASA;
  return svg(isi);
};

/** warna: [kain, aksen]; yang pertama 'asli'. */
const GAUN = {
  'hanbok-aprikot': [{ asli: ['#fff6ea', '#f29bb0', '#d9566f'], lavender: ['#fdf4fb', '#bba5e6', '#7f62bd'], 'biru-muda': ['#fff8ee', '#9cc4ea', '#4a72b8'], mint: ['#fff5ef', '#9ad4bf', '#e27f95'], navy: ['#f9dfe4', '#4b5a92', '#b8455c'] }, hanbok],
  maid: [{ asli: ['#f3a5ba', '#d9587c'], lavender: ['#bfa9e8', '#8465c4'], 'biru-muda': ['#a3c8ee', '#4f83c8'], mint: ['#9fd8c4', '#4a9f88'], kuning: ['#f6d684', '#dd9440'] }, maid],
  'lolita-kue': [{ asli: ['#f79db2', '#e0597a'], lavender: ['#c4aeec', '#8a6bca'], 'biru-muda': ['#a6cdf1', '#5488cc'], mint: ['#a4dcc8', '#e77d95'], kuning: ['#f9db86', '#e58a52'] }, kue],
};
/** Gambar dengan pola rok lain (`{ ATAS, BAWAH, LEBAR }`), misalnya rok panjang. */
const denganPola = (lain, buat) => { pola = lain; try { return buat(); } finally { pola = BIASA; } };
export { badan, balon, cermin, datar, denganPola, kerah, luas, rok, svg, titik };

// Diimpor (natal.mjs): hanya alat gambarnya.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
mkdirSync(OUT, { recursive: true });
for (const [id, [warna, buat]] of Object.entries(GAUN)) Object.entries(warna).forEach(([w, isi], i) => writeFileSync(resolve(OUT, `dress_${id}${i ? `-${w}` : ''}.svg`), buat(isi)));
console.log(`${Object.keys(GAUN).length} gaun di ${OUT}`);
}
