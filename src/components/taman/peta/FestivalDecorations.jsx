/**
 * FestivalDecorations — bundle dekorasi festival ArmeniacaTown.
 *
 * Lengkapin "festival vibes" yang sebelumnya cuma FestivalLanterns
 * (string lampion) + FestivalPetals (petals jatuh). Komponen ini
 * tambahin:
 *
 *   - HangingBanners (>=8000) — 6 string pennant flag fabric segitiga
 *     fluttering di sekitar map, 3 warna alternasi (red/orange/cream)
 *   - GerbangWreath (>=8000) — wreath bunga circular di gerbang entrance,
 *     symbol welcome buat warga balik
 *   - PlazaDanceRings (>=9000) — 2 concentric glowing rings di plaza
 *     (sekitar air mancur), suggest dance circle area
 *
 * Threshold sinkron dgn existing festival tiers (festivalPrep 8000,
 * festivalPeak 9000). Posisi semua >=1.8 unit dari landmark mayor.
 */

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import '../kit/register';
import { PetaWalkContext } from './walk/context';
import { BakedPiece, useBakedPiece } from '../kit/BakedProps';

const FESTIVAL_PREP = 8000;
const FESTIVAL_PEAK = 9000;

// ── Hanging Banners ──────────────────────────────────────────────────
// 6 banner string radial dari Pohon top anchor (Y=4.0 di center) ke 6
// hex pole points di Y=2.8 — RADIAL TENT pattern. Pohon = center peak
// of tent, hex poles = outer pegs. Beda dari lantern strings (hexagonal
// perimeter di Y=4.5) — banners punya geometri unik (radial converging
// ke Pohon) sehingga ada variasi visual, gak duplicate location sama.
//
// KOORDINAT hex X/Z HARUS MATCH dgn FESTIVAL_HEX_POINTS di town/festival.jsx.
// Pohon anchor di tengah peta, sedikit ABOVE foliage canopy supaya
// banner gak clipping ke leaves.
const BANNER_POHON_ANCHOR = [0, 4.0, 0]; // di atas Pohon canopy (foliage max ~3.2)
const BANNER_HEX_LOWER = [
  [9, 2.8, 0],       // E (pole)
  [4.5, 2.8, 7.8],   // SE (pole)
  [-4.5, 2.8, 7.8],  // SW (pole)
  [-9, 2.8, 0],      // W (pole)
  [-4.5, 2.8, -7.8], // NW (pole)
  [4.5, 2.8, -7.8],  // NE (pole)
];
const BANNER_STRINGS = [
  { from: BANNER_POHON_ANCHOR, to: BANNER_HEX_LOWER[0], colorIdx: 0 }, // Pohon → E
  { from: BANNER_POHON_ANCHOR, to: BANNER_HEX_LOWER[1], colorIdx: 1 }, // Pohon → SE
  { from: BANNER_POHON_ANCHOR, to: BANNER_HEX_LOWER[2], colorIdx: 2 }, // Pohon → SW
  { from: BANNER_POHON_ANCHOR, to: BANNER_HEX_LOWER[3], colorIdx: 0 }, // Pohon → W
  { from: BANNER_POHON_ANCHOR, to: BANNER_HEX_LOWER[4], colorIdx: 1 }, // Pohon → NW
  { from: BANNER_POHON_ANCHOR, to: BANNER_HEX_LOWER[5], colorIdx: 2 }, // Pohon → NE
];

const BANNER_COLORS = ['#c84838', '#e88848', '#f8d068'];

// Bendera segitiga: sisi atas menempel di tali, ujung menunjuk ke bawah.
// Dibuat sekali dan dipakai semua bendera (R3F tidak men-dispose
// geometri yang diberikan lewat prop).
const PENNANT_W = 0.1;
const PENNANT_H = 0.14;
const PENNANT_GEO = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-PENNANT_W / 2, 0, 0, PENNANT_W / 2, 0, 0, 0, -PENNANT_H, 0], 3),
  );
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.computeBoundingSphere();
  return g;
})();
const ROPE_MAT_PROPS = { color: '#5a4030', roughness: 0.95 };

// Satu bendera: grup menghadap arah tali (sumbu X lokal = tali), mesh
// di dalamnya berkibar memutar di sepanjang tali.
const Pennant = ({ pos, yaw, color, phase }) => {
  const meshRef = useRef();
  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    // Wind gust sync — sama formula sebagai lanterns/tanzaku/kohaku
    const gustMul = 1 + Math.max(0, Math.sin((t / 9) * Math.PI * 2)) * 1.2;
    meshRef.current.rotation.x = 0.22 * gustMul * Math.sin(t * 1.4 + phase);
    meshRef.current.rotation.z = 0.05 * gustMul * Math.sin(t * 0.9 + phase * 1.3);
  });
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <mesh ref={meshRef} geometry={PENNANT_GEO}>
        <meshStandardMaterial
          color={color}
          side={THREE.DoubleSide}
          roughness={0.85}
          emissive={color}
          // Kain tipis tembus cahaya: dilihat dari bawah melawan langit,
          // bendera tetap berwarna (dulu 0,12, jadi segitiga gelap).
          emissiveIntensity={0.3}
        />
      </mesh>
    </group>
  );
};

// Tali umbul-umbul melengkung (catenary) dari pohon ke tiang. Dulu tali
// berupa kotak lurus ("kayak tongkat nancep di tiang") lalu dihapus,
// sehingga di tinggi mata bendera terlihat melayang di langit. Tabung
// tipis yang melengkung mengikuti titik-titik bendera menyelesaikan
// keduanya.
const ropeY = (from, to, t) => from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * 0.15;

const BannerString = ({ from, to, colorIdx, stringIdx, noRope = false }) => {
  const segments = 7;
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const yaw = Math.atan2(-dz, dx);
  const rope = React.useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      pts.push(new THREE.Vector3(from[0] + dx * t, ropeY(from, to, t), from[2] + dz * t));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.006, 4, false);
  }, [from, to, dx, dz]);
  React.useEffect(() => () => rope.dispose(), [rope]);

  const items = [];
  for (let i = 0; i < segments; i++) {
    const t = (i + 0.5) / segments;
    items.push(
      <Pennant
        key={`pen-${stringIdx}-${i}`}
        pos={[from[0] + dx * t, ropeY(from, to, t) - 0.004, from[2] + dz * t]}
        yaw={yaw}
        color={BANNER_COLORS[(colorIdx + i) % 3]}
        phase={stringIdx * 7 + i}
      />,
    );
  }
  return (
    <>
      {!noRope && (
        <mesh geometry={rope}>
          <meshStandardMaterial {...ROPE_MAT_PROPS} />
        </mesh>
      )}
      {items}
    </>
  );
};

const HangingBanners = ({ count }) => {
  // Tali terpilin versi Blender (peta-jalan: TaliUmbul) menggantikan tabung tali.
  const rope = useBakedPiece('TaliUmbul');
  if (count < FESTIVAL_PREP) return null;
  return (
    <>
      {rope && <BakedPiece name="TaliUmbul" />}
      {BANNER_STRINGS.map((s, i) => (
        <BannerString key={`bstr-${i}`} {...s} stringIdx={i} noRope={!!rope} />
      ))}
    </>
  );
};

// Wreath petal drop — small petals occasionally fall dari wreath
// (flower drop natural feel). 6 petals total cycling, fall dari
// wreath center [0, 2.4, 8.4] ke ground.
const WREATH_PETAL_COLORS = ['#f4a8c0', '#f4d088', '#f8c8a0'];
const WREATH_PETAL_COUNT = 6;
const WreathPetal = ({ idx }) => {
  const meshRef = useRef();
  const matRef = useRef();
  const color = WREATH_PETAL_COLORS[idx % WREATH_PETAL_COLORS.length];
  const cycleLen = 5 + (idx % 4); // 5-8s per petal
  // Deterministic start offset around wreath rim (radius 0.55 around
  // center 0, 2.4, 8.4)
  const startAngle = (idx / WREATH_PETAL_COUNT) * Math.PI * 2;
  const startX = Math.cos(startAngle) * 0.5;
  const startY = 2.4 + Math.sin(startAngle) * 0.4;
  useFrame((state) => {
    if (!meshRef.current || !matRef.current) return;
    const t = state.clock.elapsedTime;
    const cycle = ((t + idx * 1.3) / cycleLen) % 1;
    // Y falls from startY → 0.2 over cycle
    const y = startY - cycle * (startY - 0.2);
    // Drift X+Z gentle (petal floats down)
    meshRef.current.position.x = startX + 0.3 * Math.sin(t * 0.7 + idx);
    meshRef.current.position.y = y;
    meshRef.current.position.z = 8.4 + 0.2 * Math.cos(t * 0.5 + idx);
    // Tumble
    meshRef.current.rotation.z = t * 1.2 + idx;
    meshRef.current.rotation.x = Math.sin(t * 0.9 + idx) * 0.4;
    // Fade in/out — peak mid-cycle
    matRef.current.opacity = Math.sin(cycle * Math.PI) * 0.75;
  });
  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[0.08, 0.1]} />
      <meshStandardMaterial
        ref={matRef}
        color={color}
        side={THREE.DoubleSide}
        transparent
        opacity={0}
        roughness={0.85}
        emissive={color}
        emissiveIntensity={0.15}
      />
    </mesh>
  );
};

// ── Gerbang Wreath ───────────────────────────────────────────────────
// Circular floral wreath di Gerbang [0, 0, 8] entrance, vertikal facing
// south (welcome arch decoration). 12 small flower spheres + 12 leaf
// spheres rotate-able subtle. Plus 6 petals drifting down dari wreath.
const GerbangWreath = ({ count }) => {
  const groupRef = useRef();
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    // Subtle rotation — slow oscillation
    groupRef.current.rotation.z = 0.04 * Math.sin(t * 0.4);
  });
  if (count < FESTIVAL_PREP) return null;
  const ringRadius = 0.55;
  const flowerCount = 12;
  return (
    <group ref={groupRef} position={[0, 2.4, 8.4]} rotation={[0, 0, 0]}>
      <BakedPiece name="Karangan">
      {/* Ring base — thin torus-like (cylinder ring) */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[ringRadius, 0.04, 6, 24]} />
        <meshStandardMaterial color="#3a5a2a" roughness={0.95} />
      </mesh>
      {/* 12 flower spheres around ring */}
      {Array.from({ length: flowerCount }).map((_, i) => {
        const angle = (i / flowerCount) * Math.PI * 2;
        const x = Math.cos(angle) * ringRadius;
        const y = Math.sin(angle) * ringRadius;
        const colorIdx = i % 3;
        const color =
          colorIdx === 0 ? '#f4a8c0' : colorIdx === 1 ? '#f4d088' : '#f8c8a0';
        return (
          <mesh key={`fl-${i}`} position={[x, y, 0]}>
            <sphereGeometry args={[0.08, 8, 6]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.25}
              roughness={0.7}
              toneMapped={false}
            />
          </mesh>
        );
      })}
      {/* Leaf accents — interleaved between flowers, smaller green */}
      {Array.from({ length: flowerCount }).map((_, i) => {
        const angle = ((i + 0.5) / flowerCount) * Math.PI * 2;
        const x = Math.cos(angle) * ringRadius;
        const y = Math.sin(angle) * ringRadius;
        return (
          <mesh
            key={`lf-${i}`}
            position={[x, y, 0.02]}
            rotation={[0, 0, angle]}
          >
            <sphereGeometry args={[0.05, 6, 5]} />
            <meshStandardMaterial color="#5a8a3a" roughness={0.85} />
          </mesh>
        );
      })}
      {/* Ribbon tails 2 strands hanging dari bottom */}
      {[-0.1, 0.1].map((dx, i) => (
        <mesh
          key={`rib-${i}`}
          position={[dx, -ringRadius - 0.15, 0]}
          rotation={[0, 0, dx > 0 ? -0.1 : 0.1]}
        >
          <planeGeometry args={[0.06, 0.3]} />
          <meshStandardMaterial
            color={i === 0 ? '#c84838' : '#f4d088'}
            side={THREE.DoubleSide}
            roughness={0.8}
          />
        </mesh>
      ))}
      </BakedPiece>
      {/* Petal drop — 6 petals drifting down dari wreath rim. Lifecycle
          5-8s per petal, staggered phase. Petal animation di luar
          groupRef (gak ikut wreath rotation) supaya fall straight ke
          ground bukan ikut tilted. */}
      {Array.from({ length: WREATH_PETAL_COUNT }).map((_, i) => (
        <WreathPetal key={`wpetal-${i}`} idx={i} />
      ))}
    </group>
  );
};

// ── Plaza Dance Rings ────────────────────────────────────────────────
// 2 concentric glowing rings di plaza sekitar Air Mancur [-3, 0, 3.5],
// kasih kerasa dance circle area. Pulse + subtle rotation. Visible
// festival peak (9000+).
const PlazaDanceRings = ({ count }) => {
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const pulse = 0.55 + Math.sin(t * 0.6) * 0.15;
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.04;
      ring1Ref.current.material.opacity = pulse;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * 0.03;
      ring2Ref.current.material.opacity = pulse * 0.7;
    }
  });
  if (count < FESTIVAL_PEAK) return null;
  // Plaza center antara Air Mancur [-3, 0, 3.5] & Aula [5, 0, -5]
  // — pilih spot di [1, 0, 2] (open plaza area, safe dari landmark)
  return (
    <group position={[1, 0.02, 2]}>
      {/* Outer ring — wider, slower spin */}
      <mesh ref={ring1Ref} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.3, 1.55, 48]} />
        <meshBasicMaterial
          color="#f4d088"
          transparent
          opacity={0.55}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* Inner ring — counter-rotate */}
      <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[0.85, 1.05, 40]} />
        <meshBasicMaterial
          color="#f8b878"
          transparent
          opacity={0.4}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* Subtle pattern dots di ring — 8 small dots di outer ring */}
      {Array.from({ length: 8 }).map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        const x = Math.cos(angle) * 1.42;
        const z = Math.sin(angle) * 1.42;
        return (
          <mesh key={`dot-${i}`} position={[x, 0.015, z]}>
            <sphereGeometry args={[0.04, 6, 5]} />
            <meshBasicMaterial color="#fff0c8" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ── Fireworks Bursts ─────────────────────────────────────────────────
// 5 firework di sky tinggi (Y 8-12), staggered delays supaya gak
// barengan. Lifecycle per burst: 0.3s rise → 2.2s burst expand+fade
// → ~11s dormant. Cycle 14s, recycle. Visible festival peak (9000+).
const FIREWORK_DEFS = [
  { pos: [-6, 9, -4], delay: 0, color: '#f44878' },    // pink
  { pos: [6, 10, -2], delay: 3.2, color: '#f4d088' },  // gold
  { pos: [-3, 11, 4], delay: 5.7, color: '#88c8f4' },  // blue
  { pos: [4, 8, 6], delay: 8.4, color: '#f48848' },    // orange
  { pos: [0, 12, -7], delay: 11.1, color: '#f4a8c0' }, // rose
];
const FIREWORK_CYCLE = 14;
const FIREWORK_PARTICLES = 16;

const FireworkBurst = ({ pos, color, delay }) => {
  const groupRef = useRef();
  const particleRefs = useRef([]);
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = (state.clock.elapsedTime + delay) % FIREWORK_CYCLE;
    if (t < 0.3) {
      // Rise phase — single particle visible at center, rising up
      const rise = t / 0.3;
      groupRef.current.position.set(pos[0], pos[1] - 2 + rise * 2, pos[2]);
      particleRefs.current.forEach((m, i) => {
        if (!m) return;
        m.position.set(0, 0, 0);
        m.material.opacity = i === 0 ? 0.85 : 0;
      });
    } else if (t < 2.5) {
      // Burst phase — expand particles outward + fade
      const burstT = (t - 0.3) / 2.2;
      const radius = burstT * 1.3;
      const fade = 1 - burstT;
      groupRef.current.position.set(pos[0], pos[1], pos[2]);
      particleRefs.current.forEach((m, i) => {
        if (!m) return;
        const angle = (i / FIREWORK_PARTICLES) * Math.PI * 2;
        const elevAngle = ((i % 4) - 1.5) * 0.5;
        m.position.x = Math.cos(angle) * radius * Math.cos(elevAngle);
        m.position.y = Math.sin(elevAngle) * radius - burstT * 0.5; // gravity droop
        m.position.z = Math.sin(angle) * radius * Math.cos(elevAngle);
        m.material.opacity = fade * 0.9;
      });
    } else {
      // Dormant — invisible
      particleRefs.current.forEach((m) => {
        if (m) m.material.opacity = 0;
      });
    }
  });
  return (
    <group ref={groupRef} position={pos}>
      {Array.from({ length: FIREWORK_PARTICLES }).map((_, i) => (
        <mesh
          key={`fw-${i}`}
          ref={(m) => {
            particleRefs.current[i] = m;
          }}
        >
          <sphereGeometry args={[0.08, 6, 5]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};

const FireworksBursts = ({ count }) => {
  if (count < FESTIVAL_PEAK) return null;
  return (
    <>
      {FIREWORK_DEFS.map((fw, i) => (
        <FireworkBurst key={`burst-${i}`} {...fw} />
      ))}
    </>
  );
};

// ── Confetti Drift ───────────────────────────────────────────────────
// Ambient confetti pieces tersebar di sky, drift turun pelan dgn sway
// + spin. Recycle per 12-16s cycle (per-idx variation). Festival peak
// (9000+). Plane geometry kecil DoubleSide, 6 warna alternasi.
const CONFETTI_COLORS = ['#f44878', '#f4d088', '#88c8f4', '#f48848', '#a8e8a0', '#f4a8c0'];
const CONFETTI_COUNT_DESKTOP = 30;
const CONFETTI_COUNT_MOBILE = 18;

const ConfettiPiece = ({ idx }) => {
  const meshRef = useRef();
  // Deterministic seeded position — stable across reload
  const sx = (((idx * 1234567) % 1009) / 1009 - 0.5) * 14;
  const sz = (((idx * 7654321) % 1013) / 1013 - 0.5) * 14;
  const color = CONFETTI_COLORS[idx % CONFETTI_COLORS.length];
  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    const cycle = 12 + (idx % 5); // 12-16s
    const cycleT = ((t + idx * 0.5) / cycle) % 1;
    const y = 8 - cycleT * 7.5; // 8 → 0.5
    meshRef.current.position.x = sx + 0.6 * Math.sin(t * 0.6 + idx);
    meshRef.current.position.y = y;
    meshRef.current.position.z = sz + 0.5 * Math.cos(t * 0.5 + idx);
    meshRef.current.rotation.z = t * 2 + idx;
    meshRef.current.rotation.x = t * 1.5 + idx * 0.3;
    // Fade peak di tengah cycle
    meshRef.current.material.opacity = Math.sin(cycleT * Math.PI) * 0.85;
  });
  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[0.06, 0.1]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0}
        side={THREE.DoubleSide}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
};

const ConfettiDrift = ({ count, isMobile }) => {
  // Di tinggi mata konfeti yang terus turun terbaca sebagai hujan kotak
  // warna di depan mata; umbul-umbul dan lampion sudah cukup meriah.
  const walking = React.useContext(PetaWalkContext);
  if (count < FESTIVAL_PEAK || walking) return null;
  const total = isMobile ? CONFETTI_COUNT_MOBILE : CONFETTI_COUNT_DESKTOP;
  return (
    <>
      {Array.from({ length: total }).map((_, i) => (
        <ConfettiPiece key={`conf-${i}`} idx={i} />
      ))}
    </>
  );
};

// ── Main Export ──────────────────────────────────────────────────────
const FestivalDecorations = ({ count = 0, loaded = false, isMobile = false }) => {
  if (!loaded) return null;
  return (
    <>
      <HangingBanners count={count} />
      <GerbangWreath count={count} />
      {/* PlazaDanceRings (2 concentric glowing rings di plaza) di-disable
          per user feedback — "circle berlapis lapis untuk landmark"
          ngeganggu pas festival udah jalan. Component definition tetep
          di file kalau-kalau mau re-enable. */}
      <FireworksBursts count={count} />
      <ConfettiDrift count={count} isMobile={isMobile} />
    </>
  );
};

export default FestivalDecorations;
