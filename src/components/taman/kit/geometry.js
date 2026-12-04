// Geometri kit bentuk: aturan "tidak ada primitif mentah". Balok
// dibulatkan, tiang dan dahan dilancipkan, tajuk dan batu dari bola
// yang didorong noise. Bagian statis digabung (merge) per material
// supaya draw call tetap sedikit.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, wave3 } from './rng';

const _v = new THREE.Vector3();
const _c = new THREE.Vector3();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

/** Balok dengan sudut membulat radius r dan normal yang tepat. */
export function roundedBox(w, h, d, r, sx = 2, sy = 2, sz = 2) {
  const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz);
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  const hd = d / 2 - r;
  for (let i = 0; i < pos.count; i++) {
    _v.fromBufferAttribute(pos, i);
    _c.set(clamp(_v.x, -hw, hw), clamp(_v.y, -hh, hh), clamp(_v.z, -hd, hd));
    _v.sub(_c);
    if (_v.lengthSq() < 1e-12) _v.set(0, 1, 0);
    _v.setLength(r);
    nor.setXYZ(i, _v.x / r, _v.y / r, _v.z / r);
    _v.add(_c);
    pos.setXYZ(i, _v.x, _v.y, _v.z);
  }
  return g;
}

/** Lengkungkan sepanjang x: titik di x = ±half naik setinggi lift. */
export function bendX(g, lift, half) {
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / half;
    pos.setY(i, pos.getY(i) + lift * x * x);
  }
  return g;
}

/** Tabung meruncing dan sedikit bergelombang: batang, dahan, tali. */
export function taperedTube(points, r0, r1, { segments = 20, radial = 8, lump = 0.1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, segments, 1, radial, false);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ring = Math.floor(i / (radial + 1));
    const j = i % (radial + 1);
    const t = ring / segments;
    curve.getPointAt(t, _c);
    const k = (r0 + (r1 - r0) * t) * (1 + lump * Math.sin((j / radial) * Math.PI * 6 + ring * 0.8));
    _v.fromBufferAttribute(pos, i).sub(_c).multiplyScalar(k).add(_c);
    pos.setXYZ(i, _v.x, _v.y, _v.z);
  }
  return g;
}

// Bola tanpa jahitan (ikosahedron yang verteksnya digabung), lalu
// didorong noise. Normal dihitung ulang, jadi nggak ada garis seam.
function displacedSphere(radius, detail, displace) {
  let g = new THREE.IcosahedronGeometry(radius, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    _v.fromBufferAttribute(pos, i);
    displace(_v);
    pos.setXYZ(i, _v.x, _v.y, _v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Gumpalan tajuk / bunga: bola yang benjol-benjol, sedikit pipih. */
export function blobGeometry(radius, seed = 0, { detail = 2, amount = 0.16, squash = 0.85 } = {}) {
  return displacedSphere(radius, detail, (v) => {
    const k = 1 + amount * wave3((v.x / radius) * 1.6 + seed, (v.y / radius) * 1.6, (v.z / radius) * 1.6);
    v.set(v.x * k, v.y * k * squash, v.z * k);
  });
}

/** Batu: bola kasar, dipipihkan, permukaan bersudut lembut. */
export function rockGeometry(radius, seed = 0, { detail = 1, amount = 0.3, flatten = 0.6 } = {}) {
  return displacedSphere(radius, detail, (v) => {
    const n = wave3((v.x / radius) * 2.1 + seed, (v.y / radius) * 2.1 - seed, (v.z / radius) * 2.1);
    const k = 1 + amount * n;
    v.set(v.x * k, v.y * k * flatten, v.z * k);
  });
}

/** Pindah / putar / skala geometri di tempat (sebelum merge). */
export function place(g, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  _e.set(r[0], r[1], r[2]);
  _q.setFromEuler(_e);
  if (Array.isArray(s)) _s.set(s[0], s[1], s[2]);
  else _s.set(s, s, s);
  _m.compose(_p.set(p[0], p[1], p[2]), _q, _s);
  g.applyMatrix4(_m);
  return g;
}

/**
 * Gabung banyak geometri jadi satu (satu draw call). Atribut disamakan
 * dulu: cuma position + normal yang dipakai material kit, dan campuran
 * indexed/non-indexed dijadikan non-indexed.
 */
export function merge(list, keep = ['position', 'normal']) {
  const anyNonIndexed = list.some((g) => !g.index);
  const ready = list.map((g) => {
    const out = anyNonIndexed && g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(out.attributes)) {
      if (!keep.includes(name)) out.deleteAttribute(name);
    }
    return out;
  });
  const merged = mergeGeometries(ready, false);
  for (const g of list) g.dispose();
  for (const g of ready) g.dispose();
  return merged;
}

/**
 * Pengganti BoxGeometry dengan tepi miring (bevel) yang sempit: muka tetap
 * datar, tapi tiap rusuk menangkap cahaya seperti kayu atau batu asli.
 * Grid 3×3 per muka; garis dalam digeser ke ±(setengah − r), lalu titik
 * di rusuk didorong ke busur berjari-jari r. 108 segitiga per kotak.
 * r otomatis relatif ukuran kotak, jadi papan tipis hampir tanpa bevel.
 */
export function autoBevel(w, h, d) {
  const minDim = Math.min(w, h, d);
  const maxDim = Math.max(w, h, d);
  return Math.min(minDim * 0.16, maxDim * 0.04);
}

// Urutan muka BoxGeometry (px, nx, py, ny, pz, nz): sumbu u/v teksturnya,
// arahnya, dan lebar/tinggi muka. Dipakai untuk menghitung ulang UV
// setelah garis grid dalam digeser, supaya tekstur di muka tidak melar.
const BOX_FACES = [
  { u: 2, ud: -1, v: 1, vd: -1, W: 2, H: 1 },
  { u: 2, ud: 1, v: 1, vd: -1, W: 2, H: 1 },
  { u: 0, ud: 1, v: 2, vd: 1, W: 0, H: 2 },
  { u: 0, ud: 1, v: 2, vd: -1, W: 0, H: 2 },
  { u: 0, ud: 1, v: 1, vd: -1, W: 0, H: 1 },
  { u: 0, ud: -1, v: 1, vd: -1, W: 0, H: 1 },
];

export function bevelBoxInPlace(g, w, h, d, r) {
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const uv = g.attributes.uv;
  const dims = [Math.abs(w), Math.abs(h), Math.abs(d)];
  const perFace = pos.count / 6;
  const H = [Math.abs(w) / 2, Math.abs(h) / 2, Math.abs(d) / 2];
  const R = Math.max(0, Math.min(r, H[0] * 0.49, H[1] * 0.49, H[2] * 0.49));
  if (R <= 0) return g;
  const inner = [H[0] - R, H[1] - R, H[2] - R];
  const a = [0, 0, 0];
  for (let i = 0; i < pos.count; i++) {
    a[0] = pos.getX(i);
    a[1] = pos.getY(i);
    a[2] = pos.getZ(i);
    for (let k = 0; k < 3; k++) {
      if (Math.abs(a[k]) < H[k] - 1e-7) a[k] = Math.sign(a[k]) * inner[k];
    }
    if (uv && Number.isInteger(perFace)) {
      const F = BOX_FACES[Math.floor(i / perFace)];
      uv.setXY(i, (a[F.u] * F.ud) / dims[F.W] + 0.5, 0.5 - (a[F.v] * F.vd) / dims[F.H]);
    }
    _c.set(clamp(a[0], -inner[0], inner[0]), clamp(a[1], -inner[1], inner[1]), clamp(a[2], -inner[2], inner[2]));
    _v.set(a[0], a[1], a[2]).sub(_c);
    if (_v.lengthSq() < 1e-14) {
      _v.fromBufferAttribute(nor, i);
    } else {
      _v.normalize();
    }
    nor.setXYZ(i, _v.x, _v.y, _v.z);
    _v.multiplyScalar(R).add(_c);
    pos.setXYZ(i, _v.x, _v.y, _v.z);
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  if (uv) uv.needsUpdate = true;
  return g;
}

export class TownBoxGeometry extends THREE.BoxGeometry {
  // Argumen ke-4 dst. dari <boxGeometry args> (segmen) diabaikan; bevel
  // bisa dipaksa lewat argumen ke-7 kalau perlu.
  constructor(width = 1, height = 1, depth = 1, _sx, _sy, _sz, bevel) {
    super(width, height, depth, 3, 3, 3);
    this.type = 'TownBoxGeometry';
    bevelBoxInPlace(this, width, height, depth, bevel ?? autoBevel(Math.abs(width), Math.abs(height), Math.abs(depth)));
  }
}

/**
 * Pengganti CylinderGeometry dengan tepi tutup yang membulat sempit.
 * Urutan grup sama dengan CylinderGeometry (0 badan, 1 tutup atas,
 * 2 tutup bawah) dan UV tutupnya planar seperti aslinya, jadi material
 * array dan tekstur tutup tetap jalan. Silinder terbuka, potongan
 * (thetaLength < 2π) atau kerucut memakai CylinderGeometry biasa.
 */
export class TownCylinderGeometry extends THREE.BufferGeometry {
  constructor(
    radiusTop = 1,
    radiusBottom = 1,
    height = 1,
    radialSegments = 32,
    heightSegments = 1,
    openEnded = false,
    thetaStart = 0,
    thetaLength = Math.PI * 2,
    bevel,
  ) {
    super();
    this.type = 'TownCylinderGeometry';
    this.parameters = { radiusTop, radiusBottom, height, radialSegments, heightSegments, openEnded, thetaStart, thetaLength };
    const seg = Math.max(3, Math.floor(radialSegments));
    const hSeg = Math.max(1, Math.floor(heightSegments));
    const minR = Math.min(radiusTop, radiusBottom);
    if (openEnded || thetaLength < Math.PI * 2 - 1e-6 || minR <= 0 || height <= 0) {
      this.copy(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, seg, hSeg, openEnded, thetaStart, thetaLength));
      return;
    }
    const b = Math.min(bevel ?? Math.min(minR * 0.2, height * 0.1), minR * 0.45, height * 0.45);
    const hh = height / 2;
    const slope = (radiusBottom - radiusTop) / height;
    const sl = Math.hypot(1, slope);
    const side = [1 / sl, slope / sl];
    const norm2 = (x, y) => {
      const l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    };
    const midTop = norm2(side[0], side[1] + 1);
    const midBot = norm2(side[0], side[1] - 1);
    const k = 1 - Math.SQRT1_2; // titik tengah busur 45°
    // [x, y, nx, ny, uvMode] — uvMode: 1 tutup atas, -1 tutup bawah, 0 badan
    const top = [
      [0, hh, 0, 1],
      [radiusTop - b, hh, 0, 1],
      [radiusTop - b * k, hh - b * k, midTop[0], midTop[1]],
      [radiusTop, hh - b, side[0], side[1]],
    ];
    const body = [];
    for (let j = 0; j <= hSeg; j++) {
      const t = j / hSeg;
      body.push([radiusTop + (radiusBottom - radiusTop) * t, hh - b - (height - 2 * b) * t, side[0], side[1], 1 - t]);
    }
    const bottom = [
      [radiusBottom, -hh + b, side[0], side[1]],
      [radiusBottom - b * k, -hh + b * k, midBot[0], midBot[1]],
      [radiusBottom - b, -hh, 0, -1],
      [0, -hh, 0, -1],
    ];
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const addRows = (rows, mode, rCap) => {
      const base = positions.length / 3;
      rows.forEach((row) => {
        const [x, y, nx, ny, v] = row;
        for (let i = 0; i <= seg; i++) {
          const u = i / seg;
          const th = u * thetaLength + thetaStart;
          const s = Math.sin(th);
          const c = Math.cos(th);
          positions.push(x * s, y, x * c);
          normals.push(nx * s, ny, nx * c);
          if (mode === 0) {
            uvs.push(u, v);
          } else {
            const q = Math.min(1, x / rCap);
            uvs.push(c * 0.5 * q + 0.5, s * 0.5 * mode * q + 0.5);
          }
        }
      });
      const start = indices.length;
      for (let r = 0; r < rows.length - 1; r++) {
        for (let i = 0; i < seg; i++) {
          const a = base + r * (seg + 1) + i;
          const bb = a + seg + 1;
          const cc = bb + 1;
          const d = a + 1;
          indices.push(a, bb, d, bb, cc, d);
        }
      }
      return [start, indices.length - start];
    };
    const gBody = addRows(body, 0, 1);
    const gTop = addRows(top, 1, radiusTop);
    const gBot = addRows(bottom, -1, radiusBottom);
    this.setIndex(indices);
    this.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    this.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    this.addGroup(gBody[0], gBody[1], 0);
    this.addGroup(gTop[0], gTop[1], 1);
    this.addGroup(gBot[0], gBot[1], 2);
  }
}
