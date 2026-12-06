/**
 * Pohon Menara Jam:
 * - Lima aprikot (Armeniaca) sedang berbunga di tepi halaman: bentuk pohon
 *   taman Lorong, tajuk kartu bunga merah muda keputihan.
 * - Rumpun bambu di barat: batang tinggi beruas yang sedikit condong,
 *   daun di separuh atas; matahari senja menembusnya dari belakang.
 * - Beberapa pohon taman hijau tua di padang, dan dua lapis hutan jauh di
 *   bukit dengan celah ke arah matahari.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { makeRng } from '../kit/rng';
import { townMaterial } from '../kit/materials';
import { merge, place } from '../kit/geometry';
import { paint, mixHex } from '../kit/paint';
import { buildFoliage, farForest, gardenTree, mergeBark } from '../lorong/treeShapes';
import { barkMaterial, leafMaterial } from '../lorong/materials';
import { APRICOTS, BAMBOO, SUN_AZ, groundY, inBamboo } from './layout';

const D2R = Math.PI / 180;
const KEEP = ['position', 'normal', 'color'];
const BLOSSOM = ['#f3c6c0', '#f7dcd3', '#ecb2ab', '#f9e9e2', '#f0bfb6', '#e9a9a4'];
const BAMBOO_LEAF = ['#7f9a48', '#93ad55', '#6f8a40', '#a4b860', '#86a04c'];
const DUSK_GREEN = ['#4b6236', '#566d3c', '#435a31', '#5f7542', '#4f6638'];
const FAR_DUSK = ['#3b4630', '#434d33', '#363f2c', '#4a5236', '#3f4931'];
const FAR_HAZE = ['#565a3e', '#5f6142', '#51563b', '#666644'];

/** Pohon taman hijau di padang (bukan di garis pandang ke menara). */
const MEADOW_TREES = [
  { x: 15.5, z: -9.5, h: 6.4, seed: 21 },
  { x: 19.0, z: 2.5, h: 5.8, seed: 23 },
  { x: -18.5, z: -14.5, h: 6.8, seed: 25 },
  { x: 9.5, z: -19.5, h: 6.2, seed: 27 },
  { x: -6.5, z: -20.5, h: 7.0, seed: 29 },
  { x: 16.0, z: 17.5, h: 5.6, seed: 31 },
];

function buildBamboo(isMobile) {
  const rng = makeRng(61);
  const culms = [];
  const clumps = [];
  const n = isMobile ? 60 : 110;
  for (let made = 0, tries = 0; made < n && tries < n * 10; tries++) {
    const x = BAMBOO.x + (rng() * 2 - 1) * BAMBOO.rx;
    const z = BAMBOO.z + (rng() * 2 - 1) * BAMBOO.rz;
    if (!inBamboo(x, z)) continue;
    const y = groundY(x, z);
    const h = 7 + rng() * 4.5;
    const r = 0.035 + rng() * 0.035;
    // Condong sedikit menjauhi pusat rumpun, lebih banyak ke arah halaman.
    const lx = (x - BAMBOO.x) * 0.03 + 0.12 + (rng() - 0.5) * 0.15;
    const lz = (z - BAMBOO.z) * 0.02 + (rng() - 0.5) * 0.15;
    const top = new THREE.Vector3(x + lx * h * 0.25, y + h, z + lz * h * 0.25);
    const base = new THREE.Vector3(x, y - 0.1, z);
    const dir = top.clone().sub(base);
    const len = dir.length();
    const shade = rng();
    const g = new THREE.CylinderGeometry(r * 0.75, r, len, 7, 1);
    paint(g, `#${mixHex('#7d8f47', '#a3a95c', shade).getHexString()}`);
    const parts = [g];
    for (let k = 1; k < Math.floor(len / 0.42); k++) {
      const yy = -len / 2 + k * 0.42 + (rng() - 0.5) * 0.04;
      const rr = r * (1 - (k * 0.42) / len * 0.25) * 1.12;
      parts.push(paint(place(new THREE.CylinderGeometry(rr, rr, 0.03, 7), { p: [0, yy, 0] }), '#5e6c35'));
    }
    const culm = merge(parts, KEEP);
    culm.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    culm.translate((base.x + top.x) / 2, (base.y + top.y) / 2, (base.z + top.z) / 2);
    culms.push(culm);
    // Daun berkelompok di separuh atas.
    for (let k = 0; k < 4; k++) {
      const u = 0.5 + k * 0.13 + rng() * 0.06;
      const c = base.clone().lerp(top, u);
      c.x += (rng() - 0.5) * 0.6;
      c.z += (rng() - 0.5) * 0.6;
      clumps.push({ c, r: 0.55 + rng() * 0.4 });
    }
    made++;
  }
  return { culms: merge(culms, KEEP), clumps };
}

function farSample(rMin, rMax) {
  return (rng) => {
    const a = rng() * Math.PI * 2;
    const r = rMin + Math.pow(rng(), 0.8) * (rMax - rMin);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const az = Math.atan2(x, -z) / D2R;
    // Celah matahari: langit senja terbuka di atas bukit barat laut.
    if (Math.abs(az - SUN_AZ) < 20) return null;
    // Jalan masuk menembus hutan di selatan.
    if (z > 0 && Math.abs(x) < 2.8) return null;
    if (inBamboo(x, z, 1.5)) return null;
    return [x, z];
  };
}

export function buildMenaraTrees(isMobile) {
  const bark = [];
  const blossomClumps = [];
  const greenClumps = [];
  for (const t of APRICOTS) {
    const g = gardenTree({ ...t, ground: groundY });
    bark.push(...g.bark);
    blossomClumps.push(...g.clumps);
  }
  for (const t of MEADOW_TREES) {
    const g = gardenTree({ ...t, ground: groundY });
    bark.push(...g.bark);
    greenClumps.push(...g.clumps);
  }
  const bambooData = buildBamboo(isMobile);
  const blossom = buildFoliage(blossomClumps, { seed: 5, density: isMobile ? 8 : 14, size: 0.46, greens: BLOSSOM });
  const green = buildFoliage(greenClumps, { seed: 7, density: isMobile ? 6 : 10, size: 0.6, greens: DUSK_GREEN });
  const bambooLeaves = buildFoliage(bambooData.clumps, { seed: 13, density: isMobile ? 5 : 9, size: 0.36, greens: BAMBOO_LEAF });
  const near = farForest(5, isMobile ? 55 : 95, { sample: farSample(30, 55), ground: groundY, height: [6.5, 5] });
  const nearLeaves = buildFoliage(near.clumps, { seed: 9, density: isMobile ? 1.3 : 2.2, size: 1.5, greens: FAR_DUSK });
  const far = farForest(15, isMobile ? 40 : 70, { sample: farSample(62, 100), ground: groundY, height: [8, 6] });
  const farLeaves = buildFoliage(far.clumps, { seed: 19, density: isMobile ? 0.7 : 1.1, size: 2.6, greens: FAR_HAZE });
  return {
    bark: mergeBark(bark),
    blossom: blossom.cards,
    green: green.cards,
    culms: bambooData.culms,
    bambooLeaves: bambooLeaves.cards,
    farTrunks: mergeBark([near.trunks, far.trunks]),
    farLeaves: merge([nearLeaves.cards, farLeaves.cards], ['position', 'normal', 'color', 'uv']),
  };
}

export function disposeMenaraTrees(data) {
  Object.values(data).forEach((g) => g?.dispose?.());
}

export default function MenaraTrees({ data }) {
  const mats = useMemo(
    () => ({
      far: townMaterial('#ffffff', { vertexColors: true, roughness: 1, amp: 0.1, dirt: 0.2 }),
      culm: townMaterial('#ffffff', { vertexColors: true, roughness: 0.6, amp: 0.12, dirt: 0.25, scale: 3 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return (
    <group>
      <mesh geometry={data.bark} material={barkMaterial()} castShadow receiveShadow />
      <mesh geometry={data.blossom} material={leafMaterial()} castShadow receiveShadow />
      <mesh geometry={data.green} material={leafMaterial()} castShadow receiveShadow />
      <mesh geometry={data.culms} material={mats.culm} castShadow receiveShadow />
      <mesh geometry={data.bambooLeaves} material={leafMaterial()} castShadow receiveShadow />
      <mesh geometry={data.farTrunks} material={mats.far} userData={{ noShadow: true }} />
      <mesh geometry={data.farLeaves} material={leafMaterial()} userData={{ noShadow: true }} />
    </group>
  );
}
