/**
 * Peta — Landmark Lorong Masuk (Konstelasi Perjalanan).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { lerp } from '../mathUtil';

// Lempeng batu bersudut tak rata, warnanya sama dengan batu jalan di
// sekelilingnya; bintang kuningan kecil tertanam di tengahnya.
const batuGeo = (r, seed) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.16 * Math.sin(seed * 5 + i * 2.4);
    const q = r * (0.93 + 0.09 * Math.sin(seed * 3.1 + i * 1.9));
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.02, bevelSegments: 2 }).rotateX(-Math.PI / 2);
};
const bintangGeo = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const q = i % 2 ? 0.026 : i % 4 ? 0.07 : 0.1;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
})();
const WARNA_BATU = ['#cfc7ba', '#d8d0c2', '#c6beb2'];

// Lorong Masuk — stepping stones path antara Gerbang (z=8) dan Pohon
// Terakhir (z=0). Click → /armeniacaTown/r1 (Konstelasi Perjalanan). Stones
// di-arrange alternating kiri-kanan supaya kerasa setapak natural.
// Hover: warm emissive glow di semua stones + label lift. Narrative:
// inilah "jalan masuk" — lewat sini, perjalanan ke langit dimulai.
const LORONG_STONE_DEFS = [
  { pos: [-0.3, 0.06, 6.8], r: 0.32, rot: 0.4 },
  { pos: [0.28, 0.06, 5.6], r: 0.34, rot: 1.1 },
  { pos: [-0.22, 0.06, 4.4], r: 0.3, rot: 0.2 },
  { pos: [0.3, 0.06, 3.2], r: 0.34, rot: 0.9 },
  { pos: [-0.25, 0.06, 2.0], r: 0.3, rot: 1.4 },
  { pos: [0.18, 0.06, 1.0], r: 0.28, rot: 0.6 },
];
const BATU = LORONG_STONE_DEFS.map((s, i) => batuGeo(s.r * 0.9, i + 1));
export const PetaLorongMasuk = ({
  hovered,
  visited = false,
  isMobile = false,
  modalOpen = false,
  onPointerOver,
  onPointerOut,
  onClick,
}) => {
  const stoneMatRefs = useRef([]);

  useFrame((_, delta) => {
    const target = hovered ? 1.4 : 0.3;
    const factor = Math.min(delta * 8, 1);
    stoneMatRefs.current.forEach((mat) => {
      if (!mat) return;
      mat.emissiveIntensity = lerp(mat.emissiveIntensity, target, factor);
    });
  });

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation();
        onPointerOver?.();
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onPointerOut?.();
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      {/* noBatch: emissive batu dianimasikan saat hover. */}
      {LORONG_STONE_DEFS.map((s, i) => (
        <group key={`lm-${i}`} position={[s.pos[0], 0.022, s.pos[2]]} rotation={[0, s.rot, 0]}>
          <mesh geometry={BATU[i]} userData={{ noBatch: true }} receiveShadow>
            <meshStandardMaterial color={WARNA_BATU[i % 3]} roughness={0.95} />
          </mesh>
          <mesh geometry={bintangGeo} position={[0, 0.0255, 0]} userData={{ noBatch: true, noCast: true }}>
            <meshStandardMaterial
              ref={(m) => {
                stoneMatRefs.current[i] = m;
              }}
              color="#c98f3a"
              emissive="#ffb84a"
              emissiveIntensity={0.3}
              roughness={0.45}
              metalness={0.2}
            />
          </mesh>
        </group>
      ))}
      {/* Hit-area volume — invisible box ngecover seluruh path. Mobile
          dimensions dilebarin biar thumb-friendly (1.2 → 2.0 wide). */}
      <mesh position={[0, 0.4, 4]} visible={false}>
        <townBoxGeometry args={isMobile ? [2.2, 1.5, 7.5] : [1.2, 0.8, 7]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      {/* Visited halo — flat ring sepanjang path saat udah dikunjungi.
          Ngasih hint "kamu udah masuk ke sini sebelumnya". */}
      {visited && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 4]}>
          <ringGeometry args={[1.3, 1.5, 32]} />
          <meshStandardMaterial
            color="#fff5c8"
            emissive="#f4d870"
            emissiveIntensity={0.45}
            transparent
            opacity={0.5}
            toneMapped={false}
          />
        </mesh>
      )}
      {!modalOpen && (
        <Html wrapperClass="peta-landmark-label"
          position={[0, 0.7, 4]}
          center
          distanceFactor={10}
          occlude={false}
        >
          <div
            className={`text-center pointer-events-none select-none whitespace-nowrap transition-all duration-300 ease-out ${
              hovered ? '-translate-y-1' : ''
            }`}
          >
            <div
              className={`text-xs font-medium tracking-wide transition-colors ${
                hovered ? 'text-white' : 'text-white/80'
              }`}
            >
              Konstelasi Perjalanan
            </div>
            <div
              className={`text-[10px] mt-0.5 uppercase tracking-[0.15em] transition-colors ${
                hovered ? 'text-amber-200/85' : 'text-white/55'
              }`}
            >
              Lorong Masuk
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};
