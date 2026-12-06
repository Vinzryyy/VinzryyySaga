/**
 * Peta — Landmark Air Mancur Plaza (lima tahap pemulihan).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { Suspense, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { kitRock } from '../../kit/treeParts';
import { flowerHeadGeometry } from '../../kit/flowerHead';
import { lerp } from '../mathUtil';
import { ModelBoundary, useBakedModel } from '../BakedModel';

// Air mancur pulih versi Blender (scripts/blender/airmancur.py), satuan
// grup PetaAirMancur. Air, lampu, lumut dan efek tetap di JSX.
const AirMancurModel = ({ onReady }) => {
  const { geo, map } = useBakedModel('airmancur');
  useEffect(() => {
    onReady(true);
    return () => onReady(false);
  }, [onReady]);
  return (
    <mesh geometry={geo.Body} userData={{ noBatch: true }}>
      <meshStandardMaterial map={map} roughness={0.92} />
    </mesh>
  );
};

// PetaAirMancur — micro-landmark plaza di antara pohon (center) dan
// gerbang (selatan), offset barat dari lorong path. Beda dari petak
// lain — bukan 3-state discrete tapi 7-tier continuous progression:
//   0 (count < 2000)   — hidden (air mancur belum "ada" di kota)
//   1 (2000-2999)      — reruntuhan: basin retak, lengan patung jatuh
//   2 (3000-4499)      — genangan: basin nempel balik (seam), lengan
//                        balik nempel (seam ring), air tipis di dasar
//   3 (4500-5999)      — trickle: tetesan tipis dari tangan ke basin
//   4 (6000-7499)      — setengah: fountain pendek + droplets, water
//                        emissive pulse
//   5 (7500-9999)      — full: multi-droplets, warm point light malam
//   6 (>=10000)        — epilog: 4 bunga aprikot di rim basin
// Continuous pacing kasih reward visual yang tetep jalan past r2 Restore
// (7000) — petak lain udah "selesai" di milestone akhir, air mancur
// terus tumbuh ke epilog 10k. Click → modal status (no nav).
const AIR_MANCUR_POS = [-3, 0, 3.5];

export const PetaAirMancur = ({
  hovered,
  tier = 0,
  isMobile = false,
  modalOpen = false,
  onPointerOver,
  onPointerOut,
  onClick,
}) => {
  const groupRef = useRef();
  const waterMatRef = useRef();
  const streamMatRef = useRef();
  const splashRef = useRef();
  const dropletRefs = useRef([]);
  const blossomRefs = useRef([]);
  const lilyRefs = useRef([]);
  const lanternMatRefs = useRef([]);
  const petalRefs = useRef([]);
  const moteRefs = useRef([]);
  const fireflyRef = useRef();
  const rippleRefs = useRef([]);

  // Tier-derived visual flags. waterLevelY = absolute world-y untuk
  // surface plane water (di-stack di atas basin floor 0.18 + offset).
  // Basin selalu render kalau tier >= 1 (di-guard sama early return
  // tier===0 di bawah), jadi gak ada flag terpisah.
  const hasWater = tier >= 2;
  const waterLevelY =
    tier === 2 ? 0.21 :
    tier === 3 ? 0.26 :
    tier >= 4 ? 0.31 : 0;
  const hasTrickle = tier === 3;
  const hasFountain = tier >= 4;
  const dropletCount = tier >= 5 ? 6 : tier === 4 ? 4 : 0;
  const hasNightGlow = tier >= 5;
  const hasBlossoms = tier >= 6;
  const armsBroken = tier === 1;
  const armsSeam = tier === 2;
  // Decorative reveals — unlock per tier biar progression kerasa kaya:
  const hasCobbleRing = tier >= 1;
  const hasFoundation = tier >= 1;
  const hasBasinFloor = tier >= 1;
  const hasRimNotches = tier >= 2;
  const hasBenches = tier >= 3;
  const hasLanterns = tier >= 3;
  const lanternLit = tier >= 5;
  const hasSplash = tier >= 4;
  const hasLilyPads = tier >= 4;
  const hasPedestalMoss = tier >= 4;
  const hasPlazaFlowers = tier >= 5;
  const hasLanternMotes = tier >= 5;
  const hasFloatingPetals = tier >= 6;
  const hasPathStub = tier >= 1;
  const hasRobeDrape = tier >= 2;
  const hasInscription = tier >= 2;
  const hasTablet = tier >= 3;
  const hasRipples = tier >= 4;
  const hasCoins = tier >= 5;
  const hasTeaCup = tier >= 5;
  const hasFirefly = tier >= 5;
  // Tahap 3+ (lengan patung kembali): batu kolam, tiang, patung, bangku,
  // tiang lentera dan paving dari model Blender. Bagian JSX lama baru
  // disembunyikan setelah modelnya benar-benar terpasang (bakedReady),
  // jadi tidak ada yang hilang saat memuat atau kalau model gagal.
  const [bakedReady, setBakedReady] = useState(false);
  const baked = tier >= 3 && bakedReady;

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const targetY = hovered ? 0.15 : 0;
    const factor = Math.min(delta * 8, 1);
    groupRef.current.position.y = lerp(
      groupRef.current.position.y,
      targetY,
      factor
    );
    const t = state.clock.elapsedTime;
    // Water surface — emissive pulse cuma saat fountain aktif (T4+)
    if (waterMatRef.current && hasFountain) {
      waterMatRef.current.emissiveIntensity = 0.12 + Math.sin(t * 0.6) * 0.05;
    }
    // Fountain stream — slight vertical scale wobble biar gak static
    if (streamMatRef.current && hasFountain) {
      streamMatRef.current.emissiveIntensity = 0.28 + Math.sin(t * 1.4) * 0.08;
    }
    // Splash ring di base fountain — pulse scale + opacity sync stream
    if (splashRef.current && hasSplash) {
      const pulse = 0.85 + Math.sin(t * 2.2) * 0.15;
      splashRef.current.scale.set(pulse, 1, pulse);
    }
    // Droplets — fall cycle 0..1 looping, hide pas hit basin
    if (dropletCount > 0) {
      for (let i = 0; i < dropletRefs.current.length; i += 1) {
        const m = dropletRefs.current[i];
        if (!m) continue;
        const phase = i * 0.27;
        const cycle = ((t * 0.9 + phase) % 1.2) / 1.2;
        m.position.y = 1.35 - cycle * 1.05;
        const visScale = cycle < 0.92 ? 1 : 0;
        m.scale.setScalar(visScale);
      }
    }
    // Lily pads — gentle bob naik-turun + slow drift rotate. Stagger
    // phase per pad biar gak sync robotic.
    if (hasLilyPads) {
      for (let i = 0; i < lilyRefs.current.length; i += 1) {
        const m = lilyRefs.current[i];
        if (!m) continue;
        const phase = i * 1.3;
        m.position.y = waterLevelY + 0.012 + Math.sin(t * 0.8 + phase) * 0.008;
        m.rotation.y = t * 0.08 + phase;
      }
    }
    // Lantern globes — flicker emissive saat lit (T5+). Subtle, gak
    // distract dari fountain center.
    if (hasLanterns && lanternLit) {
      const flicker = 0.55 + Math.sin(t * 3.2) * 0.08 + Math.sin(t * 7.1) * 0.04;
      for (let i = 0; i < lanternMatRefs.current.length; i += 1) {
        const mat = lanternMatRefs.current[i];
        if (!mat) continue;
        mat.emissiveIntensity = flicker;
      }
    }
    // Blossoms — slow rotation gentle biar kerasa hidup
    if (hasBlossoms) {
      for (let i = 0; i < blossomRefs.current.length; i += 1) {
        const m = blossomRefs.current[i];
        if (!m) continue;
        m.rotation.y = t * 0.15 + i * 0.4;
      }
    }
    // Floating petals T6 — drift naik-turun lambat sekitar blossom
    // height, slight horizontal sway. Loop y wrap biar gak hilang.
    if (hasFloatingPetals) {
      for (let i = 0; i < petalRefs.current.length; i += 1) {
        const m = petalRefs.current[i];
        if (!m) continue;
        const phase = i * 1.7;
        m.position.y = 0.6 + ((t * 0.15 + phase) % 1.4) * 0.6;
        m.rotation.z = t * 0.4 + phase;
      }
    }
    // Ripples T4+ — concentric torus expand+fade looping di water surface
    if (hasRipples) {
      for (let i = 0; i < rippleRefs.current.length; i += 1) {
        const m = rippleRefs.current[i];
        if (!m) continue;
        const phase = i * 0.7;
        const cycle = ((t * 0.45 + phase) % 1) ;
        const scale = 0.25 + cycle * 1.4;
        m.scale.set(scale, 1, scale);
        if (m.material) m.material.opacity = 0.5 * (1 - cycle);
      }
    }
    // Firefly T5+ — orbit single mesh slow keliling fountain area,
    // varying altitude + radius biar gak monoton.
    if (hasFirefly && fireflyRef.current) {
      const fa = t * 0.35;
      const fr = 1.3 + Math.sin(t * 0.4) * 0.25;
      fireflyRef.current.position.x = Math.cos(fa) * fr;
      fireflyRef.current.position.z = Math.sin(fa) * fr;
      fireflyRef.current.position.y = 0.85 + Math.sin(t * 0.9) * 0.2;
    }
    // Lantern motes T5+ — orbit horizontal pelan keliling lantern globe
    // height + sedikit bob. 3 motes per lantern × 2 lanterns = 6 total.
    if (hasLanternMotes) {
      for (let i = 0; i < moteRefs.current.length; i += 1) {
        const m = moteRefs.current[i];
        if (!m) continue;
        const lanternIdx = Math.floor(i / 3);
        const moteIdx = i % 3;
        const lanternAngle = lanternIdx === 0 ? Math.PI * 0.25 : Math.PI * 1.25;
        const lr = 1.55;
        const lx = Math.cos(lanternAngle) * lr;
        const lz = Math.sin(lanternAngle) * lr;
        const orbitR = 0.18 + moteIdx * 0.04;
        const orbitA = t * 0.6 + moteIdx * 2.1;
        m.position.x = lx + Math.cos(orbitA) * orbitR;
        m.position.z = lz + Math.sin(orbitA) * orbitR;
        m.position.y = 0.92 + Math.sin(t * 1.5 + moteIdx) * 0.04;
      }
    }
  });

  if (tier === 0) return null;

  // Statue palette — body warm stone, seam state slightly darker to
  // signal "baru disambung". hasBasin guaranteed true at this point.
  // Batu kolam sedikit lebih terang dari dulu: di tinggi mata warna
  // coklat tua terbaca sebagai lubang hitam.
  const stoneColor = '#6e5e4b';
  const stoneRimColor = '#7f6e58';
  const statueColor = armsSeam ? '#5a4a38' : '#6a5a48';
  const waterColor = hasFountain ? '#3a6485' : '#2a3540';
  const waterEmissive = hasFountain ? '#4a8aa8' : '#000000';

  return (
    <group
      ref={groupRef}
      position={AIR_MANCUR_POS}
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
      {/* Mobile-friendly tap target — cover full statue+basin volume */}
      <mesh position={[0, 0.8, 0]} visible={false}>
        <townCylinderGeometry
          args={[isMobile ? 1.6 : 1.2, isMobile ? 1.6 : 1.2, 2, 8]}
        />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {tier >= 3 && (
        <ModelBoundary name="Air Mancur" fallback={null}>
          <Suspense fallback={null}>
            <AirMancurModel onReady={setBakedReady} />
          </Suspense>
        </ModelBoundary>
      )}

      {/* Foundation step — octagonal base lebih lebar di bawah basin,
          kasih kesan basin set-in plaza, bukan floating. */}
      {hasFoundation && !baked && (
        <mesh position={[0, 0.025, 0]}>
          <townCylinderGeometry args={[1.35, 1.4, 0.05, 8]} />
          <meshStandardMaterial color="#6a5c4b" roughness={1} />
        </mesh>
      )}

      {/* Stone path stub — 4 cobbles dari plaza ke arah lorong path
          (eastward, +x), implies plaza connected to entry path. */}
      {hasPathStub && !baked &&
        [
          { x: 1.8, z: 0.2, r: 0.22 },
          { x: 2.3, z: 0.5, r: 0.2 },
          { x: 2.7, z: 0.1, r: 0.24 },
          { x: 3.2, z: 0.4, r: 0.2 },
        ].map((p, i) => (
          <mesh
            key={`path-${i}`}
            position={[p.x, 0.028, p.z]}
            rotation={[0, i * 0.5, 0]}
            scale={[p.r * 2.1, 0.07, p.r * 1.8]}
            geometry={kitRock(40 + i)}
          >
            {/* Batu pipih alami (dulu prisma segi enam gelap). */}
            <meshStandardMaterial color={i % 2 ? '#8a7a66' : '#7c6d5b'} roughness={1} />
          </mesh>
        ))}

      {/* Stone benches T3+ — 2 simple bench di sisi E+W plaza, low
          stone block dgn 2 leg. "Tempat orang duduk" — gathering vibe.
          Bench East (i===0) dapet tea cup T5+ — narrative "someone was
          just here". */}
      {hasBenches &&
        [
          { angle: 0, r: 1.85 },
          { angle: Math.PI, r: 1.85 },
        ].map((b, i) => {
          const bx = Math.cos(b.angle) * b.r;
          const bz = Math.sin(b.angle) * b.r;
          return (
            <group
              key={`bench-${i}`}
              position={[bx, 0, bz]}
              rotation={[0, b.angle + Math.PI / 2, 0]}
            >
              {!baked && (
                <>
              {/* Seat — slab horizontal */}
              <mesh position={[0, 0.18, 0]}>
                <townBoxGeometry args={[0.7, 0.08, 0.22]} />
                <meshStandardMaterial color="#5a4838" roughness={0.95} />
              </mesh>
              {/* Leg L */}
              <mesh position={[-0.25, 0.08, 0]}>
                <townBoxGeometry args={[0.08, 0.16, 0.18]} />
                <meshStandardMaterial color="#4a3828" roughness={1} />
              </mesh>
              {/* Leg R */}
              <mesh position={[0.25, 0.08, 0]}>
                <townBoxGeometry args={[0.08, 0.16, 0.18]} />
                <meshStandardMaterial color="#4a3828" roughness={1} />
              </mesh>
                </>
              )}
              {/* Tea cup T5+ — small ceramic cup + saucer di bench
                  pertama. Narrative beat. */}
              {hasTeaCup && i === 0 && (
                <>
                  <mesh position={[0.15, 0.235, 0.04]}>
                    <townCylinderGeometry args={[0.045, 0.04, 0.005, 10]} />
                    <meshStandardMaterial color="#e8e0d4" roughness={0.7} />
                  </mesh>
                  <mesh position={[0.15, 0.26, 0.04]}>
                    <townCylinderGeometry args={[0.035, 0.03, 0.05, 10]} />
                    <meshStandardMaterial color="#f4ece0" roughness={0.6} />
                  </mesh>
                  <mesh position={[0.15, 0.282, 0.04]}>
                    <townCylinderGeometry args={[0.028, 0.028, 0.005, 10]} />
                    <meshStandardMaterial
                      color="#3a2818"
                      emissive="#1a0e08"
                      emissiveIntensity={0.2}
                      roughness={0.5}
                    />
                  </mesh>
                </>
              )}
            </group>
          );
        })}

      {/* Cobble ring — paving stones di sekeliling basin, mirror style
          lorong masuk. 8 batu di radius 1.45, slight angle offset biar
          gak terlalu rapi geometris. */}
      {hasCobbleRing && !baked &&
        Array.from({ length: 8 }).map((_, i) => {
          const angle = (i / 8) * Math.PI * 2 + 0.15;
          const r = 1.45;
          const sizeJitter = i % 3 === 0 ? 0.28 : 0.24;
          return (
            <mesh
              key={`cobble-${i}`}
              position={[Math.cos(angle) * r, 0.028, Math.sin(angle) * r]}
              rotation={[0, angle + i * 0.4, 0]}
              scale={[sizeJitter * 2.1, 0.07, sizeJitter * 1.75]}
              geometry={kitRock(50 + i)}
            >
              <meshStandardMaterial color={i % 3 === 1 ? '#8a7a66' : i % 3 === 2 ? '#857462' : '#7c6d5b'} roughness={1} />
            </mesh>
          );
        })}

      {!baked && (
        <>
      {/* Basin — octagonal stone (8 segments biar low-poly mood
          konsisten sama landmark lain). Top rim slightly larger biar
          ada lip yang catch light. */}
      <mesh position={[0, 0.09, 0]}>
        <townCylinderGeometry args={[1.0, 1.05, 0.18, 8]} />
        <meshStandardMaterial color={stoneColor} roughness={1} />
      </mesh>
      <mesh position={[0, 0.19, 0]}>
        <townCylinderGeometry args={[1.02, 1.0, 0.04, 8]} />
        <meshStandardMaterial color={stoneRimColor} roughness={1} />
      </mesh>

        </>
      )}

      {/* Engraved torus di rim basin — decorative line tipis, kasih
          texture detail. T2+ baru muncul (waktu basin "dibenerin",
          relief pattern jadi visible lagi). */}
      {tier >= 2 && !baked && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.21, 0]}>
          <torusGeometry args={[0.94, 0.012, 6, 32]} />
          <meshStandardMaterial color="#3a2a1c" roughness={1} />
        </mesh>
      )}

      {/* Decorative rim notches T2+ — 8 small box accents at octagon
          vertex points biar rim kerasa hand-carved, bukan plain disc. */}
      {hasRimNotches && !baked &&
        Array.from({ length: 8 }).map((_, i) => {
          const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
          const r = 0.97;
          return (
            <mesh
              key={`notch-${i}`}
              position={[Math.cos(angle) * r, 0.22, Math.sin(angle) * r]}
              rotation={[0, angle, 0]}
            >
              <townBoxGeometry args={[0.06, 0.04, 0.1]} />
              <meshStandardMaterial color={stoneRimColor} roughness={1} />
            </mesh>
          );
        })}

      {/* Basin interior floor — disc lebih gelap di dasar basin, kasih
          kedalaman. Visible sebelum water naik (tier 1) atau lewat water
          transparency (tier 2+). */}
      {hasBasinFloor && !baked && (
        <mesh position={[0, 0.185, 0]}>
          <townCylinderGeometry args={[0.88, 0.88, 0.012, 16]} />
          <meshStandardMaterial color="#2a1f18" roughness={1} />
        </mesh>
      )}

      {/* Carved inscription T2+ — small dark rectangle plane di basin
          exterior, kasih hint "ada cerita di sini". 1 di front-facing side. */}
      {hasInscription && !baked && (
        <mesh position={[0, 0.12, 1.04]}>
          <planeGeometry args={[0.35, 0.07]} />
          <meshStandardMaterial color="#2a1810" roughness={1} />
        </mesh>
      )}

      {/* Wishing coins T5+ — 4 small emissive specks di basin floor,
          narrative "tradition started here". Pakai sphere kecil. */}
      {hasCoins &&
        [
          { x: 0.15, z: 0.1 },
          { x: -0.2, z: 0.05 },
          { x: 0.05, z: -0.25 },
          { x: -0.1, z: -0.1 },
        ].map((c, i) => (
          <mesh key={`coin-${i}`} position={[c.x, 0.2, c.z]}>
            <townCylinderGeometry args={[0.025, 0.025, 0.005, 8]} />
            <meshStandardMaterial
              color="#f4d878"
              emissive="#d4a848"
              emissiveIntensity={0.55}
              roughness={0.4}
              metalness={0.6}
              toneMapped={false}
            />
          </mesh>
        ))}

      {/* Submerged debris di basin floor — 2 pecahan kecil di dasar
          (T1-T2 only). Hilang dari T3+ karena air udah jernih + clear. */}
      {tier <= 2 && (
        <>
          <mesh
            position={[0.25, 0.195, -0.15]}
            rotation={[0.1, 0.4, 0.2]}
          >
            <townBoxGeometry args={[0.12, 0.04, 0.08]} />
            <meshStandardMaterial color="#3a2a20" roughness={1} />
          </mesh>
          <mesh
            position={[-0.3, 0.193, 0.2]}
            rotation={[0, -0.6, 0]}
          >
            <townBoxGeometry args={[0.1, 0.03, 0.07]} />
            <meshStandardMaterial color="#3a2a20" roughness={1} />
          </mesh>
        </>
      )}

      {/* Debris di T1 — pecahan batu di sekitar basin, signal "baru
          ditemuin, belum dibenerin" */}
      {tier === 1 &&
        [0, 1, 2].map((i) => {
          const angle = (i / 3) * Math.PI * 2 + 0.4;
          const r = 1.2;
          return (
            <mesh
              key={`debris-${i}`}
              position={[Math.cos(angle) * r, 0.06, Math.sin(angle) * r]}
              rotation={[0.2, i * 1.1, 0.3]}
            >
              <townBoxGeometry args={[0.24, 0.14, 0.18]} />
              <meshStandardMaterial color="#3a2a20" roughness={1} />
            </mesh>
          );
        })}

      {/* Water surface — disc di dalam basin, level naik per tier */}
      {hasWater && (
        <mesh position={[0, waterLevelY, 0]}>
          <townCylinderGeometry args={[0.85, 0.85, 0.02, 16]} />
          <meshStandardMaterial
            ref={waterMatRef}
            color={waterColor}
            emissive={waterEmissive}
            emissiveIntensity={hasFountain ? 0.12 : 0}
            roughness={0.4}
            metalness={0.2}
            transparent
            opacity={0.92}
          />
        </mesh>
      )}

      {/* Lily pads T4+ — 3 disc kecil floating di atas water surface,
          gentle bob via useFrame. Avoid center (pedestal area). */}
      {hasLilyPads &&
        [
          { angle: 0.4, r: 0.45 },
          { angle: 2.3, r: 0.55 },
          { angle: 4.1, r: 0.5 },
        ].map((p, i) => (
          <mesh
            key={`lily-${i}`}
            ref={(m) => {
              lilyRefs.current[i] = m;
            }}
            position={[
              Math.cos(p.angle) * p.r,
              waterLevelY + 0.012,
              Math.sin(p.angle) * p.r,
            ]}
          >
            <townCylinderGeometry args={[0.13, 0.13, 0.01, 8]} />
            <meshStandardMaterial
              color="#4a7848"
              emissive="#2a5028"
              emissiveIntensity={0.18}
              roughness={0.7}
            />
          </mesh>
        ))}

      {/* Splash ring T4+ — torus di water surface tempat fountain
          jatuh, pulse scale via useFrame sync sama stream wobble. */}
      {hasSplash && (
        <mesh
          ref={splashRef}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, waterLevelY + 0.014, 0]}
        >
          <torusGeometry args={[0.16, 0.018, 6, 16]} />
          <meshStandardMaterial
            color="#c8e0f0"
            emissive="#8ab8d4"
            emissiveIntensity={0.55}
            transparent
            opacity={0.7}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Concentric ripples T4+ — 2 torus rings expand+fade looping.
          Phase di-stagger biar gak sync. Animated via useFrame. */}
      {hasRipples &&
        [0, 1].map((i) => (
          <mesh
            key={`ripple-${i}`}
            ref={(m) => {
              rippleRefs.current[i] = m;
            }}
            rotation={[Math.PI / 2, 0, 0]}
            position={[0, waterLevelY + 0.011, 0]}
          >
            <torusGeometry args={[0.4, 0.008, 4, 24]} />
            <meshStandardMaterial
              color="#a8c8e0"
              emissive="#7aa8c0"
              emissiveIntensity={0.4}
              transparent
              opacity={0.5}
              toneMapped={false}
            />
          </mesh>
        ))}

      {/* Central pedestal — short pillar yg nopang patung */}
      {!baked && (
        <mesh position={[0, 0.48, 0]}>
          <townCylinderGeometry args={[0.2, 0.25, 0.5, 8]} />
          <meshStandardMaterial color={stoneColor} roughness={1} />
        </mesh>
      )}

      {/* Stone tablet T3+ — small memorial plaque di base depan pedestal.
          Box tipis + thin engraving line di atas. Suggests "this place
          remembers". */}
      {hasTablet && (
        <group position={[0, 0.04, 0.32]} rotation={[0, 0, 0]}>
          <mesh>
            <townBoxGeometry args={[0.24, 0.08, 0.05]} />
            <meshStandardMaterial color="#4a3828" roughness={1} />
          </mesh>
          <mesh position={[0, 0.005, 0.026]}>
            <planeGeometry args={[0.16, 0.018]} />
            <meshStandardMaterial color="#2a1810" roughness={1} />
          </mesh>
        </group>
      )}

      {/* Pedestal moss/vines T4+ — green spheres clustered di base
          pedestal, signal life returning. Asymmetric biar gak rapi. */}
      {hasPedestalMoss &&
        [
          { x: 0.18, y: 0.27, z: 0.05, s: 0.08 },
          { x: 0.15, y: 0.35, z: 0.14, s: 0.06 },
          { x: -0.16, y: 0.3, z: 0.1, s: 0.07 },
          { x: -0.05, y: 0.27, z: -0.18, s: 0.07 },
          { x: 0.1, y: 0.42, z: 0.18, s: 0.05 },
        ].map((m, i) => (
          <mesh key={`moss-${i}`} position={[m.x, m.y, m.z]}>
            <sphereGeometry args={[m.s, 8, 6]} />
            <meshStandardMaterial
              color="#4a6838"
              emissive="#2a4020"
              emissiveIntensity={0.15}
              roughness={0.85}
            />
          </mesh>
        ))}

      {/* Lantern posts T3+ — 2 tiang dgn globe lampu di NE+SW corners
          plaza. Globe lit (emissive flicker via useFrame) di T5+ —
          sebelumnya unlit, signal "tiangnya udah berdiri tapi belum
          dinyalain". */}
      {hasLanterns &&
        [
          { angle: Math.PI * 0.25 },
          { angle: Math.PI * 1.25 },
        ].map((p, i) => {
          const r = 1.55;
          const px = Math.cos(p.angle) * r;
          const pz = Math.sin(p.angle) * r;
          return (
            <group key={`lantern-${i}`} position={[px, 0, pz]}>
              {!baked && (
                <>
                  <mesh position={[0, 0.4, 0]}>
                    <townCylinderGeometry args={[0.04, 0.05, 0.8, 6]} />
                    <meshStandardMaterial color="#3a2e22" roughness={0.9} />
                  </mesh>
                  <mesh position={[0, 0.83, 0]}>
                    <townBoxGeometry args={[0.16, 0.04, 0.16]} />
                    <meshStandardMaterial color="#2a2218" roughness={1} />
                  </mesh>
                </>
              )}
              <mesh position={[0, 0.92, 0]}>
                <sphereGeometry args={[0.08, 10, 8]} />
                <meshStandardMaterial
                  ref={(m) => {
                    lanternMatRefs.current[i] = m;
                  }}
                  color={lanternLit ? '#f4d8a0' : '#5a4838'}
                  emissive={lanternLit ? '#f4c878' : '#000000'}
                  emissiveIntensity={lanternLit ? 0.55 : 0}
                  roughness={0.5}
                  toneMapped={false}
                />
              </mesh>
              {!baked && (
                <mesh position={[0, 0.99, 0]}>
                  <coneGeometry args={[0.1, 0.08, 6]} />
                  <meshStandardMaterial color="#3a2e22" roughness={0.9} />
                </mesh>
              )}
              {lanternLit && (
                <pointLight
                  position={[0, 0.92, 0]}
                  color="#f4d8a0"
                  intensity={0.25}
                  distance={1.6}
                  decay={2}
                />
              )}
            </group>
          );
        })}

      {/* Lantern motes T5+ — 3 tiny floating sparks per lit lantern,
          orbit horizontal via useFrame. Magic atmospheric touch malam. */}
      {hasLanternMotes &&
        Array.from({ length: 6 }).map((_, i) => (
          <mesh
            key={`mote-${i}`}
            ref={(m) => {
              moteRefs.current[i] = m;
            }}
            position={[0, 0.92, 0]}
          >
            <sphereGeometry args={[0.018, 6, 5]} />
            <meshStandardMaterial
              color="#f4d8a0"
              emissive="#f4c478"
              emissiveIntensity={0.85}
              transparent
              opacity={0.9}
              toneMapped={false}
            />
          </mesh>
        ))}

      {/* Statue body — sphere torso. Skipped detail (no head/legs) —
          stylized abstract figure, fokusnya di lengan & gesture. */}
      {!baked && (
        <mesh position={[0, 0.88, 0]}>
          <sphereGeometry args={[0.18, 10, 8]} />
          <meshStandardMaterial color={statueColor} roughness={1} />
        </mesh>
      )}

      {/* Robe drape lines T2+ — 3 thin vertical accents di torso, kasih
          kesan fabric folds tanpa face/head detail. Asymmetric. */}
      {hasRobeDrape && !baked &&
        [-0.08, 0.02, 0.09].map((x, i) => (
          <mesh
            key={`robe-${i}`}
            position={[x, 0.84, 0.16]}
            rotation={[0, 0, i * 0.08]}
          >
            <townBoxGeometry args={[0.012, 0.18, 0.008]} />
            <meshStandardMaterial color="#3a2a1c" roughness={1} />
          </mesh>
        ))}

      {/* Arms — kalau broken (T1), lying di rim basin. Kalau ada (T2+),
          raised dalam pose menampung air. Seam ring di joint kalau T2. */}
      {baked ? null : armsBroken ? (
        <>
          <mesh
            position={[0.55, 0.22, 0.15]}
            rotation={[0, 0.4, Math.PI / 2 - 0.3]}
          >
            <townCylinderGeometry args={[0.05, 0.07, 0.35, 6]} />
            <meshStandardMaterial color={stoneColor} roughness={1} />
          </mesh>
          <mesh
            position={[-0.5, 0.22, -0.2]}
            rotation={[0, -0.3, -Math.PI / 2 + 0.4]}
          >
            <townCylinderGeometry args={[0.05, 0.07, 0.35, 6]} />
            <meshStandardMaterial color={stoneColor} roughness={1} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[-0.16, 1.04, 0]} rotation={[0, 0, 0.55]}>
            <townCylinderGeometry args={[0.045, 0.06, 0.36, 6]} />
            <meshStandardMaterial color={statueColor} roughness={1} />
          </mesh>
          <mesh position={[0.16, 1.04, 0]} rotation={[0, 0, -0.55]}>
            <townCylinderGeometry args={[0.045, 0.06, 0.36, 6]} />
            <meshStandardMaterial color={statueColor} roughness={1} />
          </mesh>
          {armsSeam && (
            <>
              <mesh position={[-0.07, 0.93, 0]} rotation={[0, 0, 0.55]}>
                <torusGeometry args={[0.055, 0.011, 6, 12]} />
                <meshStandardMaterial color="#2a1a10" roughness={1} />
              </mesh>
              <mesh position={[0.07, 0.93, 0]} rotation={[0, 0, -0.55]}>
                <torusGeometry args={[0.055, 0.011, 6, 12]} />
                <meshStandardMaterial color="#2a1a10" roughness={1} />
              </mesh>
            </>
          )}
        </>
      )}

      {/* Trickle T3 — single thin stream dari tangan ke water surface */}
      {hasTrickle && (
        <mesh position={[0, 0.6, 0]}>
          <townCylinderGeometry args={[0.012, 0.012, 0.55, 5]} />
          <meshStandardMaterial
            color="#7aa8c0"
            transparent
            opacity={0.7}
            emissive="#5a8aa8"
            emissiveIntensity={0.22}
          />
        </mesh>
      )}

      {/* Fountain stream T4+ — vertical column rising up dari tangan */}
      {hasFountain && (
        <mesh position={[0, 1.22, 0]}>
          <townCylinderGeometry args={[0.035, 0.022, 0.45, 8]} />
          <meshStandardMaterial
            ref={streamMatRef}
            color="#a8c8e0"
            transparent
            opacity={0.62}
            emissive="#7aa8c0"
            emissiveIntensity={0.28}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Droplets — small spheres yang animated fall cycle. Ref array
          dipake useFrame buat update y position + visibility. */}
      {dropletCount > 0 &&
        Array.from({ length: dropletCount }).map((_, i) => {
          const angle = (i / dropletCount) * Math.PI * 2;
          const r = 0.45;
          return (
            <mesh
              key={`drop-${i}`}
              ref={(m) => {
                dropletRefs.current[i] = m;
              }}
              position={[Math.cos(angle) * r, 1.35, Math.sin(angle) * r]}
            >
              <sphereGeometry args={[0.024, 6, 5]} />
              <meshStandardMaterial
                color="#a8c8e0"
                emissive="#7aa8c0"
                emissiveIntensity={0.4}
                transparent
                opacity={0.88}
                toneMapped={false}
              />
            </mesh>
          );
        })}

      {/* Night warm point light T5+ — pas malam patung di-light tipis
          dari bawah, kasih kesan "air mancur hidup setelah gelap" */}
      {hasNightGlow && (
        <pointLight
          position={[0, 0.55, 0]}
          color="#f4d8a0"
          intensity={0.45}
          distance={3.2}
          decay={2}
        />
      )}

      {/* Plaza flowers T5+ — small bunga di tanah sekitar plaza, outside
          cobble ring. Cluster di 4 spot, warna mixed (pink, kuning,
          putih) — life returning ke sekitar fountain. */}
      {hasPlazaFlowers &&
        [
          { angle: 0.6, r: 1.95, color: '#f4c8d8', em: '#e09bb0' },
          { angle: 1.8, r: 2.1, color: '#f4d878', em: '#d4b048' },
          { angle: 3.2, r: 1.9, color: '#e8e0d4', em: '#b8a890' },
          { angle: 4.7, r: 2.0, color: '#f4c8d8', em: '#e09bb0' },
        ].flatMap((p, ci) => {
          const cx = Math.cos(p.angle) * p.r;
          const cz = Math.sin(p.angle) * p.r;
          return [0, 1, 2].map((j) => {
            const ja = j * 2.1;
            const jr = 0.13 + j * 0.04;
            return (
              <mesh
                key={`pf-${ci}-${j}`}
                position={[
                  cx + Math.cos(ja) * jr,
                  0.035,
                  cz + Math.sin(ja) * jr,
                ]}
                rotation={[0.12, ja, 0]}
                scale={0.065}
                geometry={flowerHeadGeometry(p.color)}
              >
                {/* Bunga lima kelopak di tanah (dulu bola menyala). */}
                <meshStandardMaterial
                  vertexColors
                  emissive={p.em}
                  emissiveIntensity={0.25}
                  roughness={0.7}
                  side={THREE.DoubleSide}
                />
              </mesh>
            );
          });
        })}

      {/* Apricot blossoms T6 — 4 kuncup di rim basin sebagai epilog
          marker. Link visual ke Pohon Terakhir (aprikot motif). */}
      {hasBlossoms &&
        [0, 1, 2, 3].map((i) => {
          const angle = (i / 4) * Math.PI * 2 + 0.25;
          const r = 0.95;
          return (
            <mesh
              key={`blossom-${i}`}
              ref={(m) => {
                blossomRefs.current[i] = m;
              }}
              position={[Math.cos(angle) * r, 0.24, Math.sin(angle) * r]}
              scale={0.09}
              geometry={flowerHeadGeometry('#f4c8d8')}
            >
              {/* Bunga aprikot di bibir kolam (dulu bola). */}
              <meshStandardMaterial
                vertexColors
                emissive="#e09bb0"
                emissiveIntensity={0.35}
                roughness={0.6}
                side={THREE.DoubleSide}
              />
            </mesh>
          );
        })}

      {/* Firefly T5+ — single mesh orbit slow keliling fountain area,
          altitude + radius variant via useFrame. Single life beat malam. */}
      {hasFirefly && (
        <mesh ref={fireflyRef} position={[1.3, 0.85, 0]}>
          <sphereGeometry args={[0.025, 8, 6]} />
          <meshStandardMaterial
            color="#f4e8a0"
            emissive="#f4d878"
            emissiveIntensity={1.2}
            transparent
            opacity={0.9}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Floating petals T6 — 3 specks pink drift naik-turun lambat
          sekitar height blossom. Loop y wrap via useFrame. Tiap petal
          tilted plane biar pipih kayak kelopak, bukan bulat. */}
      {hasFloatingPetals &&
        [0, 1, 2].map((i) => {
          const angle = (i / 3) * Math.PI * 2 + 0.8;
          const r = 0.7 + (i % 2) * 0.2;
          return (
            <mesh
              key={`petal-${i}`}
              ref={(m) => {
                petalRefs.current[i] = m;
              }}
              position={[Math.cos(angle) * r, 0.7, Math.sin(angle) * r]}
              rotation={[Math.PI / 2.2, 0, i * 0.7]}
            >
              <planeGeometry args={[0.07, 0.045]} />
              <meshStandardMaterial
                color="#f4c8d8"
                emissive="#e09bb0"
                emissiveIntensity={0.45}
                transparent
                opacity={0.85}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          );
        })}

      {!modalOpen && (
        <Html wrapperClass="peta-landmark-label" position={[0, 1.55, 0]} center distanceFactor={10} occlude={false}>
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
              Air Mancur Plaza
            </div>
            <div
              className={`text-[10px] mt-0.5 uppercase tracking-[0.15em] transition-colors ${
                hovered ? 'text-amber-200/85' : 'text-white/55'
              }`}
            >
              {tier === 1
                ? 'Reruntuhan'
                : tier === 2
                ? 'Genangan tipis'
                : tier === 3
                ? 'Tetesan'
                : tier === 4
                ? 'Setengah pulih'
                : tier === 5
                ? 'Air mengalir'
                : 'Mekar lagi'}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};
