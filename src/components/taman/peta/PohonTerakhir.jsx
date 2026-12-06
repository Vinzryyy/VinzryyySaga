/**
 * Pohon Terakhir versi pulau: pohon aprikot tua yang sedang mekar.
 *
 * Dulu tajuknya empat gumpalan hijau di atas silinder polos. Dari atas
 * masih terbaca, tapi di tinggi mata (mode jalan) jadi bola raksasa
 * tanpa dahan. Sekarang dibangun dari kit: batang bengkok dengan
 * pangkal mengembang, akar yang menjalar di atas umpak lalu turun di
 * tepinya, enam dahan yang melebar seperti payung, ranting, dan tajuk
 * gumpalan bunga yang bergoyang pelan. Buah aprikot ranum tetap
 * menggantung di bawah tajuk.
 *
 * Satuan = ruang lokal CenterTree (grup berskala CENTER_TREE_SCALE),
 * pohon berdiri di titik asal. Tajuk selalu penuh: mode pulau = kota
 * sudah pulih. Bentuknya deterministik (seed), jadi titik gantung
 * tanzaku bisa dihitung di modul lain tanpa me-render pohon.
 *
 * Versi Blender (scripts/blender/pohon_terakhir.py, model pohon-terakhir,
 * dimuat <BakedPropsProvider> di CenterTree): kerangka yang sama, kulit kayu
 * berkerut, tajuk dari ratusan rumpun bunga dan bunga lima kelopak. Selama
 * belum dimuat atau gagal, versi kit di bawah yang tampil. Buah tetap kit.
 */
import React, { Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from '../kit/rng';
import { blobGeometry, merge, taperedTube } from '../kit/geometry';
import { townMaterial } from '../kit/materials';
import { createGrowthUniforms } from '../kit/grow';
import GrowInstances from '../kit/GrowInstances';
import { BLOSSOM, LEAF } from '../kit/ApricotGrove';
import { useBakedProps } from '../kit/BakedProps';
import { ModelBoundary, useBakedGeometry } from './BakedModel';

export const CENTER_TREE_SCALE = 1.55;

const V = THREE.Vector3;
const SEED = 2604;
const FRUIT_COLORS = ['#e8904f', '#eda15c', '#e6873f', '#f0ad62'];

/** Kerangka pohon: kurva kayu, gumpalan tajuk, buah, titik gantung. */
function skeleton() {
  const rng = makeRng(SEED);
  const tubes = []; // { pts, r0, r1, seg, radial, lump }
  const blobs = []; // { p, r }
  const fruits = []; // { p, r, color }
  const hangs = []; // V, di bawah dahan, untuk tanzaku

  // Batang: S lembut, pangkal mengembang, sedikit condong ke timur laut.
  const trunk = [new V(0, -0.04, 0), new V(0.05, 0.42, 0.03), new V(-0.04, 0.86, -0.02), new V(0.04, 1.22, 0.05)];
  tubes.push({ pts: trunk, r0: 0.2, r1: 0.11, seg: 18, radial: 12, lump: 0.1 });
  tubes.push({
    pts: [new V(0, -0.03, 0), new V(0.01, 0.1, 0), new V(0.02, 0.3, 0.01)],
    r0: 0.29,
    r1: 0.19,
    seg: 4,
    radial: 12,
    lump: 0.16,
  });

  // Akar: dari pangkal, menempel di umpak (atas 0,13, tepi 0,35 / 0,45),
  // lalu turun ke tanah di luar umpak.
  const roots = 7;
  for (let i = 0; i < roots; i++) {
    const a = (i / roots) * Math.PI * 2 + (rng() - 0.5) * 0.5;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const out = 0.62 + rng() * 0.12;
    const r0 = 0.07 + rng() * 0.025;
    tubes.push({
      pts: [
        new V(c * 0.1, 0.3, s * 0.1),
        new V(c * 0.22, 0.13 + r0 * 0.75, s * 0.22),
        new V(c * 0.34, 0.13 + r0 * 0.45, s * 0.34),
        new V(c * 0.45, 0.08 + r0 * 0.3, s * 0.45),
        new V(c * out, 0.02, s * out),
        new V(c * (out + 0.1), -0.05, s * (out + 0.1)),
      ],
      r0,
      r1: 0.014,
      seg: 12,
      radial: 7,
      lump: 0.1,
    });
  }

  // Dahan utama: keluar dari 0,95–1,22, naik lalu melebar (payung).
  const branches = 6;
  for (let b = 0; b < branches; b++) {
    const a = (b / branches) * Math.PI * 2 + (rng() - 0.5) * 0.55;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const y0 = 0.95 + rng() * 0.25;
    const reach = 0.8 + rng() * 0.32;
    const rise = 0.42 + rng() * 0.3;
    const start = new V(c * 0.04, y0, s * 0.04);
    const mid = new V(c * reach * 0.42, y0 + rise * 0.66, s * reach * 0.42);
    const end = new V(c * reach, y0 + rise, s * reach);
    tubes.push({ pts: [start, mid, end], r0: 0.085, r1: 0.03, seg: 12, radial: 8, lump: 0.07 });
    blobs.push({ p: end.clone().add(new V(0, 0.12, 0)), r: 0.3 + rng() * 0.08 });

    // Titik gantung tanzaku: dua per dahan, tepat di bawah kulitnya.
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    hangs.push(curve.getPointAt(0.56).add(new V(0, -0.05, 0)));
    hangs.push(curve.getPointAt(0.84).add(new V(0, -0.04, 0)));

    // Ranting: tiga per dahan, keluar dari 45–85% panjangnya.
    const dir = end.clone().sub(start).normalize();
    for (let k = 0; k < 3; k++) {
      const from = curve.getPointAt(0.45 + k * 0.17 + rng() * 0.05);
      const side = k === 1 ? 0 : k === 0 ? -1 : 1;
      const twig = dir.clone().applyAxisAngle(new V(0, 1, 0), side * (0.7 + rng() * 0.4));
      twig.y += 0.45 + rng() * 0.35;
      twig.normalize();
      const len = 0.28 + rng() * 0.2;
      const tip = from.clone().addScaledVector(twig, len);
      const tMid = from.clone().lerp(tip, 0.5).add(new V(0, 0.03, 0));
      tubes.push({ pts: [from, tMid, tip], r0: 0.032, r1: 0.01, seg: 6, radial: 5, lump: 0.05 });
      blobs.push({ p: tip.clone().add(new V(0, 0.05, 0)), r: 0.2 + rng() * 0.08 });
    }
  }

  // Isi tajuk supaya rimbun dan bulat dari jauh, bukan bola terpisah.
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2 + rng() * 0.6;
    const r = 0.18 + rng() * 0.62;
    blobs.push({ p: new V(Math.cos(a) * r, 1.8 + rng() * 0.45 + (0.8 - r) * 0.3, Math.sin(a) * r), r: 0.32 + rng() * 0.14 });
  }
  blobs.push({ p: new V(0.04, 2.5, -0.02), r: 0.4 });

  // Buah: menggantung di bawah gumpalan terluar.
  const outer = blobs
    .map((bl, i) => ({ bl, i, d: Math.hypot(bl.p.x, bl.p.z) }))
    .sort((p, q) => q.d - p.d)
    .slice(0, 16);
  outer.forEach(({ bl }, j) => {
    if (j % 2) return;
    const off = new V((rng() - 0.5) * bl.r * 0.6, -bl.r * 0.82, (rng() - 0.5) * bl.r * 0.6);
    fruits.push({ p: bl.p.clone().add(off), r: 0.05 + rng() * 0.018, color: FRUIT_COLORS[j % FRUIT_COLORS.length] });
  });

  return { tubes, blobs, fruits, hangs };
}

const SKELETON = skeleton();
/** Kerangka untuk scripts/blender/pohon_terakhir.py (diekspor ke data/pohon_terakhir.json). */
export const POHON_SKELETON = SKELETON;

/**
 * Titik gantung tanzaku di ruang dunia (pohon di titik asal, tanpa
 * putaran). Dipakai JapaneseFestivalDecor supaya kertas harapan
 * terikat di dahan, bukan melayang.
 */
export const POHON_HANG_POINTS = SKELETON.hangs.map((p) => [
  p.x * CENTER_TREE_SCALE,
  p.y * CENTER_TREE_SCALE,
  p.z * CENTER_TREE_SCALE,
]);

function useStaticGrowth() {
  const u = useMemo(() => {
    const g = createGrowthUniforms();
    g.uGrow.value = 1e4;
    g.uWind.value = 0.8;
    return g;
  }, []);
  useFrame((_, delta) => {
    u.uTime.value += delta;
  });
  return u;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

/**
 * matRef(material) dipanggil untuk tiap material bunga, supaya
 * CenterTree bisa menaikkan pendarnya saat hover seperti dulu.
 */
// Tajuk Blender bergoyang pelan: makin tinggi makin jauh (dahan bawah diam).
function swayCrown(material, time) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSway = time;
    shader.vertexShader = `uniform float uSway;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
	float swH = max(0.0, position.y - 1.25);
	float swP = position.x * 2.1 + position.z * 1.7;
	transformed.x += sin(uSway * 1.1 + swP) * 0.016 * swH;
	transformed.z += sin(uSway * 0.9 + swP * 1.3) * 0.012 * swH;`,
    );
  };
  material.customProgramCacheKey = () => 'pohon-terakhir-tajuk';
}

// Tajuk = model terpisah pohon-terakhir-tajuk (warna per verteks: warna
// bunga x AO dari Blender), batang + umpak = pohon-terakhir (atlas).
function BakedTree({ baked, trunkGlow, matRef }) {
  const tajuk = useBakedGeometry('pohon-terakhir-tajuk');
  const mats = useMemo(() => {
    const b = baked.material;
    const wood = b.clone();
    wood.emissive = new THREE.Color('#ffd9a8');
    wood.emissiveMap = b.map; // pendar ikut tekstur kulit kayu, bukan lapisan polos
    wood.emissiveIntensity = 0;
    const crown = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.82,
      emissive: new THREE.Color('#b9806e'),
      emissiveIntensity: 0,
    });
    const time = { value: 0 };
    swayCrown(crown, time);
    return { wood, crown, time };
  }, [baked]);
  useFrame((_, delta) => {
    mats.time.value += delta;
  });
  useEffect(
    () => () => {
      mats.wood.dispose();
      mats.crown.dispose();
    },
    [mats],
  );
  useEffect(() => {
    mats.wood.emissiveIntensity = trunkGlow;
  }, [mats, trunkGlow]);
  useEffect(() => {
    matRef?.(mats.crown, 0);
    matRef?.(mats.crown, 1);
  }, [mats, matRef]);
  return (
    <>
      <mesh geometry={baked.geo.Kayu} material={mats.wood} castShadow receiveShadow />
      <mesh geometry={tajuk.TajukA} material={mats.crown} castShadow />
      <mesh geometry={tajuk.TajukB} material={mats.crown} castShadow />
      {tajuk.TajukC && <mesh geometry={tajuk.TajukC} material={mats.crown} castShadow />}
    </>
  );
}

export default function PohonTerakhir({ trunkGlow = 0, matRef }) {
  const baked = useBakedProps();
  const hasBaked = !!baked?.geo.Kayu;
  const uniforms = useStaticGrowth();

  const woodGeometry = useMemo(
    () =>
      merge(
        SKELETON.tubes.map((t) => taperedTube(t.pts, t.r0, t.r1, { segments: t.seg, radial: t.radial, lump: t.lump })),
      ),
    [],
  );
  const woodMat = useMemo(
    () =>
      townMaterial('#5c4030', {
        roughness: 0.95,
        amp: 0.28,
        dirt: 0.45,
        scale: 2.4,
        grime: 0.2,
        emissive: new THREE.Color('#d4a574'),
        emissiveIntensity: 0,
      }),
    [],
  );
  useEffect(
    () => () => {
      woodGeometry.dispose();
      woodMat.dispose();
    },
    [woodGeometry, woodMat],
  );
  useEffect(() => {
    woodMat.emissiveIntensity = trunkGlow;
  }, [woodMat, trunkGlow]);

  // Dua bentuk gumpalan bergantian supaya tajuk tidak terlihat dicetak.
  const crown = useMemo(() => {
    const rng = makeRng(SEED + 1);
    const itemsA = [];
    const itemsB = [];
    SKELETON.blobs.forEach((bl, i) => {
      const leaf = rng() < 0.18;
      const item = {
        x: bl.p.x,
        y: bl.p.y,
        z: bl.p.z,
        s: bl.r / 0.5,
        sy: (bl.r / 0.5) * (0.82 + rng() * 0.22),
        ry: rng() * Math.PI * 2,
        rx: (rng() - 0.5) * 0.4,
        color: leaf ? LEAF[i % LEAF.length] : BLOSSOM[Math.floor(rng() * BLOSSOM.length)],
        grow: -1000,
        phase: rng() * 6.28,
      };
      (i % 2 ? itemsB : itemsA).push(item);
    });
    const blossomMat = () =>
      townMaterial('#ffffff', {
        roughness: 0.78,
        amp: 0.16,
        dirt: 0.08,
        scale: 3.2,
        emissive: new THREE.Color('#b9806e'),
        emissiveIntensity: 0,
      });
    return {
      itemsA,
      itemsB,
      a: { geometry: blobGeometry(0.5, 1.3, { detail: 5, amount: 0.14 }), material: blossomMat() },
      b: { geometry: blobGeometry(0.5, 4.7, { detail: 4, amount: 0.17, squash: 0.8 }), material: blossomMat() },
    };
  }, []);
  useEffect(() => {
    if (hasBaked) return;
    matRef?.(crown.a.material, 0);
    matRef?.(crown.b.material, 1);
  }, [crown, matRef, hasBaked]);

  // Buah: satu InstancedMesh kecil.
  const fruitMesh = useMemo(() => {
    const geo = new THREE.SphereGeometry(1, 14, 10);
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.5,
      metalness: 0.04,
      emissive: new THREE.Color('#e8904f'),
      emissiveIntensity: 0.3,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, SKELETON.fruits.length);
    SKELETON.fruits.forEach((f, i) => {
      _m.compose(f.p, _q.identity(), _s.set(f.r, f.r * 1.06, f.r));
      mesh.setMatrixAt(i, _m);
      mesh.setColorAt(i, _c.set(f.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    return mesh;
  }, []);
  useEffect(
    () => () => {
      fruitMesh.geometry.dispose();
      fruitMesh.material.dispose();
      fruitMesh.dispose();
    },
    [fruitMesh],
  );

  const kit = (
        <>
      <mesh geometry={woodGeometry} material={woodMat} castShadow receiveShadow />
      <GrowInstances
        geometry={crown.a.geometry}
        material={crown.a.material}
        items={crown.itemsA}
        uniforms={uniforms}
        castShadow
      />
      <GrowInstances
        geometry={crown.b.geometry}
        material={crown.b.material}
        items={crown.itemsB}
        uniforms={uniforms}
        castShadow
      />
        </>
  );
  return (
    <group>
      {hasBaked ? (
        <ModelBoundary name="Tajuk Pohon Terakhir" fallback={kit}>
          <Suspense fallback={kit}>
            <BakedTree baked={baked} trunkGlow={trunkGlow} matRef={matRef} />
          </Suspense>
        </ModelBoundary>
      ) : (
        kit
      )}
      <primitive object={fruitMesh} />
    </group>
  );
}
