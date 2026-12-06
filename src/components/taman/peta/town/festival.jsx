/**
 * Peta — Festival dan tanda harapan: lampion, omikuji, lonceng angin, hammock, monumen, ledakan tonggak, gema harapan.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { MAP_THRESHOLDS } from '../constants';
import { BakedPiece, useBakedPiece } from '../../kit/BakedProps';
import { ApricotPetals } from '../backdrop/life';
import { KOTA_OCCLUDER } from '../linimasa/occluder';

// Plakat tidak tembus dinding Stasiun Kota (label HTML selalu di atas kanvas).
const HTML_OCCLUDERS = [KOTA_OCCLUDER];

// Moon — disc kecil glow lembut di sudut atas peta. Bukan light source
// asli (cuma visual), light asli udah dari directionalLight existing.
// HopeEcho — counter-narrative tipis di peta level, echo dari gersang
// HopeSignals. 2 tier scaled ke peta thresholds:
//   T0 (always loaded): PetaSprout — 1 tunas hijau tunggal dekat
//     CenterTree, seed of hope diam2 di hub.
//   T1 (count >= 4000 / r1Restore): PetaBloom — 1 bunga colorful kecil
//     dekat lorong stones, "kehidupan mulai balik sejak r1 restored".
// Peta gak butuh 4 tier seperti gersang krn threshold meta-level
// beda — 6000+ peta sendiri transition state lewat telagaState.
const PetaSprout = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.06, 0]}>
      <townBoxGeometry args={[0.018, 0.12, 0.018]} />
      <meshStandardMaterial color="#4a7a3a" roughness={0.85} />
    </mesh>
    <mesh position={[0.025, 0.085, 0]} rotation={[0, 0, -0.5]}>
      <townBoxGeometry args={[0.05, 0.012, 0.035]} />
      <meshStandardMaterial color="#5a8a3e" roughness={0.85} />
    </mesh>
    <mesh position={[-0.025, 0.11, 0]} rotation={[0, 0, 0.5]}>
      <townBoxGeometry args={[0.04, 0.012, 0.03]} />
      <meshStandardMaterial color="#5a8a3e" roughness={0.85} />
    </mesh>
  </group>
);
const PetaBloom = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.1, 0]}>
      <townBoxGeometry args={[0.02, 0.2, 0.02]} />
      <meshStandardMaterial color="#5a7a3a" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.22, 0]}>
      <sphereGeometry args={[0.035, 8, 6]} />
      <meshStandardMaterial
        color="#d48028"
        roughness={0.7}
        emissive="#3a1804"
        emissiveIntensity={0.3}
      />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => {
      const angle = (i / 5) * Math.PI * 2;
      return (
        <mesh
          key={`peta-petal-${i}`}
          position={[Math.cos(angle) * 0.05, 0.22, Math.sin(angle) * 0.05]}
          rotation={[0, -angle, 0.15]}
        >
          <townBoxGeometry args={[0.05, 0.012, 0.035]} />
          <meshStandardMaterial color="#f4b048" roughness={0.7} />
        </mesh>
      );
    })}
  </group>
);

// FestivalLanterns (m8, count >= 8000) — string of small paper lanterns
// hung between trees + houses. Festival celebration prep. Lit warm
// emissive, flicker via useFrame.
// Hexagonal perimeter canopy — 6 string connecting 6 edge points di
// sekitar plaza dalam loop tertutup, semua at Y=4.5 (atas Pohon
// canopy ~3.2 max Y supaya clear gak clipping). Sebelumnya radial dari
// single HUB jadi knotted mess di tengah; sekarang perimeter loop
// kerasa kayak "kanopi cincin" overhead, lebih clean reading. Sagging
// curve di tengah tiap segment via useFrame render udah handle natural
// droop. Lantern count per segment proportional ke length.
const FESTIVAL_HEX_POINTS = [
  [9, 4.5, 0],       // E
  [4.5, 4.5, 7.8],   // SE
  [-4.5, 4.5, 7.8],  // SW
  [-9, 4.5, 0],      // W
  [-4.5, 4.5, -7.8], // NW
  [4.5, 4.5, -7.8],  // NE
];
const FESTIVAL_LANTERN_STRINGS = [
  { from: FESTIVAL_HEX_POINTS[0], to: FESTIVAL_HEX_POINTS[1], count: 7 }, // E → SE
  { from: FESTIVAL_HEX_POINTS[1], to: FESTIVAL_HEX_POINTS[2], count: 8 }, // SE → SW
  { from: FESTIVAL_HEX_POINTS[2], to: FESTIVAL_HEX_POINTS[3], count: 7 }, // SW → W
  { from: FESTIVAL_HEX_POINTS[3], to: FESTIVAL_HEX_POINTS[4], count: 7 }, // W → NW
  { from: FESTIVAL_HEX_POINTS[4], to: FESTIVAL_HEX_POINTS[5], count: 8 }, // NW → NE
  { from: FESTIVAL_HEX_POINTS[5], to: FESTIVAL_HEX_POINTS[0], count: 7 }, // NE → E
];

// FestivalLanternPoles — 6 wooden anchor post di setiap hex point,
// vertical dari ground (Y=0) ke Y=4.5 (level string attach). Tanpa
// pole, strings keliatan melayang gak ada support. Sekarang ada
// physical anchor jelas. Material: wood post + dark rope wrap near
// top + stone base footing + cone finial cap. Visible same threshold
// dgn FestivalLanterns (festivalPrep 8000).
export const FestivalLanternPoles = ({ count }) => {
  if (count < MAP_THRESHOLDS.festivalPrep) return null;
  return (
    <>
      {FESTIVAL_HEX_POINTS.map((p, i) => (
        <group key={`pole-${i}`} position={[p[0], 0, p[2]]} rotation={[0, i * 1.1, 0]}>
          <BakedPiece name="TiangLentera">
          {/* Stone base footing — wider, kerasa anchored */}
          <mesh position={[0, 0.06, 0]}>
            <townCylinderGeometry args={[0.18, 0.22, 0.12, 8]} />
            <meshStandardMaterial color="#5a5e6a" roughness={1} />
          </mesh>
          {/* Main vertical post — taper ringan dari base ke top.
              Total height 4.5 (matches hex Y); position center
              Y = 4.5/2 = 2.25. */}
          <mesh position={[0, 2.31, 0]}>
            <townCylinderGeometry args={[0.07, 0.1, 4.5, 6]} />
            <meshStandardMaterial color="#5a3818" roughness={0.95} />
          </mesh>
          {/* Rope wrap near top — dark band kayak ikatan tali */}
          <mesh position={[0, 4.36, 0]}>
            <townCylinderGeometry args={[0.085, 0.085, 0.08, 8]} />
            <meshStandardMaterial color="#2a1810" roughness={0.95} />
          </mesh>
          {/* Finial cap — small cone di puncak post */}
          <mesh position={[0, 4.58, 0]}>
            <coneGeometry args={[0.1, 0.14, 5]} />
            <meshStandardMaterial color="#3a2418" roughness={0.95} />
          </mesh>
          </BakedPiece>
        </group>
      ))}
    </>
  );
};

export const FestivalLanterns = ({ count }) => {
  const matRefs = useRef([]);
  const groupRefs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Wind gust pulse — periodic stronger sway every ~9s (1/9 = 0.111Hz).
    // Smooth sine bell curve (max di t mod 9 = 4.5s). Gust multiplier
    // 1.0 baseline → 2.2x amplitude di puncak gust = natural windy feel.
    const gustPhase = (t / 9) * Math.PI * 2;
    const gustBell = Math.max(0, Math.sin(gustPhase));
    const gustMul = 1 + gustBell * 1.2; // 1.0 base, 2.2x peak
    for (let i = 0; i < matRefs.current.length; i += 1) {
      const m = matRefs.current[i];
      if (m) {
        m.emissiveIntensity = 0.65 + Math.sin(t * 0.7 + i * 0.4) * 0.15;
      }
      // Lampion sway — gentle pendulum, amplitude di-modulate dengan
      // gustMul supaya occasional wind gust kasih wave stronger sway.
      const g = groupRefs.current[i];
      if (g) {
        g.rotation.z = 0.12 * gustMul * Math.sin(t * 1.1 + i * 0.45);
        g.rotation.x = 0.08 * gustMul * Math.sin(t * 0.9 + i * 0.7);
      }
    }
  });
  if (count < MAP_THRESHOLDS.festivalPrep) return null;
  let idx = 0;
  return (
    <>
      {FESTIVAL_LANTERN_STRINGS.map((str, strIdx) => {
        const lanterns = [];
        for (let i = 0; i < str.count; i += 1) {
          const t = (i + 1) / (str.count + 1);
          const x = str.from[0] + (str.to[0] - str.from[0]) * t;
          // Slight sag droop di tengah string
          const sagY =
            str.from[1] +
            (str.to[1] - str.from[1]) * t -
            Math.sin(t * Math.PI) * 0.15;
          const z = str.from[2] + (str.to[2] - str.from[2]) * t;
          const refIdx = idx;
          idx += 1;
          // Alternate colors red/orange/cream
          const colorIdx = (strIdx + i) % 3;
          const color =
            colorIdx === 0 ? '#f4d8a0' : colorIdx === 1 ? '#f4a868' : '#e88848';
          lanterns.push(
            <group
              key={`fest-l-${strIdx}-${i}`}
              position={[x, sagY, z]}
              ref={(g) => {
                groupRefs.current[refIdx] = g;
              }}
            >
              {/* Small paper lantern body */}
              <mesh>
                <sphereGeometry args={[0.08, 8, 6]} />
                <meshStandardMaterial
                  ref={(m) => {
                    matRefs.current[refIdx] = m;
                  }}
                  color={color}
                  emissive={color}
                  emissiveIntensity={0.65}
                  roughness={0.6}
                  transparent
                  opacity={0.9}
                  toneMapped={false}
                />
              </mesh>
              {/* Top cap */}
              <mesh position={[0, 0.085, 0]}>
                <townCylinderGeometry args={[0.025, 0.035, 0.025, 6]} />
                <meshStandardMaterial color="#3a2418" roughness={0.9} />
              </mesh>
              {/* Under-glow disc — soft warm light cast below lantern,
                  feel kayak ada cahaya spill ke arah ground. Radius
                  matches lantern body emissive falloff. */}
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.12, 0]}
              >
                <circleGeometry args={[0.22, 12]} />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={0.18}
                  toneMapped={false}
                  depthWrite={false}
                />
              </mesh>
            </group>,
          );
        }
        // String wire (subtle dark line)
        const midX = (str.from[0] + str.to[0]) / 2;
        const midZ = (str.from[2] + str.to[2]) / 2;
        const length = Math.hypot(str.to[0] - str.from[0], str.to[2] - str.from[2]);
        const angle = Math.atan2(str.to[2] - str.from[2], str.to[0] - str.from[0]);
        lanterns.push(
          <mesh
            key={`fest-wire-${strIdx}`}
            position={[midX, str.from[1] - 0.08, midZ]}
            rotation={[0, -angle, 0]}
          >
            <townBoxGeometry args={[length, 0.008, 0.008]} />
            {/* Revamp: tali cokelat hangat, bukan hitam pekat. */}
            <meshStandardMaterial color="#5a4030" roughness={0.95} />
          </mesh>,
        );
        return <React.Fragment key={`str-${strIdx}`}>{lanterns}</React.Fragment>;
      })}
    </>
  );
};

// FestivalPetals (m9, count >= 9000) — dense apricot petals falling
// dari sky, festive peak. Mirror ApricotPetals existing tapi denser
// + slightly different fall pattern (lebih banyak swirl).
// Post-legacy (count > 10000): density terus naik proportional ke
// postLegacyProgress — kota beyond legacy bloom-nya makin pekat.
export const FestivalPetals = ({ count, isMobile = false }) => {
  if (count < MAP_THRESHOLDS.festivalPeak) return null;
  const postLegacy = Math.max(
    0,
    Math.min(1, (count - MAP_THRESHOLDS.legacy) / 10000),
  );
  // Revamp: dipangkas (dulu 30/60, ×2 setelah legacy = 120 kelopak di
  // desktop) supaya peta tetap terbaca; tetap naik setelah legacy.
  const baseMobile = 18;
  const baseDesktop = 36;
  const total = isMobile
    ? baseMobile + Math.floor(postLegacy * baseMobile)
    : baseDesktop + Math.floor(postLegacy * baseDesktop);
  return <ApricotPetals count={total} />;
};

// LegacyMonument (m10, count >= 10000) — stone monument di safe spot,
// commemorating "kota ikonik permanen". Pedestal + obelisk + golden
// finial + plaque. Visible saat user push ke 10k.
export const LegacyMonument = ({ count }) => {
  const auraRef = useRef();
  // Obelisk Blender bermuka rata menghadap +z: plakat menempel di muka itu.
  const plaqueZ = useBakedPiece('Monumen') ? 0.165 : 0.23;
  // Visitor name dari localStorage — read once at mount (impure-call
  // safe via useState initializer). Re-render natural saat component
  // remount; live sync ke storage event di-skip untuk simplisitas.
  const [visitorName, setVisitorName] = useState(() => {
    try {
      return localStorage.getItem('armeniaca-visitor-name') || 'Pengunjung';
    } catch {
      return 'Pengunjung';
    }
  });
  // Listen storage event — kalau user set tanda tangan dari Arme
  // drawer (di tab yang sama), refresh nama plaque.
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'armeniaca-visitor-name') {
        setVisitorName(e.newValue || 'Pengunjung');
      }
    };
    window.addEventListener('storage', handler);
    // Same-tab updates gak fire storage event — pasang custom listener
    // juga via custom event yang di-dispatch dari Arme drawer.
    const customHandler = () => {
      try {
        setVisitorName(localStorage.getItem('armeniaca-visitor-name') || 'Pengunjung');
      } catch {
        /* noop */
      }
    };
    window.addEventListener('armeniaca-visitor-name-changed', customHandler);
    return () => {
      window.removeEventListener('storage', handler);
      window.removeEventListener('armeniaca-visitor-name-changed', customHandler);
    };
  }, []);
  useFrame((state) => {
    if (!auraRef.current) return;
    const t = state.clock.elapsedTime;
    auraRef.current.material.opacity = 0.4 + Math.sin(t * 0.4) * 0.15;
    auraRef.current.scale.setScalar(1 + Math.sin(t * 0.3) * 0.05);
  });
  if (count < MAP_THRESHOLDS.legacy) return null;
  // Safe position — south, beyond Gerbang area, clear of all landmarks
  return (
    <group position={[-3, 0, 11]} rotation={[0, 0.4, 0]}>
      {/* Glow aura — pulsing ring di base */}
      <mesh ref={auraRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[1.2, 1.8, 32]} />
        <meshBasicMaterial
          color="#f4d8a0"
          transparent
          opacity={0.4}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <BakedPiece name="Monumen">
      {/* Pedestal base — 3 tier stacked */}
      <mesh position={[0, 0.15, 0]}>
        <townBoxGeometry args={[1.4, 0.3, 1.4]} />
        <meshStandardMaterial color="#8a7858" roughness={1} />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <townBoxGeometry args={[1.2, 0.2, 1.2]} />
        <meshStandardMaterial color="#a89878" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <townBoxGeometry args={[1, 0.1, 1]} />
        <meshStandardMaterial color="#c8b898" roughness={0.85} />
      </mesh>
      {/* Obelisk — tapered pillar */}
      <mesh position={[0, 1.5, 0]}>
        <townCylinderGeometry args={[0.1, 0.22, 1.8, 4]} />
        <meshStandardMaterial
          color="#d8c8a8"
          emissive="#a87830"
          emissiveIntensity={0.12}
          roughness={0.75}
        />
      </mesh>
      </BakedPiece>
      {/* Plaque — front of obelisk, dark metal back */}
      <mesh position={[0, 1, plaqueZ]}>
        <planeGeometry args={[0.32, 0.5]} />
        <meshStandardMaterial
          color="#3a2418"
          emissive="#1a0e08"
          emissiveIntensity={0.2}
          roughness={0.85}
        />
      </mesh>
      {/* Personal plaque text — render via drei Html. Visitor name dari
          localStorage `armeniaca-visitor-name` (default "Pengunjung");
          count formatted comma-separated. Soft glow via text-shadow
          biar match emissive feel monument. */}
      <Html
        position={[0, 1, plaqueZ + 0.01]}
        center
        distanceFactor={6}
        occlude={HTML_OCCLUDERS}
        transform
      >
        <div
          style={{
            width: 110,
            height: 170,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 4,
            color: '#d4a848',
            fontFamily: '"Fraunces Variable", serif',
            textShadow: '0 0 6px rgba(212, 168, 72, 0.5)',
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          <div style={{ fontSize: 8, letterSpacing: '0.25em', opacity: 0.7 }}>
            TANDA
          </div>
          <div style={{ fontSize: 11, fontStyle: 'italic', textAlign: 'center', lineHeight: 1.2 }}>
            {visitorName}
          </div>
          <div style={{ width: 30, height: 1, background: '#d4a848', opacity: 0.6, margin: '2px 0' }} />
          <div style={{ fontSize: 10, fontWeight: 600 }}>
            {count.toLocaleString('id-ID')}
          </div>
          <div style={{ fontSize: 7, letterSpacing: '0.2em', opacity: 0.6 }}>
            KEBAIKAN
          </div>
        </div>
      </Html>
      {/* Golden finial sphere di puncak obelisk */}
      <mesh position={[0, 2.5, 0]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial
          color="#f4d8a0"
          emissive="#f4c478"
          emissiveIntensity={0.7}
          roughness={0.4}
          metalness={0.6}
          toneMapped={false}
        />
      </mesh>
      {/* Point light dari finial */}
      <pointLight
        position={[0, 2.5, 0]}
        color="#f4d8a0"
        intensity={0.8}
        distance={6}
        decay={2}
      />
    </group>
  );
};

// MilestoneBurst — celebration particle burst saat crossing milestone
// during user session. 14 emissive specks fly out radially dari center
// pohon + arc upward + fade dlm 1.8s. Visible feedback "tier baru
// terbuka" buat user yang siram pohon dan crosses threshold.
// Page load past threshold gak trigger (cuma runtime crossings).
export const MilestoneBurst = ({ count, loaded }) => {
  const PARTICLE_COUNT = 14;
  const DURATION = 1.8;
  const MAX_RADIUS = 5;
  const particleRefs = useRef([]);
  const burstStartRef = useRef(null);
  const prevCountRef = useRef(null);
  const shouldStartRef = useRef(false);

  useEffect(() => {
    if (!loaded) return;
    if (prevCountRef.current === null) {
      prevCountRef.current = count;
      return;
    }
    const prev = prevCountRef.current;
    const thresholds = [
      MAP_THRESHOLDS.r4Unlock,
      MAP_THRESHOLDS.r1Restore,
      MAP_THRESHOLDS.r4Restore,
      MAP_THRESHOLDS.r3Restore,
      MAP_THRESHOLDS.r5Restore,
      MAP_THRESHOLDS.fullRestore,
    ];
    const crossed = thresholds.some((th) => prev < th && count >= th);
    if (crossed) {
      shouldStartRef.current = true;
    }
    prevCountRef.current = count;
  }, [count, loaded]);

  useFrame((state) => {
    // Pickup pending trigger di useFrame (clock time akurat di sini)
    if (shouldStartRef.current && !burstStartRef.current) {
      burstStartRef.current = state.clock.elapsedTime;
      shouldStartRef.current = false;
    }
    if (!burstStartRef.current) {
      // Idle — hide all particles
      for (let i = 0; i < particleRefs.current.length; i += 1) {
        const m = particleRefs.current[i];
        if (m) m.scale.setScalar(0);
      }
      return;
    }
    const elapsed = state.clock.elapsedTime - burstStartRef.current;
    if (elapsed > DURATION) {
      burstStartRef.current = null;
      return;
    }
    const t = elapsed / DURATION;
    // Outward easing — ease-out so particles fly fast then slow
    const radial = 1 - Math.pow(1 - t, 2);
    // Vertical arc — sin curve up then back down
    const verticalArc = Math.sin(t * Math.PI);
    const fade = 1 - Math.pow(t, 3);
    for (let i = 0; i < particleRefs.current.length; i += 1) {
      const m = particleRefs.current[i];
      if (!m) continue;
      const angle = (i / PARTICLE_COUNT) * Math.PI * 2 + (i % 3) * 0.18;
      const variance = (i % 5) * 0.18 - 0.4;
      const radius = radial * MAX_RADIUS * (1 + variance * 0.15);
      m.position.x = Math.cos(angle) * radius;
      m.position.z = Math.sin(angle) * radius;
      m.position.y = 0.5 + verticalArc * (1.8 + variance * 0.4);
      m.scale.setScalar(fade * 0.35);
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <mesh
          key={`milestone-burst-${i}`}
          ref={(m) => {
            particleRefs.current[i] = m;
          }}
          scale={[0, 0, 0]}
        >
          <sphereGeometry args={[0.45, 8, 6]} />
          <meshBasicMaterial
            color={i % 3 === 0 ? '#f4d8a0' : i % 3 === 1 ? '#f8c4a0' : '#fff0d8'}
            transparent
            opacity={0.85}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};

// HopeEcho — kebaikan kecil tumbuh dari pohon: sprouts + blooms muncul
// progressively per milestone. Tied ke armeniacaCount thresholds yang
// sama dgn TierReveal system, kasih "kebaikan keluar dari pohon" beat
// pas user cross milestone.
export const HopeEcho = ({ count, loaded }) => {
  if (!loaded) return null;
  return (
    <>
      {/* Always: sprout dekat center tree base (peta unlock = ada hope) */}
      <PetaSprout pos={[0.4, 0, 0.6]} />
      {/* m3 — kota mulai inget: extra sprout di pohon area */}
      {count >= MAP_THRESHOLDS.r4Unlock && (
        <PetaSprout pos={[-0.5, 0, 0.4]} />
      )}
      {/* m4 — r1 restored: bloom pertama, "kehidupan balik" */}
      {count >= MAP_THRESHOLDS.r1Restore && (
        <PetaBloom pos={[1.4, 0, 3.5]} />
      )}
      {/* m5 — menara restored: extra sprout di sisi lorong */}
      {count >= MAP_THRESHOLDS.r4Restore && (
        <PetaSprout pos={[0.2, 0, -0.7]} />
      )}
      {/* m6 — telaga restored: bloom dekat telaga edge */}
      {count >= MAP_THRESHOLDS.r3Restore && (
        <PetaBloom pos={[-1.5, 0, 2.8]} />
      )}
      {/* m65 — panggung restored: bloom dekat panggung area */}
      {count >= MAP_THRESHOLDS.r5Restore && (
        <PetaBloom pos={[1.0, 0, -2.2]} />
      )}
      {/* m7 — fullRestore: cluster bloom final */}
      {count >= MAP_THRESHOLDS.fullRestore && (
        <>
          <PetaBloom pos={[-1.2, 0, -2.5]} />
          <PetaSprout pos={[2.0, 0, 1.5]} />
          <PetaSprout pos={[-2.2, 0, -0.5]} />
        </>
      )}
    </>
  );
};

// FloatingPaperLanterns — 4 paper lantern mengambang di permukaan air
// Telaga dgn warm emissive glow. Slow drift + vertical bob. Inspired
// shoryo nagashi (Japanese floating lantern ceremony). Reflection di
// air + cohesion sama toro lantern + StringLights.
const FLOATING_LANTERN_DEFS = [
  { basePos: [-6.5, 0.4, -1.0], hue: '#f4a060', driftSpeed: 0.08, phase: 0 },
  { basePos: [-7.2, 0.4, -0.4], hue: '#f8b070', driftSpeed: 0.06, phase: 1.2 },
  { basePos: [-7.5, 0.4, -1.5], hue: '#f0a058', driftSpeed: 0.05, phase: 2.4 },
  { basePos: [-6.8, 0.4, -1.8], hue: '#f4a868', driftSpeed: 0.07, phase: 3.6 },
];
export const FloatingPaperLanterns = () => {
  const refs = useRef([]);
  const paper = useBakedPiece('KertasApung');
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    FLOATING_LANTERN_DEFS.forEach((def, i) => {
      const ref = refs.current[i];
      if (!ref) return;
      ref.position.y = def.basePos[1] + Math.sin(t * 1.2 + def.phase) * 0.02;
      ref.position.x =
        def.basePos[0] + Math.sin(t * def.driftSpeed + def.phase) * 0.15;
      ref.position.z =
        def.basePos[2] + Math.cos(t * def.driftSpeed + def.phase) * 0.15;
      ref.rotation.y = t * def.driftSpeed * 0.5 + def.phase;
    });
  });
  return (
    <>
      {FLOATING_LANTERN_DEFS.map((def, i) => (
        <group
          key={`flantern-${i}`}
          ref={(r) => (refs.current[i] = r)}
          position={def.basePos}
        >
          {/* Wooden raft base + tudung (Blender: RakitLentera) */}
          <BakedPiece name="RakitLentera">
            <mesh position={[0, -0.05, 0]}>
              <townBoxGeometry args={[0.18, 0.04, 0.18]} />
              <meshStandardMaterial color="#6a4828" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <townBoxGeometry args={[0.16, 0.03, 0.16]} />
              <meshStandardMaterial color="#5a3818" roughness={0.9} />
            </mesh>
          </BakedPiece>
          {/* Paper body — translucent emissive (bentuk kertas Blender bila ada) */}
          <mesh position={paper ? undefined : [0, 0.07, 0]} geometry={paper?.geo}>
            {!paper && <townBoxGeometry args={[0.14, 0.18, 0.14]} />}
            <meshStandardMaterial
              color="#f8e0c0"
              emissive={def.hue}
              emissiveIntensity={0.7}
              roughness={0.6}
              transparent
              opacity={0.85}
              toneMapped={false}
              side={2}
            />
          </mesh>
        </group>
      ))}
    </>
  );
};

// OmikujiStrips — 6 paper prayer strips terikat di bamboo crossbar
// (2 vertical posts + horizontal cross). Tradisi Jepang fortune notes;
// complete sacred shrine micro-set (torii + jizo + omikuji).
const OMIKUJI_DEFS = Array.from({ length: 6 }, (_, i) => ({
  offsetX: -0.36 + i * 0.144,
  length: 0.28 + ((i * 13) % 4) * 0.04,
  phase: i * 0.7,
}));
export const OmikujiStrips = ({ pos = [-4.0, 0, 2.5], rot = -0.2, drawn = false }) => {
  const stripRefs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    OMIKUJI_DEFS.forEach((def, i) => {
      const ref = stripRefs.current[i];
      if (!ref) return;
      ref.rotation.z = Math.sin(t * 0.8 + def.phase) * 0.12;
      ref.rotation.x = Math.cos(t * 0.6 + def.phase) * 0.06;
    });
  });
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <BakedPiece name="RakOmikuji">
      {/* Left vertical post */}
      <mesh position={[-0.45, 0.65, 0]}>
        <townCylinderGeometry args={[0.025, 0.025, 1.3, 6]} />
        <meshStandardMaterial color="#8a7050" roughness={0.85} />
      </mesh>
      {/* Right vertical post */}
      <mesh position={[0.45, 0.65, 0]}>
        <townCylinderGeometry args={[0.025, 0.025, 1.3, 6]} />
        <meshStandardMaterial color="#8a7050" roughness={0.85} />
      </mesh>
      {/* Horizontal bamboo crossbar (where strips tied) */}
      <mesh position={[0, 1.25, 0]} rotation={[0, 0, Math.PI / 2]}>
        <townCylinderGeometry args={[0.025, 0.025, 0.95, 6]} />
        <meshStandardMaterial color="#a89060" roughness={0.85} />
      </mesh>
      </BakedPiece>
      {/* Strips hanging from crossbar */}
      {OMIKUJI_DEFS.map((def, i) => (
        <group
          key={`strip-${i}`}
          ref={(r) => (stripRefs.current[i] = r)}
          position={[def.offsetX, 1.22, 0]}
        >
          {/* Strip plane */}
          <mesh position={[0, -def.length / 2, 0]}>
            <planeGeometry args={[0.05, def.length]} />
            <meshStandardMaterial
              color={drawn && i === 2 ? '#c7a0d6' : '#f8f0e0'}
              roughness={0.85}
              side={2}
            />
          </mesh>
          {/* Knot (red) at top */}
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.012, 5, 4]} />
            <meshStandardMaterial color="#c44040" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// OmikujiRack — makes either rack (OmikujiStrips or TornOmikujiStrips) a door
// to Omikuji Lembayung: tap → the place card → /mini-games/omikuji. An
// invisible box over the rack is the tap target, thumb-sized on mobile.
const OMIKUJI_WALK_DATA = { walkHint: 'Tarik kertas' };
export const OmikujiRack = ({ pos = [-4.0, 0, 2.5], rot = -0.2, isMobile = false, onClick, children }) => (
  <group
    userData={OMIKUJI_WALK_DATA}
    onPointerOver={(e) => {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
    }}
    onPointerOut={(e) => {
      e.stopPropagation();
      document.body.style.cursor = 'auto';
    }}
    onClick={(e) => {
      e.stopPropagation();
      onClick?.();
    }}
  >
    {children}
    <mesh position={[pos[0], 0.7, pos[2]]} rotation={[0, rot, 0]} visible={false}>
      <townBoxGeometry args={isMobile ? [1.8, 1.8, 1.2] : [1.2, 1.5, 0.6]} />
      <meshBasicMaterial transparent opacity={0} />
    </mesh>
  </group>
);

// WindChimes — gantung dari branch DeadTree yg revived. 1 string + 4-5
// thin rod cylinder, slight sway anim via useFrame. Sebagai poetry
// touch — angin yg dulu cuma debu sekarang bunyi pelan kayak music.
export const WindChimes = ({ pos = [-6.5, 1.6, -3.5] }) => {
  const groupRef = useRef();
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.z = Math.sin(t * 1.3) * 0.12;
  });
  return (
    <group ref={groupRef} position={pos}>
      <BakedPiece name="LoncengAngin">
      {/* String holder */}
      <mesh position={[0, 0, 0]}>
        <townBoxGeometry args={[0.01, 0.18, 0.01]} />
        <meshStandardMaterial color="#3a2418" roughness={0.95} />
      </mesh>
      {/* Top cross-piece (disc holding rods) */}
      <mesh position={[0, -0.1, 0]}>
        <townCylinderGeometry args={[0.07, 0.07, 0.015, 8]} />
        <meshStandardMaterial color="#5a3e25" roughness={0.95} />
      </mesh>
      {/* 5 chime rods hanging different lengths */}
      {[
        { x: 0.05, z: 0, len: 0.22 },
        { x: -0.05, z: 0, len: 0.18 },
        { x: 0, z: 0.05, len: 0.24 },
        { x: 0, z: -0.05, len: 0.2 },
        { x: 0.03, z: 0.03, len: 0.16 },
      ].map((r, i) => (
        <mesh
          key={`chime-${i}`}
          position={[r.x, -0.12 - r.len / 2, r.z]}
        >
          <townCylinderGeometry args={[0.008, 0.008, r.len, 6]} />
          <meshStandardMaterial
            color="#d4a868"
            emissive="#d4a868"
            emissiveIntensity={0.15}
            metalness={0.5}
            roughness={0.4}
          />
        </mesh>
      ))}
      </BakedPiece>
    </group>
  );
};

// Hammock — gantung antara 2 sapling/tree position. Curved plane (slight
// sag) + 2 attachment ropes ujung. Color cream-peach woven. Kerasa
// "ada yg istirahat di sini, taman jadi tempat".
export const Hammock = ({ start = [-7, 1.4, 6], end = [-4, 1.4, 8] }) => {
  const midX = (start[0] + end[0]) / 2;
  const midY = (start[1] + end[1]) / 2 - 0.35; // sag down 0.35y
  const midZ = (start[2] + end[2]) / 2;
  const dx = end[0] - start[0];
  const dz = end[2] - start[2];
  const len = Math.sqrt(dx * dx + dz * dz);
  const rotY = Math.atan2(dx, dz);
  return (
    <group position={[midX, midY, midZ]} rotation={[0, rotY, 0]}>
      <BakedPiece name="Hammock">
      {/* Hammock bed — flat plane curved slightly via tilt */}
      <mesh rotation={[0, 0, 0]}>
        <townBoxGeometry args={[0.5, 0.04, len * 0.85]} />
        <meshStandardMaterial color="#f0c898" roughness={0.95} />
      </mesh>
      {/* Edge ropes — kiri/kanan along length */}
      <mesh position={[-0.25, 0.025, 0]}>
        <townBoxGeometry args={[0.015, 0.015, len * 0.85]} />
        <meshStandardMaterial color="#8a6038" roughness={0.95} />
      </mesh>
      <mesh position={[0.25, 0.025, 0]}>
        <townBoxGeometry args={[0.015, 0.015, len * 0.85]} />
        <meshStandardMaterial color="#8a6038" roughness={0.95} />
      </mesh>
      {/* Attachment ropes — angled up to start/end pos. Group rotation
          udah orient sumbu Z = along hammock length, jadi ropes pakai
          rotation X tilt up. */}
      <mesh
        position={[0, 0.2, -len * 0.42]}
        rotation={[Math.atan2(0.4, 0.2), 0, 0]}
      >
        <townBoxGeometry args={[0.012, 0.5, 0.012]} />
        <meshStandardMaterial color="#5a3e25" roughness={0.95} />
      </mesh>
      <mesh
        position={[0, 0.2, len * 0.42]}
        rotation={[-Math.atan2(0.4, 0.2), 0, 0]}
      >
        <townBoxGeometry args={[0.012, 0.5, 0.012]} />
        <meshStandardMaterial color="#5a3e25" roughness={0.95} />
      </mesh>
      </BakedPiece>
    </group>
  );
};
