/**
 * Properti Menara Jam:
 * - Torii merah myōjin di sandō (tiang sedikit miring ke dalam, kasagi
 *   melengkung, kaki hitam), plakat dengan lambang bunga aprikot.
 * - Dua pasang lentera batu kasuga di kiri-kanan sandō, menyala senja.
 * - Tsukubai (tempat cuci tangan batu): pancuran bambu meneteskan air,
 *   riak melingkar di permukaannya, gayung bambu di bibirnya.
 * - Shishi-odoshi: tabung bambu yang terisi, menunduk menumpahkan air,
 *   lalu memukul batu. Detak waktu di halaman menara.
 * - Jejak orang: payung kertas tertinggal di bangku, sapu bersandar di
 *   lentera dengan tumpukan kelopak aprikot, kertas omikuji terikat di
 *   rak, kotak persembahan di depan honden.
 *
 * Model Blender (scripts/blender/menara_props.py → menara-props.glb/.webp,
 * warna + AO terpanggang, disinari matahari halaman) menggantikan badan
 * semua properti di atas; tiap mesh ada di koordinat lokal grupnya di sini.
 * Tetap dari kode: cahaya rumah api lentera, air/tetes/riak tsukubai,
 * semburan shishi-odoshi (tabungnya mesh Blender yang tetap diputar),
 * kelopak, lampu. Gagal dimuat = versi kode seperti dulu.
 */
import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from '../kit/rng';
import { merge, place, roundedBox } from '../kit/geometry';
import { mixHex, paint } from '../kit/paint';
import { townMaterial } from '../kit/materials';
import { kitRock } from '../kit/treeParts';
import { stoneLanternGeometries } from '../kit/stoneLantern';
import { ModelBoundary, useBakedModel, useBakedNormal } from '../peta/BakedModel';
import { benchGeometry } from '../kit/streetFurniture';
import { toriiGeometry } from '../kit/toriiKit';
import { BENCH, OMIKUJI, PLATFORM_R, PLATFORM_TOP, SHISHI, STONE_LANTERNS, TORII_HALF, TORII_Z, TSUKUBAI, groundY } from './layout';

const KEEP = ['position', 'normal', 'color'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Batang bambu dengan ruas (cincin lebih gelap) di sepanjang a → b. */
function bamboo(a, b, r, { nodes = 4, color = '#8a9a52', node = '#6c7a3e' } = {}) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const parts = [];
  const g = new THREE.CylinderGeometry(r, r * 1.04, len, 10, 1, false);
  paint(g, color);
  parts.push(g);
  for (let i = 1; i <= nodes; i++) {
    const y = -len / 2 + (len * i) / (nodes + 1);
    parts.push(paint(place(new THREE.CylinderGeometry(r * 1.12, r * 1.12, r * 0.5, 10), { p: [0, y, 0] }), node));
  }
  const m = merge(parts, KEEP);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  m.applyQuaternion(q);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  m.translate(mid.x, mid.y, mid.z);
  return m;
}

// --------------------------------------------------------------- tsukubai
function tsukubaiGeometry() {
  const stone = [];
  const wood = [];
  const basin = new THREE.LatheGeometry(
    [
      [0.001, 0],
      [0.34, 0],
      [0.4, 0.08],
      [0.4, 0.3],
      [0.36, 0.42],
      [0.23, 0.45],
      [0.2, 0.4],
      [0.17, 0.31],
      [0.001, 0.29],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    28,
  );
  stone.push(paint(basin, '#857e72'));
  // Batu depan (pijakan) dan dua batu samping.
  const rng = makeRng(31);
  [
    [0, 0.62, 0.34, 0.08],
    [-0.62, 0.22, 0.22, 0.16],
    [0.6, 0.3, 0.2, 0.13],
  ].forEach(([x, z, s, h]) => {
    const g = kitRock(Math.floor(rng() * 40) + 1).clone();
    place(g, { p: [x, h * 0.4, z], r: [0, rng() * 3, 0], s: [s * 2.2, h * 2.2, s * 1.8] });
    stone.push(paint(g, `#${mixHex('#6f695e', '#8f887b', rng()).getHexString()}`));
  });
  // Pancuran bambu (kakei): tiang di belakang, pipa ke atas mangkuk.
  const post = bamboo(V(0.05, 0, -0.62), V(0.05, 0.98, -0.62), 0.04, { nodes: 3 });
  const pipe = bamboo(V(0.05, 0.9, -0.66), V(0.0, 0.84, -0.05), 0.026, { nodes: 2 });
  // Gayung (hishaku) melintang di bibir.
  const handle = bamboo(V(-0.32, 0.46, 0.06), V(0.24, 0.47, 0.14), 0.008, { nodes: 1, color: '#b3a06a', node: '#95834f' });
  const cup = paint(
    place(new THREE.CylinderGeometry(0.05, 0.045, 0.07, 12, 1, false), { p: [0.27, 0.49, 0.145] }),
    '#b8a46e',
  );
  wood.push(post, pipe, handle, cup);
  return { stone: merge(stone, KEEP), wood: merge(wood, KEEP) };
}

const RIPPLES = 3;
function TsukubaiWater({ material }) {
  const drop = useRef();
  const rings = useRef([]);
  const ringMats = useMemo(
    () =>
      Array.from(
        { length: RIPPLES },
        () => new THREE.MeshBasicMaterial({ color: '#ffe7c4', transparent: true, opacity: 0, depthWrite: false }),
      ),
    [],
  );
  useEffect(() => () => ringMats.forEach((m) => m.dispose()), [ringMats]);
  const ringGeo = useMemo(() => new THREE.RingGeometry(0.9, 1, 32).rotateX(-Math.PI / 2), []);
  useEffect(() => () => ringGeo.dispose(), [ringGeo]);
  const state = useRef({ t: 0, next: 0 });
  useFrame((_, delta) => {
    const s = state.current;
    s.t += Math.min(delta, 0.05);
    const period = 1.7;
    const u = (s.t % period) / period;
    // Tetes jatuh dari ujung pipa (y 0.83) ke air (y 0.4) di 25% awal.
    if (drop.current) {
      const fall = Math.min(1, u / 0.22);
      drop.current.position.y = 0.83 - 0.43 * fall * fall;
      drop.current.visible = fall < 1;
    }
    const idx = Math.floor(s.t / period);
    rings.current.forEach((ring, i) => {
      if (!ring) return;
      // Tiap riak milik satu tetes; tiga tetes terakhir masih terlihat.
      const age = s.t - (idx - i) * period - 0.22 * period;
      const k = age / 1.6;
      const on = age > 0 && k < 1;
      ring.visible = on;
      if (!on) return;
      const r = 0.02 + k * 0.17;
      ring.scale.set(r, 1, r);
      ringMats[i].opacity = (1 - k) * 0.35;
    });
  });
  return (
    <group>
      <mesh position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]} material={material}>
        <circleGeometry args={[0.2, 28]} />
      </mesh>
      <mesh ref={drop} position={[0, 0.83, -0.05]}>
        <sphereGeometry args={[0.012, 8, 6]} />
        <meshStandardMaterial color="#dfe8ee" roughness={0.1} metalness={0} />
      </mesh>
      {ringMats.map((m, i) => (
        <mesh
          key={i}
          ref={(el) => {
            rings.current[i] = el;
          }}
          position={[0, 0.405, -0.05]}
          geometry={ringGeo}
          material={m}
          visible={false}
        />
      ))}
    </group>
  );
}

// ---------------------------------------------------------- shishi-odoshi
const SHISHI_PERIOD = 8.5;
function shishiFrame() {
  const parts = [];
  // Dua tiang dan palang poros.
  for (const sz of [-1, 1]) parts.push(bamboo(V(0, 0, sz * 0.11), V(0, 0.62, sz * 0.11), 0.03, { nodes: 2 }));
  parts.push(bamboo(V(0, 0.52, -0.16), V(0, 0.52, 0.16), 0.014, { nodes: 0, color: '#6d5a3a' }));
  // Pipa pengisi dari belakang ke atas mulut tabung.
  parts.push(bamboo(V(-0.95, 0.95, 0), V(-0.95, 0, 0), 0.032, { nodes: 3 }));
  parts.push(bamboo(V(-0.95, 0.9, 0), V(-0.52, 0.8, 0), 0.02, { nodes: 1 }));
  // Batu yang dipukul ekor tabung dan kolam kecil di bawah mulutnya.
  const rng = makeRng(5);
  const hit = kitRock(7).clone();
  place(hit, { p: [0.36, 0.09, 0], s: [0.2, 0.18, 0.18] });
  parts.push(paint(hit, '#7c766a'));
  const pool = new THREE.LatheGeometry(
    [
      [0.001, 0],
      [0.26, 0],
      [0.3, 0.12],
      [0.24, 0.16],
      [0.2, 0.12],
      [0.001, 0.11],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    22,
  );
  place(pool, { p: [-0.55, 0, 0] });
  parts.push(paint(pool, '#857e72'));
  for (let i = 0; i < 4; i++) {
    const g = kitRock(Math.floor(rng() * 40) + 1).clone();
    const a = rng() * 6.28;
    place(g, { p: [-0.55 + Math.cos(a) * 0.36, 0.04, Math.sin(a) * 0.36], s: 0.09 + rng() * 0.05 });
    parts.push(paint(g, '#6f695e'));
  }
  return merge(parts, KEEP);
}

function shishiTube() {
  // Tabung sepanjang sumbu x; poros di x = 0. Mulut terpotong miring di −x.
  const g = bamboo(V(-0.5, 0, 0), V(0.42, 0, 0), 0.055, { nodes: 2, color: '#93a258', node: '#728144' });
  return g;
}

function Shishi({ wood, baked }) {
  const ownFrame = useMemo(() => (baked ? null : shishiFrame()), [baked]);
  const ownTube = useMemo(() => (baked ? null : shishiTube()), [baked]);
  const frame = baked ? baked.frame : ownFrame;
  const tube = baked ? baked.tube : ownTube;
  const mat = baked ? baked.material : wood;
  useEffect(
    () => () => {
      ownFrame?.dispose();
      ownTube?.dispose();
    },
    [ownFrame, ownTube],
  );
  const pivot = useRef();
  const splash = useRef();
  const t0 = useRef(Math.random() * SHISHI_PERIOD);
  useFrame((state) => {
    const t = (state.clock.elapsedTime + t0.current) % SHISHI_PERIOD;
    // Diam (ekor di batu, mulut naik) → terisi perlahan → menunduk cepat
    // → air tumpah → kembali memukul batu.
    const rest = 0.3;
    const pour = -0.62;
    let a;
    if (t < 6.6) a = rest - (t / 6.6) * 0.14;
    else if (t < 7.0) {
      const u = (t - 6.6) / 0.4;
      a = rest - 0.14 + (pour - rest + 0.14) * (u * u * (3 - 2 * u));
    } else if (t < 7.45) a = pour;
    else if (t < 7.65) {
      const u = (t - 7.45) / 0.2;
      a = pour + (rest + 0.04 - pour) * u * u;
    } else {
      const u = Math.min(1, (t - 7.65) / 0.3);
      a = rest + 0.04 * Math.cos(u * Math.PI * 2.5) * (1 - u);
    }
    if (pivot.current) pivot.current.rotation.z = a;
    if (splash.current) {
      const on = t > 6.95 && t < 7.55;
      splash.current.visible = on;
      if (on) {
        const u = (t - 6.95) / 0.6;
        splash.current.scale.set(1, 0.6 + Math.sin(u * Math.PI) * 0.6, 1);
      }
    }
  });
  return (
    <group position={[SHISHI.x, groundY(SHISHI.x, SHISHI.z), SHISHI.z]} rotation={[0, SHISHI.yaw, 0]}>
      <mesh geometry={frame} material={mat} castShadow receiveShadow />
      <group ref={pivot} position={[0, 0.52, 0]}>
        <mesh geometry={tube} material={mat} castShadow />
      </group>
      {/* Air yang tumpah dari mulut tabung. */}
      <mesh ref={splash} position={[-0.55, 0.22, 0]} visible={false}>
        <cylinderGeometry args={[0.012, 0.03, 0.3, 8, 1, true]} />
        <meshStandardMaterial color="#cfe0e8" transparent opacity={0.55} roughness={0.1} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------- jejak pengunjung
function omikujiGeometry() {
  const wood = [];
  const paper = [];
  const rng = makeRng(41);
  const W = 1.7;
  for (const sx of [-1, 1]) {
    wood.push(paint(place(roundedBox(0.09, 1.7, 0.09, 0.015), { p: [sx * W * 0.5, 0.85, 0] }), '#5e4630'));
    wood.push(paint(place(roundedBox(0.16, 0.08, 0.16, 0.015), { p: [sx * W * 0.5, 1.72, 0] }), '#4a3726'));
  }
  wood.push(paint(place(roundedBox(W + 0.3, 0.08, 0.12, 0.015), { p: [0, 1.62, 0] }), '#5e4630'));
  [0.86, 1.1, 1.34].forEach((y, row) => {
    // Tali sedikit melendut.
    const rope = new THREE.CylinderGeometry(0.008, 0.008, W, 6, 8, true);
    rope.rotateZ(Math.PI / 2);
    const p = rope.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (W / 2);
      p.setY(i, p.getY(i) - 0.03 * (1 - u * u));
    }
    rope.computeVertexNormals();
    place(rope, { p: [0, y, 0] });
    wood.push(paint(rope, '#cbb68a'));
    // Kertas ramalan yang diikat: lipatan putih, sebagian sudah kusam.
    const n = 22 + row * 3;
    for (let i = 0; i < n; i++) {
      const u = (i + rng() * 0.6) / n;
      const x = -W / 2 + 0.08 + u * (W - 0.16);
      const sag = 0.03 * (1 - ((x / (W / 2)) ** 2));
      const g = roundedBox(0.026, 0.075, 0.012, 0.004);
      place(g, { p: [x, y - sag - 0.02, (rng() - 0.5) * 0.02], r: [(rng() - 0.5) * 0.4, (rng() - 0.5) * 0.8, (rng() - 0.5) * 0.5] });
      paint(g, rng() < 0.12 ? '#e9d7c6' : `#${mixHex('#f4efe4', '#e6dfcf', rng()).getHexString()}`);
      paper.push(g);
    }
  });
  return { wood: merge(wood, KEEP), paper: merge(paper, KEEP) };
}

function umbrellaGeometry() {
  // Payung kertas (wagasa) tertutup: badan kumparan merah tua, ruji gelap.
  const body = new THREE.LatheGeometry(
    [
      [0.001, 0.0],
      [0.03, 0.06],
      [0.065, 0.32],
      [0.06, 0.6],
      [0.035, 0.74],
      [0.012, 0.8],
      [0.001, 0.82],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    16,
  );
  place(body, { p: [0, 0.18, 0] });
  paint(body, '#8f2c26');
  const shaft = paint(place(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 8), { p: [0, 0.1, 0] }), '#3b2a1c');
  const tip = paint(place(new THREE.CylinderGeometry(0.014, 0.02, 0.05, 8), { p: [0, 1.02, 0] }), '#2a1d14');
  const band = paint(place(new THREE.CylinderGeometry(0.067, 0.067, 0.03, 16), { p: [0, 0.52, 0] }), '#e8d9b0');
  return merge([body, shaft, tip, band], KEEP);
}

function broomGeometry() {
  // Sapu lidi bergagang bambu: ikatan lidi menyebar ke bawah.
  const parts = [bamboo(V(0, 0.3, 0), V(0, 1.45, 0), 0.016, { nodes: 3, color: '#a99a62', node: '#8a7c4a' })];
  const rng = makeRng(9);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r = 0.05 + rng() * 0.11;
    const top = V(Math.cos(a) * 0.02, 0.36, Math.sin(a) * 0.02);
    const end = V(Math.cos(a) * r, 0.0, Math.sin(a) * r * 0.5);
    parts.push(bamboo(top, end, 0.0035, { nodes: 0, color: '#9c7f4c' }));
  }
  parts.push(paint(place(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10), { p: [0, 0.33, 0] }), '#5a4024'));
  return merge(parts, KEEP);
}

function offeringBoxGeometry() {
  // Kotak persembahan (saisen-bako) berkisi di depan undakan honden.
  const parts = [];
  parts.push(paint(place(roundedBox(0.92, 0.36, 0.46, 0.02), { p: [0, 0.18, 0] }), '#6a4a2c'));
  parts.push(paint(place(roundedBox(0.98, 0.05, 0.52, 0.015), { p: [0, 0.38, 0] }), '#4f3720'));
  for (let i = 0; i < 7; i++) {
    const x = -0.39 + i * 0.13;
    parts.push(paint(place(roundedBox(0.06, 0.05, 0.5, 0.015), { p: [x, 0.43, 0], r: [0, 0, 0.5] }), '#7a5634'));
  }
  // Pita emas di muka depan.
  parts.push(paint(place(roundedBox(0.94, 0.05, 0.02, 0.008), { p: [0, 0.27, 0.235] }), '#b48a3c'));
  return merge(parts, KEEP);
}

function petalsGeometry() {
  // Kelopak aprikot berguguran: tumpukan hasil sapuan dan sebaran tipis.
  const rng = makeRng(77);
  const parts = [];
  const add = (x, z, y = 0.006) => {
    const g = new THREE.CircleGeometry(0.018 + rng() * 0.01, 5);
    g.scale(1, 0.7, 1);
    place(g, { p: [x, y, z], r: [-Math.PI / 2 + (rng() - 0.5) * 0.4, 0, rng() * 6.28] });
    paint(g, `#${mixHex('#f3c6c0', '#f9e9e2', rng()).getHexString()}`);
    parts.push(g);
  };
  const pile = STONE_LANTERNS[2];
  for (let i = 0; i < 160; i++) {
    const a = rng() * 6.28;
    const r = Math.sqrt(rng()) * 0.32;
    const h = (1 - r / 0.32) * 0.06;
    add(pile.x - 0.75 + Math.cos(a) * r, pile.z + 0.4 + Math.sin(a) * r * 0.7, 0.006 + h * rng());
  }
  for (let i = 0; i < 420; i++) {
    const x = (rng() - 0.5) * 16;
    const z = -6 + rng() * 22;
    // Di atas platform batu kelopak berada di permukaan lantainya.
    const onPlatform = Math.hypot(x, z) < PLATFORM_R - 0.25;
    add(x, z, onPlatform ? PLATFORM_TOP + 0.03 : groundY(x, z) + 0.016);
  }
  return merge(parts, KEEP);
}

function MenaraProps({ baked = null }) {
  const data = useMemo(
    () => ({
      torii: toriiGeometry({ half: TORII_HALF }),
      tsukubai: tsukubaiGeometry(),
      omikuji: omikujiGeometry(),
      umbrella: umbrellaGeometry(),
      broom: broomGeometry(),
      offering: offeringBoxGeometry(),
      petals: petalsGeometry(),
    }),
    [],
  );
  useEffect(
    () => () => {
      for (const v of Object.values(data)) {
        if (v?.isBufferGeometry) v.dispose();
        else Object.values(v).forEach((g) => g.dispose());
      }
    },
    [data],
  );
  const mats = useMemo(
    () => ({
      red: townMaterial('#ffffff', { vertexColors: true, roughness: 0.55, amp: 0.14, dirt: 0.35, scale: 1.6, grime: 0.4 }),
      black: townMaterial('#ffffff', { vertexColors: true, roughness: 0.6, amp: 0.1, dirt: 0.25 }),
      wood: townMaterial('#ffffff', { vertexColors: true, roughness: 0.85, amp: 0.22, dirt: 0.4, scale: 2.4, grime: 0.25 }),
      stone: townMaterial('#ffffff', { vertexColors: true, roughness: 0.92, amp: 0.26, dirt: 0.55, scale: 2, grime: 0.35 }),
      // Granit tua berlumut: lebih gelap dari lentera Telaga karena berdiri di bayang senja.
      lanternStone: townMaterial('#7a746a', { roughness: 0.95, amp: 0.32, dirt: 0.65, scale: 1.8, grime: 0.55 }),
      lanternRoof: townMaterial('#6a655c', { roughness: 0.96, amp: 0.32, dirt: 0.7, scale: 1.8 }),
      flame: new THREE.MeshStandardMaterial({ color: '#3b2a18', emissive: '#ffae5c', emissiveIntensity: 2.4, roughness: 0.8 }),
      paper: townMaterial('#ffffff', { vertexColors: true, roughness: 0.8, amp: 0.05, dirt: 0.08 }),
      gold: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.35 }),
      petal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }),
      water: new THREE.MeshStandardMaterial({ color: '#2a3036', roughness: 0.06, metalness: 0.2, envMapIntensity: 1.4 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const bakedMat = useMemo(
    () =>
      baked
        ? new THREE.MeshStandardMaterial({
            map: baked.map,
            roughness: 0.82,
            normalMap: baked.normalMap,
            normalScale: new THREE.Vector2(1, -1),
          })
        : null,
    [baked],
  );
  useEffect(() => () => bakedMat?.dispose(), [bakedMat]);
  const g = baked?.geo;
  const shishiBaked = useMemo(
    () => (g ? { frame: g.ShishiRangka, tube: g.ShishiTabung, material: bakedMat } : null),
    [g, bakedMat],
  );
  const lantern = stoneLanternGeometries();
  const bench = benchGeometry('aged');
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    mats.flame.emissiveIntensity = 2.4 * (0.92 + Math.sin(t * 6.1) * 0.04 + Math.sin(t * 11.7 + 2) * 0.04);
  });
  const by = (x, z) => groundY(x, z);
  return (
    <group>
      <group position={[0, by(0, TORII_Z), TORII_Z]}>
        {g ? (
          <mesh geometry={g.Torii} material={bakedMat} castShadow receiveShadow />
        ) : (
          <>
            <mesh geometry={data.torii.red} material={mats.red} castShadow receiveShadow />
            <mesh geometry={data.torii.black} material={mats.black} castShadow receiveShadow />
            <mesh geometry={data.torii.plaque} material={mats.wood} castShadow />
            <mesh geometry={data.torii.crest} material={mats.gold} />
          </>
        )}
      </group>
      {STONE_LANTERNS.map((l, i) => (
        <group
          key={i}
          position={[l.x, by(l.x, l.z) - 0.02, l.z]}
          rotation={[0, (i % 2 ? -1 : 1) * 0.08, 0]}
        >
          {g ? (
            <mesh geometry={g.Lentera} material={bakedMat} castShadow receiveShadow />
          ) : (
            <group scale={1.65}>
              <mesh geometry={lantern.stone} material={mats.lanternStone} castShadow receiveShadow />
              <mesh geometry={lantern.roof} material={mats.lanternRoof} castShadow receiveShadow />
            </group>
          )}
          <mesh geometry={lantern.glow} material={mats.flame} scale={1.65} />
        </group>
      ))}
      {/* Cahaya hangat lentera di sandō (dua titik cukup untuk empat lentera). */}
      <pointLight position={[0, 1.6, 6.6]} color="#ffa555" intensity={2.2} distance={6} decay={2} userData={{ noShadow: true }} />
      <pointLight position={[0, 1.6, 10.8]} color="#ffa555" intensity={2.2} distance={6} decay={2} userData={{ noShadow: true }} />
      <group position={[TSUKUBAI.x, by(TSUKUBAI.x, TSUKUBAI.z) - 0.02, TSUKUBAI.z]} rotation={[0, -0.5, 0]}>
        {g ? (
          <mesh geometry={g.Tsukubai} material={bakedMat} castShadow receiveShadow />
        ) : (
          <>
            <mesh geometry={data.tsukubai.stone} material={mats.stone} castShadow receiveShadow />
            <mesh geometry={data.tsukubai.wood} material={mats.wood} castShadow receiveShadow />
          </>
        )}
        <TsukubaiWater material={mats.water} />
      </group>
      <Shishi wood={mats.wood} baked={shishiBaked} />
      <group position={[BENCH.x, by(BENCH.x, BENCH.z) - 0.02, BENCH.z]} rotation={[0, BENCH.yaw, 0]}>
        {g ? (
          <mesh geometry={g.Bangku} material={bakedMat} castShadow receiveShadow />
        ) : (
          <>
            <mesh geometry={bench} material={mats.wood} scale={1.3} castShadow receiveShadow />
            <mesh geometry={data.umbrella} material={mats.paper} position={[0.9, 0, 0.12]} rotation={[0.08, 0, -0.32]} castShadow />
          </>
        )}
      </group>
      <group position={[OMIKUJI.x, by(OMIKUJI.x, OMIKUJI.z) - 0.02, OMIKUJI.z]} rotation={[0, OMIKUJI.yaw, 0]}>
        {g ? (
          <mesh geometry={g.Omikuji} material={bakedMat} castShadow receiveShadow />
        ) : (
          <>
            <mesh geometry={data.omikuji.wood} material={mats.wood} castShadow receiveShadow />
            <mesh geometry={data.omikuji.paper} material={mats.paper} castShadow />
          </>
        )}
      </group>
      {/* Sapu bersandar di lentera kiri kedua; tumpukan kelopak di dekatnya. */}
      <mesh
        geometry={g ? g.Sapu : data.broom}
        material={g ? bakedMat : mats.wood}
        position={[STONE_LANTERNS[2].x - 0.42, 0.0, STONE_LANTERNS[2].z + 0.12]}
        rotation={[0.05, 0.4, -0.3]}
        castShadow
      />
      <mesh geometry={data.petals} material={mats.petal} receiveShadow userData={{ noCast: true }} />
      <mesh geometry={g ? g.Saisen : data.offering} material={g ? bakedMat : mats.wood} position={[0, PLATFORM_TOP, 2.6]} castShadow receiveShadow />
    </group>
  );
}

function MenaraPropsBaked() {
  const { geo, map } = useBakedModel('menara-props');
  const normalMap = useBakedNormal('menara-props');
  // Satu objek stabil, supaya material terpanggang tidak dibuat ulang tiap render.
  const baked = useMemo(() => ({ geo, map, normalMap }), [geo, map, normalMap]);
  return <MenaraProps baked={baked} />;
}

export default function MenaraPropsRoot() {
  const fallback = <MenaraProps />;
  return (
    <ModelBoundary name="Properti Menara" fallback={fallback}>
      <Suspense fallback={fallback}>
        <MenaraPropsBaked />
      </Suspense>
    </ModelBoundary>
  );
}
