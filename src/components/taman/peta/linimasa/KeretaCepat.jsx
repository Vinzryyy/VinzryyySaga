/**
 * Kereta cepat Bandung ↔ Pulau Tunas: rel layang, dua peron, dan satu
 * rangkaian tiga gerbong. Semua bentuknya dari angka (cepatRel.js), tanpa
 * unduhan. Gerbong tengahnya berjendela tembus: pengunjung duduk di sana.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { roundedBox } from '../../kit/geometry';
import { Banyak, SOFT, TIANG_GEO, bentang } from './bandungAlat';
import { uNight } from './cahayaBandung';
import { K, langkahCepat } from './cepat';
import { LANTAI_PERON, PANJANG_CEPAT, PERON, PERON_DI, cepatAt, setCepatReady } from './cepatRel';
import { fontsReady, namaTexture } from './papanTeks';

const noRay = () => null;
const BETON = new THREE.MeshStandardMaterial({ color: '#c9c6bd', roughness: 0.92 });
const BETON_TUA = new THREE.MeshStandardMaterial({ color: '#a9a69c', roughness: 0.95 });
const BAJA = new THREE.MeshStandardMaterial({ color: '#8d949a', roughness: 0.4, metalness: 0.55 });
const PUTIH = new THREE.MeshStandardMaterial({ color: '#eef0ee', roughness: 0.5 });
const KUNING = new THREE.MeshStandardMaterial({ color: '#e8b53a', roughness: 0.8 });
const KAYU = new THREE.MeshStandardMaterial({ color: '#a9764a', roughness: 0.75 });
const LAMPU = new THREE.MeshStandardMaterial({ color: '#fff2d8', emissive: '#ffe2b0', emissiveIntensity: 0.6 });
const KACA = new THREE.MeshStandardMaterial({ color: '#bcd8de', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
const KOTAK = new THREE.BoxGeometry(1, 1, 1);

const bentukDari = (pos, warna) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (warna) g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
  g.computeVertexNormals();
  return g;
};

// ------------------------------------------------------------ rel layang

/** Irisan melintang [samping, y] disapu sepanjang rel (sisi luar menghadap keluar). */
function sapu(irisan, langkah = 0.4) {
  const pos = [];
  const ix = [];
  const n = irisan.length;
  const N = Math.ceil(PANJANG_CEPAT / langkah);
  for (let i = 0; i <= N; i++) {
    const p = cepatAt((i / N) * PANJANG_CEPAT);
    irisan.forEach(([d, y]) => pos.push(p.x + p.dz * d, y, p.z - p.dx * d));
    if (i) for (let j = 0; j < n - 1; j++) {
      const [a, b] = [(i - 1) * n + j, i * n + j];
      ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  const keras = g.toNonIndexed();
  keras.computeVertexNormals();
  g.dispose();
  return keras;
}
const GELAGAR = [[-0.6, 0.02], [-0.6, 0.2], [-0.52, 0.2], [-0.52, 0.08], [0.52, 0.08], [0.52, 0.2], [0.6, 0.2], [0.6, 0.02], [0.3, -0.06], [0.24, -0.34], [-0.24, -0.34], [-0.3, -0.06], [-0.6, 0.02]];
const relDi = (d) => [[d - 0.02, 0.08], [d - 0.02, 0.13], [d + 0.02, 0.13], [d + 0.02, 0.08]];
const TIANG_REL = (() => {
  const out = [];
  for (let s = 1.6; s < PANJANG_CEPAT - 1; s += 3.4) {
    const p = cepatAt(s);
    const r = [0, Math.atan2(p.dx, p.dz), 0];
    out.push({ p: [p.x, -0.42, p.z], r, s: [0.86, 0.2, 0.42] }, { p: [p.x, -1.7, p.z], r, s: [0.4, 2.5, 0.3] });
  }
  return out;
})();
/** Tiang listrik di sisi yang jauh dari peron, dan kabel di atas rel. */
const LISTRIK = (() => {
  const out = [];
  const at = (s, d, y) => {
    const p = cepatAt(s);
    return [p.x + p.dz * d, y, p.z - p.dx * d];
  };
  const S = [];
  for (let s = 0.3; s < PANJANG_CEPAT; s += 3.1) S.push(s);
  S.forEach((s, i) => {
    out.push(bentang(at(s, -0.72, -0.05), at(s, -0.72, 1.95), 0.026), bentang(at(s, -0.72, 1.78), at(s, 0, 1.78), 0.014), bentang(at(s, -0.72, 1.5), at(s, -0.1, 1.78), 0.01));
    if (i) out.push(bentang(at(S[i - 1], 0, 1.74), at(s, 0, 1.74), 0.0055), bentang(at(S[i - 1], -0.72, 1.92), at(s, -0.72, 1.92), 0.0055));
  });
  return out;
})();

function Rel() {
  const geo = useMemo(() => ({ gelagar: sapu(GELAGAR), rel: [-0.21, 0.21].map((d) => sapu(relDi(d))) }), []);
  useEffect(() => () => [geo.gelagar, ...geo.rel].forEach((g) => g.dispose()), [geo]);
  return (
    <>
      <mesh geometry={geo.gelagar} material={BETON} receiveShadow castShadow userData={SOFT} raycast={noRay} />
      {geo.rel.map((g, i) => (
        <mesh key={i} geometry={g} material={BAJA} userData={SOFT} raycast={noRay} />
      ))}
      <Banyak geometry={KOTAK} material={BETON_TUA} list={TIANG_REL} raycast={noRay} />
      <Banyak geometry={TIANG_GEO} material={BAJA} list={LISTRIK} raycast={noRay} />
    </>
  );
}

// ------------------------------------------------------------ peron

const L = LANTAI_PERON;
/** Bagian-bagian peron di bingkainya (lz selalu dikali sisi). */
function susunPeron(S) {
  const z = (v) => v * S.sisi;
  const { half, z0, z1, tangga } = PERON;
  const W = z1 - z0;
  const mid = (z0 + z1) / 2;
  const beton = [{ p: [0, L - 0.07, z(mid)], s: [half * 2, 0.14, W] }, { p: [0, L - 0.2, z(mid)], s: [half * 2 - 0.16, 0.16, W - 0.16] }];
  for (const x of [-2.6, -0.9, 0.9, 2.6]) for (const v of [z0 + 0.22, z1 - 0.2]) beton.push({ p: [x, L - 1.7, z(v)], s: [0.2, 3, 0.2] });
  const kuning = [{ p: [0, L + 0.002, z(z0 + 0.13)], s: [half * 2 - 0.1, 0.008, 0.06] }];
  const siar = [];
  for (let x = -half + 0.5; x < half; x += 0.5) siar.push({ p: [x, L + 0.0005, z(mid + 0.08)], s: [0.008, 0.004, W - 0.22] });
  for (const v of [z0 + 0.6, z0 + 1]) siar.push({ p: [0, L + 0.0005, z(v)], s: [half * 2, 0.004, 0.008] });
  // Anak tangga: lantai jalan kakinya miring lurus, jadi tiap injakan hanya beberapa senti dari situ.
  const n = Math.round(S.run / 0.2);
  for (let i = 0; i < n; i++) {
    const y = L + (S.dasar - L) * ((i + 0.5) / n);
    beton.push({ p: [S.tx, y - 0.06, z(z1 + (S.run * (i + 0.5)) / n)], s: [tangga * 2, 0.12, S.run / n + 0.03] });
  }
  if (S.id === 'tunas') for (const t of [0.3, 0.85]) for (const d of [-0.45, 0.45]) beton.push({ p: [S.tx + d, L - 1.9 - 0.3 * t, z(z1 + S.run * t)], s: [0.13, 3, 0.13] });
  // Pagar: sisi belakang (kecuali tangga), kedua ujung, dan kedua sisi tangga.
  const baja = [];
  const pagar = (a, b, ya = L, yb = L) => {
    const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6));
    const di = (t) => [a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t, z(a[1] + (b[1] - a[1]) * t)];
    for (const h of [0.2, 0.42]) baja.push(bentang(...[0, 1].map((t) => { const q = di(t); return [q[0], q[1] + h, q[2]]; }), 0.012));
    for (let i = 0; i <= m; i++) { const q = di(i / m); baja.push(bentang([q[0], q[1] - 0.05, q[2]], [q[0], q[1] + 0.42, q[2]], 0.012)); }
  };
  const e = z1 - 0.04;
  pagar([-half + 0.04, e], [S.tx - tangga, e]);
  pagar([S.tx + tangga, e], [half - 0.04, e]);
  for (const x of [-half + 0.04, half - 0.04]) pagar([x, z0 + 0.25], [x, e]);
  for (const x of [S.tx - tangga + 0.03, S.tx + tangga - 0.03]) pagar([x, z1], [x, z1 + S.run], L, S.dasar);
  // Tiang atap bercabang, dan bilah kayu di bawah atapnya.
  const putih = [];
  for (const x of [-2.62, 0.45, 2.75]) {
    putih.push(bentang([x, L, z(z1 - 0.14)], [x, 1.95, z(z1 - 0.14)], 0.05));
    putih.push(bentang([x, 1.6, z(z1 - 0.14)], [x, atapY(0.2) - 0.03, z(0.2)], 0.026), bentang([x, 1.75, z(z1 - 0.14)], [x, atapY(2.4) - 0.03, z(2.4)], 0.02));
  }
  const kayu = [];
  for (let v = -0.55; v < 2.5; v += 0.19) kayu.push({ p: [0, atapY(v) - 0.035, z(v)], s: [6.5, 0.022, 0.07] });
  const lampu = [-1.6, 0.6, 2.4].map((x) => ({ p: [x, atapY(1.1) - 0.055, z(1.1)], s: [0.9, 0.02, 0.05] }));
  // Dua bangku panjang.
  for (const x of [-1.95, -0.2]) {
    kayu.push({ p: [x, L + 0.2, z(z1 - 0.3)], s: [0.9, 0.03, 0.2] }, { p: [x, L + 0.36, z(z1 - 0.2)], s: [0.9, 0.12, 0.025] });
    for (const d of [-0.36, 0.36]) beton.push({ p: [x + d, L + 0.09, z(z1 - 0.3)], s: [0.05, 0.19, 0.18] });
  }
  return { beton, kuning, siar, baja, putih, kayu, lampu };
}
/** Atap melengkung seperti sayap: rendah di atas rel, naik ke belakang peron. */
const atapY = (lz) => 2.02 + 0.16 * Math.sin(((lz + 0.7) / 3.3) * Math.PI) + 0.05 * lz;
function buatAtap(sisi) {
  const pos = [];
  const N = 14;
  const X = 3.35;
  const quad = (a, b, c, d) => (sisi > 0 ? pos.push(...a, ...b, ...c, ...a, ...c, ...d) : pos.push(...a, ...c, ...b, ...a, ...d, ...c));
  for (let i = 0; i < N; i++) {
    const [u, v] = [-0.7 + (3.3 * i) / N, -0.7 + (3.3 * (i + 1)) / N];
    const [y, w] = [atapY(u), atapY(v)];
    const [p, q] = [u * sisi, v * sisi];
    quad([-X, y + 0.045, p], [-X, w + 0.045, q], [X, w + 0.045, q], [X, y + 0.045, p]);
    quad([-X, y, p], [X, y, p], [X, w, q], [-X, w, q]);
    quad([-X, y, p], [-X, w, q], [-X, w + 0.045, q], [-X, y + 0.045, p]);
    quad([X, y, p], [X, y + 0.045, p], [X, w + 0.045, q], [X, w, q]);
  }
  for (const u of [-0.7, 2.6]) {
    const [y, p] = [atapY(u), u * sisi];
    const b = [[-X, y, p], [-X, y + 0.045, p], [X, y + 0.045, p], [X, y, p]];
    quad(...(u < 0 ? b : b.reverse()));
  }
  return bentukDari(pos);
}

const PAPAN_GEO = new THREE.PlaneGeometry(0.42, 0.476);
const PAPAN_BADAN = roundedBox(0.5, 1.02, 0.05, 0.02);
function Papan({ S }) {
  const [tex, setTex] = useState(null);
  useEffect(() => {
    let live = true;
    let t = null;
    fontsReady.then(() => {
      if (!live) return;
      t = namaTexture({ atas: 'KERETA CEPAT', besar: S.id === 'bandung' ? 'Bandung' : 'Tunas', bawah: S.id === 'bandung' ? 'ke Pulau Tunas' : 'ke Pulau Bandung' });
      setTex(t);
    });
    return () => {
      live = false;
      t?.dispose();
    };
  }, [S]);
  return (
    <group position={[-1.08, L + 0.51, (PERON.z1 - 0.12) * S.sisi]} rotation={[0, S.sisi > 0 ? Math.PI : 0, 0]}>
      <mesh geometry={PAPAN_BADAN} material={PUTIH} castShadow />
      {tex && (
        <mesh geometry={PAPAN_GEO} position={[0, 0.2, 0.027]} userData={SOFT} raycast={noRay}>
          <meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

function PeronCepat({ S }) {
  const b = useMemo(() => susunPeron(S), [S]);
  const atap = useMemo(() => buatAtap(S.sisi), [S]);
  useEffect(() => () => atap.dispose(), [atap]);
  return (
    <group position={[S.x, 0, S.z]} rotation={[0, Math.atan2(-S.uz, S.ux), 0]}>
      <Banyak geometry={KOTAK} material={BETON} list={b.beton} castShadow raycast={noRay} />
      <Banyak geometry={KOTAK} material={KUNING} list={b.kuning} raycast={noRay} />
      <Banyak geometry={KOTAK} material={BETON_TUA} list={b.siar} raycast={noRay} />
      <Banyak geometry={TIANG_GEO} material={BAJA} list={b.baja} raycast={noRay} />
      <Banyak geometry={TIANG_GEO} material={PUTIH} list={b.putih} castShadow raycast={noRay} />
      <Banyak geometry={KOTAK} material={KAYU} list={b.kayu} raycast={noRay} />
      <Banyak geometry={KOTAK} material={LAMPU} list={b.lampu} raycast={noRay} />
      <mesh geometry={atap} material={PUTIH} castShadow receiveShadow userData={SOFT} raycast={noRay} />
      {/* Palang ujung rel. */}
      <mesh geometry={KOTAK} material={KUNING} position={[3.86, 0.42, 0]} scale={[0.1, 0.16, 0.8]} userData={SOFT} />
      <Papan S={S} />
    </group>
  );
}

// ------------------------------------------------------------ rangkaian kereta

/** Setengah irisan badan [x, y] dari bawah ke atap; tiap baris di antaranya satu warna. */
const BADAN = [[0, 0.2], [0.42, 0.2], [0.48, 0.3], [0.5, 0.58], [0.5, 0.66], [0.497, 0.8], [0.478, 1.16], [0.42, 1.32], [0.27, 1.42], [0, 1.45]];
const WARNA = ['#3c4146', '#3c4146', '#f1f2ef', '#c5202b', '#f1f2ef', '#12171c', '#f1f2ef', '#f1f2ef', '#e4e6e3'];
const JENDELA = 5; // baris kaca
const TENGAH = 1.1; // setengah panjang gerbong tengah
const HIDUNG = 1.35;
const BADAN_UJUNG = 1.05;

/** Badan kereta: irisan di tiap z, dengan lubang jendela bila `lubang(z)`. */
function buatBadan(Z, skala, { lubang = () => false, dalam = false, warna = WARNA } = {}) {
  const pos = [];
  const cat = [];
  const kaca = [];
  const c = new THREE.Color();
  const titik = (z, j, s) => {
    const [w, h] = skala(z);
    const [x, y] = BADAN[j];
    const k = dalam ? 0.94 : 1;
    return [x * w * s * k, 0.2 + (y - 0.2) * h * (dalam && y > 1 ? 0.975 : 1), z];
  };
  for (let i = 0; i < Z.length - 1; i++) {
    const [a, b] = [Z[i], Z[i + 1]];
    const bolong = lubang((a + b) / 2);
    for (const s of [-1, 1]) for (let j = 0; j < BADAN.length - 1; j++) {
      if (dalam && j < 2) continue;
      const q = [titik(a, j, s), titik(b, j, s), titik(b, j + 1, s), titik(a, j + 1, s)];
      const luar = (s > 0) !== dalam;
      const v = luar ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]];
      if (j === JENDELA && bolong) {
        if (!dalam) kaca.push(...v.flat());
        continue;
      }
      pos.push(...v.flat());
      const w = typeof warna === 'function' ? warna(j, (a + b) / 2) : warna[j];
      c.set(w);
      for (let k = 0; k < 6; k++) cat.push(c.r, c.g, c.b);
    }
  }
  return { badan: haluskan(bentukDari(pos, cat)), kaca: kaca.length ? bentukDari(kaca) : null };
}
/** Rata-ratakan normal titik yang berimpit, supaya lengkungnya mulus tanpa kehilangan batas warna. */
function haluskan(g) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const peta = new Map();
  const kunci = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) {
    const k = kunci(i);
    const v = peta.get(k) ?? [0, 0, 0];
    v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i);
    peta.set(k, v);
  }
  for (let i = 0; i < p.count; i++) {
    const v = peta.get(kunci(i));
    const l = Math.hypot(...v) || 1;
    n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l);
  }
  return g;
}
const rentang = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** Jendela gerbong tengah: tiga lebar, dipisah tiang tipis. */
const LUBANG = [[-0.86, -0.34], [-0.28, 0.24], [0.3, 0.82]];
const Z_TENGAH = [-TENGAH, ...LUBANG.flat(), TENGAH];
const lubangDi = (z) => LUBANG.some(([a, b]) => z > a && z < b);
const satu = () => [1, 1];
/** Hidung runcing membulat: menyempit dan merendah ke ujung (+z). */
const hidung = (z) => {
  if (z <= BADAN_UJUNG - TENGAH) return [1, 1];
  const f = Math.min(1, (z - (BADAN_UJUNG - TENGAH)) / HIDUNG);
  return [Math.sqrt(Math.max(0, 1 - f ** 2.3)), Math.max(0.02, (1 - f ** 1.55) * 0.74 + 0.26 * Math.sqrt(Math.max(0, 1 - f ** 3)))];
};
const warnaHidung = (j, z) => {
  const f = (z - (BADAN_UJUNG - TENGAH)) / HIDUNG;
  if (f > 0.26 && f < 0.56 && j >= 6) return '#12171c'; // kaca masinis
  if (j === JENDELA && f > 0.2) return '#f1f2ef';
  return WARNA[j];
};
const DALAM = ['', '', '#8d8f92', '#d9d5cb', '#e7e3d9', '#e7e3d9', '#efece4', '#f3f1ea', '#f7f5ef'];

const KURSI_Z = [-0.76, -0.31, 0.14, 0.59];
const KURSI_LIST = (() => {
  const duduk = [];
  const kepala = [];
  for (const z of KURSI_Z) for (const x of [-0.245, 0.245]) {
    duduk.push({ p: [x, L + 0.15, z + 0.12], s: [0.22, 0.08, 0.22] }, { p: [x, L + 0.28, z - 0.005], r: [-0.16, 0, 0], s: [0.21, 0.27, 0.05] }, { p: [x, L + 0.055, z + 0.12], s: [0.1, 0.1, 0.16] });
    kepala.push({ p: [x, L + 0.41, z - 0.024], r: [-0.16, 0, 0], s: [0.13, 0.07, 0.056] });
    for (const d of [-0.12, 0.12]) duduk.push({ p: [x + d, L + 0.22, z + 0.12], s: [0.025, 0.03, 0.2] });
  }
  return { duduk, kepala };
})();
const KURSI_GEO = roundedBox(1, 1, 1, 0.2, 4, 4, 4);

const _p = { a: null, b: null };
/** Letakkan gerbong: dua titik bogi di rel, berjarak ±b dari pusat s. */
function taruh(g, s, b, balik) {
  if (!g) return;
  _p.a = cepatAt(s - b);
  _p.b = cepatAt(s + b);
  g.position.set((_p.a.x + _p.b.x) / 2, 0, (_p.a.z + _p.b.z) / 2);
  g.rotation.y = Math.atan2(_p.b.x - _p.a.x, _p.b.z - _p.a.z) + (balik ? Math.PI : 0);
}

function Rangkaian() {
  const tengah = useRef(null);
  const depan = useRef(null);
  const belakang = useRef(null);
  const geo = useMemo(() => {
    const T = buatBadan(Z_TENGAH, satu, { lubang: lubangDi });
    const D = buatBadan(Z_TENGAH, satu, { lubang: lubangDi, dalam: true, warna: DALAM });
    const U = buatBadan([-TENGAH, ...rentang(BADAN_UJUNG - TENGAH, BADAN_UJUNG - TENGAH + HIDUNG, 26)], hidung, { warna: warnaHidung });
    return { badan: T.badan, kaca: T.kaca, dalam: D.badan, ujung: U.badan };
  }, []);
  const mat = useMemo(
    () => ({
      badan: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.12 }),
      dalam: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: '#fff0d6', emissiveIntensity: 0.12 }),
      lantai: new THREE.MeshStandardMaterial({ color: '#565b63', roughness: 0.95 }),
      kursi: new THREE.MeshStandardMaterial({ color: '#4a5866', roughness: 0.85 }),
      kepala: new THREE.MeshStandardMaterial({ color: '#8e3238', roughness: 0.8 }),
      sekat: new THREE.MeshStandardMaterial({ color: '#dcd8ce', roughness: 0.8 }),
      gelap: new THREE.MeshStandardMaterial({ color: '#2b3036', roughness: 0.6 }),
    }),
    [],
  );
  useEffect(() => () => [...Object.values(geo), ...Object.values(mat)].forEach((o) => o.dispose()), [geo, mat]);
  useFrame(({ clock }, dt) => {
    langkahCepat(clock.elapsedTime, dt);
    taruh(tengah.current, K.s, 0.8);
    taruh(depan.current, K.s + TENGAH * 2 + 0.05, 0.75);
    taruh(belakang.current, K.s - TENGAH * 2 - 0.05, 0.75, true);
    mat.dalam.emissiveIntensity = 0.12 + 0.4 * uNight.value;
    LAMPU.emissiveIntensity = 0.6 + 1.6 * uNight.value;
  });
  const lunak = { walkIgnore: true };
  return (
    <>
      <group ref={tengah}>
        <mesh geometry={geo.badan} material={mat.badan} castShadow receiveShadow userData={lunak} />
        <mesh geometry={geo.dalam} material={mat.dalam} userData={SOFT} raycast={noRay} />
        <mesh geometry={geo.kaca} material={KACA} userData={SOFT} raycast={noRay} />
        <mesh geometry={KOTAK} material={mat.lantai} position={[0, L - 0.02, 0]} scale={[0.92, 0.04, TENGAH * 2]} userData={SOFT} raycast={noRay} />
        <mesh geometry={KOTAK} material={LAMPU} position={[0, 1.405, 0]} scale={[0.14, 0.012, TENGAH * 1.8]} userData={SOFT} raycast={noRay} />
        {[-1, 1].map((s) => (
          <group key={s} position={[0, 0, s * (TENGAH - 0.03)]}>
            <mesh geometry={KOTAK} material={mat.sekat} position={[0, 0.92, 0]} scale={[0.86, 0.86, 0.02]} userData={SOFT} raycast={noRay} />
            <mesh geometry={KOTAK} material={mat.gelap} position={[0, 0.86, -s * 0.012]} scale={[0.27, 0.66, 0.012]} userData={SOFT} raycast={noRay} />
          </group>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={KOTAK} material={mat.sekat} position={[s * 0.4, 1.19, 0]} scale={[0.1, 0.018, TENGAH * 1.86]} userData={SOFT} raycast={noRay} />
        ))}
        <Banyak geometry={KURSI_GEO} material={mat.kursi} list={KURSI_LIST.duduk} raycast={noRay} />
        <Banyak geometry={KURSI_GEO} material={mat.kepala} list={KURSI_LIST.kepala} raycast={noRay} />
      </group>
      {[depan, belakang].map((ref, i) => (
        <group key={i} ref={ref}>
          <mesh geometry={geo.ujung} material={mat.badan} castShadow receiveShadow userData={lunak} />
          {[-1, 1].map((s) => (
            <mesh key={s} geometry={KOTAK} material={LAMPU} position={[s * 0.24, 0.47, BADAN_UJUNG - TENGAH + HIDUNG * 0.86]} rotation={[-0.5, s * 0.5, 0]} scale={[0.1, 0.025, 0.02]} userData={SOFT} raycast={noRay} />
          ))}
        </group>
      ))}
    </>
  );
}

export default function KeretaCepat() {
  useEffect(() => {
    setCepatReady(true);
    return () => setCepatReady(false);
  }, []);
  return (
    <group name="kereta-cepat" userData={{ noBatch: true }}>
      <Rel />
      {Object.values(PERON_DI).map((S) => (
        <PeronCepat key={S.id} S={S} />
      ))}
      <Rangkaian />
    </group>
  );
}
