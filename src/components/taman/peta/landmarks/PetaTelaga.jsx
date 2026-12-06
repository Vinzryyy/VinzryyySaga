/**
 * Peta — Landmark Telaga.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { lotusGeometry, pondEdgeGeometry } from '../../kit/gardenProps';
import { lerp } from '../mathUtil';

// PetaTelaga — petak r3 di sisi barat peta (x=-7). Visual disc/pond
// (kolam bulat dengan rim stone-like). Punya 3 state berdasarkan tree
// support count:
//   locked   (count < 4000) — muted gray surface + lock cube center
//   drought  (4000-5999)    — cracked dirt bed + 4 retak radial
//   restored (>=6000)       — water blue + lotus mound + emissive pulse
export const PetaTelaga = ({
  hovered,
  visited = false,
  isMobile = false,
  petakState = 'locked',
  modalOpen = false,
  armeniacaCount = 0,
  onPointerOver,
  onPointerOut,
  onClick,
}) => {
  // Hide visited halo ring saat festival udah jalan — user feedback:
  // circle marker ngeganggu di stage festival (decor sendiri udah cukup
  // visual). Threshold: festivalPrep (8000).
  const showVisitedHalo = armeniacaCount < 8000;
  const groupRef = useRef();
  const surfaceMatRef = useRef();

  useFrame((state, delta) => {
    if (groupRef.current) {
      const targetY = hovered && petakState !== 'locked' ? 0.25 : 0;
      const factor = Math.min(delta * 8, 1);
      groupRef.current.position.y = lerp(
        groupRef.current.position.y,
        targetY,
        factor
      );
    }
    if (surfaceMatRef.current && petakState === 'restored') {
      const t = state.clock.elapsedTime;
      surfaceMatRef.current.emissiveIntensity = 0.18 + Math.sin(t * 0.5) * 0.08;
    }
  });

  const surfaceColor =
    petakState === 'restored'
      ? '#3a6485'
      : petakState === 'drought'
      ? '#4a3525'
      : '#3a3530';
  const surfaceEmissive = petakState === 'restored' ? '#4a8aa8' : '#000000';
  const baseOpacity = petakState === 'locked' ? 0.55 : 1;

  const sublabel =
    petakState === 'locked'
      ? 'Belum terbuka'
      : petakState === 'drought'
      ? 'Telaga kering'
      : 'Telaga pulih';

  return (
    <group
      ref={groupRef}
      position={[-7, 0, -1]}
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
      {/* Mobile tap-target — larger invisible cylinder */}
      <mesh position={[0, 0.5, 0]} visible={false}>
        <townCylinderGeometry args={[isMobile ? 2.3 : 1.7, isMobile ? 2.3 : 1.7, 1.5, 8]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Visited halo — ring di base saat petak udah dikunjungi.
          Hide saat festivalPrep (count >= 8000) supaya gak ngeganggu
          festival decor. */}
      {visited && showVisitedHalo && petakState !== 'locked' && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[1.8, 2.05, 32]} />
          <meshStandardMaterial
            color={petakState === 'restored' ? '#a8c8e0' : '#e0c098'}
            emissive={petakState === 'restored' ? '#5a8aa8' : '#a87060'}
            emissiveIntensity={0.45}
            transparent
            opacity={0.5}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Tepi telaga. Pulih: tanggul tanah berumput yang melandai ke
          rumput pulau + untaian batu berlumut di bibir air (kit). Dulu
          silinder cokelat gelap setinggi 0,3 yang dari tinggi mata
          terbaca seperti pot raksasa. Kering/terkunci: bibir batu lama. */}
      {petakState === 'restored' ? (
        <mesh geometry={pondEdgeGeometry()}>
          <meshStandardMaterial vertexColors roughness={0.92} />
        </mesh>
      ) : (
        <mesh position={[0, 0.15, 0]}>
          <townCylinderGeometry args={[1.6, 1.7, 0.3, 32]} />
          <meshStandardMaterial
            color="#5a4a38"
            roughness={1}
            transparent
            opacity={baseOpacity}
          />
        </mesh>
      )}
      {/* Inner surface — water (restored) / cracked bed (drought) / muted (locked) */}
      <mesh position={[0, 0.31, 0]}>
        <townCylinderGeometry args={[1.4, 1.4, 0.02, 32]} />
        <meshStandardMaterial
          ref={surfaceMatRef}
          color={surfaceColor}
          emissive={surfaceEmissive}
          emissiveIntensity={petakState === 'restored' ? 0.2 : 0}
          roughness={petakState === 'restored' ? 0.4 : 1}
          metalness={petakState === 'restored' ? 0.2 : 0}
          transparent
          opacity={baseOpacity}
        />
      </mesh>

      {/* Center detail per state */}
      {petakState === 'restored' && (
        <group position={[0, 0.322, 0]}>
          {/* Teratai mekar di atas daunnya (dulu bola merah muda). */}
          <mesh rotation={[-Math.PI / 2, 0, 0.6]} position={[0, 0.004, 0]}>
            <circleGeometry args={[0.26, 18, 0.35, Math.PI * 2 - 0.5]} />
            <meshStandardMaterial color="#5a8458" roughness={0.85} />
          </mesh>
          <mesh geometry={lotusGeometry(2)} scale={0.36} position={[0, 0.01, 0]}>
            <meshStandardMaterial vertexColors emissive="#e09bb0" emissiveIntensity={0.12} roughness={0.6} />
          </mesh>
        </group>
      )}
      {petakState === 'drought' &&
        [0, 1, 2, 3].map((i) => (
          <mesh
            key={`crack-${i}`}
            position={[
              Math.cos((i * Math.PI) / 2) * 0.55,
              0.325,
              Math.sin((i * Math.PI) / 2) * 0.55,
            ]}
            rotation={[-Math.PI / 2, 0, (i * Math.PI) / 2 + 0.3]}
          >
            <planeGeometry args={[0.7, 0.04]} />
            <meshStandardMaterial color="#2a1a10" roughness={1} />
          </mesh>
        ))}
      {petakState === 'locked' && (
        <mesh position={[0, 0.45, 0]}>
          <townBoxGeometry args={[0.2, 0.18, 0.1]} />
          <meshStandardMaterial color="#5a5048" roughness={1} />
        </mesh>
      )}

      {!modalOpen && (
        <Html wrapperClass="peta-landmark-label" position={[0, 0.95, 0]} center distanceFactor={10} occlude={false}>
          <div
            className={`text-center pointer-events-none select-none whitespace-nowrap transition-all duration-300 ease-out ${
              hovered && petakState !== 'locked' ? '-translate-y-1' : ''
            }`}
          >
            <div
              className={`text-xs font-medium tracking-wide transition-colors ${
                petakState === 'locked'
                  ? 'text-white/45'
                  : hovered
                  ? 'text-white'
                  : 'text-white/80'
              }`}
            >
              Telaga Harapan
            </div>
            <div
              className={`text-[10px] mt-0.5 uppercase tracking-[0.15em] transition-colors ${
                petakState === 'locked'
                  ? 'text-white/30'
                  : hovered
                  ? 'text-amber-200/85'
                  : 'text-white/55'
              }`}
            >
              {sublabel}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};
