/**
 * Kehidupan di Telaga Harapan:
 * - Lentera kertas (tōrō nagashi) hanyut dari hulu, lewat bawah jembatan
 *   merah, menyeberangi telaga ke arah dedalu, lalu padam pelan dan
 *   tenggelam sedikit seperti kenangan yang dilepas. Menghindari teratai.
 * - Koi berenang di bawah permukaan dekat dermaga; sesekali naik
 *   menyapa dan meninggalkan riak.
 * - Capung yang melayang lalu melesat di atas ilalang dan dermaga.
 * - Serbuk keemasan di udara, berkilau saat membelakangi matahari.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from '../kit/rng';
import { merge, place, roundedBox } from '../kit/geometry';
import { paint, paintBy } from '../kit/paint';
import { townMaterial } from '../kit/materials';
import { softGlowTexture } from '../lorong/glow';
import { addRipple, NoReflect } from './Water';
import { SUN_DIR, WATER_Y, streamPoint } from './layout';

const KEEP = ['position', 'normal', 'color'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _e = new THREE.Euler();
const _c = new THREE.Color();
const _d = new THREE.Color();

// ------------------------------------------------------ lentera hanyut
const LANTERN_LIFE = 220;

function lanternCurve() {
  const pts = [13, 6.5, 1].map((t) => {
    const p = streamPoint(t);
    return V(p.x, 0, p.z);
  });
  pts.push(V(3.5, 0, -13.3), V(-1, 0, -13.6), V(-5.5, 0, -12.8), V(-8.6, 0, -10), V(-9.6, 0, -6.2), V(-9.0, 0, -3.2));
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
}

function lanternGeometries() {
  const wood = merge(
    [
      place(roundedBox(0.27, 0.03, 0.27, 0.006), { p: [0, 0.015, 0] }),
      ...[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz]) => place(roundedBox(0.018, 0.25, 0.018, 0.004), { p: [sx * 0.105, 0.155, sz * 0.105] })),
      place(roundedBox(0.24, 0.018, 0.24, 0.004), { p: [0, 0.285, 0] }),
    ].map((g) => paint(g, '#4a3524')),
    KEEP,
  );
  const paper = new THREE.BoxGeometry(0.2, 0.235, 0.2, 1, 3, 1);
  paper.translate(0, 0.155, 0);
  // Kertas sedikit lebih gelap di bawah (bayangan api), terang di tengah.
  paintBy(paper, (x, y) => _c.set('#fff1d6').lerp(_d.set('#e7c79a'), THREE.MathUtils.clamp((0.12 - y) * 6, 0, 1)));
  return { wood, paper };
}

/** Kertas berpendar: pendar ikut warna verteks × warna instance (padam = gelap). */
function paperMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#8f8270', emissive: '#ffb45c', emissiveIntensity: 1.7, roughness: 0.9 });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      'vec3 totalEmissiveRadiance = emissive;',
      'vec3 totalEmissiveRadiance = emissive * vColor.rgb;',
    );
  };
  m.customProgramCacheKey = () => 'telaga-lantern-paper';
  return m;
}

function DriftingLanterns({ count, anchors }) {
  const curve = useMemo(() => lanternCurve(), []);
  const geos = useMemo(() => lanternGeometries(), []);
  const mats = useMemo(
    () => ({
      wood: townMaterial('#ffffff', { vertexColors: true, roughness: 0.85, amp: 0.15, dirt: 0.3 }),
      paper: paperMaterial(),
    }),
    [],
  );
  const meshes = useMemo(() => {
    const wood = new THREE.InstancedMesh(geos.wood, mats.wood, count);
    const paper = new THREE.InstancedMesh(geos.paper, mats.paper, count);
    const glow = new THREE.Color();
    for (let i = 0; i < count; i++) paper.setColorAt(i, glow.set('#ffffff'));
    wood.frustumCulled = false;
    paper.frustumCulled = false;
    wood.userData.noCast = true;
    return { wood, paper };
  }, [geos, mats, count]);
  useEffect(
    () => () => {
      meshes.wood.dispose();
      meshes.paper.dispose();
      geos.wood.dispose();
      geos.paper.dispose();
      mats.wood.dispose();
      mats.paper.dispose();
    },
    [meshes, geos, mats],
  );
  const lanes = useMemo(() => {
    const rng = makeRng(17);
    return Array.from({ length: count }, (_, i) => ({ offset: (i / count) * LANTERN_LIFE, lane: (rng() - 0.5) * 1.2, spin: rng() * 6.28, bob: rng() * 6.28 }));
  }, [count]);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), tan: new THREE.Vector3(), col: new THREE.Color() }), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    lanes.forEach((ln, i) => {
      const u = ((t + ln.offset) % LANTERN_LIFE) / LANTERN_LIFE;
      curve.getPointAt(u, tmp.p);
      curve.getTangentAt(u, tmp.tan);
      // Bergeser ke samping lajur masing-masing, lalu menjauhi teratai.
      let x = tmp.p.x - tmp.tan.z * ln.lane;
      let z = tmp.p.z + tmp.tan.x * ln.lane;
      for (let k = 0; k < anchors.length; k++) {
        const [ax, az] = anchors[k];
        const min = k === 0 ? 1.7 : 1.25;
        const dx = x - ax;
        const dz = z - az;
        const d = Math.hypot(dx, dz);
        if (d < min && d > 1e-4) {
          x = ax + (dx / d) * min;
          z = az + (dz / d) * min;
        }
      }
      // Padam pelan di ujung perjalanan, sedikit tenggelam.
      const fadeIn = THREE.MathUtils.smoothstep(u, 0, 0.04);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(u, 0.86, 0.98);
      const sink = THREE.MathUtils.smoothstep(u, 0.9, 1) * 0.2;
      _p.set(x, WATER_Y - 0.012 - sink + Math.sin(t * 1.1 + ln.bob) * 0.008, z);
      _e.set(Math.sin(t * 0.9 + ln.bob) * 0.04, ln.spin + t * 0.05, Math.cos(t * 0.8 + ln.bob) * 0.04);
      _q.setFromEuler(_e);
      _s.setScalar(u > 0.995 ? 0.0001 : 1);
      _m.compose(_p, _q, _s);
      meshes.wood.setMatrixAt(i, _m);
      meshes.paper.setMatrixAt(i, _m);
      // Nyala: berkedip sangat halus, meredup saat padam.
      const flick = 0.92 + 0.08 * Math.sin(t * 7.3 + ln.bob * 3) * Math.sin(t * 3.1 + ln.spin);
      const k = Math.max(0.05, fadeIn * fadeOut) * flick;
      meshes.paper.setColorAt(i, tmp.col.setRGB(0.35 + 0.65 * k, 0.32 + 0.68 * k, 0.3 + 0.7 * k));
    });
    meshes.wood.instanceMatrix.needsUpdate = true;
    meshes.paper.instanceMatrix.needsUpdate = true;
    if (meshes.paper.instanceColor) meshes.paper.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <primitive object={meshes.wood} />
      <primitive object={meshes.paper} />
    </group>
  );
}

// ------------------------------------------------------------------ koi
function koiGeometry(pattern, seed) {
  const rng = makeRng(seed);
  const profile = [];
  const L = 0.46;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    // Kepala tumpul di depan (+x), meramping ke pangkal ekor.
    const r = 0.075 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)), 0.8) * (1 - 0.55 * t);
    profile.push(new THREE.Vector2(Math.max(0.004, r), (0.5 - t) * L));
  }
  const body = new THREE.LatheGeometry(profile, 12);
  body.rotateZ(-Math.PI / 2);
  body.scale(1, 0.82, 0.62);
  const tail = new THREE.BufferGeometry();
  tail.setAttribute('position', new THREE.Float32BufferAttribute([-0.2, 0, 0, -0.36, 0.08, 0, -0.33, 0, 0, -0.36, -0.08, 0], 3));
  tail.setIndex([0, 1, 2, 0, 2, 3]);
  tail.computeVertexNormals();
  const dorsal = new THREE.BufferGeometry();
  dorsal.setAttribute('position', new THREE.Float32BufferAttribute([0.08, 0.05, 0, -0.1, 0.05, 0, -0.04, 0.095, 0], 3));
  dorsal.setIndex([0, 1, 2]);
  dorsal.computeVertexNormals();
  const fins = [tail, dorsal];
  for (const sz of [-1, 1]) {
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute([0.1, -0.02, sz * 0.035, 0.05, -0.03, sz * 0.1, 0.03, -0.025, sz * 0.04], 3));
    f.setIndex([0, 1, 2]);
    f.computeVertexNormals();
    fins.push(f);
  }
  const ph = rng() * 10;
  paintBy(body, (x, y, z) => {
    const n = Math.sin(x * 38 + ph) * Math.sin(z * 30 + y * 22 + ph * 0.7) + Math.sin(x * 17 - ph);
    if (pattern === 'ogon') return _c.set('#e0a63c').lerp(_d.set('#f2cc6a'), 0.5 + 0.4 * Math.sin(x * 20));
    if (pattern === 'orange') return _c.set('#e5672a').lerp(_d.set('#f08a3c'), y > 0 ? 0.2 : 0.6);
    _c.set('#f3efe6');
    if (n > 0.35 && y > -0.02) _c.set('#d8432a');
    if (pattern === 'showa' && n < -0.6) _c.set('#1d1a1a');
    if (y < -0.035) _c.set('#f6f1e8');
    return _c;
  });
  fins.forEach((f) => paint(f, pattern === 'ogon' ? '#f0c66a' : '#f2e6d8'));
  return merge([body, ...fins], KEEP);
}

function koiMaterial() {
  const m = townMaterial('#ffffff', { vertexColors: true, roughness: 0.35, side: THREE.DoubleSide, amp: 0.04, dirt: 0.04 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uKoiTime = KOI_TIME;
    shader.vertexShader = `uniform float uKoiTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
	{
		float back = clamp( ( 0.18 - position.x ) / 0.55, 0.0, 1.0 );
		float ph = 0.0;
		#ifdef USE_INSTANCING
			ph = instanceMatrix[ 3 ].x * 2.3 + instanceMatrix[ 3 ].z * 1.7;
		#endif
		transformed.z += sin( uKoiTime * 6.0 + ph - position.x * 9.0 ) * 0.045 * back * back;
	}`,
    );
  };
  m.customProgramCacheKey = () => 'telaga-koi';
  return m;
}
const KOI_TIME = { value: 0 };

const KOI = [
  { pattern: 'kohaku', c: [0.4, -3.4], r: [1.6, 1.0], w: 0.16, y: -0.3 },
  { pattern: 'showa', c: [-1.2, -4.6], r: [1.3, 1.6], w: -0.13, y: -0.38 },
  { pattern: 'ogon', c: [1.9, -5.2], r: [1.8, 1.2], w: 0.11, y: -0.42 },
  { pattern: 'orange', c: [-0.3, -2.6], r: [1.1, 0.8], w: -0.19, y: -0.26 },
  { pattern: 'kohaku', c: [2.6, -3.0], r: [1.0, 1.4], w: 0.14, y: -0.34 },
];

function Koi({ count }) {
  const list = KOI.slice(0, count);
  const data = useMemo(() => {
    const material = koiMaterial();
    const meshes = list.map((k, i) => {
      const mesh = new THREE.InstancedMesh(koiGeometry(k.pattern, 11 + i * 7), material, 1);
      mesh.frustumCulled = false;
      mesh.userData.noCast = true;
      return mesh;
    });
    return { material, meshes };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  useEffect(
    () => () => {
      data.meshes.forEach((m) => {
        m.geometry.dispose();
        m.dispose();
      });
      data.material.dispose();
    },
    [data],
  );
  const rise = useRef({ next: 8, who: 0, start: -100 });
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    KOI_TIME.value += Math.min(delta, 0.1);
    const r = rise.current;
    if (t > r.next) {
      r.who = Math.floor(Math.random() * list.length);
      r.start = t;
      r.next = t + 14 + Math.random() * 16;
    }
    list.forEach((k, i) => {
      const a = t * k.w + i * 1.7;
      const x = k.c[0] + Math.cos(a) * k.r[0];
      const z = k.c[1] + Math.sin(a * 1.0) * k.r[1];
      // Arah hadap = turunan lintasan.
      const dx = -Math.sin(a) * k.r[0] * k.w;
      const dz = Math.cos(a) * k.r[1] * k.w;
      let y = k.y + Math.sin(t * 0.4 + i) * 0.04;
      if (i === r.who) {
        const e = (t - r.start) / 4;
        if (e > 0 && e < 1) {
          const up = Math.sin(e * Math.PI);
          y = THREE.MathUtils.lerp(y, -0.06, up);
          if (Math.abs(e - 0.5) < 0.012) addRipple(x, z, 0.8);
        }
      }
      _e.set(0, Math.atan2(-dz, dx), 0);
      _q.setFromEuler(_e);
      _m.compose(_p.set(x, y, z), _q, _s.setScalar(1));
      data.meshes[i].setMatrixAt(0, _m);
      data.meshes[i].instanceMatrix.needsUpdate = true;
    });
  });
  return (
    <group>
      {data.meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
}

// --------------------------------------------------------------- capung
function dragonflyGeometry() {
  const body = paint(place(new THREE.CylinderGeometry(0.004, 0.0025, 0.07, 6), { r: [0, 0, Math.PI / 2] }), '#1f6f77');
  const head = paint(place(new THREE.SphereGeometry(0.007, 8, 6), { p: [0.037, 0, 0] }), '#2a8a8f');
  const wings = [];
  for (const [x, len] of [
    [0.02, 0.05],
    [0.008, 0.046],
  ]) {
    for (const sz of [-1, 1]) {
      const w = new THREE.PlaneGeometry(0.014, len);
      w.rotateX(-Math.PI / 2);
      w.translate(x, 0.003, (sz * len) / 2);
      wings.push(paint(w, '#e8f0f2'));
    }
  }
  return { body: merge([body, head], KEEP), wings: merge(wings, KEEP) };
}

const FLY_ZONES = [
  { c: [-2.2, 1.6], r: 1.6 },
  { c: [2.4, 0.6], r: 1.4 },
  { c: [-8.6, -12.2], r: 2.2 },
];

function Dragonflies() {
  const geos = useMemo(() => dragonflyGeometry(), []);
  const mats = useMemo(
    () => ({
      body: townMaterial('#ffffff', { vertexColors: true, roughness: 0.3, metalness: 0.5, amp: 0.02, dirt: 0 }),
      wings: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, roughness: 0.2 }),
    }),
    [],
  );
  useEffect(
    () => () => {
      geos.body.dispose();
      geos.wings.dispose();
      mats.body.dispose();
      mats.wings.dispose();
    },
    [geos, mats],
  );
  const refs = useRef([]);
  const st = useMemo(() => FLY_ZONES.map((z) => ({ p: V(z.c[0], 0.6, z.c[1]), from: V(z.c[0], 0.6, z.c[1]), to: V(z.c[0], 0.6, z.c[1]), t0: 0, dur: 0.01, hold: 1 + Math.random() * 2 })), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    st.forEach((s, i) => {
      const g = refs.current[i];
      if (!g) return;
      const zone = FLY_ZONES[i];
      const u = (t - s.t0) / s.dur;
      if (u >= 1 && t - s.t0 > s.dur + s.hold) {
        // Melesat ke titik baru di zonanya.
        s.from.copy(s.p);
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * zone.r;
        s.to.set(zone.c[0] + Math.cos(a) * r, 0.35 + Math.random() * 0.6, zone.c[1] + Math.sin(a) * r);
        s.t0 = t;
        s.dur = 0.25 + Math.random() * 0.35;
        s.hold = 0.8 + Math.random() * 2.4;
      }
      const e = THREE.MathUtils.smootherstep(Math.min(1, (t - s.t0) / s.dur), 0, 1);
      s.p.lerpVectors(s.from, s.to, e);
      g.position.set(s.p.x + Math.sin(t * 9 + i) * 0.006, s.p.y + Math.sin(t * 7.3 + i * 2) * 0.008, s.p.z);
      const dir = Math.atan2(-(s.to.z - s.from.z), s.to.x - s.from.x);
      g.rotation.set(0, dir, Math.sin(t * 3 + i) * 0.05);
      g.children[1].rotation.x = Math.sin(t * 90 + i) * 0.35;
    });
  });
  return (
    <group>
      {FLY_ZONES.map((z, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)}>
          <mesh geometry={geos.body} material={mats.body} />
          <mesh geometry={geos.wings} material={mats.wings} />
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------- serbuk emas
const MOTE_VERT = /* glsl */ `
uniform float uTime;
uniform vec3 uCam;
uniform vec3 uSunDir;
uniform float uPx;
attribute float aSeed;
varying float vA;
void main() {
	// Kotak 18 m yang selalu membungkus kamera (dililit modulo).
	vec3 p = position + vec3( sin( uTime * 0.07 + aSeed * 6.0 ), sin( uTime * 0.05 + aSeed * 9.0 ) * 0.5, cos( uTime * 0.06 + aSeed * 4.0 ) ) * 1.4;
	vec3 rel = mod( p - uCam + 9.0, 18.0 ) - 9.0;
	rel.y = 0.3 + mod( p.y, 3.4 ) - uCam.y;
	vec3 wp = uCam + rel;
	vec4 mv = viewMatrix * vec4( wp, 1.0 );
	gl_Position = projectionMatrix * mv;
	float d = length( rel );
	float back = pow( max( dot( normalize( rel ), uSunDir ), 0.0 ), 6.0 );
	vA = ( 0.18 + 1.6 * back ) * smoothstep( 9.0, 4.0, d ) * smoothstep( 0.4, 1.4, d ) * ( 0.6 + 0.4 * sin( uTime * 1.3 + aSeed * 30.0 ) );
	gl_PointSize = uPx * ( 0.6 + aSeed * 0.8 ) / max( 0.5, - mv.z );
}
`;
const MOTE_FRAG = /* glsl */ `
uniform sampler2D uMap;
varying float vA;
void main() {
	float a = texture2D( uMap, gl_PointCoord ).a * vA;
	if ( a < 0.01 ) discard;
	gl_FragColor = vec4( vec3( 1.0, 0.86, 0.6 ) * a, a );
}
`;

function GoldenMotes({ count }) {
  const geo = useMemo(() => {
    const rng = makeRng(23);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = rng() * 18;
      pos[i * 3 + 1] = rng() * 3.4;
      pos[i * 3 + 2] = rng() * 18;
      seed[i] = rng();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    return g;
  }, [count]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uCam: { value: new THREE.Vector3() },
          uSunDir: { value: SUN_DIR.clone() },
          uPx: { value: 60 },
          uMap: { value: softGlowTexture() },
        },
        vertexShader: MOTE_VERT,
        fragmentShader: MOTE_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame((state, delta) => {
    mat.uniforms.uTime.value += Math.min(delta, 0.1);
    mat.uniforms.uCam.value.copy(state.camera.position);
    mat.uniforms.uPx.value = 40 * state.gl.getPixelRatio() * (state.size.height / 800);
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

export default function TelagaLife({ isMobile, anchors }) {
  return (
    <group>
      <DriftingLanterns count={isMobile ? 5 : 7} anchors={anchors} />
      <Koi count={isMobile ? 3 : 5} />
      {!isMobile && <Dragonflies />}
      <NoReflect>
        <GoldenMotes count={isMobile ? 90 : 200} />
      </NoReflect>
    </group>
  );
}
