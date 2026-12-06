/**
 * Peta — Label status petak, tooltip petak, dan halo saat landmark disorot.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { lerp } from '../mathUtil';

// Petak status label — map state ke copy cerita-rakyat tone
export const petakStatusLabel = (state) => {
  if (state === 'restored') return 'sudah pulih';
  if (state === 'drought') return 'sedang gersang';
  if (state === 'locked') return 'belum terbuka';
  return null;
};

// PetakTooltip — hover pill 3D-anchored via Html. Fade-in 200ms ease-out.
// Mount/unmount driven oleh parent berdasarkan hovered* state. Mobile
// gak nampil (pointerOver kurang akurat di touch). Sengaja gak butuh
// onPointerOver di tooltip itself — purely visual, pointer-events:none.
export const PetakTooltip = ({ name, status, lastVisit, pos }) => (
  <Html wrapperClass="peta-landmark-label"
    position={pos}
    center
    distanceFactor={11}
    occlude={false}
    style={{ pointerEvents: 'none' }}
  >
    <div className="petakTooltipPill">
      <span className="petakTooltipName">{name}</span>
      {status && <span className="petakTooltipStatus">{status}</span>}
      {lastVisit && (
        <span className="petakTooltipVisit">terakhir · {lastVisit}</span>
      )}
    </div>
    <style>{`
      .petakTooltipPill {
        padding: 4px 11px 5px;
        background: rgba(20, 14, 10, 0.86);
        border: 1px solid rgba(244, 216, 168, 0.32);
        border-radius: 14px;
        backdrop-filter: blur(5px);
        text-align: center;
        white-space: nowrap;
        animation: petakTooltipIn 200ms ease-out both;
        box-shadow: 0 4px 14px rgba(0,0,0,0.45);
        line-height: 1.15;
      }
      .petakTooltipName {
        display: block;
        font-family: 'Fraunces Variable', serif;
        font-style: italic;
        color: #f4d8a8;
        font-size: 13px;
        letter-spacing: 0.01em;
      }
      .petakTooltipStatus {
        display: block;
        font-family: 'Fraunces Variable', serif;
        font-style: italic;
        color: rgba(244, 216, 168, 0.55);
        font-size: 10px;
        margin-top: 1px;
      }
      .petakTooltipVisit {
        display: block;
        font-family: 'Fraunces Variable', serif;
        color: rgba(244, 216, 168, 0.4);
        font-size: 9px;
        letter-spacing: 0.04em;
        margin-top: 2px;
        text-transform: uppercase;
      }
      @keyframes petakTooltipIn {
        from { opacity: 0; transform: translateY(6px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      @media (prefers-reduced-motion: reduce) {
        .petakTooltipPill { animation: none; }
      }
    `}</style>
  </Html>
);

// HoverHalo — expanding pulsing ring di ground saat petak di-hover.
// Generic component yg di-place per petak position, di-toggle via
// visible prop. Bukan modifying internal petak component — pure
// additive overlay. Pulse subtle (8% scale wave at 2 hz) + opacity
// fade smoothing supaya entrance/exit gak hard-cut.
export const HoverHalo = ({ pos, visible, color = '#f4c478' }) => {
  const ringRef = useRef();
  const matRef = useRef();
  useFrame((state, delta) => {
    if (!ringRef.current || !matRef.current) return;
    const t = state.clock.elapsedTime;
    const factor = Math.min(delta * 6, 1);
    const targetScale = visible ? 1.0 + Math.sin(t * 2) * 0.08 : 0;
    ringRef.current.scale.x = lerp(ringRef.current.scale.x, targetScale, factor);
    ringRef.current.scale.z = lerp(ringRef.current.scale.z, targetScale, factor);
    const targetOpacity = visible ? 0.45 : 0;
    matRef.current.opacity = lerp(matRef.current.opacity, targetOpacity, factor);
  });
  return (
    <mesh
      ref={ringRef}
      position={pos}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[0, 1, 0]}
    >
      <ringGeometry args={[1.2, 1.5, 32]} />
      <meshBasicMaterial
        ref={matRef}
        color={color}
        transparent
        opacity={0}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
};
