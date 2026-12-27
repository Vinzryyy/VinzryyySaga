/**
 * Tulisan penanda momen (Tahap 4): digambar ke kanvas dari data linimasa,
 * lalu ditempel sebagai lapisan tinta transparan di atas kertas/papan model
 * Blender (scripts/blender/penanda.py). Hanya teks dan ornamen; judul dan
 * tanggal diambil apa adanya dari ELI_TIMELINE, tidak ada kata karangan.
 *
 *   POSTER: kertas washi kōsatsu (rilisan/program), 0,3 × 0,34.
 *   JADWAL: papan jadwal putih berpita gelap, 0,42 × 0,32.
 */
import * as THREE from 'three';

export const POSTER = { c: [-0.06, 0.5, 0.0215], w: 0.3, h: 0.34 };
export const JADWAL = { c: [0, 0.56, 0.0198], w: 0.42, h: 0.32, band: 0.065 };

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';
const INK = '#2a2420';
const INK_SOFT = '#5e544a';
const VERMILION = '#a8382c';

export const fontsReady = (() => {
  if (typeof document === 'undefined' || !document.fonts) return Promise.resolve();
  return Promise.all([
    document.fonts.load(`600 40px ${SERIF}`),
    document.fonts.load(`italic 400 20px ${SERIF}`),
    document.fonts.load(`600 20px ${SANS}`),
  ]).catch(() => {});
})();

function tanggal(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { d, mon: BULAN[m - 1], y };
}

/** 'Senbatsu Pertama — "Rapsodi"' → { big: 'Rapsodi', small: 'Senbatsu Pertama' }. */
export function splitTitle(title) {
  const q = title.match(/["“]([^"”]+)["”]/);
  if (!q) return { big: title, small: '' };
  const small = title
    .replace(q[0], '')
    .replace(/\s*[—–-]\s*$/, '')
    .replace(/^\s*[—–-]\s*/, '')
    .trim();
  return { big: q[1], small };
}

function wrap(ctx, text, maxW) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width <= maxW || !cur) cur = t;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Ukuran huruf terbesar (≤ max) yang muat dalam `maxLines` baris. */
function fit(ctx, text, font, max, min, maxW, maxLines) {
  for (let s = max; s >= min; s -= 2) {
    ctx.font = font(s);
    const lines = wrap(ctx, text, maxW);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { s, lines };
  }
  ctx.font = font(min);
  return { s: min, lines: wrap(ctx, text, maxW).slice(0, maxLines) };
}

function seal(ctx, x, y, size, year) {
  // Cap merah persegi berisi tahun (dua baris, seperti hanko).
  ctx.save();
  ctx.fillStyle = VERMILION;
  ctx.globalAlpha = 0.86;
  ctx.fillRect(x - size / 2, y - size / 2, size, size);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f3e8d0';
  ctx.font = `600 ${Math.round(size * 0.36)}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const s = String(year);
  ctx.fillText(s.slice(0, 2), x, y - size * 0.2);
  ctx.fillText(s.slice(2), x, y + size * 0.22);
  ctx.restore();
}

function waves(ctx, x0, x1, y, r, color) {
  // Pita ombak seigaiha kecil.
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.75;
  for (let row = 0; row < 2; row++) {
    for (let x = x0 + (row ? r : 0); x <= x1; x += r * 2) {
      for (const k of [1, 0.62]) {
        ctx.beginPath();
        ctx.arc(x, y + row * r * 0.6, r * k, Math.PI, 0);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function drawPoster(m, accent) {
  const W = 320;
  const H = Math.round((W * POSTER.h) / POSTER.w);
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Bingkai ganda: garis merah luar, garis tinta tipis dalam.
  ctx.strokeStyle = VERMILION;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.globalAlpha = 1;
  const t = tanggal(m.entry.date);
  ctx.fillStyle = INK_SOFT;
  ctx.font = `600 15px ${SANS}`;
  ctx.fillText(`${t.d} ${t.mon.toUpperCase()} ${t.y}`.split('').join(String.fromCharCode(8202)), W / 2, 50);
  // ornamen: belah ketupat di antara dua garis
  ctx.strokeStyle = VERMILION;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 60, 66);
  ctx.lineTo(W / 2 - 10, 66);
  ctx.moveTo(W / 2 + 10, 66);
  ctx.lineTo(W / 2 + 60, 66);
  ctx.stroke();
  ctx.fillStyle = VERMILION;
  ctx.beginPath();
  ctx.moveTo(W / 2, 60);
  ctx.lineTo(W / 2 + 6, 66);
  ctx.lineTo(W / 2, 72);
  ctx.lineTo(W / 2 - 6, 66);
  ctx.fill();
  const { big, small } = splitTitle(m.entry.title);
  const B = fit(ctx, big, (s) => `600 ${s}px ${SERIF}`, 50, 24, W - 64, 3);
  ctx.fillStyle = INK;
  ctx.font = `600 ${B.s}px ${SERIF}`;
  const lh = B.s * 1.08;
  const yb = 168 - ((B.lines.length - 1) * lh) / 2;
  B.lines.forEach((l, i) => ctx.fillText(l, W / 2, yb + i * lh));
  if (small) {
    const S = fit(ctx, small, (s) => `italic 400 ${s}px ${SERIF}`, 21, 15, W - 70, 2);
    ctx.fillStyle = INK_SOFT;
    ctx.font = `italic 400 ${S.s}px ${SERIF}`;
    const ys = yb + (B.lines.length - 1) * lh + 36;
    S.lines.forEach((l, i) => ctx.fillText(l, W / 2, ys + i * S.s * 1.2));
  }
  waves(ctx, 40, W - 40, H - 62, 9, accent);
  seal(ctx, W - 52, H - 56, 36, t.y);
  return c;
}

export function drawJadwal(m, islandName) {
  const W = 448;
  const H = Math.round((W * JADWAL.h) / JADWAL.w);
  const band = Math.round((H * JADWAL.band) / JADWAL.h);
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#efe2c4';
  ctx.font = `600 22px ${SANS}`;
  ctx.fillText('J A D W A L', W / 2, band / 2 + 1);
  const t = tanggal(m.entry.date);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  ctx.font = `600 44px ${SERIF}`;
  ctx.fillText(`${t.d} ${t.mon} ${t.y}`, W / 2, band + 60);
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(60, band + 80);
  ctx.lineTo(W - 60, band + 80);
  ctx.stroke();
  ctx.globalAlpha = 1;
  const T = fit(ctx, m.entry.title, (s) => `600 ${s}px ${SANS}`, 25, 16, W - 60, 3);
  ctx.font = `600 ${T.s}px ${SANS}`;
  const lh = T.s * 1.25;
  const y0 = band + 80 + (H - band - 80 - 34) / 2 - ((T.lines.length - 1) * lh) / 2 + T.s * 0.35;
  T.lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * lh));
  ctx.fillStyle = INK_SOFT;
  ctx.font = `italic 400 17px ${SERIF}`;
  ctx.fillText(islandName, W / 2, H - 16);
  return c;
}

/** Tekstur tinta untuk satu penanda (null bila bukan poster/jadwal). */
export function inkTexture(m, { accent, islandName }) {
  const cv = m.kind === 'poster' ? drawPoster(m, accent) : m.kind === 'jadwal' ? drawJadwal(m, islandName) : null;
  if (!cv) return null;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Papan nama stasiun (namaStasiun.js): nama besar di kertas PapanPoster. */
export function namaTexture({ atas, besar, bawah }) {
  const W = 320;
  const H = Math.round((W * POSTER.h) / POSTER.w);
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, W - 32, H - 32);
  ctx.globalAlpha = 1;
  const A = fit(ctx, atas, (s) => `600 ${s}px ${SANS}`, 24, 16, W - 60, 1);
  ctx.fillStyle = INK_SOFT;
  ctx.font = `600 ${A.s}px ${SANS}`;
  ctx.fillText(atas, W / 2, 66);
  ctx.strokeStyle = VERMILION;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 44, 88);
  ctx.lineTo(W / 2 + 44, 88);
  ctx.stroke();
  const B = fit(ctx, besar, (s) => `600 ${s}px ${SERIF}`, 84, 40, W - 48, 2);
  ctx.fillStyle = INK;
  ctx.font = `600 ${B.s}px ${SERIF}`;
  const lh = B.s * 1.05;
  const y0 = 196 - ((B.lines.length - 1) * lh) / 2 + B.s * 0.34;
  B.lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * lh));
  if (bawah) {
    ctx.fillStyle = INK_SOFT;
    ctx.font = `italic 400 24px ${SERIF}`;
    ctx.fillText(bawah, W / 2, H - 44);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const jadiTekstur = (c) => {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};
/** Tulis satu baris di tengah, mengecil sampai muat; kembalikan ukurannya. */
function baris(ctx, teks, x, y, font, max, min, maxW, warna) {
  const F = fit(ctx, teks, font, max, min, maxW, 1);
  ctx.fillStyle = warna;
  ctx.font = font(F.s);
  ctx.fillText(teks, x, y);
  return F.s;
}
const serif = (s) => `600 ${s}px ${SERIF}`;
const sans = (s) => `600 ${s}px ${SANS}`;

/** Papan konser (konser.js), 0,66 × 0,5: tanggal, nama, tempat. */
export function konserTexture(k) {
  const W = 528;
  const H = 400;
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const t = tanggal(k.iso);
  baris(ctx, `${t.d} ${t.mon} ${t.y}`, W / 2, 86, serif, 52, 30, W - 60, VERMILION);
  ctx.fillStyle = VERMILION;
  ctx.fillRect(W / 2 - 40, 106, 80, 3);
  const N = fit(ctx, k.nama, serif, 82, 40, W - 56, 2);
  ctx.fillStyle = INK;
  ctx.font = serif(N.s);
  const y0 = 212 - ((N.lines.length - 1) * N.s) / 2 + N.s * 0.2;
  N.lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * N.s));
  baris(ctx, k.atas, W / 2, 316, sans, 27, 18, W - 60, INK_SOFT);
  baris(ctx, k.tempat, W / 2, 356, sans, 27, 16, W - 60, INK);
  return jadiTekstur(c);
}

/** Papan Kota (papanKota.js), seukuran papan konser. */
export function papanKotaTexture({ atas, judul, bawah }) {
  const W = 528;
  const c = canvas(W, 400);
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  baris(ctx, atas, W / 2, 80, serif, 46, 30, W - 60, VERMILION);
  ctx.fillStyle = VERMILION;
  ctx.fillRect(W / 2 - 40, 100, 80, 3);
  const N = fit(ctx, judul, serif, 72, 40, W - 56, 2);
  ctx.fillStyle = INK;
  ctx.font = serif(N.s);
  N.lines.forEach((l, i) => ctx.fillText(l, W / 2, 178 + i * N.s));
  bawah.forEach((b, i) => baris(ctx, b, W / 2, 318 + i * 38, sans, 27, 16, W - 50, i ? INK : INK_SOFT));
  return jadiTekstur(c);
}

/** Panel alas ikon kota, 0,76 × 0,37: nama kota dan acara pertama serta terakhirnya. */
export function kotaTexture(k) {
  const W = 608;
  const H = 296;
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  baris(ctx, k.nama, W / 2, 92, serif, 86, 50, W - 60, INK);
  ctx.fillStyle = VERMILION;
  ctx.fillRect(W / 2 - 36, 112, 72, 3);
  const pilih = k.acara.length > 2 ? [k.acara[0], k.acara[k.acara.length - 1]] : k.acara;
  const y0 = pilih.length > 1 ? 156 : 186;
  pilih.forEach(([t, a], i) => {
    baris(ctx, t, W / 2, y0 + i * 70, sans, 26, 18, W - 60, VERMILION);
    baris(ctx, a, W / 2, y0 + 29 + i * 70, sans, 24, 14, W - 44, INK);
  });
  return jadiTekstur(c);
}

/** Papan arah, 0,64 × 0,17; `arah` 1 = menunjuk ke kanan. */
export function arahTexture(teks, arah) {
  const c = canvas(512, 136);
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  baris(ctx, teks, 256 + arah * 8, 72, serif, 62, 30, 440, INK);
  return jadiTekstur(c);
}

/** Papan nama halte angkot: satu baris lebar. */
export function halteTexture(nama) {
  const c = canvas(512, 128);
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const A = fit(ctx, nama, (s) => `600 ${s}px ${SERIF}`, 62, 30, 460, 1);
  ctx.fillStyle = INK;
  ctx.font = `600 ${A.s}px ${SERIF}`;
  ctx.fillText(nama, 256, 66);
  ctx.fillStyle = VERMILION;
  ctx.fillRect(20, 110, 472, 6);
  return jadiTekstur(c);
}

/** Tulisan di lengan penunjuk arah (DepanStasiun.jsx). */
export function penunjukTexture(teks) {
  const c = canvas(640, 128);
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const A = fit(ctx, teks, (s) => `600 ${s}px ${SERIF}`, 64, 30, 610, 1);
  ctx.fillStyle = INK;
  ctx.font = `600 ${A.s}px ${SERIF}`;
  ctx.fillText(teks, 320, 68);
  return jadiTekstur(c);
}
