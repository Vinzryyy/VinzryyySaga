#!/usr/bin/env node
/**
 * Busana bangsawan Korea dari beberapa zaman, digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/korea.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Goguryeo (jaket panjang bersabuk, rok lipit belang), Silla (rok dada tinggi
 * dan selendang), Goryeo (jubah tipis), Dangui Joseon, dan Wonsam (jubah
 * upacara ratu). Terinspirasi dari zamannya, bukan salinan satu benda museum.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { badan, cermin, datar, denganPola, rok, svg, titik } from './gaun.mjs';
import { bunga } from './hiasan.mjs';
import { bidang, cat, garis, lengan, lewat, lipat, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const PUTIH = '#fffaf4';
const EMAS = '#e3bd6c';
const TUA = '#b98a3e';
const LEHER = 'Q-84 362 -42 350Q-26 392 -3 424Q26 392 42 350Q84 362 112 383';
const TINGGI = [[500, 107], [560, 109], [610, 116], [660, 129], [720, 151], [780, 175], [850, 200], [900, 214], [950, 226]];
const polaTinggi = (BAWAH, ...lanjut) => ({ ATAS: 505, BAWAH, LEBAR: [...TINGGI, ...lanjut] });
const PANJANG = [[1000, 244], [1100, 268], [1250, 298], [1400, 322], [1520, 340]];

/** Kerah silang dengan tepi putih. */
const kerahSilang = (w, c) => `${bidang('M-42 349Q-28 388 -4 420L-13 440Q-44 402 -57 354Z', w, c, 1.400)}${bidang('M42 349Q28 398 -10 438Q-20 449 -27 468L-10 474Q-4 456 8 444Q46 404 58 354Z', w, c, 1.500)}<path d="M-42 349Q-28 388 -5 419L-9 427Q-36 394 -49 351ZM42 349Q28 398 -8 436L0 443Q36 406 50 351Z" fill="#fffdf8" stroke="${c.garis}" stroke-width="1"/>`;
/** Pita goreum: satu daun dan dua ekor panjang. */
const goreum = (w, c, p = 1) => `${bidang(`M-22 474Q-30 ${540 * p} -52 ${604 * p}Q-44 ${610 * p} -32 ${611 * p}Q-16 550 -12 476Z`, w, c, 1.4)}${bidang(`M-14 474Q-10 556 -20 ${646 * p}Q-8 ${650 * p} 3 ${645 * p}Q8 556 -2 474Z`, w, c, 1.4)}${bidang('M-14 464Q18 440 50 452Q58 462 50 474Q20 484 -12 476Z', w, c, 1.5)}<path d="M-8 469Q20 456 44 461Q46 465 43 468Q18 473 -8 472Z" fill="${ubah(w, -0.3)}"/>${bidang('M-24 460Q-14 455 -5 461Q-2 470 -6 480Q-15 484 -24 479Q-28 469 -24 460Z', w, c, 1.5)}`;
/** Norigae: liontin bunga, simpul, dan rumbai. */
const norigae = (x, y, s, w, g) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -40V8" stroke="${w}" stroke-width="3"/>${bunga(0, 0, 1.7, 0, '#fff3ee', TUA)}<circle cy="17" r="4.500" fill="${EMAS}" stroke="${g}" stroke-width="1"/>${[-9, 0, 9].map((u) => `<path d="M${u - 3} 24H${u + 3}L${u + 5} ${u ? 84 : 94}Q${u} ${u ? 88 : 98} ${u - 5} ${u ? 84 : 94}Z" fill="${w}" stroke="${g}" stroke-width="1.100" stroke-linejoin="round"/><path d="M${u - 4} 29H${u + 4}" stroke="${EMAS}" stroke-width="3.400"/>`).join('')}<path d="M-12 22H12" stroke="${EMAS}" stroke-width="3"/></g>`;
/** Cap emas (geumbak): bunga dalam lingkaran bersulur. */
const cap = (x, y, s) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})"><circle r="12" fill="none" stroke="${EMAS}" stroke-width="1.800"/><circle r="15.500" fill="none" stroke="${EMAS}" stroke-width="1.100" stroke-dasharray="3 3.100"/>${bunga(0, 0, 0.95, 0, EMAS, TUA)}</g>`;
const pitaEmas = (v, k, s) => `<path d="${lewat(datar(v - 0.035, -1, 1))}${lewat(datar(v + 0.035, -1, 1))}" stroke="${EMAS}" stroke-width="2.600" fill="none"/>${Array.from({ length: k }, (_, i) => cap(...titik(-0.92 + (1.84 * i) / (k - 1), v), s)).join('')}`;
const isiBadan = (c, d, id, isi = '') => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#${id})">${isi}</g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>`;
const SISI_TEDUH = 'M130 400L93 420Q90 480 95 560L122 700H150ZM-130 400L-93 420Q-90 480 -95 560L-122 700H-150Z';

/** Lengan lebar jatuh; `belang` = garis warna dari ujung ke atas. */
const LEBAR_D = 'M112 382Q148 394 164 446C190 566 236 700 290 892Q300 926 284 944Q214 986 138 944Q128 936 131 914C140 790 116 640 97 508Q98 412 112 382Z';
const lenganLebar = (c, k, { belang = [], ujung = PUTIH, isi = '' } = {}) => {
  let s = '';
  const jalur = (y) => `M330 ${y - 46}Q222 ${y + 34} 90 ${y - 4}`;
  s += `<path d="${jalur(938)}" stroke="${ujung}" stroke-width="74" fill="none"/><path d="${jalur(901)}" stroke="${c.garis}" stroke-width="1.300" fill="none"/>`;
  belang.forEach((w, i) => { const y = 888 - i * 26; s += `<path d="${jalur(y)}" stroke="${w}" stroke-width="26" fill="none"/><path d="${jalur(y - 13)}" stroke="${c.garis}" stroke-width="1.100" fill="none"/>`; });
  return `<clipPath id="w${k}"><path d="${LEBAR_D}"/></clipPath><path d="${LEBAR_D}" fill="${c.dasar}"/><g clip-path="url(#w${k})">${s}${isi}<path d="M97 500C116 640 140 790 128 950L150 950C160 800 140 650 112 520Z" fill="${c.dalam}" opacity=".35"/><path d="${lipat(120, 470, 158, 640, 196, 900, 10)}${lipat(140, 440, 194, 640, 250, 900, 9)}${lipat(112, 560, 142, 690, 164, 920, 9)}" fill="${c.dalam}" opacity=".3"/><path d="M160 452C186 570 230 700 280 880" stroke="${c.terang}" stroke-width="7" fill="none" opacity=".5"/></g><path d="${LEBAR_D}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>`;
};

const goguryeo = ([jaket, tepi, a, b2, sabuk]) => denganPola({ ATAS: 630, BAWAH: 1500, LEBAR: [[628, 88], [700, 135], [760, 164], [830, 196], [910, 215], [950, 222], [1000, 238], [1150, 272], [1300, 298], [1520, 326]] }, () => {
  const c = cat(jaket);
  const r = cat(a);
  let belang = '';
  const T = 15;
  for (let i = 0; i < T; i += 2) { const [p, q] = [-1.03 + (2.06 * i) / T, -1.03 + (2.06 * (i + 1)) / T]; const g = (t) => Array.from({ length: 12 }, (_, j) => titik(t, -0.02 + (j / 11) * 1.08)); belang += `${lewat(g(p))}${lewat(g(q).reverse(), 'L')}Z`; }
  const sisi = [[112, 383], [106, 440], [107, 500], [106, 555], [96, 596], [90, 632], [124, 694], [152, 748], [170, 798]];
  const d = `${lewat(sisi)}Q0 836 -170 798${lewat(sisi.slice(0, -1).reverse().map(([u, y]) => [-u, y]), 'L')}${LEHER}Z`;
  return svg(`${rok(r, { isi: `<path d="${belang}" fill="${b2}"/>` })}<path d="${lewat(datar(0.965, -0.997, 0.997))}" stroke="${tepi}" stroke-width="30" fill="none"/>
${isiBadan(c, d, 'g', `<path d="${SISI_TEDUH}" fill="${c.teduh}"/><path d="${[-1, 1].map((s) => `${lipat(s * 50, 648, s * 72, 720, s * 80, 820, 11 * s)}${lipat(s * 78, 640, s * 118, 710, s * 132, 800, 9 * s)}${lipat(s * 24, 650, s * 30, 730, s * 34, 826, 7 * s)}`).join('')}" fill="${c.teduh}"/><path d="M-176 786Q0 824 176 786" stroke="${tepi}" stroke-width="30" fill="none"/><path d="M-176 768Q0 807 176 768" stroke="${EMAS}" stroke-width="2.600" fill="none"/>${[-128, -86, -43, 43, 86, 128].map((u) => bunga(u, 805 - (u / 176) ** 2 * 19, 0.95, u, EMAS, TUA)).join('')}`)}
${bidang('M-14 446Q-20 560 -18 640L-16 811Q-4 813 8 812L6 640Q4 540 10 440Z', tepi, c, 1.300)}<path d="M-15 470Q-17 560 -13 640L-11 806" stroke="${EMAS}" stroke-width="1.800" fill="none"/>
${kerahSilang(tepi, c)}
${bidang('M-93 612Q0 631 93 612L95 644Q0 664 -95 644Z', sabuk, c, 1.500)}<path d="M-93 620Q0 639 93 620M-94 637Q0 656 94 637" stroke="${ubah(sabuk, 0.4)}" stroke-width="1.600" fill="none"/>${bidang('M22 646Q34 740 30 830L42 824L54 834Q56 740 40 646ZM30 646Q58 720 72 790L82 780L94 784Q78 712 46 644Z', sabuk, c, 1.300)}${bidang('M18 626Q30 618 44 626Q50 640 44 656Q30 662 18 656Q12 640 18 626Z', sabuk, c, 1.500)}
${cermin((k) => lengan({ longgar: 16, manset: 34, trim: tepi, setrip: [0.9], warnaSetrip: EMAS }, c, `s${k}`))}`);
});

const silla = ([atas, bawah, simpul, selendang]) => denganPola({ ATAS: 462, BAWAH: 1500, LEBAR: [[455, 109], ...TINGGI, ...PANJANG] }, () => {
  const [a, b] = [cat(atas), cat(bawah)];
  const s = cat(selendang);
  const bundar = [[-0.66, 0.36], [0, 0.42], [0.66, 0.36], [-0.36, 0.55], [0.36, 0.55], [-0.72, 0.68], [0, 0.7], [0.72, 0.68]].map(([t, v]) => { const [x, y] = titik(t, v); return `${[0, 60, 120, 180, 240, 300].map((q) => bunga(x + 19 * Math.cos((q * Math.PI) / 180), y + 19 * Math.sin((q * Math.PI) / 180), 0.62, q, ubah(bawah, 0.6), ubah(bawah, -0.2))).join('')}${bunga(x, y, 1.35, 0, EMAS, TUA)}`; }).join('');
  const kain = 'M98 366Q142 384 166 446C188 540 196 600 206 668C222 780 246 900 238 1040Q236 1130 254 1216L286 1206L300 1220C304 1100 300 980 282 860C262 740 236 640 214 560C196 480 180 400 122 362Z';
  return svg(`${isiBadan(a, badan(LEHER), 'g', `<path d="${SISI_TEDUH}" fill="${a.teduh}"/>`)}${kerahSilang(simpul, a)}
${rok(b, {})}<path d="${lewat(datar(0.945, -0.997, 0.997))}" stroke="${simpul}" stroke-width="44" fill="none"/>${bundar}<path d="${lewat(datar(0.922, -1, 1))}${lewat(datar(0.968, -1, 1))}" stroke="${EMAS}" stroke-width="2.600" fill="none"/>${Array.from({ length: 11 }, (_, i) => bunga(...titik(-0.92 + i * 0.184, 0.945), 1.25, i * 30, EMAS, TUA)).join('')}
${bidang('M-111 452Q0 474 111 452L111 486Q0 508 -111 486Z', simpul, b, 1.500)}<path d="M-111 459Q0 481 111 459M-111 479Q0 501 111 479" stroke="${EMAS}" stroke-width="2" fill="none"/>${[-80, -40, 0, 40, 80].map((u) => bunga(u, 480 - (u / 111) ** 2 * 11, 0.7, u, EMAS, TUA)).join('')}
${bidang('M-14 494Q-28 660 -34 850L-22 844L-10 854Q-2 660 2 494ZM-2 494Q14 640 22 780L34 772L46 780Q36 620 14 494Z', simpul, b, 1.400)}<path d="M-26 826L-12 830M26 758L42 758" stroke="${EMAS}" stroke-width="3.400"/>${bidang('M-3 492C-20 470 -46 472 -48 484C-48 502 -24 510 -3 498ZM3 492C20 470 46 472 48 484C48 502 24 510 3 498Z', simpul, b, 1.400)}<rect x="-8" y="484" width="16" height="19" rx="5" fill="${simpul}" stroke="${b.garis}" stroke-width="1.400"/>
${cermin((k) => `${lengan({ longgar: 18, manset: 30, trim: simpul, setrip: [0.9], warnaSetrip: EMAS }, a, `s${k}`)}<path d="${kain}" fill="${s.dasar}" opacity=".72"/><path d="M120 374Q168 430 190 540C212 660 256 800 262 940Q266 1080 272 1200M108 370Q156 420 178 520C196 640 238 800 246 940" stroke="${s.dalam}" stroke-width="1.800" fill="none" opacity=".6"/><path d="M250 1182L302 1186" stroke="${EMAS}" stroke-width="4"/><path d="${kain}" fill="none" stroke="${s.garis}" stroke-width="1.400" stroke-linejoin="round" opacity=".85"/>`)}`);
});

const goryeo = ([atas, bawah, jubah, simpul]) => denganPola(polaTinggi(1500, ...PANJANG), () => {
  const [a, b, j] = [cat(atas), cat(bawah), cat(jubah)];
  const teratai = (t, v, s) => { const [x, y] = titik(t, v); return `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" fill="${ubah(bawah, 0.62)}" stroke="${ubah(bawah, -0.3)}" stroke-width="1.100" stroke-linejoin="round"><path d="M0 18Q-8 40 0 62" fill="none" stroke-width="2"/><path d="M0 8C-22 14 -34 4 -36 -6C-24 -8 -10 -2 0 8C10 -2 24 -8 36 -6C34 4 22 14 0 8Z"/><path d="M0 9C-16 4 -23 -10 -20 -20C-10 -16 -2 -6 0 9C2 -6 10 -16 20 -20C23 -10 16 4 0 9Z"/><path d="M0 9C-10 -2 -9 -18 0 -28C9 -18 10 -2 0 9Z"/></g>`; };
  // Jubah luar tipis: terbuka di depan, sampai betis.
  const bk = [[46, 352], [52, 420], [56, 520], [70, 680], [86, 900], [98, 1180], [104, 1392]];
  const sp = [[112, 383], [106, 440], [107, 500], [112, 590], [131, 660], [177, 780], [216, 900], [250, 1010], [290, 1200], [316, 1384]];
  const jd = `${lewat(bk)}Q210 1404 316 1384${lewat([...sp].reverse(), 'L')}Q84 362 46 352Z`;
  return svg(`${rok(b, {})}<path d="${lewat(datar(0.955, -0.997, 0.997))}" stroke="${simpul}" stroke-width="28" fill="none"/>${[[0, 0.42, 1], [-0.24, 0.58, 0.95], [0.24, 0.58, 0.95], [0, 0.74, 1.15]].map((q) => teratai(...q)).join('')}<path d="${lewat(datar(0.938, -1, 1))}" stroke="${EMAS}" stroke-width="2.600" fill="none"/>
${isiBadan(a, `M112 383Q106 412 106 440L108 530Q0 552 -108 530L-106 440Q-106 412 -112 383${LEHER}Z`, 'g', `<path d="${SISI_TEDUH}" fill="${a.teduh}"/>`)}
${kerahSilang(simpul, a)}${bidang('M-108 512Q0 534 108 512L109 546Q0 568 -109 546Z', simpul, a, 1.500)}<path d="M-108 519Q0 541 108 519M-109 539Q0 561 109 539" stroke="${EMAS}" stroke-width="2" fill="none"/>${bidang('M-12 548Q-20 700 -24 880L-12 874L0 884Q6 700 4 548Z', simpul, a, 1.400)}<path d="M-23 856L0 860" stroke="${EMAS}" stroke-width="3.400"/>${bunga(-4, 542, 2.1, 0, EMAS, TUA)}
${cermin((k) => `${lengan({ longgar: 8, manset: 22, trim: simpul }, a, `s${k}`)}<g opacity=".62"><clipPath id="j${k}"><path d="${jd}"/></clipPath><path d="${jd}" fill="${j.dasar}"/><g clip-path="url(#j${k})"><path d="${lipat(110, 640, 160, 960, 180, 1400, 16)}${lipat(126, 660, 222, 1000, 254, 1400, 16)}" fill="${j.teduh}"/></g>${lenganLebar(j, k, { ujung: ubah(jubah, 0.45) })}</g><path d="${jd}" fill="none" stroke="${j.garis}" stroke-width="1.300" opacity=".8"/><path d="${lewat(bk.map(([u, y]) => [u + 5, y]))}Q212 1392 312 1372" stroke="${simpul}" stroke-width="7" fill="none"/>`)}`);
});

const dangui = ([atas, bawah, simpul]) => denganPola(polaTinggi(1510, ...PANJANG), () => {
  const [a, b] = [cat(atas), cat(bawah)];
  const sisi = [[112, 383], [106, 440], [106, 500], [102, 560], [98, 612], [108, 680], [130, 760], [160, 838]];
  const d = `${lewat(sisi)}Q172 866 190 872Q96 948 0 950Q-96 948 -190 872Q-172 866 -160 838${lewat(sisi.slice(0, -1).reverse().map(([u, y]) => [-u, y]), 'L')}${LEHER}Z`;
  const emas = [[-62, 520], [-70, 640], [74, 640], [24, 700], [-40, 740], [90, 760], [-104, 790], [28, 810], [-34, 860], [78, 858], [-92, 872]];
  return svg(`${rok(b, { isi: '' })}${pitaEmas(0.9, 9, 1.35)}${pitaEmas(0.74, 9, 0.95)}
${isiBadan(a, d, 'g', `<path d="${SISI_TEDUH}" fill="${a.teduh}"/><path d="${[-1, 1].map((s) => `${lipat(s * 60, 600, s * 84, 740, s * 100, 930, 12 * s)}${lipat(s * 24, 660, s * 34, 800, s * 36, 946, 9 * s)}`).join('')}" fill="${a.teduh}"/><path d="M-186 868Q-96 936 0 938Q96 936 186 868" stroke="${EMAS}" stroke-width="3" fill="none"/>`)}${emas.map(([x, y]) => cap(x, y, 1)).join('')}${garis('M-26 470Q-30 700 -14 948', a, 1.200)}
${kerahSilang(simpul, a)}${cermin((k) => `${lengan({ longgar: 15, manset: 34, trim: '#fffdf8' }, a, `s${k}`)}${[[128, 470], [140, 540], [156, 610], [184, 694]].map(([x, y]) => cap(x, y, 0.8)).join('')}`)}
${goreum(simpul, a)}${norigae(34, 526, 1.15, ubah(bawah, 0.05), a.garis)}`);
});

const wonsam = ([jubah, tepi, sabuk, bawah]) => denganPola(polaTinggi(1510, [1000, 240], [1100, 256], [1250, 276], [1400, 292], [1520, 304]), () => {
  const [c, b] = [cat(jubah), cat(bawah)];
  const sisi = [[112, 383], [106, 440], [107, 500], [108, 580], [120, 660], [150, 780], [186, 920], [220, 1100], [246, 1280], [256, 1372]];
  const d = `${lewat(sisi)}Q0 1412 -256 1372${lewat(sisi.slice(0, -1).reverse().map(([u, y]) => [-u, y]), 'L')}${LEHER}Z`;
  const emas = [[-60, 760], [60, 760], [0, 850], [-96, 900], [96, 900], [-44, 990], [44, 990], [-130, 1060], [130, 1060], [0, 1110], [-84, 1180], [84, 1180], [-170, 1240], [170, 1240], [-30, 1260], [40, 1262]];
  const BELANG = ['#e9b84f', '#d95f6c', '#5f8fcf', '#f3a9b7', '#6fae8f'];
  return svg(`${rok(b, { isi: `<path d="${lewat(datar(0.965, -1.05, 1.05))}" stroke="${EMAS}" stroke-width="4" fill="none"/>` })}
${isiBadan(c, d, 'g', `<path d="${SISI_TEDUH}" fill="${c.teduh}"/><path d="${[-1, 1].map((s) => `${lipat(s * 70, 640, s * 130, 960, s * 170, 1400, 18 * s)}${lipat(s * 34, 640, s * 64, 1000, s * 76, 1400, 14 * s)}`).join('')}" fill="${c.teduh}"/><path d="M-260 1346Q0 1386 260 1346" stroke="${tepi}" stroke-width="46" fill="none"/><path d="M-260 1322Q0 1362 260 1322" stroke="${EMAS}" stroke-width="3" fill="none"/>`)}${emas.map(([x, y]) => cap(x, y, 1.25)).join('')}${garis('M-14 470Q-10 900 -10 1390', c, 1.500)}
${kerahSilang(tepi, c)}
<circle cx="0" cy="528" r="47" fill="${tepi}" stroke="${c.garis}" stroke-width="1.600"/><circle cx="0" cy="528" r="42" fill="none" stroke="${EMAS}" stroke-width="2.400"/>${[0, 60, 120, 180, 240, 300].map((q) => bunga(26 * Math.sin((q * Math.PI) / 180), 528 - 26 * Math.cos((q * Math.PI) / 180), 1.05, q, EMAS, TUA)).join('')}${bunga(0, 528, 2, 0, '#fff3ee', '#d9586a')}
${bidang('M-111 598Q0 620 111 598L118 640Q0 664 -118 640Z', sabuk, c, 1.500)}<path d="M-111 605Q0 627 111 605M-117 633Q0 656 117 633" stroke="${EMAS}" stroke-width="2" fill="none"/>${[-84, -42, 0, 42, 84].map((u) => bunga(u, 631 - (u / 115) ** 2 * 12, 1.05, u, EMAS, TUA)).join('')}
${cermin((k) => lenganLebar(c, k, { belang: BELANG.filter((w) => w !== jubah), isi: '' }) + [[132, 470], [150, 580], [180, 690]].map(([x, y]) => cap(x, y, 1)).join(''))}`);
});

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const KOREA = {
  dress_goguryeo: [{ merah: ['#c9545f', '#4a4055', '#fbeedd', '#e3a59a', '#3f5f8f'], navy: ['#5570a8', '#c9545f', '#f6ead8', '#a9bfe0', '#e3b24e'], 'hijau-tua': ['#5f9480', '#7a3f4c', '#fbeedd', '#b8d6c4', '#e3b24e'], kuning: ['#eec46a', '#8f4450', '#fdf3e0', '#e7a59a', '#5f8fbf'] }, goguryeo],
  dress_silla: [{ pink: ['#fff3e6', '#ee9aae', '#c2495f', '#f9dfe6'], 'biru-muda': ['#fff6ec', '#92bbe2', '#46689f', '#dcebf9'], mint: ['#fff3ec', '#8fcbb4', '#c2566c', '#e0f3ea'], lavender: ['#fdf4fb', '#b7a0e2', '#6d53a8', '#ebe2fa'] }, silla],
  dress_goryeo: [{ mint: ['#fdf6ea', '#8fc2ae', '#cfe6dc', '#3f7a6a'], pink: ['#fff7ee', '#eba3b2', '#f9dce2', '#a8485f'], 'biru-muda': ['#fff7ee', '#94b9de', '#d8e6f5', '#45669c'], kuning: ['#fff9ee', '#ecc878', '#f9ebc8', '#9a5a3c'] }, goryeo],
  dress_dangui: [{ 'hijau-tua': ['#5f9f82', '#c9485a', '#8c4a86'], pink: ['#f2a7b8', '#4f6ea8', '#b8455c'], kuning: ['#f2cd72', '#c9485a', '#8c3f58'], lavender: ['#b7a0e2', '#4b5a92', '#7a3f78'], putih: ['#fbf3e6', '#d9707f', '#b8455c'] }, dangui],
  dress_wonsam: [{ merah: ['#c4414f', '#3f5f9f', '#4a3a5a', '#46588f'], kuning: ['#ecbf58', '#a83a4a', '#c4414f', '#b8434f'], 'hijau-tua': ['#4f8a70', '#a83a4a', '#c4414f', '#b8434f'], navy: ['#4b5f9f', '#a83a4a', '#c4414f', '#b8434f'] }, wonsam],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(KOREA)) Object.entries(warna).forEach(([w, isi], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(isi).replace('gaun.mjs; ubah', 'korea.mjs; ubah')));
console.log(`${Object.keys(KOREA).length} busana Korea di ${OUT}`);
