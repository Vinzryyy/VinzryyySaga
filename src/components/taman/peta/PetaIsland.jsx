/**
 * Pulau diorama Peta Kota (revamp, keadaan pulih = yang dilihat pengunjung).
 *
 * Dulu kota berdiri di bidang datar 40×40 bergaris grid, dikelilingi
 * siluet reruntuhan yang melayang di latar cokelat. Sesuai konsep revamp
 * (4 Des 2026): kota jadi pulau diorama bertingkat di jam emas.
 *
 *   - Dataran kota (r ≈ 17,6, y = 0) tetap rata, jadi semua benda lama
 *     tetap di tempatnya. Warnanya padang (tengah lebih terang) dengan
 *     petak-petak variasi.
 *   - Di luarnya: bibir tebing tanah berlapis, teras rumput satu tingkat
 *     lebih rendah dengan rumpun pohon, tebing kedua, lalu pantai pasir.
 *   - Air memantulkan langit (warna dihitung sama persis dengan SkyDome),
 *     dengan kilau matahari, air dangkal kehijauan dan buih di garis
 *     pantai. Garis pantai di shader memakai fungsi yang sama dengan
 *     geometri, jadi buih jatuh tepat di bibir pasir.
 *
 * Draw call: badan pulau 1, air 1, langit 1, pohon teras 3, batu 1.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import SkyDome from '../kit/SkyDome';
import { townMaterial } from '../kit/materials';
import { withNatureDetail } from '../kit/natureDetail';
import { stationFloorY, linimasaGroundY } from './linimasa/layout';
import { blobGeometry, merge, place } from '../kit/geometry';
import { kitRock, kitTrunk } from '../kit/treeParts';
import { buildFoliage } from '../lorong/treeShapes';
import { petaCoreMaterial, petaLeafMaterial } from './town/petaLeaf';
import { makeRng, smoothstep, wave3 } from '../kit/rng';
import PetaPaths from './PetaPaths';

export const ISLAND_R = 17.6;
export const WATER_Y = -1.7;

// Langit: A = malam, B = jam emas. Horizon selalu = warna kabut scene
// (SkyDome membacanya tiap frame), jadi air, kabut dan langit menyatu.
export const PETA_SKY = {
  a: { top: '#090b1c', mid: '#1f1e3a', sun: '#2e3554', fog: '#221f30' },
  b: { top: '#3f5080', mid: '#c98a62', sun: '#ffcf94', fog: '#bf8c6b' },
};
// Matahari tampak rendah di cakrawala barat (pendar + kilau di air)...
export const PETA_SUN_SKY_DIR = new THREE.Vector3(-0.93, 0.15, 0.33).normalize();
// ...sedangkan cahaya kuncinya lebih tinggi (±32°) supaya bayangan
// landmark tidak menutupi separuh kota.
export const PETA_SUN_LIGHT_POS = [-12, 8, 4.2];

// ------------------------------------------------------------ garis pantai

// Jumlah sinus berfase tetap. Frekuensi bulat, jadi periodik 2π dan hasil
// atan() di shader (−π..π) cocok dengan sudut 0..2π di sini.
const COAST_A = [0.32, 0.22, 0.14, 0.08];
const COAST_F = [3, 5, 9, 14];
const COAST_P = [
  [0.7, 2.1, 4.0, 1.3], // tepi dataran
  [2.9, 0.4, 5.2, 3.6], // lebar teras
  [4.4, 1.8, 0.9, 5.9], // lebar pantai
];
const COAST_SUM = COAST_A.reduce((s, v) => s + v, 0);

function coastU(th, k) {
  let s = 0;
  for (let i = 0; i < 4; i++) s += COAST_A[i] * Math.sin(COAST_F[i] * th + COAST_P[k][i]);
  return Math.min(1, Math.max(0, (s / COAST_SUM + 1) * 0.5));
}
const edgeR = (th) => ISLAND_R + 0.45 * coastU(th, 0);
const terraceW = (th) => 1.5 + 1.1 * coastU(th, 1);
const beachW = (th) => 0.9 + 1.0 * coastU(th, 2);
// Garis air (y = WATER_Y) memotong lereng pantai 0,18 setelah pasir
// kering berakhir (lihat profil). Shader air memakai rumus yang sama.
const shoreR = (th) => edgeR(th) + terraceW(th) + beachW(th) + 0.58;

// ------------------------------------------------------------ badan pulau

const G = 0; // rumput teras
const G2 = 1; // bibir rumput
const E0 = 2; // tanah atas (gelap)
const E1 = 3; // lapisan lempung terang
const E2 = 4;
const E3 = 5; // kaki tebing
const S = 6; // pasir kering
const SW = 7; // pasir basah (di bawah air)
const R = 8; // batu dasar

const TAG_COLORS = [
  '#5c7036',
  '#4d5a30',
  '#6b4c34',
  '#9a7650',
  '#80603f',
  '#5e4634',
  '#d9bd8c',
  '#a68c66',
  '#6f675d',
].map((c) => new THREE.Color(c));

// [jarak dari tepi dataran, y, jenis]
function profileAt(th) {
  const t1 = terraceW(th);
  const b = beachW(th);
  return [
    [0.0, 0.0, G2],
    [0.09, -0.04, G2],
    [0.16, -0.14, E0],
    [0.19, -0.33, E1],
    [0.21, -0.52, E2],
    [0.24, -0.7, E3],
    [0.33, -0.79, G2],
    [0.5, -0.82, G],
    [t1, -0.86, G],
    [t1 + 0.09, -0.9, G2],
    [t1 + 0.16, -1.0, E0],
    [t1 + 0.19, -1.18, E1],
    [t1 + 0.21, -1.36, E2],
    [t1 + 0.25, -1.52, E3],
    [t1 + 0.4, -1.6, S],
    [t1 + 0.4 + b, -1.66, S],
    [t1 + 0.4 + b + 0.9, -1.86, SW],
    [t1 + 0.4 + b + 2.2, -2.6, R],
  ];
}
const PROFILE_LEN = profileAt(0).length;

// ------------------------------------------------------------ jalan kaki

// Profil yang sama dengan profileAt(), tanpa alokasi: jarak tiap titik =
// c + a·lebar teras + b·lebar pantai. Dipakai mode jalan kaki tiap frame.
const PROFILE_ROWS = [
  [0, 0, 0.0, 0.0],
  [0, 0, 0.09, -0.04],
  [0, 0, 0.16, -0.14],
  [0, 0, 0.19, -0.33],
  [0, 0, 0.21, -0.52],
  [0, 0, 0.24, -0.7],
  [0, 0, 0.33, -0.79],
  [0, 0, 0.5, -0.82],
  [1, 0, 0, -0.86],
  [1, 0, 0.09, -0.9],
  [1, 0, 0.16, -1.0],
  [1, 0, 0.19, -1.18],
  [1, 0, 0.21, -1.36],
  [1, 0, 0.25, -1.52],
  [1, 0, 0.4, -1.6],
  [1, 1, 0.4, -1.66],
  [1, 1, 1.3, -1.86],
  [1, 1, 2.6, -2.6],
];

/** Jari-jari terkecil dataran: di dalamnya tanah pasti rata di y = 0. */
export const ISLAND_FLAT_R = ISLAND_R;

/**
 * Tinggi permukaan pulau di (x, z): dataran rata, bibir tebing, teras,
 * tebing kedua, pantai, lalu dasar di bawah air. Sama dengan geometri
 * badan pulau (selisih antar-kolom sudut diabaikan).
 */
export function islandGroundY(x, z) {
  const r = Math.hypot(x, z);
  // Lantai peron dan ruang tunggu Stasiun Kota (saat Linimasa tampil).
  const st = stationFloorY(x, z);
  if (st !== null) return st;
  if (r <= ISLAND_FLAT_R) return 0;
  // Jalan Linimasa (daratan di seberang selat + jembatan), saat tampil.
  const lini = linimasaGroundY(x, z);
  if (lini !== null) return Math.max(lini, islandShelfY(x, z, r));
  return islandShelfY(x, z, r);
}

function islandShelfY(x, z, r) {
  const th = Math.atan2(z, x);
  const d = r - edgeR(th);
  if (d <= 0) return 0;
  const t1 = terraceW(th);
  const b = beachW(th);
  let px = 0;
  let py = 0;
  for (let i = 1; i < PROFILE_ROWS.length; i++) {
    const row = PROFILE_ROWS[i];
    const qx = row[2] + row[0] * t1 + row[1] * b;
    const qy = row[3];
    if (d <= qx) {
      const span = qx - px;
      return span > 1e-6 ? py + ((d - px) / span) * (qy - py) : qy;
    }
    px = qx;
    py = qy;
  }
  return py;
}

/**
 * Batas jalan kaki: garis air pada sudut (x, z), ditambah sedikit supaya
 * kaki boleh menyentuh air dangkal. Lebih dari ini = laut.
 */
export function islandWalkLimit(x, z, wade = 0.15) {
  return shoreR(Math.atan2(z, x)) + wade;
}

const C_MEADOW = new THREE.Color('#6a8838');
const C_OUTER = new THREE.Color('#536a34');
const C_DRY = new THREE.Color('#8c8a4a');
const C_DARK = new THREE.Color('#46592c');

function plateauColor(x, z, r, r0, out) {
  out.copy(C_MEADOW).lerp(C_OUTER, smoothstep(10.5, 14.5, r));
  const n1 = wave3(x * 0.21, 0.4, z * 0.21);
  const n2 = wave3(x * 0.53 + 3.1, 1.7, z * 0.53 - 2.2);
  out.lerp(C_DRY, smoothstep(0.35, 0.8, n1) * 0.45);
  out.lerp(C_DARK, smoothstep(0.3, 0.85, -n2) * 0.35);
  out.multiplyScalar(0.94 + 0.12 * (0.5 + 0.5 * n2));
  // Bibir dataran sedikit gelap: tanah mulai terlihat di tepi tebing.
  out.multiplyScalar(1 - 0.12 * smoothstep(r0 - 0.9, r0, r));
  return out;
}

function tagColor(tag, th, y, out) {
  out.copy(TAG_COLORS[tag]);
  if (tag >= E0 && tag <= E3) {
    // Lapisan tanah bergelombang pelan mengelilingi pulau.
    out.multiplyScalar(0.9 + 0.2 * (0.5 + 0.5 * Math.sin(th * 23 + y * 9 + Math.sin(th * 5) * 2)));
  } else if (tag <= G2) {
    out.multiplyScalar(0.9 + 0.2 * (0.5 + 0.5 * wave3(Math.cos(th) * 4.1, y, Math.sin(th) * 4.1)));
  }
  return out;
}

function buildIsland(isMobile) {
  const NA = isMobile ? 128 : 200;
  const NR = isMobile ? 24 : 40;
  const rows = NR + PROFILE_LEN;
  const cols = NA + 1;
  const pos = new Float32Array(rows * cols * 3);
  const col = new Float32Array(rows * cols * 3);
  const c = new THREE.Color();
  for (let j = 0; j < cols; j++) {
    const th = (j / NA) * Math.PI * 2;
    const ct = Math.cos(th);
    const st = Math.sin(th);
    const r0 = edgeR(th);
    const prof = profileAt(th);
    for (let i = 0; i < rows; i++) {
      let r;
      let y;
      if (i < NR) {
        r = (i / NR) * r0;
        y = 0;
        plateauColor(r * ct, r * st, r, r0, c);
      } else {
        const p = prof[i - NR];
        r = r0 + p[0];
        y = p[1];
        tagColor(p[2], th, y, c);
      }
      const k = (i * cols + j) * 3;
      pos[k] = r * ct;
      pos[k + 1] = y;
      pos[k + 2] = r * st;
      col[k] = c.r;
      col[k + 1] = c.g;
      col[k + 2] = c.b;
    }
  }
  const index = [];
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < NA; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const cc = (i + 1) * cols + j + 1;
      const d = i * cols + j + 1;
      index.push(a, d, b, d, cc, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  // Dataran rata: normal lurus ke atas (pusat cakram degenerate).
  for (let i = 0; i < NR; i++) {
    for (let j = 0; j < cols; j++) nrm.setXYZ(i * cols + j, 0, 1, 0);
  }
  // Rapatkan sambungan θ = 0 / 2π.
  for (let i = NR; i < rows; i++) {
    const a = i * cols;
    const b = i * cols + NA;
    const nx = nrm.getX(a) + nrm.getX(b);
    const ny = nrm.getY(a) + nrm.getY(b);
    const nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l);
    nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  g.computeBoundingSphere();
  return g;
}

function IslandBody({ isMobile }) {
  const geometry = useMemo(() => buildIsland(isMobile), [isMobile]);
  const material = useMemo(
    // Kerikil, daun gugur dan gumpalan tanah Blender (triplanar).
    () =>
      withNatureDetail(townMaterial('#ffffff', { roughness: 0.95, amp: 0.12, dirt: 0.25, scale: 0.8, vertexColors: true }), 'tanah-detail', {
        scale: 0.55,
        amp: 0.5,
        bump: 0.012,
        far: 10,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  // Penerima bayangan saja: ukurannya tidak ikut melebarkan kamera
  // bayangan RoomShadows.
  // walkIgnore: tanah dan tebing ditangani islandGroundY, bukan sebagai rintangan.
  return <mesh geometry={geometry} material={material} receiveShadow userData={{ noCast: true, walkIgnore: true }} />;
}

// ------------------------------------------------------ pohon & batu teras

const TREE_GREENS = ['#4f6a36', '#5a7238', '#46602f', '#61763c', '#6b6f3a'];
// Kartu daun digelapkan buildFoliage (0,34–0,96), jadi warna dasarnya lebih
// terang dari TREE_GREENS; TREE_GREENS jadi rona per pohon.
const TERRACE_GREENS = ['#6c9346', '#79994a', '#5f853f', '#84a052', '#8f954c'];

// Inti tajuk kecil berwarna daun dalam bayang: tajuk padat dari jauh.
function terraceCores(clumps) {
  const dark = new THREE.Color('#33492a');
  const light = new THREE.Color('#566f3a');
  const tmp = new THREE.Color();
  return clumps.map((cl, i) => {
    const r = cl.r * 0.58;
    const g = blobGeometry(r, 40 + i * 1.3, { detail: 1, amount: 0.22, squash: 0.86 });
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      tmp.copy(dark).lerp(light, Math.min(1, Math.max(0, p.getY(k) / r * 0.5 + 0.5)));
      col[k * 3] = tmp.r;
      col[k * 3 + 1] = tmp.g;
      col[k * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return place(g, { p: cl.c.toArray() });
  });
}

// Tajuk = lima gumpalan kartu daun (atlas Lorong), dulu satu bola kitCrown.
function buildTerraceTrees(count) {
  const rng = makeRng(1717);
  const trunks = [];
  const clumps = [];
  for (let guard = 0; trunks.length < count && guard < count * 30; guard++) {
    const th = rng() * Math.PI * 2;
    // Rumpun dan celah bergantian mengelilingi pulau.
    const density = 0.5 + 0.5 * Math.sin(th * 4 + 0.6);
    const keep = rng() < 0.25 + 0.75 * density;
    const rr = rng();
    const sr = rng();
    const ry = rng() * Math.PI * 2;
    const tint = rng();
    if (!keep) continue;
    const tw = terraceW(th);
    const r = edgeR(th) + 0.55 + rr * Math.max(0.1, tw - 0.95);
    const x = Math.cos(th) * r;
    const z = Math.sin(th) * r;
    const y = -0.87;
    const s = 0.7 + sr * 0.55;
    const v = trunks.length % 6;
    trunks.push(
      place(kitTrunk({ height: 1.2, r0: 0.11, r1: 0.06, seed: 700 + v, branches: 2 }).clone(), {
        p: [x, y, z],
        r: [0, ry, 0],
        s,
      }),
    );
    const cy = y + 1.55 * s;
    const hue = TREE_GREENS[Math.floor(tint * TREE_GREENS.length)];
    clumps.push({ c: new THREE.Vector3(x, cy + 0.08 * s, z), r: 0.56 * s, tint: hue });
    for (let k = 0; k < 3; k++) {
      const a = ry + k * 2.1;
      clumps.push({
        c: new THREE.Vector3(x + Math.cos(a) * 0.36 * s, cy - 0.12 * s + k * 0.05 * s, z + Math.sin(a) * 0.36 * s),
        r: 0.42 * s,
        tint: hue,
      });
    }
    clumps.push({ c: new THREE.Vector3(x, cy + 0.42 * s, z), r: 0.34 * s, tint: hue });
  }
  const crowns = buildFoliage(clumps, { seed: 1718, density: 22, size: 0.36, greens: TERRACE_GREENS }).cards;
  return { trunks: merge(trunks), crowns, cores: merge(terraceCores(clumps), ['position', 'normal', 'color']) };
}

function TerraceTrees({ isMobile }) {
  const forest = useMemo(() => buildTerraceTrees(isMobile ? 22 : 56), [isMobile]);
  const trunkMat = useMemo(() => townMaterial('#4a3426', { roughness: 0.95, amp: 0.2, dirt: 0.3, scale: 2 }), []);
  // Material daun dipakai bersama pohon kota (modul), jadi tidak di-dispose di sini.
  const crownMat = petaLeafMaterial();
  useEffect(
    () => () => {
      forest.trunks.dispose();
      forest.crowns.dispose();
      forest.cores.dispose();
    },
    [forest],
  );
  useEffect(() => () => trunkMat.dispose(), [trunkMat]);
  // Di tepi pulau: tidak ikut pass bayangan supaya kotak bayangan
  // RoomShadows tetap rapat di kota.
  return (
    <group>
      <mesh geometry={forest.trunks} material={trunkMat} userData={{ noShadow: true }} />
      <mesh geometry={forest.crowns} material={crownMat} userData={{ noShadow: true }} />
      <mesh geometry={forest.cores} material={petaCoreMaterial()} userData={{ noShadow: true }} />
    </group>
  );
}

function buildShoreRocks(count) {
  const rng = makeRng(2929);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const th = rng() * Math.PI * 2;
    const off = rng();
    const sz = rng();
    const ry = rng() * Math.PI * 2;
    const r = shoreR(th) - 0.35 + off * 1.1;
    const x = Math.cos(th) * r;
    const z = Math.sin(th) * r;
    const s = 0.22 + sz * 0.5;
    parts.push(
      place(kitRock(40 + (i % 7)).clone(), {
        p: [x, WATER_Y - 0.02, z],
        r: [0, ry, 0],
        s: [s, s * 0.55, s * 0.85],
      }),
    );
  }
  return merge(parts);
}

function ShoreRocks({ isMobile }) {
  const geometry = useMemo(() => buildShoreRocks(isMobile ? 14 : 30), [isMobile]);
  const material = useMemo(() => townMaterial('#7a7066', { roughness: 0.92, amp: 0.25, dirt: 0.35, scale: 3 }), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  return <mesh geometry={geometry} material={material} userData={{ noShadow: true }} />;
}

// -------------------------------------------------------------------- air

const WATER_VERT = /* glsl */ `
#include <fog_pars_vertex>
varying vec3 vWp;
void main() {
	vec4 wp = modelMatrix * vec4( position, 1.0 );
	vWp = wp.xyz;
	vec4 mvPosition = viewMatrix * wp;
	gl_Position = projectionMatrix * mvPosition;
	#include <fog_vertex>
}
`;

const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform float uGolden;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec4 uCoastA;
uniform vec4 uCoastF;
uniform vec4 uCoastP0;
uniform vec4 uCoastP1;
uniform vec4 uCoastP2;
uniform float uIslandR;
varying vec3 vWp;
#include <fog_pars_fragment>

float wHash( vec2 p ) {
	p = fract( p * vec2( 123.34, 456.21 ) );
	p += dot( p, p + 45.32 );
	return fract( p.x * p.y );
}
float wNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( wHash( i ), wHash( i + vec2( 1.0, 0.0 ) ), f.x ),
		mix( wHash( i + vec2( 0.0, 1.0 ) ), wHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
float coastU( float th, vec4 ph ) {
	vec4 s = sin( uCoastF * th + ph ) * uCoastA;
	return clamp( ( ( s.x + s.y + s.z + s.w ) / ${COAST_SUM.toFixed(4)} + 1.0 ) * 0.5, 0.0, 1.0 );
}
float waveH( vec2 p ) {
	vec2 p1 = p * 0.55 + vec2( uTime * 0.05, uTime * 0.03 );
	vec2 p2 = p * 1.35 - vec2( uTime * 0.04, -uTime * 0.06 );
	return wNoise( p1 ) + 0.5 * wNoise( p2 );
}

void main() {
	vec2 xz = vWp.xz;
	float r = length( xz );
	float th = atan( xz.y, xz.x );
	float coast = uIslandR + 0.45 * coastU( th, uCoastP0 )
		+ 1.5 + 1.1 * coastU( th, uCoastP1 )
		+ 0.9 + 1.0 * coastU( th, uCoastP2 ) + 0.58;
	float dist = r - coast;

	vec3 toCam = cameraPosition - vWp;
	float viewDist = length( toCam );
	vec3 V = toCam / viewDist;
	// Riak: dua lapis noise bergeser; makin jauh makin halus (anti kerlip).
	float e = 0.12;
	float h0 = waveH( xz );
	vec2 grad = vec2( waveH( xz + vec2( e, 0.0 ) ) - h0, waveH( xz + vec2( 0.0, e ) ) - h0 ) / e;
	float strength = 0.16 * ( 1.0 - smoothstep( 18.0, 70.0, viewDist ) );
	vec3 N = normalize( vec3( -grad.x * strength, 1.0, -grad.y * strength ) );
	vec3 Rf = reflect( -V, N );

	// Pantulan langit: gradien sama dengan SkyDome.
	float h = clamp( Rf.y, 0.0, 1.0 );
	#ifdef USE_FOG
		vec3 horizon = fogColor;
	#else
		vec3 horizon = uMid;
	#endif
	vec3 sky = mix( uMid, uTop, smoothstep( 0.16, 0.78, h ) );
	sky = mix( horizon, sky, smoothstep( 0.0, 0.2, h ) );
	float s = clamp( dot( Rf, uSunDir ), 1e-4, 1.0 );
	vec3 glint = uSunCol * ( pow( s, 700.0 ) * 6.0 + pow( s, 36.0 ) * 0.4 ) * ( 0.25 + 0.75 * uGolden );

	float fres = 0.03 + 0.97 * pow( clamp( 1.0 - dot( N, V ), 1e-4, 1.0 ), 5.0 );
	float shallow = 1.0 - smoothstep( 0.0, 5.5, dist );
	vec3 body = mix( uDeep, uShallow, shallow * shallow );
	// Pantulan sedikit ditahan supaya air tetap terbaca lebih gelap dari langit.
	vec3 col = mix( body, sky * 0.92, clamp( fres * 0.72 + 0.08, 0.0, 1.0 ) ) + glint;

	// Buih di garis pantai, putus-putus dan bergerak pelan.
	float fn = wNoise( xz * 2.3 + uTime * 0.15 );
	float lap = 0.55 + 0.45 * sin( uTime * 1.1 - dist * 5.0 + fn * 3.0 );
	float foam = ( 1.0 - smoothstep( 0.0, 0.32 + fn * 0.35, dist ) ) * smoothstep( -0.35, 0.0, dist ) * lap;
	col = mix( col, vec3( 0.93, 0.88, 0.8 ) * ( 0.55 + 0.45 * uGolden ), clamp( foam, 0.0, 1.0 ) * 0.65 );

	gl_FragColor = vec4( col, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}
`;

const WATER_DEEP = [new THREE.Color('#0b1320'), new THREE.Color('#1d3846')];
const WATER_SHALLOW = [new THREE.Color('#162b38'), new THREE.Color('#3b7670')];
const SKY_TOP = [new THREE.Color(PETA_SKY.a.top), new THREE.Color(PETA_SKY.b.top)];
const SKY_MID = [new THREE.Color(PETA_SKY.a.mid), new THREE.Color(PETA_SKY.b.mid)];
const SKY_SUN = [new THREE.Color(PETA_SKY.a.sun), new THREE.Color(PETA_SKY.b.sun)];

function IslandWater({ goldenRef }) {
  const geometry = useMemo(() => {
    const g = new THREE.CircleGeometry(150, 96);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          {
            uTime: { value: 0 },
            uGolden: { value: 1 },
            uDeep: { value: new THREE.Color() },
            uShallow: { value: new THREE.Color() },
            uTop: { value: new THREE.Color() },
            uMid: { value: new THREE.Color() },
            uSunCol: { value: new THREE.Color() },
            uSunDir: { value: PETA_SUN_SKY_DIR.clone() },
            uCoastA: { value: new THREE.Vector4(...COAST_A) },
            uCoastF: { value: new THREE.Vector4(...COAST_F) },
            uCoastP0: { value: new THREE.Vector4(...COAST_P[0]) },
            uCoastP1: { value: new THREE.Vector4(...COAST_P[1]) },
            uCoastP2: { value: new THREE.Vector4(...COAST_P[2]) },
            uIslandR: { value: ISLAND_R },
          },
        ]),
        vertexShader: WATER_VERT,
        fragmentShader: WATER_FRAG,
        fog: true,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, delta) => {
    const u = material.uniforms;
    const g = goldenRef.current;
    u.uTime.value += Math.min(delta, 0.1);
    u.uGolden.value = g;
    u.uDeep.value.copy(WATER_DEEP[0]).lerp(WATER_DEEP[1], g);
    u.uShallow.value.copy(WATER_SHALLOW[0]).lerp(WATER_SHALLOW[1], g);
    u.uTop.value.copy(SKY_TOP[0]).lerp(SKY_TOP[1], g);
    u.uMid.value.copy(SKY_MID[0]).lerp(SKY_MID[1], g);
    u.uSunCol.value.copy(SKY_SUN[0]).lerp(SKY_SUN[1], g);
  });
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={[0, WATER_Y, 0]}
      userData={{ noShadow: true, walkIgnore: true }}
      raycast={() => null}
    />
  );
}

// ------------------------------------------------------------------ utama

/**
 * golden: 1 = jam emas, 0 = malam (dari jam WIB di TamanScene). Langit
 * dan air menyusul pelan, jadi pergantian jam tidak meloncat.
 */
export default function PetaIsland({ isMobile = false, golden = 1 }) {
  const goldenRef = useRef(golden);
  const targetRef = useRef(golden);
  useEffect(() => {
    targetRef.current = golden;
  }, [golden]);
  useFrame((_, delta) => {
    const d = targetRef.current - goldenRef.current;
    goldenRef.current += d * Math.min(1, delta * 0.6);
  });
  return (
    <>
      <group userData={{ walkIgnore: true }}>
        <SkyDome palette={PETA_SKY} sunDir={PETA_SUN_SKY_DIR} mixRef={goldenRef} envIntensity={[0.08, 0.24]} />
      </group>
      <IslandBody isMobile={isMobile} />
      <PetaPaths isMobile={isMobile} />
      <TerraceTrees isMobile={isMobile} />
      <ShoreRocks isMobile={isMobile} />
      <IslandWater goldenRef={goldenRef} />
    </>
  );
}
