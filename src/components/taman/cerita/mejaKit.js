/** Geometri meja panjang dan hidangannya, dalam bingkai meja (lihat mejaPanjang.js). */
import * as THREE from 'three';
import { merge, place, roundedBox, taperedTube } from '../kit/geometry';
import { mixHex, paint } from '../kit/paint';
import { makeRng } from '../kit/rng';
import { MEJA, TAMU } from './mejaPanjang';

const KEEP = ['position', 'normal', 'color'];
const Y = MEJA.tinggi;
const kotak = (w, h, d, c, p, r = [0, 0, 0], b = 0.008) => paint(place(roundedBox(w, h, d, b), { p, r }), c);
const bola = (r, c, p, s = 1) => paint(place(new THREE.SphereGeometry(r, 14, 10), { p, s }), c);
const batang = (r, h, c, p, rot = [0, 0, 0]) => paint(place(new THREE.CylinderGeometry(r, r, h, 8), { p, r: rot }), c);
const putar = (titik, c, p, n = 28) => paint(place(new THREE.LatheGeometry(titik.map(([r, y]) => new THREE.Vector2(r, y)), n), { p }), c);

export function mejaGeo() {
  const g = [];
  const L = MEJA.panjang;
  for (let i = 0; i < 4; i++) g.push(kotak(L, 0.028, MEJA.lebar / 4 - 0.004, ['#b57a45', '#c08850', '#b98049', '#c48d57'][i], [0, Y - 0.014, (i - 1.5) * (MEJA.lebar / 4)]));
  for (const s of [-1, 1]) {
    g.push(kotak(0.05, 0.04, MEJA.lebar - 0.04, '#8f5a31', [s * (L / 2 - 0.16), Y - 0.046, 0]));
    for (const t of [-1, 1]) g.push(kotak(0.045, Y - 0.05, 0.045, '#8f5a31', [s * (L / 2 - 0.16), (Y - 0.05) / 2, t * 0.14], [t * 0.12, 0, 0]));
  }
  g.push(kotak(L - 0.36, 0.035, 0.035, '#8f5a31', [0, 0.13, 0]));
  // Taplak panjang bergaris, menjuntai di kedua ujung.
  g.push(kotak(L + 0.012, 0.005, 0.19, '#fbf2dc', [0, Y + 0.002, 0], [0, 0, 0], 0.002));
  for (const t of [-1, 1]) {
    g.push(kotak(L + 0.014, 0.006, 0.014, '#d8694e', [0, Y + 0.002, t * 0.075], [0, 0, 0], 0.002));
    g.push(kotak(0.006, 0.1, 0.19, '#f6ead0', [t * (L / 2 + 0.006), Y - 0.045, 0], [0, 0, t * 0.05], 0.002));
  }
  return merge(g, KEEP);
}
export function bangkuGeo(sandaran = false) {
  const h = MEJA.bangku;
  const g = [kotak(0.27, 0.026, 0.22, sandaran ? '#8a6a4a' : '#c89458', [0, h - 0.013, 0])];
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(kotak(0.028, h - 0.02, 0.028, '#8f5a31', [a * 0.1, (h - 0.02) / 2, b * 0.075], [b * 0.06, 0, -a * 0.06]));
  if (sandaran) {
    // Bangku Nenek dari Gerbang: punya sandaran dan bantal tipis.
    for (const a of [-1, 1]) g.push(kotak(0.024, 0.2, 0.022, '#7a5a3c', [a * 0.115, h + 0.09, -0.115], [-0.08, 0, 0]));
    for (const y of [0.08, 0.15]) g.push(kotak(0.26, 0.036, 0.016, '#8a6a4a', [0, h + y, -0.118], [-0.08, 0, 0]));
    g.push(kotak(0.23, 0.018, 0.18, '#d98a72', [0, h + 0.004, 0], [0, 0, 0], 0.008));
  }
  return merge(g, KEEP);
}
const piring = (p, r = 0.062, c = '#fdf8ec') => putar([[0, 0.004], [r * 0.6, 0.004], [r, 0.013], [r * 1.03, 0.016], [r * 0.62, 0], [0, 0]], c, p);
const gelas = (p, c, isi) => [putar([[0, 0.003], [0.017, 0.003], [0.022, 0.044], [0.0245, 0.044], [0.0195, 0], [0, 0]], c, p, 18), putar([[0.021, 0], [0, 0.0005]], isi, [p[0], p[1] + 0.036, p[2]], 16)];

/** Piring dan gelas tiap orang; kursi pemain juga kebagian. */
export function alatMakanGeo() {
  const g = [];
  const y = Y + 0.005;
  for (const [u, s] of [...TAMU.map((t) => [t.u, Math.sign(t.v)]), [-0.555, 1]]) {
    g.push(piring([u, y - 0.005, s * 0.145], 0.05));
    g.push(...gelas([u + 0.085, y - 0.005, s * 0.15], ['#8fb6c4', '#e0a27a', '#a9bf8a'][Math.abs(Math.round(u * 10)) % 3], '#c98a4a'));
  }
  return merge(g, KEEP);
}
export function hidanganGeo() {
  const g = [];
  const y = Y + 0.005;
  const rng = makeRng(17);
  // Sate berjajar di daun pisang; satu gosong.
  g.push(kotak(0.3, 0.004, 0.115, '#6f9c4a', [-0.12, y + 0.001, 0.0], [0, 0.08, 0], 0.0015), kotak(0.3, 0.005, 0.006, '#9cc06a', [-0.12, y + 0.003, 0.0], [0, 0.08, 0], 0.0015));
  for (let i = 0; i < 8; i++) {
    const x = -0.24 + i * 0.034;
    const gosong = i === 6;
    g.push(batang(0.0022, 0.13, '#d9b67c', [x, y + 0.014, 0.005], [Math.PI / 2, 0, 0]));
    for (let k = 0; k < 4; k++) g.push(paint(place(new THREE.IcosahedronGeometry(0.0125, 1), { p: [x + (rng() - 0.5) * 0.002, y + 0.0145, -0.045 + k * 0.021], s: [1, 0.85, 0.92] }), gosong ? '#2c211c' : mixHex('#a8602c', '#7c3f1e', rng())));
  }
  // Mangkuk buah.
  const b = [0.33, y, 0.0];
  g.push(putar([[0, 0.006], [0.035, 0.006], [0.085, 0.045], [0.09, 0.047], [0.087, 0.05], [0.04, 0.0], [0, 0]], '#7d9fb0', b));
  for (const [x, h, z, r, c] of [[-0.036, 0.047, 0.012, 0.031, '#f0952f'], [0.03, 0.048, 0.022, 0.03, '#d8483a'], [0.006, 0.047, -0.036, 0.031, '#f2a03c'], [-0.002, 0.086, 0.002, 0.029, '#e5573f']]) {
    g.push(bola(r, c, [b[0] + x, y + h, b[2] + z], [1, 0.93, 1]), batang(0.0022, 0.013, '#5a4028', [b[0] + x, y + h + r * 0.95, b[2] + z]));
  }
  // Dango di piring lonjong.
  g.push(piring([0.56, y - 0.004, -0.015], 0.066, '#f3dfd0'));
  for (let i = 0; i < 4; i++) {
    const z = -0.05 + i * 0.024;
    g.push(batang(0.002, 0.105, '#d9b67c', [0.565, y + 0.021, z], [0, 0, Math.PI / 2]));
    ['#f2a2b6', '#fbf4e6', '#9cc46a'].forEach((c, k) => g.push(bola(0.0125, c, [0.535 + k * 0.024, y + 0.022, z])));
  }
  // Kendi air sumur.
  const awal = g.length;
  const k = [-0.42, y, -0.01];
  g.push(putar([[0, 0], [0.036, 0], [0.062, 0.035], [0.06, 0.07], [0.026, 0.103], [0.02, 0.13], [0.029, 0.146], [0.024, 0.148], [0.015, 0.13], [0, 0.128]], '#b9623c', k));
  g.push(putar([[0.0605, 0.05], [0.0632, 0.053], [0.0605, 0.057]], '#e8b088', k));
  g.push(paint(taperedTube([[0.05, 0.062, 0], [0.085, 0.085, 0], [0.1, 0.112, 0]].map((q) => new THREE.Vector3(k[0] + q[0], y + q[1], k[2] + q[2])), 0.014, 0.008, { segments: 10, radial: 8, lump: 0 }), '#a9552f'));
  const pusat = new THREE.Vector3(...k);
  for (const q of g.slice(awal)) q.translate(-pusat.x, -pusat.y, -pusat.z).scale(0.66, 0.66, 0.66).translate(pusat.x, pusat.y, pusat.z);
  return merge(g, KEEP);
}
export const DAUN_WARNA = ['#d98a3c', '#e6b24a', '#c4673a', '#9fae56'];
export function daunGeo(c = DAUN_WARNA[0]) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.03);
  s.quadraticCurveTo(0.028, -0.004, 0, 0.03);
  s.quadraticCurveTo(-0.028, -0.004, 0, -0.03);
  const g = new THREE.ShapeGeometry(s, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 12 * p.getX(i) ** 2 + 3 * p.getY(i) ** 2);
  g.computeVertexNormals();
  g.rotateX(-Math.PI / 2);
  return paint(g, c);
}
/** Beberapa daun yang sudah lebih dulu jatuh di sekitar meja. */
export function daunRebahGeo() {
  const rng = makeRng(29);
  return merge(
    Array.from({ length: 16 }, (_, i) => place(daunGeo(DAUN_WARNA[i % 4]), { p: [(rng() - 0.5) * 2.3, 0.006, (rng() - 0.5) * 1.5], r: [0, rng() * 6, 0] })),
    KEEP,
  );
}
/** Tiang kecil tempat tas pos digantung di peron. */
export function tiangTasGeo() {
  return merge([kotak(0.03, 0.56, 0.03, '#8f5a31', [0, 0.28, 0]), kotak(0.15, 0.022, 0.12, '#7a4a28', [0, 0.011, 0]), kotak(0.022, 0.022, 0.13, '#8f5a31', [0, 0.535, 0.05]), bola(0.013, '#e0b45c', [0, 0.548, 0.112])], KEEP);
}
