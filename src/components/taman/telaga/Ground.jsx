/**
 * Tanah Telaga Harapan: cekungan kolam (dasar pasir di tepi, lumpur
 * hijau gelap di tengah), pita tanah basah di garis air, tepi berumput
 * keemasan, jalan setapak tanah padat, alur kerikil anak sungai, padang
 * dan bukit jauh. Di atasnya: rumput, bunga liar, batu tepi berlumut,
 * batu besar, semak azalea, dan rumpun ilalang air dengan bunga
 * ekor-kucing yang bergoyang angin.
 *
 * Grid tanah tidak seragam: rapat (±25 cm) di sekitar kolam, renggang
 * di bukit jauh, jadi garis air halus tanpa jutaan verteks.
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
import { WIND_TIME } from '../lorong/materials';
import { NoReflect } from './Water';
import {
  BENCH,
  BRIDGE,
  DOCK,
  EMA_RACK,
  GARDEN_TREES,
  POND_C,
  RING_D,
  RING_HALF,
  STAND,
  STONE_LANTERNS,
  STREAM_HALF,
  WILLOW,
  groundY,
  pathness,
  pondDist,
  shorePoint,
  streamInfo,
  streamPoint,
} from './layout';

const KEEP = ['position', 'normal', 'color'];
const ss = THREE.MathUtils.smoothstep;
const _c = new THREE.Color();
const _d = new THREE.Color();
const _e = new THREE.Color();

const DOCK_TH = Math.atan2(3 - POND_C.z, DOCK.x - POND_C.x);
const STREAM_TH = -0.75;
const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

// ---------------------------------------------------------------- relief
const WARP_A = 40;
const WARP_B = 75;
const warp = (u) => Math.sign(u) * (WARP_A * Math.abs(u) + WARP_B * Math.abs(u) ** 3);

function terrainGeometry(isMobile) {
  const n = isMobile ? 200 : 320;
  const g = new THREE.PlaneGeometry(2, 2, n, n);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = POND_C.x + warp(pos.getX(i));
    const z = POND_C.z + warp(pos.getZ(i));
    pos.setXYZ(i, x, groundY(x, z), z);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  paintBy(g, (x, y, z) => {
    const n1 = Math.sin(x * 1.7 + z * 1.3) * Math.sin(x * 0.6 - z * 2.1);
    const n2 = Math.sin(x * 0.37 - z * 0.52 + 2.1);
    const n3 = Math.sin(x * 4.1 - z * 3.7) * Math.sin(x * 2.3 + z * 5.1);
    const d = pondDist(x, z);
    // Rumput tepi keemasan, bercak kering di padang.
    _c.set('#55652c').lerp(_d.set('#71793a'), 0.5 + 0.35 * n1 + 0.15 * n2);
    const dry = ss(d, 6, 16) * (0.5 + 0.5 * n2);
    _c.lerp(_d.set('#8d8445'), dry * 0.55);
    // Dekat air tanah lebih gelap dan lembap.
    _c.lerp(_d.set('#3f4a26'), (1 - ss(d, 0.4, 2.2)) * 0.5);
    // Garis air: lumpur basah lalu pasir kerikil di dasar dangkal.
    const wet = 1 - ss(y, 0.0, 0.13);
    _c.lerp(_d.set('#4a3f2d').lerp(_e.set('#5d503a'), 0.5 + 0.5 * n3), wet * 0.9);
    if (y < -0.01) {
      const deep = ss(-y, 0.04, 0.95);
      _c.set('#7a6a4c').lerp(_d.set('#8a7a58'), 0.5 + 0.5 * n3);
      _c.lerp(_d.set('#4b4a32'), ss(-y, 0.08, 0.35));
      _c.lerp(_d.set('#2e3424'), deep);
    }
    // Alur sungai: kerikil abu kecoklatan.
    const si = streamInfo(x, z);
    const bedK = (1 - ss(si.d, STREAM_HALF * 0.4, STREAM_HALF + 0.45)) * (1 - ss(si.t, 18, 22));
    if (bedK > 0 && d > -1.5) _c.lerp(_d.set('#6e6656').lerp(_e.set('#8a8270'), 0.5 + 0.5 * n3), bedK * 0.85);
    // Jalan setapak: tanah padat berkerikil, bibir sedikit gelap.
    const p = pathness(x, z);
    if (p > 0) {
      _c.lerp(_d.set('#8f7a5a').lerp(_e.set('#a48f6c'), 0.5 + 0.35 * n1 + 0.15 * n3), p * 0.92);
    }
    // Jauh: memudar ke hijau zaitun berkabut.
    const rc = Math.hypot(x - POND_C.x, z - POND_C.z);
    _c.lerp(_d.set('#6f6f3c'), ss(rc, 34, 80) * 0.6);
    return _c;
  });
  return g;
}

// ------------------------------------------------------------- penghalang
function nearThing(x, z, pad = 0) {
  for (const t of GARDEN_TREES) if (Math.hypot(x - t.x, z - t.z) < 0.55 + pad) return true;
  if (Math.hypot(x - WILLOW.x, z - WILLOW.z) < 1.0 + pad) return true;
  for (const l of STONE_LANTERNS) if (Math.hypot(x - l.x, z - l.z) < 0.4 + pad) return true;
  if (Math.hypot(x - BENCH.x, z - BENCH.z) < 1.0 + pad) return true;
  if (Math.hypot(x - EMA_RACK.x, z - EMA_RACK.z) < 1.0 + pad) return true;
  if (Math.abs(x - DOCK.x) < DOCK.half + 0.2 + pad && z < DOCK.zLand + 0.3 && z > DOCK.zEnd - 0.3) return true;
  const bx = x - BRIDGE.x;
  const bz = z - BRIDGE.z;
  const bs = bx * BRIDGE.span[0] + bz * BRIDGE.span[1];
  const bw = -bx * BRIDGE.span[1] + bz * BRIDGE.span[0];
  if (Math.abs(bs) < BRIDGE.length / 2 + 0.4 && Math.abs(bw) < BRIDGE.width / 2 + 0.3 + pad) return true;
  return false;
}

// ---------------------------------------------------------------- rumput
function grassSample(rng) {
  const a = rng() * Math.PI * 2;
  const r = Math.sqrt(rng()) * 30;
  const x = POND_C.x + Math.cos(a) * r * 1.05;
  const z = POND_C.z + Math.sin(a) * r;
  // Lebih rapat dekat tempat berdiri, makin jarang di kejauhan.
  const dStand = Math.hypot(x - STAND.x, z - STAND.z);
  if (rng() > 1.3 - dStand / 24) return null;
  if (groundY(x, z) < 0.06) return null;
  if (pathness(x, z) > 0.3) return null;
  if (streamInfo(x, z).d < STREAM_HALF + 0.35) return null;
  if (nearThing(x, z, -0.25)) return null;
  return [x, z];
}

const GOLDEN_GRASS = ['#647a32', '#748638', '#86913f', '#58702d', '#7d8a3c', '#9a9748', '#6d8434'];

// --------------------------------------------------------- bunga liar
function useFlowers(count, seed = 21) {
  return useMemo(() => {
    const rng = makeRng(seed);
    const colors = [
      ['#f4efe4', '#f1cf72'],
      ['#f2cf5a', '#e2a63a'],
      ['#cbb6e9', '#f1d77a'],
      ['#f2b9c9', '#f3d48a'],
    ];
    const sets = colors.map(() => []);
    for (let tries = 0, made = 0; made < count && tries < count * 12; tries++) {
      // Bunga berkumpul di tepi kolam dan di bibir jalan.
      const th = rng() * Math.PI * 2;
      const dd = rng() < 0.6 ? 0.8 + rng() * 1.6 : RING_D + (rng() < 0.5 ? -1 : 1) * (RING_HALF + 0.2 + rng() * 0.9);
      const [x, z] = shorePoint(th, dd);
      if (groundY(x, z) < 0.08 || pathness(x, z) > 0.3) continue;
      if (streamInfo(x, z).d < STREAM_HALF + 0.3 || nearThing(x, z)) continue;
      const m = new THREE.Matrix4();
      const s = 0.035 + rng() * 0.03;
      const tilt = new THREE.Euler((rng() - 0.5) * 0.4, rng() * 6.28, (rng() - 0.5) * 0.4);
      m.compose(new THREE.Vector3(x, groundY(x, z) + 0.15 + rng() * 0.12, z), new THREE.Quaternion().setFromEuler(tilt), new THREE.Vector3(s, s, s));
      sets[Math.floor(rng() * colors.length)].push(m);
      made++;
    }
    return colors.map(([p, c], i) => ({ geometry: flowerHeadGeometry(p, c), matrices: sets[i] }));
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

// ------------------------------------------------- batu, semak, bibir jalan
function shoreBits(seed = 7) {
  const rng = makeRng(seed);
  const rocks = [];
  const shrubs = [];
  const pebbles = [];
  // Batu tepi berlumut di garis air (separuh terendam).
  for (let th = -Math.PI; th < Math.PI; th += 0.1 + rng() * 0.14) {
    if (angDist(th, DOCK_TH) < 0.17 || angDist(th, STREAM_TH) < 0.2) continue;
    if (rng() < 0.3) continue;
    const n = rng() < 0.35 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const [x, z] = shorePoint(th + (rng() - 0.5) * 0.05, -0.35 + rng() * 0.75);
      if (nearThing(x, z)) continue;
      const s = 0.14 + Math.pow(rng(), 1.8) * 0.36;
      const g = mossyRockGeometry(1 + Math.floor(rng() * 8), { moss: 0.35 + rng() * 0.35 }).clone();
      place(g, { p: [x, groundY(x, z) + s * 0.1, z], r: [0, rng() * 6.28, 0], s: [s * 1.45, s * 0.9, s * 1.2] });
      rocks.push(g);
    }
  }
  // Kelompok batu besar ala taman (tiga titik di tepi).
  for (const [th, dd, count] of [
    [2.25, 0.4, 3],
    [-1.62, 0.6, 3],
    [0.95, 0.5, 2],
    [-2.75, 0.2, 2],
  ]) {
    for (let k = 0; k < count; k++) {
      const [x, z] = shorePoint(th + (k - count / 2) * 0.08 + (rng() - 0.5) * 0.04, dd + (rng() - 0.5) * 0.6);
      if (nearThing(x, z, -0.3)) continue;
      const s = (k === 0 ? 0.85 : 0.45) + rng() * 0.3;
      const g = mossyRockGeometry(2 + Math.floor(rng() * 7), { moss: 0.55 }).clone();
      place(g, { p: [x, groundY(x, z) + s * 0.16, z], r: [0, rng() * 6.28, 0], s: [s * 1.3, s * 0.95, s * 1.1] });
      rocks.push(g);
    }
  }
  // Batu kecil di kedua bibir jalan lingkar.
  for (let th = -Math.PI; th < Math.PI; th += 0.06) {
    for (const side of [-1, 1]) {
      if (rng() > 0.33) continue;
      const [x, z] = shorePoint(th, RING_D + side * (RING_HALF + 0.05 + rng() * 0.18));
      if (streamInfo(x, z).d < STREAM_HALF + 0.4 || nearThing(x, z)) continue;
      const s = 0.06 + rng() * 0.1;
      const g = kitRock(Math.floor(rng() * 40) + 1).clone();
      place(g, { p: [x, groundY(x, z) + s * 0.22, z], r: [0, rng() * 3, 0], s: [s * 1.3, s, s] });
      paint(g, `#${mixHex('#6c665b', '#938b7b', rng()).getHexString()}`);
      pebbles.push(g);
    }
  }
  // Semak azalea (merah muda, putih, merah tua) di tepi dan kaki pohon.
  const spots = [];
  for (const l of STONE_LANTERNS) spots.push([l.x + (rng() - 0.5) * 1.4, l.z + (rng() - 0.5) * 1.4, 0.8]);
  for (const t of GARDEN_TREES) if (rng() < 0.6) spots.push([t.x + (rng() - 0.5) * 2.4, t.z + (rng() - 0.5) * 2.4, 0.9]);
  for (let i = 0; i < 14; i++) {
    const [x, z] = shorePoint(rng() * Math.PI * 2, 1.4 + rng() * 1.0);
    spots.push([x, z, 0.7]);
  }
  for (let i = 0; i < 10; i++) {
    const [x, z] = shorePoint(rng() * Math.PI * 2, RING_D + RING_HALF + 0.8 + rng() * 2.5);
    spots.push([x, z, 1.0]);
  }
  const blooms = ['#ef8fb0', '#f6f0f2', '#d9506a', '#f3b5c8'];
  spots.forEach(([x, z, s0], i) => {
    if (pathness(x, z) > 0.2 || groundY(x, z) < 0.12 || nearThing(x, z, -0.2)) return;
    if (streamInfo(x, z).d < STREAM_HALF + 0.6) return;
    const g = shrubGeometry(1 + (i % 6), {
      bloom: blooms[i % blooms.length],
      blooms: i % 3 ? 7 : 3,
      leafDark: '#334f27',
      leafLight: '#6e8f45',
    }).clone();
    const s = s0 * (0.9 + rng() * 0.6);
    place(g, { p: [x, groundY(x, z) - 0.04, z], r: [0, rng() * 6.28, 0], s: [s * 1.3, s * 1.1, s * 1.3] });
    shrubs.push(g);
  });
  return { rocks: merge(rocks, KEEP), shrubs: merge(shrubs, KEEP), pebbles: merge(pebbles, KEEP) };
}

// ------------------------------------------------------------ ilalang air
const REED_H = 1.45;

/** Satu rumpun: 5–7 daun pita melengkung (+ batang ekor-kucing bila withHead). */
function reedClumpGeometry(seed, withHead) {
  const rng = makeRng(seed * 31 + 7);
  const parts = [];
  const leaves = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < leaves; i++) {
    const h = REED_H * (0.55 + rng() * 0.4);
    const w = 0.018 + rng() * 0.012;
    const a = rng() * Math.PI * 2;
    const bend = 0.1 + rng() * 0.28;
    const seg = 6;
    const pos = [];
    const idx = [];
    const col = [];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      const r = bend * t * t;
      const cx = Math.cos(a) * (0.03 + r);
      const cz = Math.sin(a) * (0.03 + r);
      const hw = w * (1 - t * 0.92);
      const px = -Math.sin(a) * hw;
      const pz = Math.cos(a) * hw;
      pos.push(cx - px, t * h, cz - pz, cx + px, t * h, cz + pz);
      _c.set('#4c6b2d').lerp(_d.set('#8a9a4a'), t * 0.7);
      if (t > 0.75 && rng() < 0.5) _c.lerp(_d.set('#a88f52'), 0.4);
      col.push(_c.r, _c.g, _c.b, _c.r, _c.g, _c.b);
      if (k < seg) {
        const b = k * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    parts.push(g);
  }
  if (withHead) {
    const h = REED_H * (0.9 + rng() * 0.1);
    parts.push(paint(place(new THREE.CylinderGeometry(0.005, 0.008, h, 5), { p: [0, h / 2, 0] }), '#6f8240'));
    const head = new THREE.CapsuleGeometry(0.021, 0.13, 3, 8);
    parts.push(paint(place(head, { p: [0, h - 0.13, 0] }), '#5b3b23'));
    parts.push(paint(place(new THREE.CylinderGeometry(0.002, 0.004, 0.09, 4), { p: [0, h - 0.0, 0] }), '#8a7a50'));
  }
  return merge(parts, KEEP);
}

function reedMaterial() {
  const m = townMaterial('#ffffff', { vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, amp: 0.08, dirt: 0.12 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = WIND_TIME;
    shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      THREE.ShaderChunk.project_vertex.replace(
        'mvPosition = modelViewMatrix * mvPosition;',
        /* glsl */ `{
		float rh = clamp( position.y / ${REED_H.toFixed(3)}, 0.0, 1.0 );
		vec2 rb = vec2( 0.0 );
		#ifdef USE_INSTANCING
			rb = instanceMatrix[ 3 ].xz;
		#endif
		float rw = sin( uWindTime * 1.25 + rb.x * 0.35 + rb.y * 0.22 ) * 0.6 + sin( uWindTime * 2.6 + rb.x * 1.3 - rb.y ) * 0.25;
		mvPosition.x += rw * 0.11 * rh * rh;
		mvPosition.z += ( rw * 0.5 + 0.2 ) * 0.06 * rh * rh;
	}
	mvPosition = modelViewMatrix * mvPosition;`,
      ),
    );
  };
  m.customProgramCacheKey = () => 'telaga-reed';
  return m;
}

function reedPlacements(count, seed = 5) {
  const rng = makeRng(seed);
  // Petak ilalang: rentang sudut di tepi kolam (dedalu, utara, dekat jembatan, tenggara).
  const patches = [
    [2.3, 3.55, 0.34],
    [-2.6, -2.05, 0.18],
    [-1.95, -1.2, 0.16],
    [-0.5, 0.4, 0.17],
    [0.95, 1.38, 0.15],
  ];
  const list = [];
  const want = Math.round(count * 0.85);
  for (let tries = 0; list.length < want && tries < count * 20; tries++) {
    let r = rng();
    let p = patches[0];
    for (const pp of patches) {
      if (r < pp[2]) {
        p = pp;
        break;
      }
      r -= pp[2];
    }
    const th = p[0] + rng() * (p[1] - p[0]);
    if (angDist(th, DOCK_TH) < 0.2 || angDist(th, STREAM_TH) < 0.16) continue;
    const [x, z] = shorePoint(th, -1.0 + Math.pow(rng(), 0.8) * 1.45);
    const y = groundY(x, z);
    if (y < -0.32 || nearThing(x, z)) continue;
    list.push([x, y, z]);
  }
  // Sepanjang bibir anak sungai.
  for (let tries = 0; list.length < count && tries < count * 20; tries++) {
    const sp = streamPoint(1 + rng() * 15);
    const side = rng() < 0.5 ? -1 : 1;
    const off = STREAM_HALF - 0.25 + rng() * 0.75;
    const x = sp.x - sp.dir[1] * off * side;
    const z = sp.z + sp.dir[0] * off * side;
    if (nearThing(x, z, 0.3)) continue;
    list.push([x, groundY(x, z), z]);
  }
  return list;
}

function Reeds({ count }) {
  const data = useMemo(() => {
    const geos = [reedClumpGeometry(1, false), reedClumpGeometry(2, true), reedClumpGeometry(3, false)];
    const material = reedMaterial();
    const pts = reedPlacements(count);
    const rng = makeRng(77);
    const buckets = geos.map(() => []);
    for (const p of pts) {
      const k = rng() < 0.3 ? 1 : rng() < 0.5 ? 0 : 2;
      const m = new THREE.Matrix4();
      const s = 0.7 + rng() * 0.75;
      m.compose(
        new THREE.Vector3(p[0], p[1] - 0.03, p[2]),
        new THREE.Quaternion().setFromEuler(new THREE.Euler((rng() - 0.5) * 0.12, rng() * 6.28, (rng() - 0.5) * 0.12)),
        new THREE.Vector3(s, s, s),
      );
      buckets[k].push(m);
    }
    const meshes = geos.map((g, i) => {
      const mesh = new THREE.InstancedMesh(g, material, Math.max(1, buckets[i].length));
      mesh.count = buckets[i].length;
      const c = new THREE.Color();
      buckets[i].forEach((mt, j) => {
        mesh.setMatrixAt(j, mt);
        mesh.setColorAt(j, c.setHSL(0.18 + (rng() - 0.5) * 0.04, 0.25, 0.9 + rng() * 0.1));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.userData.noCast = true;
      return mesh;
    });
    return { geos, material, meshes };
  }, [count]);
  useEffect(
    () => () => {
      data.meshes.forEach((m) => m.dispose());
      data.geos.forEach((g) => g.dispose());
      data.material.dispose();
    },
    [data],
  );
  return (
    <group>
      {data.meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
}

export default function TelagaGround({ isMobile }) {
  const data = useMemo(() => {
    const terrain = terrainGeometry(isMobile);
    return { terrain, ...shoreBits() };
  }, [isMobile]);
  useEffect(
    () => () => {
      Object.values(data).forEach((g) => g?.dispose?.());
    },
    [data],
  );
  const mats = useMemo(
    () => ({
      ground: townMaterial('#ffffff', { vertexColors: true, roughness: 0.97, amp: 0.22, dirt: 0.4, scale: 1.4 }),
      stone: townMaterial('#ffffff', { vertexColors: true, roughness: 0.9, amp: 0.22, dirt: 0.5, scale: 3 }),
      plant: townMaterial('#ffffff', { vertexColors: true, roughness: 0.82, amp: 0.12, dirt: 0.2 }),
      flower: townMaterial('#ffffff', { vertexColors: true, roughness: 0.7, amp: 0.05, dirt: 0.05 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const flowers = useFlowers(isMobile ? 120 : 300);
  return (
    <group>
      <mesh geometry={data.terrain} material={mats.ground} receiveShadow userData={{ noCast: true }} />
      <mesh geometry={data.rocks} material={mats.stone} castShadow receiveShadow />
      <mesh geometry={data.pebbles} material={mats.stone} receiveShadow userData={{ noCast: true }} />
      <mesh geometry={data.shrubs} material={mats.plant} castShadow receiveShadow />
      <Reeds count={isMobile ? 160 : 380} />
      <NoReflect>
        <GrassField
          count={isMobile ? 9000 : 26000}
          sample={grassSample}
          heightAt={groundY}
          colors={GOLDEN_GRASS}
          scale={1.45}
          seed={19}
          glow={0.1}
        />
        {flowers.map((f, i) => (
          <InstancedSet key={i} geometry={f.geometry} matrices={f.matrices} material={mats.flower} />
        ))}
      </NoReflect>
    </group>
  );
}
