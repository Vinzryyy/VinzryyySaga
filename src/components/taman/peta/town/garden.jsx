/**
 * Peta — Taman Jepang dan kolam: teratai, ekor kucing, koi, riak, kabut, tsukubai, torii, jizo, bambu, batu pijakan.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { lotusGeometry, mossyRockGeometry } from '../../kit/gardenProps';
import { toriiGeometry } from '../../kit/toriiKit';
import { petaToriiMaterials } from './festivalKit';
import { BakedPiece } from '../../kit/BakedProps';

// LotusPads — flat lily pad discs di permukaan air Telaga + 1-2 lotus
// blooms scattered. Classic zen garden element matching StoneLantern
// toro + kasih softness di permukaan air.
const LOTUS_PAD_DEFS = [
  { pos: [-5.85, 0.34, -0.85], scale: 0.28, bloom: true },
  { pos: [-5.6, 0.34, -0.3], scale: 0.22, bloom: false },
  { pos: [-6.2, 0.34, -0.2], scale: 0.2, bloom: false },
  { pos: [-5.9, 0.34, 0.2], scale: 0.24, bloom: false },
  { pos: [-6.4, 0.34, -1.4], scale: 0.25, bloom: true },
  { pos: [-5.7, 0.34, -1.3], scale: 0.21, bloom: false },
  { pos: [-7.2, 0.34, -0.5], scale: 0.23, bloom: false },
];
export const LotusPads = () => (
  <BakedPiece name="Teratai">
    {LOTUS_PAD_DEFS.map((p, i) => (
      <group key={`lotus-${i}`} position={p.pos}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[p.scale, 12]} />
          <meshStandardMaterial color="#5a8458" roughness={0.85} side={2} />
        </mesh>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[p.scale * 0.7, 0.001, 0]}
        >
          <circleGeometry args={[p.scale * 0.25, 8]} />
          <meshStandardMaterial color="#3a5a3a" roughness={0.9} />
        </mesh>
        {p.bloom && (
          <mesh geometry={lotusGeometry(i + 3)} scale={0.26} position={[0, 0.006, 0]}>
            <meshStandardMaterial vertexColors emissive="#e8a8b8" emissiveIntensity={0.1} roughness={0.6} />
          </mesh>
        )}
      </group>
    ))}
  </BakedPiece>
);

// Cattails — tall reed clusters di rim Telaga (north + east section).
// Vertical accent + naturalist water-edge marker. Each cluster = 3-4
// stalks dgn slight offset & tilt.
const CATTAIL_DEFS = [
  { pos: [-5.45, 0, -0.5], count: 3, seed: 1 },
  { pos: [-5.7, 0, 0.05], count: 4, seed: 2 },
  { pos: [-5.95, 0, 0.4], count: 3, seed: 3 },
  { pos: [-6.6, 0, 0.55], count: 4, seed: 4 },
  { pos: [-7.2, 0, 0.55], count: 3, seed: 5 },
  { pos: [-7.8, 0, 0.25], count: 3, seed: 6 },
];
export const Cattails = () => (
  <BakedPiece name="EkorKucing">
    {CATTAIL_DEFS.map((c, ci) => (
      <group key={`cattails-${ci}`} position={c.pos}>
        {Array.from({ length: c.count }).map((_, j) => {
          const k = j + c.seed * 7;
          const offX = ((k * 37) % 5) * 0.04 - 0.08;
          const offZ = ((k * 53) % 5) * 0.04 - 0.08;
          const height = 0.45 + ((k * 13) % 4) * 0.08;
          const tilt = ((k * 17) % 5) * 0.03 - 0.06;
          return (
            <group
              key={j}
              position={[offX, 0, offZ]}
              rotation={[tilt, 0, tilt * 0.6]}
            >
              <mesh position={[0, height / 2, 0]}>
                <townCylinderGeometry args={[0.012, 0.018, height, 5]} />
                <meshStandardMaterial color="#6a8048" roughness={0.95} />
              </mesh>
              <mesh position={[0, height + 0.06, 0]}>
                <townCylinderGeometry args={[0.025, 0.025, 0.12, 6]} />
                <meshStandardMaterial color="#7a5028" roughness={0.95} />
              </mesh>
              <mesh position={[0, height + 0.15, 0]}>
                <coneGeometry args={[0.012, 0.05, 5]} />
                <meshStandardMaterial color="#6a4528" roughness={0.95} />
              </mesh>
            </group>
          );
        })}
      </group>
    ))}
  </BakedPiece>
);

// SteppingStones — 4 flat slate stones connecting bridge north end
// (~-5.3, 1.5) menuju area SW dekat plaza. Bridge jadi connector,
// bukan dead-end. Slight tilt rotation per stone supaya organik.
const STEPPING_STONE_DEFS = [
  { pos: [-4.7, 0.04, 1.65], rot: 0.4, scale: 1.0 },
  { pos: [-4.05, 0.04, 1.78], rot: -0.2, scale: 0.95 },
  { pos: [-3.4, 0.04, 1.92], rot: 0.6, scale: 1.05 },
  { pos: [-2.8, 0.04, 2.08], rot: -0.3, scale: 0.95 },
];
export const SteppingStones = () => (
  <BakedPiece name="Pijakan">
    {STEPPING_STONE_DEFS.map((s, i) => (
      <mesh
        key={`step-${i}`}
        position={[s.pos[0], 0.022, s.pos[2]]}
        rotation={[((i % 3) - 1) * 0.03, s.rot, ((i % 2) - 0.5) * 0.05]}
        scale={[s.scale * 0.55, 1, s.scale * 0.46]}
      >
        {/* Rebah (dulu diputar -90° di x, jadi berdiri setinggi ±0,46). */}
        <townBoxGeometry args={[1, 0.07, 1]} />
        <meshStandardMaterial color="#9a8b78" roughness={0.95} />
      </mesh>
    ))}
  </BakedPiece>
);

// Tsukubai — Japanese stone water basin Jepang dgn bamboo spout drip
// (kakei). Mini ornament di sisi timur jembatan, matching toro
// lantern aesthetic — kerasa "ada yg ngerawat zen taman."
export const Tsukubai = ({ pos = [-4.5, 0, 1.4], rot = 0.3 }) => {
  const dropRef = useRef();
  useFrame((state) => {
    if (!dropRef.current) return;
    const t = state.clock.elapsedTime;
    dropRef.current.opacity = 0.5 + Math.sin(t * 2.5 + pos[0]) * 0.4;
  });
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <BakedPiece name="Tsukubai">
      {/* Foundation stone */}
      <mesh position={[0, 0.05, 0]}>
        <townCylinderGeometry args={[0.25, 0.3, 0.1, 10]} />
        <meshStandardMaterial color="#7a6a58" roughness={0.95} />
      </mesh>
      {/* Basin bowl */}
      <mesh position={[0, 0.18, 0]}>
        <townCylinderGeometry args={[0.2, 0.22, 0.14, 12]} />
        <meshStandardMaterial color="#8a7a68" roughness={0.95} />
      </mesh>
      {/* Bamboo support post (vertical) */}
      <mesh position={[-0.35, 0.3, 0]}>
        <townCylinderGeometry args={[0.03, 0.03, 0.6, 6]} />
        <meshStandardMaterial color="#8a7050" roughness={0.85} />
      </mesh>
      {/* Bamboo spout (angled, kakei) */}
      <mesh position={[-0.2, 0.42, 0]} rotation={[0, 0, -Math.PI / 3]}>
        <townCylinderGeometry args={[0.025, 0.025, 0.35, 6]} />
        <meshStandardMaterial color="#a89060" roughness={0.85} />
      </mesh>
      </BakedPiece>
      {/* Water surface inside bowl */}
      <mesh position={[0, 0.235, 0]}>
        <townCylinderGeometry args={[0.16, 0.16, 0.02, 12]} />
        <meshStandardMaterial
          color="#3a5a68"
          roughness={0.4}
          metalness={0.2}
          transparent
          opacity={0.9}
        />
      </mesh>
      {/* Drip droplet (pulse opacity utk fake drip) */}
      <mesh position={[-0.06, 0.3, 0]}>
        <sphereGeometry args={[0.015, 6, 5]} />
        <meshStandardMaterial
          ref={dropRef}
          color="#aac8d8"
          transparent
          opacity={0.7}
        />
      </mesh>
    </group>
  );
};

// BambooCluster — 4 thin tall bamboo stalks dgn horizontal joint rings.
// Vertical accent matching zen vibe, fill open space east of bridge.
const BAMBOO_STALK_DEFS = [
  { offset: [0, 0, 0], height: 1.8, tilt: 0.04 },
  { offset: [0.18, 0, 0.08], height: 1.6, tilt: -0.05 },
  { offset: [-0.12, 0, 0.15], height: 1.95, tilt: 0.03 },
  { offset: [0.06, 0, -0.14], height: 1.7, tilt: -0.03 },
];
export const BambooCluster = ({ pos = [-3.8, 0, 0.5] }) => (
  <group position={pos}>
    <BakedPiece name="Bambu">
    {BAMBOO_STALK_DEFS.map((s, i) => (
      <group
        key={`bamboo-${i}`}
        position={s.offset}
        rotation={[s.tilt, 0, s.tilt * 0.7]}
      >
        <mesh position={[0, s.height / 2, 0]}>
          <townCylinderGeometry args={[0.04, 0.05, s.height, 6]} />
          <meshStandardMaterial color="#8aa860" roughness={0.85} />
        </mesh>
        {[0.25, 0.55, 0.85, 1.15, 1.45, 1.75].map(
          (y, j) =>
            y < s.height && (
              <mesh key={j} position={[0, y, 0]}>
                <townCylinderGeometry args={[0.055, 0.055, 0.04, 6]} />
                <meshStandardMaterial color="#6a8848" roughness={0.9} />
              </mesh>
            ),
        )}
        <mesh
          position={[0.08, s.height + 0.05, 0]}
          rotation={[0, 0, -0.5]}
        >
          <planeGeometry args={[0.04, 0.3]} />
          <meshStandardMaterial color="#7aa848" roughness={0.85} side={2} />
        </mesh>
        <mesh
          position={[-0.08, s.height + 0.05, 0]}
          rotation={[0, 0, 0.5]}
        >
          <planeGeometry args={[0.04, 0.3]} />
          <meshStandardMaterial color="#7aa848" roughness={0.85} side={2} />
        </mesh>
      </group>
    ))}
    </BakedPiece>
  </group>
);

// JizoStatue — small zen guardian statue (stone figure) dgn moss cap +
// red bib di rim Telaga east. Micro-narrative "ada figur penjaga".
export const JizoStatue = ({ pos = [-5.55, 0, 0.4], rot = 0.3 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    <BakedPiece name="Jizo">
    {/* Foundation stone */}
    <mesh position={[0, 0.04, 0]}>
      <townCylinderGeometry args={[0.12, 0.14, 0.08, 8]} />
      <meshStandardMaterial color="#6a5a48" roughness={0.95} />
    </mesh>
    {/* Body — rounded stone column */}
    <mesh position={[0, 0.22, 0]}>
      <townCylinderGeometry args={[0.08, 0.1, 0.3, 10]} />
      <meshStandardMaterial color="#9a8a78" roughness={0.95} />
    </mesh>
    {/* Head — rounded sphere */}
    <mesh position={[0, 0.42, 0]}>
      <sphereGeometry args={[0.09, 12, 10]} />
      <meshStandardMaterial color="#9a8a78" roughness={0.95} />
    </mesh>
    {/* Red bib — small fabric strip */}
    <mesh position={[0, 0.32, 0.07]} rotation={[0.25, 0, 0]}>
      <planeGeometry args={[0.14, 0.1]} />
      <meshStandardMaterial color="#c43030" roughness={0.7} side={2} />
    </mesh>
    {/* Moss cap on head */}
    <mesh position={[0, 0.5, 0]}>
      <sphereGeometry
        args={[0.07, 8, 5, 0, Math.PI * 2, 0, Math.PI / 3]}
      />
      <meshStandardMaterial color="#5a8048" roughness={0.95} />
    </mesh>
    {/* Subtle face — two eye dots */}
    <mesh position={[-0.03, 0.43, 0.085]}>
      <sphereGeometry args={[0.008, 4, 3]} />
      <meshStandardMaterial color="#2a1810" />
    </mesh>
    <mesh position={[0.03, 0.43, 0.085]}>
      <sphereGeometry args={[0.008, 4, 3]} />
      <meshStandardMaterial color="#2a1810" />
    </mesh>
    </BakedPiece>
  </group>
);

// Torii kit (kota pulih): geometri yang sama dengan torii Menara Jam
// (kit/toriiKit), skala 0,28 → tiang tetap di ±0,55, tinggi ±1,33.
const KitTorii = ({ pos, rot }) => {
  const set = useMemo(() => toriiGeometry({ half: 1.95 }), []);
  useEffect(() => () => Object.values(set).forEach((g) => g.dispose()), [set]);
  const m = petaToriiMaterials();
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {/* Blender sudah diperkecil 0,28; kit diperkecil di sini. */}
      <BakedPiece name="Torii">
        <group scale={0.28}>
          <mesh geometry={set.red} material={m.red} />
          <mesh geometry={set.black} material={m.black} />
          <mesh geometry={set.plaque} material={m.wood} />
          <mesh geometry={set.crest} material={m.gold} />
        </group>
      </BakedPiece>
    </group>
  );
};

// WoodenTorii — Japanese gate frame di approach timur ke WoodenBridge.
// Two vertical posts + kasagi (top beam) + shimaki (lower beam) +
// tablet plaque. Formalize entry, kerasa "ambang sakral."
// Kota pulih → torii kit; sebelum pulih tetap model lama.
export const WoodenTorii = ({ pos = [-4.2, 0, 1.2], rot = -0.35, purified = false }) =>
  purified ? (
    <KitTorii pos={pos} rot={rot} />
  ) : (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Left post */}
    <mesh position={[-0.55, 0.6, 0]}>
      <townCylinderGeometry args={[0.06, 0.07, 1.2, 8]} />
      <meshStandardMaterial color="#8a3828" roughness={0.85} />
    </mesh>
    {/* Right post */}
    <mesh position={[0.55, 0.6, 0]}>
      <townCylinderGeometry args={[0.06, 0.07, 1.2, 8]} />
      <meshStandardMaterial color="#8a3828" roughness={0.85} />
    </mesh>
    {/* Lower beam (shimaki) — horizontal */}
    <mesh position={[0, 1.05, 0]}>
      <townBoxGeometry args={[1.28, 0.08, 0.12]} />
      <meshStandardMaterial color="#8a3828" roughness={0.85} />
    </mesh>
    {/* Tablet plaque between beams */}
    <mesh position={[0, 1.16, 0]}>
      <townBoxGeometry args={[0.2, 0.12, 0.04]} />
      <meshStandardMaterial color="#5a2818" roughness={0.9} />
    </mesh>
    {/* Top beam (kasagi) — wider */}
    <mesh position={[0, 1.3, 0]}>
      <townBoxGeometry args={[1.5, 0.1, 0.14]} />
      <meshStandardMaterial color="#7a2818" roughness={0.85} />
    </mesh>
    {/* Top beam end caps (upturn) */}
    <mesh position={[-0.78, 1.32, 0]} rotation={[0, 0, 0.18]}>
      <townBoxGeometry args={[0.14, 0.08, 0.14]} />
      <meshStandardMaterial color="#7a2818" roughness={0.85} />
    </mesh>
    <mesh position={[0.78, 1.32, 0]} rotation={[0, 0, -0.18]}>
      <townBoxGeometry args={[0.14, 0.08, 0.14]} />
      <meshStandardMaterial color="#7a2818" roughness={0.85} />
    </mesh>
  </group>
  );

// KoiShadows — 3 koi (orange + cream) berenang slowly di permukaan
// air Telaga. Stretched ellipsoid, circular paths beda radius/speed.
// Sense of life returning to water.
const KOI_CENTER = [-7, 0.33, -1];
const KOI_DEFS = [
  {
    offset: [0, 0],
    radius: 1.0,
    speed: 0.18,
    phase: 0,
    color: '#d8602c',
    scale: [0.18, 0.04, 0.08],
  },
  {
    offset: [-0.3, 0.2],
    radius: 0.7,
    speed: -0.22,
    phase: 1.5,
    color: '#f4e8d0',
    scale: [0.16, 0.04, 0.075],
  },
  {
    offset: [0.4, -0.3],
    radius: 1.2,
    speed: 0.14,
    phase: 3.0,
    color: '#c84020',
    scale: [0.2, 0.04, 0.085],
  },
  // Boost +2 koi — additional fish supaya kolam kerasa lebih hidup
  {
    offset: [-0.5, -0.4],
    radius: 0.85,
    speed: 0.26,
    phase: 0.7,
    color: '#e8d048',  // golden yellow koi
    scale: [0.14, 0.035, 0.065],
  },
  {
    offset: [0.6, 0.1],
    radius: 1.05,
    speed: -0.16,
    phase: 2.3,
    color: '#3a4858',  // dark gray koi (smaller)
    scale: [0.13, 0.035, 0.06],
  },
];
export const KoiShadows = () => {
  const refs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    KOI_DEFS.forEach((def, i) => {
      const ref = refs.current[i];
      if (!ref) return;
      const angle = t * def.speed + def.phase;
      ref.position.x =
        KOI_CENTER[0] + def.offset[0] + Math.cos(angle) * def.radius;
      ref.position.z =
        KOI_CENTER[2] + def.offset[1] + Math.sin(angle) * def.radius;
      // Tail wag — body scale.z oscillates lateral (perpendicular ke
      // swim direction), simulate fish tail+body wave. Frequency 3Hz
      // (typical fish tail beat). Amplitude 15% body width.
      const tailWag = 1 + Math.sin(t * 3 + def.phase * 2) * 0.15;
      ref.scale.z = def.scale[2] * tailWag;
      ref.rotation.y = -angle + (def.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
    });
  });
  return (
    <>
      {KOI_DEFS.map((def, i) => (
        <mesh
          key={`koi-${i}`}
          ref={(r) => (refs.current[i] = r)}
          position={[KOI_CENTER[0], KOI_CENTER[1], KOI_CENTER[2]]}
          scale={def.scale}
        >
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial
            color={def.color}
            roughness={0.6}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </>
  );
};

// WaterRipples — 5 concentric ring animations di permukaan air Telaga,
// staggered phase per slot. Grow + fade per cycle. Sense of life
// beneath water tanpa nambah static mesh clutter.
const RIPPLE_SLOTS = [
  [-6.5, 0.34, -1.0],
  [-7.3, 0.34, -1.5],
  [-6.8, 0.34, -0.4],
  [-7.8, 0.34, -0.8],
  [-6.2, 0.34, -1.8],
];
export const WaterRipples = () => {
  const ringRefs = useRef([]);
  const matRefs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    RIPPLE_SLOTS.forEach((_, i) => {
      const ring = ringRefs.current[i];
      const mat = matRefs.current[i];
      if (!ring || !mat) return;
      const cycle = 6.5;
      const phase = i * 1.3;
      const localT = (t + phase) % cycle;
      if (localT < 3.5) {
        const u = localT / 3.5;
        const scale = 0.2 + u * 1.0;
        ring.scale.set(scale, 1, scale);
        mat.opacity = (1 - u) * 0.5;
      } else {
        mat.opacity = 0;
      }
    });
  });
  return (
    <>
      {RIPPLE_SLOTS.map((pos, i) => (
        <mesh
          key={`ripple-${i}`}
          ref={(r) => (ringRefs.current[i] = r)}
          position={pos}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.25, 0.3, 24]} />
          <meshBasicMaterial
            ref={(m) => (matRefs.current[i] = m)}
            color="#cce8f0"
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
};

// WaterMist — thin haze planes low di permukaan air Telaga. Atmospheric
// dawn-mist effect, drift slow. Low opacity stacked planes kasih
// volumetric feel tanpa shader cost.
const MIST_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 + ((i * 23) % 9) * 0.1;
    const r = 0.4 + ((i * 11) % 7) * 0.18;
    arr.push({
      basePos: [
        -7 + Math.cos(angle) * r,
        0.45 + ((i * 7) % 4) * 0.05,
        -1 + Math.sin(angle) * r,
      ],
      scale: 0.35 + ((i * 13) % 5) * 0.1,
      driftSpeed: 0.04 + ((i * 5) % 7) * 0.01,
      phase: (i * 17) % 10,
      rotZ: ((i * 19) % 6) * 0.3,
    });
  }
  return arr;
})();
export const WaterMist = () => {
  const refs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    MIST_DEFS.forEach((def, i) => {
      const ref = refs.current[i];
      if (!ref) return;
      ref.position.x =
        def.basePos[0] + Math.sin(t * def.driftSpeed + def.phase) * 0.15;
      ref.position.z =
        def.basePos[2] + Math.cos(t * def.driftSpeed + def.phase) * 0.15;
      ref.position.y =
        def.basePos[1] + Math.sin(t * 0.3 + def.phase) * 0.03;
    });
  });
  return (
    <>
      {MIST_DEFS.map((def, i) => (
        <mesh
          key={`mist-${i}`}
          ref={(r) => (refs.current[i] = r)}
          position={def.basePos}
          rotation={[-Math.PI / 2, 0, def.rotZ]}
          scale={[def.scale, 1, def.scale]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            color="#d8e8f0"
            transparent
            opacity={0.08}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
};

// MossyRimStones — 7 batu kecil moss-covered di pinggir rim Telaga.
// Cobble-size, low profile (BUKAN vertical kayak MossyBoulders outer).
// Natural transition antara grass dan water-edge.
const MOSSY_RIM_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + 0.4;
    const r = 1.72 + ((i * 11) % 4) * 0.04;
    arr.push({
      pos: [-7 + Math.cos(angle) * r, 0.04, -1 + Math.sin(angle) * r],
      scale: [
        0.28 + ((i * 13) % 5) * 0.05,
        0.18 + ((i * 17) % 5) * 0.04,
        0.32 + ((i * 19) % 5) * 0.06,
      ],
      rot: ((i * 29) % 360) * (Math.PI / 180),
    });
  }
  return arr;
})();
export const MossyRimStones = () => (
  <BakedPiece name="BatuTepi">
    {MOSSY_RIM_DEFS.map((s, i) => (
      // Batu kit berlumut (dulu bola + tudung lumut setengah bola).
      // rockGeometry berjari-jari 0,5, jadi skala dikali 2 supaya ukuran
      // sama dengan bola satuan lama. Ambang lumut 0,62 (dulu 0,45:
      // hampir seluruh batu hijau datar); sekarang lumut hanya bercak
      // di puncak dan batunya tetap terbaca sebagai batu.
      <mesh
        key={`rimstone-${i}`}
        position={s.pos}
        rotation={[0, s.rot, 0]}
        scale={[s.scale[0] * 2, s.scale[1] * 2.4, s.scale[2] * 2]}
        geometry={mossyRockGeometry(40 + i, { moss: 0.62 })}
      >
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
    ))}
  </BakedPiece>
);

// WoodenSignpost (kanban) — papan kayu kecil di samping torii. Post +
// plaque + roof cap + 2 etched lines (faux text). Signpost vibe untuk
// Telaga Harapan, formalize area sacred.
export const WoodenSignpost = ({ pos = [-3.4, 0, 1.0], rot = -0.3 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    <BakedPiece name="Papan">
    {/* Post */}
    <mesh position={[0, 0.4, 0]}>
      <townBoxGeometry args={[0.06, 0.8, 0.06]} />
      <meshStandardMaterial color="#6a4828" roughness={0.9} />
    </mesh>
    {/* Plaque (kanban board) */}
    <mesh position={[0, 0.72, 0.05]}>
      <townBoxGeometry args={[0.32, 0.2, 0.025]} />
      <meshStandardMaterial color="#9a6840" roughness={0.85} />
    </mesh>
    {/* Top roof cap */}
    <mesh position={[0, 0.85, 0.05]}>
      <townBoxGeometry args={[0.36, 0.04, 0.09]} />
      <meshStandardMaterial color="#5a3818" roughness={0.9} />
    </mesh>
    {/* Etched lines (faux text rows) */}
    <mesh position={[0, 0.76, 0.064]}>
      <planeGeometry args={[0.22, 0.02]} />
      <meshStandardMaterial color="#3a2010" roughness={0.95} />
    </mesh>
    <mesh position={[0, 0.71, 0.064]}>
      <planeGeometry args={[0.16, 0.015]} />
      <meshStandardMaterial color="#3a2010" roughness={0.95} />
    </mesh>
    <mesh position={[0, 0.67, 0.064]}>
      <planeGeometry args={[0.18, 0.015]} />
      <meshStandardMaterial color="#3a2010" roughness={0.95} />
    </mesh>
    </BakedPiece>
  </group>
);

// StoneBirdbath — fokal kecil dekat CenterTree (utara, jalan menuju
// gerbang). Cup-shape stone basin dgn water reflection inside (calm
// pool). Tempat berhenti, "ada burung yg minum di sini". Subtle water
// ripple via useFrame opacity pulse.
export const StoneBirdbath = ({ pos = [-1.8, 0, 1.5] }) => {
  const waterMatRef = useRef();
  useFrame((state) => {
    if (!waterMatRef.current) return;
    const t = state.clock.elapsedTime;
    waterMatRef.current.emissiveIntensity =
      0.18 + Math.sin(t * 0.5) * 0.05;
  });
  return (
    <group position={pos}>
      <BakedPiece name="Tempayan">
      {/* Pedestal base — wider bottom */}
      <mesh position={[0, 0.06, 0]}>
        <townCylinderGeometry args={[0.22, 0.26, 0.12, 10]} />
        <meshStandardMaterial color="#7a6850" roughness={1} />
      </mesh>
      {/* Column shaft */}
      <mesh position={[0, 0.28, 0]}>
        <townCylinderGeometry args={[0.1, 0.13, 0.32, 10]} />
        <meshStandardMaterial color="#8a7860" roughness={0.95} />
      </mesh>
      {/* Cup basin outer */}
      <mesh position={[0, 0.5, 0]}>
        <townCylinderGeometry args={[0.32, 0.24, 0.12, 16]} />
        <meshStandardMaterial color="#9a8870" roughness={0.9} />
      </mesh>
      {/* Cup basin inner rim — slightly recessed */}
      <mesh position={[0, 0.55, 0]}>
        <townCylinderGeometry args={[0.28, 0.28, 0.04, 16]} />
        <meshStandardMaterial color="#7a6850" roughness={0.95} />
      </mesh>
      </BakedPiece>
      {/* Water inside — soft blue disc dgn emissive subtle (sky reflection
          feel) */}
      <mesh position={[0, 0.575, 0]}>
        <townCylinderGeometry args={[0.26, 0.26, 0.02, 16]} />
        <meshStandardMaterial
          ref={waterMatRef}
          color="#8ab8d0"
          emissive="#6a8aa0"
          emissiveIntensity={0.2}
          roughness={0.3}
          metalness={0.25}
          transparent
          opacity={0.85}
        />
      </mesh>
    </group>
  );
};
