/**
 * Peta — Pohon kota: pohon yang tumbuh bertahap, pohon mati dan kebangkitannya.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useEffect, useMemo } from 'react';
import { MAP_THRESHOLDS } from '../constants';
import { buildLeafyForest, buildRevivedDeadTrees, buildRevivedStumps, disposeTreeSet } from './petaTrees';
import { BakedPiece, BakedPropsProvider, useBakedPiece } from '../../kit/BakedProps';
import { petaBarkMaterial, petaCoreMaterial, petaDecoMaterial, petaLeafMaterial } from './petaLeaf';
import { VineDrape } from './greenery';
import { KAMPUNG } from './tataLetak';

// Satu set pohon kit (kulit kayu + daun + hiasan), masing-masing satu mesh.
const DECO = { noCast: true };
export const TreeSet = ({ build }) => {
  const set = useMemo(() => build(), [build]);
  useEffect(() => () => disposeTreeSet(set), [set]);
  return (
    <group>
      <mesh geometry={set.bark} material={petaBarkMaterial()} />
      <mesh geometry={set.leaves} material={petaLeafMaterial()} />
      {set.cores && <mesh geometry={set.cores} material={petaCoreMaterial()} />}
      {/* Bunga dan buah kecil tidak ikut memberi bayangan: inti tajuknya sudah. */}
      {set.deco && <mesh geometry={set.deco} material={petaDecoMaterial()} userData={DECO} />}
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
const SEMUA_POHON_MATI = (() => {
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
// Yang berdiri di dalam kota sudah pulih sepenuhnya jadi pohon rindang;
// yang di pinggir pulau (r > 15, jauh dari kampung) tetap berbatang hangus sebagai ingatan.
const jauh = (d) => Math.hypot(d.pos[0], d.pos[2]) > 15 && Math.hypot(d.pos[0] - KAMPUNG.x, d.pos[2] - KAMPUNG.z) > 9;
const DEAD_TREE_DEFS = SEMUA_POHON_MATI.filter(jauh);
const POHON_PULIH = SEMUA_POHON_MATI.filter((d) => !jauh(d)).map((d, i) => ({ pos: d.pos, seed: 31 + i, h: 2 + d.scale * 0.5 }));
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

export const DeadTrees = ({ isMobile = false }) => {
  return (
      <BakedPropsProvider name="pohon-mati" relief={0.7}>
        <RevivedDeadTrees isMobile={isMobile} />
      </BakedPropsProvider>
    );
};

// === REFORESTATION POLISH (A, B, C, D) ===
// Theme reinforcement: peta sentral fokus mereboisasi area drought.
// Per-count: pohon tumbuh continuous, mati pulih leaves regrow,
// background forest density build up.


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
  // Pohon halaman kampung (tataLetak.js).
  { pos: [KAMPUNG.x, 0, KAMPUNG.z], unlockAt: 2540, maturityAt: 6300, seed: 9, vine: 1.2 },
  // North-east (between Arsip and Menara)
  { pos: [5, 0, -10], unlockAt: 2620, maturityAt: 6360, seed: 10 },
  { pos: [3, 0, -11], unlockAt: 2700, maturityAt: 6420, seed: 11, vine: 0.95 },
];
// Kota pulih: semua pohon sudah dewasa, jadi dibangun sekali sebagai pohon
// berdaun kit (dulu batang silinder + bola daun).
const buildForest = () => buildLeafyForest([...PROGRESSIVE_TREE_DEFS, ...POHON_PULIH]);

export const ProgressiveTrees = () => <TreeSet build={buildForest} />;

// DeadTreeRevival — overlay leaves regrowth on existing SNAPPED_TREE
// stumps di later tier (m65+ panggung restored). Saat hit threshold,
// mati pohon "tumbuh ulang" dari stump nya — narrative redemption beat.
// Kota pulih: tunggul era kering tidak dirender lagi, jadi
// dulu daun di bawah ini melayang tanpa tunggul. Sekarang tunggulnya
// dibangun di sini, dengan pohon muda yang tumbuh dari dalamnya.
const REVIVED_STUMP_DEFS = [
  { pos: [-9.3, 0, -4.7], stumpH: 0.7, rot: 0.5 },
  { pos: [-7.1, 0, -6.2], stumpH: 0.5, rot: -0.8 },
  { pos: [6.2, 0, -3.9], stumpH: 0.9, rot: 1.1 },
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

export const DeadTreeRevival = ({ count }) => {
  // Use same SNAPPED_TREE_DEFS positions tapi cuma stump tinggi nya
  // dapat overlay foliage. Threshold: r5Restore (6500).
  if (count < MAP_THRESHOLDS.r5Restore) return null;
  return (
      <BakedPropsProvider name="pohon-mati" relief={0.7}>
        <RevivedStumps />
      </BakedPropsProvider>
    );
};
