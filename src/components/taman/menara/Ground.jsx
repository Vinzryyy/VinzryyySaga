/**
 * Tanah Menara Jam:
 * - Halaman kerikil karesansui (cakram r 10,5 m). Garukannya dihitung di
 *   shader dari posisi dunia: alur melingkari platform menara dan memutari
 *   tiap pulau batu, dengan relief (normal) dan bintik kerikil halus.
 * - Bingkai batu di tepi halaman, sandō dari lempeng granit sampai lewat
 *   torii, lalu jalan tanah padat yang menerus ke hutan.
 * - Padang berlumut di luar halaman: rumput senja, bunga liar, bukit jauh.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { makeRng } from '../kit/rng';
import { merge, place, roundedBox } from '../kit/geometry';
import { mixHex, paint, paintBy } from '../kit/paint';
import { townMaterial } from '../kit/materials';
import { kitRock } from '../kit/treeParts';
import { mossyRockGeometry } from '../kit/gardenProps';
import { flowerHeadGeometry } from '../kit/flowerHead';
import GrassField from '../kit/GrassField';
import {
  APRICOTS,
  BENCH,
  COURT_R,
  OMIKUJI,
  PATH_HALF,
  PLATFORM_R,
  ROCK_ISLANDS,
  STAND,
  STONE_LANTERNS,
  TORII_Z,
  TSUKUBAI,
  groundY,
  inBamboo,
  pathness,
} from './layout';

const KEEP = ['position', 'normal', 'color'];
const ss = THREE.MathUtils.smoothstep;
const _c = new THREE.Color();
const _d = new THREE.Color();

// ---------------------------------------------------------------- relief
const WARP_A = 42;
const WARP_B = 80;
const warp = (u) => Math.sign(u) * (WARP_A * Math.abs(u) + WARP_B * Math.abs(u) ** 3);

function terrainGeometry(isMobile) {
  const n = isMobile ? 180 : 300;
  const g = new THREE.PlaneGeometry(2, 2, n, n);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = warp(pos.getX(i));
    const z = warp(pos.getZ(i));
    // Di bawah halaman kerikil tanah sedikit lebih rendah supaya tidak tembus.
    const r = Math.hypot(x, z);
    pos.setXYZ(i, x, groundY(x, z) - (r < COURT_R - 0.2 ? 0.03 : 0), z);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  paintBy(g, (x, y, z) => {
    const r = Math.hypot(x, z);
    const n1 = Math.sin(x * 1.7 + z * 1.3) * Math.sin(x * 0.6 - z * 2.1);
    const n2 = Math.sin(x * 0.37 - z * 0.52 + 2.1);
    // Padang senja: hijau zaitun dengan bercak kering keemasan.
    _c.set('#4c6234').lerp(_d.set('#62703c'), 0.5 + 0.35 * n1 + 0.15 * n2);
    _c.lerp(_d.set('#7f7a44'), ss(r, 16, 30) * (0.45 + 0.45 * n2) * 0.5);
    // Lumut gelap lembap di bibir halaman dan di bawah pohon.
    _c.lerp(_d.set('#3e5230'), (1 - ss(r, COURT_R + 0.3, COURT_R + 2.6)) * 0.75);
    for (const t of APRICOTS) _c.lerp(_d.set('#45573a'), (1 - ss(Math.hypot(x - t.x, z - t.z), 0.6, 2.8)) * 0.45);
    // Di bawah kerikil: warna kerikil (kalau ada celah tidak terlihat bolong).
    if (r < COURT_R) _c.set('#a39c8d');
    // Jalan tanah padat di luar halaman.
    const p = pathness(x, z) * ss(r, COURT_R - 0.5, COURT_R + 0.5);
    if (p > 0) _c.lerp(_d.set('#8a7454').lerp(new THREE.Color('#9c8562'), 0.5 + 0.35 * n1), p * 0.9);
    // Jauh: memudar ke zaitun berkabut.
    _c.lerp(_d.set('#6c6845'), ss(r, 36, 85) * 0.55);
    return _c;
  });
  return g;
}

// ------------------------------------------------------------ karesansui
/**
 * Kerikil yang digaru: koordinat garukan s = jarak ke platform, atau ke
 * pulau batu terdekat bila dekat; alur tiap 0,16 m. Relief dibuat dengan
 * memiringkan normal sepanjang gradien s.
 */
function gravelMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: '#bab3a5', roughness: 0.96 });
  m.defines = { TOWN_AMP: '0.0600', TOWN_DIRT: '0.1500', TOWN_SCALE: '1.2000', TOWN_GRIME: '0.0000' };
  const islands = ROCK_ISLANDS.map((r) => new THREE.Vector3(r.x, r.z, r.r));
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uIslands = { value: islands };
    shader.uniforms.uPlatR = { value: PLATFORM_R + 0.25 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRakeP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRakeP = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
varying vec2 vRakeP;
uniform vec3 uIslands[ ${islands.length} ];
uniform float uPlatR;
float rakeHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
// s = koordinat garukan, g = arah gradiennya (dunia, xz).
void rakeField( vec2 p, out float s, out vec2 g ) {
	float d0 = length( p );
	s = d0 - uPlatR;
	g = p / max( d0, 1e-3 );
	for ( int i = 0; i < ${islands.length}; i ++ ) {
		vec2 q = p - uIslands[ i ].xy;
		float dq = length( q );
		float di = dq - uIslands[ i ].z;
		float w = 1.0 - smoothstep( 0.7, 1.5, di );
		s = mix( s, di, w );
		g = normalize( mix( g, q / max( dq, 1e-3 ), w ) );
	}
}
`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
	float rakeS;
	vec2 rakeG;
	rakeField( vRakeP, rakeS, rakeG );
	float rakePh = rakeS * 6.2831853 / 0.16;
	float rakeRidge = 0.5 + 0.5 * cos( rakePh );
	float rakeOn = smoothstep( -0.05, 0.25, rakeS );
	float grain = rakeHash( floor( vRakeP * 55.0 ) );
	diffuseColor.rgb *= mix( 1.0, mix( 0.8, 1.07, rakeRidge ), rakeOn ) * ( 0.9 + 0.2 * grain );`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
	{
		// Turunan tinggi alur terhadap s, dilunakkan di kejauhan (anti-aliasing).
		float rakeFade = 1.0 - smoothstep( 6.0, 22.0, length( vViewPosition ) );
		float dh = -sin( rakePh ) * 6.2831853 / 0.16 * 0.012 * rakeOn * rakeFade;
		vec3 gw = vec3( rakeG.x, 0.0, rakeG.y ) * dh;
		normal = normalize( normal - ( viewMatrix * vec4( gw, 0.0 ) ).xyz );
	}`,
      );
  };
  m.customProgramCacheKey = () => 'menara-gravel';
  return m;
}

// ------------------------------------------------------------ batu-batu
function stoneworks(seed = 4) {
  const rng = makeRng(seed);
  const slabs = [];
  const kerb = [];
  const islands = [];
  const moss = [];
  // Sandō: lempeng granit persegi, satu atau dua per baris, celah kecil.
  const z0 = PLATFORM_R - 0.05;
  const z1 = TORII_Z + 2.6;
  for (let z = z0; z < z1; ) {
    const d = 0.42 + rng() * 0.26;
    const split = rng() < 0.55 ? 0.3 + rng() * 0.4 : 1;
    const parts = split < 1 ? [split, 1 - split] : [1];
    let x = -PATH_HALF;
    for (const f of parts) {
      const w = f * PATH_HALF * 2;
      const g = roundedBox(w - 0.035, 0.1, d - 0.035, 0.025);
      place(g, { p: [x + w / 2, groundY(x + w / 2, z + d / 2) + 0.012 + rng() * 0.012, z + d / 2], r: [0, (rng() - 0.5) * 0.02, 0] });
      paint(g, `#${mixHex('#8c867b', '#a69f92', rng()).getHexString()}`);
      slabs.push(g);
      x += w;
    }
    z += d;
  }
  // Batu pinggir sandō (tepi kerikil) di kedua sisi.
  for (const side of [-1, 1]) {
    for (let z = z0 + 0.1; z < Math.min(z1, COURT_R + 0.2); z += 0.22 + rng() * 0.06) {
      if (Math.hypot(side * (PATH_HALF + 0.1), z) > COURT_R - 0.2) break;
      const s = 0.09 + rng() * 0.04;
      const g = kitRock(Math.floor(rng() * 40) + 1).clone();
      place(g, { p: [side * (PATH_HALF + 0.1), 0.02, z], r: [0, rng() * 3, 0], s: [s * 1.4, s * 0.9, s * 1.2] });
      paint(g, `#${mixHex('#6e685d', '#8d8678', rng()).getHexString()}`);
      kerb.push(g);
    }
  }
  // Bingkai halaman: batu bulat berjajar di r = COURT_R (terputus di sandō).
  const steps = Math.round((Math.PI * 2 * COURT_R) / 0.34);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2 + rng() * 0.01;
    const x = Math.cos(a) * COURT_R;
    const z = Math.sin(a) * COURT_R;
    if (z > 0 && Math.abs(x) < PATH_HALF + 0.15) continue;
    const s = 0.13 + rng() * 0.06;
    const g = kitRock(Math.floor(rng() * 40) + 1).clone();
    place(g, { p: [x, groundY(x, z) + 0.01, z], r: [0, rng() * 3, 0], s: [s * 1.5, s * 0.85, s * 1.3] });
    paint(g, `#${mixHex('#6a665c', '#8b8577', rng()).getHexString()}`);
    kerb.push(g);
  }
  // Pulau batu: satu batu besar + dua kecil, beralas lumut.
  for (const isl of ROCK_ISLANDS) {
    const r2 = makeRng(isl.seed);
    const big = mossyRockGeometry(isl.seed, { moss: 0.5 }).clone();
    place(big, { p: [isl.x, isl.r * 0.18, isl.z], r: [0, r2() * 6.28, 0], s: [isl.r * 1.5, isl.r * 1.25, isl.r * 1.3] });
    islands.push(big);
    for (let k = 0; k < 2; k++) {
      const a = r2() * 6.28;
      const d = isl.r * (0.75 + r2() * 0.25);
      const s = isl.r * (0.38 + r2() * 0.2);
      const g = mossyRockGeometry(isl.seed + 3 + k, { moss: 0.45 }).clone();
      place(g, { p: [isl.x + Math.cos(a) * d, s * 0.12, isl.z + Math.sin(a) * d], r: [0, r2() * 6.28, 0], s: [s * 1.4, s, s * 1.2] });
      islands.push(g);
    }
    const disc = new THREE.CircleGeometry(isl.r * 1.05, 28);
    disc.rotateX(-Math.PI / 2);
    const p = disc.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + Math.sin(a * 3 + isl.seed) * 0.12 + Math.sin(a * 5 + isl.seed * 2) * 0.06;
      p.setXYZ(i, isl.x + p.getX(i) * k, 0.012, isl.z + p.getZ(i) * k);
    }
    disc.computeVertexNormals();
    paint(disc, '#46602f');
    moss.push(disc);
  }
  // Batu pijakan di jalan tanah setelah torii.
  for (let z = z1 + 0.6; z < 40; z += 1.1 + rng() * 0.5) {
    const s = 0.22 + rng() * 0.1;
    const g = roundedBox(s * 2.2, 0.09, s * 1.6, 0.04);
    const x = (rng() - 0.5) * 0.5;
    place(g, { p: [x, groundY(x, z) + 0.015, z], r: [0, (rng() - 0.5) * 0.6, 0] });
    paint(g, `#${mixHex('#857f73', '#9d968a', rng()).getHexString()}`);
    slabs.push(g);
  }
  return { slabs: merge(slabs, KEEP), kerb: merge(kerb, KEEP), islands: merge(islands, KEEP), moss: merge(moss, KEEP) };
}

// ----------------------------------------------------------------- rumput
function nearThing(x, z, pad = 0) {
  for (const t of APRICOTS) if (Math.hypot(x - t.x, z - t.z) < 0.5 + pad) return true;
  for (const l of STONE_LANTERNS) if (Math.hypot(x - l.x, z - l.z) < 0.4 + pad) return true;
  if (Math.hypot(x - TSUKUBAI.x, z - TSUKUBAI.z) < 0.8 + pad) return true;
  if (Math.hypot(x - BENCH.x, z - BENCH.z) < 1.0 + pad) return true;
  if (Math.hypot(x - OMIKUJI.x, z - OMIKUJI.z) < 0.9 + pad) return true;
  return false;
}

function grassSample(rng) {
  const a = rng() * Math.PI * 2;
  const r = COURT_R + 0.25 + Math.sqrt(rng()) * 22;
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r;
  // Lebih rapat dekat tempat berdiri dan di bibir halaman.
  const dStand = Math.hypot(x - STAND.x, z - STAND.z);
  if (rng() > 1.35 - dStand / 26 + (r < COURT_R + 2 ? 0.3 : 0)) return null;
  if (pathness(x, z) > 0.25) return null;
  if (inBamboo(x, z, 0.4) || nearThing(x, z, -0.2)) return null;
  return [x, z];
}

// Hijau padang senja; sedikit keemasan, tapi tidak sampai seperti gandum.
const DUSK_GRASS = ['#4f6a2c', '#5b7531', '#688036', '#46612a', '#617a34', '#73853b', '#55702f'];

function useFlowers(count, seed = 23) {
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
      // Bunga berkumpul di bibir halaman dan di kiri-kanan jalan tanah.
      let x;
      let z;
      if (rng() < 0.6) {
        const a = rng() * Math.PI * 2;
        const r = COURT_R + 0.4 + rng() * 2.2;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
      } else {
        x = (rng() < 0.5 ? -1 : 1) * (PATH_HALF + 0.3 + rng() * 1.6);
        z = COURT_R + rng() * 18;
      }
      if (pathness(x, z) > 0.2 || inBamboo(x, z, 0.3) || nearThing(x, z)) continue;
      const m = new THREE.Matrix4();
      const s = 0.04 + rng() * 0.03;
      const tilt = new THREE.Euler((rng() - 0.5) * 0.4, rng() * 6.28, (rng() - 0.5) * 0.4);
      m.compose(new THREE.Vector3(x, groundY(x, z) + 0.17 + rng() * 0.14, z), new THREE.Quaternion().setFromEuler(tilt), new THREE.Vector3(s, s, s));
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

export default function MenaraGround({ isMobile }) {
  const data = useMemo(() => {
    const gravel = new THREE.CircleGeometry(COURT_R, isMobile ? 96 : 160);
    gravel.rotateX(-Math.PI / 2);
    return { terrain: terrainGeometry(isMobile), gravel, ...stoneworks() };
  }, [isMobile]);
  useEffect(() => () => Object.values(data).forEach((g) => g?.dispose?.()), [data]);
  const mats = useMemo(
    () => ({
      ground: townMaterial('#ffffff', { vertexColors: true, roughness: 0.97, amp: 0.22, dirt: 0.4, scale: 1.4 }),
      gravel: gravelMaterial(),
      stone: townMaterial('#ffffff', { vertexColors: true, roughness: 0.9, amp: 0.24, dirt: 0.5, scale: 2.6, grime: 0.3 }),
      moss: townMaterial('#ffffff', { vertexColors: true, roughness: 1, amp: 0.3, dirt: 0.3, scale: 4 }),
      flower: townMaterial('#ffffff', { vertexColors: true, roughness: 0.7, amp: 0.05, dirt: 0.05 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const flowers = useFlowers(isMobile ? 110 : 260);
  return (
    <group>
      <mesh geometry={data.terrain} material={mats.ground} receiveShadow userData={{ noCast: true }} />
      <mesh geometry={data.gravel} material={mats.gravel} receiveShadow userData={{ noCast: true }} />
      <mesh geometry={data.slabs} material={mats.stone} receiveShadow userData={{ noCast: true }} />
      <mesh geometry={data.kerb} material={mats.stone} castShadow receiveShadow />
      <mesh geometry={data.islands} material={mats.stone} castShadow receiveShadow />
      <mesh geometry={data.moss} material={mats.moss} receiveShadow userData={{ noCast: true }} />
      <GrassField
        count={isMobile ? 11000 : 32000}
        sample={grassSample}
        heightAt={groundY}
        colors={DUSK_GRASS}
        scale={1.15}
        seed={29}
        glow={0.07}
      />
      {flowers.map((f, i) => (
        <InstancedSet key={i} geometry={f.geometry} matrices={f.matrices} material={mats.flower} />
      ))}
    </group>
  );
}
