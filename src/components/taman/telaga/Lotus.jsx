/**
 * Teratai Telaga Harapan.
 *
 * WishLotus = satu harapan: daun teratai berlekuk (urat, bibir melengkung
 * kemerahan) dengan bunga berlapis tiga di atas tangkai pendek. Kelopak
 * bergradasi krem → warna bunga, tembus cahaya saat membelakangi matahari.
 * Arahkan kursor = bunga sedikit terangkat dan berpendar, riak kecil di
 * air; klik = buka kartu harapan. Label nama memudar bila jauh.
 *
 * DecorLotus = daun-daun teratai biasa, kuncup, dan teratai putih kecil
 * yang mengelompok di tepi kolam (statis, satu draw call per material).
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { makeRng } from '../kit/rng';
import { merge, place, taperedTube } from '../kit/geometry';
import { paint } from '../kit/paint';
import { townMaterial } from '../kit/materials';
import { shortLabel } from '../r3/utils';
import { addRipple } from './Water';
import { DOCK, POND_C, STREAM_HALF, pondDist, shorePoint, streamInfo } from './layout';

const KEEP = ['position', 'normal', 'color'];
const _c = new THREE.Color();
const _d = new THREE.Color();
const ss = THREE.MathUtils.smoothstep;
const cache = new Map();
const memo = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

// ------------------------------------------------------------- daun teratai
/** Daun bulat berlekuk, jari-jari 1 (diskalakan per daun). */
export function lilyPadGeometry(seed = 1) {
  return memo(`pad:${seed}`, () => {
    const rng = makeRng(seed * 17 + 3);
    const notch = 0.3 + rng() * 0.18;
    const segs = 46;
    const rings = 7;
    const ph = rng() * 6.28;
    const pos = [0, 0.004, 0];
    const col = [];
    const idx = [];
    _c.set('#77a04a');
    col.push(_c.r, _c.g, _c.b);
    const edge = [];
    for (let k = 1; k <= rings; k++) {
      const rho = k / rings;
      for (let s = 0; s <= segs; s++) {
        const phi = notch / 2 + (s / segs) * (Math.PI * 2 - notch);
        const r = rho * (1 + 0.025 * Math.sin(phi * 5 + ph) + 0.015 * Math.sin(phi * 11 + ph * 2));
        const y = 0.004 + 0.012 * rho * rho + 0.035 * Math.max(0, rho - 0.82) ** 2 * 10;
        pos.push(Math.cos(phi) * r, y, Math.sin(phi) * r);
        // Hijau tua di tepi, terang di tengah; urat menjari lebih terang.
        _c.set('#3d6528').lerp(_d.set('#6f9a43'), (1 - rho) * 0.7 + 0.15 * Math.sin(phi * 3 + ph));
        const vein = Math.pow(Math.abs(Math.sin((phi - notch / 2) * 7.5)), 36) * (1 - rho * 0.5);
        _c.lerp(_d.set('#9cbf62'), vein * 0.45);
        if (rho > 0.86) _c.lerp(_d.set('#7b5530'), (rho - 0.86) * 3.2);
        const spot = Math.sin(phi * 9 + ph * 3) * Math.sin(rho * 17 + ph);
        if (spot > 0.75) _c.lerp(_d.set('#5a5a2c'), 0.35);
        col.push(_c.r, _c.g, _c.b);
        if (k === rings) edge.push(pos.length / 3 - 1);
      }
    }
    const ringStart = (k) => 1 + (k - 1) * (segs + 1);
    for (let s = 0; s < segs; s++) idx.push(0, ringStart(1) + s + 1, ringStart(1) + s);
    for (let k = 1; k < rings; k++) {
      const a0 = ringStart(k);
      const b0 = ringStart(k + 1);
      for (let s = 0; s < segs; s++) {
        idx.push(a0 + s, a0 + s + 1, b0 + s, a0 + s + 1, b0 + s + 1, b0 + s);
      }
    }
    // Bibir tebal ±1 cm supaya daun tidak setipis kertas dari samping.
    const base = pos.length / 3;
    edge.forEach((vi) => {
      pos.push(pos[vi * 3] * 0.995, pos[vi * 3 + 1] - 0.016, pos[vi * 3 + 2] * 0.995);
      _c.set('#4a3a22');
      col.push(_c.r, _c.g, _c.b);
    });
    for (let s = 0; s < edge.length - 1; s++) {
      idx.push(edge[s], base + s, edge[s + 1], edge[s + 1], base + s, base + s + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}

// ------------------------------------------------------------------ kelopak
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Satu kelopak: permukaan cekung (bibir naik ke dalam), ujung runcing
 * sedikit melengkung keluar. tone 0..1 = seberapa kuat warna ujung.
 */
function petalGeometry({ az, tilt, L, W, cup = 0.4, curl = 0.18, r0 = 0.02, y0 = 0.01, base, tip, tone = 1 }) {
  const o = new THREE.Vector3(Math.cos(az), 0, Math.sin(az));
  const dir = UP.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(o, Math.sin(tilt));
  const nIn = UP.clone().multiplyScalar(Math.sin(tilt)).addScaledVector(o, -Math.cos(tilt));
  const t = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az));
  const origin = o.clone().multiplyScalar(r0).addScaledVector(UP, y0);
  const nu = 8;
  const nv = 6;
  const pos = [];
  const col = [];
  const idx = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    const w = W * (0.18 + 0.82 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.03)), 0.75)) * (1 - 0.18 * u);
    for (let j = 0; j <= nv; j++) {
      const v = (j / nv) * 2 - 1;
      const off = cup * W * v * v * (w / W) * 0.55 + W * 0.18 * Math.sin(u * Math.PI) - curl * L * u * u * u;
      p.copy(origin)
        .addScaledVector(dir, u * L)
        .addScaledVector(t, v * w * (1 - 0.15 * u * u))
        .addScaledVector(nIn, off);
      pos.push(p.x, p.y, p.z);
      _c.set(base).lerp(_d.set(tip), Math.pow(u, 1.25) * tone);
      // Urat halus memanjang dan pangkal kehijauan.
      _c.multiplyScalar(1 - 0.07 * Math.pow(Math.abs(Math.cos(v * Math.PI * 1.5)), 10) * u);
      if (u < 0.12) _c.lerp(_d.set('#d9dfa0'), (0.12 - u) * 4);
      col.push(_c.r, _c.g, _c.b);
    }
  }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j;
      const b = a + nv + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const RINGS_OPEN = [
  { n: 8, L: 0.17, W: 0.074, tilt: 1.08, tone: 1, ph: 0, y: 0.008, r0: 0.026 },
  { n: 8, L: 0.15, W: 0.068, tilt: 0.74, tone: 0.85, ph: Math.PI / 8, y: 0.014, r0: 0.022 },
  { n: 6, L: 0.118, W: 0.056, tilt: 0.42, tone: 0.65, ph: 0.25, y: 0.02, r0: 0.018 },
  { n: 4, L: 0.075, W: 0.045, tilt: 0.16, tone: 0.45, ph: 0.6, y: 0.026, r0: 0.014 },
];

/** Bunga teratai mekar (diameter ±0,34 m pada skala 1). */
export function lotusFlowerGeometry(tip, { white = false } = {}) {
  return memo(`lotus:${tip}:${white}`, () => {
    const rng = makeRng(tip.length * 13 + (white ? 5 : 1));
    const base = white ? '#fbf8f0' : '#fff3ea';
    const parts = [];
    // Kelopak hijau (sepal) di bawah.
    for (let k = 0; k < 4; k++) {
      parts.push(petalGeometry({ az: (k / 4) * Math.PI * 2 + 0.4, tilt: 1.42, L: 0.085, W: 0.05, cup: 0.25, curl: 0.05, base: '#4f6d33', tip: '#7c8f45', y0: 0.0 }));
    }
    RINGS_OPEN.forEach((ring) => {
      for (let k = 0; k < ring.n; k++) {
        parts.push(
          petalGeometry({
            az: (k / ring.n) * Math.PI * 2 + ring.ph + (rng() - 0.5) * 0.12,
            tilt: ring.tilt + (rng() - 0.5) * 0.12,
            L: ring.L * (0.92 + rng() * 0.16),
            W: ring.W,
            y0: ring.y,
            r0: ring.r0,
            base,
            tip,
            tone: ring.tone * (white ? 0.35 : 1),
          }),
        );
      }
    });
    // Bakal biji (mangkuk kuning kehijauan) + benang sari.
    const pod = new THREE.CylinderGeometry(0.03, 0.022, 0.034, 16, 1);
    parts.push(paint(place(pod, { p: [0, 0.05, 0] }), '#c9cf63'));
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2;
      const s = new THREE.CylinderGeometry(0.0022, 0.0028, 0.034, 4);
      s.translate(0, 0.017, 0);
      place(s, { p: [Math.cos(a) * 0.034, 0.036, Math.sin(a) * 0.034], r: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] });
      parts.push(paint(s, k % 2 ? '#f2c24a' : '#f6d777'));
    }
    return merge(parts, KEEP);
  });
}

/** Kuncup teratai: kelopak menutup, ujung merah muda. */
export function lotusBudGeometry(tip) {
  return memo(`bud:${tip}`, () => {
    const parts = [];
    for (let k = 0; k < 6; k++) {
      parts.push(
        petalGeometry({
          az: (k / 6) * Math.PI * 2,
          tilt: 0.14,
          L: 0.11,
          W: 0.05,
          cup: 0.7,
          curl: -0.1,
          r0: 0.01,
          y0: 0,
          base: '#e8efd0',
          tip,
          tone: 1,
        }),
      );
    }
    return merge(parts, KEEP);
  });
}

// ------------------------------------------------------------- material
/** Kelopak: dua sisi, tembus cahaya matahari dari belakang (jam emas). */
function petalMaterial() {
  const m = townMaterial('#ffffff', { vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, amp: 0.04, dirt: 0.04 });
  m.emissive = new THREE.Color('#000000');
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
	#if NUM_DIR_LIGHTS > 0
	{
		vec3 lv = directionalLights[ 0 ].direction;
		vec3 vd = normalize( vViewPosition );
		float scatter = pow( saturate( dot( lv, - vd ) ), 4.0 );
		outgoingLight += diffuseColor.rgb * directionalLights[ 0 ].color * ( scatter * 0.55 + 0.06 );
	}
	#endif
	#include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => 'telaga-petal';
  return m;
}

let padMat = null;
let stemMat = null;
let decorPetalMat = null;
function sharedPadMaterial() {
  if (!padMat) padMat = townMaterial('#ffffff', { vertexColors: true, roughness: 0.42, amp: 0.1, dirt: 0.18, scale: 2.5 });
  return padMat;
}
function sharedStemMaterial() {
  if (!stemMat) stemMat = townMaterial('#5d7a37', { roughness: 0.6, amp: 0.08, dirt: 0.1 });
  return stemMat;
}
function sharedDecorPetalMaterial() {
  if (!decorPetalMat) decorPetalMat = petalMaterial();
  return decorPetalMat;
}

// ------------------------------------------------------------ satu harapan
const HIT_GEO = new THREE.CylinderGeometry(1, 1, 1, 16);

function stemGeometry(h, lean) {
  return memo(`stem:${h.toFixed(3)}:${lean.toFixed(2)}`, () =>
    taperedTube(
      [new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(lean * 0.4, h * 0.5, 0), new THREE.Vector3(lean, h, 0)],
      0.009,
      0.007,
      { segments: 6, radial: 6, lump: 0 },
    ),
  );
}

export function WishLotus({ pad, anchor, hovered, hideLabel, onHover, onOut, onClick }) {
  const group = useRef();
  const flower = useRef();
  const label = useRef();
  const big = pad.isCenter;
  const R = big ? 0.92 : 0.6;
  const S = big ? 1.55 : 1.05;
  const stemH = big ? 0.2 : 0.11;
  const petals = useMemo(() => {
    const m = petalMaterial();
    m.emissive.set(pad.bloomColor);
    m.emissiveIntensity = 0.02;
    return m;
  }, [pad.bloomColor]);
  useEffect(() => () => petals.dispose(), [petals]);
  const seed = useMemo(() => {
    let h = 0;
    for (const ch of pad.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return h;
  }, [pad.id]);
  const look = useMemo(() => {
    const rnd = makeRng(seed % 9973);
    return {
      padSeed: 1 + (seed % 5),
      pad2Seed: 1 + ((seed >> 3) % 5),
      pad2: [Math.cos(pad.phase * 2.1) * R * 1.25, Math.sin(pad.phase * 2.1) * R * 1.25],
      pad2Scale: R * (0.42 + rnd() * 0.2),
      drift: 0.045 + rnd() * 0.03,
      lean: (rnd() - 0.5) * 0.06,
    };
  }, [seed, R, pad.phase]);
  const st = useRef({ lift: 0, glow: 0.02, lastRipple: -10, x: anchor[0], z: anchor[1] });

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const s = st.current;
    const ph = pad.phase;
    // Hanyut pelan di sekitar jangkarnya, berputar sangat pelan.
    s.x = anchor[0] + Math.cos(t * look.drift + ph) * 0.28;
    s.z = anchor[1] + Math.sin(t * look.drift * 0.8 + ph * 1.3) * 0.2;
    g.position.set(s.x, Math.sin(t * 0.9 + ph) * 0.004, s.z);
    g.rotation.y = pad.tilt + t * 0.012;
    const k = 1 - Math.exp(-delta * 6);
    s.lift += ((hovered ? 1 : 0) - s.lift) * k;
    s.glow += ((hovered ? 0.35 : 0.02) - s.glow) * k;
    petals.emissiveIntensity = s.glow;
    if (flower.current) {
      flower.current.position.y = stemH + s.lift * 0.05;
      const sc = S * (1 + s.lift * 0.08);
      flower.current.scale.setScalar(sc);
    }
    // Label: penuh bila dekat atau diarahkan, memudar bila jauh.
    if (label.current) {
      const dist = state.camera.position.distanceTo(g.position);
      const near = 1 - ss(dist, big ? 13 : 8.5, big ? 19 : 12.5);
      const o = hideLabel ? 0 : Math.max(near, hovered ? 1 : 0);
      label.current.style.opacity = o.toFixed(3);
    }
  });

  const handleOver = (e) => {
    e.stopPropagation();
    const s = st.current;
    if (performance.now() / 1000 - s.lastRipple > 1.2) {
      addRipple(s.x, s.z, 0.6);
      s.lastRipple = performance.now() / 1000;
    }
    onHover(pad.id);
  };
  const handleClick = (e) => {
    e.stopPropagation();
    // Seret untuk melihat sekeliling jangan dianggap klik.
    if (e.delta > 6) return;
    addRipple(st.current.x, st.current.z, 1.1);
    onClick(pad);
  };

  return (
    <group ref={group} position={[anchor[0], 0, anchor[1]]}>
      <mesh geometry={lilyPadGeometry(look.padSeed)} material={sharedPadMaterial()} scale={[R, R, R]} receiveShadow castShadow />
      <mesh
        geometry={lilyPadGeometry(look.pad2Seed + 5)}
        material={sharedPadMaterial()}
        position={[look.pad2[0], 0.002, look.pad2[1]]}
        rotation={[0, pad.phase * 3, 0]}
        scale={[look.pad2Scale, look.pad2Scale, look.pad2Scale]}
        receiveShadow
      />
      <mesh geometry={stemGeometry(stemH, look.lean)} material={sharedStemMaterial()} />
      <group ref={flower} position={[look.lean, stemH, 0]} scale={S}>
        <mesh geometry={lotusFlowerGeometry(pad.bloomColor)} material={petals} castShadow />
      </group>
      {big && (
        <mesh
          geometry={lotusBudGeometry(pad.bloomColor)}
          material={petals}
          position={[R * 0.55, 0.16, -R * 0.35]}
          rotation={[0.12, 0, -0.1]}
          scale={1.2}
        />
      )}
      <mesh
        geometry={HIT_GEO}
        position={[0, 0.25, 0]}
        scale={[R * 1.3, 0.6, R * 1.3]}
        visible={false}
        onPointerOver={handleOver}
        onPointerOut={(e) => {
          e.stopPropagation();
          onOut(pad.id);
        }}
        onClick={handleClick}
      />
      <Html position={[0, stemH + (big ? 0.62 : 0.42), 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div
          ref={label}
          className="pointer-events-none select-none text-center whitespace-nowrap transition-transform duration-300"
          style={{ opacity: 0, transform: hovered ? 'translateY(-4px) scale(1.06)' : 'none', textShadow: '0 1px 6px rgba(20,14,8,0.85), 0 0 2px rgba(20,14,8,0.9)' }}
        >
          {big && <div className="text-[9px] uppercase tracking-[0.28em] text-amber-100/80 mb-0.5">Wish utama</div>}
          <div className="text-white/95 text-[12px] leading-tight" style={{ fontFamily: '"Fraunces Variable", serif', fontStyle: 'italic' }}>
            — {pad.name}
          </div>
          <div className="text-white/70 text-[10px] leading-tight mt-0.5 max-w-[180px] overflow-hidden text-ellipsis">
            {shortLabel(pad.message, big ? 6 : 4)}
          </div>
          {hovered && <div className="text-[9px] uppercase tracking-[0.22em] text-amber-100/85 mt-1">Klik untuk baca</div>}
        </div>
      </Html>
    </group>
  );
}

// -------------------------------------------------------------- hiasan
/** Kelompok daun teratai di tepi kolam, menjauhi dermaga, muara dan harapan. */
function decorPlacements(anchors, seed = 9) {
  const rng = makeRng(seed);
  const clusters = [2.55, 2.95, -2.35, -1.75, -1.15, -0.25, 0.55, 1.05, 2.1];
  const pads = [];
  const buds = [];
  const lilies = [];
  const ok = (x, z, r) => {
    if (pondDist(x, z) > -0.75) return false;
    if (Math.abs(x - DOCK.x) < DOCK.half + 0.5 && z > DOCK.zEnd - 0.6) return false;
    if (streamInfo(x, z).d < STREAM_HALF + 0.6) return false;
    return anchors.every(([ax, az]) => Math.hypot(ax - x, az - z) > 1.25 + r);
  };
  clusters.forEach((th, ci) => {
    const [cx, cz] = shorePoint(th, -1.4 - rng() * 1.3);
    const n = 5 + Math.floor(rng() * 6);
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const rr = Math.sqrt(rng()) * 1.5;
      const x = cx + Math.cos(a) * rr;
      const z = cz + Math.sin(a) * rr;
      const s = 0.22 + rng() * 0.3;
      if (!ok(x, z, s)) continue;
      pads.push({ x, z, s, ry: rng() * 6.28, seed: 1 + Math.floor(rng() * 5), y: 0.002 + (i % 4) * 0.0012 });
      const roll = rng();
      if (roll < 0.16) buds.push({ x: x + 0.05, z, h: 0.12 + rng() * 0.12, s: 0.8 + rng() * 0.4 });
      else if (roll < 0.34 && ci % 2 === 0) lilies.push({ x: x + 0.04, z: z - 0.03, s: 0.42 + rng() * 0.18, ry: rng() * 6.28 });
    }
  });
  // Beberapa daun tunggal yang hanyut di tengah.
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2;
    const r = 2 + rng() * 7;
    const x = POND_C.x + Math.cos(a) * r * 1.15;
    const z = POND_C.z + Math.sin(a) * r * 0.8;
    const s = 0.2 + rng() * 0.22;
    if (ok(x, z, s)) pads.push({ x, z, s, ry: rng() * 6.28, seed: 1 + Math.floor(rng() * 5), y: 0.002 });
  }
  return { pads, buds, lilies };
}

export function DecorLotus({ anchors }) {
  const data = useMemo(() => {
    const { pads, buds, lilies } = decorPlacements(anchors);
    const padGeo = merge(
      pads.map((p) => place(lilyPadGeometry(p.seed).clone(), { p: [p.x, p.y, p.z], r: [0, p.ry, 0], s: [p.s, p.s, p.s] })),
      KEEP,
    );
    const flowerParts = [];
    const stems = [];
    buds.forEach((b) => {
      flowerParts.push(place(lotusBudGeometry('#f19ab6').clone(), { p: [b.x, b.h, b.z], s: b.s }));
      stems.push(place(stemGeometry(b.h, 0).clone(), { p: [b.x, 0, b.z] }));
    });
    lilies.forEach((l) => {
      flowerParts.push(place(lotusFlowerGeometry('#f6e2ea', { white: true }).clone(), { p: [l.x, 0.01, l.z], r: [0, l.ry, 0], s: l.s }));
    });
    return {
      pads: padGeo,
      flowers: flowerParts.length ? merge(flowerParts, KEEP) : null,
      stems: stems.length ? merge(stems.map((g) => paint(g, '#5d7a37')), KEEP) : null,
    };
  }, [anchors]);
  useEffect(
    () => () => {
      data.pads.dispose();
      data.flowers?.dispose();
      data.stems?.dispose();
    },
    [data],
  );
  return (
    <group>
      <mesh geometry={data.pads} material={sharedPadMaterial()} receiveShadow />
      {data.flowers && <mesh geometry={data.flowers} material={sharedDecorPetalMaterial()} castShadow />}
      {data.stems && <mesh geometry={data.stems} material={sharedStemMaterial()} />}
    </group>
  );
}
