/**
 * Tanah Lorong Pohon: relief (rata di jalan, bergelombang di padang,
 * bukit di tepi), jalan tanah dengan batu pijakan di padang, batu tepi,
 * rumput malam, bunga kecil, semak, batu berlumut, jamur yang berpendar
 * redup di kaki pohon, dan daun gugur di lantai terowongan.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { makeRng } from '../kit/rng';
import { merge, place } from '../kit/geometry';
import { mixHex, paint, paintBy } from '../kit/paint';
import { townMaterial } from '../kit/materials';
import { kitRock } from '../kit/treeParts';
import { mossyRockGeometry, shrubGeometry } from '../kit/gardenProps';
import { flowerHeadGeometry } from '../kit/flowerHead';
import GrassField from '../kit/GrassField';
import {
  ARCH_A,
  ARCH_B,
  ARCH_HALF,
  BENCH,
  BIG_TREE,
  GARDEN_TREES,
  MONUMENT,
  PATH_HALF,
  PATH_Z0,
  PATH_Z1,
  groundY,
  pathX,
} from './layout';

const KEEP = ['position', 'normal', 'color'];

/** Pendar mengikuti warna verteks (topi jamur toska / kuning). */
function glowByVertexColor(m) {
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      'vec3 totalEmissiveRadiance = emissive;',
      'vec3 totalEmissiveRadiance = emissive * vColor.rgb;',
    );
  };
  m.customProgramCacheKey = () => 'lorong-glow-vc';
  return m;
}
const ss = THREE.MathUtils.smoothstep;
const _c = new THREE.Color();
const _d = new THREE.Color();

/** 0..1: seberapa dalam titik ini di lantai terowongan. */
function tunnelness(x, z) {
  const inA = ss(z, ARCH_A[ARCH_A.length - 1] - 1.6, ARCH_A[ARCH_A.length - 1] - 0.2) * (1 - ss(z, ARCH_A[0] + 0.8, ARCH_A[0] + 2.2));
  const inB = ss(z, ARCH_B[ARCH_B.length - 1] - 1.4, ARCH_B[ARCH_B.length - 1]) * (1 - ss(z, ARCH_B[0] + 0.4, ARCH_B[0] + 1.8));
  return Math.max(inA, inB) * (1 - ss(Math.abs(x), 3.6, 6.2));
}

function pathness(x, z) {
  if (z > PATH_Z0 + 1.5 || z < PATH_Z1 - 2.2) return 0;
  const dp = Math.abs(x - pathX(z));
  return 1 - ss(dp, PATH_HALF * 0.72, PATH_HALF * 1.28);
}

function terrainGeometry(isMobile) {
  const g = new THREE.PlaneGeometry(66, 78, isMobile ? 88 : 132, isMobile ? 104 : 156);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, -14);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, groundY(pos.getX(i), pos.getZ(i)));
  }
  g.computeVertexNormals();
  paintBy(g, (x, y, z) => {
    const n1 = Math.sin(x * 1.7 + z * 1.3) * Math.sin(x * 0.6 - z * 2.1);
    const n2 = Math.sin(x * 0.37 - z * 0.52 + 2.1);
    _c.set('#2c4428').lerp(_d.set('#3e5a33'), 0.5 + 0.35 * n1 + 0.15 * n2);
    const tun = tunnelness(x, z);
    _c.lerp(_d.set('#3a3123').lerp(new THREE.Color('#4b3f2b'), 0.5 + 0.5 * n1), tun * 0.85);
    const far = ss(Math.abs(x), 9, 17) + ss(-z, 40, 48) + ss(z, 9, 14);
    _c.lerp(_d.set('#1e2d1d'), Math.min(1, far) * 0.75);
    const p = pathness(x, z);
    const dp = Math.abs(x - pathX(z));
    // Bibir jalan sedikit gelap (tanah lembap, lumut), jalan sendiri tanah padat.
    const lip = Math.exp(-Math.pow((dp - PATH_HALF * 1.1) / 0.2, 2)) * (p > 0 || dp < 1.4 ? 1 : 0);
    _c.lerp(_d.set('#2a3a22'), lip * 0.35);
    _c.lerp(_d.set('#6a5442').lerp(new THREE.Color('#7f6750'), 0.5 + 0.5 * n1), p);
    return _c;
  });
  return g;
}

/** Batu pijakan di padang, tanah + akar melintang di terowongan, batu tepi. */
function pathStones(seed = 3) {
  const rng = makeRng(seed);
  const parts = [];
  for (let z = -4.6; z > -26.4; z -= 0.6 + rng() * 0.12) {
    const n = rng() < 0.3 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const x = pathX(z) + (n === 2 ? (k ? 0.22 : -0.22) : (rng() - 0.5) * 0.36);
      const w = 0.34 + rng() * 0.2;
      const d = 0.26 + rng() * 0.14;
      const g = kitRock(Math.floor(rng() * 40) + 1).clone();
      place(g, { p: [x, groundY(x, z) + 0.012, z + (rng() - 0.5) * 0.12], r: [0, rng() * Math.PI, 0], s: [w, 0.07, d] });
      const tone = rng();
      paintBy(g, (px, py, pz, nx, ny) => {
        _c.set('#77736a').lerp(_d.set('#938d80'), tone);
        if (ny < 0.6) _c.lerp(_d.set('#4f5638'), 0.35);
        return _c;
      });
      parts.push(g);
    }
  }
  // Batu kecil di kedua bibir jalan.
  for (let z = PATH_Z0 - 0.5; z > PATH_Z1 + 1; z -= 0.38) {
    for (const side of [-1, 1]) {
      if (rng() > 0.42) continue;
      const x = pathX(z) + side * (PATH_HALF + 0.04 + rng() * 0.22);
      const s = 0.07 + rng() * 0.11;
      const g = kitRock(Math.floor(rng() * 40) + 1).clone();
      place(g, { p: [x, groundY(x, z) + s * 0.25, z], r: [0, rng() * 3, 0], s: [s * 1.3, s, s] });
      paint(g, `#${mixHex('#5d5a52', '#837d71', rng()).getHexString()}`);
      parts.push(g);
    }
  }
  return merge(parts, KEEP);
}

function nearTrunk(x, z) {
  for (const zz of [...ARCH_A, ...ARCH_B]) {
    if (Math.abs(z - zz) < 0.7 && Math.abs(Math.abs(x) - ARCH_HALF) < 0.55) return true;
  }
  for (const t of GARDEN_TREES) if (Math.hypot(x - t.x, z - t.z) < 0.7) return true;
  if (Math.hypot(x - BIG_TREE.x, z - BIG_TREE.z) < 2.4) return true;
  if (Math.abs(x - MONUMENT.x) < 0.9 && Math.abs(z - MONUMENT.z) < 0.6) return true;
  if (Math.abs(x - BENCH.x) < 1.0 && Math.abs(z - BENCH.z) < 0.55) return true;
  return false;
}

function grassSample(rng) {
  const x = (rng() - 0.5) * 24;
  const z = 6.5 - rng() * 43;
  if (Math.abs(x - pathX(z)) < PATH_HALF + 0.16) return null;
  if (nearTrunk(x, z)) return null;
  if (tunnelness(x, z) > 0.4 && rng() < 0.7) return null;
  return [x, z];
}

const NIGHT_GRASS = ['#3c5631', '#47653a', '#55733f', '#34502e', '#5d7b45', '#4c6a38'];

/** Semak, batu berlumut, dan jamur berpendar. */
function gardenBits(seed = 11) {
  const rng = makeRng(seed);
  const shrubs = [];
  const rocks = [];
  const caps = [];
  const stems = [];
  const shrubSpots = [];
  // Dinding terowongan: semak rapat di luar batang.
  for (const zz of [...ARCH_A, ...ARCH_B]) {
    for (const side of [-1, 1]) {
      shrubSpots.push([side * (ARCH_HALF + 0.9 + rng() * 0.8), zz + (rng() - 0.5) * 1.6, 0.8 + rng() * 0.4]);
      if (rng() < 0.7) shrubSpots.push([side * (ARCH_HALF + 2.0 + rng() * 1.2), zz + (rng() - 0.5) * 1.8, 1.0 + rng() * 0.5]);
    }
  }
  for (const t of GARDEN_TREES) {
    shrubSpots.push([t.x + (rng() - 0.5) * 2.2, t.z + (rng() - 0.5) * 2.2, 0.7 + rng() * 0.4]);
  }
  shrubSpots.forEach(([x, z, s], i) => {
    if (Math.abs(x - pathX(z)) < PATH_HALF + 0.6) return;
    const g = shrubGeometry(1 + (i % 6), { bloom: i % 3 ? '#e9e4f2' : '#c9d4ff', blooms: 5, leafDark: '#2b4526', leafLight: '#5d7f43' }).clone();
    place(g, { p: [x, groundY(x, z) - 0.04, z], r: [0, rng() * 6, 0], s: s * 1.35 });
    shrubs.push(g);
  });
  for (let i = 0; i < 18; i++) {
    const side = rng() < 0.5 ? -1 : 1;
    const z = 4 - rng() * 38;
    const x = side * (1.6 + rng() * 5.5);
    if (Math.abs(x - pathX(z)) < PATH_HALF + 0.5 || nearTrunk(x, z)) continue;
    const s = 0.25 + rng() * 0.45;
    const g = mossyRockGeometry(1 + (i % 8), { moss: 0.6 }).clone();
    place(g, { p: [x, groundY(x, z) + s * 0.12, z], r: [0, rng() * 6, 0], s: [s * 1.4, s, s * 1.2] });
    rocks.push(g);
  }
  // Jamur kecil di kaki pohon taman dan busur.
  const roots = [...GARDEN_TREES.map((t) => [t.x, t.z, 0.75]), ...[...ARCH_A, ...ARCH_B].flatMap((zz) => [[-ARCH_HALF, zz, 0.5], [ARCH_HALF, zz, 0.5]])];
  roots.forEach(([tx, tz, rr]) => {
    if (rng() < 0.35) return;
    const n = 2 + Math.floor(rng() * 3);
    const a0 = rng() * 6.28;
    for (let k = 0; k < n; k++) {
      const a = a0 + k * 0.5 + rng() * 0.3;
      const x = tx + Math.cos(a) * (rr + rng() * 0.3);
      const z = tz + Math.sin(a) * (rr + rng() * 0.3);
      const y = groundY(x, z);
      const h = 0.05 + rng() * 0.07;
      const r = 0.03 + rng() * 0.035;
      stems.push(paint(place(new THREE.CylinderGeometry(r * 0.3, r * 0.4, h, 6), { p: [x, y + h / 2, z] }), '#d9d1c0'));
      const cap = new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      place(cap, { p: [x, y + h - r * 0.15, z], s: [1, 0.6, 1] });
      caps.push(paint(cap, rng() < 0.6 ? '#9de8d6' : '#f2d99a'));
    }
  });
  return {
    shrubs: merge(shrubs, KEEP),
    rocks: merge(rocks, KEEP),
    stems: merge(stems, KEEP),
    caps: merge(caps, KEEP),
  };
}

/** Bunga malam kecil (putih, biru pucat, merah muda) di bibir jalan dan padang. */
function useFlowers(count, seed = 21) {
  return useMemo(() => {
    const rng = makeRng(seed);
    const colors = ['#f3efe6', '#bccaff', '#f0c9d8'];
    const sets = colors.map(() => []);
    for (let tries = 0, made = 0; made < count && tries < count * 10; tries++) {
      const z = -5 - rng() * 21;
      const side = rng() < 0.5 ? -1 : 1;
      const dp = PATH_HALF + 0.15 + Math.pow(rng(), 1.6) * 3.6;
      const x = pathX(z) + side * dp;
      if (nearTrunk(x, z)) continue;
      const m = new THREE.Matrix4();
      const s = 0.035 + rng() * 0.03;
      const tilt = new THREE.Euler((rng() - 0.5) * 0.4, rng() * 6.28, (rng() - 0.5) * 0.4);
      m.compose(new THREE.Vector3(x, groundY(x, z) + 0.16 + rng() * 0.1, z), new THREE.Quaternion().setFromEuler(tilt), new THREE.Vector3(s, s, s));
      sets[Math.floor(rng() * colors.length)].push(m);
      made++;
    }
    return colors.map((c, i) => ({ geometry: flowerHeadGeometry(c, '#f1cf72'), matrices: sets[i] }));
  }, [count, seed]);
}

function InstancedSet({ geometry, matrices, material }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((mt, i) => m.setMatrixAt(i, mt));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    m.userData.noCast = true;
    return m;
  }, [geometry, matrices, material]);
  useEffect(() => () => mesh.dispose(), [mesh]);
  return <primitive object={mesh} />;
}

/** Daun gugur di lantai terowongan dan bibir jalan. */
function useFallenLeaves(count, seed = 31) {
  return useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.05);
    shape.quadraticCurveTo(0.032, -0.005, 0, 0.05);
    shape.quadraticCurveTo(-0.032, -0.005, 0, -0.05);
    const g = new THREE.ShapeGeometry(shape, 4);
    g.rotateX(-Math.PI / 2);
    const rng = makeRng(seed);
    const tones = ['#8a5a2b', '#a8702f', '#6e4a2a', '#9c4f2c', '#b98a3e', '#5b4a2c'];
    const list = [];
    for (let tries = 0; list.length < count && tries < count * 8; tries++) {
      const z = PATH_Z0 - rng() * (PATH_Z0 - PATH_Z1);
      const x = (rng() - 0.5) * 9;
      const tun = tunnelness(x, z);
      const edge = Math.abs(Math.abs(x - pathX(z)) - PATH_HALF) < 0.5 ? 0.5 : 0;
      if (rng() > Math.max(tun, edge, 0.05)) continue;
      const m = new THREE.Matrix4();
      const s = 0.8 + rng() * 0.9;
      m.compose(
        new THREE.Vector3(x, groundY(x, z) + 0.012 + rng() * 0.01, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler((rng() - 0.5) * 0.3, rng() * 6.28, (rng() - 0.5) * 0.3)),
        new THREE.Vector3(s, s, s),
      );
      list.push({ m, c: tones[Math.floor(rng() * tones.length)] });
    }
    return { geometry: g, list };
  }, [count, seed]);
}

function FallenLeaves({ count }) {
  const { geometry, list } = useFallenLeaves(count);
  const material = useMemo(() => townMaterial('#ffffff', { roughness: 0.9, side: THREE.DoubleSide, amp: 0.1, dirt: 0.2 }), []);
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geometry, material, list.length);
    const c = new THREE.Color();
    list.forEach((l, i) => {
      m.setMatrixAt(i, l.m);
      m.setColorAt(i, c.set(l.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    m.userData.noCast = true;
    return m;
  }, [geometry, material, list]);
  useEffect(
    () => () => {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
    [mesh, geometry, material],
  );
  return <primitive object={mesh} />;
}

export default function LorongGround({ isMobile }) {
  const data = useMemo(() => {
    const terrain = terrainGeometry(isMobile);
    const stones = pathStones();
    const bits = gardenBits();
    return { terrain, stones, ...bits };
  }, [isMobile]);
  useEffect(
    () => () => {
      Object.values(data).forEach((g) => g?.dispose?.());
    },
    [data],
  );
  const mats = useMemo(
    () => ({
      ground: townMaterial('#ffffff', { vertexColors: true, roughness: 1, amp: 0.24, dirt: 0.42, scale: 1.3 }),
      stone: townMaterial('#ffffff', { vertexColors: true, roughness: 0.92, amp: 0.2, dirt: 0.5, scale: 3 }),
      plant: townMaterial('#ffffff', { vertexColors: true, roughness: 0.85, amp: 0.12, dirt: 0.2 }),
      stem: townMaterial('#ffffff', { vertexColors: true, roughness: 0.8, amp: 0.05, dirt: 0.1 }),
      cap: glowByVertexColor(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.4 })),
      flower: townMaterial('#ffffff', { vertexColors: true, roughness: 0.7, amp: 0.05, dirt: 0.05 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const flowers = useFlowers(isMobile ? 110 : 260);
  return (
    <group>
      <mesh geometry={data.terrain} material={mats.ground} receiveShadow userData={{ noCast: true }} />
      <mesh geometry={data.stones} material={mats.stone} receiveShadow userData={{ noCast: true }} />
      <mesh geometry={data.shrubs} material={mats.plant} castShadow receiveShadow />
      <mesh geometry={data.rocks} material={mats.stone} castShadow receiveShadow />
      <mesh geometry={data.stems} material={mats.stem} userData={{ noCast: true }} />
      <mesh geometry={data.caps} material={mats.cap} userData={{ noShadow: true }} />
      <GrassField count={isMobile ? 4200 : 11000} sample={grassSample} heightAt={groundY} colors={NIGHT_GRASS} scale={1.55} seed={17} glow={0.05} />
      {flowers.map((f, i) => (
        <InstancedSet key={i} geometry={f.geometry} matrices={f.matrices} material={mats.flower} />
      ))}
      <FallenLeaves count={isMobile ? 220 : 520} />
    </group>
  );
}
