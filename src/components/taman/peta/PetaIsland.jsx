/**
 * Pulau kota Peta (revamp, keadaan pulih = yang dilihat pengunjung).
 *
 * Bentuk daratannya di tanah.js (satu sumber untuk geometri, air, rumput dan
 * mode jalan kaki):
 *
 *   - Dataran kota (r ≈ 17,6, y = 0) tetap rata, jadi semua benda lama
 *     tetap di tempatnya.
 *   - Di luarnya: lereng landai ke pantai, semenanjung berhutan, dan bukit.
 *   - Air memantulkan langit (warna dihitung sama persis dengan SkyDome),
 *     dengan kilau matahari, air dangkal kehijauan dan buih di garis
 *     pantai. Jarak ke pantai dibaca dari peta (petaLaut.js) yang dibuat
 *     dari tinggi tanah yang sama, jadi buih jatuh tepat di bibir pasir.
 *
 * Draw call: badan pulau 1, air 1, langit 1, pohon teras 3, batu 1.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import RacikDulu from '../kit/RacikDulu';
import SkyDome from '../kit/SkyDome';
import { townMaterial } from '../kit/materials';
import { basahi } from './cuaca';
import { withNatureDetail } from '../kit/natureDetail';
import { dekatPanggung } from './linimasa/sorotTata';
import { ISLANDS, inStation, landY, linimasaGroundY, railDist, stationFloorY, STATIONS } from './linimasa/layout';
import { bandungInset, worldToBandung } from './linimasa/bandung';
import { dekatKonser } from './linimasa/konser';
import { ISLAND_R, WATER_Y, cityY, dekY, edgeR, jalurDist } from './tanah';
import { groundSlope, groundTint } from './tanahWarna';
import { SEA_BOX, SEA_FAR, SEA_NEAR, buildSeaMap } from './petaLaut';
import { blobGeometry, merge, place } from '../kit/geometry';
import { kitRock, kitTrunk } from '../kit/treeParts';
import { buildFoliage } from '../lorong/treeShapes';
import { petaCoreMaterial, petaLeafMaterial } from './town/petaLeaf';
import { makeRng, smoothstep, wave3 } from '../kit/rng';
import PetaPaths from './PetaPaths';
import { cahayaPada } from './cahaya';
import { useTownHour } from './dayClock';

export { ISLAND_R, WATER_Y };

// Langit: A = malam, B = jam emas. Horizon selalu = warna kabut scene
// (SkyDome membacanya tiap frame), jadi air, kabut dan langit menyatu.
export const PETA_SKY = {
  a: { top: '#0a1130', mid: '#1d2850', sun: '#3a4878', fog: '#222c52' },
  b: { top: '#3f5080', mid: '#c98a62', sun: '#ffcf94', fog: '#bf8c6b' },
};
// Matahari tampak rendah di cakrawala barat (pendar + kilau di air)...
export const PETA_SUN_SKY_DIR = new THREE.Vector3(-0.93, 0.15, 0.33).normalize();
// ...sedangkan cahaya kuncinya lebih tinggi (±32°) supaya bayangan
// landmark tidak menutupi separuh kota.
export const PETA_SUN_LIGHT_POS = [-12, 8, 4.2];

// ------------------------------------------------------------ tinggi tanah

/** Jari-jari terkecil dataran: di dalamnya tanah pasti rata di y = 0. */
export const ISLAND_FLAT_R = ISLAND_R;

/** Tinggi permukaan di (x, z): peron, dataran, lereng, pantai, dek, sampai dasar dangkal. */
export function islandGroundY(x, z) {
  // Lantai peron dan ruang tunggu Stasiun Kota (saat Linimasa tampil).
  const st = stationFloorY(x, z);
  if (st !== null) return st;
  if (x * x + z * z <= ISLAND_FLAT_R * ISLAND_FLAT_R) return 0;
  const lini = linimasaGroundY(x, z);
  const city = cityY(x, z);
  return lini === null ? city : Math.max(lini, city);
}

/** Boleh berdiri di pulau kota: daratan sampai kaki menyentuh air dangkal. */
export const islandStand = (x, z) => cityY(x, z) > WATER_Y - 0.08;

// ------------------------------------------------------------ badan pulau

const C_MEADOW = new THREE.Color('#71853f');
const C_OUTER = new THREE.Color('#5d7439');
const C_DRY = new THREE.Color('#978f55');
const C_DARK = new THREE.Color('#4f6832');

function plateauColor(x, z, r, out) {
  out.copy(C_MEADOW).lerp(C_OUTER, smoothstep(10.5, 14.5, r));
  const n1 = wave3(x * 0.21, 0.4, z * 0.21);
  const n2 = wave3(x * 0.53 + 3.1, 1.7, z * 0.53 - 2.2);
  out.lerp(C_DRY, smoothstep(0.35, 0.8, n1) * 0.45);
  out.lerp(C_DARK, smoothstep(0.3, 0.85, -n2) * 0.35);
  out.multiplyScalar(0.94 + 0.12 * (0.5 + 0.5 * n2));
  return out;
}

// Jarak baris geometri dari tepi dataran: rapat di lereng, renggang di semenanjung.
function outerRows(isMobile) {
  const out = [0];
  for (let r = 0; r < 17; ) {
    r += (isMobile ? 1.5 : 1) * (r < 6 ? 0.24 : 0.34);
    out.push(r);
  }
  return out;
}

function buildIsland(isMobile) {
  const NA = isMobile ? 160 : 260;
  const NR = isMobile ? 24 : 40;
  const outer = outerRows(isMobile);
  const rows = NR + outer.length;
  const cols = NA + 1;
  const pos = new Float32Array(rows * cols * 3);
  const col = new Float32Array(rows * cols * 3);
  const c = new THREE.Color();
  for (let j = 0; j < cols; j++) {
    const th = ((j % NA) / NA) * Math.PI * 2;
    const ct = Math.cos(th);
    const st = Math.sin(th);
    const r0 = edgeR(th);
    for (let i = 0; i < rows; i++) {
      const r = i < NR ? (i / NR) * r0 : r0 + outer[i - NR];
      const x = r * ct;
      const z = r * st;
      const y = i < NR ? 0 : cityY(x, z);
      plateauColor(x, z, r, c);
      if (i >= NR) groundTint(x, z, y, groundSlope(cityY, x, z), c);
      const k = (i * cols + j) * 3;
      pos[k] = x;
      pos[k + 1] = y;
      pos[k + 2] = z;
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
      // Air tidak tembus pandang: dasar laut tidak perlu digambar.
      if (Math.max(pos[a * 3 + 1], pos[a * 3 + 4], pos[b * 3 + 1], pos[b * 3 + 4]) < WATER_Y - 0.25) continue;
      index.push(a, a + 1, b, a + 1, b + 1, b);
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
  useEffect(() => basahi(material), [material]);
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

const PINKS = ['#c98a94', '#b98aa8'];

/**
 * Letak pohon [x, z, y, merah muda?]: sepertiganya di lereng keliling kota
 * (rumpun dan celah bergantian), sisanya hutan di semenanjung dan sisi luar
 * bulan sabit. Tidak di jalan, rel, stasiun, dek, atau pasir.
 */
function treeSpots(rng, count) {
  const out = [];
  const near = Math.round(count * 0.4);
  for (let guard = 0; out.length < count && guard < count * 120; guard++) {
    const ring = out.length < near;
    const th = rng() * Math.PI * 2;
    if (ring && rng() > 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(th * 4 + 0.6))) continue;
    const r = ring ? edgeR(th) + 0.7 + rng() * 1.5 : 20 + rng() * 21;
    const x = Math.cos(th) * r;
    const z = Math.sin(th) * r;
    const land = landY(x, z);
    const city = cityY(x, z);
    const y = Math.max(land ?? -9, city);
    if (y < -1.05 || land === 0) continue;
    const at = land !== null && land > city ? (a, b) => landY(a, b) ?? -3 : cityY;
    if (groundSlope(at, x, z) > 0.75) continue;
    if (railDist(x, z) < 1.5 || jalurDist(x, z) < 0.95 || dekY(x, z, 0.7) !== null || dekatKonser(x, z, 0.6)) continue;
    const b = worldToBandung(x, z);
    if (bandungInset(b.x, b.z) > -2.5) continue;
    if (STATIONS.some((S) => inStation(S, x, z, 0.8))) continue;
    if (out.some((p) => Math.hypot(p[0] - x, p[1] - z) < (ring ? 0.7 : 1.15))) continue;
    out.push([x, z, y - 0.05, land !== null && land > city && rng() < 0.35]);
  }
  return out;
}

// Pohon di sekitar Pulau Tunas dan Sorot digambar Tumbuhan (linimasa/PulauTunas.jsx).
const TUNAS = ISLANDS.find((i) => i.id === 'tunas');
const SOROT = ISLANDS.find((i) => i.id === 'sorot');
const diTunas = (x, z) => Math.hypot(x - TUNAS.x, z - TUNAS.z) < 8.8;
const diSorot = (x, z) => !diTunas(x, z) && Math.hypot(x - SOROT.x, z - SOROT.z) < 7.6;
const pulauLain = (id, r) => {
  const I = ISLANDS.find((i) => i.id === id);
  return (x, z) => !diTunas(x, z) && !diSorot(x, z) && Math.hypot(x - I.x, z - I.z) < r;
};
const diLangit = pulauLain('langit', 9.5);
const diMimpi = (x, z) => !diLangit(x, z) && pulauLain('mimpi', 14)(x, z);
const JUMLAH_TERAS = (isMobile) => (isMobile ? 44 : 130);
export const pohonTunas = (isMobile) => treeSpots(makeRng(1717), JUMLAH_TERAS(isMobile)).filter(([x, z]) => diTunas(x, z));
/** Pohon Pulau Sorot, tanpa yang menghalangi panggung dan tribunnya. */
export const pohonSorot = (isMobile) => treeSpots(makeRng(1717), JUMLAH_TERAS(isMobile)).filter(([x, z]) => diSorot(x, z) && !dekatPanggung(x, z, 0.45));

/** Pohon Langit Biru dan Mimpi, digambar tumbuhanNyata.jsx. */
export const pohonLangit = (isMobile) => treeSpots(makeRng(1717), JUMLAH_TERAS(isMobile)).filter(([x, z]) => diLangit(x, z));
export const pohonMimpi = (isMobile) => treeSpots(makeRng(1717), JUMLAH_TERAS(isMobile)).filter(([x, z]) => diMimpi(x, z));

// Tajuk = lima gumpalan kartu daun (atlas Lorong), dulu satu bola kitCrown.
function buildTerraceTrees(count) {
  const rng = makeRng(1717);
  const trunks = [];
  const clumps = [];
  const spots = treeSpots(rng, count);
  for (const [x, z, y, pink] of spots) {
    const sr = rng();
    const ry = rng() * Math.PI * 2;
    const tint = rng();
    const s = 0.7 + sr * 0.55;
    if (diTunas(x, z) || diSorot(x, z) || diLangit(x, z) || diMimpi(x, z)) continue;
    const v = trunks.length % 6;
    trunks.push(
      place(kitTrunk({ height: 1.2, r0: 0.11, r1: 0.06, seed: 700 + v, branches: 2 }).clone(), {
        p: [x, y, z],
        r: [0, ry, 0],
        s,
      }),
    );
    const cy = y + 1.55 * s;
    const hue = pink ? PINKS[Math.floor(tint * PINKS.length)] : TREE_GREENS[Math.floor(tint * TREE_GREENS.length)];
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
  const forest = useMemo(() => buildTerraceTrees(JUMLAH_TERAS(isMobile)), [isMobile]);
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
    let r = 40;
    while (r > ISLAND_R && cityY(Math.cos(th) * r, Math.sin(th) * r) < WATER_Y) r -= 0.1;
    r += off * 1.1 - 0.35;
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
  const geometry = useMemo(() => buildShoreRocks(isMobile ? 18 : 40), [isMobile]);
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
uniform sampler2D uSea;
uniform vec4 uSeaBox;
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
float waveH( vec2 p ) {
	vec2 p1 = p * 0.55 + vec2( uTime * 0.05, uTime * 0.03 );
	vec2 p2 = p * 1.35 - vec2( uTime * 0.04, -uTime * 0.06 );
	return wNoise( p1 ) + 0.5 * wNoise( p2 );
}

void main() {
	vec2 xz = vWp.xz;
	// Jarak ke garis pantai terdekat, dari peta yang dibuat dengan tinggi tanah yang sama.
	vec2 seaUv = ( xz - uSeaBox.xy ) * uSeaBox.zw;
	float dist = mix( ${SEA_NEAR.toFixed(1)}, ${SEA_FAR.toFixed(1)}, texture2D( uSea, seaUv ).r );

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

const WATER_DEEP = new THREE.Color('#0b1526');
const WATER_SHALLOW = new THREE.Color('#162e3c');
const SKY_TOP = new THREE.Color(PETA_SKY.a.top);
const SKY_MID = new THREE.Color(PETA_SKY.a.mid);
const SKY_SUN = new THREE.Color(PETA_SKY.a.sun);

function IslandWater({ goldenRef, hidupRef }) {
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
            uSea: { value: null },
            uSeaBox: { value: new THREE.Vector4(SEA_BOX.x, SEA_BOX.z, 1 / SEA_BOX.size, 1 / SEA_BOX.size) },
          },
        ]),
        vertexShader: WATER_VERT,
        fragmentShader: WATER_FRAG,
        fog: true,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => {
    const sea = buildSeaMap();
    material.uniforms.uSea.value = sea;
    return () => {
      sea.dispose();
      material.dispose();
    };
  }, [material]);
  useFrame((_, delta) => {
    const u = material.uniforms;
    const g = goldenRef.current;
    const H = hidupRef.current;
    u.uTime.value += Math.min(delta, 0.1);
    u.uGolden.value = g;
    u.uDeep.value.copy(WATER_DEEP).lerp(H.deep, g);
    u.uShallow.value.copy(WATER_SHALLOW).lerp(H.shallow, g);
    u.uTop.value.copy(SKY_TOP).lerp(H.top, g);
    u.uMid.value.copy(SKY_MID).lerp(H.mid, g);
    u.uSunCol.value.copy(SKY_SUN).lerp(H.sun, g);
    u.uSunDir.value.copy(H.arah);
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
  const jam = useTownHour();
  const tuju = useMemo(() => cahayaPada(jam), [jam]);
  const hidupRef = useRef(null);
  if (hidupRef.current === null) {
    const { top, mid, sun, deep, shallow, arahLangit, ibl } = tuju;
    hidupRef.current = { top: top.clone(), mid: mid.clone(), sun: sun.clone(), deep: deep.clone(), shallow: shallow.clone(), arah: arahLangit.clone(), ibl, versi: 0, bake: tuju, jam };
  }
  useEffect(() => {
    const H = hidupRef.current;
    // IBL dipanggang ulang tiap ±20 menit jam kota, bukan tiap menit.
    if (Math.abs(jam - H.jam) < 0.33) return;
    H.jam = jam;
    H.bake = tuju;
    H.versi += 1;
  }, [jam, tuju]);
  useFrame((_, delta) => {
    const k = Math.min(1, delta * 0.6);
    goldenRef.current += (targetRef.current - goldenRef.current) * k;
    const H = hidupRef.current;
    for (const n of ['top', 'mid', 'sun', 'deep', 'shallow']) H[n].lerp(tuju[n], k);
    H.arah.lerp(tuju.arahLangit, k).normalize();
    H.ibl += (tuju.ibl - H.ibl) * k;
  });
  return (
    <>
      <RacikDulu teks="Memuat peta taman..." />
      <group userData={{ walkIgnore: true }}>
        <SkyDome palette={PETA_SKY} sunDir={PETA_SUN_SKY_DIR} mixRef={goldenRef} hidupRef={hidupRef} envIntensity={[0.09, 0.24]} />
      </group>
      <IslandBody isMobile={isMobile} />
      <PetaPaths isMobile={isMobile} />
      <TerraceTrees isMobile={isMobile} />
      <ShoreRocks isMobile={isMobile} />
      <IslandWater goldenRef={goldenRef} hidupRef={hidupRef} />
    </>
  );
}

/**
 * Jari-jari terjauh yang masih bisa dipijak dari pusat kota ke arah (x, z),
 * sampai air sedalam `wade`. Garis pantainya dari tanah.js, jadi dihitung sekali
 * per arah lalu disimpan.
 */
const LIMIT_N = 1440;
const limits = new Map();
export function islandWalkLimit(x, z, wade = 0.15) {
  let table = limits.get(wade);
  if (!table) limits.set(wade, (table = new Float32Array(LIMIT_N)));
  const k = Math.round((Math.atan2(z, x) / (Math.PI * 2) + 1) * LIMIT_N) % LIMIT_N;
  if (!table[k]) {
    const a = (k / LIMIT_N) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    let r = ISLAND_FLAT_R;
    while (r < 40 && cityY(c * r, s * r) > WATER_Y - wade) r += 0.05;
    table[k] = r;
  }
  return table[k];
}
