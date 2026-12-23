/**
 * Yang menyambung daratan baru: jalan tanah yang mengikuti lereng, jembatan
 * merah kota → Pulau Mimpi, dan dermaga. Letaknya di ../tanah.js.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { merge, place, roundedBox } from '../../kit/geometry';
import { townMaterial } from '../../kit/materials';
import { makeRng } from '../../kit/rng';
import { DERMAGA, JALUR, JEMBATAN, WATER_Y, cityY, jembatanY } from '../tanah';
import { landY } from './layout';

const EDGE = new THREE.Color('#87714d');
const MID = new THREE.Color('#a3875b');
const WORN = new THREE.Color('#b69b6e');
const groundY = (x, z) => Math.max(landY(x, z) ?? -9, cityY(x, z));

/** Pita jalan yang menempel di tanah; pinggirnya memudar ke rumput. */
function buildPaths() {
  const K = [-1, -0.55, 0, 0.55, 1];
  const A = [0, 0.85, 1, 0.85, 0];
  const CC = [EDGE, MID, WORN, MID, EDGE];
  const rng = makeRng(2212);
  const pos = [];
  const col = [];
  const index = [];
  const tmp = new THREE.Color();
  for (const { id, pts, half } of JALUR) {
    const base = pos.length / 3;
    pts.forEach(([x, z], i) => {
      const [ax, az] = pts[Math.max(0, i - 1)];
      const [bx, bz] = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(bx - ax, bz - az) || 1;
      const w = half * (0.92 + 0.16 * Math.sin(i * 0.7));
      const fade = Math.min(1, i / 5, id === 'tur' || id === 'akhir' ? (pts.length - 1 - i) / 7 : 1);
      K.forEach((k, j) => {
        const px = x - ((bz - az) / l) * k * w;
        const pz = z + ((bx - ax) / l) * k * w;
        pos.push(px, groundY(px, pz) + 0.022, pz);
        tmp.copy(CC[j]).multiplyScalar(1 + (rng() - 0.5) * 0.12);
        col.push(tmp.r, tmp.g, tmp.b, A[j] * fade);
      });
      if (i === pts.length - 1) return;
      const o = base + i * 5;
      for (let j = 0; j < 4; j++) index.push(o + j, o + j + 1, o + j + 5, o + j + 1, o + j + 6, o + j + 5);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const box = (w, h, d, p, r) => place(roundedBox(w, h, d, Math.min(w, h, d) * 0.18, 1, 1, 1), { p, r });

function buildWood() {
  const plank = [];
  const post = [];
  const red = [];
  const J = JEMBATAN;
  const yaw = Math.atan2(-J.uz, J.ux);
  const at = (s, side) => [J.a.x + J.ux * s - J.uz * side, J.a.z + J.uz * s + J.ux * side];
  const pitch = (s) => Math.atan2(jembatanY(Math.min(J.len, s + 0.05)) - jembatanY(Math.max(0, s - 0.05)), 0.1);
  const N = Math.round(J.len / 0.2);
  for (let i = 0; i <= N; i++) {
    const s = (i / N) * J.len;
    const [x, z] = at(s, 0);
    plank.push(box(0.17, 0.06, J.half * 2 + 0.1, [x, jembatanY(s) - 0.03, z], [0, yaw, pitch(s)]));
  }
  const R = 16;
  for (const side of [-1, 1]) {
    const o = side * (J.half + 0.02);
    for (let i = 0; i < R; i++) {
      const s = ((i + 0.5) / R) * J.len;
      const [x, z] = at(s, o);
      const len = (J.len / R) * 1.06;
      red.push(box(len, 0.07, 0.08, [x, jembatanY(s) + 0.5, z], [0, yaw, pitch(s)]));
      red.push(box(len, 0.045, 0.045, [x, jembatanY(s) + 0.27, z], [0, yaw, pitch(s)]));
      // Gelagar di bawah papan.
      post.push(box(len, 0.13, 0.1, [x, jembatanY(s) - 0.12, z], [0, yaw, pitch(s)]));
    }
    for (let i = 0; i <= 8; i++) {
      const s = (i / 8) * J.len;
      const [x, z] = at(s, o);
      red.push(box(0.1, 0.68, 0.1, [x, jembatanY(s) + 0.28, z], [0, yaw, 0]));
      red.push(box(0.14, 0.05, 0.14, [x, jembatanY(s) + 0.645, z], [0, yaw, 0]));
      if (i % 2 || i === 0 || i === 8) continue;
      const [px, pz] = at(s, o * 0.88);
      const top = jembatanY(s) - 0.1;
      post.push(box(0.13, top + 2.7, 0.13, [px, (top - 2.7) / 2, pz], [0, yaw, 0]));
    }
  }
  const D = DERMAGA;
  const dyaw = Math.atan2(-D.uz, D.ux);
  const da = (r, side) => [D.ux * r - D.uz * side, D.uz * r + D.ux * side];
  const M = Math.round((D.r1 - D.r0) / 0.2);
  const rng = makeRng(148);
  for (let i = 0; i <= M; i++) {
    const r = D.r0 + (i / M) * (D.r1 - D.r0);
    const w = r > D.r1 - D.headLen ? D.head : D.half;
    const [x, z] = da(r, 0);
    plank.push(box(0.17, 0.05, w * 2 + (rng() - 0.5) * 0.08, [x, D.y - 0.025, z], [0, dyaw + (rng() - 0.5) * 0.02, 0]));
  }
  const pile = (r, side, up) => {
    const [x, z] = da(r, side);
    post.push(box(0.14, up + 1.5, 0.14, [x, D.y + up - (up + 1.5) / 2, z], [0, dyaw + 0.2, 0]));
  };
  for (let r = D.r0 + 1; r < D.r1 - D.headLen; r += 1.5) for (const s of [-1, 1]) pile(r, s * D.half, 0.16);
  for (const s of [-D.head, -D.half, D.half, D.head]) pile(D.r1, s, 0.36);
  for (const s of [-1, 1]) pile(D.r1 - D.headLen, s * D.head, 0.36);
  for (const s of [-1, 1]) {
    const [x, z] = da((D.r0 + D.r1) / 2, s * D.half * 0.8);
    post.push(box(D.r1 - D.r0, 0.1, 0.09, [x, D.y - 0.1, z], [0, dyaw, 0]));
  }
  // Perahu dayung kecil tertambat di sisi dermaga.
  const boat = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
  const [bx, bz] = da(D.r1 - 2.6, -D.half - 0.75);
  post.push(place(boat, { p: [bx, WATER_Y + 0.2, bz], r: [0, dyaw + 0.08, 0], s: [0.95, 0.3, 0.38] }));
  for (const k of [-0.35, 0.3]) plank.push(box(0.16, 0.04, 0.6, [bx + D.ux * k, WATER_Y + 0.15, bz + D.uz * k], [0, dyaw + 0.08, 0]));
  return { plank: merge(plank), post: merge(post), red: merge(red) };
}

export default function TanahBaru() {
  const geo = useMemo(() => ({ path: buildPaths(), ...buildWood() }), []);
  const mat = useMemo(
    () => ({
      path: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
      plank: townMaterial('#8a6242', { roughness: 0.9, amp: 0.3, dirt: 0.3, scale: 3 }),
      post: townMaterial('#54392a', { roughness: 0.92, amp: 0.25, dirt: 0.35, scale: 3, side: THREE.DoubleSide }),
      red: townMaterial('#a8382c', { roughness: 0.7, amp: 0.16, dirt: 0.25, scale: 2 }),
    }),
    [],
  );
  useEffect(
    () => () => {
      for (const o of [...Object.values(geo), ...Object.values(mat)]) o.dispose();
    },
    [geo, mat],
  );
  // Di tepi peta: tidak ikut melebarkan kotak bayangan kota.
  return (
    <group name="tanah-baru">
      <mesh geometry={geo.path} material={mat.path} renderOrder={1} receiveShadow userData={{ noCast: true, walkIgnore: true }} />
      <mesh geometry={geo.plank} material={mat.plank} receiveShadow userData={{ noShadow: true, walkIgnore: true }} />
      <mesh geometry={geo.post} material={mat.post} userData={{ noShadow: true, walkIgnore: true }} />
      <mesh geometry={geo.red} material={mat.red} userData={{ noShadow: true }} />
    </group>
  );
}
