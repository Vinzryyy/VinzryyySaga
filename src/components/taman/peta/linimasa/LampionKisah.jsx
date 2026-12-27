/**
 * Yang tampak dari kisahBandung.js: judul saat tiba, papan di gapura, dan
 * lampion yang naik dari air mancur setelah semua lembar terkumpul: satu untuk
 * tiap kisah, lalu ratusan kecil dari seluruh pulau.
 */
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { makeRng } from '../../kit/rng';
import { kabari } from '../walk/jelajah';
import { GAPURA, LAPANGAN, REL_Z, bandungH, bandungReady, worldToBandung } from './bandung';
import { lampLit } from './cahayaBandung';
import { getMuter, punyaMuter, subscribeMuter } from './muter';
import { JUDUL_BANDUNG, KISAH_BANDUNG, getKisah, lengkap, punyaCerita, setKisah, subscribeKisah, tandaiLepas } from './kisahBandung';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const ayem = () => null;
const HURUF = '"Fraunces Variable", Georgia, serif';
export const LAMA_JUDUL = 5.5;

/** Tekstur kanvas yang digambar setelah hurufnya siap. */
function useKanvas(w, h, gambar) {
  const t = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = new THREE.CanvasTexture(c);
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = 8;
    return x;
  }, [w, h]);
  useEffect(() => {
    if (!t) return undefined;
    let batal = false;
    const isi = () => {
      const g = !batal && t.image.getContext('2d');
      if (!g) return;
      gambar(g, w, h);
      t.needsUpdate = true;
    };
    const siap = document.fonts?.load?.(`700 40px ${HURUF}`);
    if (siap) siap.then(isi, isi);
    else isi();
    return () => {
      batal = true;
      t.dispose();
    };
  }, [t, w, h, gambar]);
  return t;
}

// ------------------------------------------------------------ papan gapura

const PAPAN_GEO = new THREE.BoxGeometry(1.08, 0.15, 0.022);
const TALI_GEO = new THREE.CylinderGeometry(0.006, 0.006, 0.08, 5);
const TALI = new THREE.MeshStandardMaterial({ color: '#6d4a2c', roughness: 1 });
const gambarPapan = (g, w, h) => {
  g.fillStyle = '#f3e2bd';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#a8452c';
  g.lineWidth = 8;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = '#6b2a1c';
  g.font = `700 88px ${HURUF}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(JUDUL_BANDUNG, w / 2, h / 2 + 4, w - 70);
};
/** Papan yang menggantung di bawah tulisan Wilujeng Sumping. */
export function PapanKisah() {
  const map = useKanvas(1024, 142, gambarPapan);
  const mats = useMemo(() => {
    const kayu = lampLit(new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.9 }));
    const muka = lampLit(new THREE.MeshStandardMaterial({ map, roughness: 0.85 }));
    return [kayu, kayu, kayu, kayu, muka, muka];
  }, [map]);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  return (
    <group position={[GAPURA.x, 0, GAPURA.z]} userData={SOFT}>
      <mesh geometry={PAPAN_GEO} material={mats} position={[0, 0.995, 0]} userData={SOFT} raycast={ayem} />
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} geometry={TALI_GEO} material={TALI} position={[x, 1.09, 0]} userData={SOFT} raycast={ayem} />
      ))}
    </group>
  );
}

// ------------------------------------------------------------ tanda pencerita

/** Lampion kecil di atas warga yang ceritanya belum selesai; lampionnya sendiri naik di akhir. */
const TANDA_GEO = (() => {
  const g = new THREE.LatheGeometry([[0.0, -0.05], [0.026, -0.05], [0.045, -0.02], [0.047, 0.012], [0.032, 0.046], [0.0, 0.052]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
  const p = g.attributes.position;
  const w = new Float32Array(p.count * 3);
  const a = new THREE.Color('#ffd98a');
  const b = new THREE.Color('#ef6a1c');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) c.lerpColors(a, b, THREE.MathUtils.smoothstep(p.getY(i), -0.05, 0.05)).toArray(w, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(w, 3));
  return g;
})();
const TANDA_MAT = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export function TandaKisah({ warga, y }) {
  const muter = useSyncExternalStore(subscribeMuter, getMuter);
  const kisah = useSyncExternalStore(subscribeKisah, getKisah);
  const ref = useRef(null);
  useFrame(({ clock }) => {
    if (!ref.current || isMotionOff()) return;
    ref.current.position.y = y + 0.025 * Math.sin(clock.elapsedTime * 2);
    ref.current.rotation.z = 0.12 * Math.sin(clock.elapsedTime * 0.9);
  });
  if (!punyaCerita(warga, kisah) && !punyaMuter(warga, muter)) return null;
  return <mesh ref={ref} geometry={TANDA_GEO} material={TANDA_MAT} position={[0, y, 0]} userData={SOFT} raycast={ayem} />;
}

// ------------------------------------------------------------ lampion

const JEDA = 1.7; // detik antar lampion kisah
const NAIK = 0.27;
const LAMA = 46;
const RAMAI = 10; // detik sampai lampion kecil ikut naik
const NADA = [392, 440, 523.25, 587.33, 659.25, 783.99, 1046.5];
const BADAN_GEO = new THREE.CylinderGeometry(0.25, 0.19, 0.46, 20, 1, true, Math.PI, Math.PI * 2);
const TUTUP_GEO = new THREE.SphereGeometry(0.25, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1).translate(0, 0.23, 0);

const pecah = (g, s, lebar) => {
  const baris = [''];
  for (const k of s.split(' ')) {
    const coba = `${baris.at(-1)} ${k}`.trim();
    if (g.measureText(coba).width > lebar && baris.at(-1)) baris.push(k);
    else baris[baris.length - 1] = coba;
  }
  return baris;
};
const pelukis = (judul, gadis) => (g, w, h) => {
  const r = g.createLinearGradient(0, 0, 0, h);
  r.addColorStop(0, gadis ? '#f0607a' : '#f58a2a');
  r.addColorStop(1, gadis ? '#ffc09c' : '#ffcf6e');
  g.fillStyle = r;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(150,60,30,.28)';
  for (let i = 0; i < 12; i++) g.fillRect((i * w) / 12, 0, 3, h);
  g.fillStyle = '#5a1e14';
  g.font = `700 52px ${HURUF}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const baris = pecah(g, judul, 330);
  // Dua kali di sekeliling badan: selalu ada yang menghadap.
  for (const x of [w / 4, (w * 3) / 4]) baris.forEach((b, i) => g.fillText(b, x, h / 2 + (i - (baris.length - 1) / 2) * 60, 360));
};

function Lampion({ K, i, waktu }) {
  const ref = useRef(null);
  const gadis = K.id === 'gadis';
  const gambar = useMemo(() => pelukis(K.judul, gadis), [K, gadis]);
  const map = useKanvas(1024, 256, gambar);
  const mats = useMemo(
    () => [new THREE.MeshBasicMaterial({ map, transparent: true }), new THREE.MeshBasicMaterial({ color: gadis ? '#ff7f94' : '#ff9a3c', transparent: true }), new THREE.MeshBasicMaterial({ color: gadis ? '#ffc2b0' : '#ffd07a', side: THREE.BackSide, transparent: true, toneMapped: false })],
    [map, gadis],
  );
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  // Setengah lingkaran di sisi yang jauh dari jalan masuk; gadis kecil di tengah.
  const a = gadis ? 0 : -1.25 + (i * 2.5) / (KISAH_BANDUNG.length - 2);
  const r = gadis ? 0 : 1.35;
  useFrame(({ camera }) => {
    const t = waktu.current - i * JEDA;
    const o = ref.current;
    o.visible = t > 0;
    if (t <= 0) return;
    const goyang = isMotionOff() ? 0 : Math.sin(waktu.current * 0.8 + i * 1.7);
    const x = LAPANGAN.x + Math.cos(a) * r + 0.1 * goyang;
    const z = LAPANGAN.z + Math.sin(a) * r;
    o.position.set(x, 0.75 + t * NAIK * (0.35 + 0.65 * Math.min(1, t / 9)), z);
    o.scale.setScalar((gadis ? 1.3 : 1) * Math.min(1, t * 1.4));
    // Judulnya menghadap pengunjung (kamera dalam koordinat pulau).
    const p = worldToBandung(camera.position.x, camera.position.z);
    o.rotation.set(0, Math.atan2(p.x - x, p.z - z) + Math.PI / 2 + 0.12 * goyang, 0.05 * goyang);
    const pudar = Math.min(1, Math.max(0, (LAMA - waktu.current) / 6));
    for (const m of mats) m.opacity = pudar;
  });
  return (
    <group ref={ref} visible={false} userData={SOFT}>
      <mesh geometry={BADAN_GEO} material={mats[0]} userData={SOFT} raycast={ayem} />
      <mesh geometry={BADAN_GEO} material={mats[2]} userData={SOFT} raycast={ayem} />
      <mesh geometry={TUTUP_GEO} material={mats[1]} userData={SOFT} raycast={ayem} />
    </group>
  );
}

const KECIL_GEO = TANDA_GEO.clone().scale(1.5, 1.5, 1.5);
function LampionKecil({ waktu, lite }) {
  const n = lite ? 90 : 260;
  const ref = useRef(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const list = useMemo(() => {
    const rnd = makeRng(1810);
    return Array.from({ length: n }, () => ({ x: -9 + rnd() * 23, z: -9 + rnd() * 12, t: rnd() * 14, v: 0.24 + rnd() * 0.2, s: 0.7 + rnd() * 0.7, f: rnd() * 6.28 }));
  }, [n]);
  useFrame(() => {
    const w = waktu.current;
    const akhir = Math.min(1, Math.max(0, (LAMA - w) / 6));
    list.forEach((L, i) => {
      const t = w - RAMAI - L.t;
      const g = isMotionOff() ? 0 : Math.sin(w * 0.6 + L.f);
      o.position.set(L.x + 0.25 * g + t * 0.03, 0.4 + Math.max(0, t) * L.v, L.z);
      o.rotation.z = 0.1 * g;
      o.scale.setScalar(t > 0 ? Math.max(0.0001, L.s * Math.min(1, t) * akhir) : 0.0001);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[KECIL_GEO, TANDA_MAT, n]} frustumCulled={false} userData={SOFT} raycast={ayem} />
  );
}

function Lepas({ play, lite }) {
  const waktu = useRef(0);
  useEffect(() => {
    const t = NADA.map((f, i) => setTimeout(() => play('angklung', LAPANGAN.x, 1, LAPANGAN.z, f), i * JEDA * 1000));
    t.push(setTimeout(() => kabari('Sejuta kisah', 'Di langit Bandung, tidak ada yang sendirian.'), (RAMAI + 5) * 1000));
    t.push(setTimeout(() => setKisah({ lepas: false }), LAMA * 1000));
    return () => t.forEach(clearTimeout);
  }, [play]);
  useFrame((_, dt) => {
    waktu.current += Math.min(dt, 0.1);
  });
  return (
    <>
      {KISAH_BANDUNG.map((K, i) => (
        <Lampion key={K.id} K={K} i={i} waktu={waktu} />
      ))}
      <LampionKecil waktu={waktu} lite={lite} />
    </>
  );
}

/** Mengamati pengunjung: judul saat pertama menginjak pulau, lampion saat bukunya lengkap. */
export default function KisahBandung({ play, lite }) {
  const { lepas } = useSyncExternalStore(subscribeKisah, getKisah);
  const [st] = useState(() => ({ t: 0, judul: 0, sudah: false, lepas: false }));
  useEffect(() => () => setKisah({ judul: false, lepas: false }), []);
  useFrame(({ camera }, dt) => {
    const s = st;
    if (s.judul > 0) {
      s.judul -= Math.min(dt, 0.1);
      if (s.judul <= 0) setKisah({ judul: false });
    }
    s.t -= dt;
    if (s.t > 0) return;
    s.t = 0.2;
    if (!bandungReady()) return;
    const p = worldToBandung(camera.position.x, camera.position.z);
    // Berdiri di tanah pulau: bukan kamera peta, bukan di atas rel.
    if (camera.position.y > 1.6 || Math.abs(p.z - REL_Z) < 0.6 || p.x < -7 || p.x > 13 || p.z > 0 || p.z < -9 || bandungH(p.x, p.z) < -0.1) return;
    if (!s.sudah) {
      s.sudah = true;
      s.judul = LAMA_JUDUL;
      setKisah({ judul: true });
    }
    if (!s.lepas && lengkap() && Math.hypot(p.x - LAPANGAN.x, p.z - LAPANGAN.z) < 3.1) {
      s.lepas = true;
      tandaiLepas();
      kabari('Tujuh kisah, tujuh lampion', 'Lihat ke atas air mancur.');
      setKisah({ lepas: true });
    }
  });
  return (
    <>
      <PapanKisah />
      {lepas && <Lepas play={play} lite={lite} />}
    </>
  );
}
