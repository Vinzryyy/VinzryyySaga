/**
 * Gambar dan gerak untuk malamKota.js: enam lentera kisah di sekeliling Pohon
 * Terakhir (selalu ada), dan malam penutupnya: warga yang berkumpul, lentera
 * yang menyala bergiliran, bunga di Pohon, lalu hanabi (HanabiLaut.jsx).
 */
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { createFigure, disposeFigure, figureMaterial } from '../../kit/figureKit';
import { poseBreath, poseClap, poseLook, poseReset } from '../../kit/figureMotion';
import { nightOf, pinjamJam, townHour } from '../dayClock';
import { kabari, kabariLangsung, tahanKabar } from '../walk/jelajah';
import { Pendar, SOFT, ayem, belumMalam, detak } from './ceritaBersama';
import HanabiLaut from './HanabiLaut';
import { DUDUK_HANABI } from './hanabi';
import { cincin, kotak, silinder } from './SetTunas';
import { JAM_HANABI, JAM_MALAM, JAUH, LENTERA_KISAH, WAKTU, adegan, berhentiMalam, getMalam, kalimatDi, kisahTamat, setMalam, subscribeMalam, tandaiMalam } from './malamKota';

const TINGGI = 0.98; // titik tengah kertas lentera
const _v = new THREE.Vector3();
const ke = (a, b, k, dt) => a + (b - a) * Math.min(1, dt * k);

// ------------------------------------------------------------ lentera kisah

/** Tiang kayu bersiku dengan lentera kertas; kertasnya terpisah supaya bisa menyala. */
function tiangGeo() {
  const kayu = '#5a3b26';
  const B = [];
  for (const L of LENTERA_KISAH) {
    const g = [
      silinder(0.1, 0.12, 0.05, [0, 0.025, 0], '#8b8578', undefined, 14),
      silinder(0.02, 0.026, 1.3, [0, 0.66, 0], kayu, undefined, 10),
      kotak(0.028, 0.028, 0.26, [0, 1.25, 0.08], kayu),
      kotak(0.1, 0.02, 0.1, [0, 1.31, 0], '#3c2a1e'),
      silinder(0.003, 0.003, 0.09, [0, 1.2, 0.18], '#2c2420', undefined, 5),
      silinder(0.045, 0.05, 0.022, [0, TINGGI + 0.155, 0.18], '#2c2420', undefined, 16),
      silinder(0.05, 0.045, 0.022, [0, TINGGI - 0.155, 0.18], '#2c2420', undefined, 16),
      cincin(0.012, 0.004, [0, TINGGI - 0.18, 0.18], L.warna),
      silinder(0.006, 0.012, 0.1, [0, TINGGI - 0.23, 0.18], L.warna, undefined, 8),
    ];
    // Lengannya menghadap ke luar, supaya lenteranya tidak tertutup batang pohon.
    const a = Math.atan2(L.x, L.z);
    for (const q of g) B.push((q.index ? q.toNonIndexed() : q).rotateY(a).translate(L.x, 0, L.z));
  }
  return mergeGeometries(B);
}
/** Kertas membulat berusuk. */
const KERTAS = (() => {
  const P = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    P.push(new THREE.Vector2(0.05 + 0.062 * Math.sin(Math.PI * u) ** 0.7 + 0.0025 * Math.cos(u * Math.PI * 18), (u - 0.5) * 0.3));
  }
  return new THREE.LatheGeometry(P, 24);
})();
const REDUP = new THREE.Color('#8f8778');
const PUTIH = new THREE.Color('#f4ead6');
const _c = new THREE.Color();
const tempatKertas = LENTERA_KISAH.map((L) => {
  const r = Math.hypot(L.x, L.z);
  return [L.x + (L.x / r) * 0.18, TINGGI, L.z + (L.z / r) * 0.18];
});

function LenteraKisah() {
  const geo = useMemo(() => tiangGeo(), []);
  const kayu = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), []);
  const kertas = useMemo(() => LENTERA_KISAH.map((L) => new THREE.MeshStandardMaterial({ color: '#efe6d2', emissive: L.warna, emissiveIntensity: 0, roughness: 0.8, side: THREE.DoubleSide })), []);
  useEffect(() => () => [geo, kayu, ...kertas].forEach((o) => o.dispose()), [geo, kayu, kertas]);
  const titik = useMemo(() => LENTERA_KISAH.map((L, i) => ({ p: tempatKertas[i], w: L.warna, u: 1.5 })), []);
  const terang = useRef(new Float32Array(LENTERA_KISAH.length));
  const s = useRef({ t: 0, ada: kisahTamat(), jumlah: null, k: LENTERA_KISAH.map(() => 0) });
  const ref = useRef([]);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const q = s.current;
    q.t -= dt;
    if (q.t <= 0) {
      q.t = 1;
      q.ada = kisahTamat();
      // Kisah yang baru tamat: kabarnya menunggu kalimat penutup pulaunya selesai.
      if (q.jumlah !== null && q.ada.length > q.jumlah) {
        const penuh = q.ada.length === LENTERA_KISAH.length;
        setTimeout(() => kabari(penuh ? 'Semua lentera kota menyala' : 'Satu lentera menyala di kota', penuh ? 'Datanglah ke Pohon di tengah kota.' : `${q.ada.length} dari ${LENTERA_KISAH.length} kisah selesai.`), 11000);
      }
      q.jumlah = q.ada.length;
    }
    const M = getMalam();
    const n = M.jalan ? adegan(malamT.t).nyala : -1;
    const malam = nightOf(townHour());
    const t = detak(clock);
    LENTERA_KISAH.forEach((L, i) => {
      const on = n >= 0 ? i < n : q.ada.includes(L.id);
      q.k[i] = ke(q.k[i], on ? 1 : 0, on ? 1.6 : 4, dt);
      const kedip = 0.94 + 0.06 * Math.sin(t * 5.1 + i * 2) * Math.sin(t * 2.3 + i);
      kertas[i].emissiveIntensity = q.k[i] * kedip * (0.4 + 0.3 * malam);
      kertas[i].color.copy(REDUP).lerp(_c.set(L.warna).lerp(PUTIH, 0.35), q.k[i]);
      terang.current[i] = q.k[i] * kedip * (0.08 + 0.34 * malam);
      const m = ref.current[i];
      if (m) m.rotation.set(0.03 * Math.sin(t * 1.1 + i), t * 0.05, 0.03 * Math.cos(t * 0.9 + i * 2));
    });
  });
  return (
    <>
      <mesh geometry={geo} material={kayu} castShadow receiveShadow userData={{ noBatch: true }} />
      {tempatKertas.map((p, i) => (
        <mesh key={i} ref={(m) => (ref.current[i] = m)} position={p} geometry={KERTAS} material={kertas[i]} userData={{ ...SOFT, noBatch: true }} raycast={ayem} />
      ))}
      <Pendar titik={titik} terang={terang} />
    </>
  );
}

// ------------------------------------------------------------ warga yang berkumpul

const der = (d, r) => [Math.cos((d * Math.PI) / 180) * r, Math.sin((d * Math.PI) / 180) * r];
/** Berdiri di sela lentera, tidak di jalan yang dilewati warga lain. */
export const TEMPAT_WARGA = [[122, 2.75], [102, 2.95], [78, 2.8], [58, 2.65], [30, 2.7], [12, 2.85], [-6, 2.6], [-20, 2.8], [-58, 2.75], [-76, 2.9], [-104, 2.75], [-124, 2.65]].map(([d, r]) => der(d, r));
const BADAN = ['dewasa', 'ramping', 'bocah', 'lansia', 'dewasa', 'remaja', 'kekar', 'ramping', 'dewasa', 'bocah', 'lansia', 'remaja'];
const BAJU = ['#3f6f8f', '#c8743a', '#e8b84a', '#6a5a7a', '#5a7a5a', '#d87a94', '#8a4a3a', '#4a5a8a', '#b8a888', '#6fa8a0', '#8a7a5a', '#a85a6a'];
const RAMBUT = ['short', 'bun', 'twin', 'bald', 'cropped', 'pony', 'short', 'bob', 'curly', 'spiky', 'bun', 'wavy'];
const KULIT = ['#e8bf98', '#d9a97e', '#f0cda8', '#c8966c'];
const RUPA = TEMPAT_WARGA.map((p, i) => ({
  p,
  yaw: Math.atan2(-p[0], -p[1]),
  seed: i * 1.93,
  spec: { body: BADAN[i], outfit: ['shirt', 'dress', 'shirt', 'robe', 'happi', 'tunic'][i % 6], top: BAJU[i], bottom: ['#3a3a4a', '#4a5a72', '#5a4634'][i % 3], collar: '#f2ece0', obi: '#c8423a', hair: BADAN[i] === 'lansia' ? '#c9c3ba' : ['#1f1a17', '#2a1f1a', '#3a2a20'][i % 3], hairStyle: RAMBUT[i], skin: KULIT[i % KULIT.length], seed: 700 + i },
}));

function WargaKumpul({ lite }) {
  const orang = useMemo(() => {
    const material = figureMaterial();
    return { material, list: RUPA.filter((_, i) => !lite || i % 2 === 0).map((q) => ({ ...q, fig: createFigure(q.spec, material) })) };
  }, [lite]);
  useEffect(() => () => {
    orang.list.forEach((q) => disposeFigure(q.fig));
    orang.material.dispose();
  }, [orang]);
  const tepuk = useRef(0);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = detak(clock);
    const A = adegan(malamT.t);
    tepuk.current = ke(tepuk.current, A.bunga && malamT.t < WAKTU.bunga + 4 ? 1 : 0, 3, dt);
    orang.list.forEach((q) => {
      const f = q.fig;
      poseReset(f);
      poseBreath(f, t, q.seed);
      // Memandang lentera yang baru menyala, lalu menengadah ke bunganya.
      const L = LENTERA_KISAH[Math.max(0, A.nyala - 1)];
      const arah = A.nyala > 0 && !A.bunga ? Math.atan2(L.x - q.p[0], L.z - q.p[1]) : q.yaw;
      const beda = Math.atan2(Math.sin(arah - q.yaw), Math.cos(arah - q.yaw));
      q.toleh = ke(q.toleh ?? 0, Math.max(-1, Math.min(1, beda)), 2, dt);
      poseLook(f, q.toleh, A.bunga ? -0.3 : -0.12, 1);
      if (!isMotionOff() && tepuk.current > 0.01) poseClap(f, t + q.seed, 2.1, tepuk.current);
    });
  });
  return orang.list.map((q) => (
    <group key={q.seed} position={[q.p[0], 0, q.p[1]]} rotation={[0, q.yaw, 0]} userData={{ ...SOFT, noBatch: true }}>
      <primitive object={q.fig.mesh} scale={q.fig.m.scale} />
    </group>
  ));
}

// ------------------------------------------------------------ jalannya malam

/** Detik malam yang sedang berjalan; dibaca bagian lain tiap frame. */
const malamT = { t: 0 };
// Dev saja: lompat ke detik tertentu.
if (import.meta.env.DEV && typeof window !== 'undefined') window.__malamKe = (t) => (malamT.t = t);
const waktuHanabi = () => malamT.t - WAKTU.api;
/** Pengunjung ikut duduk di tepi teluk, dan kembali ke Pohon sesudahnya (PetaWalk.jsx). */
const dudukkan = (b) => window.dispatchEvent(new CustomEvent('arme:duduk', { detail: b }));
// Lagu penutup: kalimat pendek angklung, sendiri-sendiri, tidak meniru lagu mana pun.
const LAGU = [523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 659.25, 523.25, 587.33, 659.25, 783.99, 1046.5, 880, 783.99, 659.25];

function Malam({ lite }) {
  const camera = useThree((s) => s.camera);
  const lama = useRef(0);
  const nada = useRef(0);
  const [babak, setBabak] = useState(0); // 0 gelap, 1 di Pohon, 2 di tepi laut
  const pulang = useRef(-1);
  useEffect(() => {
    malamT.t = 0;
    setMalam({ padam: true });
    tahanKabar(true);
    const a = setTimeout(() => {
      if (belumMalam(townHour())) pinjamJam(JAM_MALAM);
      setBabak(1);
    }, 900);
    const b = setTimeout(() => setMalam({ padam: false }), 1600);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      dudukkan(null);
      tahanKabar(false);
      pinjamJam(null);
      malamT.t = 0;
    };
  }, []);
  useFrame((_, delta) => {
    const { x, y, z } = camera.position;
    const t = (malamT.t += Math.min(delta, 0.1));
    const diLaut = Math.hypot(x - DUDUK_HANABI.x, z - DUDUK_HANABI.z) < 2;
    if (babak === 2 ? !diLaut && t > WAKTU.pindah + 3 : t < WAKTU.pindah && (Math.hypot(x, z) > JAUH || y > 3)) {
      const usai = t >= WAKTU.tutup;
      berhentiMalam();
      if (!usai) kabari('Malam lenteranya ditunda', 'Kembali ke Pohon untuk memulainya lagi.');
      return;
    }
    if (lama.current < WAKTU.pindah && t >= WAKTU.pindah) {
      if (isMotionOff()) {
        // Tanpa gerak: hanabinya dilewati, langsung ke penutup.
        malamT.t = WAKTU.tutup - 0.05;
        lama.current = malamT.t;
        return;
      }
      dudukkan(DUDUK_HANABI);
    }
    if (babak === 1 && diLaut) {
      pinjamJam(JAM_HANABI);
      setBabak(2);
    }
    const K = kalimatDi(lama.current, t);
    const play = (nama, p, note, keras) => {
      const s = trainSfxSpace(camera, _v.set(...p), 14);
      playTrainSfx(nama, Math.max(0.25, s.level) * keras, s.pan, note);
    };
    if (K) {
      kabariLangsung(K[1], K[2]);
      const i = LENTERA_KISAH.findIndex((L) => L.nama === K[1]);
      if (i >= 0) play('angklung', tempatKertas[i], LENTERA_KISAH[i].nada, 0.9);
      if (K[0] === WAKTU.bunga) {
        play('gong', [0, 1, 0], 'gong', 0.8);
        setMalam({ bunga: true });
      }
      if (K[0] === WAKTU.tutup) tandaiMalam();
    }
    if (t > WAKTU.bunga + 1 && t < WAKTU.pindah) {
      const n = Math.floor((t - WAKTU.bunga - 1) / 0.62);
      if (n !== nada.current) {
        nada.current = n;
        if (n % 9 !== 8) play('angklung', [0, 1, 0], LAGU[n % LAGU.length], 0.4);
      }
    }
    lama.current = t;
    if (adegan(t).selesai && pulang.current < 0) {
      pulang.current = t;
      dudukkan(null);
    }
    if (pulang.current >= 0 && (!diLaut || t > pulang.current + 4)) berhentiMalam();
  });
  if (babak === 0) return null;
  return babak === 1 ? <WargaKumpul lite={lite} /> : <HanabiLaut lite={lite} waktu={waktuHanabi} />;
}

export default function LenteraKota({ lite = false }) {
  const jalan = useSyncExternalStore(subscribeMalam, () => getMalam().jalan);
  useEffect(() => berhentiMalam, []);
  return (
    <group userData={{ noBatch: true }}>
      <LenteraKisah />
      {jalan && <Malam lite={lite} />}
    </group>
  );
}
