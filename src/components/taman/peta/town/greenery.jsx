/**
 * Peta — Tanaman kota yang tumbuh kembali: rumput, bunga, semak, sulur, jamur, batu berlumut.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MAP_THRESHOLDS } from '../constants';
import { flowerHeadGeometry } from '../../kit/flowerHead';
import { BakedPiece } from '../../kit/BakedProps';
import { inKota, railDist } from '../linimasa/layout';

// FlowerClusters — purified-only. ~24 small flower bouquet clusters
// scatter di outer ring + petak-adjacent area. Tiap cluster = 1 stem
// (thin green cylinder) + 3 petal spheres di top dgn warna acak dari
// palette (peach apricot, soft pink, cream white, warm amber).
// Deterministic seed via index supaya stable layout tiap render.
const FLOWER_PALETTE = [
  '#f4a8a0', // peach apricot
  '#f8c4a0', // soft peach
  '#fbd8d8', // soft pink
  '#fff0d8', // cream
  '#f4b890', // warm amber
  '#e88a98', // dusty rose
];
const FLOWER_CLUSTER_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 42; i++) {
    const angle =
      (i / 42) * Math.PI * 2 + ((i * 19) % 13) * 0.09;
    // Radius distribution mixed: inner near hex edge, outer in ring,
    // a few near the dome-perpustakaan / telaga / pohon path edges.
    const band = i % 7;
    let r;
    if (band < 2) r = 6 + ((i * 7) % 5) * 0.5; // inner edge
    else if (band < 5) r = 10.5 + ((i * 11) % 9) * 0.6; // outer ring
    else r = 8 + ((i * 13) % 5) * 0.4; // intermediate
    const tilt = ((i * 29) % 12) * 0.04 - 0.2;
    arr.push({
      pos: [Math.cos(angle) * r, 0, Math.sin(angle) * r],
      scale: 0.7 + ((i * 13) % 5) * 0.15,
      tilt,
      swayPhase: ((i * 41) % 100) * 0.063,
      colors: [
        FLOWER_PALETTE[i % FLOWER_PALETTE.length],
        FLOWER_PALETTE[(i + 2) % FLOWER_PALETTE.length],
        FLOWER_PALETTE[(i + 4) % FLOWER_PALETTE.length],
      ],
    });
  }
  return arr;
})();
// Subtle wind sway — rotation.z oscillates around base tilt dgn phase
// per cluster (deterministic seed) supaya gak in-sync, kerasa angin
// bertiup pelan natural.
const FLOWER_BLOOMS = [
  { p: [0, 0.38, 0], r: [0.12, 0.3, 0], s: 0.085 },
  { p: [0.06, 0.355, 0.04], r: [-0.25, 1.4, 0.35], s: 0.064 },
  { p: [-0.05, 0.35, -0.04], r: [0.3, 2.6, -0.3], s: 0.058 },
];
const FlowerCluster = ({ pos, scale, tilt, swayPhase, colors }) => {
  const groupRef = useRef();
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.z = tilt + Math.sin(t * 0.8 + swayPhase) * 0.08;
  });
  return (
    <group ref={groupRef} position={pos} scale={scale} rotation={[0, 0, tilt]}>
      {/* Stem — thin tall green cylinder */}
      <mesh position={[0, 0.18, 0]}>
        <townCylinderGeometry args={[0.012, 0.018, 0.36, 5]} />
        <meshStandardMaterial color="#4a6838" roughness={0.95} />
      </mesh>
      {/* 2 small leaves di mid-stem */}
      <mesh position={[0.05, 0.15, 0]} rotation={[0, 0, -0.6]}>
        <townBoxGeometry args={[0.08, 0.025, 0.015]} />
        <meshStandardMaterial color="#5a7a48" roughness={0.95} />
      </mesh>
      <mesh position={[-0.05, 0.2, 0.02]} rotation={[0, 0, 0.7]}>
        <townBoxGeometry args={[0.07, 0.022, 0.015]} />
        <meshStandardMaterial color="#5a7a48" roughness={0.95} />
      </mesh>
      {/* 3 bunga lima kelopak di ujung tangkai (dulu bola polos yang di
          tinggi mata terlihat seperti bola melayang). */}
      {FLOWER_BLOOMS.map((b, i) => (
        <mesh
          key={`bloom-${i}`}
          position={b.p}
          rotation={b.r}
          scale={b.s}
          geometry={flowerHeadGeometry(colors[i])}
        >
          <meshStandardMaterial
            vertexColors
            emissive={colors[i]}
            emissiveIntensity={0.1}
            roughness={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
};
// Bunga yang jatuh di rel Kereta Kenangan atau di Stasiun Kota dilewati.
const FLOWER_CLUSTERS_CLEAR = FLOWER_CLUSTER_DEFS.filter(
  ({ pos: [x, , z] }) => railDist(x, z) > 0.9 && !inKota(x, z, 0.3),
);
export const FlowerClusters = ({ isMobile = false }) => {
  const defs = isMobile
    ? FLOWER_CLUSTERS_CLEAR.slice(0, 22)
    : FLOWER_CLUSTERS_CLEAR;
  return (
    <>
      {defs.map((d, i) => (
        <FlowerCluster key={`flower-${i}`} {...d} />
      ))}
    </>
  );
};

// GrassBlades — purified-only. Thin vertical green plane sprites
// scattered di outer ring, kasih hint "rumput tumbuh segar lagi". Tinggi
// rendah (0.12-0.2y) supaya gak crowding peta — accent texture, bukan
// hero element. Deterministic seed. Subtle Z sway via parent useFrame +
// refs array, phase per blade supaya rumputnya kerasa ditiup angin.
const GRASS_BLADE_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 40; i++) {
    const angle =
      (i / 40) * Math.PI * 2 + ((i * 7) % 11) * 0.08;
    const r = 9.8 + ((i * 13) % 9) * 0.5;
    arr.push({
      pos: [Math.cos(angle) * r, 0.06, Math.sin(angle) * r],
      rot: ((i * 31) % 360) * (Math.PI / 180),
      height: 0.12 + ((i * 17) % 5) * 0.02,
      swayPhase: ((i * 53) % 100) * 0.063,
    });
  }
  return arr;
})();
export const GrassBlades = ({ isMobile = false }) => {
  const defs = isMobile
    ? GRASS_BLADE_DEFS.slice(0, 20)
    : GRASS_BLADE_DEFS;
  const refs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.rotation.z = Math.sin(t * 1.1 + defs[i].swayPhase) * 0.12;
    });
  });
  return (
    <>
      {defs.map((d, i) => (
        <mesh
          key={`grass-${i}`}
          ref={(el) => (refs.current[i] = el)}
          position={d.pos}
          rotation={[0, d.rot, 0]}
        >
          <planeGeometry args={[0.05, d.height]} />
          <meshStandardMaterial
            color="#5a7848"
            roughness={1}
            side={2}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </>
  );
};

// SaplingCluster — small sapling + scrub bushes di sparse tiers (m3).
// Beda dari ProgressiveTrees (outer ring) — SaplingCluster di inner
// area dekat petak ring, fill the gap di m3 yang cuma 2 elements.
// SAPLING_CLUSTER_DEFS — safe zones avoid landmark overlaps:
//   Avoid: AirMancur (-3,3.5) r<1.8, Lorong (|x|<1.5, z 0..9),
//          Center r<2.5, Telaga/Arsip/Menara/Panggung r<2.5
const SAPLING_CLUSTER_DEFS = [
  { x: -5, z: 2.5, seed: 1 },      // west, clear of Telaga + AirMancur
  { x: 3, z: 3.5, seed: 2 },       // east interior, clear of Panggung
  { x: -4, z: -3, seed: 3 },       // northwest, clear of Telaga
  { x: 4, z: -3, seed: 4 },        // northeast, clear of Arsip
  { x: -3, z: -5.5, seed: 5 },     // north, clear of Menara
  { x: 3, z: -5.5, seed: 6 },      // north, clear of Menara
];
export const SaplingCluster = () => (
  <>
    {SAPLING_CLUSTER_DEFS.map((s, i) => (
      <group
        key={`sapling-${i}`}
        position={[s.x, 0, s.z]}
        rotation={[0, ((s.seed * 17) % 100) / 16, 0]}
      >
        <BakedPiece name="Semai">
        {/* Thin sapling stem */}
        <mesh position={[0, 0.18, 0]}>
          <townCylinderGeometry args={[0.025, 0.035, 0.36, 5]} />
          <meshStandardMaterial color="#5a3a20" roughness={0.95} />
        </mesh>
        {/* Few leaves clustered di top */}
        <mesh position={[0, 0.4, 0]}>
          <sphereGeometry args={[0.13, 6, 5]} />
          <meshStandardMaterial
            color="#5a8838"
            emissive="#2a4a20"
            emissiveIntensity={0.13}
            roughness={0.85}
          />
        </mesh>
        {/* Lower scrub bush — separate small sphere di tanah */}
        <mesh position={[0.18, 0.08, 0.1]}>
          <sphereGeometry args={[0.13, 6, 5]} />
          <meshStandardMaterial
            color="#4a7838"
            emissive="#2a4a20"
            emissiveIntensity={0.12}
            roughness={0.85}
          />
        </mesh>
        {/* Second scrub bush opposite side */}
        <mesh position={[-0.16, 0.07, -0.12]}>
          <sphereGeometry args={[0.11, 6, 5]} />
          <meshStandardMaterial
            color="#5a8838"
            emissive="#2a5020"
            emissiveIntensity={0.12}
            roughness={0.85}
          />
        </mesh>
        </BakedPiece>
      </group>
    ))}
  </>
);

// FirstBloom (m2.5, count >= 2500) — micro-reveal di gap 2000-3000.
// 4 sprout super kecil sepanjang path gerbang→plaza, kasih sinyal
// "tanda kehidupan pertama" sebelum grass + moss reveal di r4Unlock
// (3000). Tanpa ini, user pertama lewat gerbang ke peta di count 2000
// disambut drought pure — hook gak earned. Sprout sengaja minimum (1
// stem + 1 bud kecil) supaya "tanda" bukan "field" — biar reveal
// SaplingCluster di 3000 tetap kerasa lebih besar.
const FIRST_BLOOM_DEFS = [
  { pos: [-1.5, 0, 6], hue: '#7aa848' },   // west of lorong, dekat gerbang
  { pos: [1.5, 0, 6], hue: '#688838' },    // east of lorong, dekat gerbang
  { pos: [-2.5, 0, 0.5], hue: '#7aa848' }, // mid-west, di luar plaza
  { pos: [2.5, 0, 0.5], hue: '#688838' },  // mid-east, di luar plaza
];
export const FirstBloom = ({ count }) => {
  if (count < MAP_THRESHOLDS.firstBloom) return null;
  // Sembunyiin lagi kalau SaplingCluster udah muncul (r4Unlock=3000) —
  // tier reveal yang lebih besar take over, gak perlu redundant.
  if (count >= MAP_THRESHOLDS.r4Unlock) return null;
  return (
    <>
      {FIRST_BLOOM_DEFS.map((d, i) => (
        <group key={`fb-${i}`} position={d.pos}>
          {/* Thin stem */}
          <mesh position={[0, 0.1, 0]}>
            <townCylinderGeometry args={[0.012, 0.018, 0.2, 5]} />
            <meshStandardMaterial color="#4a6a30" roughness={0.95} />
          </mesh>
          {/* Tiny bud */}
          <mesh position={[0, 0.22, 0]}>
            <sphereGeometry args={[0.05, 6, 5]} />
            <meshStandardMaterial
              color={d.hue}
              emissive={d.hue}
              emissiveIntensity={0.12}
              roughness={0.85}
            />
          </mesh>
        </group>
      ))}
    </>
  );
};

// MossyBoulders — 7 rounded boulders dgn moss patch on top, scatter di
// outer ring radius 12-16. Kasih grounded weight & texture variety —
// outer ring biar gak all-soft (flowers + grass terus). Deterministic
// seed for stable layout. Each boulder = sphere dgn non-uniform scale
// + small moss disc on top.
const MOSSY_BOULDER_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 7; i++) {
    const angle =
      (i / 7) * Math.PI * 2 + ((i * 23) % 9) * 0.1;
    const r = 12 + ((i * 11) % 5);
    arr.push({
      pos: [Math.cos(angle) * r, 0.25, Math.sin(angle) * r],
      scale: [
        0.45 + ((i * 13) % 5) * 0.08,
        0.32 + ((i * 17) % 5) * 0.06,
        0.45 + ((i * 19) % 5) * 0.08,
      ],
      rot: ((i * 29) % 360) * (Math.PI / 180),
    });
  }
  return arr;
})();
const MossyBoulder = ({ pos, scale, rot, idx = 0 }) => (
  <group position={pos} rotation={[0, rot, 0]} scale={scale}>
    <BakedPiece name={`Batu${idx % 2}`}>
    {/* Boulder body — rounded sphere */}
    <mesh>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial color="#6a6052" roughness={1} />
    </mesh>
    {/* Moss patch on top — flat-ish dome dgn green tone */}
    <mesh position={[0, 0.55, 0]} scale={[0.95, 0.4, 0.95]}>
      <sphereGeometry args={[1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial
        color="#5a7038"
        emissive="#4a5828"
        emissiveIntensity={0.08}
        roughness={1}
      />
    </mesh>
    </BakedPiece>
  </group>
);
export const MossyBoulders = ({ isMobile = false }) => {
  const defs = isMobile
    ? MOSSY_BOULDER_DEFS.slice(0, 4)
    : MOSSY_BOULDER_DEFS;
  return (
    <>
      {defs.map((d, i) => (
        <MossyBoulder key={`mb-${i}`} {...d} idx={i} />
      ))}
    </>
  );
};

// VineDrape — hanging vines + small leaves attached ke target position.
// Cluster 3-4 vertical thin strands dgn leaf nodes scattered. Pakai di
// CityRuins + Perpustakaan corners — "kehidupan literally merangkak
// balik" via tanaman creep.
const VineDrape = ({ pos, length = 0.8, leafCount = 4 }) => {
  const leaves = useMemo(() => {
    const arr = [];
    for (let i = 0; i < leafCount; i++) {
      arr.push({
        y: -((i + 1) / (leafCount + 1)) * length,
        offsetX: ((i * 13) % 5) * 0.02 - 0.04,
        offsetZ: ((i * 17) % 5) * 0.02 - 0.04,
        rot: ((i * 41) % 360) * (Math.PI / 180),
      });
    }
    return arr;
  }, [leafCount, length]);
  return (
    <group position={pos}>
      <BakedPiece name="Sulur" scale={[1, length / 0.8, 1]}>
      {/* Main vine strand — thin vertical cylinder */}
      <mesh position={[0, -length / 2, 0]}>
        <townCylinderGeometry args={[0.008, 0.008, length, 5]} />
        <meshStandardMaterial color="#4a6028" roughness={0.95} />
      </mesh>
      {/* Side strand offset */}
      <mesh position={[0.04, -length / 2 - 0.05, 0.02]}>
        <townCylinderGeometry args={[0.006, 0.006, length * 0.85, 5]} />
        <meshStandardMaterial color="#5a7038" roughness={0.95} />
      </mesh>
      {/* Leaves — small flat planes along the strand */}
      {leaves.map((l, i) => (
        <mesh
          key={`leaf-${i}`}
          position={[l.offsetX, l.y, l.offsetZ]}
          rotation={[0, l.rot, 0.3]}
        >
          <townBoxGeometry args={[0.06, 0.02, 0.04]} />
          <meshStandardMaterial
            color="#5a7838"
            roughness={0.9}
          />
        </mesh>
      ))}
      </BakedPiece>
    </group>
  );
};
// VineCreeps — 6 vine drapes scattered di tepi CityRuins (yg ada di
// luar hex ring). Deterministic pos dari outer radius 14-18.
const VINE_CREEP_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + ((i * 19) % 7) * 0.13;
    const r = 13 + ((i * 11) % 5);
    arr.push({
      pos: [Math.cos(angle) * r, 1.6 + ((i * 13) % 4) * 0.3, Math.sin(angle) * r],
      length: 0.7 + ((i * 17) % 5) * 0.12,
      leafCount: 3 + (i % 3),
    });
  }
  return arr;
})();
export const VineCreeps = () => (
  <>
    {VINE_CREEP_DEFS.map((v, i) => (
      <VineDrape key={`vine-${i}`} {...v} />
    ))}
  </>
);

// WildflowerBush — shrub-shape (rounded foliage sphere) dgn cluster
// petal blooms densely packed di atas. Beda dari FlowerCluster (single
// stem) — ini volume bush 0.4-0.6 radius. 4-6 di pinggir peta sebagai
// "patches of wild garden growth".
const WILDFLOWER_BUSH_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + ((i * 23) % 11) * 0.16;
    const r = 9 + ((i * 13) % 4);
    // Semak ke-3 jatuh tepat di depan pintu rumah barat [-11, 2.5] (warga
    // yang pulang menabraknya): digeser ke samping rumah.
    const pos = i === 2 ? [-12.1, 0, 3.2] : [Math.cos(angle) * r, 0, Math.sin(angle) * r];
    arr.push({
      pos,
      scale: 0.85 + ((i * 11) % 5) * 0.1,
      bloomColor: FLOWER_PALETTE[i % FLOWER_PALETTE.length],
      accentColor: FLOWER_PALETTE[(i + 3) % FLOWER_PALETTE.length],
    });
  }
  return arr;
})();
const WildflowerBush = ({ pos, scale, bloomColor, accentColor, idx = 0 }) => (
  <group position={pos} scale={scale}>
    <BakedPiece name={`SemakBunga${idx}`}>
    {/* Foliage base — green rounded sphere (squashed) */}
    <mesh position={[0, 0.18, 0]} scale={[1, 0.7, 1]}>
      <sphereGeometry args={[0.36, 12, 8]} />
      <meshStandardMaterial color="#4a6028" roughness={0.95} />
    </mesh>
    <mesh position={[0.12, 0.22, 0.08]} scale={[0.85, 0.65, 0.85]}>
      <sphereGeometry args={[0.3, 10, 8]} />
      <meshStandardMaterial color="#5a7038" roughness={0.95} />
    </mesh>
    {/* Bloom cluster atas — multiple petal spheres densely packed */}
    {[
      [0, 0.36, 0],
      [0.14, 0.34, 0.08],
      [-0.14, 0.34, -0.08],
      [0.08, 0.38, -0.12],
      [-0.08, 0.32, 0.14],
    ].map((p, i) => (
      <mesh key={`bloom-${i}`} position={p}>
        <sphereGeometry args={[0.08 + (i % 2) * 0.02, 8, 6]} />
        <meshStandardMaterial
          color={i % 2 === 0 ? bloomColor : accentColor}
          emissive={i % 2 === 0 ? bloomColor : accentColor}
          emissiveIntensity={0.2}
          roughness={0.6}
        />
      </mesh>
    ))}
    </BakedPiece>
  </group>
);
export const WildflowerBushes = ({ isMobile = false }) => {
  const defs = isMobile
    ? WILDFLOWER_BUSH_DEFS.slice(0, 3)
    : WILDFLOWER_BUSH_DEFS;
  return (
    <>
      {defs.map((b, i) => (
        <WildflowerBush key={`wfb-${i}`} {...b} idx={i} />
      ))}
    </>
  );
};

// MushroomCluster — purified-only fairy-tale touch di base DeadTrees.
// 3-4 small mushroom (stem + cap) per cluster, varied size + tilt.
// Tones orange/cream/warm peach, kerasa hutan fairy-tale subtle.
const Mushroom = ({ pos, scale = 1, tilt = 0, capColor = '#d48050', cap = 0 }) => (
  <group position={pos} scale={scale} rotation={[0, 0, tilt]}>
    <BakedPiece name={`Jamur${cap}`}>
    {/* Stem — cream cylinder */}
    <mesh position={[0, 0.06, 0]}>
      <townCylinderGeometry args={[0.03, 0.035, 0.12, 6]} />
      <meshStandardMaterial color="#f0e0c8" roughness={0.9} />
    </mesh>
    {/* Cap — half-sphere dome */}
    <mesh position={[0, 0.14, 0]}>
      <sphereGeometry args={[0.07, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial
        color={capColor}
        emissive={capColor}
        emissiveIntensity={0.12}
        roughness={0.7}
      />
    </mesh>
    </BakedPiece>
  </group>
);
const MUSHROOM_CLUSTER_DEFS = (() => {
  const arr = [];
  // 5 clusters di pos dekat DeadTree positions (sample from DEAD_TREE_DEFS
  // tapi offset tipis ke samping supaya gak overlap trunk)
  const clusterPositions = [
    [-9, 0, -4.5],
    [4.5, 0, 8.5],
    [9.5, 0, 4],
    [-4, 0, -10],
    [-7, 0, 7],
  ];
  clusterPositions.forEach((basePos, ci) => {
    const colors = ['#d48050', '#e09060', '#c87045'];
    const cluster = [];
    const count = 3 + (ci % 2);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const r = 0.18 + ((i * 11) % 3) * 0.05;
      cluster.push({
        pos: [
          basePos[0] + Math.cos(angle) * r,
          0,
          basePos[2] + Math.sin(angle) * r,
        ],
        scale: 0.7 + ((i * 13) % 4) * 0.15,
        tilt: ((i * 17) % 5) * 0.06 - 0.12,
        capColor: colors[i % colors.length],
        cap: i % colors.length,
      });
    }
    arr.push(cluster);
  });
  return arr;
})();
export const MushroomClusters = () => (
  <>
    {MUSHROOM_CLUSTER_DEFS.flat().map((m, i) => (
      <Mushroom key={`mush-${i}`} {...m} />
    ))}
  </>
);
