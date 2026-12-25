#!/usr/bin/env node
/**
 * Baju Natal yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/natal.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Gaun Santa, Sweater Natal, Topi Santa, Bando Rusa, Syal Natal, dan Kaus Kaki
 * Permen, Kostum Sinterklas (dengan janggut), Kostum Rusa, dan Boots Bulu.
 * Satu fungsi per barang; warnanya di daftar NATAL paling bawah.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { badan, cermin, datar, rok, svg, titik } from './gaun.mjs';
import { pita } from './hiasan.mjs';
import { bidang, bulu, cat, garis, lengan, lewat, lipat, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const EMAS = '#e8bd5c';
const PUTIH = '#fffaf4';
const WARNA = { merah: '#cf3f4e', 'hijau-tua': '#3f7a60', pink: '#f3a5ba', putih: '#fbf4ea' };
const tepiBulu = (garisnya) => ({ ...cat(PUTIH), garis: garisnya });

/** Kepingan salju bergaris: enam lengan bercabang. */
const salju = (x, y, s, w, putar = 0) => {
  let d = '';
  for (let i = 0; i < 6; i++) d += `<path d="M0 0V-10M0 -6L-3 -9M0 -6L3 -9" transform="rotate(${i * 60})"/>`;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${putar}) scale(${s})" fill="none" stroke="${w}" stroke-width="1.700" stroke-linecap="round">${d}</g>`;
};
/** Lonceng emas kecil. */
const lonceng = (x, y, s, g, putar = 0) => `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${s})" stroke="${g}" stroke-width="1.300" stroke-linejoin="round"><circle cx="0" cy="13" r="3" fill="${ubah(EMAS, -0.3)}"/><path d="M-9 11C-6 7 -7 -4 0 -5C7 -4 6 7 9 11Q0 15 -9 11Z" fill="${EMAS}"/><path d="M-4 6C-3 2 -3 -1 -1 -2" stroke="#fff3cf" stroke-width="1.800" fill="none" stroke-linecap="round"/></g>`;
/** Daun holly dengan tiga buah merah. */
const holly = (x, y, s, g) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${g}" stroke-width="1.200" stroke-linejoin="round">${[-1, 1].map((k) => `<path transform="scale(${k} 1)" d="M1 0C5 -3 6 -8 9 -7Q11 -11 15 -9Q18 -12 25 -10Q21 -6 21 -2Q17 -1 15 2Q11 1 8 4Q4 4 1 0Z" fill="#4f9470"/><path transform="scale(${k} 1)" d="M4 -1Q12 -4 20 -8" fill="none" stroke-width=".9"/>`).join('')}${[[-4, 1], [4, 1], [0, -5]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4" fill="#dc4454"/><circle cx="${a - 1.2}" cy="${b - 1.2}" r="1.100" fill="#fff" stroke="none"/>`).join('')}</g>`;

const gaunSanta = (hex) => {
  const c = cat(hex);
  const b = tepiBulu(c.garis);
  const aksen = hex === WARNA.putih ? WARNA.merah : hex === WARNA.merah ? WARNA['hijau-tua'] : WARNA.merah;
  const benang = hex === WARNA.putih ? '#d9a9ae' : PUTIH;
  const LEHER = 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383';
  const manset = [[214, 768], [226, 786], [227, 806], [206, 818], [186, 812], [175, 792], [170, 774], [194, 780]];
  const kaki = [[-0.9, 0.7, 0.9], [-0.62, 0.77, 1.35], [-0.34, 0.68, 0.9], [-0.06, 0.78, 1.3], [0.24, 0.69, 0.95], [0.52, 0.77, 1.35], [0.82, 0.69, 0.95], [-0.48, 0.52, 0.65], [0.1, 0.52, 0.65], [0.62, 0.5, 0.65]];
  const jubah = 'M44 354Q90 362 128 380Q168 398 184 474Q96 512 0 516Q-96 512 -184 474Q-168 398 -128 380Q-90 362 -44 354Q-30 392 0 404Q30 392 44 354Z';
  const kelim = [[190, 466], [150, 482], [96, 494], [0, 502], [-96, 494], [-150, 482], [-190, 466], [-194, 488], [-152, 506], [-96, 518], [0, 526], [96, 518], [152, 506], [194, 488]];
  const krh = [[40, 346], [30, 374], [0, 392], [-30, 374], [-40, 346], [-64, 354], [-50, 392], [0, 418], [50, 392], [64, 354]];
  return svg(`${rok(c, { isi: '' })}${kaki.map(([t, v, s], i) => salju(...titik(t, v), s * 1.05, benang, i * 13)).join('')}
${bulu([...datar(0.93, -1.02, 1.02, 16), ...datar(1.04, -1.03, 1.03, 16).reverse()], 96, b, 'kb')}
<clipPath id="g"><path d="${badan(LEHER)}"/></clipPath><path d="${badan(LEHER)}" fill="${c.dasar}"/><g clip-path="url(#g)"><path d="M130 400L92 420Q92 500 94 556L78 640H140ZM-130 400L-92 420Q-92 500 -94 556L-78 640H-140Z" fill="${c.teduh}"/><path d="${lipat(60, 630, 54, 580, 62, 530, 6)}${lipat(-60, 630, -54, 580, -62, 530, -6)}" fill="${c.teduh}"/></g><path d="${badan(LEHER)}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>${[548, 580].map((y) => `<circle cx="0" cy="${y}" r="8" fill="${PUTIH}" stroke="${c.garis}" stroke-width="1.300"/><path d="M-4 ${y}q4 4 8 0M-3 ${y - 4}q3 -2 6 0" stroke="${b.dalam}" stroke-width="1.200" fill="none"/>`).join('')}
${bidang('M-90 610Q0 628 90 610L92 640Q0 658 -92 640Z', hex === WARNA.putih ? aksen : PUTIH, c, 1.500)}${bidang('M-17 616H17V653H-17Z', EMAS, c, 1.500)}<path d="M-9 624H9V645H-9Z" fill="${hex === WARNA.putih ? aksen : PUTIH}" stroke="${c.garis}" stroke-width="1.100"/><path d="M-13 620V649" stroke="#fff3cf" stroke-width="2"/>
${cermin((k) => `${lengan({ longgar: 10, manset: 0 }, c, `s${k}`)}${bulu(manset, 18, b, `m${k}`)}`)}
<clipPath id="j"><path d="${jubah}"/></clipPath><path d="${jubah}" fill="${c.dasar}"/><g clip-path="url(#j)"><path d="${[1, -1].map((s) => lipat(s * 118, 384, s * 142, 430, s * 146, 500, 10 * s) + lipat(s * 84, 372, s * 96, 430, s * 92, 510, 9 * s) + lipat(s * 48, 404, s * 54, 450, s * 46, 516, 7 * s)).join('')}" fill="${c.teduh}"/><path d="M150 404Q170 436 176 470L168 472Q162 438 143 404ZM-150 404Q-170 436 -176 470L-168 472Q-162 438 -143 404Z" fill="${c.terang}" opacity=".55"/></g><path d="${jubah}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>
${bulu(kelim, 92, b, 'kl')}${bulu(krh, 46, b, 'kr')}${pita(0, 414, 1.25, aksen, c.garis)}${lonceng(-7, 420, 1, c.garis, 14)}${lonceng(8, 420, 1, c.garis, -14)}`);
};

const SALJU = ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....'];
const POHON = ['....#....', '...###...', '..#####..', '...###...', '..#####..', '.#######.', '..#####..', '.#######.', '....#....'];
const HATI = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
/** Motif rajut: kotak-kotak kecil; `lekuk` menurunkan bagian tengahnya. */
const rajut = (peta, u0, y0, kotak, lekuk = 7, lebar = 116) => peta.map((baris, j) => [...baris].map((q, i) => {
  if (q !== '#') return '';
  const u = u0 + i * kotak;
  return Math.abs(u) > lebar ? '' : `M${n(u)} ${n(y0 + j * kotak + (1 - (u / lebar) ** 2) * lekuk)}h${kotak}v${kotak}h-${kotak}Z`;
}).join('')).join('');

const sweater = ([hex, m1, m2]) => {
  const c = cat(hex);
  const H = 736;
  const kanan = [[112, 383], [104, 440], [108, 500], [108, 560], [109, 622], [119, 684], [122, H - 18], [118, H - 4]];
  const kiri = [...kanan].reverse().map(([u, y]) => [-u, y]);
  const bentuk = `${lewat(kanan)}Q0 ${H + 10} ${kiri[0].join(' ')}${lewat(kiri, 'L')}Q-84 362 -46 353Q-32 384 0 390Q32 384 46 353Q84 362 112 383Z`;
  const K = 4;
  let [a, b, titikK] = ['', '', ''];
  for (let i = -3; i <= 2; i++) { a += rajut(SALJU, i * 88 + 26, 470, K); b += rajut(POHON, i * 88 + 70, 470, K, 7, 60); }
  for (const y of [456, 514]) for (let u = -116; u < 116; u += 8) a += rajut(['#'], u, y, K);
  for (const y of [448, 522]) for (let u = -112; u < 116; u += 16) b += rajut(['##'], u, y, K);
  for (let i = -3; i <= 3; i++) b += rajut(HATI, i * 36 - 14, 654, K);
  for (const y of [640, 684]) for (let u = -120; u < 122; u += 8) a += rajut(['#'], u, y, K, 7, 122);
  for (let j = 0; j < 5; j++) for (let i = -5; i <= 5; i++) titikK += rajut(['#'], i * 24 + (j % 2 ? 12 : 0) - 2, 544 + j * 20, K);
  for (let i = -4; i <= 4; i++) titikK += rajut(['#'], i * 24 - 2, 424, K, 7, 96);
  let v = '';
  for (let u = -132; u < 134; u += 9) v += `M${u} 380V${H}`;
  let rib = '';
  for (let u = -116; u < 118; u += 7) rib += `M${u} ${H - 20}L${n(u * 0.985)} ${H + 6}`;
  let ribL = '';
  for (let i = 1; i < 14; i++) { const t = i / 14; const q = (r, d) => { const x = -r + 2 * r * t; return [x, d - (x * x) / r * 0.78]; }; const [x1, y1] = q(47, 391); const [x2, y2] = q(55, 405); ribL += `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`; }
  const pitaLengan = () => {
    // Pita motif melintang di lengan atas, ikut miringnya lengan.
    let [p, q] = ['', ''];
    for (let i = 0; i < 12; i++) { const u = 92 + i * 8; const y = 462 + (u - 130) * -0.12; p += `M${u} ${n(y)}h4v4h-4ZM${u} ${n(y + 44)}h4v4h-4Z`; }
    for (let i = 0; i < 2; i++) SALJU.forEach((baris, j) => [...baris].forEach((z, k) => { if (z === '#') { const u = 113 + i * 42 + k * 4; q += `M${u} ${n(470 + j * 4 + (u - 130) * -0.12)}h4v4h-4Z`; } }));
    let t = '';
    for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) t += `M${100 + i * 24 + (j % 2) * 12} ${540 + j * 26}h4v4h-4Z`;
    return `<path d="${p}${t}" fill="${m1}"/><path d="${q}" fill="${m2}"/>`;
  };
  return svg(`<clipPath id="t"><path d="${bentuk}"/></clipPath><path d="${bentuk}" fill="${c.dasar}"/><g clip-path="url(#t)"><path d="${v}" stroke="${c.teduh}" stroke-width="1.200" opacity=".55"/>
<path d="M130 400L92 430Q90 500 94 560Q92 640 104 ${H + 10}H190V400ZM-130 400L-92 430Q-90 500 -94 560Q-92 640 -104 ${H + 10}H-190V400Z" fill="${c.teduh}"/><path d="${a}${titikK}" fill="${m1}"/><path d="${b}" fill="${m2}"/>
<path d="${[1, -1].map((s) => lipat(s * 103, 540, s * 80, 560, s * 56, 556, 7 * s) + lipat(s * 106, 600, s * 84, 624, s * 60, 632, 7 * s)).join('')}" fill="${c.dalam}" opacity=".35"/>
<path d="M-140 ${H - 24}Q0 ${H - 10} 140 ${H - 24}V${H + 20}H-140Z" fill="${c.dasar}"/><path d="${rib}" stroke="${c.dalam}" stroke-width="1.300" opacity=".75"/><path d="M-140 ${H - 24}Q0 ${H - 10} 140 ${H - 24}" stroke="${c.garis}" stroke-width="1.200" fill="none"/></g><path d="${bentuk}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>
${bidang('M-46 352Q-32 384 0 390Q32 384 46 352L56 358Q40 398 0 406Q-40 398 -56 358Z', c.dasar, c, 1.400)}<path d="${ribL}" stroke="${c.dalam}" stroke-width="1.200" opacity=".7"/>
${cermin((k) => lengan({ longgar: 14, manset: 27, rib: true, lenganHias: pitaLengan }, c, `l${k}`))}`);
};

const topiSanta = (hex) => {
  const c = cat(hex);
  const b = tepiBulu(c.garis);
  const d = 'M-93 144C-92 92 -46 46 8 42C62 38 112 66 128 112C135 132 137 148 136 162C124 152 112 134 96 124C94 132 94 138 93 144Q0 108 -93 144Z';
  const pinggir = [[-101, 146], [-62, 124], [0, 115], [62, 124], [101, 146], [104, 166], [62, 148], [0, 140], [-62, 148], [-104, 166]];
  return svg(`<clipPath id="h"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#h)"><path d="${lipat(96, 126, 70, 92, 30, 74, 12)}${lipat(70, 124, 44, 98, 4, 92, 9)}${lipat(132, 160, 116, 116, 84, 84, 9)}" fill="${c.teduh}"/><path d="M-78 124C-70 88 -40 62 -4 56" stroke="${c.terang}" stroke-width="9" fill="none" stroke-linecap="round" opacity=".6"/></g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>${garis('M96 124C84 104 62 88 38 80', c, 1.200)}
${bulu(pinggir, 50, b, 'pg')}${bulu([[136, 158], [150, 164], [156, 178], [150, 192], [136, 198], [122, 192], [116, 178], [122, 164]], 15, b, 'pp')}${holly(-66, 141, 0.95, c.garis)}`);
};

const bandoRusa = () => {
  const c = cat('#a9774f');
  const tanduk = 'M43 106C46 84 60 68 62 34M50 82C40 74 35 62 36 48M59 62C70 60 79 50 81 36';
  const ban = 'M-91 206C-90 132 -46 97 0 97S90 132 91 206';
  return svg(`${cermin(() => `<path d="M62 112C72 94 96 86 116 92C112 110 92 124 72 124Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.500" stroke-linejoin="round"/><path d="M74 112C82 102 94 97 106 98C100 108 88 115 77 117Z" fill="#f6c9cb"/><path d="${tanduk}" stroke="${c.garis}" stroke-width="12.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${tanduk}" stroke="#c79a6c" stroke-width="9.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 100C45 82 57 68 59.500 38" stroke="#e6c39a" stroke-width="2.400" fill="none" stroke-linecap="round"/>`)}
<path d="${ban}" stroke="${c.garis}" stroke-width="9.400" fill="none" stroke-linecap="round"/><path d="${ban}" stroke="#cf3f4e" stroke-width="6.600" fill="none" stroke-linecap="round"/>${holly(-44, 108, 0.9, c.garis)}${lonceng(46, 104, 0.95, c.garis, 10)}`);
};

const syal = ([hex, dua]) => {
  const c = cat(hex);
  const lilit = 'M-54 350Q-30 384 0 386Q30 384 54 350Q72 358 78 380Q60 424 0 432Q-60 424 -78 380Q-72 358 -54 350Z';
  const ekor = 'M8 410Q30 402 50 410L64 578Q44 588 22 584Z';
  const jumbai = (x1, y1, x2, y2) => Array.from({ length: 8 }, (_, i) => { const [x, y] = [x1 + ((x2 - x1) * i) / 7, y1 + ((y2 - y1) * i) / 7]; return `M${n(x)} ${n(y)}q${i % 2 ? 2 : -1} 9 1 18`; }).join('');
  const ekor2 = 'M-6 414Q12 404 32 412L22 536Q2 542 -20 534Z';
  const strip = (id, d, isi) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#${id})">${isi}</g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.600" stroke-linejoin="round"/>`;
  const datarS = (y0, y1) => { let g = ''; for (let y = y0; y < y1; y += 34) g += `<path d="M-60 ${y}Q20 ${y + 12} 90 ${y}" stroke="${dua}" stroke-width="13" fill="none"/>`; return g; };
  let rusuk = '';
  for (let u = -40; u < 80; u += 6) rusuk += `M${u} 400L${n(u * 1.12)} 600`;
  const tenun = `<path d="${rusuk}" stroke="${c.garis}" stroke-width="1" opacity=".16"/>`;
  return svg(`<path d="${jumbai(-18, 534, 21, 535)}" stroke="${c.garis}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="${jumbai(-18, 534, 21, 535)}" stroke="${dua}" stroke-width="3" stroke-linecap="round" fill="none"/>${strip('e2', ekor2, `${datarS(440, 545)}${tenun}<path d="M20 400L40 400L24 540L10 540Z" fill="${c.garis}" opacity=".16"/>`)}
<path d="${jumbai(25, 583, 62, 578)}" stroke="${c.garis}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="${jumbai(25, 583, 62, 578)}" stroke="${dua}" stroke-width="3" stroke-linecap="round" fill="none"/>${strip('e1', ekor, `${datarS(446, 590)}${tenun}`)}
${strip('ll', lilit, `${[-66, -40, -13, 13, 40, 66].map((u) => `<path d="M${n(u * 0.72)} 340Q${n(u * 0.98)} 388 ${n(u * 1.06)} 440" stroke="${dua}" stroke-width="12" fill="none"/>`).join('')}<path d="M-80 384Q-54 414 0 420Q54 414 80 384L80 440H-80Z" fill="${c.garis}" opacity=".16"/>`)}${garis('M-70 366Q-44 400 0 404Q30 402 48 390', c, 1.200)}${garis('M12 424Q30 430 48 420', c, 1.100)}`);
};

// Tepi dalam dan luar kaki Eli per ketinggian (dari base_body), sampai ujung jari.
const KAKI = [[1172, 21, 113], [1190, 26, 115], [1220, 30, 119], [1250, 29, 121], [1280, 32, 121], [1310, 35, 119], [1340, 40, 116], [1370, 44, 113], [1400, 47, 108], [1430, 48, 103], [1460, 49, 98], [1494, 47, 95], [1514, 43.5, 97], [1534, 45, 95.5], [1556, 44, 97], [1580, 43, 105], [1604, 40, 111], [1618, 38, 114], [1634, 41, 111], [1644, 47, 104], [1650, 60, 90]];
const kausKaki = ([hex, dua]) => {
  const c = cat(hex);
  const d = `M${KAKI[0][1] - 1} 1172Q${(KAKI[0][1] + KAKI[0][2]) / 2} 1184 ${KAKI[0][2] + 1} 1172${lewat(KAKI.slice(1).map(([y, , b]) => [b + 1, y]), 'L')}${lewat([...KAKI].reverse().map(([y, a]) => [a - 1, y]), 'L')}Z`;
  let g = '';
  for (let y = 1212; y < 1650; y += 38) g += `<path d="M0 ${y}Q74 ${y + 20} 150 ${y}" stroke="${dua}" stroke-width="19" fill="none"/>`;
  return svg(cermin((k) => `<clipPath id="q${k}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#q${k})">${g}<path d="${lewat(KAKI.map(([y, a]) => [a + 11, y]))}L0 1660V1160Z" fill="${c.garis}" opacity=".17"/><path d="${lewat(KAKI.map(([y, , b]) => [b - 7, y]))}L160 1660V1160Z" fill="${c.garis}" opacity=".12"/><path d="M0 1160H150V1192Q74 1204 0 1192Z" fill="${dua}"/><path d="M0 1192Q74 1204 150 1192" stroke="${c.garis}" stroke-width="1.200" fill="none"/></g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>${pita(70, 1189, 0.62, hex, c.garis)}`));
};

/** Kostum Sinterklas: mantel merah berpinggir bulu, sabuk hitam, celana longgar. */
const sinterklas = (hex) => {
  const c = cat(hex);
  const b = tepiBulu(c.garis);
  const h = cat('#46414d');
  const LUAR = [[812, 150], [880, 160], [960, 158], [1040, 147], [1120, 130], [1190, 123], [1236, 118.5], [1290, 119.500], [1350, 116], [1400, 107], [1446, 98], [1492, 95]];
  const DALAM = [[812, 0], [880, 0], [925, 0], [950, 7], [1040, 10], [1120, 14], [1190, 22], [1236, 28.500], [1290, 32], [1350, 38], [1400, 46], [1446, 51], [1492, 50]];
  const celana = `${lewat(LUAR.map(([y, u]) => [u, y]))}${lewat([...DALAM].reverse().map(([y, u]) => [u, y]), 'L')}Z`;
  const kaki = (k) => `<clipPath id="c${k}"><path d="${celana}"/></clipPath><path d="${celana}" fill="${c.dasar}"/><g clip-path="url(#c${k})"><path d="${lewat(DALAM.map(([y, u]) => [u + 15, y]))}L0 1480V800Z" fill="${c.teduh}"/><path d="${lewat(LUAR.map(([y, u]) => [u - 12, y]))}L190 1480V800Z" fill="${c.teduh}" opacity=".7"/><path d="${lipat(20, 1090, 60, 1110, 100, 1098, 9)}${lipat(130, 1140, 96, 1162, 60, 1156, 9)}${lipat(24, 1200, 60, 1222, 96, 1212, 8)}${lipat(132, 1330, 100, 1362, 66, 1356, 9)}${lipat(26, 1390, 60, 1416, 96, 1404, 9)}${lipat(80, 900, 74, 960, 82, 1040, 8)}" fill="${c.teduh}"/><path d="M58 930Q56 1010 60 1080" stroke="${c.terang}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".5"/></g>${garis('M126 1144Q108 1160 88 1158M28 1204Q50 1218 72 1216M114 1340Q102 1354 86 1356', c, 1.1)}<path d="${celana}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>${garis('M53 1478Q73 1487 93 1478', c, 1.1)}`;
  const mantel = 'M112 383C106 420 108 480 107 540Q100 590 101 632Q120 720 158 796Q168 818 172 838Q86 860 0 862Q-86 860 -172 838Q-168 818 -158 796Q-120 720 -101 632Q-100 590 -107 540C-108 480 -106 420 -112 383Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383Z';
  const krh = [[40, 344], [30, 374], [0, 392], [-30, 374], [-40, 344], [-70, 352], [-60, 398], [0, 428], [60, 398], [70, 352]];
  const manset = [[212, 762], [226, 782], [228, 806], [206, 819], [184, 812], [172, 792], [167, 768], [192, 776]];
  return svg(`${cermin(kaki)}<clipPath id="m"><path d="${mantel}"/></clipPath><path d="${mantel}" fill="${c.dasar}"/><g clip-path="url(#m)"><path d="M130 400L92 420Q90 520 90 600L84 640Q104 740 138 870H200V400ZM-130 400L-92 420Q-90 520 -90 600L-84 640Q-104 740 -138 870H-200V400Z" fill="${c.teduh}"/><path d="${[1, -1].map((s) => lipat(s * 66, 668, s * 82, 750, s * 96, 850, 12 * s) + lipat(s * 36, 672, s * 42, 760, s * 48, 856, 9 * s) + lipat(s * 80, 612, s * 64, 570, s * 70, 520, 8 * s) + lipat(s * 104, 470, s * 80, 492, s * 52, 486, 8 * s)).join('')}" fill="${c.teduh}"/></g><path d="${mantel}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>
${bulu([[-15, 410], [15, 410], [15, 520], [15, 630], [16, 740], [18, 850], [-18, 850], [-16, 740], [-15, 630], [-15, 520]], 86, b, 'dp')}${bulu([[-174, 822], [-90, 840], [0, 846], [90, 840], [174, 822], [180, 852], [90, 872], [0, 878], [-90, 872], [-180, 852]], 74, b, 'km')}
${bidang('M-104 614Q0 634 104 614L107 652Q0 674 -107 652Z', h.dasar, c, 1.600)}<path d="M-102 621Q0 641 102 621" stroke="${h.terang}" stroke-width="2.200" fill="none" opacity=".7"/>${bidang('M-27 618H27V672H-27Z', EMAS, c, 1.600)}<path d="M-16 629H16V661H-16Z" fill="${h.dasar}" stroke="${c.garis}" stroke-width="1.200"/><path d="M-22 623V667" stroke="#fff3cf" stroke-width="2.600"/><path d="M-20 645H4" stroke="${EMAS}" stroke-width="5"/>
${cermin((k) => `${lengan({ longgar: 14, manset: 0 }, c, `s${k}`)}${bulu(manset, 18, b, `m${k}`)}`)}${bulu(krh, 48, b, 'kr')}`);
};

/** Kostum Rusa: gaun plush cokelat berperut krem, kalung lonceng, ujung lengan seperti kuku. */
const rusa = ([hex, perut, kalung]) => {
  const c = cat(hex);
  const p = { ...cat(perut), garis: c.garis };
  const kuku = cat(ubah(hex, -0.45));
  const LEHER = 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383';
  const tutul = [[-0.42, 0.84, 7], [0.42, 0.84, 7], [-0.7, 0.5, 9], [-0.9, 0.62, 7], [-0.72, 0.78, 8], [0.7, 0.5, 9], [0.9, 0.62, 7], [0.72, 0.78, 8]].map(([t, v, r]) => { const [x, y] = titik(t, v); return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${r}" ry="${r * 0.86}" fill="${perut}"/>`; }).join('');
  const oval = 'M0 438C40 436 62 474 64 530C66 580 58 622 76 690C90 740 78 822 0 832C-78 822 -90 740 -76 690C-58 622 -66 580 -64 530C-62 474 -40 436 0 438Z';
  const krh = [[42, 348], [30, 376], [0, 392], [-30, 376], [-42, 348], [-62, 356], [-50, 394], [0, 418], [50, 394], [62, 356]];
  let ikal = '';
  for (let i = 0; i < 22; i++) { const u = ((i * 37) % 100) - 50; const y = 470 + ((i * 53) % 350); ikal += `M${u} ${y}q4 5 9 0`; }
  const ujung = (k) => `<clipPath id="u${k}"><path d="M150 776L240 742V840H150Z"/></clipPath><g clip-path="url(#u${k})">${lengan({ longgar: 13, manset: 0 }, { ...kuku, garis: c.garis }, `v${k}`)}</g>${bulu([[168, 764], [192, 758], [218, 742], [223, 762], [196, 780], [172, 786]], 15, p, `m${k}`)}${garis('M207 780Q205 792 207 806', c, 1.4)}`;
  return svg(`${rok(c, {})}${tutul}${bulu([...datar(0.94, -1.02, 1.02, 16), ...datar(1.04, -1.03, 1.03, 16).reverse()], 96, p, 'kb')}
<clipPath id="g"><path d="${badan(LEHER)}"/></clipPath><path d="${badan(LEHER)}" fill="${c.dasar}"/><g clip-path="url(#g)"><path d="M130 400L92 420Q92 500 94 556L78 640H140ZM-130 400L-92 420Q-92 500 -94 556L-78 640H-140Z" fill="${c.teduh}"/></g><path d="${badan(LEHER)}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>
<path d="${oval}" fill="${perut}" stroke="${c.garis}" stroke-width="1.500"/><path d="${ikal}" stroke="${p.dalam}" stroke-width="1.700" fill="none" stroke-linecap="round" opacity=".7"/>
${cermin((k) => `${lengan({ longgar: 13, manset: 0, lenganHias: () => `<g fill="${perut}"><ellipse cx="142" cy="450" rx="7" ry="6"/><ellipse cx="128" cy="496" rx="6" ry="5"/><ellipse cx="152" cy="530" rx="7" ry="6"/><ellipse cx="136" cy="576" rx="6" ry="5"/><ellipse cx="164" cy="610" rx="6" ry="5"/></g>` }, c, `s${k}`)}${ujung(k)}`)}
${bulu(krh, 40, p, 'kr')}<path d="M-58 388Q0 436 58 388L60 400Q0 450 -60 400Z" fill="${kalung}" stroke="${c.garis}" stroke-width="1.500" stroke-linejoin="round"/>${pita(0, 426, 1.05, kalung, c.garis)}${lonceng(0, 434, 2, c.garis)}`);
};

/** Janggut dan kumis Sinterklas; mulutnya mengintip sedikit di bawah kumis. */
const janggut = () => {
  const b = { ...cat('#fffdf8'), garis: '#8a7f8e' };
  const isi = [[-76, 250], [-66, 268], [-52, 288], [-26, 300], [0, 292], [26, 300], [52, 288], [66, 268], [76, 250], [80, 280], [74, 330], [58, 382], [32, 420], [0, 440], [-32, 420], [-58, 382], [-74, 330], [-80, 280]];
  const kumis = 'M0 281C14 268 40 270 52 284C60 292 70 290 76 282C74 302 52 310 34 304C18 300 8 296 0 290C-8 296 -18 300 -34 304C-52 310 -74 302 -76 282C-70 290 -60 292 -52 284C-40 270 -14 268 0 281Z';
  let helai = '';
  for (const [u, y] of [[-56, 320], [-36, 330], [-14, 336], [12, 336], [34, 330], [56, 320], [-42, 368], [-18, 382], [8, 384], [32, 370], [-14, 414], [12, 412]]) helai += `M${u} ${y}q${u < 0 ? 5 : -5} 14 ${u < 0 ? 1 : -1} 28`;
  return svg(`${bulu(isi, 62, b, 'jg')}<path d="${helai}" stroke="${b.dalam}" stroke-width="1.800" fill="none" stroke-linecap="round" opacity=".7"/><path d="${kumis}" fill="${b.dasar}" stroke="${b.garis}" stroke-width="1.600" stroke-linejoin="round"/>${garis('M10 287Q30 280 46 290M-10 287Q-30 280 -46 290M14 294Q30 292 40 298M-14 294Q-30 292 -40 298', b, 1)}`);
};

/** Boots pendek dengan mulut bulu. */
const bootsBulu = (hex) => {
  const c = cat(hex);
  const b = tepiBulu(c.garis);
  const sol = cat(hex === '#fbf4ea' ? '#c9b49c' : ubah(hex, -0.4));
  const d = `${lewat([[110, 1392], [110, 1440], [107, 1490], [109, 1530], [116, 1572], [125, 1612], [127, 1644]])}L28 1644${lewat([[28, 1644], [31, 1606], [38, 1566], [41, 1526], [42, 1484], [41, 1440], [41, 1392]], 'L')}Z`;
  const satu = (k) => `<path d="M26 1640H129Q131 1664 122 1668Q78 1676 32 1668Q24 1662 26 1640Z" fill="${sol.dasar}" stroke="${c.garis}" stroke-width="1.500" stroke-linejoin="round"/><clipPath id="z${k}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#z${k})"><path d="${lewat([[53, 1390], [54, 1450], [54, 1520], [49, 1590], [42, 1650]])}L0 1650V1390Z" fill="${c.teduh}"/><path d="${lipat(110, 1500, 80, 1522, 46, 1512, 9)}${lipat(40, 1536, 74, 1554, 110, 1542, 8)}${lipat(112, 1456, 90, 1470, 62, 1466, 7)}" fill="${c.dalam}" opacity=".7"/><path d="M97 1424Q99 1460 95 1490M108 1580Q116 1604 116 1624" stroke="${c.terang}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/><path d="M34 1606Q78 1572 122 1606" stroke="${c.garis}" stroke-width="1.200" fill="none" opacity=".7"/></g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>${bulu([[40, 1374], [76, 1381], [112, 1374], [114, 1408], [76, 1417], [38, 1408]], 23, b, `y${k}`)}`;
  return svg(cermin(satu));
};

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const M = WARNA.merah;
const HJ = WARNA['hijau-tua'];
const NATAL = {
  'dress_gaun-santa': [WARNA, gaunSanta],
  'top_sweater-natal': [{ merah: [M, PUTIH, '#f6d9a0'], 'hijau-tua': [HJ, PUTIH, '#f2b8bd'], putih: [WARNA.putih, '#d45563', HJ], pink: ['#f6b9c8', PUTIH, '#d45563'] }, sweater],
  'acc-head_topi-santa': [WARNA, topiSanta],
  'acc-head_bando-rusa': [{ asli: null }, bandoRusa],
  'acc-neck_syal-natal': [{ merah: [M, PUTIH], 'hijau-tua': [HJ, PUTIH], pink: ['#f3a5ba', PUTIH] }, syal],
  'dress_kostum-sinterklas': [{ merah: M, 'hijau-tua': HJ }, sinterklas],
  'dress_kostum-rusa': [{ cokelat: ['#b98558', '#fbead2', M], putih: ['#e9dccb', '#fffaf2', M], pink: ['#f0aebb', '#fff3ee', '#d45563'] }, rusa],
  'acc-neck_janggut-sinterklas': [{ asli: null }, janggut],
  'shoes_boots-bulu': [{ hitam: '#4a4551', cokelat: '#9a6a47', merah: M, putih: WARNA.putih }, bootsBulu],
  'legs_kaus-kaki-permen': [{ merah: [PUTIH, M], 'hijau-tua': [PUTIH, HJ], pink: [PUTIH, '#f3a5ba'] }, kausKaki],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(NATAL)) Object.entries(warna).forEach(([w, isi], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(isi).replace('gaun.mjs; ubah', 'natal.mjs; ubah')));
console.log(`${Object.keys(NATAL).length} barang Natal di ${OUT}`);
