/**
 * Semua pohon Lorong Pohon dalam empat mesh: kulit kayu (busur
 * terowongan, pohon taman, pohon tua), kartu daun, inti tajuk gelap,
 * dan siluet hutan di bukit sekeliling.
 *
 * buildLorongTrees() juga mengembalikan titik gantung lentera yang
 * diambil dari dahan sungguhan, jadi tali lentera selalu menempel ke
 * kayu (lihat Lanterns.jsx).
 */
import React, { useEffect, useMemo } from 'react';
import { townMaterial } from '../kit/materials';
import { ARCH_A, ARCH_B, BIG_TREE, CHIME, GARDEN_TREES, SWING } from './layout';
import { FAR_GREENS, ancientTree, archPair, buildFoliage, farForest, gardenTree, mergeBark } from './treeShapes';
import { barkMaterial, coreMaterial, leafMaterial } from './materials';

function farLayer(isMobile) {
  const f = farForest(5, isMobile ? 60 : 90);
  const leaves = buildFoliage(f.clumps, { seed: 9, density: isMobile ? 1.4 : 2.2, size: 1.5, greens: FAR_GREENS });
  return { far: f.trunks, farLeaves: leaves.cards };
}

export function buildLorongTrees(isMobile) {
  const bark = [];
  const clumps = [];
  const tunnelHang = [];
  [...ARCH_A, ...ARCH_B].forEach((z, i) => {
    const a = archPair(z, 101 + i * 7);
    bark.push(...a.bark);
    clumps.push(...a.clumps);
    // Satu lentera di persilangan tiap busur, satu di dahan (sisi bergantian).
    const cross = a.hang.find((h) => h.kind === 'cross' && h.side === (i % 2 ? 1 : -1));
    const limb = a.hang.find((h) => h.kind === 'limb' && h.side === (i % 2 ? -1 : 1));
    if (cross) tunnelHang.push({ p: cross.p, L: 0.85 + (i % 3) * 0.12, red: i % 3 === 1 });
    if (limb && !isMobile) tunnelHang.push({ p: limb.p, L: 0.42 + (i % 2) * 0.14, red: i % 4 === 2 });
  });
  const perches = {};
  for (const t of GARDEN_TREES) {
    let reachTip = null;
    if (t.id === 'chime') reachTip = [CHIME.pivot[0], CHIME.pivot[1] + 0.03, CHIME.pivot[2]];
    if (t.id === 'swing') reachTip = [SWING.pivot[0], SWING.pivot[1] + 0.035, SWING.pivot[2]];
    const g = gardenTree({ ...t, reachTip });
    bark.push(...g.bark);
    clumps.push(...g.clumps);
    perches[t.id] = g.perch;
  }
  const old = ancientTree(BIG_TREE);
  bark.push(...old.bark);
  clumps.push(...old.clumps.map((c) => ({ ...c, leaf: 1.3, tint: '#6f8f55' })));
  const foliage = buildFoliage(clumps, { seed: 3, density: isMobile ? 7 : 14, size: 0.56 });
  return {
    bark: mergeBark(bark),
    leaves: foliage.cards,
    cores: foliage.cores,
    ...farLayer(isMobile),
    tunnelHang,
    bigTreeHang: old.hang,
    perches,
    // Bola tajuk (sedikit diperkecil) untuk menyembunyikan label bintang
    // yang tertutup daun (constellation.jsx).
    occluders: clumps.map((c) => ({ c: c.c, r: c.r * 0.82 })),
  };
}

export function disposeLorongTrees(data) {
  data.bark?.dispose();
  data.leaves?.dispose();
  data.cores?.dispose();
  data.far?.dispose();
  data.farLeaves?.dispose();
}

export default function LorongTrees({ data }) {
  const farMat = useMemo(() => townMaterial('#ffffff', { vertexColors: true, roughness: 1, amp: 0.1, dirt: 0.2 }), []);
  useEffect(() => () => farMat.dispose(), [farMat]);
  return (
    <group>
      <mesh geometry={data.bark} material={barkMaterial()} castShadow receiveShadow />
      <mesh geometry={data.leaves} material={leafMaterial()} castShadow receiveShadow />
      {data.cores && <mesh geometry={data.cores} material={coreMaterial()} castShadow receiveShadow />}
      <mesh geometry={data.far} material={farMat} userData={{ noShadow: true }} />
      <mesh geometry={data.farLeaves} material={leafMaterial()} userData={{ noShadow: true }} />
    </group>
  );
}
