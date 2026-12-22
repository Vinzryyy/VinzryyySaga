/**
 * Peta — Pohon kota: pohon yang tumbuh bertahap, pohon mati dan kebangkitannya.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MAP_THRESHOLDS } from '../constants';
import { kitCrown } from '../../kit/treeParts';
import { buildLeafyForest, buildRevivedDeadTrees, buildRevivedStumps, disposeTreeSet } from './petaTrees';
import { BakedPiece, BakedPropsProvider, useBakedPiece } from '../../kit/BakedProps';
import { petaBarkMaterial, petaCoreMaterial, petaDecoMaterial, petaLeafMaterial } from './petaLeaf';
import { VineDrape } from './greenery';

// Satu set pohon kit (kulit kayu + daun + hiasan), masing-masing satu mesh.
const TreeSet = ({ build }) => {
  const set = useMemo(() => build(), [build]);
  useEffect(() => () => disposeTreeSet(set), [set]);
  return (
    <group>
      <mesh geometry={set.bark} material={petaBarkMaterial()} />
      <mesh geometry={set.leaves} material={petaLeafMaterial()} />
      {set.cores && <mesh geometry={set.cores} material={petaCoreMaterial()} />}
      {set.deco && <mesh geometry={set.deco} material={petaDecoMaterial()} />}
      {set.vines?.map((v, i) => (
        <VineDrape key={`vine-${i}`} {...v} />
      ))}
    </group>
  );
};

// Dead tree silhouettes — pohon-pohon mati di drought ring. Cuma
// trunk + 2-3 cabang patah, color dark brown-grey, gak bercabang
// foliage. Visual narrative: pohon aprikot di tengah satu-satunya
// yg masih hidup. Spread di radius 11-17 (luar petak hexagonal,
// dalam drought ring 9.5-19), posisi deterministic via seeded index.
const DEAD_TREE_DEFS = (() => {
  const arr = [];
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + ((i * 17) % 13) * 0.05;
    const r = 11.5 + ((i * 11) % 6);
    arr.push({
      pos: [Math.cos(angle) * r, 0, Math.sin(angle) * r],
      rot: ((i * 23) % 360) * (Math.PI / 180),
      scale: 0.65 + ((i * 13) % 5) * 0.16,
      lean: ((i * 19) % 7) * 0.04, // lean kiri/kanan dikit, kerasa rapuh
    });
  }
  return arr;
})();
const DeadTree = ({ pos, rot, scale, lean, purified = false, reviving = false }) => (
  <group position={pos} rotation={[0, rot, lean]} scale={scale}>
    {/* Trunk — taper bottom-wide top-narrow, sedikit nyangkut tanah.
        Purified: tone slight warmer (kerasa bark hidup lagi tipis2). */}
    <mesh position={[0, 0.9, 0]}>
      <townCylinderGeometry args={[0.06, 0.14, 1.8, 6]} />
      <meshStandardMaterial color={purified ? '#3a2418' : '#2a1810'} roughness={1} />
    </mesh>
    {/* Cabang utama kanan, miring 25° */}
    <mesh position={[0.28, 1.45, 0]} rotation={[0, 0, -0.45]}>
      <townCylinderGeometry args={[0.025, 0.055, 0.85, 5]} />
      <meshStandardMaterial color={purified ? '#3a2418' : '#2a1810'} roughness={1} />
    </mesh>
    {/* Cabang kiri, sedikit lebih kecil */}
    <mesh position={[-0.22, 1.25, 0.08]} rotation={[0.15, 0, 0.5]}>
      <townCylinderGeometry args={[0.02, 0.045, 0.7, 5]} />
      <meshStandardMaterial color={purified ? '#3a2418' : '#2a1810'} roughness={1} />
    </mesh>
    {/* Cabang atas patah */}
    <mesh position={[0.08, 1.7, -0.18]} rotation={[-0.3, 0, -0.18]}>
      <townCylinderGeometry args={[0.015, 0.035, 0.55, 5]} />
      <meshStandardMaterial color={purified ? '#3a2418' : '#2a1810'} roughness={1} />
    </mesh>
    {/* Cabang kecil tambahan */}
    <mesh position={[0.4, 1.6, 0.1]} rotation={[0, 0.2, -0.7]}>
      <townCylinderGeometry args={[0.012, 0.025, 0.4, 5]} />
      <meshStandardMaterial color={purified ? '#3a2418' : '#2a1810'} roughness={1} />
    </mesh>
    {/* Reviving — small foliage cluster di top + 2 apricot bloom di
        branches. Cuma di-render utk subset of trees (deterministic via
        reviving prop). Narrative: bahkan yang dianggap mati pun balik
        lagi, kadang. */}
    {reviving && (
      <>
        {/* Foliage cluster on top of trunk — soft warm-green sphere */}
        <mesh position={[0.08, 2.0, -0.1]}>
          <sphereGeometry args={[0.35, 10, 8]} />
          <meshStandardMaterial
            color="#6a8a48"
            emissive="#5a7838"
            emissiveIntensity={0.12}
            roughness={0.85}
          />
        </mesh>
        {/* 2 apricot blooms on right branch end */}
        <mesh position={[0.55, 1.7, 0]}>
          <sphereGeometry args={[0.08, 8, 6]} />
          <meshStandardMaterial
            color="#f4a890"
            emissive="#f4a890"
            emissiveIntensity={0.25}
            roughness={0.6}
          />
        </mesh>
        <mesh position={[0.62, 1.62, 0.05]}>
          <sphereGeometry args={[0.06, 8, 6]} />
          <meshStandardMaterial
            color="#f8c4a0"
            emissive="#f8c4a0"
            emissiveIntensity={0.22}
            roughness={0.6}
          />
        </mesh>
        {/* 1 small bloom on left branch */}
        <mesh position={[-0.44, 1.55, 0.18]}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <meshStandardMaterial
            color="#fbd8d8"
            emissive="#fbd8d8"
            emissiveIntensity={0.2}
            roughness={0.6}
          />
        </mesh>
      </>
    )}
  </group>
);
// Dead trees — ALWAYS visible (user suka aesthetic gurun rusak).
// Purified: trunk tone shift slight warmer + deterministic subset (~40%)
// dapat reviving foliage + apricot blooms. Bahkan yg paling tergores
// pun balik, tapi cuma sebagian — narasi "yang bertahan, bukan yang
// utuh dari awal".
// Kota pulih: batang hangus dan cabang patah tetap, tapi tiap pohon
// bertunas lagi (daun muda di batang, ujung cabang dan pangkal), sebagian
// sudah berbunga aprikot. Dulu cuma 40% yang dapat satu bola daun.
const buildRevivedAll = () => buildRevivedDeadTrees(DEAD_TREE_DEFS);
const buildRevivedMobile = () => buildRevivedDeadTrees(DEAD_TREE_DEFS.slice(0, 5));
const buildRevivedAllBare = () => buildRevivedDeadTrees(DEAD_TREE_DEFS, { bare: true });
const buildRevivedMobileBare = () => buildRevivedDeadTrees(DEAD_TREE_DEFS.slice(0, 5), { bare: true });

// Kayu hangus versi Blender (scripts/blender/pohon_mati.py): satu mesh
// PohonMati untuk tiap pohon; tunas, daun dan bunga tetap kit.
const RevivedDeadTrees = ({ isMobile }) => {
  const baked = !!useBakedPiece('PohonMati');
  const defs = isMobile ? DEAD_TREE_DEFS.slice(0, 5) : DEAD_TREE_DEFS;
  const build = baked
    ? isMobile
      ? buildRevivedMobileBare
      : buildRevivedAllBare
    : isMobile
      ? buildRevivedMobile
      : buildRevivedAll;
  return (
    <>
      <TreeSet build={build} />
      {baked &&
        defs.map((d, i) => (
          <BakedPiece key={`pm-${i}`} name="PohonMati" position={d.pos} rotation={[0, d.rot, d.lean]} scale={d.scale} />
        ))}
    </>
  );
};

export const DeadTrees = ({ isMobile = false, purified = false }) => {
  if (purified)
    return (
      <BakedPropsProvider name="pohon-mati" relief={0.7}>
        <RevivedDeadTrees isMobile={isMobile} />
      </BakedPropsProvider>
    );
  const defs = isMobile ? DEAD_TREE_DEFS.slice(0, 5) : DEAD_TREE_DEFS;
  return defs.map((d, i) => (
    <DeadTree
      key={`dt-${i}`}
      {...d}
      purified={purified}
      reviving={purified && i % 5 < 2}
    />
  ));
};

// === REFORESTATION POLISH (A, B, C, D) ===
// Theme reinforcement: peta sentral fokus mereboisasi area drought.
// Per-count: pohon tumbuh continuous, mati pulih leaves regrow,
// background forest density build up.

// ProgressiveTree — single tree dgn continuous growth (sapling → mature)
// based on count proximity ke own unlock/maturity range. Per-tree
// random seed offset supaya scattered organic. Mature trees dapet
// apricot fruits + bird nest. Gentle sway animation via useFrame.
const ProgressiveTree = ({ pos, count, unlockAt, maturityAt, seed = 0 }) => {
  const groupRef = useRef();
  // Sway animation — gentle Z rotation, per-tree phase offset.
  // Active selalu (kecuali ProgressiveTree gak rendered saat locked).
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const phase = (seed * 17) % 100;
    groupRef.current.rotation.z = Math.sin(t * 0.45 + phase) * 0.025;
  });

  if (count < unlockAt) return null;
  const t = Math.max(0, Math.min(1, (count - unlockAt) / (maturityAt - unlockAt)));
  const eased = 1 - Math.pow(1 - t, 2);
  const heightScale = 0.85 + ((seed * 13) % 30) / 100;
  const foliageScale = 0.9 + ((seed * 17) % 25) / 100;
  const trunkColorTone = (seed * 7) % 2 === 0 ? '#5a3a20' : '#6a4828';
  const foliageColorTone =
    (seed * 11) % 3 === 0 ? '#4a7838'
    : (seed * 11) % 3 === 1 ? '#5a8838'
    : '#3a6828';
  const trunkH = (0.3 + eased * 1.4) * heightScale;
  const foliageR = (0.18 + eased * 0.42) * foliageScale;
  const foliageY = trunkH + foliageR * 0.4;
  return (
    <group ref={groupRef} position={pos} rotation={[0, ((seed * 19) % 100) / 16, 0]}>
      <mesh position={[0, trunkH / 2, 0]}>
        <townCylinderGeometry args={[0.04 + eased * 0.04, 0.06 + eased * 0.04, trunkH, 6]} />
        <meshStandardMaterial color={trunkColorTone} roughness={0.95} />
      </mesh>
      <mesh position={[0, foliageY, 0]} scale={foliageR} geometry={kitCrown({ radius: 1, seed: 300 + (seed % 5), detail: 3 })}>
        <meshStandardMaterial
          color={foliageColorTone}
          emissive="#2a4a20"
          emissiveIntensity={0.12}
          roughness={0.85}
        />
      </mesh>
      {eased > 0.5 && (
        <>
          <mesh
            position={[foliageR * 0.6, foliageY - 0.05, foliageR * 0.3]}
            scale={foliageR * 0.7}
            geometry={kitCrown({ radius: 1, seed: 310 + (seed % 3), lobes: 4, detail: 3 })}
          >
            <meshStandardMaterial
              color={foliageColorTone}
              emissive="#2a4a20"
              emissiveIntensity={0.1}
              roughness={0.85}
            />
          </mesh>
          <mesh
            position={[-foliageR * 0.5, foliageY + 0.05, -foliageR * 0.4]}
            scale={foliageR * 0.65}
            geometry={kitCrown({ radius: 1, seed: 320 + (seed % 3), lobes: 4, detail: 3 })}
          >
            <meshStandardMaterial
              color={foliageColorTone}
              emissive="#2a4a20"
              emissiveIntensity={0.1}
              roughness={0.85}
            />
          </mesh>
        </>
      )}
      {/* A1 (Bundle 1): Soil pile + 2-3 visible roots di tree base.
              "Tumbuh dari tanah" reinforced. Roots scale dgn eased. */}
      {eased > 0.1 && (
        <>
          {/* Soil mound — slight dark disc di base */}
          <mesh
            position={[0, 0.02, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[0.2 + eased * 0.15, 10]} />
            <meshStandardMaterial color="#3a2410" roughness={1} />
          </mesh>
          {/* Roots — 3 radial visible roots emerging dari base */}
          {[0, 2.1, 4.2].map((rotAngle, j) => (
            <mesh
              key={`root-${j}`}
              position={[
                Math.cos(rotAngle) * (0.13 + eased * 0.1),
                0.025,
                Math.sin(rotAngle) * (0.13 + eased * 0.1),
              ]}
              rotation={[-Math.PI / 2, 0, rotAngle]}
            >
              <townBoxGeometry args={[0.18 + eased * 0.1, 0.04, 0.03]} />
              <meshStandardMaterial color={trunkColorTone} roughness={0.95} />
            </mesh>
          ))}
        </>
      )}
      {/* B: Apricot fruits — 3-5 small orange-peach spheres pada
              foliage saat eased > 0.7 (project identity Armeniaca = aprikot) */}
      {eased > 0.7 && (
        <>
          {[
            { x: foliageR * 0.5, y: foliageY, z: foliageR * 0.4, color: '#e89870' },
            { x: -foliageR * 0.55, y: foliageY - 0.1, z: foliageR * 0.2, color: '#e8a87c' },
            { x: foliageR * 0.2, y: foliageY + 0.1, z: -foliageR * 0.5, color: '#ed9b6a' },
            { x: -foliageR * 0.3, y: foliageY + 0.05, z: -foliageR * 0.35, color: '#e89870' },
          ].map((f, j) => (
            <mesh key={`apricot-${j}`} position={[f.x, f.y, f.z]}>
              <sphereGeometry args={[0.05 + (eased - 0.7) * 0.05, 8, 6]} />
              <meshStandardMaterial
                color={f.color}
                emissive={f.color}
                emissiveIntensity={0.2}
                roughness={0.55}
                metalness={0.05}
              />
            </mesh>
          ))}
        </>
      )}
      {/* C (Bundle 1): Fallen leaves — 4-6 small leaf scatter di tanah
              sekitar tree base saat eased >= 0.8. Cycle hidup natural:
              pohon mature → leaves gugur. Mixed warna autumn (kuning,
              orange, hijau lewat). */}
      {eased >= 0.8 && (
        <>
          {[
            { x: 0.35, z: 0.2, rot: 0.4, color: '#a87830' },
            { x: -0.3, z: 0.3, rot: -0.6, color: '#c89060' },
            { x: 0.25, z: -0.4, rot: 0.9, color: '#8a6840' },
            { x: -0.4, z: -0.2, rot: 1.2, color: '#a87838' },
            { x: 0.55, z: 0.05, rot: -0.3, color: '#c89060' },
            { x: -0.15, z: 0.45, rot: 0.7, color: '#8a6840' },
          ].slice(0, eased > 0.95 ? 6 : 4).map((leaf, j) => (
            <mesh
              key={`fallen-${j}`}
              position={[leaf.x, 0.012, leaf.z]}
              rotation={[-Math.PI / 2, 0, leaf.rot]}
            >
              <planeGeometry args={[0.12, 0.06]} />
              <meshStandardMaterial
                color={leaf.color}
                roughness={1}
                transparent
                opacity={0.85}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </>
      )}
      {/* E1 (Bundle 3): Vines climbing trunk saat eased >= 0.7 +
              seed % 3 === 0 (~1/3 trees). Forest interlinked feel. */}
      {eased >= 0.7 && seed % 3 === 0 && (
        <>
          {/* Vine 1 — wrapping di trunk side, multiple segments */}
          <mesh
            position={[0.05 + eased * 0.02, trunkH * 0.5, 0]}
            rotation={[0, 0, 0.15]}
          >
            <townCylinderGeometry args={[0.015, 0.018, trunkH * 0.8, 5]} />
            <meshStandardMaterial color="#3a5028" roughness={0.9} />
          </mesh>
          {/* Small leaves di vine */}
          {[0.3, 0.55, 0.75].map((vY, j) => (
            <mesh
              key={`vine-leaf-${j}`}
              position={[0.08, trunkH * vY, 0.04]}
              rotation={[0, j * 0.7, 0.3]}
            >
              <sphereGeometry args={[0.05, 6, 5]} />
              <meshStandardMaterial
                color="#5a8838"
                emissive="#2a4a20"
                emissiveIntensity={0.14}
                roughness={0.85}
              />
            </mesh>
          ))}
        </>
      )}
      {/* G (Bundle 3): Mushrooms di tree base saat eased > 0.5 + seed
              % 4 === 1 (~1/4 trees). Forest ecosystem fully connected. */}
      {eased > 0.5 && seed % 4 === 1 && (
        <>
          {[
            { x: 0.18, z: 0.12, color: '#a83838' },
            { x: -0.15, z: 0.16, color: '#c84838' },
            { x: 0.05, z: -0.18, color: '#a83838' },
          ].map((mush, j) => (
            <group
              key={`mush-${j}`}
              position={[mush.x, 0, mush.z]}
            >
              {/* Stem */}
              <mesh position={[0, 0.045, 0]}>
                <townCylinderGeometry args={[0.02, 0.025, 0.09, 5]} />
                <meshStandardMaterial color="#e8d4a8" roughness={0.95} />
              </mesh>
              {/* Cap — flat-top dome */}
              <mesh position={[0, 0.1, 0]}>
                <sphereGeometry args={[0.05, 6, 5, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial
                  color={mush.color}
                  emissive="#5a1c1c"
                  emissiveIntensity={0.18}
                  roughness={0.85}
                />
              </mesh>
              {/* White spots — 2 small dots di cap */}
              <mesh position={[0.022, 0.13, 0]}>
                <sphereGeometry args={[0.008, 4, 3]} />
                <meshStandardMaterial color="#f4f0e0" roughness={0.9} />
              </mesh>
              <mesh position={[-0.018, 0.135, 0.012]}>
                <sphereGeometry args={[0.007, 4, 3]} />
                <meshStandardMaterial color="#f4f0e0" roughness={0.9} />
              </mesh>
            </group>
          ))}
        </>
      )}
      {/* E: Bird nest — small brown bowl di top branch saat eased = 1
              (fully mature). Narrative "pohon udah hidup, ada yg
              nempatin". Per seed, hanya ~half pohon dapet nest. */}
      {eased >= 0.95 && seed % 2 === 0 && (
        <group position={[foliageR * 0.3, foliageY + foliageR * 0.5, 0]}>
          {/* Nest bowl — short cylinder + inset top */}
          <mesh>
            <townCylinderGeometry args={[0.09, 0.07, 0.05, 8]} />
            <meshStandardMaterial color="#5a3a20" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <townCylinderGeometry args={[0.07, 0.06, 0.04, 8]} />
            <meshStandardMaterial color="#3a2418" roughness={1} />
          </mesh>
          {/* 2 tiny eggs di nest */}
          <mesh position={[0.02, 0.04, 0]}>
            <sphereGeometry args={[0.018, 6, 5]} />
            <meshStandardMaterial color="#e8e0c8" roughness={0.7} />
          </mesh>
          <mesh position={[-0.02, 0.04, 0.01]}>
            <sphereGeometry args={[0.018, 6, 5]} />
            <meshStandardMaterial color="#e8e0c8" roughness={0.7} />
          </mesh>
        </group>
      )}
    </group>
  );
};

// ProgressiveTrees — 12 trees di safe zones (gak overlap landmark
// exclusion). Hand-picked positions avoid:
//   CenterTree (0,0) r<2.5
//   Gerbang+Lorong (|x|<1.5, z 0..9)
//   Telaga (-7,-1) r<2.5
//   Arsip (7,-1) r<2.5
//   Menara (0,-8) r<2.5
//   Panggung (5,5) r<2.5
//   AirMancur (-3,3.5) r<1.8
// Per-tree unlockAt (2300-2700) + maturityAt (6300-6800) staggered.
// vine: panjang sulur yang menjuntai dari tajuknya setelah kota pulih.
const PROGRESSIVE_TREE_DEFS = [
  // North-west area (between Menara and Telaga)
  { pos: [-4, 0, -10], unlockAt: 2300, maturityAt: 6300, seed: 0, vine: 0.85 },
  { pos: [-8, 0, -5], unlockAt: 2380, maturityAt: 6360, seed: 1 },
  // West (clear of Telaga -7,-1)
  { pos: [-10, 0, 2], unlockAt: 2460, maturityAt: 6420, seed: 2, vine: 1.15 },
  { pos: [-10, 0, -6], unlockAt: 2540, maturityAt: 6480, seed: 3 },
  // South-west (between Telaga and Gerbang)
  { pos: [-8, 0, 6], unlockAt: 2620, maturityAt: 6540, seed: 4, vine: 1.05 },
  { pos: [-4, 0, 10], unlockAt: 2700, maturityAt: 6600, seed: 5 },
  // South (far, beyond Gerbang z=8)
  { pos: [2, 0, 11.5], unlockAt: 2300, maturityAt: 6660, seed: 6 },
  // South-east (beyond Panggung 5,5)
  { pos: [9, 0, 8.5], unlockAt: 2380, maturityAt: 6720, seed: 7, vine: 0.8 },
  // East (clear of Arsip 7,-1)
  { pos: [11, 0, 1.5], unlockAt: 2460, maturityAt: 6780, seed: 8 },
  { pos: [10, 0, -5], unlockAt: 2540, maturityAt: 6300, seed: 9, vine: 1.2 },
  // North-east (between Arsip and Menara)
  { pos: [5, 0, -10], unlockAt: 2620, maturityAt: 6360, seed: 10 },
  { pos: [3, 0, -11], unlockAt: 2700, maturityAt: 6420, seed: 11, vine: 0.95 },
];
// Kota pulih: semua pohon sudah dewasa, jadi dibangun sekali sebagai pohon
// berdaun kit (dulu batang silinder + bola daun). Sebelum pulih, pohon
// lama yang tumbuh bertahap tetap dipakai.
const buildForest = () => buildLeafyForest(PROGRESSIVE_TREE_DEFS);

export const ProgressiveTrees = ({ count, loaded, purified = false }) => {
  if (!loaded) return null;
  if (purified) return <TreeSet build={buildForest} />;
  return (
    <>
      {PROGRESSIVE_TREE_DEFS.map((d, i) => (
        <ProgressiveTree key={`prog-tree-${i}`} count={count} {...d} />
      ))}
    </>
  );
};

// DeadTreeRevival — overlay leaves regrowth on existing SNAPPED_TREE
// stumps di later tier (m65+ panggung restored). Saat hit threshold,
// mati pohon "tumbuh ulang" dari stump nya — narrative redemption beat.
// Kota pulih: tunggul era kering (drought/ruins) tidak dirender lagi, jadi
// dulu daun di bawah ini melayang tanpa tunggul. Sekarang tunggulnya
// dibangun di sini, dengan pohon muda yang tumbuh dari dalamnya.
const REVIVED_STUMP_DEFS = [
  { pos: [-4, 0, -5], stumpH: 0.7, rot: 0.5 },
  { pos: [-4.0, 0, 6.2], stumpH: 0.5, rot: -0.8 },
  { pos: [5.5, 0, -3.5], stumpH: 0.9, rot: 1.1 },
];
const buildStumps = () => buildRevivedStumps(REVIVED_STUMP_DEFS);
const buildStumpsBare = () => buildRevivedStumps(REVIVED_STUMP_DEFS, { bare: true });
// Tunggul versi Blender: Tunggul0..2 sesuai urutan REVIVED_STUMP_DEFS.
const RevivedStumps = () => {
  const baked = !!useBakedPiece('Tunggul0');
  return (
    <>
      <TreeSet build={baked ? buildStumpsBare : buildStumps} />
      {baked &&
        REVIVED_STUMP_DEFS.map((d, i) => (
          <BakedPiece key={`tg-${i}`} name={`Tunggul${i}`} position={d.pos} rotation={[0, d.rot, 0]} />
        ))}
    </>
  );
};

export const DeadTreeRevival = ({ count, purified = false }) => {
  // Use same SNAPPED_TREE_DEFS positions tapi cuma stump tinggi nya
  // dapat overlay foliage. Threshold: r5Restore (6500).
  if (count < MAP_THRESHOLDS.r5Restore) return null;
  if (purified)
    return (
      <BakedPropsProvider name="pohon-mati" relief={0.7}>
        <RevivedStumps />
      </BakedPropsProvider>
    );
  // Mirror SNAPPED_TREE_DEFS positions setelah relocation supaya
  // revival leaves muncul tepat di stump positions yang udah safe.
  const SNAPPED_REVIVAL_DEFS = [
    { pos: [-4, 0, -5], stumpH: 0.7 },
    { pos: [-4.0, 0, 6.2], stumpH: 0.5 },
    { pos: [5.5, 0, -3.5], stumpH: 0.9 },
  ];
  return (
    <>
      {SNAPPED_REVIVAL_DEFS.map((d, i) => (
        <group key={`revive-${i}`} position={d.pos}>
          {/* New growth — small foliage cluster di top of stump */}
          <mesh position={[0, d.stumpH + 0.15, 0]}>
            <sphereGeometry args={[0.25, 8, 6]} />
            <meshStandardMaterial
              color="#5a8838"
              emissive="#2a5020"
              emissiveIntensity={0.18}
              roughness={0.85}
            />
          </mesh>
          {/* Side sprout shoots — 2 small leaf clusters */}
          <mesh
            position={[0.12, d.stumpH + 0.2, 0.08]}
            rotation={[0.3, 0.5, 0.1]}
          >
            <sphereGeometry args={[0.13, 6, 5]} />
            <meshStandardMaterial
              color="#4a7838"
              emissive="#2a4a20"
              emissiveIntensity={0.15}
              roughness={0.85}
            />
          </mesh>
          <mesh
            position={[-0.1, d.stumpH + 0.18, -0.06]}
            rotation={[0.2, -0.4, -0.1]}
          >
            <sphereGeometry args={[0.12, 6, 5]} />
            <meshStandardMaterial
              color="#5a8838"
              emissive="#2a5020"
              emissiveIntensity={0.15}
              roughness={0.85}
            />
          </mesh>
          {/* Thin sapling stem rising from stump */}
          <mesh position={[0, d.stumpH + 0.08, 0]}>
            <townCylinderGeometry args={[0.025, 0.035, 0.16, 5]} />
            <meshStandardMaterial color="#4a3a20" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </>
  );
};
