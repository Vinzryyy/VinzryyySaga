#!/usr/bin/env node
/**
 * Luaran (jaket dan kardigan) untuk Lemari Eli, digambar sebagai vektor:
 *
 *   node scripts/lemari-luaran/luaran.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Satu berkas SVG per warna: outer_<id>.svg (warna pertama) dan
 * outer_<id>-<warna>.svg. Digambar dalam piksel base_body di web
 * (1240 × 1754): `u` = jarak dari sumbu tubuh (x 583) ke kanan layar, `y` ke
 * bawah. Sisi kiri adalah cerminannya. Lengan mengikuti garis lengan Eli
 * dengan kelonggaran, jadi tangannya keluar pas dari manset, dan bagian
 * depan selalu terbuka supaya baju di dalamnya kelihatan dan leher bebas.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bunga, pita, rimpel, sebar } from './hiasan.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = resolve(process.argv[2] || resolve(ROOT, 'assets/lemari'));
const AX = 583;
const n = (v) => +v.toFixed(1);

/** Kurva halus lewat semua titik (Catmull-Rom → Bézier). */
const lewat = (p, awal = 'M') => {
  let d = `${awal}${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
};
/** Lipatan: bilah melengkung yang lancip di kedua ujung. */
const lipat = (x1, y1, cx, cy, x2, y2, w) => {
  const l = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [nx, ny] = [(-(y2 - y1) / l) * w, ((x2 - x1) / l) * w];
  return `M${n(x1)} ${n(y1)}Q${n(cx)} ${n(cy)} ${n(x2)} ${n(y2)}Q${n(cx + nx)} ${n(cy + ny)} ${n(x1)} ${n(y1)}Z`;
};
const ubah = (hex, f) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const t = f < 0 ? [58, 34, 62] : [255, 252, 246];
  return `#${c.map((v, i) => Math.round(v + (t[i] - v) * Math.abs(f)).toString(16).padStart(2, '0')).join('')}`;
};
const cat = (hex) => ({ dasar: hex, teduh: ubah(hex, -0.17), dalam: ubah(hex, -0.34), terang: ubah(hex, 0.3), garis: ubah(hex, -0.74) });

const LENGAN_LUAR = [[112, 385], [134, 405], [146, 446], [154, 524], [167, 598], [175, 628], [197, 674], [208, 724], [222, 800]];
const LENGAN_DALAM = [[190, 806], [166, 762], [131, 692], [119, 640], [106, 588], [94, 540], [96, 462]];

function lengan(j, c, id) {
  const e = j.longgar ?? 10;
  const luar = LENGAN_LUAR.map(([u, y], i) => [u + (i < 1 ? 0 : e * (i < 3 ? 0.55 : i > 7 ? 0.6 : 1)), y - (i < 2 ? 3 : 0)]);
  const dalam = LENGAN_DALAM.map(([u, y], i) => [u - e * (i < 1 ? 0.45 : i > 4 ? 0.15 : 0.75), y]);
  const bentuk = `${lewat(luar)}${lewat(dalam, 'L')}Q98 412 112 382Z`;
  const [a, b] = [luar.at(-1), dalam[0]];
  // Manset: pita di ujung lengan.
  const m = j.manset ?? 20;
  const naik = [-(a[0] - 208) * 0.16, -m];
  const manset = `M${n(a[0] + 2)} ${n(a[1])}Q${n((a[0] + b[0]) / 2 + 1)} ${n((a[1] + b[1]) / 2 + 5)} ${n(b[0] - 2)} ${n(b[1])}L${n(b[0] + naik[0] - 5)} ${n(b[1] + naik[1])}Q${n((a[0] + b[0]) / 2 - 2)} ${n((a[1] + b[1]) / 2 + naik[1] + 4)} ${n(a[0] + naik[0] - 1)} ${n(a[1] + naik[1])}Z`;
  const L = [
    lipat(200 + e * 0.5, 676, 160, 678, 128, 650, 11), lipat(182 + e * 0.5, 634, 152, 648, 118, 632, 8), lipat(205 + e * 0.4, 712, 172, 716, 142, 698, 8),
    lipat(100, 470, 122, 486, 128, 530, 9), lipat(98, 500, 114, 520, 116, 566, 7), lipat(214, 768, 192, 764, 172, 746, 7), lipat(158 + e * 0.6, 560, 140, 580, 112, 584, 6),
  ];
  return `<g><clipPath id="${id}l"><path d="${bentuk}"/></clipPath><path d="${bentuk}" fill="${c.dasar}"/><g clip-path="url(#${id}l)">
<path d="${lewat(dalam.map(([u, y], i) => [u + [8, 13, 16, 15, 14, 10, 0][i], y]))}${lewat([...dalam].reverse().map(([u, y], i) => [u - (i ? 12 : 1), y]), 'L')}Z" fill="${c.teduh}"/>
<path d="${lewat(luar.slice(1).map(([u, y]) => [u - 7, y]))}${lewat([...luar.slice(1)].reverse().map(([u, y], i, a) => [u - (i && i < a.length - 1 ? 14 : 8), y]), 'L')}Z" fill="${c.terang}" opacity=".55"/>
<path d="${L.join('')}" fill="${c.teduh}"/><path d="${lipat(196 + e * 0.5, 680, 164, 684, 138, 662, 4)}${lipat(99, 474, 116, 488, 120, 516, 4)}" fill="${c.dalam}"/>
${j.lenganHias ? j.lenganHias(c) : ''}</g>
<path d="${bentuk}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>
<path d="M${n(187 + e * 0.4)} 645Q165 655 140 648M${n(203 + e * 0.4)} 690Q184 695 164 688M103 480Q115 492 119 514" fill="none" stroke="${c.garis}" stroke-width="1" stroke-linecap="round" opacity=".65"/>
${m ? hiasManset(j, c, manset, a, b, naik) : ''}${j.ujungLengan ? j.ujungLengan(c, a, b) : ''}</g>`;
}
function hiasManset(j, c, manset, a, b, naik) {
  const t = j.trim ? cat(j.trim) : c;
  let g = '';
  if (j.rib) for (let i = 1; i < 9; i++) {
    const k = i / 9;
    const [x, y] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 9 * k * (1 - k)];
    g += `M${n(x)} ${n(y)}L${n(x + naik[0] - 4 * k)} ${n(y + naik[1] + 1)}`;
  }
  const setrip = (j.setrip || []).map((k) => `<path d="M${n(a[0] + naik[0] * k + 1)} ${n(a[1] + naik[1] * k)}Q${n((a[0] + b[0]) / 2 + naik[0] * k)} ${n((a[1] + b[1]) / 2 + naik[1] * k + 5)} ${n(b[0] + naik[0] * k - 3)} ${n(b[1] + naik[1] * k)}" stroke="${j.warnaSetrip}" stroke-width="3.2" fill="none"/>`).join('');
  return `<path d="${manset}" fill="${t.dasar}" stroke="${c.garis}" stroke-width="1.6" stroke-linejoin="round"/>${g ? `<path d="${g}" stroke="${t.dalam}" stroke-width=".9" opacity=".7"/>` : ''}${setrip}`;
}

/** Bagian depan: dari bahu, terbuka di tengah, sampai keliman `h`. */
function depan(j, c, id) {
  const h = j.panjang;
  const samping = [[104, 440], [107, 500], [106, 560], [j.pinggang ?? 104, 622]].filter(([, y]) => y < h - 14); // yang pendek berhenti lebih awal
  // Yang panjang melebar ke bawah, supaya kelimannya jatuh di luar celana dan rok
  // yang lebar (celana pendek, kargo); kalau lebih sempit, jaketnya tampak di belakang.
  const panjang = h > 740;
  if (h > 690) samping.push([panjang ? 122 : 117, 690]);
  // Mantel berpola A: mengikuti rok lebar sampai ke tepi dalam lengan.
  if (j.lebar) samping.push([157, 742], [182, 786], [201, 826], [215, 866], [225, 910], [232, 950]);
  else {
    if (panjang) samping.push([146, 742]);
    if (h > 800) samping.push([165, 786], [182, 826]);
    if (h > 880) samping.push([194, 866]);
  }
  const ujung = [samping.at(-1)[0] + (h - samping.at(-1)[1]) * (panjang ? 0.32 : 0.12) + 2, h - 4];
  samping.push(ujung);
  const buka = j.buka; // garis bukaan dari leher ke keliman
  const bentuk = `M${buka[0][0]} ${buka[0][1]}Q80 366 118 383Q104 410 ${samping[0].join(' ')}${lewat(samping, 'L')}Q${n((ujung[0] + buka.at(-1)[0]) / 2)} ${h + 7} ${buka.at(-1)[0]} ${h}${lewat([...buka].reverse(), 'L')}Z`;
  const L = [lipat(103, 470, 84, 486, 64, 480, 8), lipat(106, 520, 88, 548, 82, 600, 8), lipat(105, 600, 88, 612, 70, 604, 6)];
  if (h > 780) L.push(lipat(112, 670, 100, 760, 116, h - 14, 13), lipat(84, 640, 76, 760, 88, h - 6, 9));
  return `<g><clipPath id="${id}d"><path d="${bentuk}"/></clipPath><path d="${bentuk}" fill="${c.dasar}"/><g clip-path="url(#${id}d)">
<path d="M126 400L92 420Q90 500 95 560Q92 620 100 ${Math.min(h, 700)}L${n(ujung[0] - 16)} ${h + 10}L190 ${h + 10}L190 400Z" fill="${c.teduh}"/>
<path d="${L.join('')}" fill="${c.teduh}"/>${j.isi ? j.isi(c, h) : ''}</g>
<path d="${bentuk}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>${j.depanHias ? j.depanHias(c, h) : ''}</g>`;
}

const jahit = (d, w, o = 1) => `<path d="${d}" fill="none" stroke="${w}" stroke-width="1.1" stroke-dasharray="4 2.4" opacity="${o}"/>`;
const garis = (d, c, w = 1.4) => `<path d="${d}" fill="none" stroke="${c.garis}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const bidang = (d, warna, c, w = 1.6) => `<path d="${d}" fill="${warna}" stroke="${c.garis}" stroke-width="${w}" stroke-linejoin="round"/>`;
const kancing = (u, y, warna, c, r = 4.2) => `<circle cx="${u}" cy="${y}" r="${r}" fill="${warna}" stroke="${c.garis}" stroke-width="1"/><circle cx="${u - 1.2}" cy="${y - 1.3}" r="${r * 0.3}" fill="#fff" opacity=".8"/>`;
/** Pita rusuk (rib) antara dua garis bukaan. */
const rusuk = (pts, w, warna, c, jarak = 7) => {
  const luar = pts.map(([u, y]) => [u + w, y]);
  let s = '';
  for (let y = pts[0][1] + 8; y < pts.at(-1)[1] - 3; y += jarak) {
    const i = Math.max(0, pts.findIndex((p) => p[1] > y) - 1);
    const [p, q] = [pts[i], pts[i + 1]];
    const u = p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]);
    s += `M${n(u + 1)} ${n(y)}h${w - 2}`;
  }
  return `<path d="${lewat(pts)}${lewat([...luar].reverse(), 'L')}Z" fill="${warna}" stroke="${c.garis}" stroke-width="1.4" stroke-linejoin="round"/><path d="${s}" stroke="${ubah(warna, -0.25)}" stroke-width=".9" opacity=".75"/>`;
};
/** Keliman rib di bawah jaket pendek. */
const pinggangRib = (h, uDalam, uLuar, t, warna, c, setrip, mekar = -2) => {
  let s = '';
  for (let u = uDalam + 5; u < uLuar - 3; u += 5.5) s += `M${n(u)} ${n(h - t + 4)}L${n(u - 0.5)} ${h - 3}`;
  const d = `M${uDalam} ${h - t}Q${(uDalam + uLuar) / 2} ${h - t + 7} ${uLuar - mekar} ${h - t - 4}L${uLuar + mekar} ${h - 4}Q${(uDalam + uLuar) / 2} ${h + 7} ${uDalam} ${h}Z`;
  const st = (setrip ? [0.36, 0.64] : []).map((k) => `<path d="M${uDalam + 1} ${n(h - t * k)}Q${(uDalam + uLuar) / 2} ${n(h - t * k + 7)} ${uLuar - 1} ${n(h - t * k - 4)}" stroke="${setrip}" stroke-width="3.2" fill="none"/>`).join('');
  return `${bidang(d, warna, c)}<path d="${s}" stroke="${ubah(warna, -0.25)}" stroke-width=".9" opacity=".7"/>${st}`;
};

/** Tenun tweed: pola benang silang; `tw` dipakai lagi oleh saku. */
const tenun = (hex, x = 20, w = 240) => { const g = hex === '#514c5a'; return `<pattern id="tw" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><path d="M0 2.200H5M4.500 6.700H9" stroke="${ubah(hex, g ? 0.32 : 0.7)}" stroke-width="1.700"/><path d="M2.200 4V9M6.800 0V5" stroke="${ubah(hex, g ? 0.16 : -0.2)}" stroke-width="1.300"/><circle cx="7.300" cy="2.400" r="1" fill="${g ? '#e9a9bb' : '#e7b96a'}"/></pattern><rect x="${x}" y="330" width="${w}" height="640" fill="url(#tw)" opacity=".8"/>`; };
/** Tepi kepang dengan jumbai halus. */
const kepang = (p, w, c) => {
  const pj = p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  let j = '';
  for (const [x, y, nx, ny] of sebar(p, Math.round(pj / 3.4))) j += `M${n(x - nx * 6)} ${n(y - ny * 6)}L${n(x + nx * 6)} ${n(y + ny * 6)}`;
  const d = `M${p.map((q) => q.map(n).join(' ')).join('L')}`;
  return `<path d="${j}" stroke="${ubah(w, w === '#4b4552' ? 0.2 : -0.22)}" stroke-width="1.200" fill="none"/><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="8.400" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${w}" stroke-width="6" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${ubah(w, w === '#4b4552' ? 0.35 : -0.25)}" stroke-width="2" stroke-dasharray="2.600 2.200" stroke-linejoin="round"/>`;
};
const mutiara = (x, y, c, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="#fffaf2" stroke="${c.garis}" stroke-width="1"/><path d="M${n(x - r * 0.1)} ${n(y + r * 0.65)}A${r * 0.7} ${r * 0.7} 0 0 0 ${n(x + r * 0.65)} ${n(y - r * 0.1)}" stroke="#e3d3d8" stroke-width="1.200" fill="none"/><circle cx="${n(x - r * 0.35)}" cy="${n(y - r * 0.35)}" r="${n(r * 0.28)}" fill="#fff"/>`;
/** Bidang berbulu: tepi `p` jadi gelung-gelung kecil, isinya ikal halus. `gelap` = bagian yang teduh. */
const bulu = (p, k, c, id, gelap) => {
  const s = sebar([...p, p[0]], k);
  const luasP = p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0);
  const arah = luasP > 0 ? -1 : 1;
  let d = `M${n(s[0][0])} ${n(s[0][1])}`;
  for (let i = 0; i < k; i++) {
    const [a, b] = [s[i], s[i + 1]];
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]) * (0.56 + 0.05 * Math.sin(i * 2.4));
    d += `A${n(r)} ${n(r)} 0 0 ${arah > 0 ? 0 : 1} ${n(b[0])} ${n(b[1])}`;
  }
  const [xs, ys] = [p.map((q) => q[0]), p.map((q) => q[1])];
  let [ikal, kilau] = ['', ''];
  let i = 0;
  for (let y = Math.min(...ys) - 4; y < Math.max(...ys) + 8; y += 11) for (let x = Math.min(...xs) - 6 + (i % 2) * 7; x < Math.max(...xs) + 8; x += 14) {
    i += 1;
    const [X, Y] = [x + 4 * Math.sin(i * 1.7), y + 3 * Math.cos(i * 2.3)];
    if (i % 3) ikal += `M${n(X - 4)} ${n(Y)}q3.500 ${i % 2 ? 6 : 5} 8 ${i % 2 ? 0 : 1}`;
    else kilau += `M${n(X - 4)} ${n(Y)}q3.500 -5 8 0`;
  }
  return `<clipPath id="${id}"><path d="${d}Z"/></clipPath><path d="${d}Z" fill="${c.dasar}"/><g clip-path="url(#${id})">${gelap ? `<path d="${lewat([...gelap, gelap[0]])}Z" fill="${c.teduh}" opacity=".7"/>` : ''}<path d="${ikal}" stroke="${c.dalam}" stroke-width="1.500" fill="none" stroke-linecap="round" opacity=".6"/><path d="${kilau}" stroke="${c.terang}" stroke-width="2" fill="none" stroke-linecap="round"/></g><path d="${d}Z" fill="none" stroke="${c.garis}" stroke-width="1.500" stroke-linejoin="round"/>`;
};

const BUKA_LURUS = (h, a = 50) => [[36, 354], [44, 400], [a, 470], [a + 3, 560], [a + 5, h]];

/** Setiap luaran: ukuran, hiasan, dan warnanya (id COLORWAYS; pertama = bawaan). */
const LUARAN = {
  'jaket-denim': {
    warna: { 'biru-muda': '#8fb0d6', navy: '#41598a', hitam: '#4c4a55' },
    buat: (hex) => {
      const benang = '#f0cf8a';
      return {
        panjang: 668, longgar: 11, manset: 24, buka: BUKA_LURUS(668, 48),
        lenganHias: () => jahit('M116 392Q106 420 101 456', benang),
        isi: (c) => `<path d="M52 474Q82 482 112 474L112 480Q82 488 52 480Z" fill="${c.teduh}"/>${garis('M52 474Q82 481 110 473', c, 1.2)}${jahit('M52 470Q82 477 110 469', benang)}
${garis('M70 480Q74 560 78 646M94 480Q92 560 92 646', c, 1)}${jahit('M73 482Q77 560 81 646', benang, 0.9)}${jahit('M91 482Q89 560 89 646', benang, 0.9)}
<path d="M66 438h30v26l-15 9l-15 -9Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1.2"/><path d="M65 435h32v11l-16 7l-16 -7Z" fill="${c.terang}" stroke="${c.garis}" stroke-width="1.2" stroke-linejoin="round"/>${kancing(81, 447, '#d9b26a', c, 2.6)}`,
        depanHias: (c) => `${jahit('M58 404Q61 470 61 560L63 642', benang)}${bidang('M53 644Q80 653 106 641L107 664Q80 676 53 668Z', c.dasar, c)}${jahit('M56 649Q80 657 104 646', benang)}
${[424, 500, 552, 604].map((y) => kancing(55.5, y, '#d9b26a', c, 3.4)).join('')}${kancing(60, 658, '#d9b26a', c, 3.4)}
${bidang('M34 351Q52 356 72 366L92 400Q70 420 56 424Q44 392 34 351Z', c.dasar, c)}<path d="M37 356Q52 362 68 370L84 396Q72 404 62 408Q48 384 37 356Z" fill="${c.terang}" opacity=".45"/>${jahit('M39 362Q48 394 59 417Q72 412 86 399L69 371', benang)}`,
      };
    },
  },
  'kardigan-rajut': {
    warna: { kuning: '#f3dca4', pink: '#f3bccb', lavender: '#cbb9ea', mint: '#b3e0d0' },
    buat: (hex) => ({
      panjang: 884, longgar: 14, sela: 'M106 628L107.5 640L112.500 668L116.500 683L122 701', manset: 26, rib: true, buka: [[38, 356], [47, 410], [56, 500], [60, 620], [64, 760], [68, 884]],
      isi: (c, h) => {
        // Rajut kabel: deretan "V" kecil, dan dua saku tempel.
        let v = '';
        for (const u of [82, 104, 126]) for (let y = 400; y < h - 30; y += 9) v += `M${u - 4 + (y - 400) * 0.03} ${y}l4 5l4 -5`;
        return `<path d="${v}" fill="none" stroke="${c.dalam}" stroke-width="1.1" opacity=".45"/>${bidang('M84 742Q112 748 142 738L150 806Q118 816 87 811Z', c.dasar, c, 1.3)}<path d="M84 742Q112 748 142 738L143.500 751Q114 760 85 754Z" fill="${c.terang}" stroke="${c.garis}" stroke-width="1.1"/>`;
      },
      lenganHias: (c) => {
        let v = '';
        for (let i = 0; i < 40; i++) {
          const y = 410 + i * 9.4;
          const u = y < 600 ? 128 + (y - 410) * 0.06 : 139 + (y - 600) * 0.29;
          v += `M${n(u - 4)} ${n(y)}l4 5l4 -5`;
        }
        return `<path d="${v}" fill="none" stroke="${c.dalam}" stroke-width="1.1" opacity=".45"/>`;
      },
      depanHias: (c, h) => `${rusuk([[34, 352], [44, 408], [52, 500], [56, 620], [60, 760], [64, h + 1]], 15, c.terang, c)}${pinggangRib(h + 2, 78, 196, 20, c.terang, c, null, 4)}${[540, 610, 680, 750, 820].map((y) => kancing(61.5 + (y - 540) * 0.026, y, '#a9764c', c, 4)).join('')}`,
    }),
  },
  blazer: {
    warna: { merah: '#8d3440', hitam: '#4a4650', navy: '#3f4d78', pink: '#eab4c2' },
    buat: (hex) => ({
      panjang: 772, longgar: 11, manset: 0, pinggang: 99, buka: [[36, 354], [44, 400], [46, 470], [42, 548], [45, 620], [53, 700], [70, 772]],
      lenganHias: (c) => `${garis('M196 792Q208 798 226 790', c, 1)}${[774, 783].map((y, i) => kancing(196 + i * 3, y - 2, '#d9b26a', c, 2.6)).join('')}`,
      isi: (c) => `${garis('M84 470Q74 560 82 640Q86 700 92 768', c, 1)}<path d="M74 470h28l1 7h-29Z" fill="${c.dalam}" stroke="${c.garis}" stroke-width="1"/>${bidang('M76 664Q100 670 124 660L126 675Q100 685 77 679Z', c.dasar, c, 1.2)}`,
      depanHias: (c) => `${bidang('M33 350Q52 354 74 366L90 404L77 412L92 424Q74 500 44 556Q41 470 33 350Z', c.dasar, c)}<path d="M37 357Q43 460 47 540Q70 486 85 427L70 416L82 402L69 372Q52 362 37 357Z" fill="${c.terang}" opacity=".42"/>${garis('M77 412Q56 405 42 402', c, 1.2)}
${kancing(51, 582, '#d9b26a', c, 4.4)}${kancing(53, 622, '#d9b26a', c, 4.4)}`,
    }),
  },
  varsity: {
    warna: { navy: '#3f5388', merah: '#96323f', hitam: '#4a4852', mint: '#7fc4ae' },
    buat: (hex) => ({
      panjang: 690, longgar: 15, sela: 'M112 664L113.500 674L115.500 686', manset: 24, rib: true, trim: hex, setrip: [0.34, 0.66], warnaSetrip: '#fbf3e2', lenganWarna: '#f6eddc', buka: BUKA_LURUS(690, 48),
      isi: (c) => `${bidang('M74 590L98 626L92 631L68 596Z', c.terang, c, 1.1)}`,
      depanHias: (c) => `${rusuk([[33, 350], [42, 396], [47, 440]], 13, c.dasar, c, 6)}<path d="M39.500 352Q48 398 53.500 440" stroke="#fbf3e2" stroke-width="3" fill="none"/>${garis('M61 440Q63 540 65 664', c, 1.1)}${[456, 504, 552, 600, 648].map((y) => kancing(56 + (y - 456) * 0.012, y, '#fbf3e2', c, 4)).join('')}${pinggangRib(692, 53, 110, 28, c.dasar, c, '#fbf3e2')}`,
      // Huruf E untuk Eli, hanya di satu sisi.
      sekali: (c) => `<g transform="translate(${AX} 0)"><path d="M69 442h23v8h-14v6h12v8h-12v7h15v8h-24Z" fill="#fbf3e2" stroke="#d9a441" stroke-width="1.8" stroke-linejoin="round"/></g>`,
    }),
  },
  hoodie: {
    warna: { lavender: '#b9a9dc', pink: '#f0b3c4', 'biru-muda': '#a9c8ea', hitam: '#55525d' },
    buat: (hex) => ({
      panjang: 712, longgar: 17, manset: 26, rib: true, buka: BUKA_LURUS(712, 48),
      isi: (c) => `${bidang('M60 600Q82 602 96 612L112 660Q112 676 104 684L60 684Z', c.dasar, c, 1.3)}<path d="M62 676h46v8h-46Z" fill="${c.teduh}"/>${jahit('M64 606Q82 608 92 616L107 660', c.garis, 0.5)}`,
      depanHias: (c, h) => `<path d="M46 404Q51 470 52.500 560L55 ${h - 2}" stroke="#e9e4ec" stroke-width="5" fill="none"/><path d="M46 404Q51 470 52.500 560L55 ${h - 2}" stroke="${c.garis}" stroke-width="5" stroke-dasharray="1.200 2.600" fill="none" opacity=".55"/>${pinggangRib(h + 2, 56, 114, 26, c.dasar, c)}
${bidang('M30 344Q56 340 88 356Q112 368 118 384Q104 404 82 416Q62 426 47 432Q36 394 30 344Z', c.dasar, c)}<path d="M36 352Q44 392 51 424Q56 392 78 372Q58 356 36 352Z" fill="${c.dalam}"/><path d="M96 366Q90 392 64 414Q84 408 108 388Q106 376 96 366Z" fill="${c.teduh}"/>${garis('M78 372Q57 391 51 424M94 364Q88 390 66 412', c, 1.1)}
<path d="M58 416Q62 452 58 492" stroke="${c.garis}" stroke-width="4.6" fill="none" stroke-linecap="round"/><path d="M58 416Q62 452 58 492" stroke="#fbf6ee" stroke-width="2.800" fill="none" stroke-linecap="round"/><path d="M58 486v10" stroke="#d9b26a" stroke-width="4.600" stroke-linecap="round"/>`,
    }),
  },
  'jas-hujan': {
    warna: { kuning: '#f4cb52', 'biru-muda': '#8fc3ea', pink: '#f2a6b9' },
    buat: (hex) => ({
      panjang: 846, longgar: 18, sela: 'M120 696L124 710L129.500 725', manset: 20, buka: [[36, 354], [46, 410], [54, 500], [57, 620], [60, 740], [63, 846]],
      isi: (c, h) => `<path d="M74 430Q80 620 86 ${h}L96 ${h}Q88 620 80 430Z" fill="#fff" opacity=".42"/>${bidang('M80 700Q106 706 134 696L140 772Q110 784 83 778Z', c.dasar, c, 1.3)}${bidang('M78 696Q106 702 136 691L138 712Q108 724 80 718Z', c.terang, c, 1.2)}${kancing(108, 711, '#fffaf0', c, 3)}<path d="M50 ${h - 12}Q120 ${h - 2} 192 ${h - 18}" stroke="${c.garis}" stroke-width="1" fill="none" opacity=".6"/>`,
      lenganHias: () => '<path d="M142 420Q150 500 162 580L170 580Q158 500 151 424Z" fill="#fff" opacity=".45"/><path d="M190 684Q200 720 208 762L213 760Q207 720 198 682Z" fill="#fff" opacity=".45"/>',
      depanHias: (c, h) => `${garis(`M66 430Q71 620 77 ${h}`, c, 1.1)}${[470, 548, 626, 704, 782].map((y) => kancing(61 + (y - 470) * 0.024, y, '#fffaf0', c, 4.4)).join('')}
${bidang('M30 344Q58 340 90 357Q114 369 121 386Q106 410 82 422Q62 432 48 440Q36 396 30 344Z', c.dasar, c)}<path d="M36 352Q44 394 52 430Q58 396 80 374Q58 357 36 352Z" fill="${c.dalam}"/><path d="M98 367Q92 394 64 420Q88 412 111 390Q108 377 98 367Z" fill="${c.teduh}"/>${garis('M80 374Q58 393 52 430M96 365Q90 392 66 418', c, 1.1)}<path d="M84 364Q80 380 66 396" stroke="#fff" stroke-width="3" opacity=".6" fill="none" stroke-linecap="round"/>`,
    }),
  },
  // Jaket motor: kelepak miring, ritsleting perak, sabuk di keliman.
  'jaket-kulit': {
    warna: { hitam: '#4a4551', cokelat: '#8a5a40', navy: '#435384', putih: '#f6efe4' },
    buat: (hex) => {
      const perak = '#d9d6de';
      const zip = (d, w = 4.6) => `<path d="${d}" stroke="${ubah(hex, -0.74)}" stroke-width="${w + 1.6}" fill="none"/><path d="${d}" stroke="${perak}" stroke-width="${w}" fill="none"/><path d="${d}" stroke="${ubah(hex, -0.74)}" stroke-width="${w}" stroke-dasharray="1.200 2.400" fill="none" opacity=".6"/>`;
      return {
        panjang: 656, longgar: 11, manset: 0, buka: [[36, 354], [44, 400], [46, 470], [44, 560], [46, 656]],
        isi: (c) => `<path d="M88 430Q82 520 90 600" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".2"/>${garis('M72 478Q70 560 76 624', c, 1)}${zip('M66 566L98 548', 3.6)}<path d="M97 549l7 9" stroke="${perak}" stroke-width="3" stroke-linecap="round"/>`,
        lenganHias: (c) => `<path d="M140 430Q150 500 162 580" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".22"/><path d="M196 684Q206 724 212 758" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".22"/>${garis('M150 592Q136 604 114 606M156 606Q142 620 118 622M164 620Q148 636 124 638', c, 1.100)}${zip('M178 722Q188 760 200 796', 3.4)}`,
        depanHias: (c) => `${zip('M47 548Q44 600 48 654')}${bidang('M45 630Q78 640 108 628L110 654Q78 668 46 658Z', c.dasar, c, 1.500)}${bidang('M80 626L98 623V661L80 664Z', perak, c, 1.300)}<path d="M85 634L93 632.500V652L85 653.500Z" fill="${c.dasar}" stroke="${c.garis}" stroke-width="1"/>
${bidang('M38 372Q60 378 84 396L104 446L76 470Q60 512 45 552Q44 460 38 372Z', c.terang, c)}${jahit('M46 386Q64 392 79 404L95 442L70 463Q58 498 50 524', c.garis, 0.6)}${kancing(91, 440, perak, c, 3.800)}${kancing(52, 520, perak, c, 3.400)}
${bidang('M30 344Q58 340 88 356Q106 366 112 382Q98 400 80 408Q58 396 40 388Q32 368 30 344Z', c.dasar, c)}<path d="M36 351Q42 372 47 384Q54 370 72 363Q54 354 36 351Z" fill="${c.dalam}"/>${kancing(82, 397, perak, c, 3.400)}${garis('M74 363Q56 371 47 386', c, 1.1)}${bidang('M92 372Q114 372 134 390L128 400Q110 390 90 388Z', c.terang, c, 1.300)}${kancing(98, 380, perak, c, 2.800)}`,
      };
    },
  },
  // Rajut tipis pendek, rimpel di sepanjang bukaan, keliman, dan ujung lengan.
  'trench-coat': {
    warna: { asli: '#dcc3a0', 'biru-muda': '#a9c4de', pink: '#edb6bf', hitam: '#4d4854' },
    buat: (hex) => ({
      panjang: 1010, lebar: true, longgar: 15, sela: 'M116 690L122 712L130 730', manset: 0, buka: [[36, 354], [46, 410], [50, 470], [46, 560], [46, 640], [56, 800], [68, 1010]],
      isi: (c, h) => `<path d="${lipat(130, 700, 124, 850, 146, h, 14)}${lipat(98, 700, 96, 860, 108, h, 10)}" fill="${c.teduh}"/>${jahit(`M62 ${h - 14}Q150 ${h - 4} 250 ${h - 20}`, c.garis, 0.6)}${jahit('M60 480Q54 560 55 640Q64 800 76 1008', c.garis, 0.5)}`,
      lenganHias: (c) => `${bidang('M120 742Q160 744 222 716L226 738Q170 768 126 764Z', c.terang, c, 1.3)}${bidang('M178 733L198 726L203 748L184 755Z', '#e3bd6c', c, 1.2)}<path d="M184 737L194 733.500L197 746L188 749Z" fill="${c.terang}" stroke="${c.garis}" stroke-width=".9"/>`,
      depanHias: (c) => `${bidang('M60 424Q92 404 116 392Q112 430 107 470Q108 492 106 506Q80 510 56 498Z', c.dasar, c, 1.3)}${jahit('M60 492Q82 503 102 500', c.garis, 0.6)}
${[[536, 72], [580, 73], [724, 78], [776, 83]].map(([y, u]) => kancing(u, y, ubah(hex, -0.5), c, 5.6)).join('')}
${bidang('M112 706Q132 710 158 696L164 712Q138 728 114 722Z', c.terang, c, 1.3)}${kancing(138, 713, ubah(hex, -0.5), c, 3.2)}
${bidang('M45 634Q76 646 108 632L111 658Q78 674 46 662Z', c.terang, c, 1.500)}${jahit('M49 640Q78 651 107 638M49 657Q78 668 109 653', c.garis, 0.55)}${bidang('M86 634L98 631V666L86 668Z', c.dasar, c, 1.2)}
${bidang('M50 654Q60 720 52 790Q60 800 72 796Q80 720 68 658Z', c.terang, c, 1.4)}${jahit('M57 664Q65 724 59 788', c.garis, 0.5)}${bidang('M42 640L66 638L70 666L44 668Z', c.terang, c, 1.4)}
${bidang('M94 372Q118 372 140 394L134 406Q112 392 92 390Z', c.terang, c, 1.3)}${kancing(102, 381, ubah(hex, -0.5), c, 3)}
${bidang('M42 390Q56 398 78 392L104 428L84 436L92 446Q74 500 48 552Q50 470 42 390Z', c.terang, c)}${jahit('M50 402Q66 404 76 400L94 426L77 433L84 446Q70 488 54 524', c.garis, 0.55)}
${bidang('M30 344Q58 340 88 356Q108 367 114 384Q98 402 78 414Q58 402 42 394Q32 370 30 344Z', c.dasar, c)}<path d="M36 351Q42 374 48 388Q54 372 72 364Q54 354 36 351Z" fill="${c.dalam}"/>${jahit('M52 392Q66 398 78 406Q94 396 106 384', c.garis, 0.55)}${garis('M74 364Q56 372 48 390', c, 1.1)}`,
    }),
  },
  'kardigan-rimpel': {
    warna: { pink: '#f7bfd0', putih: '#fbf3ea', lavender: '#cdbdf0', 'biru-muda': '#b9d8f4', kuning: '#f8e2a4' },
    buat: (hex) => {
      const r = { ...cat(ubah(hex, 0.45)), garis: ubah(hex, -0.74) };
      return {
        panjang: 646, longgar: 13, manset: 13, trim: ubah(hex, 0.45), buka: [[42, 358], [50, 410], [57, 470], [62, 550], [68, 646]],
        isi: (c) => { let g = ''; for (let u = 60; u < 130; u += 7) g += `M${u} 380V660`; return `<path d="${g}" stroke="${c.teduh}" stroke-width="1.3" fill="none" opacity=".8"/>${[[78, 446, 1.15, 8], [84, 468, 0.72, 40]].map(([x, y, k, a]) => bunga(x, y, k, a, r.dasar)).join('')}`; },
        lenganHias: (c) => { let g = ''; for (let i = 0; i < 5; i++) g += lewat([[108 + i * 8, 384], [112 + i * 9, 520], [124 + i * 10, 620], [160 + i * 10, 700], [196 + i * 7, 810]]); return `<path d="${g}" stroke="${c.teduh}" stroke-width="1.3" fill="none" opacity=".8"/>`; },
        ujungLengan: (c, a, b) => rimpel([[a[0] + 1, a[1] - 1], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4], [b[0] - 1, b[1] - 1]], -18, 5, r, { mekar: 5 }),
        depanHias: (c) => `${rimpel([[107, 642], [88, 647], [68, 646]], -17, 5, r)}${rimpel([[42, 356], [50, 410], [57, 470], [62, 550], [68, 648]], 15, 17, r)}<path d="M43 358Q55 430 62 550L68 647" stroke="${c.garis}" stroke-width="1.2" fill="none"/>`,
        sekali: (c) => `<path d="M${AX - 50} 470Q${AX} 482 ${AX + 50} 470" stroke="${c.garis}" stroke-width="4" fill="none"/><path d="M${AX - 50} 470Q${AX} 482 ${AX + 50} 470" stroke="${r.dasar}" stroke-width="2" fill="none"/>${pita(AX, 477, 0.66, ubah(hex, -0.12), c.garis)}`,
      };
    },
  },
  // Renda tembus pandang: motif bunga di atas kain tipis, tepinya bergelombang.
  'bolero-renda': {
    warna: { putih: '#fffaf4', hitam: '#4b4552', pink: '#f9cfdc' },
    buat: (hex) => {
      const gelap = hex === '#4b4552';
      const benang = gelap ? '#8d8398' : ubah(hex, -0.2);
      const r = { ...cat(hex), garis: ubah(hex, -0.6) };
      const kembang = (T) => T.map(([x, y, k, a]) => bunga(x, y, k, a, gelap ? '#6a6274' : '#ffffff', benang)).join('');
      return {
        panjang: 548, longgar: 9, manset: 0, tembus: 0.74, buka: [[44, 360], [56, 410], [68, 460], [80, 506], [92, 548]],
        isi: () => kembang([[66, 382, 0.9, 0], [88, 404, 1.1, 30], [72, 428, 0.7, 10], [98, 446, 0.9, 50], [86, 476, 1, 20], [104, 506, 0.9, 0], [94, 530, 0.7, 40]]),
        lenganHias: () => kembang([[126, 408, 1, 10], [140, 440, 0.8, 40], [112, 448, 0.9, 0], [136, 480, 1.1, 25], [114, 504, 0.8, 60], [146, 522, 0.8, 5], [128, 552, 1.1, 30], [156, 576, 0.8, 50], [134, 604, 0.8, 12], [162, 626, 1.1, 0], [142, 652, 0.8, 35], [178, 668, 0.9, 20], [160, 696, 1, 48], [196, 706, 0.9, 10], [178, 738, 1.1, 30], [208, 756, 0.8, 0], [192, 784, 0.9, 40]]),
        ujungLengan: (c, a, b) => rimpel([[a[0] + 1, a[1] - 2], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 3], [b[0] - 1, b[1] - 2]], -14, 6, r, { renda: benang, mekar: 4 }),
        depanHias: () => `${rimpel([[106, 544], [99, 549], [92, 549]], -11, 2, r, { renda: benang })}${rimpel([[44, 358], [56, 410], [68, 460], [80, 506], [92, 549]], 12, 14, r, { renda: benang })}`,
      };
    },
  },
  // Pasangan Rok Pelaut: kerah lebar bergaris, dua baris kancing, pita di dada.
  'jaket-pelaut': {
    warna: { navy: ['#46588f', '#fffaf0', '#d9566b'], pink: ['#f3a9bd', '#fffafa', '#5a6cae'], putih: ['#fbf6ee', '#46588f', '#d9566b'] },
    buat: ([hex, strip, simpul]) => ({
      hex, panjang: 634, longgar: 13, manset: 30, trim: strip === '#46588f' ? strip : hex, setrip: [0.34, 0.66], warnaSetrip: strip === '#46588f' ? '#fffaf0' : strip,
      buka: [[36, 354], [40, 400], [34, 452], [30, 540], [40, 634]],
      isi: (c) => `${garis('M84 470Q76 550 84 632', c, 1)}${bidang('M66 584Q86 590 104 582L105 596Q86 604 67 598Z', c.dasar, c, 1.2)}<path d="M28 622Q80 632 112 618" stroke="${strip}" stroke-width="3" fill="none"/>`,
      depanHias: (c) => { const k = cat(strip === '#46588f' ? strip : hex); const g = strip === '#46588f' ? '#fffaf0' : strip; return `${[500, 536, 572].map((y) => kancing(44, y, '#d9b26a', c, 4.2)).join('')}
${bidang('M34 350Q62 352 92 366Q116 378 124 394L114 446Q78 456 58 452Q44 404 34 350Z', k.dasar, c)}<path d="M40 354Q64 356 90 370Q110 380 116 394L107 438Q80 446 63 443" stroke="${g}" stroke-width="3" fill="none"/><path d="M44 366Q50 400 59 432" stroke="${k.dalam}" stroke-width="3" fill="none" opacity=".5"/>`; },
      sekali: (c) => `<path d="M${AX - 58} 450Q${AX} 470 ${AX + 58} 450L${AX + 50} 440Q${AX} 458 ${AX - 50} 440Z" fill="${simpul}" stroke="${c.garis}" stroke-width="1.4" stroke-linejoin="round"/>${pita(AX, 458, 1.02, simpul, c.garis)}`,
    }),
  },
  // Tweed pendek tanpa kerah: tenun bertitik, tepi kepang berjumbai, kancing mutiara.
  'jaket-tweed': {
    warna: { pink: ['#f6c3d0', '#fffaf4'], putih: ['#f8efe2', '#4b4552'], 'biru-muda': ['#bcd7f0', '#fffaf4'], hitam: ['#514c5a', '#fff6ea'] },
    buat: ([hex, tepi]) => ({
      hex, panjang: 628, longgar: 12, manset: 0, buka: [[44, 360], [44, 410], [38, 470], [37, 550], [38, 628]],
      isi: (c) => `${tenun(hex)}${[[464, 'Q86 472 108 463'], [560, 'Q84 570 108 559']].map(([y, q]) => `${bidang(`M62 ${y}${q}L108 ${y + 40}Q86 ${y + 48} 63 ${y + 42}Z`, c.dasar, c, 1.2)}<path d="M62 ${y}${q}L108 ${y + 40}Q86 ${y + 48} 63 ${y + 42}Z" fill="url(#tw)"/>${kepang([[62, y + 1], [86, y + 5], [107, y]], tepi, c)}${mutiara(85, y + 17, c, 3.6)}`).join('')}`,
      lenganHias: () => tenun(hex),
      ujungLengan: (c, a, b) => `${kepang([[a[0] + 1, a[1] - 3], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2], [b[0] - 1, b[1] - 3]], tepi, c)}${mutiara(a[0] - 8, a[1] - 15, c, 3)}${mutiara(a[0] - 11, a[1] - 26, c, 3)}`,
      depanHias: (c) => `${kepang([[107, 621], [74, 629], [39, 625]], tepi, c)}${kepang([[46, 362], [46, 410], [41, 470], [40, 550], [41, 626]], tepi, c)}${[440, 484, 528, 572, 612].map((y) => mutiara(51, y, c, 4.6)).join('')}`,
    }),
  },
  // Bulu pendek bergelung: tepinya awan kecil, kerahnya bundar besar.
  'jaket-bulu': {
    warna: { putih: '#fdf8f1', pink: '#f9ccd8', lavender: '#d6c8f2', hitam: '#57515f' },
    buat: (hex) => ({
      sisi: (c, k) => {
        const L = LENGAN_LUAR.map(([u, y], i) => [u + (i ? 15 : 2), y - (i < 2 ? 5 : 0)]);
        const D = LENGAN_DALAM.map(([u, y], i) => [u - (i < 5 ? 9 : 2), y]);
        const badan = [[38, 356], [46, 410], [53, 470], [55, 560], [58, 642], [84, 648], [111, 640], [107, 560], [106, 480], [104, 430], [118, 384], [80, 362]];
        const kerah = [[32, 346], [62, 341], [98, 357], [128, 386], [122, 416], [96, 438], [66, 442], [50, 414]];
        const [a, b] = [L.at(-1), D[0]];
        const manset = [[a[0] - 8, a[1] - 34], [a[0] + 4, a[1] - 16], [a[0] + 3, a[1] + 4], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 9], [b[0] - 3, b[1] + 2], [b[0] - 13, b[1] - 18], [b[0] - 16, b[1] - 34], [(a[0] + b[0]) / 2 - 10, (a[1] + b[1]) / 2 - 27]];
        return `${bulu(badan, 44, c, `${k}b`, [[96, 380], [92, 650], [130, 650], [130, 380]])}${bulu([...L, ...D, [98, 410]], 74, c, `${k}l`, [...D.map(([u, y]) => [u - 12, y]), ...[...D].reverse().map(([u, y]) => [u + 15, y])])}${bulu(manset, 17, c, `${k}m`)}${bulu(kerah, 22, c, `${k}k`, [[50, 430], [96, 428], [124, 398], [140, 410], [100, 460], [60, 460]])}`;
      },
    }),
  },
  // Bomber longgar mengilap, rusuk di kerah, manset, dan keliman.
  bomber: {
    warna: { 'biru-muda': '#b7d6f3', pink: '#f6bccb', putih: '#f8f1e6', hitam: '#4d4955' },
    buat: (hex) => ({
      panjang: 676, longgar: 20, manset: 27, rib: true, sela: 'M112 648L113.500 660L115 672', buka: BUKA_LURUS(676, 47),
      isi: (c) => `<path d="${lipat(60, 636, 72, 600, 66, 560, 9)}${lipat(84, 640, 92, 604, 86, 570, -9)}${lipat(104, 636, 104, 600, 98, 580, 6)}" fill="${c.teduh}"/><path d="M66 420Q62 480 67 540L73 540Q69 480 74 422Z" fill="#fff" opacity=".32"/>${bidang('M76 566L101 600L95 606L70 573Z', c.terang, c, 1.1)}`,
      lenganHias: (c) => `<path d="M146 426Q155 500 168 572L176 572Q164 500 154 430Z" fill="#fff" opacity=".32"/>${bidang('M141 470L160 466L164 504L146 508Z', c.dasar, c, 1.1)}<path d="M144.500 477L161 473.500" stroke="#d9c9a0" stroke-width="2.600"/>`,
      depanHias: (c, h) => `<path d="M44 400Q50 470 51.500 560L54 ${h - 26}" stroke="#efe9ee" stroke-width="5" fill="none"/><path d="M44 400Q50 470 51.500 560L54 ${h - 26}" stroke="${c.garis}" stroke-width="5" stroke-dasharray="1.200 2.600" fill="none" opacity=".55"/>${rusuk([[32, 350], [40, 390], [46, 428]], 15, c.dasar, c, 5)}${pinggangRib(h + 2, 54, 112, 28, c.dasar, c)}`,
      // Ranting aprikot kecil, hanya di satu sisi.
      sekali: () => `<g transform="translate(${AX} 0)"><path d="M60 480Q74 468 88 452" stroke="#8a6a58" stroke-width="2" fill="none" stroke-linecap="round"/>${bunga(62, 476, 1, 0, '#fff3ee')}${bunga(76, 466, 1.25, 30, '#fff3ee')}${bunga(88, 451, 0.8, 50, '#fff3ee')}</g>`,
    }),
  },
};

export { AX, bidang, bulu, cat, garis, jahit, kancing, kepang, lengan, lewat, lipat, mutiara, n, tenun, ubah };

// Dijalankan langsung: tulis luarannya. Diimpor (atasan.mjs): hanya alat gambarnya.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
mkdirSync(OUT, { recursive: true });
for (const [id, l] of Object.entries(LUARAN)) {
  Object.entries(l.warna).forEach(([w, hex], i) => {
    const j = l.buat(hex);
    const c = cat(j.hex || hex);
    const cl = j.lenganWarna ? { ...cat(j.lenganWarna), garis: ubah(j.lenganWarna, -0.74) } : c;
    // Garis di pangkal celah lengan dan badan, supaya latar tidak tembus setipis rambut.
    const sela = j.sela ? `<path d="${j.sela}" fill="none" stroke="${c.garis}" stroke-width="4" stroke-linecap="round"/>` : '';
    const sisi = (k) => (j.sisi ? j.sisi(c, k) : sela + depan(j, c, `${k}`) + lengan(j, cl, `${k}`));
    const tipis = (g) => (j.tembus ? g.replace(/(<path d="[^"]+" fill="[^"]+")(\/>)(?=<g clip-path)/g, `$1 opacity="${j.tembus}"$2`) : g);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3507" viewBox="0 0 1240 1753.5">
<!-- Dibuat oleh scripts/lemari-luaran/luaran.mjs; ubah di sana. -->
<g transform="translate(${AX} 0)">${tipis(sisi('a'))}</g><g transform="translate(${AX} 0) scale(-1 1)">${tipis(sisi('b'))}</g>${j.sekali ? j.sekali(c) : ''}
</svg>\n`;
    writeFileSync(resolve(OUT, `outer_${id}${i ? `-${w}` : ''}.svg`), svg);
  });
}
console.log(`${Object.values(LUARAN).reduce((a, l) => a + Object.keys(l.warna).length, 0)} berkas di ${OUT}`);
}
