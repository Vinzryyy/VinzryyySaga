/**
 * Peta — Era kering: reruntuhan kota, rumah runtuh, tembok roboh, gerobak terguling, bendera sobek, pohon patah.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

// Ruined-city silhouettes di horizon — pillar, broken column, arch,
// tower, wall, distributed di luar drought ring (radius 22-30). Kasih
// sense "dunia luar = sisa peradaban yg runtuh, taman ini oasis di
// tengahnya". Tone deep dusky rose/plum supaya recede ke fog. Mixed
// shapes biar gak monotone — 14 ruins, 5 type variant deterministic.
const RUIN_TYPES = ['pillar', 'broken_column', 'arch', 'tower', 'wall'];
const RUIN_COLORS = ['#3a2535', '#2e2030', '#4a3540'];
const RUIN_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + ((i * 19) % 9) * 0.07;
    const r = 22 + ((i * 13) % 8);
    arr.push({
      pos: [Math.cos(angle) * r, 0, Math.sin(angle) * r],
      type: RUIN_TYPES[i % RUIN_TYPES.length],
      height: 2.2 + ((i * 11) % 6) * 0.55,
      width: 0.45 + ((i * 7) % 4) * 0.18,
      color: RUIN_COLORS[(i * 5) % RUIN_COLORS.length],
      rot: ((i * 23) % 360) * (Math.PI / 180),
    });
  }
  return arr;
})();

const Ruin = ({ pos, type, height, width, color, rot }) => {
  let body = null;
  switch (type) {
    case 'pillar': {
      body = (
        <mesh position={[0, height / 2, 0]}>
          <townCylinderGeometry args={[width * 0.55, width * 0.7, height, 8]} />
          <meshStandardMaterial color={color} roughness={1} />
        </mesh>
      );
      break;
    }
    case 'broken_column': {
      const colH = height * 0.7;
      body = (
        <>
          <mesh position={[0, colH / 2, 0]}>
            <townCylinderGeometry args={[width * 0.55, width * 0.7, colH, 8]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
          {/* Jagged broken top — tilted slab */}
          <mesh position={[0, colH + 0.12, 0]} rotation={[0.3, 0, 0.22]}>
            <townBoxGeometry args={[width * 1.4, 0.28, width * 1.4]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
        </>
      );
      break;
    }
    case 'arch': {
      const span = width * 3;
      const pH = height * 0.8;
      const pR = width * 0.42;
      body = (
        <>
          <mesh position={[-span / 2, pH / 2, 0]}>
            <townCylinderGeometry args={[pR, pR * 1.1, pH, 8]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
          <mesh position={[span / 2, pH / 2, 0]}>
            <townCylinderGeometry args={[pR, pR * 1.1, pH, 8]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
          {/* Lintel — bridging top */}
          <mesh position={[0, pH + 0.22, 0]}>
            <townBoxGeometry args={[span + pR * 2.2, 0.42, pR * 1.6]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
        </>
      );
      break;
    }
    case 'tower': {
      const tw = width * 1.5;
      const tH = height * 0.9;
      body = (
        <>
          <mesh position={[0, tH / 2, 0]}>
            <townBoxGeometry args={[tw, tH, tw]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
          {/* Crown — smaller stacked box, eroded look */}
          <mesh position={[0, tH + 0.32, 0]}>
            <townBoxGeometry args={[tw * 0.72, 0.6, tw * 0.72]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
        </>
      );
      break;
    }
    case 'wall': {
      const wW = width * 4;
      const wH = height * 0.55;
      body = (
        <>
          <mesh position={[0, wH / 2, 0]}>
            <townBoxGeometry args={[wW, wH, width * 0.5]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
          {/* Broken higher segment di salah satu sisi */}
          <mesh position={[-wW / 3, wH + 0.28, 0]}>
            <townBoxGeometry args={[wW * 0.32, 0.55, width * 0.5]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
        </>
      );
      break;
    }
    default:
      return null;
  }
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {body}
    </group>
  );
};

export const CityRuins = ({ isMobile = false }) => {
  // Mobile cull: 14 → 8 ruins (entries paling kerasa di silhouette)
  const list = isMobile ? RUIN_DEFS.slice(0, 8) : RUIN_DEFS;
  return (
    <>
      {list.map((r, i) => (
        <Ruin key={`ruin-${i}`} {...r} />
      ))}
    </>
  );
};

// DistantCityRuins — layer kedua di radius 40-50 (di belakang CityRuins
// 22-30). Mostly fog-absorbed silhouette (fog far=38), kerasa kota
// sprawl jauh, depth atmospheric. Simple box shapes, single dark color,
// no variation detail — pure silhouette role.
const DISTANT_RUIN_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2 + ((i * 23) % 11) * 0.05;
    const r = 40 + ((i * 17) % 10);
    arr.push({
      pos: [Math.cos(angle) * r, 0, Math.sin(angle) * r],
      h: 0.8 + ((i * 7) % 18) * 0.1, // 0.8-2.6 range
      w: 0.6 + ((i * 11) % 7) * 0.15, // 0.6-1.5 range
      rot: ((i * 13) % 31) * 0.1,
    });
  }
  return arr;
})();
export const DistantCityRuins = ({ isMobile = false }) => {
  // Mobile cull: 28 → 16
  const list = isMobile
    ? DISTANT_RUIN_DEFS.slice(0, 16)
    : DISTANT_RUIN_DEFS;
  return (
    <>
      {list.map((r, i) => (
        <mesh
          key={`distant-ruin-${i}`}
          position={[r.pos[0], r.h / 2, r.pos[2]]}
          rotation={[0, r.rot, 0]}
        >
          <townBoxGeometry args={[r.w, r.h, r.w]} />
          <meshStandardMaterial color="#3a1f24" roughness={1} />
        </mesh>
      ))}
    </>
  );
};

// TippedCart — gerobak kayu roboh, satu roda lepas di tanah. Single
// instance dekat gerbang ([0, 0, 8] area) — narasi: cart yang lagi
// keluar kota saat badai datang, gak sempat lewat.
export const TippedCart = ({ pos = [1.8, 0, 6.4], rot = 0.8 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Body cart — kotak besar miring ke samping (tipped 70°) */}
    <mesh position={[0, 0.18, 0]} rotation={[0, 0, Math.PI / 2.5]}>
      <townBoxGeometry args={[0.42, 0.28, 0.55]} />
      <meshStandardMaterial color="#4a3018" roughness={0.95} />
    </mesh>
    {/* Roda 1 — masih nempel di cart, miring */}
    <mesh
      position={[0.25, 0.08, 0.22]}
      rotation={[0, 0, Math.PI / 2.5 + Math.PI / 2]}
    >
      <townCylinderGeometry args={[0.18, 0.18, 0.05, 12]} />
      <meshStandardMaterial color="#3a2418" roughness={0.95} />
    </mesh>
    {/* Roda 2 — terlepas, di tanah agak jauh */}
    <mesh
      position={[0.65, 0.04, -0.15]}
      rotation={[Math.PI / 2, 0.3, 0]}
    >
      <townCylinderGeometry args={[0.18, 0.18, 0.05, 12]} />
      <meshStandardMaterial color="#3a2418" roughness={0.95} />
    </mesh>
    {/* Spokes roda terlepas — 4 batang silang */}
    {[0, 1, 2, 3].map((k) => (
      <mesh
        key={`sp-${k}`}
        position={[0.65, 0.06, -0.15]}
        rotation={[Math.PI / 2, 0.3, (Math.PI / 4) * k]}
      >
        <townBoxGeometry args={[0.32, 0.015, 0.015]} />
        <meshStandardMaterial color="#5a3a20" roughness={0.95} />
      </mesh>
    ))}
    {/* Shaft penarik — kayu panjang patah, miring ke atas */}
    <mesh
      position={[-0.35, 0.12, 0]}
      rotation={[0, 0, 0.6]}
    >
      <townBoxGeometry args={[0.5, 0.06, 0.06]} />
      <meshStandardMaterial color="#4a3018" roughness={0.95} />
    </mesh>
    {/* Plank patah terlepas dari cart */}
    <mesh
      position={[0.3, 0.03, 0.45]}
      rotation={[0.1, 0.4, 0.2]}
    >
      <townBoxGeometry args={[0.4, 0.04, 0.1]} />
      <meshStandardMaterial color="#4a3018" roughness={0.95} />
    </mesh>
    <mesh
      position={[-0.2, 0.03, -0.4]}
      rotation={[0.05, -0.5, 0.1]}
    >
      <townBoxGeometry args={[0.32, 0.04, 0.08]} />
      <meshStandardMaterial color="#3a2418" roughness={0.95} />
    </mesh>
  </group>
);

// TatteredBannerPole — tiang kayu condong dengan kain banner sobek di
// puncak. Cloth flap pelan via useFrame (wind sisa). Versi simple — 1
// strip vertical + 1 strip horizontal yg lepas, gak ngitung physics.
const TatteredBannerPole = ({ pos = [2.5, 0, -5.8], rot = 0, lean = 0.15 }) => {
  const clothRef = useRef();
  const stripRef = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (clothRef.current) {
      clothRef.current.rotation.z = lean + Math.sin(t * 1.5 + pos[0]) * 0.12;
    }
    if (stripRef.current) {
      stripRef.current.rotation.z = Math.sin(t * 1.8 + pos[2]) * 0.15;
      stripRef.current.rotation.x = Math.cos(t * 1.3 + pos[0]) * 0.08;
    }
  });
  return (
    <group position={pos} rotation={[0, rot, lean]}>
      {/* Pole — kayu vertical condong */}
      <mesh position={[0, 0.7, 0]}>
        <townCylinderGeometry args={[0.04, 0.05, 1.4, 6]} />
        <meshStandardMaterial color="#3a2818" roughness={0.95} />
      </mesh>
      {/* Cross-bar di atas — patah miring */}
      <mesh position={[0.18, 1.3, 0]} rotation={[0, 0, -0.3]}>
        <townCylinderGeometry args={[0.025, 0.025, 0.4, 5]} />
        <meshStandardMaterial color="#3a2818" roughness={0.95} />
      </mesh>
      {/* Banner utama — strip vertical sobek (planeGeometry tall) */}
      <mesh ref={clothRef} position={[0.05, 0.85, 0.01]}>
        <planeGeometry args={[0.32, 0.5]} />
        <meshStandardMaterial
          color="#7a3828"
          roughness={0.95}
          side={2}
          transparent
          opacity={0.6}
        />
      </mesh>
      {/* Strip kain terlepas — flap di angin tanggung */}
      <mesh ref={stripRef} position={[0.32, 1.0, 0.02]}>
        <planeGeometry args={[0.12, 0.35]} />
        <meshStandardMaterial
          color="#6a3020"
          roughness={0.95}
          side={2}
          transparent
          opacity={0.5}
        />
      </mesh>
      {/* Tali tambang putus — sliver pendek nyangkut di pole */}
      <mesh position={[-0.04, 0.95, 0]} rotation={[0, 0, 0.4]}>
        <townCylinderGeometry args={[0.008, 0.008, 0.25, 4]} />
        <meshStandardMaterial color="#5a4838" roughness={0.95} />
      </mesh>
    </group>
  );
};
export const TatteredBannerPoles = () => (
  <>
    <TatteredBannerPole pos={[2.5, 0, -5.8]} rot={0.3} lean={0.18} />
    <TatteredBannerPole pos={[-3.8, 0, 5.2]} rot={-0.5} lean={-0.22} />
  </>
);

// SnappedDeadTrees — 3 dead tree trunk yg patah violent (beda dari
// DeadTrees yg cuma mati berdiri). Stump pendek di bawah, trunk
// atas terlepas rebah di tanah. Splinter chunks tersebar.
// SNAPPED_TREE_DEFS — relocated (4.5,5.5) → (-4,-5) supaya gak overlap
// Panggung (5,5). 3 safe positions: northwest, southwest (clear of
// Lorong path), east (clear of Arsip).
const SNAPPED_TREE_DEFS = [
  { pos: [-4, 0, -5], stumpH: 0.7, trunkH: 1.6, rot: 0.5 },
  { pos: [-4.0, 0, 6.2], stumpH: 0.5, trunkH: 1.8, rot: -0.8 },
  { pos: [5.5, 0, -3.5], stumpH: 0.9, trunkH: 1.4, rot: 1.1 },
];
const SnappedDeadTree = ({ pos, stumpH, trunkH, rot }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Stump — pendek, splintered tip via cone tipis */}
    <mesh position={[0, stumpH / 2, 0]}>
      <townCylinderGeometry args={[0.15, 0.2, stumpH, 6]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
    {/* Splinter spike di tip stump — kayak patah kasar */}
    <mesh position={[0.05, stumpH + 0.08, 0.02]} rotation={[0, 0, 0.3]}>
      <coneGeometry args={[0.08, 0.18, 4]} />
      <meshStandardMaterial color="#2a1810" roughness={0.95} />
    </mesh>
    <mesh position={[-0.04, stumpH + 0.06, -0.03]} rotation={[0, 0, -0.4]}>
      <coneGeometry args={[0.06, 0.14, 4]} />
      <meshStandardMaterial color="#2a1810" roughness={0.95} />
    </mesh>
    {/* Trunk atas rebah di tanah, miring jauh */}
    <mesh
      position={[trunkH * 0.4, 0.18, 0.05]}
      rotation={[0, 0, Math.PI / 2 + 0.08]}
    >
      <townCylinderGeometry args={[0.12, 0.16, trunkH, 6]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
    {/* Branch fragments — 2 keping ranting kecil */}
    <mesh
      position={[trunkH * 0.65, 0.08, 0.18]}
      rotation={[0.1, 0.4, 0.7]}
    >
      <townCylinderGeometry args={[0.04, 0.05, 0.5, 5]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
    <mesh
      position={[trunkH * 0.5, 0.06, -0.22]}
      rotation={[0.05, -0.5, 0.4]}
    >
      <townCylinderGeometry args={[0.03, 0.04, 0.4, 5]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
    {/* Bark splinters */}
    <mesh position={[0.25, 0.02, 0.15]} rotation={[0.1, 0.6, 0.05]}>
      <townBoxGeometry args={[0.08, 0.02, 0.025]} />
      <meshStandardMaterial color="#2a1810" roughness={0.95} />
    </mesh>
    <mesh position={[-0.15, 0.02, -0.2]} rotation={[0.05, -0.4, 0.08]}>
      <townBoxGeometry args={[0.06, 0.02, 0.025]} />
      <meshStandardMaterial color="#2a1810" roughness={0.95} />
    </mesh>
  </group>
);
export const SnappedDeadTrees = () => (
  <>
    {SNAPPED_TREE_DEFS.map((d, i) => (
      <SnappedDeadTree key={`snaptr-${i}`} {...d} />
    ))}
  </>
);

// CollapsedWallFragments — 2 fragmen tembok batu runtuh (rectangular
// masonry). Posisi di luar ring petak, kasih kerasa "bangunan sekitar
// kota juga runtuh." Stones layered/stacked, beberapa lepas.
const CollapsedWallFragment = ({ pos, rot, len = 1.6 }) => (
  <group position={pos} rotation={[0, rot, 0]}>
    {/* Base wall row — masih agak utuh */}
    <mesh position={[0, 0.12, 0]}>
      <townBoxGeometry args={[len, 0.24, 0.18]} />
      <meshStandardMaterial color="#5a4838" roughness={0.95} />
    </mesh>
    {/* Mid row — terpotong, lebih pendek */}
    <mesh position={[-len * 0.15, 0.32, 0]}>
      <townBoxGeometry args={[len * 0.6, 0.16, 0.18]} />
      <meshStandardMaterial color="#5a4838" roughness={0.95} />
    </mesh>
    {/* Top row pecahan — 2 batu lepas miring */}
    <mesh position={[len * 0.35, 0.06, 0.15]} rotation={[0.3, 0.4, 0.2]}>
      <townBoxGeometry args={[0.3, 0.16, 0.18]} />
      <meshStandardMaterial color="#4a3828" roughness={0.95} />
    </mesh>
    <mesh position={[len * 0.55, 0.04, -0.1]} rotation={[0.1, -0.3, 0.1]}>
      <townBoxGeometry args={[0.22, 0.14, 0.16]} />
      <meshStandardMaterial color="#4a3828" roughness={0.95} />
    </mesh>
    {/* Pecahan kecil di tanah */}
    <mesh position={[-len * 0.5, 0.03, 0.22]} rotation={[0.1, 0.5, 0.05]}>
      <townBoxGeometry args={[0.12, 0.06, 0.1]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
    <mesh position={[len * 0.7, 0.025, 0.05]} rotation={[0.05, -0.6, 0.08]}>
      <townBoxGeometry args={[0.1, 0.05, 0.08]} />
      <meshStandardMaterial color="#3a2818" roughness={0.95} />
    </mesh>
  </group>
);
export const CollapsedWallFragments = () => (
  <>
    <CollapsedWallFragment pos={[6.5, 0, 4.0]} rot={-0.4} len={1.6} />
    <CollapsedWallFragment pos={[-6.0, 0, -5.0]} rot={0.6} len={1.4} />
  </>
);

// RubbleHouses — cluster rumah-rumah hancur di east-side, dekat
// Perpustakaan (PetaArsip @ [7, 0, -1]). Mini-village ruin: 4 rumah
// dengan tipe kerusakan beda — collapsed roof, tilted leaning, wall
// stubs + chimney, doorframe ruin. Posisi di x=9-12 supaya cluster
// di antara petak Arsip dan outer-ring city ruins.
// RUBBLE_HOUSE_DEFS — expanded 4 → 8 houses untuk town density.
// 3 cluster zones (east existing + west + south), all clear of
// landmark exclusion zones.
const RUBBLE_HOUSE_DEFS = [
  // East cluster (existing) — near Arsip area
  { pos: [9, 0, 0.8], rot: 0.3, variant: 0 },
  { pos: [10.5, 0, -1.2], rot: -0.5, variant: 1 },
  { pos: [11, 0, -2.8], rot: 0.7, variant: 2 },
  { pos: [9.2, 0, -3.2], rot: -0.2, variant: 3 },
  // West cluster (new) — west of Telaga (-7,-1) di area aman
  { pos: [-11, 0, 2.5], rot: 0.6, variant: 0 },
  { pos: [-10.5, 0, 5], rot: -0.4, variant: 2 },
  // South cluster (new) — beyond Gerbang (z=8), avoid Panggung (5,5)
  { pos: [4, 0, 10.5], rot: 0.2, variant: 1 },
  { pos: [7.5, 0, 11], rot: -0.6, variant: 3 },
];
const RubbleHouse = ({ pos, rot, variant }) => {
  if (variant === 0) {
    // Collapsed roof house — kiri tinggi, kanan rendah, atap sagged
    return (
      <group position={pos} rotation={[0, rot, 0]}>
        {/* Wall kiri — tinggi, intact */}
        <mesh position={[-0.4, 0.3, 0]}>
          <townBoxGeometry args={[0.05, 0.6, 0.7]} />
          <meshStandardMaterial color="#4a3018" roughness={0.95} />
        </mesh>
        {/* Wall kanan — pendek, runtuh */}
        <mesh position={[0.4, 0.18, 0]}>
          <townBoxGeometry args={[0.05, 0.36, 0.7]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
        {/* Wall belakang — intact */}
        <mesh position={[0, 0.3, -0.35]}>
          <townBoxGeometry args={[0.82, 0.6, 0.05]} />
          <meshStandardMaterial color="#4a3018" roughness={0.95} />
        </mesh>
        {/* Wall depan — partial, runtuh setengah */}
        <mesh position={[-0.22, 0.2, 0.35]}>
          <townBoxGeometry args={[0.38, 0.4, 0.05]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
        {/* Atap sagged miring ke kanan (sisi runtuh) */}
        <mesh position={[0.03, 0.55, 0]} rotation={[0, 0, 0.35]}>
          <townBoxGeometry args={[0.85, 0.04, 0.72]} />
          <meshStandardMaterial color="#2a1810" roughness={0.95} />
        </mesh>
        {/* Roof beams sticking out */}
        <mesh
          position={[0.22, 0.65, 0.22]}
          rotation={[0.4, 0.3, 0]}
        >
          <townBoxGeometry args={[0.04, 0.04, 0.3]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
        <mesh
          position={[-0.18, 0.6, -0.27]}
          rotation={[-0.3, -0.2, 0.5]}
        >
          <townBoxGeometry args={[0.04, 0.04, 0.25]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
        {/* Debris pile dekat sisi runtuh */}
        <mesh
          position={[0.55, 0.05, 0.25]}
          rotation={[0.1, 0.4, 0.1]}
        >
          <townBoxGeometry args={[0.16, 0.1, 0.12]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
        <mesh
          position={[0.5, 0.03, -0.15]}
          rotation={[0.05, -0.3, 0.08]}
        >
          <townBoxGeometry args={[0.1, 0.06, 0.08]} />
          <meshStandardMaterial color="#2a1810" roughness={0.95} />
        </mesh>
      </group>
    );
  }
  if (variant === 1) {
    // Tilted house — utuh tapi miring 0.18 rad ke samping
    return (
      <group position={pos} rotation={[0, rot, 0.18]}>
        {/* Body box */}
        <mesh position={[0, 0.3, 0]}>
          <townBoxGeometry args={[0.7, 0.6, 0.6]} />
          <meshStandardMaterial color="#4a3018" roughness={0.95} />
        </mesh>
        {/* Pitched roof — 2 slab angled */}
        <mesh
          position={[-0.16, 0.72, 0]}
          rotation={[0, 0, 0.5]}
        >
          <townBoxGeometry args={[0.42, 0.04, 0.62]} />
          <meshStandardMaterial color="#2a1810" roughness={0.95} />
        </mesh>
        <mesh
          position={[0.16, 0.72, 0]}
          rotation={[0, 0, -0.5]}
        >
          <townBoxGeometry args={[0.42, 0.04, 0.62]} />
          <meshStandardMaterial color="#2a1810" roughness={0.95} />
        </mesh>
        {/* Window — kotak hitam */}
        <mesh position={[0, 0.4, 0.31]}>
          <planeGeometry args={[0.16, 0.18]} />
          <meshStandardMaterial color="#0a0604" />
        </mesh>
        {/* Door — kotak dark */}
        <mesh position={[-0.18, 0.18, 0.31]}>
          <planeGeometry args={[0.13, 0.3]} />
          <meshStandardMaterial color="#1a1008" />
        </mesh>
        {/* Crack diagonal di wall depan */}
        <mesh
          position={[0.12, 0.32, 0.311]}
          rotation={[0, 0, 0.7]}
        >
          <planeGeometry args={[0.42, 0.02]} />
          <meshStandardMaterial color="#1a1008" />
        </mesh>
      </group>
    );
  }
  if (variant === 2) {
    // Wall stubs + chimney standing alone
    return (
      <group position={pos} rotation={[0, rot, 0]}>
        {/* Floor slab base */}
        <mesh position={[0, 0.02, 0]}>
          <townBoxGeometry args={[0.85, 0.04, 0.75]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
        {/* Stub front-left */}
        <mesh position={[-0.38, 0.14, 0.34]}>
          <townBoxGeometry args={[0.05, 0.24, 0.1]} />
          <meshStandardMaterial color="#4a3018" roughness={0.95} />
        </mesh>
        {/* Stub front-right */}
        <mesh position={[0.38, 0.18, 0.34]}>
          <townBoxGeometry args={[0.05, 0.32, 0.1]} />
          <meshStandardMaterial color="#4a3018" roughness={0.95} />
        </mesh>
        {/* Stub belakang — lebih panjang */}
        <mesh position={[0, 0.12, -0.34]}>
          <townBoxGeometry args={[0.78, 0.2, 0.05]} />
          <meshStandardMaterial color="#4a3018" roughness={0.95} />
        </mesh>
        {/* Chimney tinggi sendirian */}
        <mesh position={[0.28, 0.55, -0.22]}>
          <townBoxGeometry args={[0.11, 1.0, 0.11]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
        {/* Chimney cap */}
        <mesh position={[0.28, 1.07, -0.22]}>
          <townBoxGeometry args={[0.15, 0.04, 0.15]} />
          <meshStandardMaterial color="#2a1810" roughness={0.95} />
        </mesh>
        {/* Scattered bricks */}
        <mesh
          position={[-0.12, 0.04, 0.32]}
          rotation={[0.1, 0.5, 0]}
        >
          <townBoxGeometry args={[0.08, 0.04, 0.06]} />
          <meshStandardMaterial color="#4a3018" roughness={0.95} />
        </mesh>
        <mesh
          position={[0.18, 0.04, -0.12]}
          rotation={[0.05, -0.3, 0]}
        >
          <townBoxGeometry args={[0.07, 0.04, 0.05]} />
          <meshStandardMaterial color="#4a3018" roughness={0.95} />
        </mesh>
        <mesh
          position={[0.05, 0.04, 0.18]}
          rotation={[0.08, 0.7, 0]}
        >
          <townBoxGeometry args={[0.06, 0.03, 0.05]} />
          <meshStandardMaterial color="#3a2418" roughness={0.95} />
        </mesh>
      </group>
    );
  }
  // variant 3: Doorframe ruin — pintu nyangkut tanpa rumah
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {/* Left door post */}
      <mesh position={[-0.2, 0.32, 0]}>
        <townBoxGeometry args={[0.06, 0.65, 0.1]} />
        <meshStandardMaterial color="#4a3018" roughness={0.95} />
      </mesh>
      {/* Right door post */}
      <mesh position={[0.2, 0.32, 0]}>
        <townBoxGeometry args={[0.06, 0.65, 0.1]} />
        <meshStandardMaterial color="#4a3018" roughness={0.95} />
      </mesh>
      {/* Lintel */}
      <mesh position={[0, 0.62, 0]}>
        <townBoxGeometry args={[0.5, 0.08, 0.12]} />
        <meshStandardMaterial color="#3a2418" roughness={0.95} />
      </mesh>
      {/* Partial wall kanan */}
      <mesh position={[0.48, 0.22, 0]}>
        <townBoxGeometry args={[0.05, 0.44, 0.55]} />
        <meshStandardMaterial color="#4a3018" roughness={0.95} />
      </mesh>
      {/* Wall stub kiri — lebih rendah */}
      <mesh position={[-0.32, 0.1, 0]}>
        <townBoxGeometry args={[0.05, 0.2, 0.4]} />
        <meshStandardMaterial color="#4a3018" roughness={0.95} />
      </mesh>
      {/* Debris pile depan pintu */}
      <mesh
        position={[0, 0.04, 0.28]}
        rotation={[0.05, 0.3, 0]}
      >
        <townBoxGeometry args={[0.42, 0.08, 0.14]} />
        <meshStandardMaterial color="#3a2418" roughness={0.95} />
      </mesh>
      {/* Scattered bits */}
      <mesh position={[-0.28, 0.03, 0.32]}>
        <townBoxGeometry args={[0.06, 0.04, 0.06]} />
        <meshStandardMaterial color="#3a2418" roughness={0.95} />
      </mesh>
      <mesh
        position={[0.3, 0.025, 0.25]}
        rotation={[0.05, -0.4, 0]}
      >
        <townBoxGeometry args={[0.08, 0.04, 0.07]} />
        <meshStandardMaterial color="#2a1810" roughness={0.95} />
      </mesh>
    </group>
  );
};
export const RubbleHouses = () => (
  <>
    {RUBBLE_HOUSE_DEFS.map((d, i) => (
      <RubbleHouse key={`rh-${i}`} {...d} />
    ))}
  </>
);
