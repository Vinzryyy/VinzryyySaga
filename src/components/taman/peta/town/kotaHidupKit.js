/**
 * Bentuk untuk kota yang ditinggali: bangku melingkar, jemuran, kebun
 * sayur, gapura, petak bunga berpagar (kampung), tikar dan bekal (taman
 * timur), kain penutup kios, lampion jalan pasar, ayam, dan lentera air.
 * Satu geometri berwarna per verteks per benda; bagian menyala dan kain
 * dipisah. Satuan dunia, alas di y = 0, muka ke +z.
 */
import * as THREE from 'three';
import { merge, place, taperedTube } from '../../kit/geometry';
import { mixHex, paint } from '../../kit/paint';
import { makeRng } from '../../kit/rng';
import { box, plank } from '../../kit/houseKit';
import { flowerHeadGeometry } from '../../kit/flowerHead';
import { crateGeometry } from '../../kit/streetFurniture';
import { ball, chochin, ropeTube } from './festivalKit';

const KEEP = ['position', 'normal', 'color'];
const W = { dark: '#4a2f1c', mid: '#6d4a2c', light: '#94703f', pale: '#b08a58' };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cyl = (r1, r0, h, hex, p, r = [0, 0, 0], seg = 12) => paint(place(new THREE.CylinderGeometry(r1, r0, h, seg), { p, r }), hex);
const gabung = (L) => merge(L, KEEP);

/** Bangku segi delapan mengelilingi batang; dudukan r 0,3–0,54, tinggi `h`. */
export function bangkuLingkar(h = 0.32) {
  const g = [];
  const N = 8;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    const rot = [0, Math.PI / 2 - a, 0];
    // Tiga bilah per sisi, makin ke luar makin panjang; ujungnya bertemu di kaki.
    [0.32, 0.4, 0.48].forEach((r, k) => {
      const w = 2 * r * Math.tan(Math.PI / N) + 0.012;
      g.push(plank(w, 0.024, 0.07, W.light, W.pale, i * 3 + k, [Math.cos(a) * r, h - 0.012, Math.sin(a) * r], rot));
    });
    const b = (i / N) * Math.PI * 2;
    const br = [0, -b, 0];
    g.push(plank(0.24, 0.03, 0.034, W.dark, W.mid, 40 + i, [Math.cos(b) * 0.42, h - 0.04, Math.sin(b) * 0.42], br));
    g.push(plank(0.034, h - 0.05, 0.034, W.dark, W.mid, 50 + i, [Math.cos(b) * 0.5, (h - 0.05) / 2, Math.sin(b) * 0.5], br));
  }
  // Nampan teh di sisi timur laut: teko, dua cangkir, sepiring kue.
  const a = -0.9;
  const [cx, cz] = [Math.cos(a) * 0.4, Math.sin(a) * 0.4];
  g.push(box(0.17, 0.012, 0.12, '#5a3520', [cx, h + 0.006, cz], [0, 0.6, 0]));
  g.push(paint(place(new THREE.SphereGeometry(0.03, 14, 10), { p: [cx - 0.03, h + 0.036, cz], s: [1, 0.85, 1] }), '#4f7a6c'));
  g.push(cyl(0.007, 0.012, 0.012, '#3a5c50', [cx - 0.03, h + 0.066, cz]));
  g.push(cyl(0.005, 0.008, 0.035, '#4f7a6c', [cx - 0.064, h + 0.042, cz], [0, 0, 0.8], 8));
  for (const [dx, dz] of [[0.03, 0.025], [0.045, -0.025]]) {
    g.push(cyl(0.014, 0.01, 0.022, '#efe6d2', [cx + dx, h + 0.023, cz + dz]));
    g.push(cyl(0.011, 0.011, 0.002, '#8a9a4a', [cx + dx, h + 0.034, cz + dz]));
  }
  return gabung(g);
}

/** Lampion kecil menggantung di dahan, mengelilingi batang. */
export function lampionPohon() {
  const body = [];
  const glow = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    const r = 0.62 + (i % 2) * 0.16;
    chochin(body, glow, [Math.cos(a) * r, 2.2, Math.sin(a) * r], { h: 0.12, r: 0.055, cord: 0.72 + (i % 3) * 0.1, paper: ['#f2dcae', '#e8a878', '#f2dcae', '#d8887a', '#f0d0a0'][i], band: '#a8483a' });
  }
  return { body: gabung(body), glow: gabung(glow) };
}

/** Jemuran dua tiang; kain di geometri sendiri dengan atribut `hang` (goyang angin). */
export function jemuran(L = 1.15) {
  const body = [];
  const y = 0.78;
  for (const s of [-1, 1]) {
    body.push(plank(0.034, 0.86, 0.034, W.mid, W.light, 3 + s, [(s * L) / 2, 0.43, 0]));
    body.push(plank(0.03, 0.03, 0.2, W.dark, W.mid, 5 + s, [(s * L) / 2, y + 0.03, 0]));
  }
  const tali = (z) => (u) => [(u - 0.5) * L, y + 0.03 - 0.05 * (1 - (2 * u - 1) ** 2), z];
  const depan = tali(0.08);
  const belakang = tali(-0.08);
  for (const T of [depan, belakang]) body.push(ropeTube([0, 0.25, 0.5, 0.75, 1].map(T), 0.0035));
  // Keranjang cucian dan jepitan.
  body.push(cyl(0.085, 0.066, 0.1, '#b08a58', [0.3, 0.05, 0.2]));
  body.push(cyl(0.088, 0.088, 0.012, '#8a6438', [0.3, 0.098, 0.2]));
  for (const [x, z, h] of [[0.28, 0.19, '#f2ede0'], [0.33, 0.21, '#7a9ab8'], [0.3, 0.23, '#e8b0a0']]) body.push(paint(place(new THREE.SphereGeometry(0.04, 8, 6), { p: [x, 0.105, z], s: [1, 0.55, 1] }), h));
  const kain = [
    [depan, 0.2, 0.24, 0.32, '#f4efe2'],
    [depan, 0.47, 0.2, 0.24, '#7a9ab8'],
    [depan, 0.76, 0.26, 0.34, '#e2a090'],
    [belakang, 0.32, 0.3, 0.36, '#d8c07a'],
    [belakang, 0.66, 0.24, 0.3, '#f4efe2'],
  ];
  const pos = [];
  const col = [];
  const hang = [];
  const idx = [];
  const c = new THREE.Color();
  for (const [T, u, w, h, hex] of kain) {
    const base = pos.length / 3;
    const NU = 6;
    const NV = 7;
    for (let j = 0; j <= NV; j++) {
      for (let i = 0; i <= NU; i++) {
        const p = T(u + ((i / NU - 0.5) * w) / L);
        const v = j / NV;
        pos.push(p[0], p[1] - v * h, p[2] + Math.sin((i / NU) * Math.PI * 3) * 0.008 * v);
        c.set(hex).multiplyScalar(0.9 + 0.1 * Math.cos((i / NU) * Math.PI * 3));
        // Dua garis di kaki kain.
        if (j === NV - 1) c.multiplyScalar(0.72);
        col.push(c.r, c.g, c.b);
        hang.push(v);
      }
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const k = base + j * (NU + 1) + i;
      idx.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2);
    }
    for (const s of [-1, 1]) {
      const p = T(u + (s * w * 0.42) / L);
      body.push(box(0.01, 0.034, 0.014, W.pale, [p[0], p[1] + 0.002, p[2]]));
    }
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  cloth.setAttribute('hang', new THREE.Float32BufferAttribute(hang, 1));
  cloth.setIndex(idx);
  cloth.computeVertexNormals();
  return { body: gabung(body), cloth };
}

/** Pagar piket sepanjang garis x, tengah di `cx`. */
function piket(out, len, p, rotY, seed, h = 0.2) {
  const n = Math.max(2, Math.round(len / 0.085));
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * len;
    const hh = h * (0.94 + 0.1 * Math.sin(i * 2.3 + seed));
    out.push(plank(0.034, hh, 0.014, '#cdb48c', '#e8d6b0', seed + i, [p[0] + x * c, hh / 2, p[1] - x * s], [0, rotY, 0]));
    out.push(place(paint(new THREE.ConeGeometry(0.0235, 0.026, 4), '#dcc69c'), { p: [p[0] + x * c, hh + 0.012, p[1] - x * s], r: [0, rotY + Math.PI / 4, 0], s: [1, 1, 1] }));
  }
  for (const y of [0.06, 0.145]) out.push(plank(len + 0.03, 0.018, 0.012, '#b89a6c', '#cdb48c', seed + y * 90, [p[0] - 0.012 * s, y, p[1] - 0.012 * c], [0, rotY, 0]));
}

const daun = (p, r, s, hex) => paint(place(new THREE.SphereGeometry(1, 8, 6), { p, r, s }), hex);

/** Kebun sayur berpagar: tiga larik (kol, wortel, tomat berajir). Bukaan di +x. */
export function kebunSayur(w = 1.3, d = 0.85) {
  const g = [];
  const rng = makeRng(77);
  piket(g, w, [0, -d / 2], 0, 1);
  piket(g, w, [0, d / 2], Math.PI, 30);
  piket(g, d, [-w / 2, 0], Math.PI / 2, 60);
  piket(g, d * 0.42, [w / 2, -d * 0.29], -Math.PI / 2, 80);
  [-0.26, 0, 0.26].forEach((z, k) => {
    g.push(paint(place(new THREE.CylinderGeometry(0.075, 0.105, w - 0.22, 10, 1), { p: [0, -0.012, z], r: [0, 0, Math.PI / 2], s: [0.55, 1, 1] }), '#4f3625'));
    const n = 7;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.2 + (i / (n - 1)) * (w - 0.4);
      const q = rng() * 6.28;
      if (k === 0) {
        g.push(daun([x, 0.065, z], [0, q, 0], [0.034, 0.032, 0.034], '#a8c878'));
        for (let m = 0; m < 6; m++) {
          const a = q + (m / 6) * Math.PI * 2;
          g.push(daun([x + Math.cos(a) * 0.035, 0.055, z + Math.sin(a) * 0.035], [0.5, -a, 0.9], [0.034, 0.008, 0.03], m % 2 ? '#7fa65a' : '#6a934c'));
        }
      } else if (k === 1) {
        g.push(cyl(0.013, 0.009, 0.022, '#e08a3a', [x, 0.045, z], [0, 0, 0], 8));
        for (let m = 0; m < 6; m++) {
          const a = q + (m / 6) * Math.PI * 2;
          g.push(daun([x + Math.cos(a) * 0.022, 0.095, z + Math.sin(a) * 0.022], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4], [0.008, 0.05, 0.008], m % 2 ? '#6f9a48' : '#88b058'));
        }
      } else {
        g.push(cyl(0.004, 0.005, 0.3, '#a88a58', [x, 0.15, z], [0.05, 0, 0.04], 6));
        for (let m = 0; m < 7; m++) {
          const a = q + m * 2.1;
          g.push(daun([x + Math.cos(a) * 0.028, 0.08 + m * 0.026, z + Math.sin(a) * 0.028], [0.3, -a, 0.5], [0.032, 0.009, 0.022], m % 2 ? '#5f8a42' : '#77a052'));
        }
        for (let m = 0; m < 3; m++) g.push(ball(0.0135, m === 2 ? '#e0a040' : '#cf4a34', [x + Math.cos(q + m * 2) * 0.036, 0.1 + m * 0.04, z + Math.sin(q + m * 2) * 0.036]));
      }
    }
  });
  // Penyiram tersandar di bukaan.
  g.push(cyl(0.04, 0.045, 0.075, '#6f8a94', [w / 2 + 0.08, 0.0375, 0.12]));
  g.push(cyl(0.007, 0.011, 0.1, '#6f8a94', [w / 2 + 0.14, 0.066, 0.12], [0, 0, -0.9], 8));
  g.push(paint(place(new THREE.TorusGeometry(0.032, 0.005, 6, 14, Math.PI), { p: [w / 2 + 0.08, 0.075, 0.12] }), '#56707a'));
  return gabung(g);
}

/** Petak bunga pendek berpagar di sela dua rumah (lebar 0,8). */
export function petakBunga(seed = 1) {
  const g = [];
  const rng = makeRng(seed * 41 + 3);
  piket(g, 0.78, [0, 0.13], 0, seed * 17, 0.17);
  g.push(box(0.8, 0.045, 0.2, '#5a402c', [0, 0.0225, 0], [0, 0, 0], 0.018));
  const warna = ['#f4b8c8', '#f8d878', '#e88a78', '#f6ead8', '#c8a0d0'];
  for (let i = 0; i < 13; i++) {
    const x = -0.34 + (i / 12) * 0.68;
    const z = (rng() - 0.5) * 0.12;
    const h = 0.14 + rng() * 0.12;
    g.push(cyl(0.004, 0.005, h, '#5f8442', [x, h / 2 + 0.03, z], [0, 0, 0], 6));
    for (const s of [-1, 1]) g.push(daun([x + s * 0.02, 0.07 + rng() * 0.04, z], [0, rng() * 3, s * 0.7], [0.028, 0.006, 0.012], s > 0 ? '#6f9a4a' : '#5a823c'));
    g.push(place(flowerHeadGeometry(warna[(i * 2 + seed) % 5]).clone(), { p: [x, h + 0.035, z], r: [0.45, rng() * 6, 0], s: 0.05 + rng() * 0.018 }));
  }
  return gabung(g);
}

/** Gapura kampung: dua tiang, balok ganda, atap kecil, dua lampion. */
export function gapura() {
  const g = [];
  const glow = [];
  const X = 0.66;
  for (const s of [-1, 1]) {
    g.push(cyl(0.075, 0.09, 0.09, '#8a8072', [s * X, 0.045, 0], [0, 0, 0], 10));
    g.push(plank(0.07, 1.36, 0.07, W.dark, W.mid, 7 + s, [s * X, 0.74, 0]));
    g.push(plank(0.03, 0.26, 0.03, W.mid, W.light, 9 + s, [s * (X - 0.1), 1.14, 0], [0, 0, s * 0.75]));
    chochin(g, glow, [s * (X + 0.17), 1.27, 0], { h: 0.15, r: 0.065, cord: 0.05, paper: '#f2dcae', band: '#a8483a' });
  }
  g.push(plank(1.86, 0.075, 0.075, W.dark, W.mid, 12, [0, 1.3, 0]));
  g.push(plank(1.5, 0.05, 0.05, W.mid, W.light, 13, [0, 1.1, 0]));
  // Papan ukir bunga aprikot di tengah.
  g.push(plank(0.34, 0.15, 0.03, W.light, W.pale, 14, [0, 1.2, 0.03]));
  for (const z of [0.047, 0.013]) g.push(place(flowerHeadGeometry('#f0a878').clone(), { p: [0, 1.2, z], r: [z > 0.03 ? Math.PI / 2 : -Math.PI / 2, 0, 0], s: 0.055 }));
  // Atap papan dua sisi.
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) g.push(plank(0.158, 0.016, 0.17, i % 2 ? '#7a4a34' : '#8a563c', '#a06a48', 20 + i + s, [-0.86 + i * 0.156, 1.375, s * 0.068], [s * 0.5, 0, 0]));
  g.push(plank(1.92, 0.03, 0.04, W.dark, W.mid, 15, [0, 1.42, 0]));
  return { body: gabung(g), glow: gabung(glow) };
}

/** Tikar kotak-kotak dengan keranjang, bekal, dan buku. */
export function tikarPiknik(w = 1.35, d = 1.0) {
  const g = [];
  const n = 12;
  const m = 9;
  const cw = w / n;
  const cd = d / m;
  g.push(box(w, 0.012, d, '#c25a4a', [0, 0.034, 0], [0, 0, 0], 0.004));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const k = (i % 2) + (j % 2);
    if (k === 2) continue;
    g.push(paint(place(new THREE.PlaneGeometry(cw, cd), { p: [-w / 2 + (i + 0.5) * cw, 0.0412, -d / 2 + (j + 0.5) * cd], r: [-Math.PI / 2, 0, 0] }), k === 0 ? '#f6ecdc' : '#dc9a88'));
  }
  // Keranjang rotan bergagang, tutup setengah terbuka.
  g.push(box(0.26, 0.12, 0.17, '#a87c46', [0.02, 0.1, -0.3], [0, 0.2, 0], 0.025));
  g.push(box(0.27, 0.016, 0.18, '#8a6236', [0.02, 0.163, -0.3], [0, 0.2, 0]));
  g.push(paint(place(new THREE.TorusGeometry(0.11, 0.008, 6, 18, Math.PI), { p: [0.02, 0.165, -0.3], r: [0, 0.2, 0] }), '#7a5228'));
  // Piring onigiri, mangkuk aprikot, botol, dua cangkir.
  g.push(cyl(0.075, 0.06, 0.012, '#efe6d6', [-0.06, 0.048, 0.02], [0, 0, 0], 18));
  for (const [x, z, r] of [[-0.09, 0.03, 0.2], [-0.03, 0.035, 1.3], [-0.06, -0.02, 2.2]]) {
    g.push(paint(place(new THREE.CylinderGeometry(0.03, 0.03, 0.024, 3), { p: [x, 0.076, z], r: [Math.PI / 2, 0, r * 0.1] }), '#fbf6ea'));
    g.push(box(0.02, 0.022, 0.027, '#2c3a2c', [x, 0.064, z]));
  }
  g.push(cyl(0.062, 0.036, 0.04, '#7a5a8a', [0.14, 0.06, 0.06], [0, 0, 0], 16));
  for (let i = 0; i < 6; i++) g.push(ball(0.02, i % 2 ? '#f0a04a' : '#e88a3a', [0.14 + Math.cos(i * 1.05) * 0.032 * (i < 5), 0.088 + (i === 5 ? 0.02 : 0), 0.06 + Math.sin(i * 1.26) * 0.032 * (i < 5)]));
  g.push(cyl(0.02, 0.022, 0.09, '#5a8a7a', [0.2, 0.086, -0.12]));
  g.push(cyl(0.009, 0.014, 0.03, '#5a8a7a', [0.2, 0.145, -0.12]));
  for (const [x, z] of [[-0.2, -0.06], [0.04, 0.17]]) g.push(cyl(0.018, 0.014, 0.03, '#d8e4e0', [x, 0.057, z]));
  g.push(box(0.09, 0.016, 0.12, '#3a5a7a', [-0.42, 0.05, -0.3], [0, 0.5, 0]));
  return gabung(g);
}

export const petiAprikot = (fill) => crateGeometry('natural', 0.32, fill);

/** Tangga kayu bersandar ke pohon taman: kaki di +z, ujung di batang. */
export function tanggaPetik() {
  const g = [];
  const n = 5;
  for (const s of [-1, 1]) g.push(plank(0.026, 1.02, 0.026, W.mid, W.light, 3 + s, [s * 0.1, 0.49, 0.2], [-0.32, 0, 0]));
  for (let i = 0; i < n; i++) {
    const y = 0.14 + i * 0.18;
    g.push(plank(0.21, 0.018, 0.02, W.light, W.pale, 8 + i, [0, y, 0.2 - (y - 0.49) * Math.tan(0.32)]));
  }
  return gabung(g);
}

/** Kain penutup dagangan (lebar w), dari meja depan sampai belakang. */
export function kainPenutup(w = 0.92, { y0 = 0.4, y1 = 0.62, z0 = -0.02, z1 = 0.34, drop = 0.17, hex = '#d8c8a4', belang = '#a8946c' } = {}) {
  const prof = [
    [z0 - 0.012, y0 - 0.02],
    [z0, y1 - 0.02],
    [z0 + 0.04, y1],
    [(z0 + z1) / 2, y1 - 0.012],
    [z1 - 0.03, y1 - 0.05],
    [z1, y0 + 0.03],
    [z1 + 0.018, y0 - drop],
  ];
  // Belang lebar seperti kain tenda, sedikit lebih gelap di lipatannya.
  const NX = 55;
  const pos = [];
  const col = [];
  const idx = [];
  const c = new THREE.Color();
  for (let j = 0; j < prof.length; j++) {
    for (let i = 0; i <= NX; i++) {
      const u = i / NX;
      const lipat = Math.sin(u * 31 + j * 0.6);
      const tepi = Math.pow(Math.abs(2 * u - 1), 6);
      const bawah = j === prof.length - 1 ? 1 : j === 0 ? 0.6 : 0.2;
      pos.push((u - 0.5) * w, prof[j][1] - tepi * 0.05 * (1 - bawah) + lipat * 0.006, prof[j][0] + lipat * 0.012 * bawah);
      c.copy(mixHex(Math.floor((i / (NX + 1)) * 11) % 2 ? belang : hex, '#6a5a48', 0.08 + 0.14 * Math.max(0, lipat) * bawah));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < NX; i++) {
    const k = j * (NX + 1) + i;
    idx.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Lentera meja (andon) yang ditinggal menyala di atas kios yang tutup. */
export function andonMeja() {
  const body = [];
  const glow = [box(0.082, 0.12, 0.082, '#ffd9a0', [0, 0.078, 0])];
  for (const x of [-1, 1]) for (const z of [-1, 1]) body.push(box(0.011, 0.16, 0.011, '#4a2c1c', [x * 0.045, 0.08, z * 0.045]));
  body.push(box(0.108, 0.012, 0.108, '#4a2c1c', [0, 0.012, 0]), box(0.115, 0.014, 0.115, '#4a2c1c', [0, 0.15, 0]));
  body.push(paint(place(new THREE.TorusGeometry(0.03, 0.004, 6, 12, Math.PI), { p: [0, 0.156, 0] }), '#3a2418'));
  return { body: gabung(body), glow: gabung(glow) };
}

/**
 * Jam matahari: alas bundar, tiang, piringan batu dengan dua belas tanda jam,
 * dan jarum perunggu yang bayangannya menunjuk jam. Utara = -z.
 */
export function jamMatahari() {
  const g = [
    cyl(0.4, 0.43, 0.06, '#a89e90', [0, 0.03, 0], [0, 0, 0], 20),
    cyl(0.3, 0.32, 0.05, '#bdb3a4', [0, 0.085, 0], [0, 0, 0], 20),
    cyl(0.085, 0.13, 0.3, '#c9bfae', [0, 0.26, 0], [0, 0, 0], 12),
    cyl(0.13, 0.09, 0.04, '#a89e90', [0, 0.425, 0], [0, 0, 0], 12),
    cyl(0.25, 0.235, 0.035, '#e0d6c4', [0, 0.462, 0], [0, 0, 0], 28),
    paint(place(new THREE.TorusGeometry(0.236, 0.008, 6, 32), { p: [0, 0.48, 0], r: [Math.PI / 2, 0, 0] }), '#b8863a'),
  ];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const besar = i % 3 === 0;
    g.push(box(besar ? 0.014 : 0.008, 0.004, besar ? 0.05 : 0.03, besar ? '#8a4a2a' : '#7a6a58', [Math.sin(a) * 0.195, 0.4805, Math.cos(a) * 0.195], [0, a, 0]));
  }
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.2, 0);
  s.lineTo(0.2, 0.15);
  s.lineTo(0.17, 0.15);
  s.closePath();
  const jarum = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }).toNonIndexed();
  jarum.translate(-0.1, 0, -0.006);
  jarum.rotateY(Math.PI / 2);
  g.push(paint(place(jarum, { p: [0, 0.479, 0] }), '#b8863a'));
  return gabung(g);
}

/** Satu tali lampion melintang jalan pasar, tiang ke tiang sepanjang 2·X. */
export function taliLampion(X = 1.5, y = 1.72) {
  const body = [];
  const glow = [];
  const yy = (x) => y - 0.22 * (1 - (x / X) ** 2);
  for (const s of [-1, 1]) body.push(plank(0.036, y + 0.03, 0.036, W.dark, W.mid, 4 + s, [s * X, (y + 0.03) / 2, 0]));
  body.push(ropeTube([-1, -0.5, 0, 0.5, 1].map((u) => [u * X, yy(u * X), 0]), 0.004));
  [-0.96, -0.58, -0.2, 0.2, 0.58, 0.96].forEach((x, i) => {
    chochin(body, glow, [x, yy(x), 0], { h: 0.13, r: 0.06, cord: 0.03, paper: i % 2 ? '#f2dcae' : '#e0634a', band: i % 2 ? '#c8402f' : '#f2dcae' });
  });
  return { body: gabung(body), glow: gabung(glow) };
}

/** Ayam: badan dan kepala terpisah supaya bisa mematuk. */
export function ayam(warna = '#f2e6d0', kecil = false) {
  const gelap = mixHex(warna, '#5a3a24', 0.35).getStyle();
  const badan = [
    daun([0, 0.078, 0], [0.25, 0, 0], [0.042, 0.042, 0.06], warna),
    daun([0.036, 0.08, -0.008], [0.2, 0, 0.1], [0.012, 0.03, 0.044], gelap),
    daun([-0.036, 0.08, -0.008], [0.2, 0, -0.1], [0.012, 0.03, 0.044], gelap),
  ];
  if (!kecil) for (const s of [-1, 0, 1]) badan.push(daun([s * 0.01, 0.118, -0.062], [0.7, 0, s * 0.3], [0.008, 0.036, 0.018], gelap));
  for (const s of [-1, 1]) {
    badan.push(cyl(0.0035, 0.0035, 0.045, '#e0963a', [s * 0.017, 0.022, 0.004], [0, 0, 0], 6));
    badan.push(box(0.016, 0.004, 0.024, '#e0963a', [s * 0.017, 0.002, 0.01]));
  }
  // Kepala, titik putar di pangkal leher (0; 0,1; 0,04).
  const kepala = [
    paint(taperedTube([V(0, -0.012, -0.006), V(0, 0.02, 0.012), V(0, 0.042, 0.016)], 0.026, 0.017, { segments: 5, radial: 9, lump: 0 }), warna),
    ball(0.0205, warna, [0, 0.05, 0.018], 10),
    paint(place(new THREE.ConeGeometry(0.0065, 0.02, 6), { p: [0, 0.047, 0.044], r: [Math.PI / 2, 0, 0] }), '#e8a03a'),
    ball(0.0035, '#1c1612', [0.0165, 0.055, 0.027], 6),
    ball(0.0035, '#1c1612', [-0.0165, 0.055, 0.027], 6),
  ];
  if (!kecil) {
    for (let i = 0; i < 3; i++) kepala.push(daun([0, 0.074 - Math.abs(i - 1) * 0.004, 0.006 + i * 0.011], [0, 0, 0], [0.004, 0.01, 0.007], '#c83a2e'));
    kepala.push(daun([0, 0.032, 0.036], [0, 0, 0], [0.004, 0.009, 0.005], '#c83a2e'));
  }
  return { badan: gabung(badan), kepala: gabung(kepala) };
}

/** Lentera air: rakit kayu dan kertas berpola. */
export function lenteraAir(kertas = '#f6d6a0') {
  const body = [box(0.15, 0.018, 0.15, W.mid, [0, 0.009, 0]), box(0.12, 0.01, 0.12, W.dark, [0, 0.022, 0])];
  for (const x of [-1, 1]) for (const z of [-1, 1]) body.push(box(0.008, 0.125, 0.008, W.dark, [x * 0.047, 0.085, z * 0.047]));
  const glow = paint(place(new THREE.BoxGeometry(0.088, 0.105, 0.088), { p: [0, 0.082, 0] }), kertas);
  return { body: gabung(body), glow: gabung([glow]) };
}

/** Papan pengumuman beratap dengan kertas-kertas acara (gambar saja, tanpa huruf). */
export function papanAcara() {
  const g = [];
  for (const s of [-1, 1]) g.push(plank(0.045, 0.92, 0.045, W.dark, W.mid, 3 + s, [s * 0.33, 0.46, 0]));
  for (let i = 0; i < 4; i++) g.push(plank(0.64, 0.105, 0.022, W.light, W.pale, 6 + i, [0, 0.4 + i * 0.108, 0]));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.push(plank(0.14, 0.014, 0.12, i % 2 ? '#7a4a34' : '#8a563c', '#a06a48', 20 + i + s, [-0.345 + i * 0.138, 0.925, s * 0.048], [s * 0.5, 0, 0]));
  g.push(plank(0.86, 0.024, 0.03, W.dark, W.mid, 15, [0, 0.96, 0]));
  const kertas = (x, y, w, h, hex, r) => g.push(box(w, h, 0.003, hex, [x, y, 0.0135], [0, 0, r], 0.001));
  const tempel = (geo, x, y, z = 0.016) => g.push(place(geo, { p: [x, y, z] }));
  kertas(-0.15, 0.58, 0.21, 0.27, '#f6ecd6', 0.03);
  kertas(0.12, 0.62, 0.17, 0.2, '#f2d8c4', -0.04);
  kertas(0.17, 0.45, 0.2, 0.1, '#e4ead8', 0.02);
  // Lentera di atas air, lampion, dan daun.
  tempel(box(0.07, 0.085, 0.003, '#e89a4c'), -0.15, 0.6);
  tempel(box(0.1, 0.012, 0.003, '#6d4a2c'), -0.15, 0.55);
  for (const y of [0.525, 0.505]) tempel(box(0.13, 0.007, 0.003, '#6a94b0'), -0.15, y);
  tempel(paint(place(new THREE.CylinderGeometry(0.04, 0.04, 0.003, 18), { r: [Math.PI / 2, 0, 0] }), '#d8553e'), 0.12, 0.62);
  tempel(box(0.036, 0.01, 0.004, '#3a2414'), 0.12, 0.663);
  tempel(box(0.036, 0.01, 0.004, '#3a2414'), 0.12, 0.577);
  for (const dx of [-0.05, 0, 0.05]) tempel(place(flowerHeadGeometry('#f0a878').clone(), { r: [Math.PI / 2, 0, 0], s: 0.02 }), 0.17 + dx, 0.45);
  for (const [x, y] of [[-0.15, 0.7], [0.12, 0.705], [0.17, 0.49]]) g.push(ball(0.007, '#c83a2e', [x, y, 0.018], 6));
  return gabung(g);
}

/** Genteng terakota di atas atap sirap yatai (bubungan y 1,085; miring 0,46). */
export function gentengYatai() {
  const g = [];
  const miring = 0.46;
  const panjang = 0.36;
  const warna = ['#c8694a', '#b85a3e', '#d47c58', '#c06245'];
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const u = ((k + 0.5) / 4) * panjang;
      const y = 1.118 - u * Math.sin(miring) - k * 0.001;
      const z = s * (u * Math.cos(miring) + 0.012);
      for (let i = 0; i < 11; i++) {
        g.push(box(0.108, 0.016, panjang / 4 + 0.016, warna[(i * 3 + k * 2 + (s > 0)) % 4], [-0.565 + i * 0.113, y, z], [s * (miring + 0.05), 0, 0], 0.005));
      }
    }
  }
  g.push(paint(place(new THREE.CylinderGeometry(0.026, 0.026, 1.27, 10), { p: [0, 1.13, 0], r: [0, 0, Math.PI / 2] }), '#a34d34'));
  return gabung(g);
}
