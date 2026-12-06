/**
 * Lanskap senja di sekitar Menara Jam (revamp, versi pulih saja).
 * Dulu plaza berupa piringan datar yang melayang di latar ungu kosong.
 * Sekarang: langit senja (SkyDome kit + IBL), padang rumput yang naik
 * pelan menjadi bukit di kejauhan, rumpun pohon di sekeliling cakrawala,
 * rumput instanced, cincin batu di tepi kerikil, dan jalur batu pijakan
 * dari padang menuju torii. Plaza (r ≤ 9) tetap datar dan tidak
 * disentuh, jadi semua benda lama tetap di tempatnya.
 *
 * Kamera Menara Jam bisa diputar penuh, jadi bukit dan pohon disebar
 * 360°. Bukit jadi satu geometri, pohon jauh jadi dua (batang + tajuk
 * berwarna per verteks), batu satu InstancedMesh: total enam draw call.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import SkyDome from '../kit/SkyDome';
import GrassField from '../kit/GrassField';
import { townMaterial } from '../kit/materials';
import { merge, place } from '../kit/geometry';
import { kitCrown, kitRock, kitTrunk } from '../kit/treeParts';
import { makeRng, smoothstep, wave3 } from '../kit/rng';

// Horizon = warna kabut ruangan (#7a5868) supaya langit, kabut dan
// tanah menyatu. Matahari rendah di belakang menara: cahaya balik.
const PALETTE = {
  a: { top: '#241a33', mid: '#7d5a78', sun: '#ffc79a', fog: '#7a5868' },
  b: { top: '#241a33', mid: '#7d5a78', sun: '#ffc79a', fog: '#7a5868' },
};
const SUN_DIR = new THREE.Vector3(-0.35, 0.1, -0.93).normalize();

const PLAZA_R = 9.2;
// Permukaan kerikil plaza (Environment.jsx) dan tanah padang di dekatnya.
const PLAZA_Y = -0.02;
const OUTER_Y = -0.09;
// Jalur dari padang ke torii (z = 5,5): sumbu x = 0, sisi +z.
const PATH_HALF = 0.75;

export function groundHeight(x, z) {
  const r = Math.hypot(x, z);
  const rise = smoothstep(14, 58, r);
  return -0.06 + rise * (2.2 + 2.6 * wave3(x * 0.05, 0.3, z * 0.05));
}

function Ground({ isMobile }) {
  const geometry = useMemo(() => {
    const seg = isMobile ? 90 : 150;
    const g = new THREE.PlaneGeometry(150, 150, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, groundHeight(pos.getX(i), pos.getZ(i)));
    }
    g.computeVertexNormals();
    return g;
  }, [isMobile]);
  const material = useMemo(
    () => townMaterial('#5f6440', { roughness: 0.96, amp: 0.22, dirt: 0.35, scale: 0.6 }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  // Sedikit di bawah plaza (y −0.02) supaya tidak berkedip.
  return <mesh geometry={geometry} material={material} position={[0, -0.03, 0]} receiveShadow />;
}

// ---------------------------------------------------------------- bukit

function buildHills() {
  const rng = makeRng(404);
  const parts = [];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const r = 46 + rng() * 10;
    const size = 10 + rng() * 7;
    const k = 0.26 + rng() * 0.1;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    parts.push(
      place(kitCrown({ radius: 1, seed: 400 + (i % 6), lobes: 4, detail: 3 }).clone(), {
        p: [x, groundHeight(x, z) - size * 0.15, z],
        r: [0, rng() * 6.283, 0],
        s: [size, size * k * 2, size],
      }),
    );
  }
  return merge(parts);
}

function Hills() {
  const geometry = useMemo(() => buildHills(), []);
  const material = useMemo(() => townMaterial('#4f4a46', { roughness: 1, amp: 0.15, dirt: 0.2, scale: 0.2 }), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  // Jauh di kabut: tidak ikut pass bayangan (RoomShadows).
  return <mesh geometry={geometry} material={material} userData={{ noShadow: true }} />;
}

// ------------------------------------------------------- pohon cakrawala

const TREE_GREENS = ['#46573a', '#4e5f3e', '#3f5036', '#56653f', '#5b5a3c'];

function buildForest(count) {
  const rng = makeRng(77);
  const trunks = [];
  const crowns = [];
  const col = new THREE.Color();
  for (let guard = 0; trunks.length < count && guard < count * 20; guard++) {
    const a = rng() * Math.PI * 2;
    // Rumpun: kepadatan naik-turun mengikuti sudut, jadi ada celah lapang.
    const density = 0.5 + 0.5 * Math.sin(a * 3 + 1.3);
    if (rng() > 0.2 + 0.8 * density) continue;
    const r = 23 + rng() * 17;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = groundHeight(x, z) - 0.05;
    const s = 1.1 + rng() * 1.2;
    const ry = rng() * 6.283;
    const v = trunks.length % 6;
    trunks.push(
      place(kitTrunk({ height: 1.5, r0: 0.14, r1: 0.08, seed: 500 + v, branches: 2 }).clone(), {
        p: [x, y, z],
        r: [0, ry, 0],
        s,
      }),
    );
    // Hijau tiap pohon beda; puncak tajuk lebih terang (langit), bawah gelap.
    const crown = kitCrown({ radius: 0.85, seed: 510 + v, detail: 2 }).clone();
    col.set(TREE_GREENS[Math.floor(rng() * TREE_GREENS.length)]);
    const pos = crown.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const t = Math.min(1, Math.max(0, (pos.getY(i) + 0.7) / 1.55));
      const k = 0.72 + 0.4 * t;
      colors[i * 3] = col.r * k;
      colors[i * 3 + 1] = col.g * k;
      colors[i * 3 + 2] = col.b * k;
    }
    crown.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    crowns.push(place(crown, { p: [x, y + 1.9 * s, z], r: [0, ry, 0], s }));
  }
  return { trunks: merge(trunks), crowns: merge(crowns, ['position', 'normal', 'color']) };
}

function HorizonTrees({ isMobile }) {
  const forest = useMemo(() => buildForest(isMobile ? 24 : 64), [isMobile]);
  const trunkMat = useMemo(() => townMaterial('#3e2c22', { roughness: 0.95, amp: 0.2, dirt: 0.3, scale: 2 }), []);
  const crownMat = useMemo(
    () => townMaterial('#ffffff', { roughness: 0.9, amp: 0.16, dirt: 0.12, scale: 1.4, vertexColors: true }),
    [],
  );
  useEffect(
    () => () => {
      forest.trunks.dispose();
      forest.crowns.dispose();
    },
    [forest],
  );
  useEffect(
    () => () => {
      trunkMat.dispose();
      crownMat.dispose();
    },
    [trunkMat, crownMat],
  );
  return (
    <group>
      <mesh geometry={forest.trunks} material={trunkMat} userData={{ noShadow: true }} />
      <mesh geometry={forest.crowns} material={crownMat} userData={{ noShadow: true }} />
    </group>
  );
}

// ------------------------------------------- cincin batu + batu pijakan

function buildStones() {
  const rng = makeRng(913);
  const list = [];
  // Cincin di tepi kerikil, dengan celah selebar torii di sisi +z.
  const n = 104;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.03;
    const r = PLAZA_R - 0.05 + (rng() - 0.5) * 0.22;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const sy = 0.11 + rng() * 0.1;
    // Tanah padang 7 cm di bawah kerikil: batu dibenamkan supaya tidak
    // tampak melayang dari sisi luar.
    const stone = {
      x,
      y: OUTER_Y + sy * 0.42,
      z,
      rx: (rng() - 0.5) * 0.25,
      ry: -a + (rng() - 0.5) * 0.6,
      rz: (rng() - 0.5) * 0.25,
      sx: 0.36 + rng() * 0.24,
      sy,
      sz: 0.26 + rng() * 0.16,
    };
    if (Math.abs(x) < PATH_HALF + 0.35 && z > 0) continue;
    list.push(stone);
  }
  // Batu pijakan: lanjutan tobi-ishi lama (z 3,0 … 5,4) ke padang.
  [6.6, 7.8, 9.1, 10.4, 11.7, 13.0].forEach((z, i) => {
    list.push({
      x: (i % 2 ? 0.22 : -0.18) + (rng() - 0.5) * 0.12,
      y: (z < 9 ? PLAZA_Y : OUTER_Y) + 0.075 * 0.4,
      z,
      rx: 0,
      ry: rng() * 3.14,
      rz: 0,
      sx: 0.62 + rng() * 0.12,
      sy: 0.075,
      sz: 0.5 + rng() * 0.1,
    });
  });
  return list;
}

function Stones() {
  const ref = useRef();
  const stones = useMemo(() => buildStones(), []);
  const material = useMemo(() => townMaterial('#8a8174', { roughness: 0.95, amp: 0.22, dirt: 0.4, scale: 3 }), []);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    stones.forEach((st, i) => {
      q.setFromEuler(e.set(st.rx, st.ry, st.rz));
      m.compose(p.set(st.x, st.y, st.z), q, s.set(st.sx, st.sy, st.sz));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [stones]);
  // Geometri batu dari cache kit (tidak di-dispose R3F: lewat args).
  // noCast: cukup menerima bayangan; kontaknya diurus N8AO.
  return (
    <instancedMesh
      ref={ref}
      args={[kitRock(9), material, stones.length]}
      receiveShadow
      userData={{ noCast: true }}
    />
  );
}

// ------------------------------------------------------------ rumput

// Rumput di cincin luar plaza; plaza sendiri bersih (kerikil karesansui),
// jalur batu pijakan juga dibiarkan lapang.
function sampleGrass(rng) {
  const a = rng() * Math.PI * 2;
  const r = PLAZA_R + 0.3 + Math.pow(rng(), 1.6) * 16;
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r;
  if (Math.abs(x) < PATH_HALF && z > 0) return null;
  return [x, z];
}

const GRASS_DUSK = ['#56653a', '#61703f', '#4d5c36', '#6b7444', '#5a6a3c'];

export default function MenaraLandscape({ isMobile }) {
  const mixRef = useRef(0);
  return (
    <>
      <SkyDome palette={PALETTE} sunDir={SUN_DIR} mixRef={mixRef} envIntensity={[0.35, 0.35]} />
      <Ground isMobile={isMobile} />
      <Hills />
      <HorizonTrees isMobile={isMobile} />
      <Stones />
      <GrassField
        count={isMobile ? 2600 : 7000}
        sample={sampleGrass}
        heightAt={groundHeight}
        colors={GRASS_DUSK}
        scale={1.15}
        seed={21}
        glow={0.18}
      />
    </>
  );
}
