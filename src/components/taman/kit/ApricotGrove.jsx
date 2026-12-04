/**
 * Pohon aprikot kit (Armeniaca = aprikot). Batang lancip dan sedikit
 * bengkok, akar yang menjalar, 4–5 dahan dengan ranting, dan tajuk dari
 * gumpalan bunga. Semua kayu seluruh kebun digabung jadi satu mesh;
 * bunga jadi dua InstancedMesh yang mekar mengikuti gelombang uGrow.
 * Saat kemarau (uGrow = 0) yang tersisa cuma pohon gundul.
 *
 * trees: [{ x, y, z, s, seed }] — y = tinggi tanah di kaki pohon.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createGrowthUniforms } from './grow';
import { makeRng } from './rng';
import { blobGeometry, merge, taperedTube } from './geometry';
import { townMaterial } from './materials';
import GrowInstances from './GrowInstances';

const V = THREE.Vector3;
export const BLOSSOM = ['#f3c6c0', '#f7dcd3', '#ecb2ab', '#f9e9e2', '#f0bfb6'];
export const LEAF = ['#869c55', '#7a9150'];
// Palet tajuk siap pakai untuk ruangan lain.
export const CROWN_GREEN = ['#6f8f46', '#7f9c4f', '#5f7f3c', '#8aa65a', '#6a8a48'];
export const CROWN_DUSK = ['#4f6a45', '#5b7650', '#465f3f', '#62805a', '#557048'];

function buildTree(def) {
  const rng = makeRng(def.seed * 7919 + 13);
  const wood = [];
  const blobs = [];
  const lean = (rng() - 0.5) * 0.55;
  const top = new V(lean, 2.25, 0.05 + (rng() - 0.5) * 0.2);

  wood.push(
    taperedTube(
      [new V(0, -0.2, 0), new V(lean * 0.25, 0.8, 0.12), new V(lean * 0.62, 1.6, -0.06), top],
      0.25,
      0.085,
      { segments: 14, radial: 10, lump: 0.08 },
    ),
  );
  // Akar menjalar di kaki batang.
  const roots = 4;
  for (let i = 0; i < roots; i++) {
    const a = (i / roots) * Math.PI * 2 + rng() * 0.8;
    const r = 0.5 + rng() * 0.25;
    wood.push(
      taperedTube(
        [new V(0, 0.3, 0), new V(Math.cos(a) * r * 0.55, 0.06, Math.sin(a) * r * 0.55), new V(Math.cos(a) * r, -0.1, Math.sin(a) * r)],
        0.1,
        0.02,
        { segments: 6, radial: 6, lump: 0.05 },
      ),
    );
  }

  const branches = 4 + (rng() < 0.5 ? 1 : 0);
  let perch = null;
  for (let b = 0; b < branches; b++) {
    const a = (b / branches) * Math.PI * 2 + rng() * 0.7;
    const len = 0.85 + rng() * 0.4;
    const start = top.clone().add(new V(0, -0.38, 0));
    const end = top.clone().add(new V(Math.cos(a) * len, 0.5 + rng() * 0.5, Math.sin(a) * len));
    const mid = start.clone().lerp(end, 0.5).add(new V((rng() - 0.5) * 0.15, 0.1, (rng() - 0.5) * 0.15));
    wood.push(taperedTube([start, mid, end], 0.085, 0.026, { segments: 10, radial: 7, lump: 0.06 }));
    if (!perch || end.y > perch.y) perch = end.clone();
    blobs.push({ p: end.clone().add(new V(0, 0.06, 0)), r: 0.38 + rng() * 0.18 });

    // Ranting: dua per dahan, keluar dari 55–75% panjang dahan.
    const dir = end.clone().sub(start).normalize();
    for (let k = 0; k < 2; k++) {
      const from = start.clone().lerp(end, 0.55 + rng() * 0.2);
      const twigDir = dir.clone().applyAxisAngle(new V(0, 1, 0), (k ? 1 : -1) * (0.6 + rng() * 0.4));
      twigDir.y += 0.35 + rng() * 0.3;
      twigDir.normalize();
      const tLen = 0.32 + rng() * 0.25;
      const tip = from.clone().addScaledVector(twigDir, tLen);
      const tMid = from.clone().lerp(tip, 0.5).add(new V(0, 0.04, 0));
      wood.push(taperedTube([from, tMid, tip], 0.03, 0.009, { segments: 5, radial: 5, lump: 0.04 }));
      blobs.push({ p: tip, r: 0.22 + rng() * 0.1 });
    }
  }
  // Isi tengah tajuk supaya rimbun, bukan bola-bola terpisah.
  for (let k = 0; k < 6; k++) {
    const a = rng() * Math.PI * 2;
    const r = 0.2 + rng() * 0.5;
    blobs.push({ p: top.clone().add(new V(Math.cos(a) * r, 0.5 + rng() * 0.5, Math.sin(a) * r)), r: 0.42 + rng() * 0.2 });
  }

  // Transform pohon ke dunia: posisi, putaran acak, skala.
  const m = new THREE.Matrix4().compose(
    new V(def.x, def.y, def.z),
    new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), rng() * Math.PI * 2),
    new V(def.s, def.s, def.s),
  );
  for (const g of wood) g.applyMatrix4(m);
  for (const bl of blobs) {
    bl.p.applyMatrix4(m);
    bl.r *= def.s;
  }
  perch.applyMatrix4(m);
  return { wood, blobs, perch, rng };
}

/**
 * Bangun kebun sekali; perches[i] = ujung dahan tertinggi pohon i.
 * grown: true = tajuk selalu penuh (ruangan tanpa gelombang tumbuh).
 * crown/leaf/leafRatio mengganti palet bunga aprikot (mis. CROWN_GREEN).
 */
export function buildApricotGrove(
  trees,
  { growFrom = [0, 0], growDelay = 0.4, grown = false, crown = BLOSSOM, leaf = LEAF, leafRatio = 0.16 } = {},
) {
  const wood = [];
  const itemsA = [];
  const itemsB = [];
  const perches = [];
  trees.forEach((def) => {
    const t = buildTree(def);
    wood.push(...t.wood);
    perches.push(t.perch);
    const dist = Math.hypot(def.x - growFrom[0], def.z - growFrom[1]);
    t.blobs.forEach((bl, i) => {
      const isLeaf = t.rng() < leafRatio;
      const item = {
        x: bl.p.x,
        y: bl.p.y,
        z: bl.p.z,
        s: bl.r / 0.5,
        sy: (bl.r / 0.5) * (0.85 + t.rng() * 0.25),
        ry: t.rng() * Math.PI * 2,
        rx: (t.rng() - 0.5) * 0.4,
        color: isLeaf ? leaf[i % leaf.length] : crown[Math.floor(t.rng() * crown.length)],
        grow: grown ? -1000 : dist + growDelay + t.rng() * 1.4,
        phase: t.rng() * 6.28,
      };
      (i % 2 ? itemsB : itemsA).push(item);
    });
  });
  return { woodGeometry: merge(wood), itemsA, itemsB, perches };
}

// Tanpa uniforms dari luar (ruangan statis): tajuk selalu penuh dan
// tetap bergoyang pelan karena uTime dijalankan di sini.
function useStaticGrowth(uniforms) {
  const own = useMemo(() => {
    const u = createGrowthUniforms();
    u.uGrow.value = 1e4;
    return u;
  }, []);
  useFrame((_, delta) => {
    if (!uniforms) own.uTime.value += delta;
  });
  return uniforms || own;
}

export default function ApricotGrove({ grove, uniforms: external, castShadow = true, woodColor = '#5d4636', receiveShadow = true }) {
  const uniforms = useStaticGrowth(external);
  const woodMat = useMemo(
    () => townMaterial(woodColor, { roughness: 0.95, amp: 0.26, dirt: 0.42, scale: 2.2, grime: 0.25 }),
    [woodColor],
  );
  useEffect(() => () => woodMat.dispose(), [woodMat]);

  // Dua bentuk gumpalan supaya tajuk nggak terlihat dicetak sama.
  const blossomA = useMemo(
    () => ({
      geometry: blobGeometry(0.5, 1.3, { detail: 5, amount: 0.14 }),
      material: townMaterial('#ffffff', { roughness: 0.78, amp: 0.16, dirt: 0.08, scale: 3.2 }),
    }),
    [],
  );
  const blossomB = useMemo(
    () => ({
      geometry: blobGeometry(0.5, 4.7, { detail: 5, amount: 0.17, squash: 0.8 }),
      material: townMaterial('#ffffff', { roughness: 0.78, amp: 0.16, dirt: 0.08, scale: 3.2 }),
    }),
    [],
  );

  return (
    <group>
      <mesh geometry={grove.woodGeometry} material={woodMat} castShadow={castShadow} receiveShadow={receiveShadow} />
      <GrowInstances
        geometry={blossomA.geometry}
        material={blossomA.material}
        items={grove.itemsA}
        uniforms={uniforms}
        castShadow={castShadow}
      />
      <GrowInstances
        geometry={blossomB.geometry}
        material={blossomB.material}
        items={grove.itemsB}
        uniforms={uniforms}
        castShadow={castShadow}
      />
    </group>
  );
}
