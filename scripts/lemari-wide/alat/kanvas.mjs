/**
 * Alat bersama latar tempat (bunga-matahari, pantai-senja, …). Satu gambar,
 * dua berkas: versi sempit (kanvas ilustrator 2480×3507) dan versi lebar
 * (3,2× tingginya, berpusat di x 1240). Figur Eli berdiri di sumbu x 1166
 * dengan telapak kaki di y 3296, jadi bagian tengah (kira-kira x 700-1630)
 * dibiarkan tenang. Yang penting ditaruh 500-1050 dari sumbu supaya
 * kelihatan di ponsel; sisanya mengisi layar lebar.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
export const H = 3507;
export const CX = 1240;
export const AXIS = 1166;
export const KAKI = 3296;
export const W = Math.round(H * 3.2);
export const X0 = CX - W / 2;
export const X1 = X0 + W;
export const f = (n) => Math.round(n * 10) / 10;

export const kanvas = (id, benih) => {
  const isi = [];
  const defs = [];
  let seed = benih;
  /** Pseudo-acak tetap: gambar sama tiap build. */
  const rnd = (a = 0, b = 1) => {
    seed = (seed * 16807) % 2147483647;
    return a + ((seed - 1) / 2147483646) * (b - a);
  };
  const add = (...s) => isi.push(...s);
  const def = (s) => defs.push(s);
  const stops = (S) => S.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  /** Gradien tegak (atau mendatar: `datar`). */
  const lin = (nama, S, datar = false) => def(`<linearGradient id="${nama}" x1="0" y1="0" x2="${datar ? 1 : 0}" y2="${datar ? 0 : 1}">${stops(S)}</linearGradient>`);
  const rad = (nama, S) => def(`<radialGradient id="${nama}" cx="0.5" cy="0.5" r="0.5">${stops(S)}</radialGradient>`);
  const kabur = (nama, d) => def(`<filter id="${nama}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${d}"/></filter>`);
  const kotak = (x, y, w, h, isiWarna, lain = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${isiWarna}" ${lain}/>`;
  const penuh = (y, h, warna, lain = '') => kotak(X0, y, W, h, warna, lain);
  const lonjong = (x, y, rx, ry, warna, lain = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${warna}" ${lain}/>`;
  const garis = (d, warna, tebal, lain = '') => `<path d="${d}" fill="none" stroke="${warna}" stroke-width="${tebal}" stroke-linecap="round" stroke-linejoin="round" ${lain}/>`;
  const bentuk = (d, warna, lain = '') => `<path d="${d}" fill="${warna}" ${lain}/>`;
  const pakai = (nama, x, y, s = 1, putar = 0, lain = '') => `<use href="#${nama}" transform="translate(${f(x)} ${f(y)}) rotate(${f(putar)}) scale(${Math.round(s * 1000) / 1000})" ${lain}/>`;
  const grup = (lain, ...s) => `<g ${lain}>${s.join('')}</g>`;
  /** Punggung bukit atau tepi bergelombang dari tepi ke tepi, tertutup sampai `alas`. */
  const bukit = (y, tinggi, langkah, alas, warna, lain = '') => {
    let d = `M${f(X0)} ${alas} L${f(X0)} ${f(y + rnd(-tinggi, tinggi))}`;
    let [px, py] = [X0, y];
    for (let x = X0 + langkah; x <= X1 + langkah; x += langkah) {
      const ny = y + rnd(-tinggi, tinggi);
      d += ` Q${f(px)} ${f(py)} ${f((px + x) / 2)} ${f((py + ny) / 2)}`;
      [px, py] = [x, ny];
    }
    return bentuk(`${d} L${f(X1 + langkah)} ${alas} Z`, warna, lain);
  };
  /** Awan gembung: beberapa lingkaran di atas alas rata. */
  const awan = (x, y, s, warna, lain = '') => {
    const L = [[-1.5, 0.12, 0.5], [-0.85, -0.22, 0.72], [0, -0.5, 0.95], [0.9, -0.2, 0.74], [1.55, 0.14, 0.48]];
    return grup(`fill="${warna}" ${lain}`, ...L.map(([a, b, r]) => `<circle cx="${f(x + a * s)}" cy="${f(y + b * s)}" r="${f(r * s)}"/>`), `<rect x="${f(x - 2 * s)}" y="${f(y - 0.1 * s)}" width="${f(4.03 * s)}" height="${f(0.72 * s)}" rx="${f(0.36 * s)}"/>`);
  };
  /** Bayangan lembut di bawah kaki Eli. */
  const bayangKaki = (warna = '#2a1420', kuat = 0.3) => {
    rad('bayangKaki', [[0, warna, kuat], [1, warna, 0]]);
    add(lonjong(AXIS, KAKI + 8, 480, 62, 'url(#bayangKaki)'));
  };
  /** Untaian lampu bulat antar dua titik, melengkung ke bawah. */
  const untai = (xa, ya, xb, yb, turun, n, gbr, tali = '#5a4038') => {
    const s = [garis(`M${f(xa)} ${f(ya)} Q${f((xa + xb) / 2)} ${f((ya + yb) / 2 + turun * 2)} ${f(xb)} ${f(yb)}`, tali, 6)];
    for (let k = 1; k < n; k++) {
      const t = k / n;
      s.push(gbr((1 - t) * (1 - t) * xa + 2 * (1 - t) * t * ((xa + xb) / 2) + t * t * xb, (1 - t) * (1 - t) * ya + 2 * (1 - t) * t * ((ya + yb) / 2 + turun * 2) + t * t * yb, k));
    }
    return s.join('');
  };
  const simpan = () => {
    const dalam = `<defs>${defs.join('\n')}</defs>\n${isi.join('\n')}\n</svg>\n`;
    const tulis = (file, w, x) => {
      const p = resolve(ROOT, file);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}" viewBox="${x} 0 ${w} ${H}">\n${dalam}`);
    };
    tulis(`assets/lemari/wide/bg_${id}.svg`, W, X0);
    tulis(`assets/lemari/bg_${id}.svg`, 2480, 0);
    console.log(`bg_${id}: ${(dalam.length / 1024).toFixed(0)} KB, dua ukuran`);
  };
  return { add, def, rnd, lin, rad, kabur, kotak, penuh, lonjong, garis, bentuk, pakai, grup, bukit, awan, bayangKaki, untai, simpan };
};
