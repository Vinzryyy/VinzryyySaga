/**
 * Pasar kain dan pojok sarapan (letaknya di tempatMuter.js): lapak kayu
 * bertenda, gulungan kain dan kain jemuran yang bergoyang, panci mengepul, dan
 * meja panjang. Semuanya dari bentuk dasar, tanpa unduhan.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { batuLit } from './airBandung';
import { BAMBU, BULB, Banyak, PAPAN_GEO, SOFT, TIANG_GEO } from './bandungAlat';
import { lampLit, uNight } from './cahayaBandung';
import { Uap } from './JejakKecil';
import { fontsReady, halteTexture } from './papanTeks';
import { LAPAK_KAIN, LAPAK_SARAPAN, MEJA_SARAPAN } from './tempatMuter';

const noRay = () => null;
const PADAT = {}; // ikut peta tabrakan
const KREM = batuLit('#f3ead2', 0.8);
const BAJA = batuLit('#b9bdbf', 0.35);
const PUTIH = batuLit('#f5f1e6', 0.5);
const WARNA_KAIN = ['#a84a3c', '#4a7f8c', '#d8ab58', '#7d5f8a', '#5f8a66', '#d08a98', '#3f5a80', '#e8dcc0'];
const KAIN = WARNA_KAIN.map((w) => batuLit(w, 0.9));
const di = (l, x, y, z) => [l.x + Math.cos(l.r) * x + Math.sin(l.r) * z, y, l.z - Math.sin(l.r) * x + Math.cos(l.r) * z];

/** Tenda: atap miring bergaris dengan rumbai, dari depan (+z) ke belakang. */
function tenda(a, b) {
  const pos = [];
  const warna = [];
  const N = 10;
  const [A, B] = [new THREE.Color(a), new THREE.Color(b)];
  const segi = (p, q, r, s, c) => {
    for (const v of [p, q, r, p, r, s]) {
      pos.push(...v);
      warna.push(c.r, c.g, c.b);
    }
  };
  for (let i = 0; i < N; i++) {
    const [x0, x1] = [-0.76 + (1.52 * i) / N, -0.76 + (1.52 * (i + 1)) / N];
    const c = i % 2 ? A : B;
    segi([x0, 1.18, 0.56], [x1, 1.18, 0.56], [x1, 1.42, -0.36], [x0, 1.42, -0.36], c);
    segi([x0, 1.08, 0.565], [x1, 1.08, 0.565], [x1, 1.18, 0.56], [x0, 1.18, 0.56], c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  g.computeVertexNormals();
  return g;
}
const TENDA_MAT = lampLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
const TENDA = [['#b8402f', '#f3ead2'], ['#2f6f86', '#f3ead2'], ['#d99a2b', '#f3ead2'], ['#3f7a52', '#f3ead2']].map((w) => tenda(...w));

/** Kaki, meja, dan rangka satu lapak. */
const rangka = (l) => ({
  papan: [
    { p: di(l, 0, 0.5, 0.12), r: [0, l.r, 0], s: [1.34, 0.045, 0.62], c: 0.9 },
    { p: di(l, 0, 0.27, 0.4), r: [0, l.r, 0], s: [1.28, 0.42, 0.035], c: 0.72 },
  ],
  tiang: [[-0.68, 0.42, 1.22], [0.68, 0.42, 1.22], [-0.68, -0.32, 1.42], [0.68, -0.32, 1.42]].map(([x, z, h]) => ({ p: di(l, x, h / 2, z), s: [0.022, h, 0.022], c: 0.7 })),
});

// ------------------------------------------------------------ pasar kain

// Warna titik menggelapkan sisi gulungan, supaya bulatnya terbaca di tempat teduh.
const ROL_GEO = (() => {
  const g = new THREE.CylinderGeometry(0.06, 0.06, 0.5, 18);
  const n = g.attributes.normal;
  const w = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) w.fill(0.5 + 0.5 * Math.max(0, n.getZ(i) * 0.9 + n.getX(i) * 0.3) + 0.25 * Math.abs(n.getY(i)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(w, 3));
  return g;
})();
const TERAS_GEO = new THREE.CylinderGeometry(0.022, 0.022, 0.05, 10);
const TAPLAK_GEO = new THREE.PlaneGeometry(1.3, 0.34, 26, 1);
{
  const p = TAPLAK_GEO.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, (0.012 + 0.012 * Math.sin(p.getX(i) * 26)) * (p.getY(i) < 0 ? 1 : 0.2));
  TAPLAK_GEO.computeVertexNormals();
}
const ROL_MAT = WARNA_KAIN.map((w) => lampLit(new THREE.MeshStandardMaterial({ color: w, roughness: 0.9, vertexColors: true })));
const TERAS = LAPAK_KAIN.flatMap((l) => Array.from({ length: 9 }, (_, i) => { const t = 0.25 * (0.95 + 0.12 * Math.sin(i * 1.9)) + 0.015; return { p: di(l, -0.56 + i * 0.14, 0.76 + 0.02 * Math.sin(i * 2.3) + t * Math.cos(0.16), -0.08 - t * Math.sin(0.16)), r: [-0.16, l.r, 0] }; }));
const RANGKA_KAIN = LAPAK_KAIN.map(rangka);
/** Isi per warna: gulungan berdiri di meja, lipatan bertumpuk, dan gulungan di tanah. */
const ISI_KAIN = KAIN.map(() => ({ rol: [], lipat: [] }));
LAPAK_KAIN.forEach((l, q) => {
  for (let i = 0; i < 9; i++) {
    const c = (i * 3 + q * 2) % KAIN.length;
    ISI_KAIN[c].rol.push({ p: di(l, -0.56 + i * 0.14, 0.76 + 0.02 * Math.sin(i * 2.3), -0.08), r: [-0.16, l.r, 0], s: [1, 0.95 + 0.12 * Math.sin(i * 1.9), 1] });
  }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) ISI_KAIN[(i * 2 + k * 3 + q) % KAIN.length].lipat.push({ p: di(l, -0.48 + i * 0.32, 0.55 + k * 0.05, 0.26), r: [0, l.r + 0.08 * Math.sin(i * 3 + k), 0], s: [0.27, 0.046, 0.2] });
  for (let i = 0; i < 3; i++) ISI_KAIN[(i + q * 3 + 1) % KAIN.length].rol.push({ p: di(l, 0.86, 0.26, 0.24 - i * 0.14), r: [0.1 * i, l.r, 0.12], s: [1.1, 1, 1.1] });
});
// Kain panjang yang digantung di antara lapak, bergoyang pelan.
const GANTUNG = [[0, 0.72], [1, 0.72], [1, -0.74]].map(([k, x], i) => ({ p: di(LAPAK_KAIN[k], x, 0, 0.02), r: LAPAK_KAIN[k].r + Math.PI / 2, m: KAIN[[0, 2, 6][i]], fase: i * 1.7 }));
const GANTUNG_GEO = new THREE.PlaneGeometry(0.52, 0.86, 6, 8).translate(0, -0.43, 0);
const KAIN_DUA = new Map(KAIN.map((m) => [m, lampLit(new THREE.MeshStandardMaterial({ color: m.color, roughness: 0.9, side: THREE.DoubleSide }))]));

export function PasarKain() {
  const kain = useRef([]);
  useFrame(({ clock }) => {
    if (isMotionOff()) return;
    const t = clock.elapsedTime;
    kain.current.forEach((g, i) => {
      if (g) g.rotation.x = 0.07 * Math.sin(t * 1.2 + GANTUNG[i].fase) + 0.03 * Math.sin(t * 2.7 + i);
    });
  });
  const papan = useMemo(() => RANGKA_KAIN.flatMap((r) => r.papan), []);
  const tiang = useMemo(() => RANGKA_KAIN.flatMap((r) => r.tiang), []);
  return (
    <group name="pasar-kain">
      <Banyak geometry={PAPAN_GEO} material={BAMBU} list={papan} castShadow userData={PADAT} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={tiang} />
      {LAPAK_KAIN.map((l, i) => (
        <mesh key={l.x} geometry={TENDA[i]} material={TENDA_MAT} position={[l.x, 0, l.z]} rotation={[0, l.r, 0]} castShadow userData={{ walkIgnore: true }} raycast={noRay} />
      ))}
      {ISI_KAIN.map((k, i) => (
        <React.Fragment key={i}>
          {k.rol.length > 0 && <Banyak geometry={ROL_GEO} material={ROL_MAT[i]} list={k.rol} />}
          {k.lipat.length > 0 && <Banyak geometry={PAPAN_GEO} material={KAIN[i]} list={k.lipat} />}
        </React.Fragment>
      ))}
      <Banyak geometry={TERAS_GEO} material={KREM} list={TERAS} />
      {LAPAK_KAIN.map((l, i) => (
        <mesh key={l.x} geometry={TAPLAK_GEO} material={KAIN_DUA.get(KAIN[[3, 1, 5][i]])} position={di(l, 0, 0.36, 0.43)} rotation={[0, l.r, 0]} userData={SOFT} raycast={noRay} />
      ))}
      {GANTUNG.map((k, i) => (
        <group key={i} position={[k.p[0], 1.26, k.p[2]]} rotation={[0, k.r, 0]}>
          <mesh ref={(g) => (kain.current[i] = g)} geometry={GANTUNG_GEO} material={KAIN_DUA.get(k.m)} castShadow userData={{ walkIgnore: true }} raycast={noRay} />
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ pojok sarapan

const RANGKA_SARAPAN = LAPAK_SARAPAN.map(rangka);
const PANCI_GEO = new THREE.CylinderGeometry(0.15, 0.13, 0.2, 20);
const KUAH_GEO = new THREE.CircleGeometry(0.135, 20).rotateX(-Math.PI / 2);
const KUAH = batuLit('#c98a3c', 0.3);
const MANGKUK_GEO = new THREE.CylinderGeometry(0.066, 0.036, 0.05, 16);
const ISI_GEO = new THREE.CircleGeometry(0.058, 14).rotateX(-Math.PI / 2);
const ISI = ['#d9b777', '#c98a3c', '#8a5a34', '#e0b45c'].map((w) => batuLit(w, 0.7));
const BOLA_LAMPU = new THREE.SphereGeometry(0.045, 12, 8);
const mangkukDi = LAPAK_SARAPAN.map((l) => [0.02, 0.2, 0.38, 0.56].map((x, k) => di(l, x, 0.55, 0.22 + 0.12 * (k % 2))));
const mangkukMeja = MEJA_SARAPAN.flatMap(([x, z], q) => [-0.55, -0.05, 0.5].map((d, i) => [[x + (i % 2 ? 0.1 : -0.1), 0.445, z + d], (q + i) % 4]));
const MEJA = MEJA_SARAPAN.flatMap(([x, z]) => [
  { p: [x, 0.4, z], s: [0.46, 0.04, 1.7], c: 0.95 },
  ...[-0.68, 0.68].map((d) => ({ p: [x, 0.19, z + d], s: [0.36, 0.38, 0.05], c: 0.75 })),
  ...[-0.46, 0.46].flatMap((s) => [{ p: [x + s, 0.23, z], s: [0.19, 0.03, 1.6], c: 0.88 }, ...[-0.62, 0.62].map((d) => ({ p: [x + s, 0.11, z + d], s: [0.15, 0.22, 0.04], c: 0.7 }))]),
]);
const PAPAN_NAMA = new THREE.PlaneGeometry(0.88, 0.22);
const BADAN_NAMA = new THREE.BoxGeometry(0.94, 0.25, 0.025);

/** Papan nama kecil di `di` (bingkai lapak l). */
export function NamaLapak({ l, di: letak = [0, 0.29, 0.425], skala = 1 }) {
  const { nama } = l;
  const [tex, setTex] = useState(null);
  useEffect(() => {
    let live = true;
    let t = null;
    fontsReady.then(() => {
      if (!live) return;
      t = halteTexture(nama);
      setTex(t);
    });
    return () => {
      live = false;
      t?.dispose();
    };
  }, [nama]);
  return (
    <group position={di(l, ...letak)} rotation={[0, l.r, 0]} scale={skala}>
      <mesh geometry={BADAN_NAMA} material={KREM} userData={SOFT} raycast={noRay} />
      {tex && (
        <mesh geometry={PAPAN_NAMA} position={[0, 0, 0.014]} userData={SOFT} raycast={noRay}>
          <meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

export function PojokSarapan() {
  const papan = useMemo(() => [...RANGKA_SARAPAN.flatMap((r) => r.papan), ...MEJA], []);
  const tiang = useMemo(() => RANGKA_SARAPAN.flatMap((r) => r.tiang), []);
  const mangkuk = useMemo(() => [...mangkukDi.flat(), ...mangkukMeja.map(([p]) => p)].map((p) => ({ p })), []);
  const isi = useMemo(() => ISI.map((_, k) => [...mangkukDi[k], ...mangkukMeja.filter(([, i]) => i === k).map(([p]) => p)].map(([x, y, z]) => ({ p: [x, y + 0.021, z] }))), []);
  const panci = useMemo(() => LAPAK_SARAPAN.map((l) => ({ p: di(l, -0.36, 0.62, 0.05) })), []);
  const lampu = useMemo(() => LAPAK_SARAPAN.map((l) => ({ p: di(l, 0.1, 1.12, 0.2) })), []);
  const sumber = useMemo(() => panci.map(({ p }) => [p[0], 0.7, p[2], 0.08, 0.55, 0.17, 8, 0.26]), [panci]);
  return (
    <group name="pojok-sarapan">
      <Banyak geometry={PAPAN_GEO} material={BAMBU} list={papan} castShadow userData={PADAT} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={tiang} />
      {LAPAK_SARAPAN.map((l, i) => (
        <React.Fragment key={l.nama}>
          <mesh geometry={TENDA[i]} material={TENDA_MAT} position={[l.x, 0, l.z]} rotation={[0, l.r, 0]} castShadow userData={{ walkIgnore: true }} raycast={noRay} />
          <NamaLapak l={l} />
        </React.Fragment>
      ))}
      <Banyak geometry={PANCI_GEO} material={BAJA} list={panci} />
      <Banyak geometry={KUAH_GEO} material={KUAH} list={panci.map(({ p }) => ({ p: [p[0], 0.705, p[2]] }))} />
      <Banyak geometry={MANGKUK_GEO} material={PUTIH} list={mangkuk} />
      {isi.map((list, i) => (
        <Banyak key={i} geometry={ISI_GEO} material={ISI[i]} list={list} />
      ))}
      <Banyak geometry={BOLA_LAMPU} material={BULB} list={lampu} />
      <Uap night={uNight.value} sumber={sumber} />
    </group>
  );
}
