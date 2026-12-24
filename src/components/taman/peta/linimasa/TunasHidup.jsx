/**
 * Yang bergerak dan bisa disentuh di Pulau Tunas (logikanya: tunasSibuk.js):
 * bus yang datang dan pergi lewat jembatan, bajaj yang putar balik, kipas,
 * bakso, latihan di depan cermin, barang yang tertinggal, genangan hujan sore,
 * dan muka teater di malam debut. "Jeda animasi": bus tetap di halte.
 */
import React, { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { hujan, setHujanLokal } from '../cuaca';
import { kabari } from '../walk/jelajah';
import { genanganKota, uMalam } from './bahanKota';
import { getTunas, malamDebut, subscribeTunas } from './jejakTunas';
import { ISLAND_BY_ID, UJUNG_JEMBATAN, aspalY } from './layout';
import { bilahKipas, kotak, pipa, silinder, bola, cincin, karanganBunga } from './SetTunas';
import { BUNGA_DEBUT, GEROBAK, JALAN, MOTOR, TEATER, diJalur, diMuka } from './tunasTata';
import {
  BARANG, SKALA_AULA, TANDA, abaCermin, bajajPada, barangLengkap, busPada, diAula, getSibuk, hujanSore, langkahCermin, nilaiCermin, setSibuk, subscribeSibuk, tandaDi,
} from './tunasSibuk';

const I = ISLAND_BY_ID.tunas;
const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const LEWAT = { walkIgnore: true };
const ayem = () => null;
const _p = new THREE.Vector3();

function useBunyi() {
  const camera = useThree((s) => s.camera);
  return useMemo(() => (nama, x, y, z, keras = 1, nada) => {
    const s = trainSfxSpace(camera, _p.set(x, y, z), 11);
    playTrainSfx(nama, s.level * keras, s.pan, nada);
  }, [camera]);
}
const useSibuk = () => useSyncExternalStore(subscribeSibuk, getSibuk);
const buang = (...x) => x.forEach((o) => o?.dispose());

// ------------------------------------------------------------ jembatan ke kota

/** Bingkai jalan: x ke timur, z ke selatan. Dek putar dulu, lalu lurus ke seberang. */
function jembatan() {
  const B = [];
  const ASPAL = '#3b3d41';
  const BETON = '#b9b6ac';
  // Pelat sambungan dari ujung jalan, dek putar bersudut tumpul, lalu badan jembatan.
  B.push(kotak(1.02, 0.05, 2.3, [0, 0.058, 2.35], ASPAL, undefined, 0.006));
  const S = new THREE.Shape();
  const [x0, x1, z0, z1, q] = [-2.05, 0.98, 3.25, 6.45, 0.85];
  S.moveTo(x0 + q, z0);
  S.lineTo(x1 - 0.15, z0).quadraticCurveTo(x1, z0, x1, z0 + 0.15);
  S.lineTo(x1, z1 - 0.2).quadraticCurveTo(x1, z1, x1 - 0.2, z1);
  S.lineTo(x0 + q, z1).quadraticCurveTo(x0, z1, x0, z1 - q);
  S.lineTo(x0, z0 + q).quadraticCurveTo(x0, z0, x0 + q, z0);
  const dek = new THREE.ExtrudeGeometry(S, { depth: 0.06, bevelEnabled: false, curveSegments: 8 }).rotateX(Math.PI / 2).translate(0, 0.084, 0);
  const warna = new Float32Array(dek.attributes.position.count * 3);
  const c = new THREE.Color(ASPAL);
  for (let i = 0; i < warna.length; i += 3) c.toArray(warna, i);
  dek.setAttribute('color', new THREE.BufferAttribute(warna, 3));
  B.push(kotak(1.24, 0.07, 7.9, [0, 0.049, 10.3], ASPAL, undefined, 0.006));
  // Marka putus-putus dan panah putar.
  for (let i = 0; i < 13; i++) B.push(kotak(0.03, 0.004, 0.3, [0, 0.086, 7.0 + i * 0.58], '#d8d6cc', undefined, 0.001));
  for (let i = 0; i < 11; i++) {
    const a = 0.2 + (i / 11) * 2.7;
    B.push(kotak(0.03, 0.004, 0.13, [-0.62 + Math.cos(a) * 0.78, 0.086, 4.95 - Math.sin(a) * 0.72], '#d8d6cc', [0, -a, 0], 0.001));
  }
  // Garis batas pejalan kaki.
  for (let i = 0; i < 6; i++) B.push(kotak(0.17, 0.004, 0.07, [-0.45 + i * 0.18, 0.086, UJUNG_JEMBATAN], i % 2 ? '#f2f0e8' : '#c0322c', undefined, 0.001));
  // Pagar: tiang beton pendek dan dua pipa.
  const pagar = (pts) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(l / 0.55));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) B.push(kotak(0.05, 0.36, 0.05, [a[0] + ((b[0] - a[0]) * k) / n, 0.24, a[1] + ((b[1] - a[1]) * k) / n], BETON, [0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0], 0.008));
      for (const y of [0.25, 0.39]) B.push(silinder(0.012, 0.012, l, [0, 0, 0], '#6d7a86', [Math.PI / 2, 0, 0], 7).rotateY(Math.atan2(b[0] - a[0], b[1] - a[1])).translate((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2));
    }
  };
  pagar([[0.56, 2.6], [0.56, 3.27], [0.94, 3.3], [0.94, 6.4], [0.6, 6.42], [0.6, 14]]);
  pagar([[-0.56, 2.6], [-0.56, 3.27], [-1.2, 3.29], [-1.75, 3.5], [-2.0, 4.1], [-2.0, 5.6], [-1.75, 6.2], [-1.2, 6.41], [-0.6, 6.42], [-0.6, 14]]);
  // Tiang pancang.
  for (const [x, z] of [[-1.5, 4.0], [-1.5, 5.7], [0.6, 4.0], [0.6, 5.7], ...[7.6, 9.2, 10.8, 12.4].flatMap((z) => [[-0.42, z], [0.42, z]])]) B.push(silinder(0.075, 0.09, 1.3, [x, -0.62, z], BETON, undefined, 12));
  for (const z of [7.6, 9.2, 10.8, 12.4]) B.push(kotak(1.16, 0.12, 0.2, [0, -0.04, z], BETON, undefined, 0.01));
  const LAMPU = [[0.94, 4.85, -1], [-2.0, 4.85, 1], [0.6, 8.4, -1], [-0.6, 10.2, 1], [0.6, 12.0, -1]];
  const nyala = [];
  for (const [x, z, s] of LAMPU) {
    B.push(pipa([[x, 0.08, z], [x, 1.0, z], [x + s * 0.06, 1.28, z], [x + s * 0.3, 1.34, z]], 0.014, '#3a4048', 10));
    B.push(kotak(0.17, 0.022, 0.06, [x + s * 0.34, 1.338, z], '#8d959c', undefined, 0.006));
    nyala.push(new THREE.PlaneGeometry(0.14, 0.045).rotateX(Math.PI / 2).translate(x + s * 0.34, 1.325, z));
  }
  const datar = dek;
  const badan = mergeGeometries(B);
  return { badan, datar, nyala: mergeGeometries(nyala) };
}

const HADANG = [-0.78, -0.26, 0.26, 0.78];
/** Bus dan bajaj di jadwalnya; berhenti dan membunyikan klakson kalau ada yang di depan. */
function LaluLintas({ Benda, p, bahan }) {
  const J = useMemo(() => jembatan(), []);
  const [mat, lampu] = useMemo(() => [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), new THREE.MeshStandardMaterial({ color: '#f4efe2', emissive: '#ffe2b0' })], []);
  useEffect(() => () => buang(J.badan, J.datar, J.nyala, mat, lampu), [J, mat, lampu]);
  const bus = useRef(null);
  const bajaj = useRef(null);
  const badan = useRef([]);
  const st = useRef({ t: 0, laju: 1, tit: 0, tin: 0, fase: 'parkir', putar: false });
  const bunyi = useBunyi();
  useEffect(() => {
    if (import.meta.env.DEV) window.__busTunas = st.current;
  }, []);
  useFrame(({ camera }, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.1);
    lampu.emissiveIntensity = 0.1 + 2.2 * uMalam.value;
    if (isMotionOff()) s.t = 0;
    const B0 = busPada(s.t);
    // Pengunjung di jalurnya?
    const dx = camera.position.x - JALAN.x;
    const dz = camera.position.z - JALAN.z;
    const [c, n] = [Math.cos(JALAN.yaw), Math.sin(JALAN.yaw)];
    const px = c * dx - n * dz - B0.lx;
    const pz = n * dx + c * dz - B0.lz;
    const depan = (px * Math.sin(B0.arah) + pz * Math.cos(B0.arah)) * (B0.fase === 'mundur' ? -1 : 1);
    const sisi = Math.abs(px * Math.cos(B0.arah) - pz * Math.sin(B0.arah));
    const halang = camera.position.y < 1.6 && B0.ada && B0.fase !== 'parkir' && sisi < 0.52 && depan > 0 && depan < 2.0;
    s.laju += ((halang ? 0 : 1) - s.laju) * Math.min(1, dt * 7);
    if (!isMotionOff()) s.t += dt * (halang && s.laju < 0.05 ? 0 : s.laju);
    const A = busPada(s.t);
    const [x, z] = diJalur(A.lx, A.lz);
    const r = JALAN.yaw + A.arah - Math.PI / 2;
    bus.current.visible = A.ada;
    bus.current.position.set(x, aspalY(A.lz), z);
    bus.current.rotation.y = r;
    badan.current.forEach((g, i) => {
      if (!g) return;
      g.visible = A.ada;
      g.position.set(x + Math.cos(r) * HADANG[i], 0, z - Math.sin(r) * HADANG[i]);
    });
    s.tin -= dt;
    if (halang && s.tin <= 0) {
      s.tin = 4.5;
      bunyi('klakson', x, 0.6, z);
    }
    s.tit -= dt;
    if (A.fase === 'mundur' && s.laju > 0.3 && s.tit <= 0) {
      s.tit = 0.8;
      bunyi('tit', x, 0.5, z);
    }
    if (A.fase !== s.fase) {
      if (A.fase === 'parkir' || A.fase === 'pergi') bunyi('hiss', x, 0.4, z, 0.8);
      s.fase = A.fase;
    }
    const K = bajajPada(s.t);
    const [kx, kz] = diJalur(K.lx, K.lz);
    bajaj.current.visible = K.ada && !isMotionOff();
    bajaj.current.position.set(kx, aspalY(K.lz), kz);
    bajaj.current.rotation.y = JALAN.yaw + K.arah - Math.PI / 2;
    const putar = K.ada && K.arah > Math.PI + 0.1 && K.arah < 2 * Math.PI - 0.1;
    if (putar && !s.putar) bunyi('tin', kx, 0.4, kz);
    s.putar = putar;
  });
  return (
    <>
      <group position={[JALAN.x, 0, JALAN.z]} rotation={[0, JALAN.yaw, 0]}>
        <mesh geometry={J.badan} material={mat} castShadow receiveShadow />
        <mesh geometry={J.datar} material={mat} receiveShadow userData={LEWAT} />
        <mesh geometry={J.nyala} material={lampu} raycast={ayem} userData={SOFT} />
      </group>
      <group ref={bus} userData={LEWAT}>
        <Benda {...p} name="Bus" dinding={bahan.cat} jendela={{ n: 'JendelaBus', m: bahan.bus }} x={0} z={0} />
      </group>
      {HADANG.map((h, i) => (
        <group key={h} ref={(g) => (badan.current[i] = g)} userData={{ walkActor: 0.3 }} />
      ))}
      <group ref={bajaj} userData={LEWAT} visible={false}>
        <Benda {...p} dinding={bahan.cat} name="Bajaj" x={0} z={0} />
      </group>
    </>
  );
}

// ------------------------------------------------------------ hujan sore

const GENANGAN = [[-5.55, 31.6, 1.0], [-4.1, 31.95, 0.85], [-6.75, 30.95, 0.6], [-4.2, 30.0, 0.5], [-3.1, 31.45, 0.75], [-1.45, 30.35, 0.55], [-1.75, 31.75, 0.6], [-5.0, 32.55, 0.5]];
const GENANGAN_JALAN = [[-0.3, -0.75, 0.6], [0.28, 0.2, 0.7], [-0.25, 1.05, 0.55], [-1.1, 5.2, 0.95], [0.3, 7.6, 0.7]];
function HujanSore() {
  const mat = useMemo(() => genanganKota(), []);
  const geo = useMemo(() => {
    const satu = (x, y, z, s, i) => new THREE.PlaneGeometry(s, s * 0.78).rotateX(-Math.PI / 2).rotateY(i * 1.7).translate(x, y, z);
    return mergeGeometries([
      ...GENANGAN.map(([x, z, s], i) => satu(x, 0.0385, z, s, i)),
      ...GENANGAN_JALAN.map(([lx, lz, s], i) => {
        const [x, z] = diJalur(lx, lz);
        return satu(x, lz > 1.3 ? 0.0875 : 0.0495, z, s, i + 9);
      }),
    ]);
  }, []);
  const mesh = useRef(null);
  useEffect(() => () => {
    setHujanLokal(0);
    buang(mat, geo);
  }, [mat, geo]);
  useFrame(({ camera, clock }, dt) => {
    const d = Math.hypot(camera.position.x - I.x, camera.position.z - I.z);
    setHujanLokal(camera.position.y < 4 ? hujanSore() * Math.min(1, Math.max(0, (9.5 - d) / 2)) : 0);
    const u = mat.uniforms;
    const mau = hujan();
    // Genangan mengering lebih lambat daripada hujannya reda.
    const g = Math.min(dt, 0.1);
    u.uBasah.value += mau > u.uBasah.value ? Math.min(g * 0.2, mau - u.uBasah.value) : -Math.min(g * 0.02, u.uBasah.value - mau);
    u.uHujan.value = isMotionOff() ? 0 : mau;
    u.uT.value = clock.elapsedTime % 500;
    mesh.current.visible = u.uBasah.value > 0.02;
  });
  return <mesh ref={mesh} geometry={geo} material={mat} userData={SOFT} raycast={ayem} renderOrder={1} visible={false} />;
}

// ------------------------------------------------------------ Aula: kipas, cermin, kotak barang

/** Silang lakban; di cermin jadi petunjuk ke mana harus melangkah. */
const SILANG_GEO = mergeGeometries([Math.PI / 4, -Math.PI / 4].map((q) => new THREE.PlaneGeometry(0.15, 0.03).rotateZ(q)));
const TANDA_GEO = new THREE.PlaneGeometry(0.34, 0.34).rotateX(-Math.PI / 2);
function Aula({ studio, r, pendar, bahan }) {
  const S = useSibuk();
  const bilah = useMemo(() => bilahKipas(), []);
  useEffect(() => () => bilah.dispose(), [bilah]);
  const kipas = useRef(null);
  const v = useRef(0);
  const tanda = useRef([]);
  const silang = useRef([]);
  const kilat = useRef([0, 0, 0, 0]);
  const bunyi = useBunyi();
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.1);
    v.current += ((getSibuk().kipas && !isMotionOff() ? 19 : 0) - v.current) * Math.min(1, dt * 0.9);
    if (kipas.current) kipas.current.rotation.z += v.current * dt;
    const C = getSibuk().cermin;
    if (C) {
      const { x, z } = camera.position;
      const [ax, az] = diAula(0, 0);
      if (Math.hypot(x - ax, z - az) > 1.5) {
        abaCermin.pad = -1;
        setSibuk({ cermin: null });
        kabari('Latihannya ditunda', 'Tanda silangnya masih di sana kalau mau mengulang.');
      } else {
        const { tepat } = C;
        const h = langkahCermin(tandaDi(x, z));
        if (h === 'ketuk') bunyi('kendang', ax, 0.4, az, 0.8, C.ke % 2 ? 'pak' : 'dut');
        if (h === 'tepat') {
          kilat.current[abaCermin.pad] = 1;
          bunyi('angklung', ax, 0.4, az, 0.7, [392, 440, 523.25, 587.33][abaCermin.pad]);
        }
        if (h === 'selesai') {
          bunyi('gong', ax, 0.5, az, 0.5);
          kabari(...nilaiCermin(tepat));
        }
      }
    }
    const kini = getSibuk().cermin && performance.now() - abaCermin.at < 1450 ? abaCermin.pad : -1;
    tanda.current.forEach((m, i) => {
      if (!m) return;
      kilat.current[i] = Math.max(0, kilat.current[i] - dt * 1.1);
      const a = Math.max(i === kini ? 0.75 : 0, kilat.current[i]);
      m.visible = a > 0.01;
      m.material.opacity = a;
      m.material.color.set(kilat.current[i] > 0.05 ? '#8dffb0' : '#ffd060');
      const q = silang.current[i];
      if (!q) return;
      q.visible = Boolean(getSibuk().cermin) || kilat.current[i] > 0.01;
      q.material.color.set(kilat.current[i] > 0.05 ? '#2fae62' : i === kini ? '#ff9a1f' : '#7d8894');
      q.material.opacity = i === kini || kilat.current[i] > 0.05 ? 1 : 0.4;
      q.scale.setScalar(i === kini ? 1.25 + 0.08 * Math.sin(performance.now() * 0.008) : 1);
    });
  });
  return (
    <group position={[studio[0], 0, studio[1]]} rotation={[0, r, 0]} scale={SKALA_AULA} userData={LEWAT}>
      <group position={[0.7, 0.351, 0]} rotation={[0, -Math.PI / 2 - 0.35, 0]}>
        <mesh ref={kipas} geometry={bilah} material={bahan} position={[0, 0, 0.03]} />
      </group>
      {TANDA.map(([x, z], i) => (
        <mesh key={i} ref={(m) => (tanda.current[i] = m)} geometry={TANDA_GEO} position={[x, 0.1165, z]} visible={false} raycast={ayem} userData={SOFT}>
          <meshBasicMaterial map={pendar} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
      {TANDA.map(([x], i) => (
        <mesh key={`c${i}`} ref={(m) => (silang.current[i] = m)} geometry={SILANG_GEO} position={[Math.sign(x) * 0.14, i < 2 ? 0.8 : 0.62, -0.478]} visible={false} raycast={ayem} userData={SOFT} renderOrder={4}>
          <meshBasicMaterial transparent toneMapped={false} />
        </mesh>
      ))}
      {BARANG.map((b, i) => S.kembali.includes(b.id) && <Barang key={b.id} id={b.id} bahan={bahan} position={[0.49 + 0.045 * i, 0.165, 0.25 + 0.03 * (i % 2)]} rotation={[0.5, i * 1.3, 0]} scale={0.8} />)}
    </group>
  );
}

// ------------------------------------------------------------ barang yang tertinggal

const BENTUK = {
  sepatu: () => [kotak(0.05, 0.014, 0.13, [0, 0.007, 0], '#f4f2ec', undefined, 0.006), kotak(0.045, 0.035, 0.115, [0, 0.03, 0.004], '#e05a4a', undefined, 0.014), kotak(0.044, 0.04, 0.055, [0, 0.055, -0.03], '#e05a4a', undefined, 0.014), kotak(0.02, 0.006, 0.05, [0, 0.05, 0.02], '#ffffff', undefined, 0.002)],
  botol: () => [silinder(0.024, 0.025, 0.115, [0, 0.0575, 0], '#5ab0d8', undefined, 14), silinder(0.015, 0.018, 0.026, [0, 0.128, 0], '#f4f4f0', undefined, 12), silinder(0.0253, 0.0253, 0.03, [0, 0.065, 0], '#f2e6b0', undefined, 14)],
  bando: () => [cincin(0.05, 0.008, [0, 0.05, 0], '#f2c230', [0.25, 0, 0], 26), bola(0.017, [0.025, 0.098, -0.012], '#ffe08a', [1.2, 0.8, 0.6]), bola(0.017, [-0.002, 0.103, -0.013], '#ffe08a', [1.2, 0.8, 0.6])],
  buku: () => [kotak(0.1, 0.02, 0.14, [0, 0.01, 0], '#3f6ea8', undefined, 0.004), kotak(0.094, 0.013, 0.136, [0.005, 0.0105, 0], '#f6f1e2', undefined, 0.002), kotak(0.05, 0.002, 0.035, [0, 0.021, -0.02], '#f6f1e2', undefined, 0.0008), pipa([[0.03, 0.022, 0.05], [0.0, 0.026, 0.03], [-0.035, 0.022, 0.04]], 0.004, '#e0a02e', 5)],
  headphone: () => [pipa([[-0.05, 0.03, 0], [-0.045, 0.085, 0], [0, 0.112, 0], [0.045, 0.085, 0], [0.05, 0.03, 0]], 0.007, '#2a2c32', 14), silinder(0.028, 0.028, 0.022, [-0.052, 0.03, 0], '#c85a78', [0, 0, Math.PI / 2], 16), silinder(0.028, 0.028, 0.022, [0.052, 0.03, 0], '#c85a78', [0, 0, Math.PI / 2], 16)],
};
const jadi = {};
const bentuk = (id) => (jadi[id] ??= mergeGeometries(BENTUK[id]()));
function Barang({ id, bahan, ...rest }) {
  return <mesh geometry={bentuk(id)} material={bahan} castShadow userData={LEWAT} {...rest} />;
}
function BarangTertinggal({ bahan, pendar }) {
  const S = useSibuk();
  const refs = useRef({});
  const bunyi = useBunyi();
  useEffect(() => {
    const on = (e) => {
      const [x, z] = diAula(0.5, 0.2);
      if (e.detail === 'klik') {
        const c = getSibuk();
        bunyi('clack', c.bawa.length ? I.x : x, 0.5, c.bawa.length ? I.z : z);
      }
      if (e.detail === 'lengkap') setTimeout(() => (barangLengkap() ? [392, 493.88, 587.33, 783.99] : [440, 587.33]).forEach((f, i) => setTimeout(() => bunyi('angklung', x, 0.5, z, 0.8, f), i * 260)), 60);
    };
    window.addEventListener('arme:tunas', on);
    return () => window.removeEventListener('arme:tunas', on);
  }, [bunyi]);
  useFrame(({ clock, camera }) => {
    const t = isMotionOff() ? 1 : clock.elapsedTime;
    for (const [i, b] of BARANG.entries()) {
      const m = refs.current[b.id];
      if (!m) continue;
      // Kilau kecil yang datang dan pergi; menghadap kamera.
      m.quaternion.copy(camera.quaternion);
      m.material.opacity = 0.15 + 0.6 * Math.max(0, Math.sin(t * 1.5 + i * 1.9)) ** 3;
    }
  });
  return BARANG.map((b, i) => !S.bawa.includes(b.id) && !S.kembali.includes(b.id) && (
    <group key={b.id} position={[b.x, b.y, b.z]} rotation={[0, i * 1.4, 0]} userData={LEWAT}>
      <Barang id={b.id} bahan={bahan} scale={1.25} />
      <group rotation={[0, -i * 1.4, 0]}>
        <mesh ref={(m) => (refs.current[b.id] = m)} position={[0, 0.14, 0]} raycast={ayem} userData={SOFT}>
          <planeGeometry args={[0.3, 0.3]} />
          <meshBasicMaterial map={pendar} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      </group>
    </group>
  ));
}

// ------------------------------------------------------------ bakso

const [KA, KB] = GEROBAK.kursi[0];
const LAMA_MAKAN = 14;
function Bakso({ bahan, pendar }) {
  const S = useSibuk();
  const geo = useMemo(() => {
    const p = [[0.001, 0], [0.03, 0], [0.033, 0.008], [0.058, 0.03], [0.068, 0.052], [0.064, 0.052], [0.054, 0.032], [0.028, 0.012], [0.001, 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(p, 28);
    const w = new Float32Array(g.attributes.position.count * 3);
    const c = new THREE.Color('#f4f2ea');
    for (let i = 0; i < w.length; i += 3) c.toArray(w, i);
    g.setAttribute('color', new THREE.BufferAttribute(w, 3));
    return {
      mangkuk: mergeGeometries([g, pipa([[0.05, 0.05, 0.03], [0.085, 0.075, 0.05], [0.12, 0.1, 0.07]], 0.004, '#c8ccd0', 5)]),
      kuah: mergeGeometries([silinder(0.058, 0.05, 0.004, [0, 0, 0], '#c08c4c', undefined, 24), ...[0, 1, 2, 3, 4, 5].map((i) => bola(0.005, [0.04 * Math.sin(i * 2.4), 0.003, 0.04 * Math.cos(i * 2.4)], '#5f9440', [1, 0.4, 1], 6))]),
      isi: [0, 1, 2, 3].map((i) => bola(0.0165, [0.028 * Math.sin(i * 1.6), 0.004, 0.028 * Math.cos(i * 1.6)], '#94786a', undefined, 12)),
    };
  }, []);
  useEffect(() => () => buang(geo.mangkuk, geo.kuah, ...geo.isi), [geo]);
  const st = useRef({ sisa: 1, habis: 0 });
  const kuah = useRef(null);
  const isi = useRef([]);
  const uap = useRef([]);
  const bunyi = useBunyi();
  useEffect(() => {
    if (S.bakso === 'siap') st.current = { sisa: 1, habis: 0 };
  }, [S.bakso]);
  useEffect(() => {
    const on = (e) => {
      if (e.detail === 'tuang') bunyi('tuang', GEROBAK.x, 0.5, GEROBAK.z);
      const m = /^motor-(\d)/.exec(e.detail);
      if (m) bunyi('tin', MOTOR[m[1]].x, 0.5, MOTOR[m[1]].z);
    };
    window.addEventListener('arme:tunas', on);
    return () => window.removeEventListener('arme:tunas', on);
  }, [bunyi]);
  useFrame(({ camera, clock }, delta) => {
    if (S.bakso === 'kosong') return;
    const s = st.current;
    const dt = Math.min(delta, 0.1);
    const { x, y, z } = camera.position;
    const duduk = Math.hypot(x - KA, z - KB) < 0.12 && y < 0.54;
    if (S.bakso === 'siap' && duduk) {
      s.sisa -= dt / LAMA_MAKAN;
      if (s.sisa <= 0) {
        setSibuk({ bakso: 'habis' });
        kabari('Habis sampai kuahnya', 'Hangatnya masih tinggal di tangan.');
      }
    }
    // Mangkuknya diambil lagi sesudah ditinggal.
    if (Math.hypot(x - GEROBAK.x, z - GEROBAK.z) > 6) s.habis += dt;
    if (S.bakso === 'habis') s.habis += dt;
    if (s.habis > 25) setSibuk({ bakso: 'kosong' });
    const n = Math.max(0, s.sisa);
    if (kuah.current) {
      kuah.current.visible = n > 0.02;
      kuah.current.position.y = 0.018 + 0.024 * n;
      kuah.current.scale.setScalar(0.62 + 0.38 * n);
    }
    isi.current.forEach((m, i) => m && (m.visible = n > 0.12 + i * 0.22));
    const t = isMotionOff() ? 0.4 : clock.elapsedTime * 0.32;
    uap.current.forEach((m, i) => {
      if (!m) return;
      const u = (t + i / 3) % 1;
      m.quaternion.copy(camera.quaternion);
      m.position.set(0.015 * Math.sin(u * 7 + i * 2), 0.06 + 0.2 * u, 0.01 * Math.cos(u * 5 + i));
      m.scale.setScalar(0.05 + 0.1 * u);
      m.material.opacity = 0.32 * Math.sin(Math.PI * u) * Math.min(1, n * 2);
    });
  });
  if (S.bakso === 'kosong') return null;
  return (
    <group position={[GEROBAK.meja[0], 0.307, GEROBAK.meja[1]]} userData={LEWAT}>
      <mesh geometry={geo.mangkuk} material={bahan} castShadow scale={1.35} />
      <group scale={1.35}>
        <group ref={kuah}>
          <mesh geometry={geo.kuah} material={bahan} />
          {geo.isi.map((g, i) => (
            <mesh key={i} ref={(m) => (isi.current[i] = m)} geometry={g} material={bahan} />
          ))}
        </group>
      </group>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => (uap.current[i] = m)} raycast={ayem} userData={SOFT}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={pendar} color="#dfe6ea" transparent depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ malam debut

const KILAT = [[-0.95, 1.08], [-1.42, 1.1], [-1.9, 1.2], [0.95, 1.35], [-1.0, 1.58], [0.8, 1.82], [-1.47, 1.56]].map((p) => diMuka(TEATER, ...p));
function MukaDebut({ bahan, cetak, pendar }) {
  const debut = malamDebut(useSyncExternalStore(subscribeTunas, getTunas));
  const G = useMemo(() => {
    const bunga = karanganBunga(BUNGA_DEBUT, ['bungaA', 'bungaC']);
    const k = [kotak(0.56, 0.012, 1.25, [0, 0.043, 1.62], '#a8182c', undefined, 0.004)];
    for (const s of [-1, 1]) k.push(kotak(0.022, 0.014, 1.25, [s * 0.255, 0.0435, 1.62], '#e0b050', undefined, 0.003));
    return { ...bunga, karpet: mergeGeometries(k) };
  }, []);
  useEffect(() => () => buang(G.badan, G.gambar, G.karpet), [G]);
  const refs = useRef([]);
  const st = useRef(KILAT.map((_, i) => ({ k: 0, t: 1 + i * 0.7 })));
  const grup = useRef(null);
  // Bunganya baru muncul selagi layar padam (LangitMalam).
  const s0 = useRef(0);
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.1);
    s0.current = debut ? s0.current + dt : 0;
    const ada = s0.current > 1;
    for (const g of grup.current.children) g.visible = ada;
    if (!ada) return;
    refs.current.forEach((m, i) => {
      const s = st.current[i];
      s.t -= dt;
      if (s.t <= 0) {
        s.t = 1.6 + Math.random() * 4.5;
        s.k = 1;
      }
      s.k = Math.max(0, s.k - dt * 5.5);
      m.visible = s.k > 0.01 && !isMotionOff();
      m.quaternion.copy(camera.quaternion);
      m.material.opacity = s.k * 0.85;
      m.scale.setScalar(0.3 + 0.35 * s.k);
    });
  });
  return (
    <group ref={grup}>
      <mesh geometry={G.badan} material={bahan} castShadow receiveShadow userData={LEWAT} visible={false} />
      <mesh geometry={G.gambar} material={cetak} userData={LEWAT} visible={false} />
      <mesh geometry={G.karpet} material={bahan} position={[TEATER.x, 0, TEATER.z]} rotation={[0, TEATER.rotY, 0]} receiveShadow userData={LEWAT} visible={false} />
      {BUNGA_DEBUT.flatMap((b) => [-0.27, 0, 0.27].map((d) => (
        <group key={`${b.x}${d}`} position={[b.x + Math.cos(b.r) * d, 0, b.z - Math.sin(b.r) * d]} userData={{ walkActor: 0.14 }} visible={false} />
      )))}
      <group userData={SOFT} visible={false}>
        {KILAT.map(([x, z], i) => (
          <mesh key={i} ref={(m) => (refs.current[i] = m)} position={[x, 0.74, z]} raycast={ayem} visible={false}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={pendar} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function TunasHidup({ Benda, p, B, S, studio, rotStudio, pendar }) {
  return (
    <>
      <LaluLintas Benda={Benda} p={p} bahan={B} />
      <HujanSore />
      <Aula studio={studio} r={rotStudio} pendar={pendar} bahan={S.badan} />
      <BarangTertinggal bahan={S.badan} pendar={pendar} />
      <Bakso bahan={S.badan} pendar={pendar} />
      <MukaDebut bahan={S.badan} cetak={S.cetak} pendar={pendar} />
    </>
  );
}
