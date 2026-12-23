/**
 * QuadrantFill — light decoration buat ngisi area kosong di NE + E
 * quadrant peta (antara CenterTree, Menara Jam, dan Arsip).
 *
 * 3 prop type, drought-compatible (sparse silhouette, dusty palette),
 * purified-aware (subtle revival pas state pulih):
 *
 *   DriedBush     — semak kering low silhouette + twig kecil.
 *                   Purified: subtle green tint + bloom petal kecil di top.
 *   RubblePile    — 3 batu di-pile, dusty grey.
 *                   Purified: lichen patch di puncak (kayak DeadTreeRevival).
 *   BurntStump    — tunggul pohon hangus blackened.
 *                   Purified: sapling sprout (stem + 2 leaf) keluar dari center.
 *
 * Positioning deterministic per-prop. Area: x: -1 to 5, z: -2 to -6.
 * Avoid landmark zone: Menara (0,-8) radius 2, Arsip (7,-1) radius 1.5,
 * CenterTree (0,0) radius 2.
 *
 * Match pattern existing DeadTreeRevival — semua prop terima `purified`
 * + `purifyProgress`, transform animate via progress, gak perlu state.
 *
 * Setelah kota pulih (`purified`) ketiganya diganti bentuk kit yang hidup
 * (kit/gardenProps.js): semak rimbun berbunga, tumpukan batu berlumut dan
 * tunggul kayu dengan tunas. Versi kering di bawah dulu tetap tampil di
 * mode pulih, dan dari tinggi mata terbaca sebagai bola krem, batu
 * bersudut dan pot hitam.
 */

import React from 'react';
import '../kit/register';
import { shrubGeometry, stonePileGeometry, stumpGeometry } from '../kit/gardenProps';
import { BakedPiece } from '../kit/BakedProps';





// Deterministic position list — NE + E quadrant. Avoid landmark zones:
// Menara (0, -8) r=2, Arsip (7, -1) r=1.5, CenterTree (0, 0) r=2.
// Total: 5 bush + 3 rubble + 2 stump = 10 props.
const PROPS = [
  // DriedBush (5) — scattered, mid-density
  { type: 'bush', pos: [-1.35, 0, -3.5], scale: 0.9 },
  { type: 'bush', pos: [0.85, 0, -3.5], scale: 0.9 },
  { type: 'bush', pos: [-1.4, 0, -5.2], scale: 0.9 },
  { type: 'bush', pos: [5.75, 0, -4.2], scale: 1.0 },
  { type: 'bush', pos: [0.85, 0, -5.2], scale: 0.9 },
  // RubblePile (3) — punctuate ground broken
  { type: 'rubble', pos: [2.3, 0, -10.2], rot: 0.3, scale: 1.0 },
  { type: 'rubble', pos: [-8.9, 0, -5.9], rot: 1.2, scale: 0.9 },
  { type: 'rubble', pos: [-4.8, 0, -9.6], rot: 0.8, scale: 0.85 },
  // BurntStump (2) — hint forest yg pernah ada
  { type: 'stump', pos: [-10.9, 0, -5.4], rot: 0.4, scale: 1.0 },
  { type: 'stump', pos: [11.9, 0, 0.8], rot: 1.5, scale: 0.9 },
];

// Versi pulih: satu mesh berwarna per verteks per benda.
const LIVING_GEOMETRY = {
  bush: (i) => shrubGeometry(i + 1),
  rubble: (i) => stonePileGeometry(i + 1),
  stump: (i) => stumpGeometry(i + 1),
};

// Versi Blender (scripts/blender/peta_tanaman.py), dari provider peta-tanaman.
const BAKED_NAME = {
  bush: (i) => `SemakRimbun${i % 2}`,
  rubble: (i) => `TumpukanBatu${i % 2}`,
  stump: () => 'TunggulTunas',
};

const LivingProp = ({ type, index, pos, rot = 0, scale = 1 }) => (
  <group position={pos} rotation={[0, rot, 0]} scale={scale}>
    <BakedPiece name={BAKED_NAME[type](index)}>
      <mesh geometry={LIVING_GEOMETRY[type](index)}>
        <meshStandardMaterial vertexColors roughness={0.85} />
      </mesh>
    </BakedPiece>
  </group>
);

const QuadrantFill = () => (
  <>
    {PROPS.map((d, i) => {
      const key = `qfill-${d.type}-${i}`;
      return <LivingProp key={key} type={d.type} index={i} pos={d.pos} rot={d.rot ?? i * 1.3} scale={d.scale} />;
    })}
  </>
);

export default QuadrantFill;
