/**
 * Hiasan teras Terminal Senja, di bingkai lokal teras (+z = arah matahari
 * terbenam): mosaik bunga aprikot di lantai, pot bunga di atas pagar laut,
 * dan untaian lampu yang membingkai senja. Bangkunya sengaja tetap kosong.
 * Pendar lampunya lukisan, bukan PointLight.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { flowerHeadGeometry } from '../../kit/flowerHead';
import { blobGeometry, merge, place } from '../../kit/geometry';
import { mixHex, paint } from '../../kit/paint';
import { makeRng, smoothstep } from '../../kit/rng';
import { buatTitikLembut } from '../../kit/titikLembut';
import { useTownHour } from '../dayClock';
import { TERRACE_ITEMS } from './layout';

const DEG = Math.PI / 180;
const UD = { walkIgnore: true, noCast: true };
const LANTAI = 0.0235; // di atas batu lantai (0,018 ± 0,003)
const PAGAR = { r: 2.3, y: 0.325 };
// Tengah pagar dikosongkan supaya laut terlihat dari bangku.
export const POT = [-58, -47, -36, -25, 25, 36, 47, 58].map((d) => ({ d, x: Math.sin(d * DEG) * PAGAR.r, z: Math.cos(d * DEG) * PAGAR.r }));
export const TIANG = [-68, 68].map((d) => ({ x: Math.sin(d * DEG) * 2.42, z: Math.cos(d * DEG) * 2.42 }));
const TINGGI = 1.62;
const KEEP = ['position', 'normal', 'color'];

/** Kepingan datar menghadap ke atas dari titik [x, z] searah keliling. */
function keping(titik, y, hex) {
  const s = new THREE.Shape(titik.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0);
  return paint(g.toNonIndexed(), hex);
}

function mosaik() {
  const rng = makeRng(48);
  const out = [];
  // Lima kelopak, tiap kelopak dua warna, dengan putik emas di tengah.
  const kelopak = (a, r0, r1, l, hex, y) => {
    const t = [];
    for (let i = 0; i <= 20; i++) {
      const u = (i / 20) * Math.PI * 2;
      const r = (r0 + r1) / 2 - Math.cos(u) * ((r1 - r0) / 2);
      const w = Math.sin(u) * l * (0.7 + 0.45 * ((r - r0) / (r1 - r0)));
      t.push([Math.sin(a) * r + Math.cos(a) * w, Math.cos(a) * r - Math.sin(a) * w]);
    }
    out.push(keping(t.slice(0, -1), y, hex));
  };
  for (let k = 0; k < 5; k++) {
    const a = ((k + 0.5) / 5) * Math.PI * 2;
    kelopak(a, 0.13, 0.84, 0.24, '#f0a98c', LANTAI);
    kelopak(a, 0.2, 0.7, 0.14, '#f9d3bd', LANTAI + 0.0015);
  }
  const bulat = (r, y, hex) => out.push(keping(Array.from({ length: 24 }, (_, i) => [Math.sin((i / 24) * 6.2832) * r, Math.cos((i / 24) * 6.2832) * r]), y, hex));
  bulat(0.15, LANTAI + 0.003, '#d99a3c');
  bulat(0.075, LANTAI + 0.0045, '#f7e2a8');
  // Gelang keping hangat di sekelilingnya.
  const gelang = (r0, r1, n, warna, celah) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const b = ((k + 1) / n) * Math.PI * 2 - celah / r1;
      const t = [];
      for (let i = 0; i <= 3; i++) t.push([Math.sin(a + ((b - a) * i) / 3) * r1, Math.cos(a + ((b - a) * i) / 3) * r1]);
      for (let i = 3; i >= 0; i--) t.push([Math.sin(a + ((b - a) * i) / 3) * r0, Math.cos(a + ((b - a) * i) / 3) * r0]);
      out.push(keping(t, LANTAI, mixHex(warna[k % warna.length], '#fff6e4', rng() * 0.22)));
    }
  };
  gelang(0.98, 1.05, 48, ['#c98a4a'], 0.014);
  gelang(1.08, 1.32, 36, ['#d98a66', '#f1d9b4', '#e8b483'], 0.016);
  gelang(1.35, 1.42, 60, ['#c98a4a'], 0.014);
  return merge(out, KEEP);
}

const BUNGA = ['#f6a78e', '#fff1e2', '#f4c04e', '#ee7f8f'];
function pot() {
  const rng = makeRng(2026);
  const out = [];
  const badan = [[0.001, 0], [0.05, 0], [0.066, 0.05], [0.074, 0.1], [0.084, 0.104], [0.084, 0.122], [0.066, 0.122], [0.062, 0.108], [0.001, 0.108]];
  POT.forEach(({ x, z, d }, i) => {
    const di = (g, p, s = 1, r = [0, 0, 0]) => place(g, { p: [x + p[0], PAGAR.y + p[1], z + p[2]], s, r });
    out.push(di(paint(new THREE.LatheGeometry(badan.map(([a, b]) => new THREE.Vector2(a, b)), 16), i % 2 ? '#c8714a' : '#e9d9bd'), [0, 0, 0]));
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + d;
      out.push(di(paint(blobGeometry(0.045, i * 7 + k, { detail: 1 }), k % 2 ? '#5f8f45' : '#79a653'), [Math.sin(a) * 0.036, 0.135 + rng() * 0.02, Math.cos(a) * 0.036]));
    }
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + i;
      const r = k ? 0.062 : 0;
      out.push(di(flowerHeadGeometry(BUNGA[(i + (k % 3 === 2 ? 1 : 0)) % 4]).clone(), [Math.sin(a) * r, 0.214 - r * 0.5 + rng() * 0.018, Math.cos(a) * r], 0.036 + rng() * 0.008, [Math.cos(a) * r * 7, a, -Math.sin(a) * r * 7]));
    }
  });
  return merge(out, KEEP);
}

/** Tali melengkung antara dua tiang di atas pagar, menjauh ke arah laut. */
const TALI = (() => {
  const [a, b] = TIANG;
  return new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(a.x, TINGGI - 0.03, a.z),
    new THREE.Vector3(0, TINGGI - 0.62, 3.1),
    new THREE.Vector3(b.x, TINGGI - 0.03, b.z),
  );
})();
export const LAMPU = Array.from({ length: 13 }, (_, i) => TALI.getPointAt((i + 1) / 14));

function tiangTali() {
  const out = [paint(new THREE.TubeGeometry(TALI, 40, 0.0045, 5), '#4a3628')];
  for (const { x, z } of TIANG) {
    out.push(place(paint(new THREE.CylinderGeometry(0.022, 0.03, TINGGI, 10), '#5b4130'), { p: [x, TINGGI / 2, z] }));
    out.push(place(paint(new THREE.CylinderGeometry(0.06, 0.075, 0.07, 12), '#8d8578'), { p: [x, 0.035, z] }));
    out.push(place(paint(new THREE.SphereGeometry(0.034, 12, 8), '#d9a54a'), { p: [x, TINGGI + 0.02, z] }));
  }
  for (const p of LAMPU) out.push(place(paint(new THREE.CylinderGeometry(0.011, 0.013, 0.03, 8), '#3a2c22'), { p: [p.x, p.y - 0.017, p.z] }));
  return merge(out.map((g) => (g.index ? g.toNonIndexed() : g)), KEEP);
}

const BOLA = merge(LAMPU.map((p) => new THREE.SphereGeometry(0.03, 12, 9).translate(p.x, p.y - 0.055, p.z)));
const PENDAR = (() => {
  const g = merge(LAMPU.map((p) => new THREE.PlaneGeometry(0.34, 0.34).translate(p.x, p.y - 0.055, p.z)), ['position', 'normal', 'uv']);
  return g;
})();
const MATI = new THREE.Color('#fff3d6');
const NYALA = new THREE.Color('#ffc56e').multiplyScalar(1.5);
/** 0 siang … 1 menyala: mulai pukul 16.30, penuh pukul 18, padam saat pagi. */
export const nyalaLampu = (h) => Math.max(smoothstep(16.5, 18, h), 1 - smoothstep(5, 6.2, h));

export default function HiasanSenja({ lite }) {
  const nyala = nyalaLampu(useTownHour());
  const aset = useMemo(
    () => ({
      lantai: mosaik(),
      pot: pot(),
      tiang: tiangTali(),
      mLantai: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      mBenda: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }),
      mBola: new THREE.MeshBasicMaterial({ toneMapped: false }),
      mPendar: new THREE.MeshBasicMaterial({
        map: buatTitikLembut(), color: '#ffb45e', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      }),
    }),
    [],
  );
  useEffect(() => () => {
    aset.mPendar.map.dispose();
    Object.values(aset).forEach((a) => a.dispose());
  }, [aset]);
  useEffect(() => {
    aset.mBola.color.lerpColors(MATI, NYALA, nyala);
    aset.mPendar.opacity = nyala * 0.6;
  }, [aset, nyala]);
  const f = TERRACE_ITEMS.floor;
  return (
    <group position={[f.x, 0, f.z]} rotation={[0, f.rotY, 0]}>
      <mesh geometry={aset.lantai} material={aset.mLantai} receiveShadow userData={UD} />
      <mesh geometry={aset.pot} material={aset.mBenda} castShadow={!lite} receiveShadow userData={{ walkIgnore: true }} />
      <mesh geometry={aset.tiang} material={aset.mBenda} castShadow={!lite} userData={{ walkIgnore: true }} />
      <mesh geometry={BOLA} material={aset.mBola} userData={UD} />
      <mesh geometry={PENDAR} material={aset.mPendar} visible={nyala > 0.02} userData={UD} />
    </group>
  );
}
