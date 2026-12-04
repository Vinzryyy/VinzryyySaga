/**
 * Tanah Gerbang: relief lembut, jalan setapak yang tepinya berkelok,
 * tanah retak saat kemarau, lalu hijau yang menyebar dari kaki gerbang
 * mengikuti gelombang uGrow. Plus batu pijakan, jejak kaki, batu dan
 * tumpukan batu, rumput, bunga, bukit, dan pepohonan jauh.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { makeRng, lerp, smoothstep, wave3 } from '../kit/rng';
import { blobGeometry, merge, place, rockGeometry } from '../kit/geometry';
import { townMaterial } from '../kit/materials';
import GrowInstances from '../kit/GrowInstances';
import { CAIRN, pathEdge, terrainHeight } from './layout';

const GROUND_SIZE = 170;

const DRY = {
  base: new THREE.Color('#8a6748'),
  dark: new THREE.Color('#6b4e37'),
  light: new THREE.Color('#a8845f'),
  path: new THREE.Color('#9c7b58'),
};
const GREEN = {
  a: new THREE.Color('#677a3f'),
  b: new THREE.Color('#8a894c'),
  c: new THREE.Color('#566a34'),
  path: new THREE.Color('#a8865f'),
};

function buildGroundGeometry(segments) {
  const g = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE, segments, segments);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  const dry = new Float32Array(pos.count * 3);
  const green = new Float32Array(pos.count * 3);
  const a = new THREE.Color();
  const b = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, terrainHeight(x, z));
    const n1 = 0.5 + 0.5 * wave3(x * 0.4, 2, z * 0.4);
    const n2 = 0.5 + 0.5 * wave3(x * 1.1, 5, z * 0.9);
    const off = pathEdge(x, z);
    a.copy(DRY.dark).lerp(DRY.base, n1).lerp(DRY.light, n2 * 0.45).lerp(DRY.path, 1 - off);
    b.copy(GREEN.c).lerp(GREEN.a, n1).lerp(GREEN.b, n2 * 0.35).lerp(GREEN.path, 1 - off);
    dry.set([a.r, a.g, a.b], i * 3);
    green.set([b.r, b.g, b.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(dry, 3));
  g.setAttribute('colorB', new THREE.BufferAttribute(green, 3));
  g.computeVertexNormals();
  return g;
}

// Disisipkan setelah color_fragment, sebelum noise lapisan look.
// Retakan = tepi sel Voronoi, memudar di kejauhan (anti shimmer) dan
// hilang di tanah yang sudah hijau.
const GROUND_FRAG = /* glsl */ `
#ifdef TOWN_LOOK
{
	float gWave = length( vTownWp.xz ) + ( townFbm( vec3( vTownWp.xz * 0.4, 3.1 ) ) - 0.5 ) * 4.0;
	float gGreen = 1.0 - smoothstep( uGrow - 3.5, uGrow, gWave );
	vec2 cp = vTownWp.xz * 2.3;
	vec2 ci = floor( cp );
	vec2 cf = fract( cp );
	float f1 = 8.0;
	float f2 = 8.0;
	for ( int j = - 1; j <= 1; j ++ ) {
		for ( int i = - 1; i <= 1; i ++ ) {
			vec2 o = vec2( float( i ), float( j ) );
			vec2 hc = vec2( townHash( vec3( ci + o, 0.37 ) ), townHash( vec3( ci + o, 5.71 ) ) );
			vec2 r = o + hc - cf;
			float d = dot( r, r );
			if ( d < f1 ) { f2 = f1; f1 = d; } else if ( d < f2 ) { f2 = d; }
		}
	}
	float edge = sqrt( f2 ) - sqrt( f1 );
	float crack = 1.0 - smoothstep( 0.0, 0.035 + fwidth( edge ), edge - 0.012 );
	crack *= ( 1.0 - gGreen ) * ( 1.0 - smoothstep( 8.0, 22.0, length( vViewPosition ) ) );
	crack *= 0.55 + 0.45 * townNoise( vec3( vTownWp.xz * 0.9, 9.0 ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, vColorB, gGreen );
	diffuseColor.rgb *= 1.0 - crack * 0.42;
}
#endif
`;

export function Ground({ uniforms, isMobile }) {
  const geometry = useMemo(() => buildGroundGeometry(isMobile ? 110 : 170), [isMobile]);
  const material = useMemo(() => {
    const m = townMaterial('#ffffff', { vertexColors: true, roughness: 0.96, amp: 0.16, dirt: 0.4, scale: 1.2 });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uGrow = uniforms.uGrow;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 colorB;\nvarying vec3 vColorB;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvColorB = colorB;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uGrow;\nvarying vec3 vColorB;')
        .replace('#include <color_fragment>', `#include <color_fragment>\n${GROUND_FRAG}`);
    };
    m.customProgramCacheKey = () => 'town-gerbang-ground';
    return m;
  }, [uniforms]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  return <mesh geometry={geometry} material={material} receiveShadow />;
}

/** InstancedMesh statis biasa (batu pijakan, batu, jejak kaki). */
function StaticInstances({ geometry, material, items, castShadow = false }) {
  const mesh = useMemo(() => {
    const inst = new THREE.InstancedMesh(geometry, material, items.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    items.forEach((it, i) => {
      e.set(it.rx || 0, it.ry || 0, it.rz || 0);
      s.set(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1);
      inst.setMatrixAt(i, m4.compose(p.set(it.x, it.y, it.z), q.setFromEuler(e), s));
      if (it.color) inst.setColorAt(i, c.set(it.color));
    });
    inst.computeBoundingSphere();
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    return inst;
  }, [geometry, material, items, castShadow]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
    [mesh],
  );
  return <primitive object={mesh} />;
}

export function PathStones() {
  const parts = useMemo(() => {
    const rng = makeRng(101);
    const items = [];
    for (let i = 0; i < 28; i++) {
      const z = 12.6 - i * 0.62 + (rng() - 0.5) * 0.2;
      const x = (i % 2 ? 0.42 : -0.42) + (rng() - 0.5) * 0.35;
      const s = 0.8 + rng() * 0.5;
      const c = new THREE.Color('#8a8378').offsetHSL(0, (rng() - 0.5) * 0.04, (rng() - 0.5) * 0.12);
      items.push({ x, y: terrainHeight(x, z) + 0.015, z, s, rx: (rng() - 0.5) * 0.08, ry: rng() * 6.28, rz: (rng() - 0.5) * 0.08, color: `#${c.getHexString()}` });
    }
    return {
      geometry: rockGeometry(0.32, 2.3, { flatten: 0.3, amount: 0.22 }),
      material: townMaterial('#ffffff', { roughness: 0.9, amp: 0.25, dirt: 0.5, scale: 2 }),
      items,
    };
  }, []);
  return <StaticInstances {...parts} />;
}

// Jejak kaki menuju gerbang: seseorang pernah lewat sini.
export function Footprints() {
  const parts = useMemo(() => {
    const rng = makeRng(77);
    const items = [];
    for (let i = 0; i < 18; i++) {
      const z = 12 - i * 0.62;
      const side = i % 2 ? 1 : -1;
      const x = 0.32 + side * 0.13 + (rng() - 0.5) * 0.04;
      items.push({ x, y: terrainHeight(x, z) + 0.006, z, sx: 0.085, sy: 1, sz: 0.16, ry: (rng() - 0.5) * 0.25 });
    }
    const g = new THREE.CircleGeometry(0.5, 14);
    g.rotateX(-Math.PI / 2);
    return {
      geometry: g,
      material: townMaterial('#4e3826', {
        roughness: 1,
        amp: 0.08,
        dirt: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      items,
    };
  }, []);
  return <StaticInstances {...parts} />;
}

export function Rocks({ isMobile }) {
  const parts = useMemo(() => {
    const rng = makeRng(55);
    const items = [];
    const spots = [
      [4.1, 1.2, 0.6], [-6.2, -3.2, 0.8], [9.1, -5.2, 0.5], [-3.1, 4.2, 0.55], [7.2, 6.4, 0.5],
      [-11, 1.2, 0.7], [-5.6, 8.2, 0.45], [11.5, 2.4, 0.65], [-7.8, -14, 0.9], [6.4, -11, 0.75],
      [-13, 9.5, 0.6], [14, -4.5, 0.8],
    ];
    const list = isMobile ? spots.slice(0, 8) : spots;
    for (const [x, z, s] of list) {
      items.push({ x, y: terrainHeight(x, z) + 0.05 * s, z, s: s * 1.2, sy: s * (0.9 + rng() * 0.4), ry: rng() * 6.28, color: rng() < 0.5 ? '#8f877c' : '#7d7466' });
      if (rng() < 0.6) {
        items.push({ x: x + 0.35 * s, y: terrainHeight(x, z) + 0.02, z: z + 0.2 * s, s: s * 0.55, ry: rng() * 6.28, color: '#85796a' });
      }
    }
    // Tumpukan batu penanda jalan.
    const base = terrainHeight(CAIRN.x, CAIRN.z);
    [[0.62, 0.08], [0.46, 0.25], [0.33, 0.39], [0.22, 0.5]].forEach(([s, y], i) => {
      items.push({ x: CAIRN.x + (i % 2 ? 0.02 : -0.02), y: base + y, z: CAIRN.z, s, sy: s * 0.8, ry: i * 1.1, color: i % 2 ? '#7d7466' : '#958c7f' });
    });
    return {
      geometry: rockGeometry(0.35, 0.7, { amount: 0.3, flatten: 0.62 }),
      material: townMaterial('#ffffff', { roughness: 0.92, amp: 0.28, dirt: 0.5, scale: 1.8, grime: 0.2 }),
      items,
      castShadow: true,
    };
  }, [isMobile]);
  return <StaticInstances {...parts} />;
}

export function Hills() {
  const parts = useMemo(() => {
    const spots = [
      [-32, -58, 22], [8, -70, 30], [40, -52, 20], [-58, -30, 18], [60, -24, 17], [-12, -48, 11], [24, -44, 9],
    ];
    const geometry = merge(
      spots.map(([x, z, r]) => place(new THREE.SphereGeometry(r, 28, 14), { p: [x, -r * 0.8 + terrainHeight(x, z), z], s: [1, 0.75, 1] })),
    );
    return { geometry, material: townMaterial('#77704d', { roughness: 1, amp: 0.15, dirt: 0.2, scale: 0.4 }) };
  }, []);
  useEffect(
    () => () => {
      parts.geometry.dispose();
      parts.material.dispose();
    },
    [parts],
  );
  return <mesh geometry={parts.geometry} material={parts.material} receiveShadow />;
}

const GRASS_GREEN = ['#5f7f34', '#748f3d', '#8d9a48', '#56732f', '#6b8a3a'];

/** Rumput: rapat di tepi jalan dan dekat kamera, jarang di kejauhan. */
export function Grass({ uniforms, isMobile }) {
  const parts = useMemo(() => {
    const rng = makeRng(9);
    const items = [];
    const count = isMobile ? 3500 : 10000;
    const ok = (x, z) =>
      Math.abs(x) + 0.45 * wave3(x * 1.3, 0, z * 1.1) > 1.5 && Math.hypot(Math.abs(x) - 1.9, z) > 0.6;
    while (items.length < count) {
      const side = rng() < 0.5 ? -1 : 1;
      const x = side * (1.25 + Math.pow(rng(), 2) * 17);
      const z = 14 - Math.pow(rng(), 1.15) * 36;
      if (!ok(x, z)) continue;
      const s = 0.6 + rng() * 0.65;
      items.push({
        x, y: terrainHeight(x, z) - 0.01, z,
        s, sy: s * (0.7 + rng() * 0.8),
        ry: rng() * 6.283, rx: (rng() - 0.5) * 0.35, rz: (rng() - 0.5) * 0.35,
        color: GRASS_GREEN[Math.floor(rng() * GRASS_GREEN.length)],
        grow: Math.hypot(x, z) + rng() * 1.2,
      });
    }
    // Rumpun kering yang bertahan selama kemarau.
    const tufts = isMobile ? 18 : 36;
    for (let t = 0; t < tufts; t++) {
      const side = rng() < 0.5 ? -1 : 1;
      const cx = side * (1.7 + rng() * 11);
      const cz = 13 - rng() * 26;
      if (!ok(cx, cz)) continue;
      for (let k = 0; k < 8; k++) {
        const x = cx + (rng() - 0.5) * 0.36;
        const z = cz + (rng() - 0.5) * 0.36;
        const s = 0.8 + rng() * 0.6;
        items.push({
          x, y: terrainHeight(x, z) - 0.01, z,
          s, sy: s * (1 + rng() * 0.5),
          ry: rng() * 6.283, rx: (rng() - 0.5) * 0.6, rz: (rng() - 0.5) * 0.6,
          color: GRASS_GREEN[k % GRASS_GREEN.length],
          grow: Math.hypot(x, z) + rng() * 1.2,
          dry: true,
        });
      }
    }
    // Helai: kerucut tiga sisi yang ujungnya melengkung.
    const g = new THREE.ConeGeometry(0.024, 0.26, 3, 2, true);
    g.translate(0, 0.13, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 0.26;
      pos.setX(i, pos.getX(i) + 0.05 * y * y);
    }
    g.computeVertexNormals();
    return {
      geometry: g,
      material: townMaterial('#ffffff', { roughness: 0.88, amp: 0.12, dirt: 0.15, scale: 3 }),
      items,
    };
  }, [isMobile]);
  return (
    <GrowInstances
      {...parts}
      mode="blade"
      uniforms={uniforms}
      growOptions={GRASS_GROW}
    />
  );
}
const GRASS_GROW = { dryColor: '#9c7a4f', bladeHeight: 0.26 };

const FLOWER_COLORS = ['#f6d3cf', '#f2b6b0', '#fbeee6', '#f3c86a', '#dcbbe6'];

export function Flowers({ uniforms, isMobile }) {
  const parts = useMemo(() => {
    const rng = makeRng(31);
    const items = [];
    const count = isMobile ? 70 : 170;
    while (items.length < count) {
      const side = rng() < 0.5 ? -1 : 1;
      const x = side * (1.6 + Math.pow(rng(), 1.4) * 14);
      const z = 12 - rng() * 26;
      if (Math.abs(x) + 0.45 * wave3(x * 1.3, 0, z * 1.1) < 1.7) continue;
      const s = 0.8 + rng() * 0.7;
      items.push({
        x, y: terrainHeight(x, z) + 0.24 + rng() * 0.14, z,
        s, sy: s * 0.7,
        ry: rng() * 6.28,
        color: FLOWER_COLORS[Math.floor(rng() * FLOWER_COLORS.length)],
        grow: Math.hypot(x, z) + 1.5 + rng() * 1.5,
        phase: rng() * 6.28,
      });
    }
    return {
      geometry: blobGeometry(0.055, 2.1, { detail: 1, amount: 0.25, squash: 0.7 }),
      material: townMaterial('#ffffff', { roughness: 0.7, amp: 0.1, dirt: 0.05 }),
      items,
    };
  }, [isMobile]);
  return <GrowInstances {...parts} mode="blob" uniforms={uniforms} />;
}

const FAR_COLORS = ['#76835a', '#86906a', '#e0b4ad', '#8f9868', '#d9a9a4'];

/** Pepohonan jauh di lereng: muncul terakhir, saat gelombang sampai. */
export function FarTrees({ uniforms, isMobile }) {
  const parts = useMemo(() => {
    const rng = makeRng(63);
    const items = [];
    const count = isMobile ? 50 : 110;
    while (items.length < count) {
      const a = -Math.PI * 0.95 + rng() * Math.PI * 1.15; // depan & samping, bukan di belakang kamera
      const r = 22 + rng() * 24;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < 3) continue;
      const s = 1.0 + rng() * 0.95;
      items.push({
        x, y: terrainHeight(x, z) + 1.0 * s, z,
        s, sy: s * (1 + rng() * 0.25),
        ry: rng() * 6.28,
        color: FAR_COLORS[Math.floor(rng() * FAR_COLORS.length)],
        grow: r + rng() * 2,
        phase: rng() * 6.28,
      });
    }
    return {
      geometry: blobGeometry(1, 3.3, { detail: 4, amount: 0.15, squash: 0.9 }),
      material: townMaterial('#ffffff', { roughness: 0.9, amp: 0.2, dirt: 0.15 }),
      items,
    };
  }, [isMobile]);
  return <GrowInstances {...parts} mode="blob" uniforms={uniforms} />;
}

/** Tiang api-api kecil di tanah dekat jalan — dipakai Props. */
export const groundAt = (x, z) => terrainHeight(x, z);
export { lerp, smoothstep };
