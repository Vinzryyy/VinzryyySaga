/**
 * Kejutan kecil di sabuk pantai bawah tebing (data: jelajah.js). Tiap benda
 * menjawab dengan caranya sendiri saat didekati atau diketuk, lalu kembali
 * seperti semula setelah ditinggal, jadi bisa dimainkan lagi.
 *
 * Bingkai lokal tiap kejutan: +z ke arah laut, x menyusur pantai.
 */
import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { playSfx } from '../../../../lib/townSfx';
import { WATER_Y, islandGroundY } from '../PetaIsland';
import { PANDANG, temukan } from './jelajah';
import { BadanKodok } from './BadanKodok';
import KejutanWaktu from './KejutanWaktu';
import { pasang, useDekat } from './pasang';

const DIAM = { walkIgnore: true, noBatch: true };
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const halus = (v) => v * v * (3 - 2 * v);

const bahan = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra });
const M = {
  hitam: bahan('#1d1a1a', { roughness: 0.3 }),
  batu: bahan('#a9a196'),
  batu2: bahan('#8f8a86'),
  kayu: bahan('#7a4a2c'),
  kaca: bahan('#bfe3ea', { roughness: 0.15, transparent: true, opacity: 0.72 }),
  merah: bahan('#d0503c'),
  kertas: bahan('#fdf6e6', { side: THREE.DoubleSide, flatShading: true }),
  kepiting: bahan('#e2683c'),
  kerang: bahan('#f3cdb6'),
  kerangDalam: bahan('#e59a8a'),
  pasir: bahan('#dcc394'),
  kuningan: bahan('#c89a4a', { metalness: 0.5, roughness: 0.35 }),
};
const BOLA = new THREE.SphereGeometry(1, 16, 12);
const BATU = new THREE.DodecahedronGeometry(1, 1);
const TIANG = new THREE.CylinderGeometry(1, 1, 1, 10);
const Bola = ({ m, p, s }) => <mesh geometry={BOLA} material={m} position={p} scale={s} />;

// ------------------------------------------------------------ kodok

const KODOK = [
  { x: -0.34, z: 0.05, s: 1, ke: [-1.0, 1.5], mulai: 0 },
  { x: 0.08, z: -0.08, s: 0.82, ke: [0.1, 1.9], mulai: 0.28 },
  { x: 0.42, z: 0.1, s: 0.7, ke: [0.9, 1.5], mulai: 0.5 },
];
function Kodok({ bus }) {
  const K = useMemo(() => pasang('kodok'), []);
  const refs = useRef([]);
  const cek = useDekat(bus, K, 2, 6);
  const cebur = useRef(new Set());
  useFrame(({ clock }, dt) => {
    const D = cek(dt);
    if (D.baru) temukan('kodok');
    if (!D.on) cebur.current.clear();
    KODOK.forEach((k, i) => {
      const g = refs.current[i];
      if (!g) return;
      const u = D.on ? clamp01((D.t - k.mulai) / 0.62) : 0;
      const y0 = K.tanah(k.x, k.z) + 0.1;
      const tz = K.air + k.ke[1] - 1;
      g.position.set(k.x + (k.ke[0] - k.x) * u, y0 + (WATER_Y - 0.14 - y0) * u + Math.sin(u * Math.PI) * 0.75, k.z + (tz - k.z) * u);
      g.rotation.x = -Math.cos(u * Math.PI) * 0.5 * Math.min(1, u * 8);
      g.visible = u < 1;
      const napas = isMotionOff() ? 0 : Math.sin(clock.elapsedTime * 3.2 + i * 2) * 0.03;
      g.scale.set(k.s, k.s * (1 + napas), k.s);
      if (u >= 1 && !cebur.current.has(i)) {
        cebur.current.add(i);
        playSfx('splash');
      }
    });
  });
  return (
    <group position={[K.x, 0, K.z]} rotation={[0, K.rot, 0]}>
      {KODOK.map((k, i) => (
        <mesh key={i} geometry={BATU} material={i % 2 ? M.batu2 : M.batu} position={[k.x, K.tanah(k.x, k.z) + 0.01, k.z]} scale={[0.2 * k.s + 0.04, 0.09, 0.17 * k.s + 0.04]} castShadow receiveShadow />
      ))}
      {KODOK.map((k, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)}>
          <BadanKodok />
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ lonceng angin

const FURIN = [-0.52, -0.26, 0, 0.26, 0.52];
function Lonceng({ bus }) {
  const K = useMemo(() => pasang('lonceng'), []);
  const refs = useRef([]);
  const amp = useRef(0);
  const cek = useDekat(bus, K, 1.9, 3.2);
  const y = K.tanah(0, 0);
  useFrame(({ clock }, dt) => {
    const D = cek(dt);
    if (D.baru) {
      amp.current = 1;
      playSfx('lonceng');
      temukan('lonceng');
    }
    amp.current = Math.max(isMotionOff() ? 0 : 0.12, amp.current - dt * 0.22);
    FURIN.forEach((_, i) => {
      if (refs.current[i]) refs.current[i].rotation.z = Math.sin(clock.elapsedTime * (3.1 + i * 0.23) + i) * 0.42 * amp.current;
    });
  });
  return (
    <group position={[K.x, y, K.z]} rotation={[0, K.rot, 0]}>
      {[-0.78, 0.78].map((x) => (
        <mesh key={x} geometry={TIANG} material={M.kayu} position={[x, 0.55, 0]} scale={[0.035, 1.3, 0.035]} castShadow />
      ))}
      <mesh geometry={TIANG} material={M.kayu} position={[0, 1.18, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.03, 1.86, 0.03]} castShadow />
      {FURIN.map((x, i) => (
        <group key={x} ref={(el) => (refs.current[i] = el)} position={[x, 1.16, 0]}>
          <mesh geometry={TIANG} material={M.merah} position={[0, -0.07, 0]} scale={[0.004, 0.14, 0.004]} />
          <mesh material={i % 2 ? M.kaca : M.merah} position={[0, -0.19, 0]} castShadow>
            <sphereGeometry args={[0.068, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.68]} />
          </mesh>
          <mesh geometry={TIANG} material={M.kayu} position={[0, -0.26, 0]} scale={[0.003, 0.16, 0.003]} />
          <mesh material={M.kertas} position={[0, -0.41, 0]}>
            <boxGeometry args={[0.05, 0.16, 0.004]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ kerang

const RUMAH = Array.from({ length: 9 }, (_, i) => {
  const a = i * 0.72;
  const r = 0.15 * 0.8 ** i;
  return { p: [Math.cos(a) * r * 1.05, 0.13 + Math.sin(a) * r * 0.9, -0.03 * i], s: r * 0.98 };
});
const HINT_KERANG = { ...DIAM, walkHint: 'Dengarkan kerang' };
function Kerang() {
  const K = useMemo(() => pasang('kerang'), []);
  return (
    <group
      position={[K.x, K.tanah(0, 0), K.z]}
      rotation={[0, K.rot + 2.6, 0]}
      scale={1.5}
      userData={HINT_KERANG}
      onClick={(e) => {
        e.stopPropagation();
        playSfx('laut');
        temukan('kerang');
      }}
    >
      {RUMAH.map((r, i) => (
        <mesh key={i} geometry={BOLA} material={i % 2 ? M.kerang : M.kerangDalam} position={r.p} scale={[r.s, r.s, r.s * 0.8]} castShadow />
      ))}
      <mesh geometry={BOLA} material={M.kerangDalam} position={[0.12, 0.07, 0.09]} rotation={[0, 0.5, -0.3]} scale={[0.13, 0.05, 0.07]} />
    </group>
  );
}

// ------------------------------------------------------------ kepiting

const KEPITING = [
  { x: -0.4, z: 0.1, arah: -1, s: 1 },
  { x: 0.15, z: -0.15, arah: 1, s: 0.8 },
  { x: 0.5, z: 0.3, arah: 1, s: 0.65 },
];
function Kepiting({ bus }) {
  const K = useMemo(() => pasang('kepiting'), []);
  const refs = useRef([]);
  const cek = useDekat(bus, K, 2, 6);
  useFrame(({ clock }, dt) => {
    const D = cek(dt);
    if (D.baru) {
      playSfx('tap');
      temukan('kepiting');
    }
    KEPITING.forEach((k, i) => {
      const g = refs.current[i];
      if (!g) return;
      const lari = D.on ? clamp01((D.t - i * 0.12) / 0.95) : 0;
      const gali = D.on ? clamp01((D.t - i * 0.12 - 1) / 0.5) : 0;
      const x = k.x + k.arah * (halus(lari) * 1.25 + (isMotionOff() ? 0 : Math.sin(clock.elapsedTime * 0.9 + i * 2) * 0.05 * (1 - lari)));
      g.position.set(x, K.tanah(x, k.z) - halus(gali) * 0.16 * k.s + (lari > 0 && lari < 1 ? Math.abs(Math.sin(D.t * 34)) * 0.014 : 0), k.z);
      g.visible = gali < 1;
    });
  });
  return (
    <group position={[K.x, 0, K.z]} rotation={[0, K.rot, 0]}>
      <mesh geometry={BOLA} material={M.pasir} position={[0, K.tanah(0, 0) - 0.02, 0.05]} scale={[1.9, 0.045, 0.7]} receiveShadow />
      {KEPITING.map((k, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)} scale={k.s} rotation={[0, Math.PI, 0]}>
          <Bola m={M.kepiting} p={[0, 0.075, 0]} s={[0.105, 0.05, 0.078]} />
          {[-1, 1].map((q) => (
            <React.Fragment key={q}>
              <Bola m={M.kepiting} p={[q * 0.035, 0.135, 0.05]} s={[0.009, 0.03, 0.009]} />
              <Bola m={M.hitam} p={[q * 0.035, 0.165, 0.052]} s={[0.015, 0.015, 0.015]} />
              <Bola m={M.kepiting} p={[q * 0.135, 0.085, 0.075]} s={[0.042, 0.03, 0.036]} />
              {[-0.045, 0, 0.045].map((z) => (
                <mesh key={z} geometry={TIANG} material={M.kepiting} position={[q * 0.12, 0.045, z - 0.015]} rotation={[0, 0, q * 0.95]} scale={[0.008, 0.11, 0.008]} />
              ))}
            </React.Fragment>
          ))}
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ susunan batu

const SUSUN = [0.21, 0.175, 0.145, 0.115, 0.09, 0.065].map((r, i, a) => ({
  r,
  y: a.slice(0, i).reduce((t, q) => t + q * 1.02, 0) + r * 0.5,
  dx: Math.sin(i * 2.1) * 0.022,
  dz: Math.cos(i * 1.7) * 0.018,
}));
const HINT_BATU = { ...DIAM, walkHint: 'Tambah satu batu' };
function Susunan() {
  const K = useMemo(() => pasang('batu'), []);
  const [n, setN] = useState(2);
  const refs = useRef([]);
  const jatuh = useRef(1);
  useFrame((_, dt) => {
    if (jatuh.current >= 1) return;
    jatuh.current = Math.min(1, jatuh.current + dt * 3.4);
    SUSUN.forEach((b, i) => {
      if (refs.current[i]) refs.current[i].position.y = b.y + (i === n - 1 ? (1 - jatuh.current ** 2) * 0.4 : 0);
    });
  });
  return (
    <group
      position={[K.x, K.tanah(0, 0), K.z]}
      rotation={[0, K.rot, 0]}
      userData={HINT_BATU}
      onClick={(e) => {
        e.stopPropagation();
        // Satu batu per ketukan, juga saat diketuk cepat.
        if (jatuh.current < 1) return;
        playSfx('tap');
        // Sudah setinggi mungkin: mulai lagi dari dua batu.
        jatuh.current = 0;
        setN((v) => (v >= SUSUN.length ? 2 : v + 1));
        temukan('batu');
      }}
    >
      {SUSUN.map((b, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)} geometry={BATU} material={i % 2 ? M.batu2 : M.batu} visible={i < n} position={[b.dx, b.y, b.dz]} rotation={[0, i * 1.3, 0]} scale={[b.r, b.r * 0.52, b.r * 0.9]} castShadow receiveShadow />
      ))}
      {/* Batu yang menunggu giliran, di sampingnya. */}
      {SUSUN.slice(2).map((b, i) => (
        <mesh key={`s${i}`} geometry={BATU} material={i % 2 ? M.batu2 : M.batu} visible={i + 2 >= n} position={[0.42 + (i % 2) * 0.2, b.r * 0.4, -0.2 + i * 0.13]} scale={[b.r, b.r * 0.52, b.r * 0.9]} castShadow receiveShadow />
      ))}
    </group>
  );
}

// ------------------------------------------------------------ perahu kertas

const PERAHU = (() => {
  // Lambung lipat: haluan dan buritan naik, layar segitiga di tengah.
  const v = {
    h: [0, 0.13, 0.26], b: [0, 0.13, -0.26], ki: [-0.1, 0.1, 0], ka: [0.1, 0.1, 0], a: [0, 0, 0.1], c: [0, 0, -0.1], p: [0, 0.27, 0], d: [0, 0.07, 0.13], e: [0, 0.07, -0.13],
  };
  const muka = ['h ki a', 'h a ka', 'b c ki', 'b ka c', 'ki c a', 'ka a c', 'p d ki', 'p ka d', 'p ki e', 'p e ka'];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(muka.flatMap((m) => m.split(' ').flatMap((k) => v[k])), 3));
  g.computeVertexNormals();
  return g;
})();
function Perahu({ bus }) {
  const K = useMemo(() => pasang('perahu'), []);
  const ref = useRef(null);
  const jalan = useRef(0);
  const cek = useDekat(bus, K, 2.1, 9);
  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    const D = cek(dt);
    if (D.baru) {
      playSfx('paperSlide');
      temukan('perahu');
    }
    // Pulang ke pantai hanya saat pemain sudah jauh.
    jalan.current = D.on ? Math.min(1, jalan.current + dt / 9) : 0;
    const u = 1 - (1 - jalan.current) ** 2;
    const z = 0.25 + u * (K.air + 3.4);
    const apung = clamp01((z - K.air + 0.1) / 0.4);
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    g.position.set(Math.sin(u * 3) * 0.5, K.tanah(0, z) + apung * (0.02 + Math.sin(t * 1.7) * 0.025), z);
    g.rotation.set(Math.sin(t * 1.3) * 0.07 * apung, Math.sin(u * 4) * 0.35, Math.sin(t * 1.1 + 1) * 0.09 * apung + (1 - apung) * 0.1);
  });
  return (
    <group position={[K.x, 0, K.z]} rotation={[0, K.rot, 0]}>
      <mesh ref={ref} geometry={PERAHU} material={M.kertas} scale={1.25} castShadow />
    </group>
  );
}

// ------------------------------------------------------------ teropong

function Teropong({ P }) {
  const y = islandGroundY(P.x, P.z);
  // Menghadap keluar kota; di samping tempat berdiri supaya tidak menutup pandangan.
  const r = Math.hypot(P.x, P.z);
  const ux = P.x / r;
  const uz = P.z / r;
  return (
    <group position={[P.x + ux * 0.6 - uz * 0.62, y, P.z + uz * 0.6 + ux * 0.62]} rotation={[0, Math.atan2(P.x, P.z), 0]}>
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
          <mesh geometry={TIANG} material={M.kayu} position={[0, 0.17, 0.07]} rotation={[-0.38, 0, 0]} scale={[0.014, 0.37, 0.014]} castShadow />
        </group>
      ))}
      <group position={[0, 0.37, 0]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
        <mesh geometry={TIANG} material={M.kuningan} scale={[0.034, 0.26, 0.034]} castShadow />
        <mesh geometry={TIANG} material={M.kayu} position={[0, 0.16, 0]} scale={[0.045, 0.12, 0.045]} castShadow />
        <mesh geometry={TIANG} material={M.kuningan} position={[0, -0.15, 0]} scale={[0.024, 0.08, 0.024]} />
      </group>
    </group>
  );
}

export default function KejutanPantai({ bus, isMobile }) {
  return (
    <group userData={DIAM}>
      <Kodok bus={bus} />
      <Lonceng bus={bus} />
      <Kerang />
      <Kepiting bus={bus} />
      <Susunan />
      <Perahu bus={bus} />
      <KejutanWaktu bus={bus} lite={isMobile} />
      {PANDANG.filter((P) => P.teropong).map((P) => (
        <Teropong key={P.id} P={P} />
      ))}
    </group>
  );
}
