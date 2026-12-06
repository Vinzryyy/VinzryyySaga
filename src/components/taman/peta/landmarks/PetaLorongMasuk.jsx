/**
 * Peta — Landmark Lorong Masuk (Konstelasi Perjalanan).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { lerp } from '../mathUtil';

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
    const target = hovered ? 0.55 : 0.08;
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
        <mesh
          key={`lm-${i}`}
          position={s.pos}
          rotation={[0, s.rot, 0]}
          userData={{ noBatch: true }}
        >
          <townCylinderGeometry args={[s.r, s.r * 1.05, 0.12, 8]} />
          <meshStandardMaterial
            ref={(m) => {
              stoneMatRefs.current[i] = m;
            }}
            color="#7a6a52"
            emissive="#f4c478"
            emissiveIntensity={0.08}
            roughness={0.9}
          />
        </mesh>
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
