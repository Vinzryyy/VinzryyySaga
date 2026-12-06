/**
 * Benda taman kit untuk tinggi mata: semak berbunga, batu berlumut,
 * tunggul kayu dengan tunas, tepi telaga alami dan bunga teratai.
 * Tiap bentuk satu geometri berwarna per verteks (satu mesh, satu
 * material `vertexColors`), dibuat sekali lalu disimpan di cache modul
 * dan dipasang lewat prop: <mesh geometry={shrubGeometry(3)}>. R3F tidak
 * men-dispose geometri lewat prop, jadi aman dipakai berulang.
 *
 * Menggantikan sisa masa kering yang masih tampil setelah kota pulih:
 * bola krem berbunga satu, kumpulan ikosahedron bersudut, tunggul hitam
 * dan bibir telaga berupa silinder cokelat gelap.
 */
import * as THREE from 'three';
import { makeRng, smoothstep, wave3 } from './rng';
import { blobGeometry, merge, place, rockGeometry, taperedTube } from './geometry';
import { flowerHeadGeometry } from './flowerHead';
import { mixHex, paint, paintBy, towardHex } from './paint';

const V = THREE.Vector3;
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

const _up = new V(0, 1, 0);
const _dir = new V();
const _q = new THREE.Quaternion();

/** Batu kasar dengan lumut di bagian yang menghadap ke atas. Jari-jari ±0,5. */
export function mossyRockGeometry(seed = 1, { moss = 0.5, stone = '#837a6c', stoneLight = '#a59c8d', mossColor = '#667f3f' } = {}) {
  return memo(`mrock:${seed}:${moss}:${stone}`, () => {
    const g = rockGeometry(0.5, seed, { detail: 2, amount: 0.26, flatten: 0.72 });
    return paintBy(g, (x, y, z, nx, ny) => {
      const n = wave3(x * 6 + seed, y * 6, z * 6 - seed);
      const c = mixHex(stone, stoneLight, 0.5 + 0.9 * n);
      // Bagian bawah sedikit lebih gelap (tanah lembap, bayangan kontak).
      towardHex(c, '#4e463b', smoothstep(-0.05, -0.32, y) * 0.45);
      const m = moss < 1 ? smoothstep(moss - 0.2, moss + 0.18, ny + 0.35 * n) : 0;
      return towardHex(c, mossColor, m * 0.92);
    });
  });
}

/** Tumpukan tiga batu berlumut (pengganti tumpukan ikosahedron). */
export function stonePileGeometry(seed = 1) {
  return memo(`pile:${seed}`, () => {
    const defs = [
      { p: [0, 0.16, 0], s: [0.66, 0.5, 0.6], r: [0, 0.2, 0] },
      { p: [0.36, 0.11, 0.1], s: [0.46, 0.36, 0.44], r: [0.25, 0.9, 0] },
      { p: [-0.22, 0.085, -0.2], s: [0.38, 0.3, 0.4], r: [0, 1.7, 0.15] },
    ];
    return merge(
      defs.map((d, i) => place(mossyRockGeometry(seed * 7 + i).clone(), d)),
      KEEP,
    );
  });
}

/**
 * Semak rimbun berbunga: lima gumpalan daun (gelap di bawah, terang di
 * puncak) dan beberapa kepala bunga lima kelopak yang menghadap keluar.
 * Lebar ±0,7, tinggi ±0,58, alas di y = 0.
 */
export function shrubGeometry(seed = 1, { bloom = '#f4b8c8', blooms = 6, leafDark = '#3f6230', leafLight = '#86ad58' } = {}) {
  return memo(`shrub:${seed}:${bloom}:${blooms}`, () => {
    const rng = makeRng(seed * 53 + 11);
    const lobes = [
      { p: [0, 0.27, 0], r: 0.3 },
      { p: [0.2, 0.19, 0.06], r: 0.2 },
      { p: [-0.18, 0.18, -0.05], r: 0.21 },
      { p: [0.03, 0.17, 0.2], r: 0.18 },
      { p: [-0.05, 0.19, -0.21], r: 0.18 },
    ];
    const foliage = merge(
      lobes.map((L, i) => place(blobGeometry(L.r, seed + i * 2.3, { detail: 2, amount: 0.2, squash: 0.86 }), { p: L.p })),
    );
    paintBy(foliage, (x, y, z, nx, ny) => {
      const n = wave3(x * 9 + seed, y * 9, z * 9);
      const t = smoothstep(0.0, 0.52, y) * 0.7 + 0.2 * (0.5 + 0.5 * ny) + 0.25 * n;
      return mixHex(leafDark, leafLight, t);
    });
    const parts = [foliage];
    for (let k = 0; k < blooms; k++) {
      const a = (k / blooms) * Math.PI * 2 + rng() * 0.8;
      const el = 0.3 + rng() * 0.9;
      _dir.set(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
      const f = flowerHeadGeometry(bloom).clone();
      f.scale(0.07 + rng() * 0.02, 0.07 + rng() * 0.02, 0.07 + rng() * 0.02);
      _q.setFromUnitVectors(_up, _dir);
      f.applyQuaternion(_q);
      f.translate(_dir.x * 0.29, 0.27 + _dir.y * 0.245, _dir.z * 0.29);
      parts.push(f);
    }
    return merge(parts, KEEP);
  });
}

/**
 * Tunggul kayu: kulit kayu beralur, akar menjalar, muka potong dengan
 * lingkar tahun, sepetak lumut dan satu tunas berdaun. Jari-jari ±0,27,
 * tinggi muka potong 0,34 (sama dengan tunggul lama).
 */
export function stumpGeometry(seed = 1) {
  return memo(`stump:${seed}`, () => {
    const rng = makeRng(seed * 91 + 5);
    const bark = '#5a412e';
    const barkLight = '#7d5d40';
    const H = 0.34;
    const R0 = 0.27;
    const R1 = 0.22;
    const parts = [];

    const trunk = taperedTube([new V(0, -0.04, 0), new V(0, H * 0.5, 0), new V(0.01, H, 0)], R0, R1, {
      segments: 4,
      radial: 16,
      lump: 0.07,
    });
    paintBy(trunk, (x, y, z) => {
      const a = Math.atan2(z, x);
      const n = Math.sin(a * 23 + Math.sin(y * 9) * 0.6) * 0.5 + wave3(x * 20, y * 5, z * 20) * 0.5;
      return mixHex(bark, barkLight, 0.45 + 0.55 * n);
    });
    parts.push(trunk);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rng() * 0.7;
      const rr = R0 * (1.6 + rng() * 0.5);
      const c = Math.cos(a);
      const s = Math.sin(a);
      const root = taperedTube(
        [new V(c * R0 * 0.45, 0.15, s * R0 * 0.45), new V(c * rr * 0.62, 0.05, s * rr * 0.62), new V(c * rr, -0.03, s * rr)],
        0.085,
        0.022,
        { segments: 5, radial: 7, lump: 0.05 },
      );
      parts.push(paint(root, bark));
    }

    // Muka potong: cincin konsentris (8 lingkar) bergantian terang/gelap,
    // tepi luar kulit kayu.
    const RINGS = 8;
    const top = new THREE.RingGeometry(0.0005, R1 * 1.04, 22, RINGS);
    top.rotateX(-Math.PI / 2);
    top.translate(0.01, H + 0.004, 0);
    paintBy(top, (x, y, z) => {
      const r = Math.hypot(x - 0.01, z) / (R1 * 1.04);
      const k = Math.round(r * RINGS);
      const c = mixHex('#cfa874', '#a98250', k % 2 ? 0.75 : 0.1);
      return towardHex(c, bark, smoothstep(0.82, 0.98, r));
    });
    parts.push(top);

    const mossG = blobGeometry(0.11, seed, { detail: 2, amount: 0.25, squash: 0.32 });
    place(mossG, { p: [R1 * 0.72, H + 0.01, 0.06] });
    parts.push(paint(mossG, '#6a8a43'));

    // Tunas: batang tipis dan empat daun.
    const stemPts = [new V(-0.05, H, 0.03), new V(-0.065, H + 0.13, 0.045), new V(-0.045, H + 0.27, 0.02)];
    parts.push(paint(taperedTube(stemPts, 0.013, 0.006, { segments: 6, radial: 5, lump: 0 }), '#6b5a2c'));
    const leafDefs = [
      { t: 1.0, a: 0.4, tilt: 0.75, s: 1.0 },
      { t: 0.92, a: 2.6, tilt: 0.7, s: 0.9 },
      { t: 0.62, a: 4.3, tilt: 0.45, s: 0.85 },
      { t: 0.42, a: 1.5, tilt: 0.35, s: 0.75 },
    ];
    const curve = new THREE.CatmullRomCurve3(stemPts);
    for (const L of leafDefs) {
      const p = curve.getPointAt(L.t);
      const leaf = new THREE.SphereGeometry(0.5, 8, 4);
      leaf.scale(0.085 * L.s, 0.014, 0.038 * L.s);
      leaf.translate(0.042 * L.s, 0, 0);
      leaf.rotateZ(L.tilt);
      leaf.rotateY(L.a);
      leaf.translate(p.x, p.y, p.z);
      paintBy(leaf, (x, y) => mixHex('#5f9440', '#a6d070', smoothstep(H + 0.1, H + 0.3, y)));
      parts.push(leaf);
    }
    return merge(parts, KEEP);
  });
}

/**
 * Tepi telaga alami: tanggul tanah berumput yang melandai keluar
 * (lathe) plus untaian batu berlumut di bibir air. Ukuran mengikuti
 * bibir lama: air jari-jari 1,4 di y 0,31, kaki tanggul ±2,1.
 */
export function pondEdgeGeometry({ seed = 3, stones = 18, waterR = 1.4, waterY = 0.31 } = {}) {
  return memo(`pond:${seed}:${stones}:${waterR}:${waterY}`, () => {
    const rng = makeRng(seed * 37 + 1);
    // Profil dari kaki luar ke bibir air (y naik), jadi normal menghadap
    // keluar/atas.
    const profile = [
      [2.12, -0.02],
      [2.02, 0.03],
      [1.9, 0.1],
      [1.78, 0.19],
      [1.67, 0.27],
      [1.58, waterY + 0.012],
      [1.48, waterY + 0.006],
      [waterR - 0.04, waterY - 0.03],
      [waterR - 0.12, waterY - 0.08],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const bank = new THREE.LatheGeometry(profile, 56);
    bank.deleteAttribute('uv');
    paintBy(bank, (x, y, z) => {
      const r = Math.hypot(x, z);
      const n = wave3(x * 4 + seed, 0.5, z * 4);
      const grass = mixHex('#6a8838', '#7f9c48', 0.5 + n);
      const earth = smoothstep(1.74 + 0.06 * n, 1.56, r);
      const c = towardHex(grass, '#6e5a3f', earth);
      return towardHex(c, '#43382a', smoothstep(1.5, waterR - 0.04, r));
    });
    const parts = [bank];

    for (let i = 0; i < stones; i++) {
      const a = (i / stones) * Math.PI * 2 + (rng() - 0.5) * 0.18;
      const r = 1.5 + (rng() - 0.5) * 0.07;
      const len = 0.22 + rng() * 0.12;
      const hgt = 0.1 + rng() * 0.07;
      const g = mossyRockGeometry(seed * 11 + i, { moss: 0.62 }).clone();
      place(g, {
        p: [Math.cos(a) * r, waterY + hgt * 0.18, Math.sin(a) * r],
        r: [(rng() - 0.5) * 0.25, -a + Math.PI / 2 + (rng() - 0.5) * 0.4, (rng() - 0.5) * 0.25],
        s: [len, hgt, 0.16 + rng() * 0.06],
      });
      parts.push(g);
    }
    return merge(parts, KEEP);
  });
}

/**
 * Bunga teratai: dua lingkar kelopak runcing yang menangkup (putih di
 * pangkal, merah muda di ujung) dan bonggol biji kuning. Tinggi ±0,5
 * pada skala 1; alas di y = 0.
 */
export function lotusGeometry(seed = 1) {
  return memo(`lotus:${seed}`, () => {
    const parts = [];
    const ringDefs = [
      { n: 8, len: 0.5, wid: 0.2, open: 0.62, lift: 0.04, off: 0 },
      { n: 6, len: 0.4, wid: 0.18, open: 1.05, lift: 0.07, off: 0.4 },
      { n: 5, len: 0.28, wid: 0.15, open: 1.35, lift: 0.1, off: 0.9 },
    ];
    for (const R of ringDefs) {
      for (let k = 0; k < R.n; k++) {
        const a = (k / R.n) * Math.PI * 2 + R.off + seed * 0.37;
        const petal = new THREE.SphereGeometry(0.5, 10, 6);
        petal.scale(R.wid, 0.1, R.len);
        petal.translate(0, 0, R.len * 0.5);
        // Ujung meruncing: lebar menyusut ke arah z, ujung sedikit naik.
        const pos = petal.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const t = Math.max(0, pos.getZ(i) / R.len);
          pos.setX(i, pos.getX(i) * (1 - 0.72 * smoothstep(0.35, 1, t)));
          pos.setY(i, pos.getY(i) + 0.12 * R.len * t * t);
        }
        petal.computeVertexNormals();
        paintBy(petal, (x, y, z) => mixHex('#fbf0f2', '#e47f9f', smoothstep(R.len * 0.25, R.len * 0.95, z)));
        petal.rotateX(-R.open);
        petal.rotateY(a);
        petal.translate(0, R.lift, 0);
        parts.push(petal);
      }
    }
    const pod = new THREE.CylinderGeometry(0.07, 0.05, 0.07, 12);
    pod.translate(0, 0.14, 0);
    parts.push(paint(pod, '#e2c35a'));
    return merge(parts, KEEP);
  });
}
