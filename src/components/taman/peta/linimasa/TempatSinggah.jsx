/**
 * Gambar tiga tempat singgah (singgah.js): rok Jaipong yang sedang dipayet,
 * panggung perpisahan sekolah yang kosong, dan gerobak bakso. Tidak ada sosok
 * siapa pun di sana; yang bercerita bendanya.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { batuLit } from './airBandung';
import { BAMBU, BULB, Banyak, PAPAN_GEO, SOFT, TIANG_GEO } from './bandungAlat';
import { lampLit, uNight } from './cahayaBandung';
import { Telapak, Titik, Uap } from './JejakKecil';
import { NamaLapak } from './PasarMuter';
import { SINGGAH, TELAPAK_SINGGAH, getSinggah, subscribeSinggah } from './singgah';
import { DI_SINGGAH } from './tempatMuter';

const noRay = () => null;
const PADAT = {};
const dunia = (l, x, y, z) => [l.x + Math.cos(l.r) * x + Math.sin(l.r) * z, y, l.z - Math.sin(l.r) * x + Math.cos(l.r) * z];
const TITIK = SINGGAH.map((T) => ({ x: DI_SINGGAH[T.id].x + Math.sin(DI_SINGGAH[T.id].r) * 0.75, z: DI_SINGGAH[T.id].z + Math.cos(DI_SINGGAH[T.id].r) * 0.75 }));

/** Waktu sejak terakhir disinggahi; untuk kilau dan lampu. */
function useSinggah(id) {
  const t = useRef(99);
  useEffect(() => {
    const on = (e) => {
      if (e.detail === id) t.current = 0;
    };
    window.addEventListener('arme:singgah', on);
    return () => window.removeEventListener('arme:singgah', on);
  }, [id]);
  return t;
}

// ------------------------------------------------------------ rok dan manik-manik

const ROK = [[0.12, 0.78], [0.125, 0.72], [0.17, 0.62], [0.225, 0.48], [0.27, 0.34], [0.32, 0.2]];
const lebarRok = (y) => {
  for (let i = 1; i < ROK.length; i++) {
    const [r0, y0] = ROK[i - 1];
    const [r1, y1] = ROK[i];
    if (y >= y1) return r0 + ((r1 - r0) * (y0 - y)) / (y0 - y1);
  }
  return ROK.at(-1)[0];
};
const ROK_GEO = new THREE.LatheGeometry([...ROK].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 40);
const KAIN_ROK = lampLit(new THREE.MeshStandardMaterial({ color: '#9c2f3c', roughness: 0.75, side: THREE.DoubleSide }));
const MANIK_GEO = new THREE.SphereGeometry(1, 8, 6);
const EMAS = lampLit(new THREE.MeshStandardMaterial({ color: '#f0c86a', roughness: 0.25, metalness: 0.2, emissive: '#d99a2b', emissiveIntensity: 0.15 }));
const WARNA_MANIK = ['#f0c86a', '#d8708a', '#5fa39a', '#f3ead2'].map((w) => batuLit(w, 0.3));
const MANGKUK_GEO = new THREE.CylinderGeometry(0.066, 0.036, 0.05, 16);
const PUTIH = batuLit('#f5f1e6', 0.5);
/** Payet: dua baris penuh di tepi bawah, lengkung di atasnya baru separuh jadi. */
const PAYET = (() => {
  const out = [];
  const pasang = (a, y, s) => out.push({ p: [Math.sin(a) * (lebarRok(y) + 0.004), y, Math.cos(a) * (lebarRok(y) + 0.004)], s: [s, s, s] });
  for (const [y, n] of [[0.215, 60], [0.245, 56]]) for (let i = 0; i < n; i++) pasang((i / n) * Math.PI * 2, y, 0.0085);
  for (let i = 0; i < 90; i++) {
    const a = -Math.PI / 2 + (i / 90) * Math.PI * 1.15;
    pasang(a, 0.3 + 0.05 * Math.abs(Math.sin(a * 5)), 0.0075);
  }
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + 0.31 + k * 0.63;
    for (let i = 0; i < 6; i++) pasang(a + 0.075 * Math.sin((i / 6) * Math.PI * 2), 0.43 + 0.024 * Math.cos((i / 6) * Math.PI * 2), 0.0085);
    pasang(a, 0.43, 0.012);
  }
  return out;
})();
const D1 = DI_SINGGAH.payet;
const MEJA_PAYET = [
  { p: dunia(D1, 0.62, 0.4, -0.05), r: [0, D1.r, 0], s: [0.62, 0.035, 0.42], c: 0.95 },
  ...[[-0.26, -0.16], [0.26, -0.16], [-0.26, 0.16], [0.26, 0.16]].map(([x, z]) => ({ p: dunia(D1, 0.62 + x, 0.19, z - 0.05), r: [0, D1.r, 0], s: [0.035, 0.38, 0.035], c: 0.75 })),
  { p: dunia(D1, 0.62, 0.22, 0.42), r: [0, D1.r, 0], s: [0.3, 0.03, 0.24], c: 0.88 },
  ...[-0.11, 0.11].map((x) => ({ p: dunia(D1, 0.62 + x, 0.1, 0.42), r: [0, D1.r, 0], s: [0.03, 0.2, 0.2], c: 0.7 })),
];
const MANGKUK_MANIK = [-0.18, 0, 0.18].map((x, i) => ({ p: dunia(D1, 0.62 + x, 0.443, -0.1 + 0.05 * (i % 2)) }));
const ISI_MANIK = WARNA_MANIK.map((_, k) => MANGKUK_MANIK.flatMap(({ p }, q) => (k === q ? Array.from({ length: 16 }, (_, i) => ({ p: [p[0] + 0.045 * Math.sqrt(i / 16) * Math.cos(i * 2.4), 0.467 + 0.004 * (i % 3), p[2] + 0.045 * Math.sqrt(i / 16) * Math.sin(i * 2.4)], s: [0.011, 0.011, 0.011] })) : k === 3 ? Array.from({ length: 4 }, (_, i) => ({ p: dunia(D1, 0.5 + q * 0.09 + i * 0.02, 0.424, 0.09 + 0.03 * Math.sin(i * 4 + q)), s: [0.009, 0.009, 0.009] })) : [])));

function RokPayet() {
  const t = useSinggah('payet');
  const mat = useMemo(() => EMAS.clone(), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((_, dt) => {
    t.current += dt;
    mat.emissiveIntensity = 0.15 + 0.2 * uNight.value + (isMotionOff() ? 0 : Math.max(0, 1 - t.current / 7) * (0.7 + 0.5 * Math.sin(t.current * 6)));
  });
  return (
    <group>
      <group position={[D1.x, 0, D1.z]} rotation={[0, D1.r, 0]}>
        <mesh geometry={ROK_GEO} material={KAIN_ROK} castShadow userData={PADAT} />
        <mesh geometry={TIANG_GEO} material={BAMBU} position={[0, 0.46, 0]} scale={[0.018, 0.92, 0.018]} userData={SOFT} />
        <mesh geometry={TIANG_GEO} material={BAMBU} position={[0, 0.015, 0]} scale={[0.17, 0.03, 0.17]} userData={SOFT} />
        <Banyak geometry={MANIK_GEO} material={mat} list={PAYET} />
      </group>
      <Banyak geometry={PAPAN_GEO} material={BAMBU} list={MEJA_PAYET} castShadow userData={PADAT} />
      <Banyak geometry={MANGKUK_GEO} material={PUTIH} list={MANGKUK_MANIK} />
      {ISI_MANIK.map((l, i) => (
        <Banyak key={i} geometry={MANIK_GEO} material={WARNA_MANIK[i]} list={l} />
      ))}
    </group>
  );
}

// ------------------------------------------------------------ panggung perpisahan

const D2 = DI_SINGGAH.perpisahan;
const TIRAI = batuLit('#3f6f86', 0.95);
const PITA = ['#e0a63a', '#d8708a', '#5fa39a', '#f3ead2'].map((w) => lampLit(new THREE.MeshStandardMaterial({ color: w, roughness: 0.9, side: THREE.DoubleSide })));
const LANTAI = batuLit('#b8875a', 0.8);
const SELOTIP = batuLit('#f3ead2', 0.8);
const KURSI = batuLit('#d8708a', 0.5);
const TIRAI_GEO = new THREE.PlaneGeometry(2.7, 1.15, 90, 1);
{
  const p = TIRAI_GEO.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.sin(p.getX(i) * 21));
  TIRAI_GEO.computeVertexNormals();
}
const SEGITIGA = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.07, 0, 0, 0, -0.15, 0, 0.07, 0, 0], 3));
SEGITIGA.computeVertexNormals();
const kendur = (f, h, k) => h - k * 4 * f * (1 - f);
const PANJI = PITA.map((_, k) => Array.from({ length: 16 }, (_, i) => i).filter((i) => i % 4 === k).map((i) => ({ p: [-1.35 + (2.7 * (i + 0.5)) / 16, kendur((i + 0.5) / 16, 1.52, 0.14), 0.88] })));
const TALI = Array.from({ length: 16 }, (_, i) => {
  const [a, b] = [i / 16, (i + 1) / 16];
  const [ya, yb] = [kendur(a, 1.52, 0.14), kendur(b, 1.52, 0.14)];
  return { p: [-1.35 + 2.7 * ((a + b) / 2), (ya + yb) / 2, 0.88], r: [0, 0, Math.PI / 2 + Math.atan2(yb - ya, 2.7 / 16)], s: [0.004, 2.7 / 16 + 0.004, 0.004] };
});
// Tanda selotip untuk lima penari: satu di depan, dua, lalu dua.
const TANDA = [[0, 0.42], [-0.55, 0.08], [0.55, 0.08], [-1, -0.28], [1, -0.28]].flatMap(([x, z]) => [0.78, -0.78].map((a) => ({ p: [x, 0.057, z], r: [0, a, 0], s: [0.17, 0.004, 0.028] })));
const BOLA_GEO = new THREE.SphereGeometry(0.036, 10, 8);
const LAMPU_N = 12;
const BANGKU_KECIL = [-0.75, -0.25, 0.25, 0.75].flatMap((x, i) => [{ p: dunia(D2, x + (i % 2) * 0.03, 0.2, 1.62), r: [0, D2.r + 0.12 * (i - 1.5), 0], s: [0.24, 0.03, 0.22] }, { p: dunia(D2, x + (i % 2) * 0.03, 0.1, 1.62), r: [0, D2.r + 0.12 * (i - 1.5), 0], s: [0.17, 0.2, 0.15] }]);

function PanggungPerpisahan() {
  const t = useSinggah('perpisahan');
  const lampu = useRef(null);
  const c = useMemo(() => new THREE.Color(), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < LAMPU_N; i++) {
      o.position.set(-1.28 + (2.56 * i) / (LAMPU_N - 1), 1.42, -0.78);
      o.updateMatrix();
      lampu.current.setMatrixAt(i, o.matrix);
    }
    lampu.current.instanceMatrix.needsUpdate = true;
    lampu.current.computeBoundingSphere();
  }, [mat]);
  useFrame(({ clock }, dt) => {
    t.current += dt;
    const m = lampu.current;
    if (!m) return;
    const ramai = t.current < 9 && !isMotionOff();
    // Berjalan berurutan saat disinggahi; selain itu menyala rata dan hangat.
    const langkah = Math.floor(clock.elapsedTime * 4);
    for (let i = 0; i < LAMPU_N; i++) m.setColorAt(i, c.setRGB(1, 0.8, 0.48).multiplyScalar(ramai ? ((i + langkah) % 3 ? 0.4 : 1.35) : 0.85));
    m.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <group position={[D2.x, 0, D2.z]} rotation={[0, D2.r, 0]}>
        {/* Lantai tipis: boleh diinjak. */}
        <mesh geometry={PAPAN_GEO} material={LANTAI} position={[0, 0.026, 0]} scale={[2.9, 0.055, 1.75]} receiveShadow userData={{ walkIgnore: true }} raycast={noRay} />
        <Banyak geometry={PAPAN_GEO} material={SELOTIP} list={TANDA} />
        <mesh geometry={TIRAI_GEO} material={TIRAI} position={[0, 0.63, -0.82]} castShadow receiveShadow userData={PADAT} />
        <Banyak geometry={TIANG_GEO} material={BAMBU} list={useMemo(() => [...[-1.4, 1.4].flatMap((x) => [{ p: [x, 0.76, -0.84], s: [0.03, 1.52, 0.03] }, { p: [x, 0.76, 0.88], s: [0.024, 1.52, 0.024] }]), { p: [0, 1.48, -0.84], r: [0, 0, Math.PI / 2], s: [0.02, 2.84, 0.02] }], [])} castShadow userData={PADAT} />
        <Banyak geometry={TIANG_GEO} material={SELOTIP} list={TALI} />
        {PANJI.map((l, i) => (
          <Banyak key={i} geometry={SEGITIGA} material={PITA[i]} list={l} />
        ))}
        <instancedMesh ref={lampu} args={[BOLA_GEO, mat, LAMPU_N]} userData={SOFT} raycast={noRay} />
      </group>
      <Banyak geometry={PAPAN_GEO} material={KURSI} list={BANGKU_KECIL} castShadow userData={PADAT} />
      <NamaLapak l={{ ...D2, nama: 'Perpisahan Sekolah' }} di={[0, 1.0, -0.76]} skala={1.7} />
    </group>
  );
}

// ------------------------------------------------------------ gerobak bakso

const D3 = DI_SINGGAH.bakso;
const BIRU = batuLit('#4a7f8c', 0.7);
const KREM = batuLit('#f3ead2', 0.8);
const BAJA = batuLit('#b9bdbf', 0.35);
const RODA = batuLit('#4a3a30', 0.8);
const RODA_GEO = new THREE.TorusGeometry(0.17, 0.022, 8, 24);
const PANCI_GEO = new THREE.CylinderGeometry(0.17, 0.15, 0.22, 24);
const KUAH_GEO = new THREE.CircleGeometry(0.155, 24).rotateX(-Math.PI / 2);
const KUAH = batuLit('#e2c48c', 0.25);
const BAKSO = batuLit('#a88870', 0.6);
const ISI_GEO = new THREE.CircleGeometry(0.058, 14).rotateX(-Math.PI / 2);
const MANGKUK_BAKSO = [[0.02, 0.62, 0.2], [0.22, 0.62, 0.1], [0.42, 0.62, 0.2]].map((p) => dunia(D3, ...p));
const MANGKUK_MEJA = [dunia(D3, 1.12, 0.412, 0.36), dunia(D3, 1.32, 0.412, 0.16)];
const BOLA_BAKSO = [
  ...[...MANGKUK_BAKSO, ...MANGKUK_MEJA].flatMap(([x, y, z], q) => [0, 1, 2].map((i) => ({ p: [x + 0.026 * Math.cos(i * 2.1 + q), y + 0.024, z + 0.026 * Math.sin(i * 2.1 + q)], s: [0.02, 0.02, 0.02] }))),
  ...Array.from({ length: 9 }, (_, i) => {
    const p = dunia(D3, -0.34, 0.815, 0);
    const [r, a] = [0.13 * Math.sqrt((i + 0.5) / 9), i * 2.4];
    return { p: [p[0] + r * Math.cos(a), p[1], p[2] + r * Math.sin(a)], s: [0.026, 0.022, 0.026] };
  }),
];
const BADAN = [
  { p: dunia(D3, 0, 0.42, 0), r: [0, D3.r, 0], s: [1.24, 0.34, 0.56] },
];
const KAYU = [
  { p: dunia(D3, 0, 0.6, 0), r: [0, D3.r, 0], s: [1.34, 0.03, 0.64], c: 0.95 },
  { p: dunia(D3, 1.22, 0.37, 0.26), r: [0, D3.r, 0], s: [0.5, 0.03, 0.42], c: 0.92 },
  ...[[-0.2, -0.16], [0.2, -0.16], [-0.2, 0.16], [0.2, 0.16]].map(([x, z]) => ({ p: dunia(D3, 1.22 + x, 0.18, 0.26 + z), r: [0, D3.r, 0], s: [0.03, 0.36, 0.03], c: 0.72 })),
];
const TIANG_BAKSO = [[-0.6, 0.26], [0.6, 0.26], [-0.6, -0.26], [0.6, -0.26]].map(([x, z]) => ({ p: dunia(D3, x, 1.0, z), s: [0.016, 0.8, 0.016] })).concat([[0.52, 0.2], [0.52, -0.2]].map(([x, z]) => ({ p: dunia(D3, x, 0.14, z), s: [0.02, 0.28, 0.02] })));
/** Jari-jari dan poros roda, di bingkai gerobak. */
const JERUJI = [
  ...[-0.31, 0.31].flatMap((z) => [0, 1, 2, 3].map((k) => ({ p: [-0.3, 0.192, z], r: [0, 0, (k * Math.PI) / 4], s: [0.009, 0.33, 0.009] }))),
  { p: [-0.3, 0.192, 0], r: [Math.PI / 2, 0, 0], s: [0.022, 0.68, 0.022] },
];
const ATAP = [{ p: dunia(D3, 0, 1.42, 0), r: [0, D3.r, 0], s: [1.5, 0.04, 0.84] }];
const KURSI_BAKSO = [[1.05, 0.72], [1.5, 0.6]].map(([x, z]) => ({ p: dunia(D3, x, 0.11, z), s: [0.1, 0.22, 0.1] }));
const UAP_BAKSO = [[...dunia(D3, -0.34, 0.86, 0), 0.09, 0.6, 0.18, 10, 0.28], [...MANGKUK_MEJA[0], 0.03, 0.25, 0.08, 4, 0.2]];

function GerobakBakso() {
  const panci = dunia(D3, -0.34, 0.72, 0);
  const malam = uNight.value;
  return (
    <group>
      <Banyak geometry={PAPAN_GEO} material={BIRU} list={BADAN} castShadow userData={PADAT} />
      <Banyak geometry={PAPAN_GEO} material={BAMBU} list={KAYU} castShadow userData={PADAT} />
      <Banyak geometry={PAPAN_GEO} material={KREM} list={ATAP} castShadow userData={{ walkIgnore: true }} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={TIANG_BAKSO} />
      <Banyak geometry={TIANG_GEO} material={KURSI} list={KURSI_BAKSO} castShadow userData={PADAT} />
      {[-0.31, 0.31].map((z) => (
        <mesh key={z} geometry={RODA_GEO} material={RODA} position={dunia(D3, -0.3, 0.192, z)} rotation={[0, D3.r, 0]} userData={SOFT} raycast={noRay} />
      ))}
      <group position={[D3.x, 0, D3.z]} rotation={[0, D3.r, 0]}>
        <Banyak geometry={TIANG_GEO} material={RODA} list={JERUJI} />
      </group>
      <mesh geometry={PANCI_GEO} material={BAJA} position={panci} userData={SOFT} raycast={noRay} />
      <mesh geometry={KUAH_GEO} material={KUAH} position={[panci[0], 0.815, panci[2]]} userData={SOFT} raycast={noRay} />
      <Banyak geometry={MANGKUK_GEO} material={PUTIH} list={useMemo(() => [...MANGKUK_BAKSO, ...MANGKUK_MEJA].map((p) => ({ p: [p[0], p[1] + 0.02, p[2]] })), [])} />
      <Banyak geometry={ISI_GEO} material={KUAH} list={useMemo(() => [...MANGKUK_BAKSO, ...MANGKUK_MEJA].map((p) => ({ p: [p[0], p[1] + 0.034, p[2]] })), [])} />
      <Banyak geometry={MANIK_GEO} material={BAKSO} list={useMemo(() => BOLA_BAKSO.map((b) => ({ ...b, p: [b.p[0], b.p[1] + 0.012, b.p[2]] })), [])} />
      <mesh geometry={BOLA_GEO} material={BULB} position={dunia(D3, 0.1, 1.32, 0.1)} userData={SOFT} raycast={noRay} />
      <NamaLapak l={{ ...D3, nama: 'Bakso' }} di={[0, 0.43, 0.297]} />
      <Uap night={malam} sumber={UAP_BAKSO} />
    </group>
  );
}

export default function TempatSinggah() {
  const ada = useSyncExternalStore(subscribeSinggah, getSinggah);
  return (
    <group name="tempat-singgah">
      <RokPayet />
      <PanggungPerpisahan />
      <GerobakBakso />
      <Telapak at={0} daftar={TELAPAK_SINGGAH} />
      {SINGGAH.map((T, i) => !ada.includes(T.id) && <Titik key={T.id} T={TITIK[i]} />)}
    </group>
  );
}
