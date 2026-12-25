/**
 * Gambar dan gerak untuk mainPulau.js: lampu sorot yang dikejar, kincir,
 * layang-layang, teh, urutan ubin, bedeng bunga, kelopak yang jatuh, dan
 * perahu kertas. Benda diamnya digabung jadi satu mesh per pulau.
 */
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { kabari } from '../walk/jelajah';
import { ISLAND_BY_ID, TERRACE, linimasaGroundY, linimasaSdf } from './layout';
import { LANTAI_MIMPI, pusatUbinMimpi } from './jejakMimpi';
import { diTeras } from './jejakSenja';
import { bola, kotak, pipa, silinder, cincin } from './SetTunas';
import {
  AIR_SENJA, ARENA_SOROT, BEDENG, JATUH, KELOPAK, KINCIR, KOTAK_STICK, LAYANG, MEJA_LAMPU, MEJA_TEH, PAPAN_KINCIR, PERAHU_MAKS, SIRAM_PENUH, SOROT, WARNA_LAMPU,
  berhenti, getMain, injakUbin, lampuDi, langkahMain, subscribeMain, ubinTengah,
} from './mainPulau';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const LEWAT = { walkIgnore: true };
const ayem = () => null;
const _v = new THREE.Vector3();
const _c = new THREE.Color();
const tanah = (x, z) => Math.max(0, linimasaGroundY(x, z) ?? 0);
const NADA = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
const NADA_UBIN = [392, 440, 523.25, 587.33];
const useMainan = () => useSyncExternalStore(subscribeMain, getMain);

/** Bulatan cahaya lembut, dipakai untuk semua pendar. */
const BULAT = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.45, 'rgba(255,255,255,.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const RATA = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const GELANG = new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2);
const TIANG = new THREE.CylinderGeometry(1, 0.55, 1, 28, 1, true).translate(0, 0.5, 0);
const cahaya = (color, extra) => new THREE.MeshBasicMaterial({ color, map: BULAT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, ...extra });
const garis = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });

function useDekat(x, z, jauh = 12) {
  const [on, set] = useState(false);
  const t = useRef(0);
  useFrame(({ camera }, dt) => {
    t.current -= dt;
    if (t.current > 0) return;
    t.current = 0.25;
    set(Math.hypot(camera.position.x - x, camera.position.z - z) < jauh);
  });
  return on;
}

// ------------------------------------------------------------ benda diam

const pindah = (list, x, z, r = 0) => list.map((g) => g.rotateY(r).translate(x, tanah(x, z), z));
const mug = (x, y, z, c) => [silinder(0.032, 0.027, 0.055, [x, y + 0.0275, z], c, undefined, 16), cincin(0.018, 0.005, [x + 0.036, y + 0.028, z], c, undefined, 14)];
function bendaDiam() {
  const KAYU = '#94683c';
  const GELAP = '#5d4026';
  const B = [];
  // Sorot: kotak lightstick dan meja lampu.
  const stick = [];
  stick.push(kotak(0.46, 0.3, 0.26, [0, 0.21, 0], '#c23a58', undefined, 0.015), kotak(0.5, 0.03, 0.3, [0, 0.05, 0], GELAP, undefined, 0.006), kotak(0.42, 0.02, 0.22, [0, 0.352, 0], '#7d2438', undefined, 0.004));
  for (let i = 0; i < 10; i++) stick.push(silinder(0.011, 0.013, 0.12, [-0.17 + (i % 5) * 0.085, 0.4, i < 5 ? -0.05 : 0.05], '#f4f1ea', [0.12 * (i % 3 - 1), 0, 0.1 * ((i % 2) - 0.5)], 10));
  B.push(...pindah(stick, KOTAK_STICK.x, KOTAK_STICK.z, KOTAK_STICK.r));
  const meja = [kotak(0.66, 0.05, 0.36, [0, 0.42, 0], '#2b2d33', [0.18, 0, 0], 0.012), kotak(0.6, 0.02, 0.3, [0, 0.452, -0.004], '#3a3d45', [0.18, 0, 0], 0.006)];
  for (const s of [-1, 1]) meja.push(kotak(0.03, 0.4, 0.3, [s * 0.28, 0.2, 0], '#1f2126', undefined, 0.006));
  for (let i = 0; i < 9; i++) meja.push(kotak(0.012, 0.016, 0.12, [-0.24 + i * 0.045, 0.462, 0.03], '#16171b', [0.18, 0, 0], 0.002), kotak(0.026, 0.022, 0.018, [-0.24 + i * 0.045, 0.474, -0.01 + 0.05 * Math.sin(i * 1.9)], WARNA_LAMPU[i % 5], [0.18, 0, 0], 0.004));
  for (let i = 0; i < 6; i++) meja.push(silinder(0.012, 0.012, 0.016, [0.19 + (i % 2) * 0.045, 0.475 - 0.008 * (i >> 1), -0.08 + (i >> 1) * 0.05], i % 2 ? '#e05a4a' : '#ffcf5a', undefined, 12));
  meja.push(pipa([[-0.3, 0.44, -0.12], [-0.3, 0.6, -0.12], [-0.22, 0.66, -0.06]], 0.006, '#16171b', 8), kotak(0.05, 0.014, 0.03, [-0.21, 0.655, -0.05], '#f4e2b0', undefined, 0.003));
  B.push(...pindah(meja, MEJA_LAMPU.x, MEJA_LAMPU.z, MEJA_LAMPU.r));
  // Langit Biru: papan mulai, tiang kincir, gulungan layang-layang, meja teh.
  const mulai = [silinder(0.022, 0.026, 0.62, [0, 0.31, 0], KAYU), kotak(0.46, 0.2, 0.025, [0, 0.56, 0.02], '#f3ead6', undefined, 0.006), kotak(0.5, 0.24, 0.014, [0, 0.56, 0.006], GELAP, undefined, 0.006)];
  for (let i = 0; i < 3; i++) mulai.push(kotak(0.07, 0.018, 0.006, [-0.13 + i * 0.13, 0.577, 0.036], '#7a5cc0', [0, 0, 0.7], 0.002), kotak(0.07, 0.018, 0.006, [-0.13 + i * 0.13, 0.54, 0.036], '#7a5cc0', [0, 0, -0.7], 0.002));
  B.push(...pindah(mulai, PAPAN_KINCIR.x, PAPAN_KINCIR.z, PAPAN_KINCIR.r));
  for (const [x, z] of KINCIR) B.push(...pindah([silinder(0.011, 0.014, 0.62, [0, 0.31, 0], '#f2ede2', undefined, 10), bola(0.03, [0, 0.02, 0], '#8b8578', [1.4, 0.7, 1.4], 8)], x, z));
  B.push(...pindah([silinder(0.03, 0.04, 0.5, [0, 0.25, 0], KAYU), silinder(0.055, 0.055, 0.09, [0, 0.42, 0.05], '#e8d9b8', [Math.PI / 2, 0, 0], 18), silinder(0.075, 0.075, 0.01, [0, 0.42, 0.1], GELAP, [Math.PI / 2, 0, 0], 18), silinder(0.075, 0.075, 0.01, [0, 0.42, 0.003], GELAP, [Math.PI / 2, 0, 0], 18)], LAYANG.x, LAYANG.z, 0.6));
  const teh = [silinder(0.24, 0.24, 0.025, [0, 0.36, 0], KAYU, undefined, 28), silinder(0.03, 0.04, 0.34, [0, 0.18, 0], GELAP), silinder(0.14, 0.16, 0.02, [0, 0.012, 0], GELAP, undefined, 20)];
  teh.push(bola(0.07, [-0.08, 0.43, -0.03], '#5f7fae', [1, 0.86, 1], 18), silinder(0.028, 0.034, 0.012, [-0.08, 0.492, -0.03], '#4c6a96', undefined, 14), bola(0.012, [-0.08, 0.505, -0.03], '#4c6a96', undefined, 8), pipa([[-0.02, 0.42, -0.01], [0.015, 0.44, 0.0], [0.03, 0.47, 0.005]], 0.011, '#5f7fae', 8), pipa([[-0.14, 0.46, -0.05], [-0.185, 0.44, -0.06], [-0.14, 0.4, -0.05]], 0.008, '#4c6a96', 10));
  teh.push(...mug(0.1, 0.373, 0.05, '#e9eef6'), kotak(0.13, 0.012, 0.09, [0.02, 0.379, -0.14], '#f0e4c8', undefined, 0.004), ...[0, 1, 2].map((i) => silinder(0.022, 0.022, 0.012, [-0.02 + i * 0.042, 0.391, -0.14], '#c98e4c', undefined, 12)));
  B.push(...pindah(teh, MEJA_TEH.x, MEJA_TEH.z, MEJA_TEH.r));
  // Mimpi: bedeng bunga berpagar batu dan gembor.
  const bed = [silinder(0.42, 0.44, 0.07, [0, 0.03, 0], '#5a3f2a', undefined, 30)];
  for (let i = 0; i < 16; i++) bed.push(bola(0.062, [Math.sin(i * 0.3927) * 0.45, 0.04, Math.cos(i * 0.3927) * 0.45], ['#a8a196', '#938c80', '#b8b1a4'][i % 3], [1.15, 0.85, 0.95], 9));
  bed.push(silinder(0.07, 0.078, 0.14, [0.62, 0.07, 0.12], '#5b9a8c', undefined, 18), pipa([[0.55, 0.05, 0.1], [0.47, 0.13, 0.06], [0.43, 0.17, 0.04]], 0.012, '#5b9a8c', 8), silinder(0.026, 0.014, 0.02, [0.42, 0.18, 0.035], '#4a8276', [0, 0, 0.8], 12), pipa([[0.68, 0.05, 0.15], [0.74, 0.12, 0.17], [0.62, 0.2, 0.12]], 0.009, '#4a8276', 10));
  B.push(...pindah(bed, BEDENG.x, BEDENG.z));
  // Senja: tumpukan kertas dan dua perahu di atas pagar laut.
  const [kx, kz] = [AIR_SENJA.bx, AIR_SENJA.bz];
  B.push(kotak(0.16, 0.02, 0.12, [0, 0, 0], '#fbf4e2', [0, 0.3, 0], 0.003).translate(kx, 0.42, kz), kotak(0.05, 0.03, 0.04, [0, 0, 0], '#9a948a', undefined, 0.01).translate(kx, 0.445, kz));
  return mergeGeometries(B.map((g) => (g.index ? g.toNonIndexed() : g)));
}
const HADANG = [[KOTAK_STICK, 0.2], [MEJA_LAMPU, 0.3], [PAPAN_KINCIR, 0.14], [LAYANG, 0.08], [MEJA_TEH, 0.22], [BEDENG, 0.44]];

function BendaDiam() {
  const [geo, mat] = useMemo(() => [bendaDiam(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })], []);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  return (
    <>
      <mesh geometry={geo} material={mat} castShadow receiveShadow userData={LEWAT} />
      {HADANG.map(([p, r], i) => (
        <group key={i} position={[p.x, 0, p.z]} userData={{ walkActor: r }} />
      ))}
    </>
  );
}

// ------------------------------------------------------------ Pulau Sorot

function stickGeo() {
  return [mergeGeometries([silinder(0.0085, 0.0095, 0.06, [0, -0.03, 0], '#f2f0ea', undefined, 14), cincin(0.0095, 0.002, [0, 0.0, 0], '#c23a58', [Math.PI / 2, 0, 0], 16)]), new THREE.CapsuleGeometry(0.0095, 0.075, 5, 14).translate(0, 0.045, 0)];
}
/** Lightstick di tangan pengunjung, ikut berayun saat berjalan. */
function StickDiTangan() {
  const g = useRef(null);
  const st = useRef({ x: 0, z: 0, f: 0 });
  const [[gagang, tabung], putih, nyala, pendar] = useMemo(() => [stickGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), new THREE.MeshBasicMaterial({ toneMapped: false }), cahaya('#fff')], []);
  useEffect(() => () => [gagang, tabung, putih, nyala, pendar].forEach((o) => o.dispose()), [gagang, tabung, putih, nyala, pendar]);
  useFrame(({ camera, clock }, delta) => {
    const s = st.current;
    const G = g.current;
    G.visible = camera.position.y < 2.2;
    const d = Math.hypot(camera.position.x - s.x, camera.position.z - s.z);
    s.x = camera.position.x;
    s.z = camera.position.z;
    if (d < 0.6) s.f += d * 5.2;
    G.position.copy(camera.position);
    G.quaternion.copy(camera.quaternion);
    G.translateX(0.1 * (camera.aspect < 1 ? 0.55 : 1));
    G.translateY(-0.078 + 0.003 * Math.abs(Math.cos(s.f)));
    G.translateZ(-0.2);
    G.rotateX(-0.25);
    G.rotateZ(-0.22 + (isMotionOff() ? 0 : 0.16 * Math.sin(clock.elapsedTime * 2.6)));
    _c.set(WARNA_LAMPU[getMain().warna]);
    nyala.color.lerp(_c, Math.min(1, delta * 5));
    pendar.color.copy(nyala.color);
    pendar.opacity = 0.4;
  });
  return (
    <group ref={g} userData={SOFT} scale={0.62}>
      <mesh geometry={gagang} material={putih} raycast={ayem} userData={SOFT} />
      <mesh geometry={tabung} material={nyala} raycast={ayem} userData={SOFT} />
      <mesh position={[0, 0.045, 0]} material={pendar} raycast={ayem} userData={SOFT}>
        <planeGeometry args={[0.13, 0.19]} />
      </mesh>
    </group>
  );
}
function LampuKejar() {
  const [kolam, tepi, sinar] = useMemo(() => [cahaya('#ffe9c0'), garis('#ffffff'), cahaya('#ffe9c0', { map: null, side: THREE.DoubleSide })], []);
  useEffect(() => () => [kolam, tepi, sinar].forEach((m) => m.dispose()), [kolam, tepi, sinar]);
  const g = useRef(null);
  const k = useRef(0.5);
  useFrame((_, delta) => {
    const M = getMain().main;
    const main = M?.id === 'sorot';
    const u = main ? Math.max(0, (performance.now() - M.at) / 1000) : 0;
    const [x, z] = main ? lampuDi(M, u) : [ARENA_SOROT.x, ARENA_SOROT.z];
    const r = main ? SOROT.jari[M.t] : 0.5;
    const G = g.current;
    G.position.set(x, tanah(x, z) + 0.05, z);
    _c.set(WARNA_LAMPU[getMain().warna]);
    kolam.color.copy(_c);
    sinar.color.copy(_c);
    k.current += ((main ? (M.kena ? 1 : 0.55) : 0.28) - k.current) * Math.min(1, delta * 8);
    kolam.opacity = k.current;
    sinar.opacity = 0.1 * k.current;
    tepi.color.set(main && M.kena ? '#7dffa8' : '#ffffff');
    tepi.opacity = main ? 0.9 : 0.35;
    G.scale.set(r, 1, r);
  });
  return (
    <group ref={g} userData={SOFT}>
      <mesh geometry={RATA} material={kolam} scale={[2.6, 1, 2.6]} raycast={ayem} userData={SOFT} />
      <mesh geometry={GELANG} material={tepi} position={[0, 0.004, 0]} raycast={ayem} userData={SOFT} />
      <mesh geometry={TIANG} material={sinar} scale={[0.7, 3, 0.7]} raycast={ayem} userData={SOFT} />
    </group>
  );
}

// ------------------------------------------------------------ Pulau Langit Biru

const kincirGeo = () => {
  const W = ['#7a5cc0', '#ffd05a', '#ff8fb4', '#7fc4f0'];
  const out = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.012, 0.135, 0.03, 0, 0.115, 0.125, 0.02, 0, 0, 0.012, 0.115, 0.125, 0.02, 0.02, 0.11, 0], 3));
    g.computeVertexNormals();
    const c = new Float32Array(18);
    _c.set(W[i]);
    for (let k = 0; k < 18; k += 3) _c.toArray(c, k);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    out.push(g.rotateZ((i * Math.PI) / 2));
  }
  const pusat = bola(0.017, [0, 0, 0.018], '#ffffff', undefined, 8).toNonIndexed();
  pusat.deleteAttribute('uv');
  return mergeGeometries([...out, pusat]);
};
function Kincir({ dekat }) {
  const [geo, mat, pilar] = useMemo(() => [kincirGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }), cahaya('#ffd878', { map: null, side: THREE.DoubleSide })], []);
  useEffect(() => () => [geo, mat, pilar].forEach((o) => o.dispose()), [geo, mat, pilar]);
  const refs = useRef([]);
  const laju = useRef(KINCIR.map(() => 0));
  const tuju = useRef(null);
  useFrame(({ camera, clock }, delta) => {
    if (!dekat) return;
    const dt = Math.min(delta, 0.1);
    const M = getMain().main;
    const ke = M?.id === 'kincir' ? M.ke : -1;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const mau = isMotionOff() ? 0 : ke >= 0 && i < ke ? 14 : 0.7 + 0.6 * Math.sin(clock.elapsedTime * 0.7 + i);
      laju.current[i] += (mau - laju.current[i]) * Math.min(1, dt * 2.5);
      m.children[0].rotation.z -= laju.current[i] * dt;
      m.rotation.y = Math.atan2(camera.position.x - KINCIR[i][0], camera.position.z - KINCIR[i][1]);
      m.scale.setScalar(i === ke ? 1.45 + 0.12 * Math.sin(clock.elapsedTime * 5) : 1);
    });
    const T = tuju.current;
    T.visible = ke >= 0;
    if (ke >= 0) {
      const [x, z] = KINCIR[ke];
      T.position.set(x, tanah(x, z), z);
      pilar.opacity = 0.32 + 0.1 * Math.sin(clock.elapsedTime * 4);
    }
  });
  return (
    <>
      {KINCIR.map(([x, z], i) => (
        <group key={i} ref={(m) => (refs.current[i] = m)} position={[x, tanah(x, z) + 0.62, z]} userData={SOFT}>
          <mesh geometry={geo} material={mat} raycast={ayem} userData={SOFT} />
        </group>
      ))}
      <mesh ref={tuju} geometry={TIANG} material={pilar} scale={[0.3, 3.4, 0.3]} visible={false} raycast={ayem} userData={SOFT} />
    </>
  );
}
function layangGeo() {
  const g = new THREE.BufferGeometry();
  const P = [[0, 0.3, 0], [-0.23, 0.05, 0.03], [0, 0.05, -0.02], [0.23, 0.05, 0.03], [0, -0.34, 0]];
  const W = ['#ffffff', '#7a5cc0', '#ffd05a', '#7fc4f0'];
  const pos = [];
  const col = [];
  [[0, 1, 2], [0, 2, 3], [1, 4, 2], [2, 4, 3]].forEach((t, i) => {
    _c.set(W[i]);
    for (const k of t) {
      pos.push(...P[k]);
      col.push(_c.r, _c.g, _c.b);
    }
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const EKOR = 9;
function Layang() {
  const S = useMainan();
  const [geo, mat, tali, taliMat, pita] = useMemo(() => {
    const t = new THREE.BufferGeometry();
    t.setAttribute('position', new THREE.BufferAttribute(new Float32Array(13 * 3), 3));
    return [layangGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), t, new THREE.LineBasicMaterial({ color: '#f4f0e6', transparent: true, opacity: 0.7 }), new THREE.PlaneGeometry(0.1, 0.045)];
  }, []);
  useEffect(() => () => [geo, mat, tali, taliMat, pita].forEach((o) => o.dispose()), [geo, mat, tali, taliMat, pita]);
  const k = useRef(0);
  const badan = useRef(null);
  const ekor = useRef([]);
  const garisRef = useRef(null);
  const Y = tanah(LAYANG.x, LAYANG.z);
  useFrame(({ clock }, delta) => {
    k.current += ((S.layang ? 1 : 0) - k.current) * Math.min(1, Math.min(delta, 0.1) * 0.7);
    const u = k.current;
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    const B = badan.current;
    const naik = u * u * (3 - 2 * u);
    B.position.set(LAYANG.x - 0.12 - naik * (1.5 + 0.35 * Math.sin(t * 0.6)), Y + 0.42 + naik * (2.6 + 0.25 * Math.sin(t * 0.9)), LAYANG.z - 0.05 - naik * (1.5 + 0.4 * Math.sin(t * 0.43 + 1)));
    B.rotation.set(-0.5 * naik + 0.08 * Math.sin(t * 1.7), 0.6, 0.22 * naik * Math.sin(t * 1.1) + (1 - naik) * 0.5);
    ekor.current.forEach((m, i) => {
      if (!m) return;
      const q = i + 1;
      m.position.set(B.position.x - naik * 0.05 * q * 0.8 + naik * 0.05 * Math.sin(t * 3 - q * 0.7), Math.max(Y + 0.02, B.position.y - 0.34 - 0.095 * q * (0.25 + 0.75 * naik)), B.position.z - naik * 0.06 * q + naik * 0.05 * Math.cos(t * 2.6 - q * 0.6));
      m.rotation.set(0, 0.5 + q, 0.6 * Math.sin(t * 3 - q));
    });
    const a = tali.attributes.position;
    for (let i = 0; i <= 12; i++) {
      const w = i / 12;
      a.setXYZ(i, LAYANG.x + (B.position.x - LAYANG.x) * w, Y + 0.42 + (B.position.y - Y - 0.42) * w - 0.35 * naik * Math.sin(Math.PI * w), LAYANG.z + (B.position.z - LAYANG.z) * w);
    }
    a.needsUpdate = true;
    garisRef.current.visible = naik > 0.03;
  });
  return (
    <group userData={SOFT}>
      <mesh ref={badan} geometry={geo} material={mat} raycast={ayem} userData={SOFT} />
      {Array.from({ length: EKOR }, (_, i) => (
        <mesh key={i} ref={(m) => (ekor.current[i] = m)} geometry={pita} raycast={ayem} userData={SOFT}>
          <meshStandardMaterial color={['#ff8fb4', '#ffd05a', '#7fc4f0'][i % 3]} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
      ))}
      <line ref={garisRef} geometry={tali} material={taliMat} frustumCulled={false} raycast={ayem} userData={SOFT} />
    </group>
  );
}
function Teh() {
  const S = useMainan();
  const refs = useRef([]);
  const [x, y, z] = useMemo(() => {
    const [c, s] = [Math.cos(MEJA_TEH.r), Math.sin(MEJA_TEH.r)];
    return [MEJA_TEH.x + c * 0.1 + s * 0.05, tanah(MEJA_TEH.x, MEJA_TEH.z) + 0.422, MEJA_TEH.z - s * 0.1 + c * 0.05];
  }, []);
  useFrame(({ camera, clock }) => {
    const t = isMotionOff() ? 0.4 : clock.elapsedTime * 0.35;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const u = (t + i / 3) % 1;
      m.quaternion.copy(camera.quaternion);
      m.position.set(0.012 * Math.sin(u * 7 + i), 0.02 + 0.17 * u, 0);
      m.scale.setScalar(0.04 + 0.08 * u);
      m.material.opacity = 0.35 * Math.sin(Math.PI * u);
    });
  });
  if (!S.teh) return null;
  return (
    <group position={[x, y, z]} userData={SOFT}>
      <mesh raycast={ayem} userData={SOFT}>
        <cylinderGeometry args={[0.029, 0.029, 0.004, 18]} />
        <meshStandardMaterial color="#a8622a" roughness={0.15} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => (refs.current[i] = m)} raycast={ayem} userData={SOFT}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={BULAT} color="#e4eaee" transparent depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ Pulau Mimpi

const PAD = new THREE.PlaneGeometry(LANTAI_MIMPI.s - 0.05, LANTAI_MIMPI.s - 0.05).rotateX(-Math.PI / 2);
const WARNA_UBIN = ['#ff7f9c', '#ffc252', '#74c7ff', '#b78cff'];
function UbinIngat({ kilat }) {
  const mats = useMemo(() => WARNA_UBIN.map((w) => new THREE.MeshBasicMaterial({ color: w, transparent: true, depthWrite: false, toneMapped: false })), []);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  const g = useRef(null);
  useFrame((_, dt) => {
    const M = getMain().main;
    const main = M?.id === 'ubin';
    let ada = main;
    mats.forEach((m, i) => {
      kilat.current[i] = Math.max(0, kilat.current[i] - Math.min(dt, 0.1) * 2.4);
      m.opacity = Math.min(0.95, kilat.current[i] + (main && M.babak === 'injak' ? 0.14 : 0));
      ada ||= kilat.current[i] > 0;
    });
    g.current.visible = ada;
  });
  return (
    <group ref={g} userData={SOFT} visible={false}>
      {mats.map((m, i) => {
        const [x, z] = pusatUbinMimpi(i);
        return <mesh key={i} geometry={PAD} material={m} position={[x, 0.054, z]} raycast={ayem} userData={SOFT} renderOrder={2} />;
      })}
    </group>
  );
}
const BATANG = 26;
function BungaSiram() {
  const S = useMainan();
  const [geo, mat] = useMemo(() => {
    const W = ['#ff8fb4', '#ffd05a', '#c9a0ff', '#ffffff', '#ff9a6a'];
    const B = [];
    for (let i = 0; i < BATANG; i++) {
      const r = 0.36 * Math.sqrt((i + 0.5) / BATANG);
      const a = i * 2.39996;
      const h = 0.2 + 0.1 * ((i * 7) % 5) / 4;
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      B.push(silinder(0.005, 0.007, h, [x, h / 2, z], '#4f8f3f', undefined, 6), bola(0.03, [x + 0.02, h * 0.45, z], '#5fa34a', [1.3, 0.3, 0.6], 6), bola(0.016, [x, h + 0.008, z], '#f6c945', undefined, 8));
      for (let k = 0; k < 5; k++) B.push(bola(0.021, [x + Math.sin(k * 1.2566) * 0.026, h + 0.002, z + Math.cos(k * 1.2566) * 0.026], W[i % 5], [1, 0.45, 1], 7));
    }
    return [mergeGeometries(B), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })];
  }, []);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  const g = useRef(null);
  const k = useRef(0.12);
  useFrame((_, dt) => {
    k.current += (0.16 + (0.84 * S.siram) / SIRAM_PENUH - k.current) * Math.min(1, dt * 2.2);
    g.current.scale.set(0.55 + 0.45 * k.current, k.current, 0.55 + 0.45 * k.current);
  });
  const y = tanah(BEDENG.x, BEDENG.z) + 0.06;
  return (
    <group position={[BEDENG.x, y, BEDENG.z]} userData={LEWAT}>
      <mesh ref={g} geometry={geo} material={mat} castShadow userData={LEWAT} />
      <Percik n={S.siram} />
    </group>
  );
}
/** Tetes air sebentar sesudah menyiram. */
function Percik({ n }) {
  const refs = useRef([]);
  const u = useRef(9);
  useEffect(() => {
    if (n) u.current = 0;
  }, [n]);
  useFrame((_, dt) => {
    u.current += Math.min(dt, 0.1);
    refs.current.forEach((m, i) => {
      if (!m) return;
      const t = (u.current - i * 0.045) / 0.5;
      m.visible = t > 0 && t < 1 && !isMotionOff();
      m.position.set(Math.sin(i * 2.4) * 0.3 * (i / 16), 0.55 * (1 - t * t), Math.cos(i * 2.4) * 0.3 * (i / 16));
    });
  });
  return Array.from({ length: 16 }, (_, i) => (
    <mesh key={i} ref={(m) => (refs.current[i] = m)} visible={false} raycast={ayem} userData={SOFT}>
      <sphereGeometry args={[0.011, 6, 5]} />
      <meshStandardMaterial color="#bfe6ff" roughness={0.1} />
    </mesh>
  ));
}

// ------------------------------------------------------------ Terminal Senja

const kelopakGeo = () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5).bezierCurveTo(0.5, -0.25, 0.42, 0.35, 0.08, 0.5).lineTo(0, 0.4).lineTo(-0.08, 0.5).bezierCurveTo(-0.42, 0.35, -0.5, -0.25, 0, -0.5);
  return new THREE.ShapeGeometry(s, 8);
};
function KelopakJatuh() {
  const [geo, mat, tepi, isi, tiang] = useMemo(() => [kelopakGeo(), new THREE.MeshBasicMaterial({ color: '#ff9fc0', side: THREE.DoubleSide, toneMapped: false }), garis('#ffd0e0'), cahaya('#ff9fc0'), cahaya('#ffb8d0', { map: null, side: THREE.DoubleSide })], []);
  useEffect(() => () => [geo, mat, tepi, isi, tiang].forEach((o) => o.dispose()), [geo, mat, tepi, isi, tiang]);
  const g = useRef(null);
  const jatuh = useRef(null);
  const lantai = useRef(null);
  useFrame(({ camera }) => {
    const M = getMain().main;
    const u = M?.id === 'kelopak' ? (performance.now() - M.at) / 1000 : -1;
    const lama = M ? KELOPAK.jatuh[M.t] : 1;
    const ke = Math.floor(u / lama);
    const ada = u >= 0 && ke < KELOPAK.banyak;
    g.current.visible = ada;
    if (!ada) return;
    const f = u / lama - ke;
    const [x, z] = JATUH[M.urut[ke]];
    g.current.position.set(x, tanah(x, z) + 0.05, z);
    const m = jatuh.current;
    m.visible = !M.kena;
    m.position.set(0.16 * Math.sin(f * 9) * (1 - f), 2.6 * (1 - f) + 0.05, 0.12 * Math.cos(f * 7) * (1 - f));
    m.rotation.set(f * 7, f * 5, 0.5 * Math.sin(f * 11));
    const q = Math.hypot(camera.position.x - x, camera.position.z - z) < KELOPAK.jari;
    tepi.color.set(q || M.kena ? '#8dffb0' : '#ffd0e0');
    tepi.opacity = 0.95;
    tiang.opacity = M.kena ? 0 : 0.3;
    isi.opacity = M.kena ? 0.9 * (1 - f) * 3 : 0.25 + 0.4 * f;
    lantai.current.scale.set(KELOPAK.jari, 1, KELOPAK.jari);
  });
  return (
    <group ref={g} visible={false} userData={SOFT}>
      <mesh ref={jatuh} geometry={geo} material={mat} scale={0.34} raycast={ayem} userData={SOFT} />
      <group ref={lantai}>
        <mesh geometry={GELANG} material={tepi} raycast={ayem} userData={SOFT} />
        <mesh geometry={RATA} material={isi} scale={[2.2, 1, 2.2]} position={[0, -0.004, 0]} raycast={ayem} userData={SOFT} />
        <mesh geometry={TIANG} material={tiang} scale={[0.5, 2.8, 0.5]} raycast={ayem} userData={SOFT} />
      </group>
    </group>
  );
}
const perahuGeo = () => {
  const g = new THREE.BufferGeometry();
  const [a, b, c, d, e, f] = [[-0.17, 0.09, 0], [0.17, 0.09, 0], [0, 0, 0.01], [0, 0.055, 0.065], [0, 0.055, -0.065], [0, 0.17, 0]];
  const [p, q] = [[-0.075, 0.05, 0], [0.075, 0.05, 0]];
  const T = [a, c, d, d, c, b, a, e, c, e, b, c, p, d, f, d, q, f, p, f, e, e, f, q];
  g.setAttribute('position', new THREE.Float32BufferAttribute(T.flat(), 3));
  g.computeVertexNormals();
  return g;
};
function PerahuKertas() {
  const S = useMainan();
  const [geo, mats, pendar] = useMemo(() => [perahuGeo(), ['#fff8e8', '#ffd9e4', '#dff0ff'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide })), cahaya('#ffcf8a')], []);
  useEffect(() => () => [geo, pendar, ...mats].forEach((o) => o.dispose()), [geo, mats, pendar]);
  const refs = useRef([]);
  const lahir = useRef(new Float32Array(PERAHU_MAKS).fill(-1));
  useEffect(() => {
    if (S.perahu) lahir.current[(S.perahu - 1) % PERAHU_MAKS] = 0;
  }, [S.perahu]);
  const arah = useMemo(() => {
    const [x, z] = diTeras(1, 0);
    const a = [x - TERRACE.x, z - TERRACE.z];
    // Jarak dari pagar sampai airnya cukup dalam: dibawa angin sampai ke sana.
    let d = 0.5;
    while (d < 8 && linimasaSdf(AIR_SENJA.bx + a[0] * d, AIR_SENJA.bz + a[1] * d) < 0.7) d += 0.1;
    return [...a, d];
  }, []);
  useFrame(({ clock, camera }, delta) => {
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const u = lahir.current[i];
      g.visible = u >= 0 && u < 70;
      if (!g.visible) return;
      lahir.current[i] += Math.min(delta, 0.1);
      const turun = Math.min(1, u / 3);
      const maju = arah[2] * turun + Math.max(0, u - 3) * 0.12;
      const geser = 0.25 * Math.sin(u * 0.13 + i * 2) + (i % 3 - 1) * 0.02 * u * 0.5;
      const y = turun < 1 ? 0.46 + 0.45 * Math.sin(Math.PI * turun) - 0.62 * turun * turun : -0.16 + 0.018 * Math.sin(t * 1.6 + i);
      g.position.set(AIR_SENJA.bx + arah[0] * maju - arah[1] * geser, y, AIR_SENJA.bz + arah[1] * maju + arah[0] * geser);
      g.rotation.set(0.07 * Math.sin(t * 1.3 + i), Math.atan2(-arah[1], arah[0]) + 0.2 * Math.sin(u * 0.2 + i), 0.08 * Math.sin(t * 1.7 + i));
      g.scale.setScalar(1.7 * Math.min(1, (70 - u) / 6));
      g.children[1].quaternion.copy(g.quaternion).invert().multiply(camera.quaternion);
    });
  });
  return Array.from({ length: PERAHU_MAKS }, (_, i) => (
    <group key={i} ref={(g) => (refs.current[i] = g)} visible={false} userData={SOFT}>
      <mesh geometry={geo} material={mats[i % 3]} raycast={ayem} userData={SOFT} />
      <mesh material={pendar} position={[0, 0.09, 0]} raycast={ayem} userData={SOFT}>
        <planeGeometry args={[0.34, 0.34]} />
      </mesh>
    </group>
  ));
}

// ------------------------------------------------------------ pengatur

const PUSAT = {
  sorot: [ARENA_SOROT.x, ARENA_SOROT.z, 3.4],
  kincir: [ISLAND_BY_ID.langit.x, ISLAND_BY_ID.langit.z, 8.5],
  ubin: [LANTAI_MIMPI.x, LANTAI_MIMPI.z, 2.4],
  kelopak: [TERRACE.x, TERRACE.z, 3.6],
};
export function TamanMain() {
  const camera = useThree((s) => s.camera);
  const S = useMainan();
  const kilat = useRef([0, 0, 0, 0]);
  const play = useMemo(() => (nama, x, z, nada, keras = 1) => {
    const s = trainSfxSpace(camera, _v.set(x, 0.5, z), 12);
    playTrainSfx(nama, s.level * keras, s.pan, nada);
  }, [camera]);
  useEffect(() => {
    const on = ({ detail }) => {
      const { x, z } = camera.position;
      if (detail === 'teh') play(getMain().teh ? 'clack' : 'tuang', x, z);
      else if (detail === 'siram') play('tuang', x, z, undefined, 0.8);
      else if (detail === 'lampu') play('angklung', x, z, NADA[getMain().warna], 0.5);
      else play('clack', x, z);
    };
    window.addEventListener('arme:main', on);
    return () => {
      window.removeEventListener('arme:main', on);
      berhenti();
    };
  }, [camera, play]);
  useFrame((_, delta) => {
    const M = getMain().main;
    if (!M) return;
    const { x, y, z } = camera.position;
    const [px, pz, jauh] = PUSAT[M.id];
    if (y > 2.2 || Math.hypot(x - px, z - pz) > jauh) {
      berhenti();
      kabari('Permainannya ditunda', 'Bisa diulang kapan saja.');
      return;
    }
    const bunyi = (h) => {
      if (!h) return;
      if (h.apa === 'masuk') play('angklung', x, z, NADA[4], 0.5);
      if (h.apa === 'kincir') play('angklung', x, z, NADA[h.ke], 0.9);
      if (h.apa === 'jatuh') play('kendang', x, z, 'pak', 0.35);
      if (h.apa === 'tangkap') play('angklung', x, z, NADA[Math.min(7, h.skor % 8)], 0.8);
      if (h.pad !== undefined && h.pad !== null) {
        kilat.current[h.pad] = 1;
        play(h.benar === undefined ? 'angklung' : 'kendang', x, z, h.benar === undefined ? NADA_UBIN[h.pad] : 'dut', 0.9);
        if (h.benar !== undefined) kilat.current[h.benar] = 1.6;
      }
      if (h.apa === 'selesai') {
        kabari(...h.kabar);
        if (h.naik) play('gong', x, z, 'gong', 0.6);
      }
    };
    if (M.id === 'ubin') bunyi(injakUbin(ubinTengah(x, z)));
    bunyi(langkahMain(x, z, Math.min(delta, 0.1)));
  });
  const I = ISLAND_BY_ID;
  const sorot = useDekat(I.sorot.x, I.sorot.z);
  const langit = useDekat(I.langit.x, I.langit.z, 14);
  const mimpi = useDekat(I.mimpi.x, I.mimpi.z, 13);
  return (
    <>
      <BendaDiam />
      <Kincir dekat={langit} />
      <BungaSiram />
      {sorot && <LampuKejar />}
      {S.stick && <StickDiTangan />}
      {langit && (
        <>
          <Layang />
          <Teh />
        </>
      )}
      {mimpi && (
        <>
          <UbinIngat kilat={kilat} />
          <KelopakJatuh />
          <PerahuKertas />
        </>
      )}
    </>
  );
}
