/**
 * Perabot jalan kit untuk tinggi mata: bangku taman berbilah dan kursi
 * lipat. Dulu bangku = papan dudukan, papan sandaran dan dua balok kaki
 * yang pejal, jadi dari dekat terbaca sebagai kotak kayu.
 *
 * Satu geometri berwarna per verteks per nada warna (natural, aged,
 * painted), dibuat sekali dan dipakai semua bangku lewat prop. Ukuran
 * sama dengan versi lama (bangku 1,2 × 0,32, dudukan ±0,3, sandaran di
 * sisi -z), jadi posisi, rotasi dan lingkaran tabrakan mode jalan tetap.
 */
import * as THREE from 'three';
import { merge, place, roundedBox } from './geometry';
import { mixHex, paint, paintBy } from './paint';

const KEEP = ['position', 'normal', 'color'];
const cache = new Map();
function memo(key, build) {
  let g = cache.get(key);
  if (!g) {
    g = build();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    cache.set(key, g);
  }
  return g;
}

export const FURNITURE_TONES = {
  natural: { slat: '#9a6a44', slatAlt: '#87593a', frame: '#5e3d26' },
  aged: { slat: '#6a4630', slatAlt: '#5a3a26', frame: '#3e281a' },
  painted: { slat: '#dcb383', slatAlt: '#cfa274', frame: '#3b3430' },
};

/** Bilah kayu dengan serat memanjang (warna sedikit belang). */
function slat(w, h, d, base, alt, seed) {
  const g = roundedBox(w, h, d, Math.min(h, d) * 0.3);
  return paintBy(g, (x, y, z) => {
    const n = Math.sin(x * 23 + seed * 3.1) * 0.5 + Math.sin(x * 61 + z * 40 + seed) * 0.3;
    return mixHex(base, alt, 0.5 + 0.5 * n);
  });
}

const BACK_TILT = 0.22;

export function benchGeometry(tone = 'natural') {
  return memo(`bench:${tone}`, () => {
    const t = FURNITURE_TONES[tone] || FURNITURE_TONES.natural;
    const parts = [];
    for (const sx of [-1, 1]) {
      const x = sx * 0.52;
      parts.push(paint(place(roundedBox(0.05, 0.3, 0.05, 0.012), { p: [x, 0.15, 0.11] }), t.frame));
      parts.push(paint(place(roundedBox(0.05, 0.3, 0.05, 0.012), { p: [x, 0.15, -0.11] }), t.frame));
      // Tiang sandaran, miring ke belakang.
      parts.push(paint(place(roundedBox(0.045, 0.42, 0.045, 0.012), { p: [x, 0.47, -0.145], r: [-BACK_TILT, 0, 0] }), t.frame));
      // Rel dudukan depan-belakang.
      parts.push(paint(place(roundedBox(0.05, 0.045, 0.33, 0.012), { p: [x, 0.265, 0] }), t.frame));
      // Sandaran tangan dan tiang penyangganya.
      parts.push(paint(place(roundedBox(0.062, 0.03, 0.3, 0.012), { p: [x + sx * 0.004, 0.445, -0.01] }), t.frame));
      parts.push(paint(place(roundedBox(0.034, 0.16, 0.034, 0.01), { p: [x, 0.36, 0.115] }), t.frame));
      // Palang bawah depan-belakang.
      parts.push(paint(place(roundedBox(0.03, 0.03, 0.22, 0.008), { p: [x, 0.07, 0] }), t.frame));
    }
    parts.push(paint(place(roundedBox(1.0, 0.032, 0.032, 0.01), { p: [0, 0.07, -0.11] }), t.frame));
    // Empat bilah dudukan dengan celah.
    [-0.117, -0.04, 0.037, 0.114].forEach((z, i) => {
      parts.push(place(slat(1.22, 0.032, 0.064, t.slat, t.slatAlt, i), { p: [0, 0.304, z] }));
    });
    // Tiga bilah sandaran di bidang miring tiang sandaran.
    const ax = new THREE.Vector3(0, Math.cos(BACK_TILT), -Math.sin(BACK_TILT));
    const nrm = new THREE.Vector3(0, Math.sin(BACK_TILT), Math.cos(BACK_TILT));
    [-0.035, 0.055, 0.145].forEach((s, i) => {
      const c = new THREE.Vector3(0, 0.47, -0.145).addScaledVector(ax, s).addScaledVector(nrm, 0.034);
      parts.push(place(slat(1.22, 0.064, 0.026, t.slat, t.slatAlt, i + 4), { p: [c.x, c.y, c.z], r: [-BACK_TILT, 0, 0] }));
    });
    return merge(parts, KEEP);
  });
}

/** Kursi lipat: kaki menyilang (dilihat dari samping), dudukan dan sandaran berbilah. */
export function foldingChairGeometry(tone = 'natural') {
  return memo(`chair:${tone}`, () => {
    const t = FURNITURE_TONES[tone] || FURNITURE_TONES.natural;
    const parts = [];
    for (const sx of [-1, 1]) {
      const x = sx * 0.21;
      // Kaki X di bidang samping (y-z).
      parts.push(paint(place(roundedBox(0.03, 0.36, 0.03, 0.009), { p: [x, 0.145, 0], r: [0.5, 0, 0] }), t.frame));
      parts.push(paint(place(roundedBox(0.03, 0.36, 0.03, 0.009), { p: [x, 0.145, 0], r: [-0.5, 0, 0] }), t.frame));
      // Tiang sandaran dari kaki belakang.
      parts.push(paint(place(roundedBox(0.028, 0.36, 0.028, 0.009), { p: [x, 0.43, -0.17], r: [-0.12, 0, 0] }), t.frame));
      // Rel dudukan.
      parts.push(paint(place(roundedBox(0.03, 0.03, 0.4, 0.008), { p: [x, 0.272, 0] }), t.frame));
    }
    parts.push(paint(place(roundedBox(0.42, 0.024, 0.024, 0.007), { p: [0, 0.03, 0.155] }), t.frame));
    parts.push(paint(place(roundedBox(0.42, 0.024, 0.024, 0.007), { p: [0, 0.03, -0.155] }), t.frame));
    [-0.135, -0.045, 0.045, 0.135].forEach((z, i) => {
      parts.push(place(slat(0.5, 0.022, 0.078, t.slat, t.slatAlt, i), { p: [0, 0.295, z] }));
    });
    [0.47, 0.55].forEach((y, i) => {
      parts.push(place(slat(0.48, 0.06, 0.022, t.slat, t.slatAlt, i + 4), { p: [0, y, -0.152 - (y - 0.43) * 0.12], r: [-0.12, 0, 0] }));
    });
    return merge(parts, KEEP);
  });
}

const CRATE_FILLS = {
  oranges: { r: 0.105, a: '#e8892c', b: '#f3a440', pile: '#9a5a1e' },
  apples: { r: 0.1, a: '#b8322a', b: '#cf5038', c: '#9aa83e', pile: '#6e2a1c' },
  greens: { r: 0.135, a: '#7ea446', b: '#a2c262', pile: '#4c6a2c' },
};

/**
 * Peti kayu berbilah (pasar / pengiriman): tiga bilah per sisi dengan
 * celah, tiang sudut di dalam (terlihat lewat celah), lantai papan.
 * Tertutup = tutup empat papan + cap stempel; terbuka dengan isi
 * (jeruk, apel, sayur) = tumpukan buah di atas, dan "gundukan" gelap di
 * bawahnya supaya celah bilah tidak memperlihatkan peti kosong.
 * Dulu kotak pejal dengan dua strip tipis: dari dekat seperti kardus.
 * Tapak s × s dari dasar, sama dengan versi lama.
 */
export function crateGeometry(tone = 'natural', s = 0.4, fill = null) {
  return memo(`crate:${tone}:${s}:${fill}`, () => {
    const t = FURNITURE_TONES[tone] || FURNITURE_TONES.natural;
    const parts = [];
    const th = 0.055 * s;
    const hs = 0.27 * s;
    const ys = [0.135 * s, 0.5 * s, 0.865 * s];
    let seed = 0;
    for (const y of ys) {
      for (const sz of [-1, 1]) {
        parts.push(place(slat(s, hs, th, t.slat, t.slatAlt, seed++), { p: [0, y, sz * (s / 2 - th / 2)] }));
      }
      for (const sx of [-1, 1]) {
        parts.push(place(slat(s - 2 * th, hs, th, t.slat, t.slatAlt, seed++), { p: [sx * (s / 2 - th / 2), y, 0], r: [0, Math.PI / 2, 0] }));
      }
    }
    const pk = s / 2 - th - 0.045 * s;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        parts.push(paint(new THREE.BoxGeometry(0.09 * s, 0.98 * s, 0.09 * s).translate(sx * pk, 0.49 * s, sz * pk), t.frame));
      }
    }
    const inner = s - 2 * th;
    for (let k = 0; k < 3; k++) {
      const z = -inner / 2 + inner / 6 + (k * inner) / 3;
      parts.push(paint(new THREE.BoxGeometry(inner, 0.04 * s, inner / 3 - 0.012 * s).translate(0, 0.02 * s, z), t.slatAlt));
    }
    const f = fill && CRATE_FILLS[fill];
    if (!f) {
      // Tutup: empat papan dengan celah tipis + stempel bulat di depan.
      for (let k = 0; k < 4; k++) {
        const z = -s / 2 + s / 8 + (k * s) / 4;
        parts.push(place(slat(s, 0.045 * s, s / 4 - 0.014 * s, t.slat, t.slatAlt, 20 + k), { p: [0, s + 0.0225 * s, z] }));
      }
      const ring = new THREE.TorusGeometry(0.075 * s, 0.009 * s, 4, 18);
      ring.translate(0, ys[1], s / 2 + 0.002 * s);
      parts.push(paint(ring, t.frame));
    } else {
      parts.push(paint(new THREE.BoxGeometry(inner - 0.01 * s, 0.7 * s, inner - 0.01 * s).translate(0, 0.39 * s, 0), f.pile));
      const r = f.r * s;
      const n = Math.max(3, Math.round(inner / (r * 2.05)));
      const step = inner / n;
      let i = 0;
      const tint = (k) => (f.c && k % 5 === 2 ? f.c : k % 2 ? f.a : f.b);
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) {
          const jx = Math.sin(i * 12.9898) * 0.12 * r;
          const jy = Math.sin(i * 78.233) * 0.18 * r;
          const g = new THREE.SphereGeometry(r, 8, 6).translate(-inner / 2 + step * (a + 0.5) + jx, 0.74 * s + r * 0.7 + jy, -inner / 2 + step * (b + 0.5) - jx);
          parts.push(paint(g, tint(i++)));
        }
      }
      // Lapisan kedua di tengah: tumpukan membukit.
      for (let a = 0; a < n - 1; a++) {
        for (let b = 0; b < n - 1; b++) {
          if ((a + b) % 2 && n > 3) continue;
          const g = new THREE.SphereGeometry(r * 0.97, 8, 6).translate(-inner / 2 + step * (a + 1), 0.74 * s + r * 2.05, -inner / 2 + step * (b + 1));
          parts.push(paint(g, tint(i++)));
        }
      }
    }
    return merge(parts, KEEP);
  });
}
