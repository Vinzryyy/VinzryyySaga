/**
 * Peta — Landmark Panggung Terbuka.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import PanggungStage from '../PanggungStage';
import { lerp } from '../mathUtil';

// PetaPanggung — petak r5 di SE ring (x=+5, z=+5), mirror Air Mancur
// tapi side ring scale (ring distance ≈√50, sebanding telaga/arsip).
// Anfiteater terbuka: kursi batu semicircle + panggung kayu + backdrop
// wall + spotlight pole + tirai. Stage face local +z (outward dari
// center), audience face local -z (toward center) — group rotated
// y=π/4 supaya audience nyamping ke pohon, stage di belakang.
// 3 state berdasarkan tree support count:
//   locked   (count < 4500) — reruntuhan: kursi tumpang tindih di tanah,
//                             panggung ambruk tilted, backdrop ambruk,
//                             spotlight pole tergeletak, opacity 0.55,
//                             lock cube indicator center.
//   drought  (4500-6499)    — kursi semicircle disusun balik (crack
//                             visible), panggung berdiri tapi miring
//                             tipis, backdrop berdiri, spotlight pole
//                             berdiri tapi cone unlit, tirai sobek
//                             setengah (geometri y=0.5).
//   restored (>=6500)       — kursi utuh, panggung clean, backdrop
//                             utuh, spotlight cone GLOW + point light
//                             ke center stage, tirai full + sway anim,
//                             3 audience ghost di front row (front row
//                             glow pulse), center stage marker.
export const PetaPanggung = ({
  hovered,
  visited = false,
  isMobile = false,
  modalOpen = false,
  armeniacaCount = 0,
  // 1 siang, 0 malam (dari TamanScene); lampu panggung pulih ikut ini.
  golden = 1,
  onPointerOver,
  onPointerOut,
  onClick,
}) => {
  const groupRef = useRef();
  const spotlightMatRef = useRef();
  const tiraiRefs = useRef([]);
  const audienceMatRefs = useRef([]);
  const stageMarkerMatRef = useRef();

  useFrame((state, delta) => {
    if (groupRef.current) {
      const targetY = hovered ? 0.3 : 0;
      const factor = Math.min(delta * 8, 1);
      groupRef.current.position.y = lerp(
        groupRef.current.position.y,
        targetY,
        factor,
      );
    }
    const t = state.clock.elapsedTime;
    if (spotlightMatRef.current) {
      spotlightMatRef.current.emissiveIntensity =
        0.7 + Math.sin(t * 0.5) * 0.15;
    }
    if (stageMarkerMatRef.current) {
      stageMarkerMatRef.current.emissiveIntensity =
        0.55 + Math.sin(t * 0.45) * 0.15;
    }
    if (tiraiRefs.current.length > 0) {
      for (let i = 0; i < tiraiRefs.current.length; i += 1) {
        const m = tiraiRefs.current[i];
        if (!m) continue;
        m.rotation.z = Math.sin(t * 0.55 + i * 0.6) * 0.06;
      }
    }
    if (audienceMatRefs.current.length > 0) {
      for (let i = 0; i < audienceMatRefs.current.length; i += 1) {
        const mat = audienceMatRefs.current[i];
        if (!mat) continue;
        mat.emissiveIntensity = 0.28 + Math.sin(t * 0.4 + i * 0.7) * 0.1;
      }
    }
  });



  const sublabel = 'Lampu nyala';


  return (
    <group
      ref={groupRef}
      position={[5, 0, 5]}
      rotation={[0, Math.PI / 4, 0]}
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
      {/* Mobile-friendly tap target — cover anfiteater footprint */}
      <mesh position={[0, 1, 0.5]} visible={false}>
        <townBoxGeometry args={isMobile ? [4.5, 3, 4.5] : [3.8, 2.5, 3.8]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Visited halo — ring di base. Hide @ festivalPrep (>=8000) */}
      {visited && armeniacaCount < 8000 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.078, 0.4]}>
          <ringGeometry args={[1.85, 2.05, 32]} />
          <meshStandardMaterial
            color={'#f4d8a0'}
            emissive={'#d4a848'}
            emissiveIntensity={0.45}
            transparent
            opacity={0.5}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Keadaan pulih: panggung kit (stageKit + PanggungStage). Keadaan
          terkunci/kering tetap memakai susunan lama di bawah. */}
      <PanggungStage
          night={1 - golden}
          hovered={hovered}
          festival={armeniacaCount >= 9000}
          isMobile={isMobile}
        />

      {!modalOpen && (
        <Html wrapperClass="peta-landmark-label" position={[0, 2.6, 0]} center distanceFactor={10} occlude={false}>
          <div
            className={`text-center pointer-events-none select-none whitespace-nowrap transition-all duration-300 ease-out ${
              hovered ? '-translate-y-1' : ''
            }`}
          >
            <div
              className={`text-xs font-medium tracking-wide transition-colors ${
                (hovered
                  ? 'text-white'
                  : 'text-white/80')
              }`}
            >
              Panggung Terbuka
            </div>
            <div
              className={`text-[10px] mt-0.5 uppercase tracking-[0.15em] transition-colors ${
                (hovered
                  ? 'text-amber-200/85'
                  : 'text-white/55')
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
