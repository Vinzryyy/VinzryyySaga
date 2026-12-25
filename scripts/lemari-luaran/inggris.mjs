#!/usr/bin/env node
/**
 * Baju bangsawan Inggris yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/inggris.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Gaun Regency (pinggang tinggi), Gaun Victoria (kerah tinggi, lengan balon
 * besar), Gaun Pesta Dansa, Baju Berkuda, dan Gaun Teh Sore. Satu fungsi per
 * baju; warnanya di daftar INGGRIS paling bawah.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { badan, balon, cermin, datar, denganPola, rok, svg, titik } from './gaun.mjs';
import { bunga, mawar, pita, rimpel } from './hiasan.mjs';
import { bidang, cat, garis, kancing, lengan, lewat, lipat, mutiara, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const PUTIH = '#fffaf4';
const EMAS = '#e3bd6c';
const LEHER = 'Q-84 362 -48 354Q-34 384 0 396Q34 384 48 354Q84 362 112 383';
const LEBAR = 'Q-94 366 -72 360Q-68 404 -58 424Q0 436 58 424Q68 404 72 360Q94 366 112 383';
const ATAS_ROK = [[628, 85], [650, 99], [675, 119], [700, 135], [730, 151], [760, 166], [795, 184], [830, 198], [870, 208], [910, 215], [950, 222]];
const pola = (BAWAH, ...lanjut) => ({ ATAS: 630, BAWAH, LEBAR: [...ATAS_ROK, ...lanjut] });
const badanan = (c, leher, isi = '') => `<clipPath id="g"><path d="${badan(leher)}"/></clipPath><path d="${badan(leher)}" fill="${c.dasar}"/><g clip-path="url(#g)">${isi}<path d="M130 400L92 420Q92 500 94 556L78 640H140ZM-130 400L-92 420Q-92 500 -94 556L-78 640H-140Z" fill="${c.teduh}" opacity=".85"/><path d="${lipat(62, 630, 56, 580, 64, 520, 6)}${lipat(-62, 630, -56, 580, -64, 520, -6)}" fill="${c.teduh}"/></g><path d="${badan(leher)}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>`;
const renda = (c, w) => ({ dasar: PUTIH, teduh: ubah(w, 0.6), garis: c.garis });
/** Kerah tinggi berenda; hanya bagian depan leher. */
const kerahTinggi = (c, r, aksen) => `${bidang('M-36 322Q0 336 36 322L47 356Q0 398 -47 356Z', PUTIH, c, 1.400)}<path d="M-39 332Q0 348 39 332M-43 346Q0 374 43 346" stroke="${r.teduh}" stroke-width="2" fill="none"/>${rimpel([[36, 324], [0, 335], [-36, 324]], 9, 13, r)}<path d="M-47 356Q0 398 47 356" stroke="${aksen}" stroke-width="3" fill="none"/>`;
/** Bros cameo: siluet bunga di atas batu lonjong. */
const cameo = (x, y, s, w, g) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="13" ry="16" fill="${EMAS}" stroke="${g}" stroke-width="1.300"/><ellipse rx="9.500" ry="12.500" fill="${w}" stroke="${ubah(EMAS, -0.35)}" stroke-width="1"/>${bunga(0, -1, 0.75, 0, PUTIH, ubah(w, -0.2))}</g>`;
const bordir = (v, k, s, w, t) => Array.from({ length: k }, (_, i) => bunga(...titik(-0.92 + (1.84 * i) / (k - 1), v + (i % 2 ? 0.018 : 0)), s * (i % 2 ? 0.75 : 1), i * 27, w, t)).join('');

const regency = ([kain, aksen, sulam]) => denganPola({ ATAS: 516, BAWAH: 1500, LEBAR: [[510, 107], [560, 109], [610, 115], [660, 127], [720, 146], [780, 165], [850, 184], [920, 200], [1000, 214], [1150, 236], [1350, 262], [1520, 284]] }, () => {
  const c = cat(kain);
  const r = renda(c, aksen);
  let tangkai = '';
  for (let i = 0; i < 11; i++) { const t = -0.9 + i * 0.18; const [x, y] = titik(t, 0.86); tangkai += `<path d="M${n(x)} ${n(y + 20)}Q${n(x + (i % 2 ? 9 : -9))} ${n(y - 14)} ${n(x)} ${n(y - 52)}" stroke="#8fb183" stroke-width="2.400" fill="none"/><path d="M${n(x)} ${n(y - 6)}q12 -4 15 -15q-13 2 -15 15ZM${n(x)} ${n(y - 22)}q-12 -4 -15 -15q13 2 15 15Z" fill="#8fb183"/>${bunga(x, y - 56, 1.35, i * 31, sulam, aksen)}`; }
  const taburan = [0.2, 0.31, 0.42, 0.53, 0.64, 0.74].map((v, j) => Array.from({ length: 5 }, (_, i) => bunga(...titik(-0.74 + i * 0.37 + (j % 2 ? 0.1 : -0.02), v), 0.75, i * 30 + j * 11, sulam, aksen)).join('')).join('');
  return svg(`${badanan(c, LEBAR, `<path d="${lipat(-50, 428, -40, 470, -46, 520, 7)}${lipat(50, 428, 40, 470, 46, 520, -7)}${lipat(-16, 434, -12, 470, -18, 520, 5)}${lipat(16, 434, 12, 470, 18, 520, -5)}" fill="${c.teduh}"/>`)}
${rok(c, { bawah: rimpel(datar(0.985, -0.985, 0.985, 50), 24, 32, r, { renda: aksen }), isi: `<path d="${lewat(datar(0.9, -1.05, 1.05))}" stroke="${aksen}" stroke-width="5" fill="none"/><path d="${lewat(datar(0.915, -1.05, 1.05))}" stroke="${EMAS}" stroke-width="2.200" fill="none"/>` })}${taburan}${tangkai}
${rimpel([[-70, 368], [-66, 404], [-57, 424], [0, 435], [57, 424], [66, 404], [70, 368]], 14, 26, r)}<path d="M-70 368Q-66 406 -57 424Q0 436 57 424Q66 406 70 368" stroke="${aksen}" stroke-width="2.200" fill="none"/>
${bidang('M-110 500Q0 526 110 500L110 522Q0 548 -110 522Z', aksen, c, 1.500)}<path d="M-108 505Q0 531 108 505" stroke="${ubah(aksen, 0.4)}" stroke-width="2" fill="none"/>
${bidang('M-6 530Q-14 620 -30 716L-18 712L-10 722Q2 630 4 530ZM6 530Q12 600 22 676L12 676L4 686Q-2 610 -3 530Z', aksen, c, 1.300)}${pita(0, 522, 0.95, aksen, c.garis)}${cameo(0, 524, 0.8, sulam, c.garis)}
${cermin(balon(c, aksen, r))}`);
});

const lenganBalonBesar = (c, k) => {
  const d = 'M97 374C124 352 170 366 190 408C210 454 206 522 188 568Q148 588 108 568C90 500 91 430 97 374Z';
  return `<clipPath id="p${k}"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#p${k})"><path d="${lipat(102, 380, 106, 470, 112, 572, -11)}${lipat(124, 372, 146, 460, 136, 576, 10)}${lipat(150, 374, 186, 450, 168, 574, 10)}${lipat(122, 576, 126, 530, 116, 490, 7)}${lipat(152, 578, 160, 530, 148, 496, 7)}" fill="${c.teduh}"/><path d="M186 418C200 456 200 512 186 556" stroke="${c.terang}" stroke-width="7" fill="none" opacity=".6"/></g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>${garis('M108 382Q118 402 118 428M132 372Q148 392 154 420M158 380Q174 398 180 424M116 570Q120 548 116 530M144 577Q150 556 146 538M170 573Q178 552 176 534', c, 0.9)}`;
};
const victoria = ([kain, aksen, batu]) => denganPola(pola(1500, [1000, 240], [1100, 264], [1250, 296], [1400, 322], [1520, 342]), () => {
  const c = cat(kain);
  const r = renda(c, kain);
  const g = { dasar: ubah(kain, 0.12), teduh: ubah(kain, -0.12), garis: c.garis };
  const dada = 'M-56 360Q0 376 56 360Q58 470 26 566Q0 588 -26 566Q-58 470 -56 372Z';
  let lipit = '';
  for (let i = -3; i <= 3; i++) lipit += `M${i * 13} 392Q${i * 13} 480 ${i * 7} 566`;
  // Selendang rok: tiga lengkung kain dari pinggang ke samping.
  const lengkung = (v0, v1) => [...Array.from({ length: 25 }, (_, i) => { const t = -1 + i / 12; return titik(t, v0 + (v1 - v0) * (1 - t * t)); })];
  const [s1, s2] = [lengkung(0.16, 0.3), lengkung(0.28, 0.46)];
  const lapis = (s, id) => `<g clip-path="url(#r)">${rimpel(s, 20, 34, r, { renda: aksen })}</g><clipPath id="${id}"><path d="${lewat(datar(0))}${lewat([...s].reverse(), 'L')}Z"/></clipPath><path d="${lewat(datar(-0.01))}${lewat([...s].reverse(), 'L')}Z" fill="${c.dasar}"/><g clip-path="url(#${id})">${[0.25, 0.5, 0.75].map((f) => { const q = s.map(([x, y]) => [x, 630 + (y - 630) * f]); return `<path d="${lewat(q)}${lewat(q.map(([x, y]) => [x, y + 11 * (1 - (x / 180) ** 2)]).reverse(), 'L')}Z" fill="${c.dalam}" opacity=".35"/>`; }).join('')}</g><path d="${lewat(s)}" stroke="${aksen}" stroke-width="3" fill="none"/>${garis(`${lewat([[-85, 632], ...s.slice(0, 1)])}${lewat([[85, 632], ...s.slice(-1)])}`, c, 1.4)}`;
  return svg(`${rok(c, { bawah: rimpel(datar(0.985, -0.985, 0.985, 50), 22, 40, r) })}
${[0.72, 0.82, 0.92].map((v) => `${rimpel(datar(v, -1, 1, 50), 74, 46, g)}<path d="${lewat(datar(v))}" stroke="${aksen}" stroke-width="3" fill="none"/>`).join('')}
${lapis(s2, 'l2')}${lapis(s1, 'l1')}
${cermin(() => { const [x, y] = titik(0.7, 0.235); return `${pita(x, y, 0.95, aksen, c.garis)}${mawar(x, y - 2, 1.1, ubah(batu, 0.3), batu, c.garis)}`; })}
${badanan(c, LEHER)}${bidang(dada, PUTIH, c, 1.400)}<path d="${lipit}" stroke="${r.teduh}" stroke-width="2" fill="none"/>${cermin(() => rimpel([[26, 566], [48, 490], [56, 430], [56, 374]], 15, 13, r))}
${[430, 462, 494, 526, 556].map((y) => mutiara(0, y, c, 4)).join('')}
${bidang('M-90 612Q0 630 90 612L93 640Q26 652 0 682Q-26 652 -93 640Z', aksen, c, 1.500)}<path d="M-88 618Q0 636 88 618" stroke="${ubah(aksen, 0.4)}" stroke-width="2" fill="none"/>${bidang('M-13 624Q0 616 13 624V654Q0 664 -13 654Z', EMAS, c, 1.300)}<ellipse cx="0" cy="639" rx="6" ry="8" fill="${batu}" stroke="${c.garis}" stroke-width="1"/>
${cermin((k) => `${rimpel([[221, 798], [205, 806], [188, 804]], -16, 5, r)}${lengan({ longgar: 7, manset: 24, trim: aksen }, c, `s${k}`)}${[700, 722, 744].map((y, i) => mutiara(203 + i * 4, y, c, 3)).join('')}${lenganBalonBesar(c, k)}`)}
${kerahTinggi(c, r, aksen)}${cameo(0, 384, 0.95, batu, c.garis)}`);
});

const dansa = ([kain, aksen, bungaW]) => denganPola(pola(1500, [1000, 250], [1080, 280], [1200, 318], [1350, 354], [1520, 386]), () => {
  const c = cat(kain);
  const r = renda(c, kain);
  const t = { dasar: ubah(kain, 0.28), teduh: ubah(kain, -0.06), garis: c.garis };
  const T = [-1, -0.5, 0, 0.5, 1];
  // Kain atas berlekuk: diangkat di tiap mawar.
  const lekuk = [];
  for (let i = 0; i < 4; i++) for (let j = i ? 1 : 0; j <= 10; j++) { const f = j / 10; lekuk.push(titik(T[i] + 0.5 * f, 0.44 + 0.085 * Math.sin(Math.PI * f))); }
  const kainAtas = `${lewat(datar(-0.01))}${lewat([0.1, 0.2, 0.3, 0.44].map((v) => titik(1, v)), 'L')}${[...lekuk].reverse().map((p) => `L${p.map(n).join(' ')}`).join('')}${lewat([0.3, 0.2, 0.1].map((v) => titik(-1, v)), 'L')}Z`;
  let jatuh = '';
  for (let i = 0; i < 4; i++) for (const f of [0.35, 0.62, 0.86]) { const [a, b] = [titik(T[i] + 0.03, 0.44 * (0.55 + 0.45 * f)), titik(T[i + 1] - 0.03, 0.44 * (0.55 + 0.45 * f))]; const m = titik(T[i] + 0.25, 0.44 * (0.55 + 0.45 * f) + 0.085 * f); jatuh += lipat(a[0], a[1], m[0], m[1] + 18 * f, b[0], b[1], 9); }
  const bodi = 'M-106 440Q0 470 106 440L107 500Q106 555 95 596L86 632Q40 646 0 704Q-40 646 -86 632L-95 596Q-106 555 -107 500Z';
  const berta = 'M-151 410Q-76 420 0 442Q76 420 151 410L160 446Q80 470 0 484Q-80 470 -160 446Z';
  const bawahB = [[-160, 446], [-80, 470], [0, 483], [80, 470], [160, 446]];
  return svg(`${rok(cat(ubah(kain, 0.45)), { bawah: rimpel(datar(0.985, -0.985, 0.985, 50), 24, 42, r, { renda: aksen }), isi: '' })}
${[0.8, 0.9].map((v) => `${rimpel(datar(v, -1, 1, 50), 60, 44, r)}${rimpel(datar(v - 0.012, -1, 1, 50), 34, 44, t)}<path d="${lewat(datar(v - 0.012))}" stroke="${aksen}" stroke-width="3" fill="none"/>`).join('')}${bordir(0.7, 13, 1.35, bungaW, aksen)}
<g clip-path="url(#r)">${rimpel(lekuk, 24, 44, r, { renda: aksen })}</g><clipPath id="ka"><path d="${kainAtas}"/></clipPath><path d="${kainAtas}" fill="${c.dasar}"/><g clip-path="url(#ka)"><path d="${jatuh}" fill="${c.dalam}" opacity=".5"/><path d="${[-0.8, -0.5, -0.2, 0.2, 0.5, 0.8].map((q) => { const [a, b] = [titik(q * 0.9, 0.02), titik(q, 0.3)]; return lipat(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0], b[1], 7); }).join('')}" fill="${c.dalam}" opacity=".4"/></g><path d="${kainAtas}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/><path d="M${lekuk.map((p) => p.map(n).join(' ')).join('L')}" stroke="${aksen}" stroke-width="3" fill="none"/>
${[-0.5, 0, 0.5].map((q) => { const [x, y] = titik(q, 0.44); return `${pita(x, y, 1.2, aksen, c.garis)}${mawar(x - 11, y + 4, 0.95, ubah(bungaW, 0.35), bungaW, c.garis)}${mawar(x + 11, y + 4, 0.95, ubah(bungaW, 0.35), bungaW, c.garis)}${mawar(x, y - 9, 1.15, bungaW, ubah(bungaW, -0.2), c.garis)}`; }).join('')}
<clipPath id="g"><path d="${bodi}"/></clipPath><path d="${bodi}" fill="${c.dasar}"/><g clip-path="url(#g)"><path d="M130 400L92 420Q92 500 94 556L78 640H140ZM-130 400L-92 420Q-92 500 -94 556L-78 640H-140Z" fill="${c.teduh}"/></g><path d="${bodi}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>${garis('M-62 470Q-56 570 -16 684M62 470Q56 570 16 684M-32 478Q-28 580 -6 694M32 478Q28 580 6 694', c, 1.100)}<path d="M-86 632Q-40 646 0 704Q40 646 86 632" stroke="${aksen}" stroke-width="3.400" fill="none"/>
${[520, 552, 584, 616, 648].map((y) => mutiara(0, y, c, 4.4)).join('')}
${rimpel(bawahB, 24, 26, r, { renda: aksen })}<clipPath id="bt"><path d="${berta}"/></clipPath><path d="${berta}" fill="${t.dasar}"/><g clip-path="url(#bt)"><path d="${[-1, 1].map((s) => `${lipat(s * 150, 420, s * 76, 434, 0, 456, 7 * s)}${lipat(s * 156, 434, s * 78, 452, 0, 470, 6 * s)}`).join('')}" fill="${t.teduh}"/></g><path d="${berta}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>
${mawar(-13, 466, 1.05, ubah(bungaW, 0.35), bungaW, c.garis)}${mawar(13, 466, 1.05, ubah(bungaW, 0.35), bungaW, c.garis)}${mawar(0, 456, 1.35, bungaW, ubah(bungaW, -0.2), c.garis)}`);
});

const berkuda = ([jas, rokW, aksen]) => denganPola(pola(1400, [1000, 236], [1100, 252], [1250, 272], [1420, 292]), () => {
  const [c, b] = [cat(jas), cat(rokW)];
  const p = { ...cat(PUTIH), teduh: '#e3dbe2', garis: c.garis };
  const r = { dasar: PUTIH, teduh: '#e3dbe2', garis: c.garis };
  const peplum = 'M-88 624Q0 640 88 624Q120 664 148 730Q98 768 26 742L0 668L-26 742Q-98 768 -148 730Q-120 664 -88 624Z';
  return svg(`${rok(b, { isi: `<path d="${lewat(datar(0.955, -1.05, 1.05))}" stroke="${ubah(rokW, 0.25)}" stroke-width="3" fill="none"/>` })}
<clipPath id="pp"><path d="${peplum}"/></clipPath><path d="${peplum}" fill="${c.dasar}"/><g clip-path="url(#pp)"><path d="${[-1, 1].map((s) => `${lipat(s * 40, 640, s * 58, 690, s * 62, 760, 9 * s)}${lipat(s * 66, 634, s * 98, 690, s * 108, 752, 9 * s)}`).join('')}" fill="${c.teduh}"/></g><path d="${peplum}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/><path d="M-140 727Q-96 757 -31 734L-4 660M140 727Q96 757 31 734L4 660" stroke="${EMAS}" stroke-width="2.600" fill="none" stroke-linejoin="round"/>
${badanan(c, LEHER)}${bidang('M-36 352Q0 372 36 352Q38 440 0 520Q-38 440 -36 352Z', PUTIH, c, 1.200)}${garis('M0 520V664', c, 1.500)}
${cermin((k) => `${rimpel([[221, 798], [205, 806], [188, 804]], -13, 5, r)}${lengan({ longgar: 8, manset: 38, trim: aksen }, c, `s${k}`)}${kancing(208, 781, EMAS, c, 3.6)}`)}
${cermin(() => `${bidang('M38 350Q62 354 82 372L104 432L78 438L88 452Q52 486 2 540Q34 440 38 350Z', aksen, c, 1.500)}<path d="M46 362Q62 366 76 378L94 426L69 433L77 449Q50 476 18 510" stroke="${EMAS}" stroke-width="2" fill="none"/>`)}
${[552, 584, 616].map((y) => [-1, 1].map((s) => kancing(s * (34 - (y - 552) * 0.12), y, EMAS, c, 5.4)).join('')).join('')}
${bidang('M-90 620Q0 638 90 620L92 636Q0 654 -92 636Z', aksen, c, 1.300)}
${rimpel([[-20, 440], [0, 446], [20, 440]], 34, 4, r)}${rimpel([[-22, 412], [0, 418], [22, 412]], 34, 4, r)}${rimpel([[-18, 384], [0, 390], [18, 384]], 32, 4, r)}
${bidang('M-37 330Q0 346 37 330L46 358Q0 396 -46 358Z', p.dasar, c, 1.400)}<path d="M-40 340Q0 360 40 340M-43 350Q0 376 43 350" stroke="${p.teduh}" stroke-width="2.200" fill="none"/>${cameo(0, 380, 0.75, aksen, c.garis)}`);
});

const tehSore = ([kain, aksen, bungaW]) => denganPola(pola(1290, [1000, 236], [1080, 250], [1200, 266], [1320, 280]), () => {
  const c = cat(kain);
  c.teduh = ubah(aksen, 0.72); c.dalam = ubah(aksen, 0.5);
  const r = { dasar: PUTIH, teduh: ubah(aksen, 0.68), garis: c.garis };
  const kisi = (v) => { let g = ''; for (let i = 0; i < 34; i++) { const [a, b] = [-1 + i / 17, -1 + (i + 1) / 17]; g += `M${titik(a, v).map(n).join(' ')}L${titik(b, v + 0.055).map(n).join(' ')}M${titik(b, v).map(n).join(' ')}L${titik(a, v + 0.055).map(n).join(' ')}`; } return `<path d="${lewat(datar(v))}${lewat(datar(v + 0.055).reverse(), 'L')}Z" fill="${ubah(aksen, 0.78)}"/><path d="${g}" stroke="${PUTIH}" stroke-width="2.200" fill="none"/><path d="${lewat(datar(v))}${lewat(datar(v + 0.055))}" stroke="${c.garis}" stroke-width="1" fill="none" opacity=".7"/>`; };
  const yoke = 'M-86 366Q-62 358 -48 354Q0 398 48 354Q62 358 86 366Q84 430 0 474Q-84 430 -86 366Z';
  const yR = [[-86, 368], [-78, 410], [-50, 446], [0, 472], [50, 446], [78, 410], [86, 368]];
  let jala = '';
  for (let i = -9; i <= 9; i++) jala += `M${i * 11 - 60} 340L${i * 11 + 60} 480M${i * 11 + 60} 340L${i * 11 - 60} 480`;
  return svg(`${rok(c, { bawah: rimpel(datar(0.985, -0.985, 0.985, 50), 28, 36, r, { renda: aksen }), isi: `${kisi(0.42)}${kisi(0.72)}` })}
${bordir(0.59, 9, 1.4, bungaW, aksen)}${bordir(0.88, 11, 1.5, bungaW, aksen)}
${badanan(c, LEHER, `<path d="${[-1, 1].map((s) => `${lipat(s * 20, 470, s * 14, 540, s * 22, 630, 5 * s)}${lipat(s * 44, 450, s * 34, 540, s * 44, 630, 6 * s)}`).join('')}" fill="${c.teduh}"/>`)}
<clipPath id="yk"><path d="${yoke}"/></clipPath><path d="${yoke}" fill="${ubah(aksen, 0.78)}"/><g clip-path="url(#yk)"><path d="${jala}" stroke="${PUTIH}" stroke-width="1.800" fill="none"/></g>${rimpel(yR, 24, 26, r, { renda: aksen })}
${bidang('M-88 594Q0 612 88 594L92 640Q0 660 -92 640Z', aksen, c, 1.500)}<path d="M-88 606Q0 624 88 606M-90 624Q0 643 90 624" stroke="${ubah(aksen, -0.22)}" stroke-width="1.800" fill="none"/>
${bidang('M42 640Q58 760 50 884L66 876L80 886Q84 760 62 640ZM54 640Q84 730 96 824L108 812L122 816Q108 720 70 638Z', aksen, c, 1.400)}${pita(56, 630, 1.25, aksen, c.garis)}${mawar(56, 628, 1.1, ubah(bungaW, 0.35), bungaW, c.garis)}
${cermin((k) => `<clipPath id="q${k}"><path d="M80 340H240V640L190 632Q150 652 100 650Z"/></clipPath>${rimpel([[192, 634], [154, 650], [108, 646]], -34, 8, r, { mekar: 8, renda: aksen })}<g clip-path="url(#q${k})">${lengan({ longgar: 13, manset: 0 }, c, `s${k}`)}</g>${bidang('M196 625Q150 647 104 641L105 652Q152 659 198 636Z', aksen, c, 1.300)}`)}
${kerahTinggi(c, r, aksen)}${mutiara(0, 384, c, 5)}`);
});

/** berkas: [warna → isi, gambar]; warna pertama tanpa akhiran. */
const INGGRIS = {
  dress_regency: [{ 'biru-muda': ['#cfe1f3', '#6f95c9', '#fffaf4'], putih: ['#fbf4e8', '#c9909f', '#f6c3cd'], pink: ['#f8d3da', '#cf6f88', '#fffaf4'], mint: ['#cde8dc', '#6aa78f', '#fffaf4'], lavender: ['#ddd2f2', '#8f74c4', '#fffaf4'] }, regency],
  'dress_gaun-victoria': [{ 'hijau-tua': ['#4d806c', '#2f5a4b', '#d9586a'], merah: ['#a8404f', '#74293a', '#e7a2ac'], navy: ['#4c5f9a', '#323f70', '#d9586a'], lavender: ['#a68fd2', '#6f56a5', '#f0b7c4'], hitam: ['#575161', '#38333f', '#c8414f'] }, victoria],
  'dress_pesta-dansa': [{ navy: ['#5569ab', '#e3bd6c', '#f2a9b8'], pink: ['#ef9fb3', '#d9a94f', '#d95f7c'], 'hijau-tua': ['#5b9480', '#e3bd6c', '#f5b7a8'], lavender: ['#a98fd8', '#e3bd6c', '#f7c9d4'], kuning: ['#efc870', '#c98a45', '#e8788b'] }, dansa],
  'dress_baju-berkuda': [{ merah: ['#c0404c', '#474250', '#3b3642'], navy: ['#465a94', '#f1e7d8', '#2f3b66'], 'hijau-tua': ['#47765f', '#ece0cd', '#2d5243'], hitam: ['#4b4652', '#b9b2bd', '#2f2b36'] }, berkuda],
  'dress_teh-sore': [{ putih: ['#fffaf1', '#e39aae', '#f6b9c6'], 'biru-muda': ['#f3f8fd', '#86aedb', '#bcd4ef'], mint: ['#f4fbf6', '#84bfa8', '#f6b9c6'], lavender: ['#f8f4fd', '#a88fd6', '#d6c6f0'] }, tehSore],
};
mkdirSync(OUT, { recursive: true });
for (const [file, [warna, buat]] of Object.entries(INGGRIS)) Object.entries(warna).forEach(([w, isi], i) => writeFileSync(resolve(OUT, `${file}${i ? `-${w}` : ''}.svg`), buat(isi).replace('gaun.mjs; ubah', 'inggris.mjs; ubah')));
console.log(`${Object.keys(INGGRIS).length} baju Inggris di ${OUT}`);
