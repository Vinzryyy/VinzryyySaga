/**
 * Yang hidup di Bengkel Lentera: puluhan lampion yang bergoyang pelan dan
 * menyala satu per satu sesudah suratnya dibaca, api teplok, dan jendela kertas.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { denting } from './bunyiRumah';
import { JENDELA, LENTERA, PEMBUAT_DI, RUANG, TEPLOK } from './bengkelLentera';
import { TINGGI, bahanKertas, kertasLampion, rangkaLampion } from './lampion';
import { KERTAS } from './naskah';
import { kanvas, pakaiPola } from './SuasanaRumah';
import { useBahanPola } from './SuasanaTetangga';

const noRay = { raycast: () => null };
const BAMBU = RUANG.h - 0.12;
const LAMA = 6; // detik sampai semua lampion menyala
const _o = new THREE.Object3D();
const _p = new THREE.Vector3();
const _e = new THREE.Euler();
const _c = new THREE.Color();
const TALI = new THREE.CylinderGeometry(0.004, 0.004, 1, 5).translate(0, -0.5, 0);

// Urutan menyala: dari pembuatnya ke tepi ruangan.
const JARAK = LENTERA.map(([x, , z]) => Math.hypot(x - PEMBUAT_DI.x, z - PEMBUAT_DI.z));
const JAUH = Math.max(...JARAK);

/** Terang ruangan 0..1 sejak `nyala`; langsung 1 bila sudah menyala saat masuk. */
export function useTerang(nyala) {
  const st = useRef({ t: nyala ? 99 : 0 });
  useFrame((_, dt) => {
    if (nyala) st.current.t += isMotionOff() ? 99 : Math.min(dt, 0.05);
  });
  return st;
}

function Kelompok({ bentuk, waktu }) {
  const isi = useMemo(() => LENTERA.map((l, i) => ({ l, i })).filter(({ l }) => l[4] === bentuk), [bentuk]);
  const G = useMemo(() => {
    const kertas = kertasLampion(bentuk);
    kertas.setAttribute('aNyala', new THREE.InstancedBufferAttribute(new Float32Array(isi.length), 1));
    return { kertas, rangka: rangkaLampion(bentuk), bahan: bahanKertas(true) };
  }, [bentuk, isi]);
  useEffect(() => () => Object.values(G).forEach((g) => g.dispose()), [G]);
  const kertas = useRef(null);
  const rangka = useRef(null);
  const tali = useRef(null);
  useEffect(() => {
    isi.forEach(({ l }, k) => kertas.current.setColorAt(k, _c.set(KERTAS[l[5]].warna)));
    kertas.current.instanceColor.needsUpdate = true;
  }, [isi]);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    const nyala = kertas.current.geometry.attributes.aNyala;
    isi.forEach(({ l: [x, y, z, r], i }, k) => {
      const panjang = BAMBU - y;
      _e.set(0.035 * Math.sin(t * 0.7 + i), i * 1.3, 0.03 * Math.sin(t * 0.9 + i * 2.1));
      _o.rotation.copy(_e);
      _o.position.set(x, BAMBU, z).add(_p.set(0, -panjang, 0).applyEuler(_e));
      _o.scale.setScalar(r);
      _o.updateMatrix();
      kertas.current.setMatrixAt(k, _o.matrix);
      rangka.current.setMatrixAt(k, _o.matrix);
      _o.position.set(x, BAMBU, z);
      _o.scale.set(1, panjang - r * TINGGI[bentuk], 1);
      _o.updateMatrix();
      tali.current.setMatrixAt(k, _o.matrix);
      const s = waktu.current.t - (JARAK[i] / JAUH) * (LAMA - 1);
      // Berkedip sekali sebelum tenang.
      const u = THREE.MathUtils.clamp(s, 0, 1);
      nyala.array[k] = s <= 0 ? 0 : u * (s < 1 ? 0.75 + 0.25 * Math.sin(s * 26) : 0.94 + 0.06 * Math.sin(t * 2.2 + i * 1.7));
    });
    nyala.needsUpdate = true;
    for (const m of [kertas, rangka, tali]) m.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={kertas} args={[G.kertas, G.bahan, isi.length]} frustumCulled={false} {...noRay} />
      <instancedMesh ref={rangka} args={[G.rangka, undefined, isi.length]} frustumCulled={false} castShadow {...noRay}>
        <meshStandardMaterial color="#a9763c" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={tali} args={[TALI, undefined, isi.length]} frustumCulled={false} {...noRay}>
        <meshStandardMaterial color="#8a6a40" roughness={0.9} />
      </instancedMesh>
    </>
  );
}

export function Lampion({ waktu }) {
  const bunyi = useRef(waktu.current.t > 10 ? 5 : 0);
  useFrame(() => {
    // Denting kecil mengiringi yang menyala, naik lima nada.
    if (bunyi.current < 5 && waktu.current.t > 0.3 + bunyi.current * 1.05) {
      denting(bunyi.current, 0.45);
      bunyi.current += 1;
    }
  });
  return [0, 1, 2].map((b) => <Kelompok key={b} bentuk={b} waktu={waktu} />);
}

/** Cahaya yang bertambah bersama lampionnya. */
export function CahayaLampion({ waktu, hemi }) {
  const h = useRef(null);
  const L = useRef([]);
  useFrame(({ clock }) => {
    const u = THREE.MathUtils.smoothstep(waktu.current.t, 0.2, LAMA);
    const w = isMotionOff() ? 0 : clock.elapsedTime;
    h.current.intensity = hemi[2] + 0.75 * u;
    L.current.forEach((l, i) => {
      l.intensity = u * (2.6 + 0.15 * Math.sin(w * 1.7 + i * 2));
    });
  });
  return (
    <>
      <hemisphereLight ref={h} args={hemi} />
      {[[-1.3, 1.95, -0.5, '#ffd296'], [1.35, 1.95, -0.5, '#ffbf84'], [0, 1.95, 1.3, '#ffdca6']].map(([x, y, z, c], i) => (
        <pointLight key={i} ref={(l) => { if (l) L.current[i] = l; }} position={[x, y, z]} color={c} intensity={0} distance={5.5} decay={1.5} />
      ))}
    </>
  );
}

/** Api lampu teplok di meja kerja. */
export function Teplok({ kuat }) {
  const api = useRef(null);
  const l = useRef(null);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 1 : clock.elapsedTime;
    const g = 1 + 0.06 * Math.sin(t * 9) + 0.04 * Math.sin(t * 15.3);
    api.current.scale.set(0.011, 0.03 * g, 0.011);
    l.current.intensity = kuat * (0.94 + 0.06 * g);
  });
  return (
    <group position={[TEPLOK.x, TEPLOK.y, TEPLOK.z]}>
      <mesh ref={api} position={[0, 0.028, 0]} {...noRay}>
        <sphereGeometry args={[1, 14, 12]} />
        <meshBasicMaterial color="#ffe08a" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.085, 0]} renderOrder={2} {...noRay}>
        <cylinderGeometry args={[0.02, 0.034, 0.17, 24, 1, true]} />
        <meshStandardMaterial color="#fff6e0" transparent opacity={0.22} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <pointLight ref={l} position={[0.12, 0.28, 0.3]} color="#ffb566" distance={5.2} decay={1.5} />
    </group>
  );
}

/** Dinding bilik: anyaman bambu serong dengan selang-seling terang dan gelap. */
const anyaman = () =>
  kanvas(256, 256, (g) => {
    g.fillStyle = '#c99c5c';
    g.fillRect(0, 0, 256, 256);
    const s = 32;
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const datar = (x + y) % 4 < 2;
        const l = datar ? g.createLinearGradient(0, y * s, 0, y * s + s) : g.createLinearGradient(x * s, 0, x * s + s, 0);
        const [a, b] = datar ? ['#fff0c8', '#e9c98c'] : ['#edd09a', '#d3ac6c'];
        l.addColorStop(0, b);
        l.addColorStop(0.35, a);
        l.addColorStop(1, b);
        g.fillStyle = l;
        if (datar) g.fillRect(x * s, y * s + 1.5, s, s - 3);
        else g.fillRect(x * s + 1.5, y * s, s - 3, s);
      }
  });
export function Bilik({ geo, map }) {
  const buat = useMemo(() => () => {
    const t = anyaman();
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide });
    pakaiPola(m, t, '(abs(vPola.x) > 2.69 ? vPola.zy : vPola.xy) / 0.42');
    return [m, t];
  }, [map]);
  return <mesh geometry={geo} material={useBahanPola(buat)} receiveShadow {...noRay} />;
}

const LEMBAR = [
  [JENDELA.z0, -0.47],
  [-0.33, JENDELA.z1],
];
/** Kertas di jendela, ditembus cahaya luar; ada celah selebar dua jari di tengahnya. */
export function JendelaKertas({ warna }) {
  const t = useMemo(
    () =>
      kanvas(256, 256, (g) => {
        g.fillStyle = '#fffaf0';
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 90; i++) {
          g.strokeStyle = `rgba(150,110,60,${0.06 + (i % 5) * 0.022})`;
          g.lineWidth = 1 + (i % 3);
          g.beginPath();
          const x = (i * 97) % 256;
          const y = (i * 61) % 256;
          g.moveTo(x, y);
          g.quadraticCurveTo(x + 18, y + ((i * 13) % 20) - 10, x + 34, y + ((i * 29) % 26) - 13);
          g.stroke();
        }
      }),
    [],
  );
  useEffect(() => () => t.dispose(), [t]);
  return LEMBAR.map(([a, b]) => (
    <mesh key={a} position={[-RUANG.x - 0.035, (JENDELA.y0 + JENDELA.y1) / 2, (a + b) / 2]} rotation={[0, Math.PI / 2, 0]} {...noRay}>
      <planeGeometry args={[b - a, JENDELA.y1 - JENDELA.y0]} />
      <meshBasicMaterial map={t} color={warna} />
    </mesh>
  ));
}
