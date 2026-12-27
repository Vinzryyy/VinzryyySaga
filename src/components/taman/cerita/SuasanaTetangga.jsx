/**
 * Yang bergerak di Rumah Dua Tetangga: jam-jam dinding yang tidak pernah akur,
 * jam meja yang tepat, burung di sangkar, laci, gorden, dan lantai dua motif.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { townHour } from '../peta/dayClock';
import { kembang, pakaiPola, sejak, tegel } from './SuasanaRumah';
import { fotoKecil, tutupLem } from './gambarTetangga';
import { FOTO, JAM_KANAN, JAM_KIRI, LACI, SANGKAR } from './rumahTetangga';

const noRay = { raycast: () => null };
const lembut = (t) => t * t * (3 - 2 * t);
const jepit = THREE.MathUtils.clamp;
/** 0 → 1 → 0 sesudah disentuh, terbuka selama `lama` detik. */
const kembang01 = (s, lama) => (isMotionOff() ? Number(s < lama) : lembut(jepit(s / 0.6, 0, 1)) * lembut(jepit((lama - s) / 0.6, 0, 1)));

/** Jarum dan angka satu muka jam; `geser` = selisih dari jam kota. */
function Muka({ r, geser = 0, tinta = '#3a2a20', sentak }) {
  const pendek = useRef(null);
  const panjang = useRef(null);
  useFrame(() => {
    const j = townHour() + geser + (sentak?.() ?? 0);
    pendek.current.rotation.z = -(j / 12) * Math.PI * 2;
    panjang.current.rotation.z = -(j % 1) * Math.PI * 2;
  });
  const bahan = <meshStandardMaterial color={tinta} roughness={0.6} />;
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[Math.sin((i * Math.PI) / 6) * r * 0.84, Math.cos((i * Math.PI) / 6) * r * 0.84, 0.001]} rotation={[0, 0, (-i * Math.PI) / 6]} {...noRay}>
          <boxGeometry args={[r * (i % 3 ? 0.035 : 0.07), r * (i % 3 ? 0.09 : 0.17), 0.002]} />
          {bahan}
        </mesh>
      ))}
      {[[pendek, 0.52, 0.09, 0.005], [panjang, 0.78, 0.06, 0.009]].map(([ref, p, l, z]) => (
        <group key={p} ref={ref} position={[0, 0, z]}>
          <mesh position={[0, r * p * 0.42, 0]} {...noRay}>
            <boxGeometry args={[r * l, r * p, 0.003]} />
            {bahan}
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Tiga jam di kiri; saat disentuh, burung jam yang ketiga keluar. */
export function JamKiri({ sentuhRef }) {
  const burung = useRef(null);
  const grup = useRef([]);
  useFrame(({ clock }) => {
    const s = sejak(sentuhRef, 'kiri');
    const e = kembang01(s, 3.2);
    burung.current.position.z = -0.045 + 0.1 * e;
    burung.current.rotation.x = isMotionOff() ? 0 : 0.35 * e * Math.max(0, Math.sin(s * 7.4));
    burung.current.visible = e > 0.02;
    // Dua jam pertama ikut bergoyang karena kaget.
    grup.current.forEach((g, i) => {
      if (g) g.rotation.z = isMotionOff() || s > 1.6 || i > 1 ? 0 : 0.09 * Math.exp(-s * 2.4) * Math.sin(clock.elapsedTime * 30 + i);
    });
  });
  return (
    <>
      {JAM_KIRI.map((j, i) => (
        <group key={j.z} position={[j.x, j.y, j.z]} rotation={[0, Math.PI / 2, 0]}>
          <group ref={(g) => { grup.current[i] = g; }}>
            <Muka r={j.r} geser={j.geser} tinta={['#8a3427', '#33505c', '#5a3a24'][i]} />
          </group>
          {i === 2 && (
            <group ref={burung} position={[0, 0.135, 0]}>
              <mesh castShadow {...noRay}>
                <sphereGeometry args={[0.024, 18, 14]} />
                <meshStandardMaterial color="#efc05a" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.026, 0.012]} {...noRay}>
                <sphereGeometry args={[0.017, 16, 12]} />
                <meshStandardMaterial color="#d95c4a" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.024, 0.032]} rotation={[Math.PI / 2, 0, 0]} {...noRay}>
                <coneGeometry args={[0.006, 0.016, 8]} />
                <meshStandardMaterial color="#5a3a24" />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </>
  );
}
export const JamKanan = () => (
  <group position={[JAM_KANAN.x, JAM_KANAN.y, JAM_KANAN.z]} rotation={[0, -Math.PI / 2, 0]}>
    <Muka r={JAM_KANAN.r} tinta="#33505c" />
  </group>
);

/** Burung kecil di sangkar: menoleh, meloncat di tenggeran, tidur saat malam. */
export function Burung({ malam }) {
  const ref = useRef(null);
  const kepala = useRef(null);
  useFrame(({ clock }) => {
    if (isMotionOff()) return;
    const t = clock.elapsedTime;
    if (malam) {
      ref.current.scale.y = 1 + 0.03 * Math.sin(t * 1.6);
      return;
    }
    const k = Math.floor(t / 2.7);
    const u = jepit((t / 2.7 - k) * 5, 0, 1);
    const x = (n) => 0.075 * Math.sin(n * 2.4);
    ref.current.position.set(x(k) + (x(k + 1) - x(k)) * u, 0.165 + 0.05 * Math.sin(Math.PI * u), 0);
    kepala.current.rotation.y = 0.8 * Math.sign(Math.sin(k * 3.7 + Math.floor(t * 1.4)));
  });
  const kuning = <meshStandardMaterial color="#f0c24e" roughness={0.8} />;
  return (
    <group position={[SANGKAR.x, SANGKAR.y, SANGKAR.z]} rotation={[0, 0.5, 0]}>
      <group ref={ref} position={[0.03, 0.165, 0]}>
        <mesh scale={[1, 1.12, 1.25]} castShadow {...noRay}>
          <sphereGeometry args={[0.03, 20, 16]} />
          {kuning}
        </mesh>
        <mesh position={[0, 0.002, -0.05]} rotation={[-1.2, 0, 0]} {...noRay}>
          <boxGeometry args={[0.018, 0.05, 0.006]} />
          <meshStandardMaterial color="#7fae6a" roughness={0.8} />
        </mesh>
        <group ref={kepala} position={[0, malam ? 0.028 : 0.042, 0.016]} rotation={[malam ? 0.5 : 0, malam ? 2.4 : 0, 0]}>
          <mesh {...noRay}>
            <sphereGeometry args={[0.021, 18, 14]} />
            {kuning}
          </mesh>
          <mesh position={[0, -0.002, 0.025]} rotation={[Math.PI / 2, 0, 0]} {...noRay}>
            <coneGeometry args={[0.006, 0.014, 8]} />
            <meshStandardMaterial color="#d9805a" />
          </mesh>
          {!malam && [-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.0155, 0.005, 0.012]} {...noRay}>
              <sphereGeometry args={[0.0035, 8, 8]} />
              <meshStandardMaterial color="#2a1f1a" roughness={0.3} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/** Laci tengah ditarik saat disentuh dan tetap terbuka; lemnya ada sampai diambil. */
export function Laci({ geo, map, lem, sentuhRef }) {
  const ref = useRef(null);
  const label = useMemo(() => {
    const t = new THREE.CanvasTexture(tutupLem(256));
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => label.dispose(), [label]);
  useFrame(() => {
    const s = sejak(sentuhRef, 'laci');
    const buka = s > 1e3 ? 0 : isMotionOff() ? 1 : lembut(jepit(s / 0.7, 0, 1));
    ref.current.position.z = Math.max(ref.current.position.z, LACI.z + 0.24 * buka);
  });
  const bahan = <meshStandardMaterial map={map} roughness={0.6} side={THREE.DoubleSide} />;
  return (
    <group ref={ref} position={[LACI.x, LACI.y, LACI.z]}>
      <mesh geometry={geo.LaciTetangga} position={[0, -0.5, 0]} castShadow receiveShadow {...noRay}>{bahan}</mesh>
      {lem && (
        <group position={[0, -0.068, -0.1]} rotation={[0, 0.1, 0]}>
          <mesh geometry={geo.LemTetangga} castShadow receiveShadow {...noRay}>{bahan}</mesh>
          <mesh position={[0, 0.0757, 0]} rotation={[-Math.PI / 2, 0, 0]} {...noRay}>
            <circleGeometry args={[0.041, 36]} />
            <meshStandardMaterial map={label} roughness={0.7} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function FotoKecil() {
  const t = useMemo(() => {
    const x = new THREE.CanvasTexture(fotoKecil());
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = 8;
    return x;
  }, []);
  useEffect(() => () => t.dispose(), [t]);
  return (
    <group position={[FOTO.x, FOTO.y, FOTO.z]} rotation={[FOTO.miring, FOTO.yaw, 0]}>
      <mesh position={[0, 0.125, 0.0005]} receiveShadow {...noRay}>
        <planeGeometry args={[FOTO.w, FOTO.h]} />
        <meshStandardMaterial map={t} roughness={0.6} />
      </mesh>
    </group>
  );
}

export function useBahanPola(buat) {
  const [material, pola] = useMemo(() => buat(), [buat]);
  useEffect(
    () => () => {
      material.dispose();
      pola.dispose();
    },
    [material, pola],
  );
  return material;
}

/** Kiri tegel bermotif, kanan teraso polos; kuningan tipis di garis batasnya. */
export function LantaiDua({ geo, map }) {
  const buat = useMemo(() => () => {
    const t = tegel();
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.42 });
    pakaiPola(
      m,
      t,
      'vPola.xz / 0.30',
      `pola = mix(pola, vec3(0.86, 0.60, 0.30), 0.22);
      if (vPola.x > 0.0) {
        vec2 u = vPola.xz * 34.0;
        vec2 id = floor(u);
        vec2 acak = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)))) * 43758.5453);
        float titik = smoothstep(0.24, 0.17, length(fract(u) - 0.25 - 0.5 * acak)) * step(0.35, acak.x);
        vec2 kisi = abs(fract(vPola.xz / 0.60) - 0.5);
        pola = mix(vec3(0.71, 0.68, 0.59), mix(vec3(0.36, 0.52, 0.54), vec3(0.72, 0.56, 0.38), step(0.6, acak.y)), titik * 0.55);
        pola *= 1.0 - 0.22 * step(0.494, max(kisi.x, kisi.y));
      }
      pola = mix(pola, vec3(0.72, 0.42, 0.12), step(abs(vPola.x), 0.014));`,
    );
    return [m, t];
  }, [map]);
  return <mesh geometry={geo} material={useBahanPola(buat)} receiveShadow {...noRay} />;
}

/** Gorden kembang di kiri, polos di kanan; bagian bawahnya melambai. */
export function GordenDua({ geo, map }) {
  const ref = useRef(null);
  const buat = useMemo(() => () => {
    const t = kembang();
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide });
    m.userData.t = { value: 0 };
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = m.userData.t;
      s.vertexShader = `uniform float uT;\n${s.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float turun = smoothstep(1.24, 0.84, transformed.y);
        transformed.z += turun * 0.04 * (0.5 + 0.5 * sin(uT * 1.1 + transformed.x * 2.6)) + turun * 0.006 * sin(uT * 2.3 + transformed.x * 21.0);
        transformed.x += turun * 0.014 * sin(uT * 0.8 + transformed.y * 3.0);`,
      );
    };
    pakaiPola(m, t, 'vPola.xy / 0.3', 'if (vPola.x > 0.0) pola = vec3(1.0);');
    return [m, t];
  }, [map]);
  const material = useBahanPola(buat);
  useFrame((_, dt) => {
    if (!isMotionOff()) ref.current.material.userData.t.value += Math.min(dt, 0.05);
  });
  return <mesh ref={ref} geometry={geo} material={material} castShadow receiveShadow {...noRay} />;
}
