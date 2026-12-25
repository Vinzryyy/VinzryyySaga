#!/usr/bin/env node
/**
 * Rok lipit yang digambar Armeniaca sebagai vektor:
 *
 *   node scripts/lemari-luaran/rok.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Semua rok memakai bentuk dan lipatan yang sama (titik(t, v): t dari sisi ke
 * sisi, v dari pinggang ke keliman); yang beda kain dan hiasannya. Piksel
 * base_body di web (1240 × 1754), `u` dihitung dari sumbu tubuh.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AX, cat, garis, kepang, lewat, mutiara, n, tenun, ubah } from './luaran.mjs';
import { bunga, pita } from './hiasan.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const LEBAR = [[684, 110], [700, 117], [733, 137], [764, 156], [795, 173], [826, 188], [856, 200], [887, 208], [940, 215]];
const lebar = (y) => {
  if (y >= LEBAR.at(-1)[0]) return LEBAR.at(-1)[1];
  const i = Math.max(1, LEBAR.findIndex(([b]) => y <= b));
  const [a, b] = [LEBAR[i - 1], LEBAR[i]];
  return a[1] + ((b[1] - a[1]) * Math.min(b[0] - a[0], y - a[0])) / (b[0] - a[0]);
};
const [ATAS, BAWAH, LIPIT] = [685, 936, 12];
/** Titik di kain: pinggang melengkung ke bawah di tengah, keliman sedikit. */
const titik = (t, v) => {
  const y = ATAS + (BAWAH - ATAS) * v;
  return [t * lebar(y), y + (1 - t * t) * (15 - 5 * v)];
};
const datar = (v, a = -1, b = 1, k = 24) => Array.from({ length: k + 1 }, (_, i) => titik(a + ((b - a) * i) / k, v));
const tegak = (t, a = 0, b = 1) => Array.from({ length: 9 }, (_, i) => titik(t, a + ((b - a) * i) / 8));
const luas = (t1, t2, v1, v2) => `${lewat(datar(v1, t1, t2, 4))}${lewat(tegak(t2, v1, v2), 'L')}${lewat(datar(v2, t1, t2, 4).reverse(), 'L')}${lewat(tegak(t1, v1, v2).reverse(), 'L')}Z`;
/** Tepi lipatan ke-i: lebih rapat di samping, seperti kain yang berputar ke belakang. */
const tepi = (i) => Math.sin((-1 + (2 * i) / LIPIT) * 1.32) / Math.sin(1.32);

const rok = (hex, { kain = () => '', keliman = () => '', hias = () => '' }) => {
  const c = cat(hex);
  // Keliman bergerigi halus: tiap lipatan turun sedikit di sisi kirinya.
  const bawah = [];
  for (let i = LIPIT; i > 0; i--) {
    const [a, b] = [titik(tepi(i), 1), titik(tepi(i - 1), 1)];
    bawah.push(`L${n(a[0])} ${n(a[1] - 2.5)}L${n(b[0])} ${n(b[1] + 2.5)}`);
  }
  const bentuk = `${lewat(datar(0))}${lewat(tegak(1), 'L')}${bawah.join('')}${lewat(tegak(-1).reverse(), 'L')}Z`;
  let bayang = '';
  let terang = '';
  let lipatan = '';
  for (let i = 0; i < LIPIT; i++) {
    const [a, b] = [tepi(i), tepi(i + 1)];
    const w = b - a;
    bayang += `M${titik(b, 0.16).map(n).join(' ')}${lewat(tegak(b, 0.16, 1.02), 'L')}${lewat(tegak(b - w * 0.34, 0.5, 1.02).reverse(), 'L')}Z`;
    terang += luas(a + w * 0.1, a + w * 0.24, 0.3, 1.02);
    if (i) lipatan += lewat(tegak(a, 0.12, 1));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3507" viewBox="0 0 1240 1753.5">
<!-- Dibuat oleh scripts/lemari-luaran/rok.mjs; ubah di sana. -->
<g transform="translate(${AX} 0)">${keliman(c, 'bawah')}<clipPath id="r"><path d="${bentuk}"/></clipPath><path d="${bentuk}" fill="${c.dasar}"/><g clip-path="url(#r)">${kain(c)}
<path d="${terang}" fill="#fff" opacity=".2"/><path d="${bayang}" fill="${c.dalam}" opacity=".5"/><path d="${luas(-1, -0.93, 0, 1.03)}${luas(0.93, 1, 0, 1.03)}" fill="${c.dalam}" opacity=".45"/>${keliman(c, 'atas')}
<path d="${luas(-1.05, 1.05, -0.05, 0.075)}" fill="${c.dasar}"/><path d="${lewat(datar(0.085))}" stroke="${c.dalam}" stroke-width="5" fill="none" opacity=".6"/></g>
${garis(lipatan, c, 1.05)}${garis(lewat(datar(0.075)), c, 1.2)}<path d="${bentuk}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>${hias(c)}</g>
</svg>\n`;
};

const jalur = (v, w, warna, o = 1) => `<path d="${lewat(datar(v, -1.05, 1.05))}" stroke="${warna}" stroke-width="${w}" fill="none" opacity="${o}"/>`;
/** Renda di bawah keliman: deret setengah lingkaran, digambar di belakang roknya. */
const renda = (c, warna) => {
  let d = `M${titik(-0.995, 0.95).map(n).join(' ')}`;
  const k = 26;
  for (let i = 0; i <= k; i++) {
    const [x, y] = titik(-0.995 + (1.99 * i) / k, 1);
    d += i ? `Q${n(x - 8)} ${n(y + 21)} ${n(x)} ${n(y + 9)}` : `L${n(x)} ${n(y + 9)}`;
  }
  let lubang = '';
  for (let i = 0; i < k; i++) { const [x, y] = titik(-0.995 + (1.99 * (i + 0.5)) / k, 1); lubang += `<circle cx="${n(x)}" cy="${n(y + 9.5)}" r="1.5" fill="${c.teduh}"/>`; }
  return `<path d="${d}L${titik(0.995, 0.95).map(n).join(' ')}Z" fill="${warna}" stroke="${c.garis}" stroke-width="1.2" stroke-linejoin="round"/>${lubang}`;
};

/** Rok A lurus tanpa lipatan, pasangan Jaket Tweed. */
const rokTweed = ([hex, w]) => {
  const c = cat(hex);
  const H = 0.84;
  const d = `${lewat(datar(0))}${lewat(tegak(1, 0, H), 'L')}${lewat(datar(H).reverse(), 'L')}${lewat(tegak(-1, 0, H).reverse(), 'L')}Z`;
  const jalan = (v, a, b, k = 14) => datar(v, a, b, k);
  const saku = [-1, 1].map((s) => { const p = jalan(0.27, s * 0.34, s * 0.74, 6); const t = `${lewat(p)}L${titik(s * 0.7, 0.37).map(n).join(' ')}${lewat(jalan(0.38, s * 0.7, s * 0.36, 6), 'L')}Z`; return `<path d="${t}" fill="${c.dasar}"/><path d="${t}" fill="url(#tw)" stroke="${c.garis}" stroke-width="1.200"/>${kepang(p, w, c)}${mutiara(...titik(s * 0.53, 0.325), c, 3.6)}`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3507" viewBox="0 0 1240 1753.5">
<!-- Dibuat oleh scripts/lemari-luaran/rok.mjs; ubah di sana. -->
<g transform="translate(${AX} 0)"><clipPath id="r"><path d="${d}"/></clipPath><path d="${d}" fill="${c.dasar}"/><g clip-path="url(#r)">${tenun(hex, -260, 520)}<path d="${luas(-1.02, -0.86, -0.02, 1)}${luas(0.86, 1.02, -0.02, 1)}" fill="${c.dalam}" opacity=".4"/><path d="${luas(-0.5, -0.4, 0.45, 1)}${luas(0.42, 0.54, 0.45, 1)}" fill="${c.dalam}" opacity=".18"/></g><path d="${d}" fill="none" stroke="${c.garis}" stroke-width="1.700" stroke-linejoin="round"/>${saku}${garis(lewat(tegak(0, 0.09, H)), c, 1.1)}${kepang(jalan(0.055, -0.99, 0.99, 20), w, c)}${kepang(jalan(H - 0.015, -0.99, 0.99, 24), w, c)}${[0.17, 0.31, 0.45, 0.59].map((v) => { const [x, y] = titik(0, v); return mutiara(x, y, c, 4.4); }).join('')}</g>
</svg>\n`;
};

const ROK = {
  'rok-tweed': { warna: { pink: ['#f6c3d0', '#fffaf4'], putih: ['#f8efe2', '#4b4552'], 'biru-muda': ['#bcd7f0', '#fffaf4'], hitam: ['#514c5a', '#fff6ea'] }, buat: rokTweed },
  // Kotak-kotak dengan renda dan pita kecil di pinggang.
  'rok-kotak': {
    warna: { pink: ['#f6b6c8', '#e8839f'], lavender: ['#cfbff0', '#9b80d2'], 'biru-muda': ['#b5d6f4', '#719fda'] },
    buat: ([hex, tua]) => rok(hex, {
      kain: () => {
        let g = '';
        for (const v of [0.2, 0.42, 0.64, 0.86]) g += `${jalur(v, 15, tua, 0.34)}${jalur(v + 0.055, 2.2, '#ffffff', 0.85)}`;
        for (let i = 0; i < LIPIT; i++) {
          const [a, b] = [tepi(i), tepi(i + 1)];
          const m = a + (b - a) * 0.42;
          g += `<path d="${luas(m - (b - a) * 0.17, m + (b - a) * 0.17, 0, 1.03)}" fill="${tua}" opacity=".3"/><path d="${lewat(tegak(a + (b - a) * 0.72, 0, 1.03))}" stroke="#fff" stroke-width="1.8" fill="none" opacity=".75"/>`;
        }
        return g;
      },
      keliman: (c, di) => (di === 'bawah' ? renda(c, '#fffaf6') : ''),
      hias: (c) => pita(-72, 711, 0.56, tua, c.garis),
    }),
  },
  // Pasangan Atasan Pelaut: dua garis di keliman, jangkar kecil di sudutnya.
  'rok-pelaut': {
    warna: { navy: ['#46588f', '#fffaf0'], pink: ['#f3a9bd', '#fffafa'], lavender: ['#b7a4e2', '#fffaff'] },
    buat: ([hex, strip]) => rok(hex, {
      keliman: (c, di) => (di === 'atas' ? `${jalur(0.83, 6.5, strip)}${jalur(0.9, 3.2, strip)}` : ''),
      hias: (c) => {
        const [x, y] = titik(0.62, 0.66);
        return `<g transform="translate(${n(x)} ${n(y)}) rotate(-8) scale(1.25)" fill="none" stroke="${strip}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="0" cy="-9" r="2.6"/><path d="M0 -6.4V9M-5 -2.5H5M-9 3Q-7.5 9 0 9.5Q7.5 9 9 3"/></g>`;
      },
    }),
  },
  // Pasangan Atasan Cheongsam: ranting bunga aprikot di keliman.
  'rok-aprikot': {
    warna: { pink: ['#f4b3c3', '#fff3ee'], mint: ['#a8dccb', '#fff6ee'], merah: ['#b04452', '#f6d59a'] },
    buat: ([hex, benang]) => rok(hex, {
      keliman: (c, di) => {
        if (di === 'bawah') return renda(c, '#fffaf4');
        const T = [[-0.86, 0.8, 1], [-0.62, 0.71, 1.25], [-0.36, 0.83, 0.95], [-0.1, 0.74, 1.2], [0.16, 0.84, 1], [0.4, 0.72, 1.3], [0.66, 0.82, 1], [0.86, 0.74, 1.05]];
        const p = T.map(([t, v]) => titik(t, v));
        return `<path d="${lewat(p)}" stroke="${ubah(hex, -0.35)}" stroke-width="2.2" fill="none"/>${jalur(0.95, 2.6, benang)}${p.map(([x, y], i) => bunga(x, y, T[i][2] * 1.05, i * 25, benang)).join('')}`;
      },
    }),
  },
};

mkdirSync(OUT, { recursive: true });
for (const [id, { warna, buat }] of Object.entries(ROK)) Object.entries(warna).forEach(([w, isi], i) => writeFileSync(resolve(OUT, `bottom_${id}${i ? `-${w}` : ''}.svg`), buat(isi)));
console.log(`${Object.keys(ROK).length} rok di ${OUT}`);
