/**
 * Peta — Era kering: lantai lama, cincin kering, retakan, bekas hangus, gundukan pasir, puing tersebar, siluet hutan.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MAP_THRESHOLDS } from '../constants';

// Lantai taman — plane besar dengan grid tipis untuk persepsi skala.
//   drought  → dark warm sandy "desert dusk" (#2a2018)
//   purified → warm-moss green; grid color hampir merge sama floor
//              supaya gak kelihatan banding "lubang"
export const TamanFloor = ({ purified = false, purifyProgress = 0 }) => {
  // Continuous color lerp dari drought (warm dusty brown) ke purified
  // (warm-moss green). Per +100 count, tanah sedikit lebih hijau.
  const colors = useMemo(() => {
    const t = purified ? 1 : purifyProgress;
    const lerpHex = (a, b) =>
      new THREE.Color(a).lerp(new THREE.Color(b), t).getStyle();
    return {
      floor: lerpHex('#2a2018', '#3e4a30'),
      gridMajor: lerpHex('#3a2c22', '#3e4a30'),
      gridMinor: lerpHex('#2a2018', '#3e4a30'),
    };
  }, [purified, purifyProgress]);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color={colors.floor} roughness={1} />
      </mesh>
      <gridHelper
        args={[40, 40, colors.gridMajor, colors.gridMinor]}
        position={[0, 0.005, 0]}
      />
    </>
  );
};

// Drought ring — visual hint "padang kering masih ada di luar peta".
// Ring tone warm brown (match R0 GROUND_COLOR) di radius 10-18,
// di luar petak hexagonal (radius ~5). Plus 8 small dry patches
// scattered di outer ring sebagai texture.
const DROUGHT_PATCH_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + ((i * 17) % 7) * 0.12;
    const r = 12 + ((i * 11) % 5);
    arr.push({
      pos: [Math.cos(angle) * r, 0.012, Math.sin(angle) * r],
      scale: 0.8 + ((i * 13) % 5) * 0.18,
      rot: ((i * 23) % 360) * (Math.PI / 180),
    });
  }
  return arr;
})();
// DroughtRing — outer ground surrounding the inner petak hex.
//   drought  → sand wasteland (deep amber-sand + bleached ring + dry
//              patches). Pemulihan visible via saplings yg tumbuh
//              DI ANTARA, gak ngubah desert itu sendiri.
//   purified → meadow (lush green carpet bridging dari petak hex ke
//              outer floor seamless, gak ada banding "lubang" gap).
//              Patches jadi flower beds.
export const DroughtRing = ({ purified = false, purifyProgress = 0 }) => {
  // Continuous lerp drought→purified per count. Outer ring, inner band,
  // dan patch colors smooth shift drought (amber sand) → meadow (green).
  // Geometry tetep discrete swap (band vs disc) di purified karena
  // beda topology, tapi color band ramps continuously.
  const colors = useMemo(() => {
    const t = purified ? 1 : purifyProgress;
    const lerpHex = (a, b) =>
      new THREE.Color(a).lerp(new THREE.Color(b), t).getStyle();
    return {
      outerRing: lerpHex('#5a3520', '#445230'),
      innerBand: lerpHex('#7a5535', '#6a8838'),
      patch: lerpHex('#8a6535', '#6a8848'),
    };
  }, [purified, purifyProgress]);
  const innerBandOpacity = purified ? 0.9 : 0.75 + purifyProgress * 0.15;
  return (
    <>
      {/* Outer ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <ringGeometry args={[9.5, 19, 64]} />
        <meshStandardMaterial color={colors.outerRing} roughness={1} />
      </mesh>
      {/* Inner meadow carpet — geometry swap di purified (disc lebih
          luas nutup pusat hex). Drought: narrow band 9.5-11.5. */}
      {purified ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0015, 0]}>
          <circleGeometry args={[11.5, 64]} />
          <meshStandardMaterial
            color={colors.innerBand}
            roughness={1}
            transparent
            opacity={innerBandOpacity}
          />
        </mesh>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0015, 0]}>
          <ringGeometry args={[9.5, 11.5, 64]} />
          <meshStandardMaterial
            color={colors.innerBand}
            roughness={1}
            transparent
            opacity={innerBandOpacity}
          />
        </mesh>
      )}
      {/* Scattered patches — color lerp drought→meadow continuous */}
      {DROUGHT_PATCH_DEFS.map((p, i) => (
        <mesh
          key={`dp-${i}`}
          rotation={[-Math.PI / 2, 0, p.rot]}
          position={p.pos}
          scale={p.scale}
        >
          <circleGeometry args={[0.5, 8]} />
          <meshStandardMaterial color={colors.patch} roughness={1} />
        </mesh>
      ))}
    </>
  );
};

// ForestSilhouettes — background distant trees di horizon (z=-15 to
// z=-25) + sides (x=±18+). Simple cone+trunk shape, dark color blend
// ke fog. Reveal di m5+ (kota fungsional, forest expanding).
const FOREST_SILHOUETTE_DEFS = (() => {
  const arr = [];
  // Behind back (far north)
  const behindZ = -22;
  for (let i = -8; i <= 8; i++) {
    const x = i * 2.2 + ((i * 11) % 5) * 0.3;
    const z = behindZ + ((i * 17) % 7) * 0.6;
    arr.push({
      pos: [x, 0, z],
      h: 2 + ((i * 13) % 5) * 0.4,
      r: 0.45 + ((i * 19) % 4) * 0.08,
    });
  }
  // Sides far
  for (let i = -5; i <= 5; i++) {
    const z = i * 2.4;
    const xL = -20 - ((i * 11) % 4) * 0.6;
    const xR = 20 + ((i * 13) % 4) * 0.6;
    arr.push({
      pos: [xL, 0, z],
      h: 2.2 + ((i * 17) % 5) * 0.5,
      r: 0.5 + ((i * 23) % 3) * 0.1,
    });
    arr.push({
      pos: [xR, 0, z],
      h: 2.4 + ((i * 19) % 5) * 0.5,
      r: 0.5 + ((i * 29) % 3) * 0.1,
    });
  }
  return arr;
})();
export const ForestSilhouettes = ({ count }) => {
  if (count < MAP_THRESHOLDS.r4Restore) return null;
  return (
    <>
      {FOREST_SILHOUETTE_DEFS.map((d, i) => (
        <group key={`forest-sil-${i}`} position={d.pos}>
          {/* Trunk */}
          <mesh position={[0, d.h / 2 - d.r * 0.3, 0]}>
            <townCylinderGeometry args={[0.08, 0.12, d.h - d.r * 0.6, 5]} />
            <meshStandardMaterial color="#1a0e08" roughness={1} />
          </mesh>
          {/* Foliage — cone shape (pine-like silhouette) */}
          <mesh position={[0, d.h, 0]}>
            <coneGeometry args={[d.r, d.h * 0.9, 6]} />
            <meshStandardMaterial color="#1a2818" roughness={1} />
          </mesh>
        </group>
      ))}
    </>
  );
};

// ──────────────────────────────────────────────────────────────────────
// Storm wreckage set — escalate dari "kering yang sepi" jadi "babak
// belur dilanda badai." Debris menyebar lintas peta (gak cuma koi
// corner), banner sobek di tiang, gerobak roboh, retakan tabrakan,
// bekas hangus berasap. Goal visual: damage kerasa violent + recent,
// bukan ruin yang udah ratus tahun tenang.
// ──────────────────────────────────────────────────────────────────────

// ScatteredDebris — 24 keping debris kecil tersebar di peta (papan kayu,
// pecahan genteng, shard tembikar). Positions deliberate-acak supaya
// gak nge-block hover/click landmark petak. Tipe via index modulo 3.
const SCATTERED_DEBRIS_DEFS = [
  { pos: [1.8, 0.02, 5.4], rot: 0.4 },
  { pos: [-2.2, 0.02, 5.8], rot: -0.8 },
  { pos: [3.1, 0.02, 4.2], rot: 1.2 },
  { pos: [-3.5, 0.02, 3.8], rot: 0.3 },
  { pos: [4.6, 0.02, 1.2], rot: -0.6 },
  { pos: [-4.8, 0.02, 1.5], rot: 0.9 },
  { pos: [5.2, 0.02, -2.4], rot: -1.0 },
  { pos: [-5.6, 0.02, -2.8], rot: 0.7 },
  { pos: [3.8, 0.02, -3.6], rot: -0.4 },
  { pos: [-3.2, 0.02, -4.0], rot: 1.1 },
  { pos: [1.2, 0.02, -4.8], rot: 0.5 },
  { pos: [-1.4, 0.02, -4.5], rot: -0.7 },
  { pos: [2.5, 0.02, 2.0], rot: 0.2 },
  { pos: [-2.8, 0.02, 1.8], rot: -1.2 },
  { pos: [0.8, 0.02, 3.5], rot: 0.6 },
  { pos: [-0.9, 0.02, -3.2], rot: -0.5 },
  { pos: [4.0, 0.02, 3.4], rot: 0.85 },
  { pos: [-4.2, 0.02, 3.2], rot: -0.95 },
  { pos: [2.2, 0.02, -2.0], rot: 0.45 },
  { pos: [-2.0, 0.02, -2.5], rot: -0.65 },
  { pos: [6.0, 0.02, 0.5], rot: 1.05 },
  { pos: [-6.0, 0.02, 0.8], rot: -1.15 },
  { pos: [0.5, 0.02, 6.5], rot: 0.25 },
  { pos: [-0.5, 0.02, -6.0], rot: -0.35 },
];
export const ScatteredDebris = () => (
  <>
    {SCATTERED_DEBRIS_DEFS.map((d, i) => {
      const type = i % 3;
      if (type === 0) {
        // Papan kayu — strip panjang tipis
        return (
          <mesh
            key={`dbr-${i}`}
            position={d.pos}
            rotation={[0.1, d.rot, 0.05]}
          >
            <townBoxGeometry args={[0.35, 0.04, 0.08]} />
            <meshStandardMaterial color="#4a3018" roughness={0.95} />
          </mesh>
        );
      }
      if (type === 1) {
        // Pecahan genteng — segitiga miring (cone 3-sided)
        return (
          <mesh
            key={`dbr-${i}`}
            position={d.pos}
            rotation={[Math.PI / 2 + 0.2, d.rot, 0]}
          >
            <coneGeometry args={[0.14, 0.05, 3]} />
            <meshStandardMaterial color="#5a3828" roughness={0.95} />
          </mesh>
        );
      }
      // Shard tembikar — chunk tipis (box flat)
      return (
        <mesh
          key={`dbr-${i}`}
          position={d.pos}
          rotation={[0.08, d.rot, -0.06]}
        >
          <townBoxGeometry args={[0.14, 0.03, 0.1]} />
          <meshStandardMaterial color="#6a4a30" roughness={0.95} />
        </mesh>
      );
    })}
  </>
);

// CrackedGroundPatches — 7 patch retakan dalam (impact-crater feel),
// beda dari DroughtRing yg surface-level. Pattern: 1 ring gelap +
// 3-4 crack lines per patch. Pos di antara petak/rim — gak nge-cover
// landmark.
const CRACK_PATCH_DEFS = [
  { pos: [3.5, 0, 2.5], scale: 0.7, lines: 5 },
  { pos: [-3.0, 0, -1.8], scale: 0.85, lines: 6 },
  { pos: [2.0, 0, -4.0], scale: 0.6, lines: 4 },
  { pos: [-4.5, 0, -3.5], scale: 0.75, lines: 5 },
  { pos: [4.5, 0, 3.5], scale: 0.65, lines: 4 },
  { pos: [-1.5, 0, 4.5], scale: 0.55, lines: 4 },
  { pos: [1.0, 0, -2.5], scale: 0.7, lines: 5 },
];
const CrackedGroundPatch = ({ pos, scale, lines }) => (
  <group position={pos}>
    {/* Outer rim — disc gelap besar */}
    <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[scale, 10]} />
      <meshStandardMaterial color="#2a1810" roughness={1} />
    </mesh>
    {/* Inner crater — lebih gelap, lebih kecil */}
    <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[scale * 0.5, 8]} />
      <meshStandardMaterial color="#150a06" roughness={1} />
    </mesh>
    {/* Crack lines radial — keluar dari pusat */}
    {Array.from({ length: lines }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / lines + (i % 2 ? 0.25 : -0.15);
      const len = scale * (0.7 + (i % 3) * 0.15);
      return (
        <mesh
          key={`pcrk-${i}`}
          position={[
            Math.cos(angle) * len * 0.5,
            0.011,
            Math.sin(angle) * len * 0.5,
          ]}
          rotation={[-Math.PI / 2, 0, -angle]}
        >
          <planeGeometry args={[len, 0.02]} />
          <meshStandardMaterial color="#0a0604" roughness={1} />
        </mesh>
      );
    })}
  </group>
);
export const CrackedGroundPatches = () => (
  <>
    {CRACK_PATCH_DEFS.map((c, i) => (
      <CrackedGroundPatch key={`cgp-${i}`} {...c} />
    ))}
  </>
);

// ScorchedSpots — 4 bekas hangus + smoke wisp tipis melayang naik.
// Smoke = vertical plane dengan additive opacity pulse, gak heavy
// particle. Cocok di sela landmark, gak deket petak interactive.
const SCORCH_DEFS = [
  { pos: [3.2, 0, -0.5], scale: 0.55 },
  { pos: [-2.5, 0, 2.8], scale: 0.6 },
  { pos: [-0.5, 0, -3.5], scale: 0.5 },
  { pos: [4.2, 0, 0.5], scale: 0.45 },
];
const ScorchedSpot = ({ pos, scale }) => {
  const smokeRef = useRef();
  useFrame((state) => {
    if (!smokeRef.current) return;
    const t = state.clock.elapsedTime;
    smokeRef.current.material.opacity =
      0.18 + Math.sin(t * 0.6 + pos[0] * 1.2) * 0.08;
    smokeRef.current.position.y = 0.6 + Math.sin(t * 0.4 + pos[2]) * 0.05;
  });
  return (
    <group position={pos}>
      {/* Char patch — disc hitam */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[scale, 10]} />
        <meshStandardMaterial color="#0a0604" roughness={1} />
      </mesh>
      {/* Inner ash — center lebih abu-abu */}
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[scale * 0.55, 8]} />
        <meshStandardMaterial color="#2a1f1a" roughness={1} />
      </mesh>
      {/* Smoke wisp — vertical plane melayang */}
      <mesh ref={smokeRef} position={[0, 0.6, 0]}>
        <planeGeometry args={[scale * 0.8, scale * 1.8]} />
        <meshStandardMaterial
          color="#3a2f28"
          transparent
          opacity={0.2}
          depthWrite={false}
          side={2}
        />
      </mesh>
    </group>
  );
};
export const ScorchedSpots = () => (
  <>
    {SCORCH_DEFS.map((s, i) => (
      <ScorchedSpot key={`scrch-${i}`} pos={s.pos} scale={s.scale} />
    ))}
  </>
);

// SandDrifts — gundukan pasir terakumulasi di pangkal objek berdiri
// (tertumpuk angin badai). Posisi anchored ke base objek existing —
// TippedCart, banner poles, dead trees, collapsed walls. Half-dome
// shape (sphere bottom-half) earth-brown.
const SAND_DRIFT_DEFS = [
  { pos: [1.5, 0, 6.4], scale: [0.55, 0.18, 0.42] },
  { pos: [2.6, 0, -5.5], scale: [0.4, 0.12, 0.3] },
  { pos: [-3.5, 0, 5.0], scale: [0.45, 0.14, 0.34] },
  { pos: [6.3, 0, 4.2], scale: [0.6, 0.16, 0.4] },
  { pos: [-5.8, 0, -4.8], scale: [0.5, 0.13, 0.35] },
  { pos: [4.6, 0, 5.2], scale: [0.32, 0.1, 0.25] },
  { pos: [-4.2, 0, 5.9], scale: [0.38, 0.12, 0.28] },
  { pos: [5.3, 0, -3.2], scale: [0.42, 0.13, 0.32] },
];
export const SandDrifts = () => (
  <>
    {SAND_DRIFT_DEFS.map((d, i) => (
      <mesh
        key={`sd-${i}`}
        position={[d.pos[0], d.pos[1] + d.scale[1] / 2, d.pos[2]]}
        scale={d.scale}
        rotation={[0, (i * 0.7) % Math.PI, 0]}
      >
        <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#7a6048" roughness={0.98} />
      </mesh>
    ))}
  </>
);
