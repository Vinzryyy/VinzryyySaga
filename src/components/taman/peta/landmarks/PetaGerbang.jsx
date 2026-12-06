/**
 * Peta — Landmark Gerbang (pintu masuk kota).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { lerp } from '../mathUtil';
import { ModelBoundary, useBakedModel } from '../BakedModel';

// Model Blender: satu mesh bertekstur bake (albedo kotor x AO). Emissive
// hangat yang sama dengan versi lama, dinaikkan saat hover lewat matRef.
// noBatch: emissive-nya dianimasikan, jangan digabung StaticBatch.
const GerbangModel = ({ matRef }) => {
  const { geo, map } = useBakedModel('gerbang');
  return (
    <mesh geometry={geo.Body} userData={{ noBatch: true }}>
      <meshStandardMaterial ref={matRef} map={map} roughness={0.85} emissive="#f4a060" emissiveIntensity={0.1} />
    </mesh>
  );
};

// Gerbang petak di peta — versi mini dari Gate (Taman.jsx R0), berdiri
// di selatan pohon supaya kerasa "pintu kembali" ke Padang Tandus.
// Click → navigate('/armeniacaTown'). Hover lift + emissive warm + label di
// atas. Tirai swing tipis biar gak terasa statis dari isometric view.
//
// Scale 0.4 = pas duduk di petak ring (asli ~5.6 wide × 4.8 tall jadi
// ~2.24 × 1.92). Posisi z=8 — di luar petak hex (radius 5), nempel
// ujung dalam DroughtRing (radius 9.5) supaya kerasa "di tepi taman"
// bukan crowding pohon. Camera (9,11,9) tetap nge-frame natural saat
// fly-in landing.
export const PetaGerbang = ({
  hovered,
  visited = false,
  isMobile = false,
  modalOpen = false,
  onPointerOver,
  onPointerOut,
  onClick,
}) => {
  const groupRef = useRef();
  const tiraiLRef = useRef();
  const tiraiRRef = useRef();
  const matRefs = useRef([]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (tiraiLRef.current) {
      tiraiLRef.current.rotation.x = Math.sin(t * 0.7) * 0.08;
    }
    if (tiraiRRef.current) {
      tiraiRRef.current.rotation.x = Math.sin(t * 0.7 + 0.4) * 0.08;
    }
    if (groupRef.current) {
      const targetY = hovered ? 0.3 : 0;
      const factor = Math.min(delta * 8, 1);
      groupRef.current.position.y = lerp(groupRef.current.position.y, targetY, factor);
    }
    // Base 0.1 emissive (subtle warm glow biar pilar gak hitam mati di
    // ambient peta 0.42), hover boost ke 0.5
    const targetEm = hovered ? 0.5 : 0.1;
    const factor = Math.min(delta * 8, 1);
    matRefs.current.forEach((mat) => {
      if (!mat) return;
      mat.emissiveIntensity = lerp(mat.emissiveIntensity, targetEm, factor);
    });
  });

  const regMat = (i) => (mat) => {
    matRefs.current[i] = mat;
  };

  const legacy = (
    <>
      {/* Stone bases — warna dinaikin dari #3a2e22 → #6a5440 supaya
          gak hitam mati di ambient peta yg turun ke 0.42 */}
      <mesh position={[-2.2, 0.2, 0]}>
        <townBoxGeometry args={[0.7, 0.4, 0.7]} />
        <meshStandardMaterial color="#6a5440" roughness={1} />
      </mesh>
      <mesh position={[2.2, 0.2, 0]}>
        <townBoxGeometry args={[0.7, 0.4, 0.7]} />
        <meshStandardMaterial color="#6a5440" roughness={1} />
      </mesh>
      {/* Pilar kayu — warna dinaikin dari #1f1814 → #4a3825 (lebih
          coklat, masih dark warm tapi gak black). Emissive base warm
          subtle (0.1) supaya kerasa "berdiri di sun" — hover tetap
          boost ke 0.45. noBatch: emissive-nya dianimasikan saat hover,
          jadi jangan digabung StaticBatch. */}
      <mesh position={[-2.2, 2.2, 0]} userData={{ noBatch: true }}>
        <townBoxGeometry args={[0.4, 4, 0.4]} />
        <meshStandardMaterial
          ref={regMat(0)}
          color="#4a3825"
          emissive="#f4a060"
          emissiveIntensity={0.1}
          roughness={0.95}
        />
      </mesh>
      <mesh position={[2.2, 2.2, 0]} userData={{ noBatch: true }}>
        <townBoxGeometry args={[0.4, 4, 0.4]} />
        <meshStandardMaterial
          ref={regMat(1)}
          color="#4a3825"
          emissive="#f4a060"
          emissiveIntensity={0.1}
          roughness={0.95}
        />
      </mesh>
      {/* Cross-beam atas */}
      <mesh position={[0, 4.4, 0]} userData={{ noBatch: true }}>
        <townBoxGeometry args={[5.2, 0.45, 0.45]} />
        <meshStandardMaterial
          ref={regMat(2)}
          color="#4a3825"
          emissive="#f4a060"
          emissiveIntensity={0.1}
          roughness={0.95}
        />
      </mesh>
      {/* Cross-beam top (kasagi) */}
      <mesh position={[0, 4.8, 0]}>
        <townBoxGeometry args={[5.6, 0.18, 0.55]} />
        <meshStandardMaterial color="#3a2a1f" roughness={0.95} />
      </mesh>
      {/* Cross-beam tengah */}
      <mesh position={[0, 3.4, 0]}>
        <townBoxGeometry args={[4.8, 0.18, 0.35]} />
        <meshStandardMaterial color="#3a2a1f" roughness={0.95} />
      </mesh>
    </>
  );

  return (
    <group
      ref={groupRef}
      position={[0, 0, 8]}
      scale={0.4}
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
      {/* Invisible tap-target hitbox — diperbesar di mobile biar
          thumb-friendly. Cover entire gate footprint + margin. */}
      <mesh position={[0, 2.5, 0]} visible={false}>
        <townBoxGeometry args={isMobile ? [7, 6, 2.5] : [5.6, 5.2, 1.5]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      {/* Visited halo — ring di base saat petak udah pernah dikunjungi.
          Subtle warm glow, gak ganggu visual hierarchy. */}
      {visited && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <ringGeometry args={[2.7, 3.0, 32]} />
          <meshStandardMaterial
            color="#f4c478"
            emissive="#f4a060"
            emissiveIntensity={0.55}
            transparent
            opacity={0.55}
            toneMapped={false}
          />
        </mesh>
      )}
      {/* Gerbang versi Blender (scripts/blender/gerbang.py); versi kotak
          lama jadi cadangan kalau model gagal dimuat. */}
      <ModelBoundary name="Gerbang" fallback={legacy}>
        <Suspense fallback={legacy}>
          <GerbangModel matRef={regMat(0)} />
        </Suspense>
      </ModelBoundary>
      {/* Tirai kain weathered dengan gentle sway */}
      <group ref={tiraiLRef} position={[-1.3, 3.4, 0.2]}>
        <mesh position={[0, -0.7, 0]}>
          <townBoxGeometry args={[0.4, 1.4, 0.02]} />
          <meshStandardMaterial color="#4a3022" roughness={0.95} />
        </mesh>
      </group>
      <group ref={tiraiRRef} position={[1.3, 3.4, 0.2]}>
        <mesh position={[0, -0.7, 0]}>
          <townBoxGeometry args={[0.4, 1.4, 0.02]} />
          <meshStandardMaterial color="#4a3022" roughness={0.95} />
        </mesh>
      </group>
      {!modalOpen && (
        <Html wrapperClass="peta-landmark-label" position={[0, 5.8, 0]} center distanceFactor={10} occlude={false}>
          <div
            className={`text-center pointer-events-none select-none whitespace-nowrap transition-all duration-300 ease-out ${
              hovered ? '-translate-y-1' : ''
            }`}
          >
            <div
              className={`text-xs font-medium tracking-wide transition-colors ${
                hovered ? 'text-white' : 'text-white/85'
              }`}
            >
              Gerbang
            </div>
            <div
              className={`text-[10px] mt-0.5 uppercase tracking-[0.15em] transition-colors ${
                hovered ? 'text-amber-200/85' : 'text-white/55'
              }`}
            >
              Pintu Masuk Kota
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};
