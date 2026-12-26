#!/usr/bin/env node
/**
 * Baju kasual mengikuti tren 2026, digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/tren.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Kardigan Mentega, Rompi Argyle, Blus Polkadot, Jaket Kerah Tinggi, Celana
 * Barrel, Celana Capri, Atasan Peplum, dan Rok Renda Tumpuk; ditambah kilas
 * tren 2020–2025, dua barang per tahun.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cermin, datar, denganPola, luas, rok, svg, titik } from './gaun.mjs';
import { bunga, pita, rimpel } from './hiasan.mjs';
import { bidang, cat, garis, jahit, kancing, lengan, lewat, lipat, n, ubah } from './luaran.mjs';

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

const kardigan = ([hex, kelopak, hati]) => {
  const c = cat(hex);
  const sisi = [[112, 383], [114, 440], [118, 520], [120, 600], [126, 690], [134, 752]];
  const panel = `M52 354Q84 362 112 383${lewat(sisi, 'L')}Q88 768 34 760Q30 640 32 540Q36 450 52 354Z`;
  const daisy = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 60, 120, 180, 240, 300].map((r) => `<ellipse transform="rotate(${r})" cy="-7" rx="3.600" ry="6" fill="${kelopak}" stroke="${c.garis}" stroke-width=".9"/>`).join('')}<circle r="3.600" fill="${hati}" stroke="${c.garis}" stroke-width=".9"/></g>`;
  return svg(`${cermin((k) => `${isi(c, panel, `p${k}`, `${rajut(c, 370, 730)}<path d="M98 400Q106 580 114 770H170V400Z" fill="${c.teduh}"/><path d="${lipat(72, 520, 86, 640, 82, 750, 10)}" fill="${c.teduh}"/><path d="M0 728Q80 742 150 720V790H0Z" fill="${c.terang}"/><path d="M0 728Q80 742 150 720" stroke="${c.garis}" stroke-width="1.200" fill="none"/>${rusuk(c, 154, 730, 775)}`)}<path d="M52 354Q36 450 32 540Q30 640 34 760" stroke="${c.garis}" stroke-width="17" fill="none"/><path d="M52 354Q36 450 32 540Q30 640 34 760" stroke="${c.terang}" stroke-width="14" fill="none"/>${isi({ ...c, dasar: c.terang }, 'M58 648H104V694Q104 706 92 706H70Q58 706 58 694Z', `s${k}`, `<path d="M58 659H104" stroke="${c.garis}" stroke-width="1"/>`, 1.3)}${daisy(81, 683, 0.85)}${daisy(82, 470, 1.1)}${daisy(66, 580, 0.9)}`)}
${cermin((k) => lengan({ longgar: 18, manset: 30, trim: c.terang, rib: true, lenganHias: () => `${rajut(c, 380, 780, 260)}${daisy(146, 520, 1)}${daisy(172, 690, 0.95)}` }, c, `l${k}`))}${[508, 572, 636, 700].map((y) => kancing(33, y, hati, c, 6)).join('')}`);
};

const rompi = ([hex, a, b, kem = PUTIH]) => {
  const c = cat(hex);
  const k = cat(kem);
  const sisi = [[88, 372], [86, 400], [92, 430], [106, 452], [108, 520], [106, 590], [106, 640], [116, 690], [124, 736]];
  const d = setangkup(sisi, 'L-58 358Q-40 430 0 484Q40 430 58 358Z', 8);
  let bel = '';
  let silang = '';
  for (let r = 0, y = 440; y <= 760; y += 42, r++) for (let u = -168 + (r % 2) * 28; u <= 168; u += 56) { bel += `<path d="M${u} ${y - 42}L${u + 28} ${y}L${u} ${y + 42}L${u - 28} ${y}Z" fill="${r % 2 ? a : b}"/>`; silang += `M${u - 28} ${y - 42}L${u + 28} ${y + 42}M${u + 28} ${y - 42}L${u - 28} ${y + 42}`; }
  const L = 'Q-84 362 -48 352Q-30 400 0 420Q30 400 48 352Q84 362 112 383';
  return svg(`${isi(k, setangkup(BADAN.map(([u, y]) => [u, Math.min(y, 716)]).slice(0, 7), L, 4), 'k', `<path d="M130 400L94 420V720H150V400ZM-130 400L-94 420V720H-150V400Z" fill="${k.teduh}"/>`)}
${cermin((s) => lengan({ longgar: 13, manset: 26, trim: k.dasar }, k, `l${s}`))}
${isi(c, d, 'g', `${bel}<path d="${silang}" stroke="${PUTIH}" stroke-width="1.500" stroke-dasharray="5 3.500" fill="none"/><path d="${lewat(sisi.map(([u, y]) => [u - 14, y]))}L200 780V380ZM${lewat(sisi.map(([u, y]) => [14 - u, y])).slice(1)}L-200 780V380Z" fill="${c.garis}" opacity=".14"/><path d="M-150 706Q0 726 150 706V790H-150Z" fill="${c.dasar}"/><path d="M-150 706Q0 726 150 706" stroke="${c.garis}" stroke-width="1.200" fill="none"/>${rusuk(c, 133, 708, 750, 10)}`)}
<path d="M-58 358Q-40 430 0 484Q40 430 58 358" stroke="${c.garis}" stroke-width="13" fill="none" stroke-linejoin="round"/><path d="M-58 358Q-40 430 0 484Q40 430 58 358" stroke="${c.dasar}" stroke-width="10" fill="none" stroke-linejoin="round"/><path d="M-58 358Q-40 430 0 484Q40 430 58 358" stroke="${a}" stroke-width="2.600" fill="none"/>${cermin(() => `<path d="M88 372Q84 412 106 452" stroke="${c.garis}" stroke-width="11" fill="none"/><path d="M88 372Q84 412 106 452" stroke="${c.dasar}" stroke-width="8" fill="none"/><path d="M88 372Q84 412 106 452" stroke="${a}" stroke-width="2.200" fill="none"/>`)}
${garis('M0 412V478', k, 1.1)}${kancing(0, 446, PUTIH, k, 3.4)}${cermin(() => `${bidang('M0 412Q34 390 47 347Q68 350 84 366Q74 402 44 426L30 406Q18 412 0 412Z', k.dasar, k, 1.5)}${jahit('M46 416Q70 396 77 369', k.garis, 0.7)}`)}${pita(0, 420, 0.72, a, c.garis)}`);
};

const polkadot = ([hex, titikW, pitaW]) => {
  const c = cat(hex);
  const bintik = (x0, y0) => { let o = ''; for (let r = 0, y = y0; y < 780; y += 25, r++) for (let u = x0 + (r % 2) * 15; u < x0 + 420; u += 30) o += `<circle cx="${u}" cy="${y}" r="5.200" fill="${titikW}"/>`; return o; };
  const p = cat(pitaW);
  const L = 'M106 381C134 380 172 402 184 446C196 492 192 540 174 566Q140 580 102 562C94 520 94 440 100 396Z';
  return svg(`${isi(c, setangkup(BADAN, lancip(424), 8), 'g', `${bintik(-210, 380)}${teduhSisi(c, BADAN).replace('/>', ' opacity=".45"/>')}<path d="${[-1, 1].map((k) => lipat(k * 40, 470, k * 52, 590, k * 46, 740, 8 * k)).join('')}" fill="${c.dalam}" opacity=".3"/>`)}
${cermin((k) => `${isi(c, L, `l${k}`, `${bintik(-200, 384)}<path d="M100 396L118 402Q112 480 120 580H90Z" fill="${c.dalam}" opacity=".35"/><path d="${lipat(124, 390, 146, 470, 134, 570, 9)}${lipat(150, 400, 176, 480, 158, 570, 8)}" fill="${c.dalam}" opacity=".35"/>`)}${rimpel([[176, 566], [140, 577], [100, 561]], -20, 7, { dasar: c.terang, teduh: c.teduh, garis: c.garis })}<path d="M101 560Q139 577 177 564" stroke="${c.garis}" stroke-width="8" fill="none"/><path d="M101 560Q139 577 177 564" stroke="${pitaW}" stroke-width="5" fill="none"/>`)}
<path d="M-50 352Q-34 400 0 424Q34 400 50 352" stroke="${c.garis}" stroke-width="11" fill="none"/><path d="M-50 352Q-34 400 0 424Q34 400 50 352" stroke="${pitaW}" stroke-width="8" fill="none"/>
${cermin(() => bidang('M4 436C22 470 40 520 50 578L28 584L18 572C16 520 8 476 -2 446Z', p.teduh, p, 1.5))}${cermin(() => `${bidang('M0 432C18 396 62 388 84 404C94 424 90 452 78 466C50 470 18 456 0 438Z', p.dasar, p, 1.6)}<path d="M10 434Q40 416 74 420M12 440Q40 444 68 456" stroke="${p.dalam}" stroke-width="1.700" fill="none"/>`)}${bidang('M-13 421Q0 415 13 421Q17 435 13 449Q0 455 -13 449Q-17 435 -13 421Z', p.dasar, p, 1.6)}`);
};

const kerahTinggi = ([hex, blok, aksen]) => {
  const c = cat(hex);
  const b = cat(blok);
  const sisi = [[112, 383], [114, 440], [120, 520], [124, 600], [128, 680], [126, 716], [120, 748]];
  const zip = (d, w = 5) => `<path d="${d}" stroke="${c.garis}" stroke-width="${w + 1.8}" fill="none"/><path d="${d}" stroke="${PERAK}" stroke-width="${w}" fill="none"/><path d="${d}" stroke="${c.garis}" stroke-width="${w}" stroke-dasharray="1.300 2.600" fill="none" opacity=".6"/>`;
  return svg(`${isi(c, setangkup(sisi, 'Q-84 362 -54 354H54Q84 362 112 383', 7), 'g', `<path d="M-160 340H160V452Q80 480 0 504Q-80 480 -160 452Z" fill="${blok}"/><path d="M-160 452Q-80 480 0 504Q80 480 160 452" stroke="${aksen}" stroke-width="7" fill="none"/>${teduhSisi({ teduh: c.garis }, sisi).replace('/>', ' opacity=".13"/>')}${kerut(c)}<path d="M-150 712Q0 732 150 712V790H-150Z" fill="${blok}"/><path d="M-150 712Q0 732 150 712" stroke="${c.garis}" stroke-width="1.300" fill="none"/>${rusuk(b, 126, 714, 756, 10, 8)}`)}
${cermin((k) => lengan({ longgar: 19, manset: 28, trim: blok, rib: true, lenganHias: () => `<path d="M80 330H240V470L90 500Z" fill="${blok}"/><path d="M90 500L240 466" stroke="${aksen}" stroke-width="7"/>` }, c, `l${k}`))}
${isi(b, 'M-58 372Q-60 350 -53 333Q0 346 53 333Q60 350 58 372Q0 398 -58 372Z', 'r', `<path d="M-70 340L-44 336Q-50 360 -44 392H-70ZM70 340L44 336Q50 360 44 392H70Z" fill="${b.teduh}"/><path d="M-57 352Q0 368 57 352" stroke="${b.dalam}" stroke-width="1.500" fill="none"/>`)}${zip('M0 340V758')}${bidang('M-5 372H5L6 392Q0 398 -6 392Z', PERAK, c, 1.2)}
${cermin(() => `${zip('M62 640L96 604', 3.6)}`)}<path d="M52 546l5 10l11 1.500l-8 8l2 11l-10 -5l-10 5l2 -11l-8 -8l11 -1.500Z" fill="${aksen}" stroke="${c.garis}" stroke-width="1.200" stroke-linejoin="round"/>`);
};

/** Pinggang celana: ban, gesper sabuk, dan kancing. */
const ban = (c, benang) => `${garis('M0 712V905', c, 1.4)}${jahit('M16 716V826Q14 852 2 862', benang, 0.9)}${bidang('M-112 684Q0 712 112 684L120 710Q0 742 -120 710Z', c.dasar, c, 1.6)}${jahit('M-111 690Q0 718 111 690M-117 705Q0 736 117 705', benang, 0.9)}${[-78, -34, 34, 78].map((u) => `<rect x="${u - 4.5}" y="${n(692 + 14 * (1 - (u / 112) ** 2) - 12)}" width="9" height="35" rx="2" fill="${c.terang}" stroke="${c.garis}" stroke-width="1.200"/>`).join('')}${kancing(0, 713, benang, c, 6)}`;
const kaki = (c, LUAR, DALAM, id, dalam) => { const y0 = LUAR.at(-1)[0]; const [a, b] = [LUAR.at(-1)[1], DALAM.at(-1)[1]]; return isi(c, `${lewat(LUAR.map(([y, u]) => [u, y]))}Q${(a + b) / 2} ${y0 + 11} ${b} ${y0}${lewat([...DALAM].reverse().map(([y, u]) => [u, y]), 'L')}Z`, id, `<path d="${lewat(DALAM.map(([y, u]) => [u + 16, y]))}L0 ${y0 + 30}V700Z" fill="${c.teduh}"/>${dalam}`); };

const barrel = ([hex, benang]) => {
  const c = cat(hex);
  const LUAR = [[688, 111], [733, 142], [795, 171], [850, 187], [950, 200], [1060, 211], [1180, 213], [1300, 200], [1400, 176], [1490, 150], [1520, 144]];
  const DALAM = [[688, 0], [850, 0], [905, 0], [950, 6], [1060, 4], [1180, 5], [1300, 12], [1400, 24], [1490, 36], [1520, 38]];
  return svg(`${cermin((k) => `${kaki(c, LUAR, DALAM, `c${k}`, `<path d="M86 790Q88 940 104 1080Q116 1200 108 1330Q146 1200 142 1040Q130 890 86 790Z" fill="${c.terang}" opacity=".5"/><path d="${lipat(16, 900, 62, 924, 118, 902, 10)}${lipat(18, 1150, 80, 1190, 150, 1166, 12)}${lipat(200, 1240, 146, 1284, 80, 1276, 12)}${lipat(34, 1400, 86, 1430, 150, 1412, 10)}" fill="${c.teduh}"/>${jahit('M118 772Q196 960 190 1180Q180 1370 122 1500', benang, 0.9)}${garis('M124 770Q202 960 196 1180Q186 1370 128 1500', c, 1.2)}<path d="M20 1494Q90 1508 170 1490" stroke="${c.garis}" stroke-width="1.200" fill="none"/>${jahit('M20 1500Q90 1514 170 1496', benang, 0.8)}`)}<path d="M62 708Q80 768 158 772" stroke="${c.garis}" stroke-width="1.600" fill="none"/>${jahit('M69 710Q88 758 156 763', benang, 0.9)}`)}${ban(c, benang)}`);
};

const capri = ([hex, pt]) => {
  const c = cat(hex);
  const LUAR = [[688, 110], [733, 137], [795, 158], [850, 164], [950, 160], [1040, 147], [1120, 135], [1190, 130], [1262, 129]];
  const DALAM = [[688, 0], [850, 0], [905, 0], [945, 7], [1040, 8], [1120, 11], [1190, 18], [1262, 22]];
  return svg(`${cermin((k) => `${kaki(c, LUAR, DALAM, `c${k}`, `<path d="M84 800Q78 930 90 1050Q92 1130 94 1200Q112 1080 108 980Q104 880 84 800Z" fill="${c.terang}" opacity=".55"/><path d="${lipat(14, 896, 60, 916, 112, 896, 9)}${lipat(28, 1096, 74, 1122, 122, 1104, 9)}" fill="${c.teduh}"/><path d="M10 1240Q80 1256 140 1240" stroke="${c.garis}" stroke-width="1.200" fill="none"/>`)}${pita(109, 1204, 0.62, pt, c.garis)}<path d="M66 710Q82 752 146 760" stroke="${c.garis}" stroke-width="1.500" fill="none"/>`)}${bidang('M-111 684Q0 712 111 684L118 708Q0 740 -118 708Z', c.dasar, c, 1.6)}${garis('M0 726V905', c, 1.3)}${cermin(() => `${kancing(22, 719, pt, c, 5)}${kancing(22, 752, pt, c, 5)}`)}<path d="M36 728V790Q0 804 -36 790V728" stroke="${c.garis}" stroke-width="1.300" fill="none"/>`);
};

const peplum = ([hex, aks]) => {
  const c = cat(hex);
  const rd = { dasar: c.terang, teduh: c.teduh, garis: c.garis };
  const LH = 'Q-88 364 -72 362L-66 414Q0 426 66 414L72 362Q88 364 112 383';
  const P = 'M-90 624Q0 646 90 624C108 668 142 716 168 762Q148 780 130 768Q110 790 88 776Q66 798 44 782Q22 802 0 786Q-22 802 -44 782Q-66 798 -88 776Q-110 790 -130 768Q-148 780 -168 762C-142 716 -108 668 -90 624Z';
  const L = 'M106 381C134 380 168 402 178 440C188 480 184 512 168 532Q138 546 102 530C94 500 94 440 100 396Z';
  return svg(`${isi(c, P, 'p', `<path d="${[-0.8, -0.5, -0.22, 0.22, 0.5, 0.8].map((k) => lipat(k * 88, 634, k * 130, 700, k * 172, 790, 13 * Math.sign(k))).join('')}" fill="${c.teduh}"/><path d="M-168 752Q-148 770 -130 758Q-110 780 -88 766Q-66 788 -44 772Q-22 792 0 776Q22 792 44 772Q66 788 88 766Q110 780 130 758Q148 770 168 752" stroke="${aks}" stroke-width="4" fill="none"/>`)}
${isi(c, `M112 383C106 420 108 480 107 540Q100 590 90 632Q0 652 -90 632Q-100 590 -107 540C-108 480 -106 420 -112 383${LH}Z`, 'g', `${teduhSisi(c, [[112, 383], [106, 440], [107, 540], [90, 632]])}<path d="${[-1, 1].map((k) => lipat(k * 60, 420, k * 58, 530, k * 44, 640, 7 * k)).join('')}" fill="${c.teduh}"/>`)}${garis('M0 422V640', c, 1.3)}${[452, 494, 536, 578].map((y) => kancing(0, y, aks, c, 5)).join('')}
${rimpel([[-70, 360], [-66, 412], [0, 424], [66, 412], [70, 360]], 11, 16, rd)}${cermin((k) => `${isi(c, L, `l${k}`, `<path d="M100 396L118 402Q112 470 120 545H90Z" fill="${c.teduh}"/><path d="${lipat(122, 392, 142, 460, 134, 540, 9)}${lipat(150, 402, 170, 470, 156, 540, 8)}" fill="${c.teduh}"/>`)}${rimpel([[170, 532], [138, 543], [100, 529]], -17, 7, rd)}<path d="M101 528Q137 542 171 530" stroke="${aks}" stroke-width="4" fill="none"/>`)}
${bidang('M-92 616Q0 638 92 616L94 640Q0 664 -94 640Z', aks, c, 1.5)}${pita(0, 636, 1.1, aks, c.garis)}`);
};

const renda = ([atas, den, strip]) => {
  const a = cat(atas);
  const c = cat(den);
  const LUAR = [[690, 116], [740, 146], [795, 168], [850, 178], [950, 181], [1100, 180], [1300, 180], [1450, 182], [1584, 184]];
  const DALAM = [[690, 0], [850, 0], [905, 0], [950, 6], [1100, 9], [1300, 10], [1450, 10], [1584, 9]];
  const w = '#fffaf4';
  const g = '#a08a92';
  // Rok renda sebatas lutut: kain tipis dua lapis, tepi bergelombang.
  const sisiR = [[110, 690], [140, 733], [172, 795], [190, 850], [201, 930], [210, 1020], [216, 1090]];
  const tepi = (y, W, m) => { let d = ''; const s = (2 * W) / m; for (let i = 0; i < m; i++) d += `q${n(-s / 2)} 26 ${n(-s)} 0`; return `L${W} ${y}${d}`; };
  const R = `M0 706Q60 704 110 690${lewat(sisiR, 'L')}${tepi(1090, 216, 14)}${lewat([...sisiR].reverse().map(([u, y]) => [-u, y]), 'L')}Q-60 704 0 706Z`;
  let mawar = '';
  for (let r = 0, y = 770; y < 1010; y += 46, r++) for (let u = -196 + (r % 2) * 26; u <= 200; u += 52) mawar += `${bunga(u, y, 1.7, (u + y) % 72, w, g)}<path d="M${u + 26} ${y - 5}q5 5 0 10q-5 -5 0 -10Z" fill="${w}" stroke="${g}" stroke-width=".7"/>`;
  let lubang = '';
  for (let i = 0; i < 28; i++) lubang += `<circle cx="${n(-208 + i * 15.4)}" cy="${1074 + (i % 2) * 8}" r="3" fill="${c.dasar}" stroke="${g}" stroke-width=".8"/>`;
  const L = 'M108 380C128 386 148 408 155 446Q162 488 165 524Q132 538 96 528C93 482 96 430 102 396Z';
  const S = Array.from({ length: 17 }, (_, i) => `<path d="M-220 ${384 + i * 23}Q0 ${400 + i * 23} 220 ${384 + i * 23}" stroke="${strip}" stroke-width="6" fill="none"/>`).join('');
  return svg(`${cermin((k) => kaki(c, LUAR, DALAM, `c${k}`, `<path d="${lipat(20, 1190, 78, 1220, 150, 1196, 11)}${lipat(170, 1330, 120, 1360, 60, 1350, 10)}" fill="${c.teduh}"/>${jahit(lewat(LUAR.map(([y, u]) => [u - 9, y])), EMAS, 0.9)}${jahit('M0 1570Q90 1582 210 1570', EMAS, 0.9)}`))}
<clipPath id="r"><path d="${R}"/></clipPath><path d="${R}" fill="${w}" opacity=".78"/><g clip-path="url(#r)"><path d="${[-0.75, -0.4, 0.4, 0.75].map((k) => lipat(k * 110, 710, k * 180, 880, k * 212, 1110, 14 * Math.sign(k))).join('')}" fill="${g}" opacity=".2"/>${mawar}<path d="M-230 1040Q0 1056 230 1040M-230 1056Q0 1072 230 1056" stroke="${g}" stroke-width="1.300" fill="none"/>${lubang}</g><path d="${R}" fill="none" stroke="${g}" stroke-width="1.700" stroke-linejoin="round"/>
${isi(a, setangkup(BADAN, 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383', 8), 'g', `${S}<path d="M130 400L93 420Q92 540 92 620L110 750H150V400ZM-130 400L-93 420Q-92 540 -92 620L-110 750H-150V400Z" fill="${a.garis}" opacity=".13"/>${kerut(a)}`)}${cermin((k) => isi(a, L, `l${k}`, `${S}<path d="M96 528C93 482 96 430 102 396L115 400C108 440 110 490 114 545Z" fill="${a.garis}" opacity=".14"/>`))}<path d="M-48 354Q-34 384 0 396Q34 384 48 354" stroke="${a.garis}" stroke-width="10" fill="none"/><path d="M-48 354Q-34 384 0 396Q34 384 48 354" stroke="${strip}" stroke-width="7" fill="none"/>`);
};

/** ---- Kilas tren 2020–2025 ---- */
const BULAT = 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383';
/** Celup gradasi: kain polos di atas, warna meresap lembut ke bawah dengan tepi berombak. */
const celup = (y1, y2, [a, b], id) => { const ombak = (y, t) => { let d = `M-280 ${y}`; for (let u = -280, i = 0; u < 280; u += 40, i++) d += `Q${u + 20} ${y + (i % 2 ? t : -t)} ${u + 40} ${y}`; return `${d}V${y2 + 60}H-280Z`; }; const h = y2 - y1; return `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="17"/></filter><g filter="url(#${id})"><path d="${ombak(y1 + h * 0.3, 14)}" fill="${ubah(a, 0.5)}"/><path d="${ombak(y1 + h * 0.56, 18)}" fill="${a}"/><path d="${ombak(y1 + h * 0.86, 14)}" fill="${b}"/></g>`; };

// 2020
const gradasi = ([hex, ...warna]) => {
  const c = cat(hex);
  const LUAR = [[690, 118], [760, 154], [850, 178], [960, 180], [1080, 172], [1200, 164], [1320, 154], [1430, 140], [1490, 124]];
  const DALAM = [[690, 0], [905, 0], [950, 6], [1080, 9], [1200, 13], [1320, 18], [1430, 28], [1490, 38]];
  const sisi = [[112, 383], [116, 440], [124, 520], [128, 600], [132, 680], [128, 712], [122, 748]];
  const manset = (y1, y2) => `<path d="M0 ${y1}Q80 ${y1 + 8} 200 ${y1}V${y2}H0Z" fill="${c.dasar}"/><path d="M0 ${y1}Q80 ${y1 + 8} 200 ${y1}" stroke="${c.garis}" stroke-width="1.200" fill="none"/>`;
  return svg(`${cermin((k) => kaki(c, LUAR, DALAM, `c${k}`, `${celup(760, 1470, warna, `f${k}`)}<path d="${lipat(16, 900, 62, 924, 118, 902, 10)}${lipat(20, 1160, 80, 1192, 150, 1168, 11)}${lipat(30, 1380, 84, 1410, 140, 1392, 9)}" fill="${c.garis}" opacity=".18"/>${manset(1452, 1520)}${rusuk(c, 150, 1462, 1506)}`))}
${isi(c, setangkup(sisi, BULAT, 7), 'g', `${celup(380, 730, warna, 'fg')}${teduhSisi({ teduh: c.garis }, sisi).replace('/>', ' opacity=".15"/>')}<path d="M-150 712Q0 732 150 712V790H-150Z" fill="${c.dasar}"/><path d="M-150 712Q0 732 150 712" stroke="${c.garis}" stroke-width="1.200" fill="none"/>${rusuk(c, 126, 716, 754, 10, 8)}`)}
${cermin((k) => lengan({ longgar: 20, manset: 28, trim: c.dasar, rib: true, lenganHias: () => celup(400, 800, warna, `l${k}`) }, c, `s${k}`))}<path d="M-48 354Q-34 384 0 396Q34 384 48 354" stroke="${c.garis}" stroke-width="13" fill="none"/><path d="M-48 354Q-34 384 0 396Q34 384 48 354" stroke="${c.dasar}" stroke-width="10" fill="none"/>
<path d="M-7 758Q-14 786 -10 812M7 758Q14 782 11 804" stroke="${c.garis}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-7 758Q-14 786 -10 812M7 758Q14 782 11 804" stroke="${c.dasar}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
};
const POLA_NAP = { ATAS: 560, BAWAH: 1290, LEBAR: [[560, 103], [632, 104], [694, 136], [795, 174], [850, 188], [930, 206], [1100, 232], [1320, 258]] };
const nap = ([hex, titikW]) => denganPola(POLA_NAP, () => {
  const c = cat(hex);
  const rd = { dasar: c.terang, teduh: c.teduh, garis: c.garis };
  let smok = '';
  for (let y = 424; y < 590; y += 13) smok += `<path d="M-120 ${y}${Array.from({ length: 30 }, (_, i) => `q4 ${i % 2 ? -5 : 5} 8 0`).join('')}" stroke="${c.dalam}" stroke-width="1.300" fill="none" opacity=".7"/>`;
  let kuntum = '';
  for (let r = 0, y = 620; y < 1290; y += 44, r++) for (let u = -260 + (r % 2) * 24; u < 270; u += 48) kuntum += bunga(u, y, 1.05, (u + y) % 72, titikW, EMAS);
  return svg(`${rok(c, { isi: `${kuntum}<path d="${luas(0.48, 0.52)}" fill="${c.dalam}" opacity=".18"/>`, bawah: rimpel(datar(0.98, -0.985, 0.985, 40), 30, 24, rd) })}${rimpel(datar(0.5, -0.985, 0.985, 40), 22, 26, rd)}
${isi(c, `M112 383C104 400 107 440 107 500L104 588Q0 606 -104 588L-107 500C-107 440 -104 400 -112 383L-72 362L-66 414Q0 428 66 414L72 362Z`, 'g', `${smok}<path d="M130 380L92 420V600H140V400ZM-130 380L-92 420V600H-140V400Z" fill="${c.dalam}" opacity=".25"/>`)}${rimpel([[-70, 360], [-66, 412], [0, 426], [66, 412], [70, 360]], 12, 17, rd)}
${cermin(() => `${rimpel([[84, 360], [112, 374], [128, 404], [126, 446], [112, 478]], -44, 9, rd, { mekar: 10 })}${rimpel([[84, 360], [112, 374], [128, 404], [126, 446], [112, 478]], -22, 9, { ...rd, dasar: c.dasar }, { mekar: 6 })}`)}${pita(0, 424, 0.7, titikW, c.garis)}`);
});

// 2021
const velour = ([hex, hiasW]) => {
  const c = cat(hex);
  const LUAR = [[690, 116], [740, 146], [795, 166], [850, 172], [950, 168], [1080, 154], [1200, 150], [1330, 162], [1460, 184], [1584, 204]];
  const DALAM = [[690, 0], [905, 0], [950, 6], [1080, 12], [1200, 16], [1330, 12], [1460, 6], [1584, 3]];
  const sisi = [[112, 383], [110, 440], [114, 520], [113, 600], [120, 680], [122, 706], [118, 736]];
  const zip = (d) => `<path d="${d}" stroke="${c.garis}" stroke-width="6.600" fill="none"/><path d="${d}" stroke="${PERAK}" stroke-width="4.800" fill="none"/><path d="${d}" stroke="${c.garis}" stroke-width="4.800" stroke-dasharray="1.300 2.600" fill="none" opacity=".6"/>`;
  const kilat = (d, w = 9) => `<path d="${d}" stroke="#fff" stroke-width="${w}" fill="none" stroke-linecap="round" opacity=".28"/>`;
  return svg(`${cermin((k) => kaki(c, LUAR, DALAM, `c${k}`, `${kilat('M118 800Q126 940 112 1080')}${kilat('M120 1290Q130 1400 152 1540', 11)}<path d="${lipat(16, 900, 60, 922, 114, 900, 10)}${lipat(24, 1170, 76, 1200, 136, 1180, 10)}${lipat(40, 1330, 56, 1460, 60, 1590, 11)}" fill="${c.teduh}"/>`))}
${cermin(() => bidang('M46 352Q92 350 116 384Q128 420 96 432Q60 424 34 398Z', c.teduh, c, 1.5))}${isi(c, setangkup(sisi, 'Q-84 366 -54 358Q-36 396 0 414Q36 396 54 358Q84 366 112 383', 6), 'g', `${teduhSisi(c, sisi)}${kerut(c)}${kilat('M74 440Q80 520 74 600')}${kilat('M-74 440Q-80 520 -74 600')}<path d="M-150 696Q0 716 150 696V780H-150Z" fill="${c.terang}"/><path d="M-150 696Q0 716 150 696" stroke="${c.garis}" stroke-width="1.300" fill="none"/>${rusuk(c, 122, 700, 740, 10, 8)}`)}
${cermin((k) => lengan({ longgar: 13, manset: 26, trim: c.terang, rib: true, lenganHias: () => kilat('M146 430Q160 540 176 640') }, c, `s${k}`))}${zip('M0 412V746')}
${cermin(() => `${bidang('M0 414Q38 396 56 350Q82 350 96 366Q84 412 22 448Q8 440 0 426Z', c.dasar, c, 1.6)}<path d="M30 400Q24 440 26 486" stroke="${c.garis}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M30 400Q24 440 26 486" stroke="${hiasW}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M52 606Q88 604 94 660" stroke="${c.garis}" stroke-width="1.500" fill="none"/>`)}<path transform="translate(0 440) scale(.9)" d="M0 14C-20 0 -16 -14 -7 -12C-3 -11 -1 -8 0 -5C1 -8 3 -11 7 -12C16 -14 20 0 0 14Z" fill="${hiasW}" stroke="${c.garis}" stroke-width="1.500"/>`);
};
const catur = ([hex, kotakW, aks]) => {
  const c = cat(hex);
  const papan = (x0, y0, s = 30) => { let o = ''; for (let r = 0; r < 18; r++) for (let q = 0; q < 16; q++) if ((r + q) % 2) o += `M${x0 + q * s} ${y0 + r * s}h${s}v${s}h${-s}Z`; return `<path d="${o}" fill="${kotakW}"/>`; };
  const sisi = [[112, 383], [118, 440], [126, 520], [130, 600], [132, 680], [126, 712], [120, 748]];
  return svg(`${isi(c, setangkup(sisi, BULAT, 7), 'g', `${papan(-240, 372)}${rajut(c, 380, 720).replace('.42', '.3')}<path d="M130 400L104 420Q112 560 114 700H170V400ZM-130 400L-104 420Q-112 560 -114 700H-170V400Z" fill="${c.garis}" opacity=".14"/><path d="M-150 710Q0 730 150 710V790H-150Z" fill="${aks}"/><path d="M-150 710Q0 730 150 710" stroke="${c.garis}" stroke-width="1.200" fill="none"/>${rusuk(cat(aks), 126, 714, 754, 10, 8)}`)}
${cermin((k) => lengan({ longgar: 21, manset: 28, trim: aks, rib: true, lenganHias: () => `<g transform="rotate(-14 130 400)">${papan(-20, 372)}</g>` }, c, `s${k}`))}<path d="M-48 354Q-34 384 0 396Q34 384 48 354" stroke="${c.garis}" stroke-width="15" fill="none"/><path d="M-48 354Q-34 384 0 396Q34 384 48 354" stroke="${aks}" stroke-width="12" fill="none"/>`);
};

// 2022
const POLA_TULE = { ATAS: 640, BAWAH: 930, LEBAR: [[628, 92], [694, 128], [760, 160], [820, 182], [880, 200], [950, 214]] };
const balet = ([hex, tule, pt]) => denganPola(POLA_TULE, () => {
  const c = cat(hex);
  const t = cat(tule);
  const lapis = (v, o) => { const tepi = datar(v, -1, 1, 26); return `<path d="M-90 640Q0 660 90 640L${tepi.at(-1).join(' ')}${[...tepi].reverse().slice(1).map(([x, y], i) => `Q${n(x + 8)} ${n(y + (i % 2 ? 20 : 8))} ${n(x)} ${n(y)}`).join('')}Z" fill="${t.dasar}" fill-opacity="${o}" stroke="${t.garis}" stroke-width="1.300" stroke-linejoin="round"/>`; };
  let garisT = '';
  for (let k = -0.92; k <= 0.93; k += 0.115) garisT += lewat([0.02, 0.3, 0.6, 0.96].map((v) => titik(k, v)));
  const D = `${lewat([[112, 383], [106, 440], [107, 500], [104, 560], [96, 604], [98, 652]])}Q0 676 -98 652${lewat([[-96, 604], [-104, 560], [-107, 500], [-106, 440], [-112, 383]], 'L')}Q-84 362 -58 356Q-30 420 0 452Q30 420 58 356Q84 362 112 383Z`;
  return svg(`${lapis(1, 0.75)}${lapis(0.9, 1)}${lapis(0.8, 0.6)}${lapis(0.68, 0.6)}<path d="${garisT}" stroke="${t.dalam}" stroke-width="1.200" fill="none" opacity=".6"/>
<path d="M-62 380Q0 466 62 380L60 480H-60Z" fill="${PUTIH}"/><path d="M-60 392Q0 424 60 392" stroke="${c.garis}" stroke-width="1.300" fill="none"/>${isi(c, D, 'g', `${rajut(c, 370, 650)}<path d="M130 400L93 420Q92 560 82 660H140V400ZM-130 400L-93 420Q-92 560 -82 660H-140V400Z" fill="${c.teduh}"/><path d="M0 452Q-40 540 -100 618V680H100V640Q20 560 -10 440Z" fill="${c.dalam}" opacity=".18"/>`)}
<path d="M58 356Q26 430 -26 480Q-66 530 -98 596" stroke="${c.garis}" stroke-width="10" fill="none"/><path d="M58 356Q26 430 -26 480Q-66 530 -98 596" stroke="${c.terang}" stroke-width="7.400" fill="none"/><path d="M-58 356Q-34 410 -4 446" stroke="${c.garis}" stroke-width="10" fill="none"/><path d="M-58 356Q-34 410 -4 446" stroke="${c.terang}" stroke-width="7.400" fill="none"/>
${cermin((k) => lengan({ longgar: 8, manset: 24, trim: c.terang, rib: true, lenganHias: () => rajut(c, 380, 780, 260) }, c, `s${k}`))}${bidang('M-97 612Q0 634 97 612L99 636Q0 660 -99 636Z', pt, c, 1.4)}<path d="M-58 636Q-74 700 -66 752M-48 638Q-46 690 -54 734" stroke="${c.garis}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-58 636Q-74 700 -66 752M-48 638Q-46 690 -54 734" stroke="${pt}" stroke-width="4.600" fill="none" stroke-linecap="round"/>${pita(-53, 632, 0.95, pt, c.garis)}`);
});
const jas = ([hex, dalamW]) => {
  const c = cat(hex);
  const LUAR = [[690, 116], [740, 144], [795, 166], [850, 178], [950, 182], [1100, 180], [1300, 180], [1450, 184], [1592, 188]];
  const DALAM = [[690, 0], [905, 0], [950, 6], [1100, 9], [1300, 10], [1450, 10], [1592, 8]];
  const sisi = [[112, 383], [114, 440], [116, 520], [112, 600], [122, 680], [142, 760], [150, 806]];
  return svg(`${cermin((k) => kaki(c, LUAR, DALAM, `c${k}`, `<path d="${lipat(16, 900, 62, 922, 118, 902, 9)}" fill="${c.teduh}"/><path d="M98 820Q104 1200 100 1596" stroke="${c.dalam}" stroke-width="2" fill="none"/><path d="M104 820Q110 1200 106 1596" stroke="${c.terang}" stroke-width="3" fill="none" opacity=".8"/>`))}
<path d="M-56 356Q0 420 56 356L60 560H-60Z" fill="${dalamW}"/><path d="M-50 366Q0 414 50 366" stroke="${c.garis}" stroke-width="1.400" fill="none"/>${isi(c, `${lewat(sisi)}Q80 826 0 816Q-80 826 -150 806${lewat(sisi.slice(0, -1).reverse().map(([u, y]) => [-u, y]), 'L')}Q-84 362 -54 352L6 562L54 352Q84 362 112 383Z`, 'g', `${teduhSisi(c, sisi)}<path d="${[-1, 1].map((k) => lipat(k * 86, 520, k * 72, 600, k * 82, 690, 7 * k)).join('')}" fill="${c.teduh}"/>`)}${garis('M6 562Q24 680 20 818', c, 1.5)}
${cermin((k) => lengan({ longgar: 15, manset: 0 }, c, `s${k}`))}${cermin(() => `${bidang('M52 350Q78 354 94 372L104 440L78 446L88 462Q50 520 8 566Q34 460 52 350Z', c.terang, c, 1.6)}${jahit('M88 380L96 434L70 441L79 462Q50 506 22 540', c.garis, 0.6)}${bidang('M62 692L128 684L132 706L66 716Z', c.terang, c, 1.4)}${[584, 640].map((y) => kancing(38, y, EMAS, c, 7)).join('')}`)}`);
};

// 2023
const rokDenim = (hex) => {
  const c = cat(hex);
  const L = [[111, 688], [142, 733], [171, 795], [184, 850], [190, 930], [194, 1050], [198, 1200], [204, 1350], [208, 1446]];
  const belahan = 'M0 1210Q-11 1340 -20 1459M0 1210Q11 1340 20 1459';
  const D = `${lewat(L)}Q120 1470 20 1459Q11 1340 0 1210Q-11 1340 -20 1459Q-120 1470 -208 1446${lewat(L.slice(0, -1).reverse().map(([u, y]) => [-u, y]), 'L')}Q0 718 111 688Z`;
  return svg(`<path d="M-60 1190H60L70 1444Q0 1450 -70 1444Z" fill="${c.garis}"/><path d="M-60 1190H60L70 1440Q0 1446 -70 1440Z" fill="${c.dalam}"/>${isi(c, D, 'r', `<path d="${[1, -1].map((k) => `${lewat(L.map(([u, y]) => [k * (u - 24), y]))}L${k * 260} 1480V688Z`).join('')}" fill="${c.teduh}"/>${cermin(() => `<path d="M96 800Q86 960 102 1110Q116 1240 122 1370Q146 1200 142 1040Q132 900 96 800Z" fill="${c.terang}" opacity=".55"/>`)}<path d="${[-1, 1].map((k) => lipat(k * 40, 900, k * 46, 1120, k * 66, 1450, 11 * k)).join('')}" fill="${c.teduh}"/><path d="M-240 1428Q0 1452 240 1428V1490H-240Z" fill="${c.terang}" opacity=".6"/>`)}<path d="${belahan}" stroke="${c.garis}" stroke-width="1.700" fill="none"/>${jahit('M8 1216Q19 1340 28 1453M-8 1216Q-19 1340 -28 1453M-204 1430Q-120 1452 -30 1445M204 1430Q120 1452 30 1445', EMAS, 0.9)}${garis('M0 742V1210', c, 1.4)}${jahit('M7 742V1208', EMAS, 0.9)}
${cermin(() => `<path d="M62 708Q80 768 158 772" stroke="${c.garis}" stroke-width="1.600" fill="none"/>${jahit('M69 710Q88 758 156 763', EMAS, 0.9)}`)}${ban(c, EMAS).replace(garis('M0 712V905', c, 1.4), '')}`);
};
const bahu = ([hex, selW, garisW]) => {
  const c = cat(hex);
  const s = cat(selW);
  const L = 'M108 380C128 386 146 408 153 446Q159 488 162 526Q130 540 96 530C93 482 96 430 102 396Z';
  return svg(`${isi(c, setangkup(BADAN, lancip(420), 8), 'g', `${teduhSisi(c, BADAN)}${kerut(c)}<path d="M-140 708Q0 726 140 708V770H-140Z" fill="${c.terang}"/><path d="M-140 708Q0 726 140 708" stroke="${c.garis}" stroke-width="1.200" fill="none"/>${rusuk(c, 126, 710, 744, 10, 8)}`)}${cermin((k) => `${isi(c, L, `l${k}`, `<path d="M96 530C93 482 96 430 102 396L115 400C108 440 110 490 114 545Z" fill="${c.teduh}"/><path d="M90 506Q134 524 170 504V560H90Z" fill="${c.terang}"/><path d="M90 506Q134 524 170 504" stroke="${c.garis}" stroke-width="1.200" fill="none"/>`)}`)}
${cermin(() => `${bidang('M46 350Q88 344 122 372Q146 400 152 446Q128 470 104 452Q70 420 40 392Z', s.dasar, s, 1.6)}<path d="M58 366Q96 384 126 440M76 358Q116 380 142 436" stroke="${s.dalam}" stroke-width="1.700" fill="none" opacity=".8"/>`)}
${isi(s, 'M-104 398Q-50 424 -4 446Q24 470 34 520L56 640L22 648L2 540Q-16 490 -60 468Q-100 450 -116 430Z', 'a', `<path d="M-90 420Q-30 446 4 474Q18 500 26 560" stroke="${s.dalam}" stroke-width="2" fill="none"/><path d="M-10 618L70 604V660H-10Z" fill="${s.terang}"/><path d="M12 622L56 614" stroke="${garisW}" stroke-width="4"/>`)}${isi(s, 'M104 398Q50 424 4 446Q-20 466 -30 520L-52 626L-20 636L0 530Q16 490 60 468Q100 450 116 430Z', 'b', `<path d="M90 420Q30 446 -2 474Q-14 500 -24 560" stroke="${s.dalam}" stroke-width="2" fill="none"/><path d="M-70 590L10 606V660H-70Z" fill="${s.terang}"/><path d="M-52 600L-8 610" stroke="${garisW}" stroke-width="4"/>`)}${bidang('M-22 442Q0 430 22 442Q30 462 20 482Q0 492 -20 482Q-30 462 -22 442Z', s.dasar, s, 1.6)}`);
};

// 2024
const balonRok = ([hex, pt]) => {
  const c = cat(hex);
  const D = 'M111 688C150 706 178 760 188 820C194 866 186 902 166 916Q150 900 136 922Q118 904 100 926Q80 908 60 928Q40 910 20 929Q0 912 -20 929Q-40 910 -60 928Q-80 908 -100 926Q-118 904 -136 922Q-150 900 -166 916C-186 902 -194 866 -188 820C-178 760 -150 706 -111 688Q0 716 111 688Z';
  return svg(`${bidang('M-158 900Q0 930 158 900L150 936Q0 958 -150 936Z', c.dalam, c, 1.5)}${isi(c, D, 'r', `<path d="${[-0.9, -0.62, -0.34, -0.1, 0.16, 0.42, 0.7, 0.94].map((k, i) => lipat(k * 104, 700, k * 196, 800, k * 160, 930, (i % 2 ? 13 : 10) * Math.sign(k))).join('')}" fill="${c.teduh}"/>${cermin(() => '<path d="M130 760Q152 820 146 870" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" opacity=".35"/><path d="M52 770Q62 830 56 880" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".28"/>')}`)}${bidang('M-112 682Q0 710 112 682L118 706Q0 736 -118 706Z', c.terang, c, 1.6)}${pita(74, 714, 1, pt, c.garis)}`);
};
const boho = ([hex, bordir, b2]) => {
  const c = cat(hex);
  const sisi = [[112, 383], [112, 440], [118, 520], [122, 600], [132, 690], [142, 752]];
  const sulam = (T, s = 1.7) => T.map(([x, y], i) => `<path d="M${x - 10} ${y + 4}q-7 -8 1 -12q7 5 -1 12ZM${x + 10} ${y - 4}q7 8 -1 12q-7 -5 1 -12Z" fill="#7fa36c"/>${bunga(x, y, s, i * 31, i % 2 ? b2 : bordir, EMAS)}`).join('');
  const rumbai = (x, y) => `<circle cx="${x}" cy="${y}" r="4.600" fill="${EMAS}" stroke="${c.garis}" stroke-width="1.100"/><path d="M${x - 6} ${y + 5}H${x + 6}L${x + 8} ${y + 32}H${x - 8}Z" fill="${bordir}" stroke="${c.garis}" stroke-width="1.200" stroke-linejoin="round"/><path d="M${x - 3} ${y + 9}V${y + 30}M${x + 3} ${y + 9}V${y + 30}" stroke="${c.garis}" stroke-width=".8"/>`;
  return svg(`${isi(c, setangkup(sisi, lancip(434), 9), 'g', `${teduhSisi(c, sisi)}<path d="${[-0.8, -0.45, 0.45, 0.8].map((k) => lipat(k * 110, 540, k * 128, 640, k * 142, 780, 11 * Math.sign(k))).join('')}" fill="${c.teduh}"/><path d="M-140 734Q0 752 150 734" stroke="${bordir}" stroke-width="4" fill="none" stroke-dasharray="9 5"/>`)}
<path d="M-118 520Q0 548 118 520" stroke="${c.garis}" stroke-width="1.500" fill="none"/><path d="M-118 527Q0 555 118 527" stroke="${bordir}" stroke-width="3" fill="none" stroke-dasharray="7 4"/>${cermin(() => sulam([[80, 408], [60, 440], [88, 456], [44, 478], [72, 496]]))}
${cermin((k) => lengan({ longgar: 24, manset: 20, trim: c.terang, lenganHias: () => `<path d="${lipat(136, 400, 156, 540, 178, 700, 10)}${lipat(156, 420, 184, 560, 206, 720, 9)}" fill="${c.teduh}"/><path d="M80 530L260 480" stroke="${bordir}" stroke-width="3" stroke-dasharray="7 4"/><path d="M80 540L260 490" stroke="${b2}" stroke-width="3" stroke-dasharray="3 4"/>` }, c, `s${k}`))}
${cermin(() => `<path d="M50 352Q34 400 0 434" stroke="${c.garis}" stroke-width="9" fill="none"/><path d="M50 352Q34 400 0 434" stroke="${bordir}" stroke-width="6.400" fill="none"/>`)}<path d="M0 434Q-26 490 -20 548M0 434Q22 490 18 536" stroke="${c.garis}" stroke-width="2.400" fill="none"/>${rumbai(-20, 552)}${rumbai(18, 540)}`);
};

// 2025
const barn = ([hex, krh, dalamW]) => {
  const c = cat(hex);
  const k2 = cat(krh);
  const sisi = [[112, 383], [118, 440], [126, 520], [130, 600], [136, 690], [144, 756], [148, 790]];
  const panel = `M50 354Q84 362 112 383${lewat(sisi, 'L')}Q100 812 40 796Q34 690 38 600Q42 480 36 392Z`;
  let kord = '';
  for (let i = 0; i < 16; i++) kord += `M${20 + i * 7} 330L${8 + i * 7} 450`;
  return svg(`${cermin((k) => `${isi(c, panel, `p${k}`, `<path d="M100 400Q112 600 122 820H170V400Z" fill="${c.teduh}"/><path d="${lipat(74, 470, 84, 540, 78, 610, 8)}" fill="${c.teduh}"/><path d="M36 392Q42 480 38 600Q34 690 40 800" stroke="${dalamW}" stroke-width="9" fill="none"/>`)}${jahit('M52 420Q56 500 52 600Q48 700 53 790M44 784Q100 800 146 780', c.garis, 0.7)}${[446, 520, 594, 668, 742].map((y) => kancing(56, y, EMAS, c, 4.6)).join('')}${bidang('M66 630H126L130 730Q130 742 118 742H78Q66 742 66 730Z', c.dasar, c, 1.5)}${bidang('M63 622H128V648L96 660L63 648Z', c.terang, c, 1.4)}${kancing(96, 647, EMAS, c, 3.8)}${jahit('M72 656V728Q72 736 80 736H116Q124 736 124 728V656', c.garis, 0.6)}`)}
${cermin((k) => `${lengan({ longgar: 20, manset: 26, trim: krh }, c, `l${k}`)}`)}${cermin((k) => `<clipPath id="kr${k}"><path d="M36 394Q42 368 46 347Q76 348 100 368Q100 402 70 430Z"/></clipPath>${bidang('M36 394Q42 368 46 347Q76 348 100 368Q100 402 70 430Z', k2.dasar, k2, 1.7)}<path d="${kord}" clip-path="url(#kr${k})" stroke="${k2.dalam}" stroke-width="2" fill="none"/>`)}`);
};
const koboi = ([hex, jht]) => {
  const c = cat(hex);
  const sol = cat('#5a4238');
  const satu = (k) => {
    const LUAR = [[122, 1262], [124, 1310], [120, 1370], [112, 1430], [106, 1486], [108, 1534], [114, 1576], [118, 1612], [112, 1640]];
    const DALAM = [[42, 1640], [38, 1610], [38, 1566], [41, 1526], [41, 1480], [38, 1420], [33, 1350], [30, 1300], [30, 1262]];
    const d = `${lewat(LUAR)}Q78 1654 42 1640${lewat(DALAM, 'L')}Q52 1262 76 1296Q100 1262 122 1262Z`;
    return `<path d="M38 1634Q78 1650 116 1634L118 1652Q112 1668 78 1670Q46 1668 38 1652Z" fill="${sol.dasar}" stroke="${c.garis}" stroke-width="1.600" stroke-linejoin="round"/>${isi(c, d, `z${k}`, `<path d="${lewat(DALAM.map(([u, y]) => [u + 13, y]))}L0 1240V1660Z" fill="${c.teduh}"/><path d="${lipat(108, 1470, 82, 1486, 50, 1476, 9)}${lipat(106, 1512, 80, 1526, 48, 1516, 8)}" fill="${c.dalam}"/><path d="M108 1300Q110 1360 102 1420" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".28"/>`)}<g fill="none" stroke="${jht}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M77 1452C52 1420 48 1370 60 1346C70 1332 77 1346 77 1360C77 1346 86 1332 96 1346C108 1370 102 1420 77 1452Z"/><path d="M77 1430C66 1412 64 1390 70 1376M77 1430C88 1412 90 1390 86 1376"/><path d="M54 1596Q62 1566 78 1562Q94 1566 104 1596M64 1602Q70 1582 78 1580Q88 1582 94 1602"/></g><path d="M34 1270Q54 1272 76 1306Q98 1272 119 1270" stroke="${jht}" stroke-width="2.400" fill="none"/>${garis('M42 1540Q74 1528 109 1538', c, 1.3)}`;
  };
  return svg(cermin(satu));
};

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const TREN = {
  'outer_kardigan-mentega': [{ kuning: ['#fbe7a4', '#fffaf2', '#eda944'], 'biru-muda': ['#bcd8f4', '#fffaf2', '#f4c852'], putih: ['#fbf3e6', '#f7b8c6', '#eda944'], pink: ['#f9c9d4', '#fffaf2', '#f4c852'] }, kardigan],
  'top_rompi-argyle': [{ 'biru-muda': ['#8db5e4', '#f7d566', '#5f88c8'], kuning: ['#f5d06a', '#6d9ad8', '#e8a846'], navy: ['#46588f', '#e98b9d', '#6f86c4'], 'hijau-tua': ['#4f8a6c', '#f4d98c', '#79ad8c'] }, rompi],
  'top_blus-polkadot': [{ putih: ['#fffaf2', '#4a5b98', '#4a5b98'], 'biru-muda': ['#9cc4ee', '#fffaf2', '#fffaf2'], hitam: ['#4a4551', '#fffaf2', '#fffaf2'], merah: ['#cc4a58', '#fffaf2', '#fffaf2'] }, polkadot],
  'top_jaket-kerah-tinggi': [{ navy: ['#46588f', '#f3eadb', '#f4cb52'], kuning: ['#f6d56a', '#fffaf2', '#5f8fd0'], hitam: ['#4a4551', '#8a8590', '#e2606a'], turquoise: ['#6fcac2', '#fffaf2', '#f29ab0'] }, kerahTinggi],
  'bottom_celana-barrel': [{ 'biru-muda': ['#93b8e0', '#e0b567'], putih: ['#f4ead8', '#c79a5c'], olive: ['#8b8e60', '#e6d3a0'], cokelat: ['#96694c', '#e6c79a'] }, barrel],
  'bottom_celana-capri': [{ hitam: ['#4a4551', '#fffaf2'], putih: ['#fbf3e6', '#e58a9c'], 'biru-muda': ['#a4c8f0', '#fffaf2'], merah: ['#c4414f', '#fffaf2'] }, capri],
  'top_peplum': [{ 'biru-muda': ['#a4c8f0', '#fffaf2'], kuning: ['#fbdf8a', '#fffaf2'], putih: ['#fffaf2', '#e58a9c'], merah: ['#cc4a58', '#fffaf2'] }, peplum],
  'dress_renda-tumpuk': [{ 'biru-muda': ['#fffaf2', '#8db5e0', '#7fa8dc'], navy: ['#fffaf2', '#4c6296', '#f0c24e'], hitam: ['#fffaf2', '#4c4853', '#e58a9c'] }, renda],
  'dress_setelan-gradasi': [{ 'biru-muda': ['#fffaf2', '#a9cdf2', '#6f9fdc'], kuning: ['#fffaf2', '#fbe08a', '#f3b95e'], pink: ['#fffaf2', '#f9bccb', '#d99ae0'], turquoise: ['#fffaf2', '#a5e0d6', '#5fb6cf'] }, gradasi],
  'dress_gaun-smok': [{ 'biru-muda': ['#a9caef', '#fffaf2'], kuning: ['#fbe196', '#fffaf2'], putih: ['#fffaf2', '#f3a8b8'], lavender: ['#c9b8ee', '#fffaf2'] }, nap],
  'dress_velour': [{ turquoise: ['#5fbdb6', '#fffaf2'], pink: ['#f29ab4', '#fffaf2'], lavender: ['#a994da', '#fffaf2'], cokelat: ['#96694c', '#fbe3b4'] }, velour],
  'top_sweater-catur': [{ 'biru-muda': ['#fffaf2', '#8db8ec', '#5f88c8'], kuning: ['#fffaf2', '#f6cf5e', '#e8a846'], hitam: ['#fffaf2', '#4a4551', '#4a4551'], 'hijau-tua': ['#fffaf2', '#6fa585', '#4f8a6c'] }, catur],
  dress_balet: [{ 'biru-muda': ['#bcd8f4', '#dcebfa', '#fffaf2'], pink: ['#f9c3d0', '#fde3ea', '#fffaf2'], putih: ['#fffaf2', '#fbf1ea', '#e9a9b8'], hitam: ['#4a4551', '#a9a2b0', '#fffaf2'] }, balet],
  'dress_setelan-jas': [{ pink: ['#ee5f97', '#fffaf2'], 'biru-muda': ['#7fb2ea', '#fffaf2'], kuning: ['#f7d15a', '#fffaf2'], 'hijau-tua': ['#4f9a78', '#fffaf2'] }, jas],
  'bottom_rok-denim-panjang': [{ 'biru-muda': '#8db3de', navy: '#4c6296', hitam: '#4c4853', putih: '#f4ead8' }, rokDenim],
  'top_sweater-bahu': [{ putih: ['#fffaf2', '#46588f', '#f4dc8f'], 'biru-muda': ['#b5d2f2', '#fbf0dc', '#5f88c8'], navy: ['#46588f', '#fbe7a4', '#46588f'], cokelat: ['#c9a27e', '#fffaf2', '#96694c'] }, bahu],
  'bottom_rok-balon': [{ 'biru-muda': ['#a4c8f0', '#fffaf2'], kuning: ['#fbe08a', '#fffaf2'], putih: ['#fffaf2', '#8db8ec'], hitam: ['#4a4551', '#fffaf2'] }, balonRok],
  'top_blus-boho': [{ putih: ['#fffaf2', '#d9705a', '#5f88c8'], 'biru-muda': ['#bcd8f4', '#46588f', '#f0a850'], cokelat: ['#d9b48c', '#8a4a3a', '#fffaf2'], 'hijau-tua': ['#a9c4a0', '#8a4a3a', '#f8d774'] }, boho],
  'outer_jaket-barn': [{ olive: ['#8b8e60', '#6b4a38', '#d9a95c'], cokelat: ['#b98a5e', '#5f4032', '#f4e4c4'], navy: ['#46588f', '#8a5a40', '#f4e4c4'], putih: ['#f6ecda', '#96694c', '#8db8ec'] }, barn],
  'shoes_boots-koboi': [{ cokelat: ['#a56e48', '#fbe3b4'], putih: ['#fbf3e6', '#c79a5c'], hitam: ['#4a4551', '#fffaf2'], 'biru-muda': ['#8db3de', '#fffaf2'] }, koboi],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(TREN)) Object.entries(warna).forEach(([w, x], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(x).replace('gaun.mjs; ubah', 'tren.mjs; ubah')));
console.log(`${Object.keys(TREN).length} barang tren di ${OUT}`);
