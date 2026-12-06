/**
 * Pohon Telaga Harapan:
 * - Pohon taman berdaun lebat di sekeliling kolam (gardenTree Lorong,
 *   berdiri di tanah telaga), satu momiji merah di dekat jembatan.
 * - Dedalu (willow) di tepi barat laut: batang condong ke air, dahan
 *   melengkung seperti payung, ratusan untaian daun menjuntai hampir
 *   menyentuh air dan bergoyang pelan oleh angin.
 * - Dua lapis hutan jauh di bukit, dengan celah di arah matahari.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { makeRng } from '../kit/rng';
import { townMaterial } from '../kit/materials';
import { merge } from '../kit/geometry';
import { buildFoliage, farForest, gardenTree, mergeBark, roots, tube } from '../lorong/treeShapes';
import { WIND_TIME, barkMaterial, leafMaterial } from '../lorong/materials';
import { GARDEN_TREES, POND_C, WATER_Y, WILLOW, azFromStand, groundY, offApproach } from './layout';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _c = new THREE.Color();
const _c2 = new THREE.Color();

const MOMIJI = ['#b8452c', '#c9582f', '#a3392a', '#d6703a', '#9b3324', '#c24a2a'];
const WILLOW_GREENS = ['#8fae58', '#a3bd62', '#7a9a4a', '#b0c56c', '#6f8f44'];
const FAR_GOLD = ['#3a4f2c', '#46592f', '#34492a', '#4f6232', '#3d5230'];
const FAR_HAZE = ['#4f5d38', '#58653c', '#4a5734', '#5f6a40'];

// ------------------------------------------------------------- dedalu
let willowTex = null;
/** Untaian daun dedalu: ranting tipis dengan daun sempit menjuntai (putih, alpha). */
function willowTexture() {
  if (willowTex) return willowTex;
  const W = 128;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const rng = makeRng(31);
  for (const ox of [W * 0.3, W * 0.68]) {
    g.strokeStyle = '#cfcfcf';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(ox, 0);
    for (let y = 0; y <= H; y += 32) g.lineTo(ox + Math.sin(y * 0.02 + ox) * 4, y);
    g.stroke();
    for (let y = 4; y < H; y += 7 + rng() * 4) {
      const side = rng() < 0.5 ? -1 : 1;
      const len = 22 + rng() * 20;
      const wid = 4 + rng() * 3;
      const ang = side * (0.25 + rng() * 0.45);
      const x = ox + Math.sin(y * 0.02 + ox) * 4;
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      const v = 205 + Math.floor(rng() * 50);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(wid, len * 0.45, 0, len);
      g.quadraticCurveTo(-wid, len * 0.45, 0, 0);
      g.fill();
      g.restore();
    }
  }
  willowTex = new THREE.CanvasTexture(c);
  willowTex.colorSpace = THREE.SRGBColorSpace;
  willowTex.wrapT = THREE.RepeatWrapping;
  willowTex.anisotropy = 4;
  willowTex.needsUpdate = true;
  return willowTex;
}

let willowMat = null;
function willowMaterial() {
  if (willowMat) return willowMat;
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: willowTexture(),
    alphaTest: 0.4,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.75,
  });
  m.defines = { TOWN_AMP: '0.0500', TOWN_DIRT: '0.0800', TOWN_SCALE: '2.0000', TOWN_GRIME: '0.0000' };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = WIND_TIME;
    shader.vertexShader = `uniform float uWindTime;\nattribute float aHang;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
	{
		float ph = position.x * 0.35 + position.z * 0.5;
		float gust = sin( uWindTime * 0.31 ) * 0.5 + 0.5;
		float w = sin( uWindTime * 0.9 + ph ) * 0.6 + sin( uWindTime * 2.1 + ph * 1.7 ) * 0.22;
		transformed.x += w * ( 0.04 + 0.04 * gust ) * aHang;
		transformed.z += ( cos( uWindTime * 0.75 + ph * 1.3 ) * 0.45 + 0.3 * gust ) * 0.045 * aHang;
	}`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
	#if NUM_DIR_LIGHTS > 0
	{
		vec3 lv = directionalLights[ 0 ].direction;
		vec3 vd = normalize( vViewPosition );
		float scatter = pow( saturate( dot( lv, - vd ) ), 3.0 );
		outgoingLight += diffuseColor.rgb * directionalLights[ 0 ].color * ( scatter * 0.7 + 0.08 );
	}
	#endif
	#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'telaga-willow';
  willowMat = m;
  return m;
}

/** Batang, dahan payung, gumpalan tajuk, dan untaian menjuntai. */
function buildWillow(isMobile) {
  const rng = makeRng(404);
  const { x, z, h } = WILLOW;
  const by = groundY(x, z);
  const lean = V(WILLOW.lean[0], 0, WILLOW.lean[1]);
  const bark = [];
  const clumps = [];
  const fork = V(x + lean.x * 1.5, by + h * 0.36, z + lean.z * 1.5);
  bark.push(
    tube([V(x, by - 0.25, z), V(x + lean.x * 0.55, by + h * 0.17, z + lean.z * 0.55), fork], 0.46, 0.3, 7, {
      segments: 14,
      radial: 11,
      lump: 0.12,
      moss: 0.6,
    }),
  );
  bark.push(...roots(V(x, by, z), 0.42, rng, 41, 6));
  const limbs = [];
  const toPond = Math.atan2(POND_C.z - z, POND_C.x - x);
  for (let i = 0; i < 7; i++) {
    // Lebih banyak dahan condong ke arah kolam.
    const a = toPond + (i / 7 - 0.5) * Math.PI * 1.7 + (rng() - 0.5) * 0.4;
    const o = V(Math.cos(a), 0, Math.sin(a));
    const reach = h * (0.42 + rng() * 0.16);
    const pts = [
      fork.clone().add(V(0, -0.1, 0)),
      fork.clone().addScaledVector(o, reach * 0.3).add(V(0, h * 0.2, 0)),
      fork.clone().addScaledVector(o, reach * 0.68).add(V(0, h * 0.26, 0)),
      fork.clone().addScaledVector(o, reach).add(V(0, h * 0.14, 0)),
    ];
    bark.push(tube(pts, 0.17, 0.035, 20 + i, { segments: 12, radial: 7, lump: 0.06 }));
    limbs.push({ pts, o });
    for (const u of [0.45, 0.75, 1]) {
      const p = new THREE.CatmullRomCurve3(pts).getPoint(u);
      clumps.push({ c: p.add(V(0, 0.35, 0)), r: 0.75 + rng() * 0.35, leaf: 0.75, dense: 0.8 });
    }
  }
  clumps.push({ c: fork.clone().add(V(0, h * 0.45, 0)), r: 1.3, leaf: 0.75 });

  // Untaian: dua kartu bersilang per untai, pangkal di dahan.
  const pos = [];
  const nor = [];
  const uv = [];
  const col = [];
  const hang = [];
  const idx = [];
  const count = isMobile ? 120 : 240;
  const curves = limbs.map((l) => new THREE.CatmullRomCurve3(l.pts));
  const n = new THREE.Vector3();
  for (let sIdx = 0; sIdx < count; sIdx++) {
    const li = Math.floor(rng() * limbs.length);
    const u = 0.28 + Math.pow(rng(), 0.7) * 0.72;
    const A = curves[li].getPoint(u);
    A.x += (rng() - 0.5) * 0.5;
    A.z += (rng() - 0.5) * 0.5;
    A.y += rng() * 0.25;
    const floor = Math.max(groundY(A.x, A.z), WATER_Y);
    const L = Math.max(0.8, Math.min(A.y - floor - 0.25 - rng() * 0.7, 1.6 + rng() * 3.2));
    const W = 0.22 + rng() * 0.14;
    const out = limbs[li].o;
    n.set(out.x, 0.35, out.z).normalize();
    _c.set(WILLOW_GREENS[Math.floor(rng() * WILLOW_GREENS.length)]);
    const v0 = rng();
    for (let plane = 0; plane < 2; plane++) {
      const a = rng() * Math.PI + plane * Math.PI * 0.5;
      const ax = Math.cos(a);
      const az = Math.sin(a);
      const base = pos.length / 3;
      const seg = 7;
      for (let k = 0; k <= seg; k++) {
        const t = k / seg;
        const cx = A.x + out.x * (0.1 * t + 0.08 * t * t);
        const cz = A.z + out.z * (0.1 * t + 0.08 * t * t);
        const cy = A.y - L * t;
        const hw = (W / 2) * (1 - 0.4 * t);
        for (const sd of [-1, 1]) {
          pos.push(cx + ax * hw * sd, cy, cz + az * hw * sd);
          nor.push(n.x, n.y, n.z);
          uv.push(sd < 0 ? 0 : 1, v0 - (t * L) / 2.6);
          // Pangkal (dalam tajuk) lebih gelap, ujung lebih terang kekuningan.
          _c2.copy(_c).multiplyScalar(0.62 + 0.38 * t);
          col.push(_c2.r, _c2.g, _c2.b);
          hang.push(t * L);
        }
        if (k < seg) {
          const b = base + k * 2;
          idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
    }
  }
  const strands = new THREE.BufferGeometry();
  strands.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  strands.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  strands.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  strands.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  strands.setAttribute('aHang', new THREE.Float32BufferAttribute(hang, 1));
  strands.setIndex(idx);
  strands.computeBoundingSphere();
  return { bark, clumps, strands };
}

// ---------------------------------------------------------- hutan jauh
function farSample(rMin, rMax) {
  return (rng) => {
    const a = rng() * Math.PI * 2;
    const r = rMin + Math.pow(rng(), 0.8) * (rMax - rMin);
    const x = POND_C.x + Math.cos(a) * r * 1.1;
    const z = POND_C.z + Math.sin(a) * r;
    const az = azFromStand(x, z);
    // Celah matahari: langit sore terbuka di atas padang.
    if (az > -46 && az < 8) return null;
    // Jalan masuk menembus hutan: pohon yang tepat di jalurnya digeser ke pinggir.
    return offApproach(x, z, 1.7);
  };
}

export function buildTelagaTrees(isMobile) {
  const bark = [];
  const clumps = [];
  const redClumps = [];
  for (const t of GARDEN_TREES) {
    const g = gardenTree({ ...t, ground: groundY });
    bark.push(...g.bark);
    if (t.tint) redClumps.push(...g.clumps.map((c) => ({ ...c, leaf: t.leaf ?? 1 })));
    else clumps.push(...g.clumps);
  }
  const willow = buildWillow(isMobile);
  bark.push(...willow.bark);
  const leaves = buildFoliage(clumps, { seed: 5, density: isMobile ? 7 : 13, size: 0.56 });
  const red = buildFoliage(redClumps, { seed: 8, density: isMobile ? 8 : 15, size: 0.42, greens: MOMIJI });
  const willowCrown = buildFoliage(willow.clumps, { seed: 11, density: isMobile ? 6 : 11, size: 0.42, greens: WILLOW_GREENS });
  const near = farForest(5, isMobile ? 60 : 105, { sample: farSample(27, 52), ground: groundY, height: [6, 5] });
  const nearLeaves = buildFoliage(near.clumps, { seed: 9, density: isMobile ? 1.3 : 2.2, size: 1.5, greens: FAR_GOLD });
  const far = farForest(15, isMobile ? 40 : 75, { sample: farSample(60, 98), ground: groundY, height: [8, 6] });
  const farLeaves = buildFoliage(far.clumps, { seed: 19, density: isMobile ? 0.7 : 1.1, size: 2.6, greens: FAR_HAZE });
  const farCards = merge([nearLeaves.cards, farLeaves.cards], ['position', 'normal', 'color', 'uv']);
  return {
    bark: mergeBark(bark),
    leaves: leaves.cards,
    red: red.cards,
    willowCrown: willowCrown.cards,
    strands: willow.strands,
    farTrunks: mergeBark([near.trunks, far.trunks]),
    farLeaves: farCards,
  };
}

export function disposeTelagaTrees(data) {
  Object.values(data).forEach((g) => g?.dispose?.());
}

export default function TelagaTrees({ data }) {
  const farMat = useMemo(() => townMaterial('#ffffff', { vertexColors: true, roughness: 1, amp: 0.1, dirt: 0.2 }), []);
  useEffect(() => () => farMat.dispose(), [farMat]);
  return (
    <group>
      <mesh geometry={data.bark} material={barkMaterial()} castShadow receiveShadow />
      <mesh geometry={data.leaves} material={leafMaterial()} castShadow receiveShadow />
      <mesh geometry={data.red} material={leafMaterial()} castShadow receiveShadow />
      <mesh geometry={data.willowCrown} material={leafMaterial()} castShadow receiveShadow />
      <mesh geometry={data.strands} material={willowMaterial()} castShadow receiveShadow />
      <mesh geometry={data.farTrunks} material={farMat} userData={{ noShadow: true }} />
      <mesh geometry={data.farLeaves} material={leafMaterial()} userData={{ noShadow: true }} />
    </group>
  );
}
