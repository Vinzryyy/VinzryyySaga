/**
 * Jalan setapak Peta (revamp), sesuai konsep: "jalan setapak
 * menghubungkan semuanya ke pohon aprikot besar di tengah".
 *
 * - Alun-alun: cakram tanah padat di kaki Pohon Terakhir, tepinya
 *   bergelombang dan memudar ke rumput.
 * - Jalan: pita tanah dari alun-alun ke tiap landmark (lengkung pelan,
 *   menyempit ke ujung). Tepi memudar lewat alpha per-vertex, warna
 *   sedikit acak per-vertex supaya terbaca seperti tanah terinjak, bukan
 *   garis gambar. Ujung jalan masuk ke bawah alas landmark, jadi
 *   sambungannya tidak kelihatan.
 * - Kerikil kecil di tepi jalan (satu mesh gabungan).
 *
 * Koordinat landmark mengikuti landmarks/ (Peta*.jsx): Gerbang (0,8), Menara Jam
 * (0,−8), Telaga (−7,−1), Perpustakaan (7,−1), Panggung (5,5).
 * Total dua draw call.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { townMaterial } from '../kit/materials';
import { merge, place } from '../kit/geometry';
import { kitRock } from '../kit/treeParts';
import { makeRng, smoothstep } from '../kit/rng';

// Sedikit di atas dataran pulau (y 0), di bawah aura pohon (0.02) dan
// alas landmark (0.025–0.05).
const PATH_Y = 0.012;

// [x, z] dari → ke; bend = geser samping di tengah jalan; w = lebar awal/akhir.
const ROUTES = [
  // Ke Gerbang, menyusuri batu-batu Lorong Masuk (x ±0.3).
  { from: [0, 1.9], to: [0, 8.3], bend: 0.06, w: [1.0, 0.86] },
  { from: [0, -1.9], to: [0, -6.6], bend: -0.5, w: [0.95, 0.8] },
  { from: [-1.9, -0.3], to: [-4.6, -0.85], bend: 0.42, w: [0.95, 0.76] },
  { from: [1.9, -0.3], to: [4.9, -0.85], bend: -0.4, w: [0.95, 0.8] },
  { from: [1.45, 1.45], to: [3.5, 3.5], bend: 0.3, w: [0.9, 0.76] },
];

const PLAZA_R = 2.3;
const PLAZA_FEATHER = 0.5;

const C_EDGE = new THREE.Color('#87714d');
const C_MID = new THREE.Color('#a3875b');
const C_WORN = new THREE.Color('#b69b6e');

// Penampang jalan: kiri → kanan.
const CROSS_K = [-1, -0.52, 0, 0.52, 1];
const CROSS_A = [0, 0.9, 1, 0.9, 0];
const CROSS_C = [C_EDGE, C_MID, C_WORN, C_MID, C_EDGE];

function buildGround(isMobile) {
  const rng = makeRng(5150);
  const pos = [];
  const col = [];
  const idx = [];
  const tmp = new THREE.Color();
  const vert = (x, z, c, a, jitter = 0.12) => {
    pos.push(x, PATH_Y, z);
    tmp.copy(c).multiplyScalar(1 + (rng() - 0.5) * jitter);
    col.push(tmp.r, tmp.g, tmp.b, a);
    return pos.length / 3 - 1;
  };
  // Segitiga selalu menghadap ke atas, apa pun urutan titiknya.
  const tri = (a, b, c) => {
    const ux = pos[b * 3] - pos[a * 3];
    const uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3];
    const vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    if (uz * vx - ux * vz >= 0) idx.push(a, b, c);
    else idx.push(a, c, b);
  };

  // --- alun-alun
  const NA = isMobile ? 48 : 96;
  const center = vert(0, 0, C_WORN, 1, 0);
  const ringR = (th, f) => {
    const wob = 0.16 * Math.sin(3 * th + 1.1) + 0.09 * Math.sin(7 * th + 2.3);
    return f * (PLAZA_R + wob);
  };
  // Cincin: [faktor radius, tambahan feather, alpha, warna]
  const RINGS = [
    [0.45, 0, 1, C_WORN],
    [0.8, 0, 1, C_MID],
    [1, 0, 0.92, C_MID],
    [1, PLAZA_FEATHER, 0, C_EDGE],
  ];
  const rings = RINGS.map(([f, extra, a, c]) => {
    const ids = [];
    for (let i = 0; i < NA; i++) {
      const th = (i / NA) * Math.PI * 2;
      const r = ringR(th, f) + extra * (0.7 + 0.6 * rng());
      ids.push(vert(Math.cos(th) * r, Math.sin(th) * r, c, a));
    }
    return ids;
  });
  for (let i = 0; i < NA; i++) {
    const n = (i + 1) % NA;
    tri(center, rings[0][i], rings[0][n]);
    for (let k = 0; k < rings.length - 1; k++) {
      const a = rings[k][i];
      const b = rings[k][n];
      const c = rings[k + 1][i];
      const d = rings[k + 1][n];
      tri(a, c, b);
      tri(b, c, d);
    }
  }

  // --- jalan
  const step = isMobile ? 0.2 : 0.12;
  const pebbles = [];
  ROUTES.forEach((route, ri) => {
    const [x0, z0] = route.from;
    const [x2, z2] = route.to;
    const dx = x2 - x0;
    const dz = z2 - z0;
    const len = Math.hypot(dx, dz);
    // Titik kontrol kuadratik: tengah + tegak lurus × 2·bend.
    const px = -dz / len;
    const pz = dx / len;
    const x1 = (x0 + x2) / 2 + px * route.bend * 2;
    const z1 = (z0 + z2) / 2 + pz * route.bend * 2;
    const n = Math.max(8, Math.ceil(len / step));
    const phase = ri * 1.7;
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const mt = 1 - t;
      const cx = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
      const cz = mt * mt * z0 + 2 * mt * t * z1 + t * t * z2;
      let tx = 2 * mt * (x1 - x0) + 2 * t * (x2 - x1);
      let tz = 2 * mt * (z1 - z0) + 2 * t * (z2 - z1);
      const tl = Math.hypot(tx, tz) || 1;
      tx /= tl;
      tz /= tl;
      const nx = -tz;
      const nz = tx;
      const s = t * len;
      const half =
        0.5 * (route.w[0] + (route.w[1] - route.w[0]) * t) * (1 + 0.1 * Math.sin(s * 2.3 + phase));
      // Masuk pelan dari alun-alun, memudar di ujung (bawah alas landmark).
      const fade = smoothstep(0, 0.45, s) * (1 - smoothstep(0.86, 1, t));
      const row = CROSS_K.map((k, j) => {
        const wob = j === 0 || j === 4 ? 1 + 0.16 * Math.sin(s * 3.1 + phase + j) + 0.08 * (rng() - 0.5) : 1;
        const o = k * half * wob;
        return vert(cx + nx * o, cz + nz * o, CROSS_C[j], CROSS_A[j] * fade);
      });
      if (prev) {
        for (let j = 0; j < 4; j++) {
          tri(prev[j], row[j], prev[j + 1]);
          tri(prev[j + 1], row[j], row[j + 1]);
        }
      }
      prev = row;

      // Kerikil di tepi, tidak di dekat alun-alun.
      const every = isMobile ? 9 : 5;
      if (i % every === 2 && s > 0.9 && t < 0.92 && rng() < 0.75) {
        const side = rng() < 0.5 ? -1 : 1;
        const o = side * half * (1.0 + rng() * 0.35);
        const sz = 0.045 + rng() * 0.05;
        pebbles.push(
          place(kitRock(60 + (pebbles.length % 6)).clone(), {
            p: [cx + nx * o, PATH_Y + sz * 0.18, cz + nz * o],
            r: [0, rng() * Math.PI * 2, 0],
            s: [sz, sz * 0.6, sz * 0.85],
          }),
        );
      }
    }
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const normals = new Float32Array(pos.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  // itemSize 4 → three memakai alpha per-vertex (USE_COLOR_ALPHA).
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return { ground: g, pebbles: pebbles.length ? merge(pebbles) : null };
}

/**
 * Topeng jalan + alun-alun di grid n × n (sel `cell`, dari −half): 1 =
 * di atas jalan atau alun-alun (+ margin). Bentuknya sama dengan
 * buildGround (tanpa acak); dipakai padang rumput supaya helai tidak
 * tumbuh di tengah jalan.
 */
export function petaPathMask(n, cell, half, margin = 0) {
  const mask = new Uint8Array(n * n);
  const mark = (x, z, r) => {
    const i0 = Math.max(0, Math.floor((x - r + half) / cell));
    const i1 = Math.min(n - 1, Math.floor((x + r + half) / cell));
    const j0 = Math.max(0, Math.floor((z - r + half) / cell));
    const j1 = Math.min(n - 1, Math.floor((z + r + half) / cell));
    for (let j = j0; j <= j1; j++) {
      const cz = -half + (j + 0.5) * cell;
      for (let i = i0; i <= i1; i++) {
        const cx = -half + (i + 0.5) * cell;
        if ((cx - x) ** 2 + (cz - z) ** 2 <= r * r) mask[j * n + i] = 1;
      }
    }
  };
  // Alun-alun: tepi bergelombang + setengah feather.
  const R = PLAZA_R + 0.3 + PLAZA_FEATHER * 0.5 + margin;
  for (let j = 0; j < n; j++) {
    const cz = -half + (j + 0.5) * cell;
    if (Math.abs(cz) > R) continue;
    for (let i = 0; i < n; i++) {
      const cx = -half + (i + 0.5) * cell;
      const th = Math.atan2(cz, cx);
      const wob = 0.16 * Math.sin(3 * th + 1.1) + 0.09 * Math.sin(7 * th + 2.3);
      if (Math.hypot(cx, cz) <= PLAZA_R + wob + PLAZA_FEATHER * 0.5 + margin) mask[j * n + i] = 1;
    }
  }
  ROUTES.forEach((route, ri) => {
    const [x0, z0] = route.from;
    const [x2, z2] = route.to;
    const dx = x2 - x0;
    const dz = z2 - z0;
    const len = Math.hypot(dx, dz);
    const x1 = (x0 + x2) / 2 + (-dz / len) * route.bend * 2;
    const z1 = (z0 + z2) / 2 + (dx / len) * route.bend * 2;
    const steps = Math.ceil(len / 0.05);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const cx = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
      const cz = mt * mt * z0 + 2 * mt * t * z1 + t * t * z2;
      const halfW = 0.5 * (route.w[0] + (route.w[1] - route.w[0]) * t) * (1 + 0.1 * Math.sin(t * len * 2.3 + ri * 1.7));
      mark(cx, cz, halfW + margin);
    }
  });
  return mask;
}

export default function PetaPaths({ isMobile }) {
  const { ground, pebbles } = useMemo(() => buildGround(isMobile), [isMobile]);
  const groundMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        roughness: 1,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      }),
    [],
  );
  const pebbleMat = useMemo(
    () => townMaterial('#8e8679', { roughness: 0.9, amp: 0.2, dirt: 0.3, scale: 6 }),
    [],
  );
  useEffect(
    () => () => {
      ground.dispose();
      pebbles?.dispose();
    },
    [ground, pebbles],
  );
  useEffect(
    () => () => {
      groundMat.dispose();
      pebbleMat.dispose();
    },
    [groundMat, pebbleMat],
  );
  return (
    <group>
      {/* Menerima bayangan pohon & bangunan, tidak ikut membuat bayangan. */}
      <mesh geometry={ground} material={groundMat} receiveShadow userData={{ noCast: true }} raycast={() => null} />
      {pebbles && (
        <mesh geometry={pebbles} material={pebbleMat} userData={{ noShadow: true }} raycast={() => null} />
      )}
    </group>
  );
}
