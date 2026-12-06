/**
 * Kehidupan di halaman Menara Jam:
 * - Kelopak aprikot gugur dari tajuk, melayang terbawa angin dari barat
 *   laut sambil berputar, lalu muncul lagi di pohon lain.
 * - Burung layang-layang berputar tinggi di sekeliling menara saat senja.
 * - Kunang-kunang di tepi rumpun bambu dan dekat tsukubai, berkedip pelan.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from '../kit/rng';
import { APRICOTS, BAMBOO, TSUKUBAI, groundY, standY } from './layout';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const PETAL_TINTS = ['#f3c6c0', '#f7dcd3', '#ecb2ab', '#f9e9e2', '#f0bfb6'];
const WIND = new THREE.Vector2(0.42, 0.3);

// ---------------------------------------------------------------- kelopak
function spawnPetal(p, rng, warm) {
  const t = APRICOTS[Math.floor(rng() * APRICOTS.length)];
  const a = rng() * Math.PI * 2;
  const r = Math.sqrt(rng()) * t.h * 0.42;
  p.x = t.x + Math.cos(a) * r;
  p.z = t.z + Math.sin(a) * r;
  p.y = groundY(t.x, t.z) + t.h * (0.55 + rng() * 0.4);
  // Saat mulai, sebar di sepanjang lintasan supaya tidak jatuh serempak.
  if (warm) {
    const k = rng();
    p.y -= k * (p.y - 0.2);
    p.x += WIND.x * k * 8;
    p.z += WIND.y * k * 8;
  }
  p.fall = 0.28 + rng() * 0.22;
  p.phase = rng() * 6.28;
  p.spin = 1.5 + rng() * 2.5;
  p.rest = 0;
}

function Petals({ count }) {
  const rng = useMemo(() => makeRng(17), []);
  const petals = useMemo(
    () =>
      Array.from({ length: count }, () => {
        const p = {};
        spawnPetal(p, rng, true);
        return p;
      }),
    [count, rng],
  );
  const mesh = useMemo(() => {
    const g = new THREE.CircleGeometry(0.026, 5);
    g.scale(1, 0.68, 1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide });
    const m = new THREE.InstancedMesh(g, mat, count);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) m.setColorAt(i, c.set(PETAL_TINTS[i % PETAL_TINTS.length]));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.userData.noShadow = true;
    return m;
  }, [count]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
    [mesh],
  );
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      // standY: kelopak yang jatuh di platform batu berhenti di lantainya.
      const ground = standY(p.x, p.z) + 0.02;
      if (p.y <= ground) {
        // Tergeletak sebentar, lalu kembali ke pohon.
        p.rest += dt;
        if (p.rest > 4) spawnPetal(p, rng, false);
      } else {
        const gust = 0.6 + 0.4 * Math.sin(t * 0.35 + p.phase * 0.3);
        p.x += (WIND.x * gust + Math.sin(t * 1.3 + p.phase) * 0.18) * dt;
        p.z += (WIND.y * gust + Math.cos(t * 1.1 + p.phase) * 0.15) * dt;
        p.y -= p.fall * (0.8 + 0.4 * Math.sin(t * 2.1 + p.phase)) * dt;
        if (p.y < ground) p.y = ground;
      }
      const flat = p.y <= ground + 0.001;
      _e.set(flat ? -Math.PI / 2 : t * p.spin + p.phase, flat ? 0 : t * p.spin * 0.7, p.phase);
      _q.setFromEuler(_e);
      _m.compose(_p.set(p.x, p.y, p.z), _q, _s.set(1, 1, 1));
      mesh.setMatrixAt(i, _m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

// ----------------------------------------------------------------- burung
const BIRDS = [
  { r: 11, y: 17.5, w: 0.32, phase: 0.0, tilt: 0.18 },
  { r: 13.5, y: 19.0, w: 0.27, phase: 2.1, tilt: 0.14 },
  { r: 9.5, y: 16.0, w: 0.36, phase: 4.0, tilt: 0.22 },
  { r: 15, y: 21.0, w: 0.24, phase: 1.2, tilt: 0.12 },
  { r: 12.5, y: 18.2, w: -0.3, phase: 3.3, tilt: -0.16 },
];

function Birds() {
  const geo = useMemo(() => {
    const body = new THREE.ConeGeometry(0.06, 0.38, 5);
    body.rotateX(Math.PI / 2);
    const wing = new THREE.BufferGeometry();
    // Sayap layang-layang: segitiga panjang meruncing ke belakang.
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.06, 0.46, 0, 0.12, 0, 0, 0.1], 3));
    wing.computeVertexNormals();
    return { body, wing };
  }, []);
  useEffect(
    () => () => {
      geo.body.dispose();
      geo.wing.dispose();
    },
    [geo],
  );
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2b2522', roughness: 0.8, side: THREE.DoubleSide }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const refs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    BIRDS.forEach((b, i) => {
      const g = refs.current[i];
      if (!g) return;
      const a = t * b.w + b.phase;
      const wob = Math.sin(t * 0.7 + b.phase) * 1.2;
      g.position.set(Math.cos(a) * (b.r + wob), b.y + Math.sin(t * 0.5 + b.phase) * 0.8, Math.sin(a) * (b.r + wob));
      // Menghadap arah terbang (garis singgung lingkaran), miring ke dalam.
      g.rotation.set(0, -a + (b.w > 0 ? 0 : Math.PI), b.tilt);
      const flap = Math.sin(t * 9 + b.phase * 3);
      const glide = Math.sin(t * 0.9 + b.phase) > 0.4 ? 0.15 : 1;
      g.children[1].rotation.z = flap * 0.6 * glide + 0.1;
      g.children[2].rotation.z = -(flap * 0.6 * glide + 0.1);
    });
  });
  return (
    <group userData={{ noShadow: true }}>
      {BIRDS.map((b, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <mesh geometry={geo.body} material={mat} userData={{ noShadow: true }} />
          <mesh geometry={geo.wing} material={mat} userData={{ noShadow: true }} />
          <mesh geometry={geo.wing} material={mat} scale={[-1, 1, 1]} userData={{ noShadow: true }} />
        </group>
      ))}
    </group>
  );
}

// ----------------------------------------------------------- kunang-kunang
const FLY_VERT = /* glsl */ `
uniform float uTime;
attribute float aPhase;
varying float vGlow;
void main() {
	vec3 p = position;
	p.x += sin( uTime * 0.37 + aPhase * 5.1 ) * 0.35;
	p.y += sin( uTime * 0.53 + aPhase * 3.7 ) * 0.22;
	p.z += cos( uTime * 0.31 + aPhase * 4.3 ) * 0.35;
	vec4 mv = modelViewMatrix * vec4( p, 1.0 );
	float blink = 0.5 + 0.5 * sin( uTime * ( 0.9 + fract( aPhase * 7.0 ) * 0.8 ) + aPhase * 20.0 );
	vGlow = smoothstep( 0.35, 1.0, blink );
	gl_PointSize = min( 0.11 * 900.0 / -mv.z, 14.0 );
	gl_Position = projectionMatrix * mv;
}
`;
const FLY_FRAG = /* glsl */ `
varying float vGlow;
void main() {
	float d = length( gl_PointCoord - 0.5 );
	float a = smoothstep( 0.5, 0.0, d );
	gl_FragColor = vec4( vec3( 1.0, 0.86, 0.45 ) * ( 0.6 + 1.4 * a ), a * vGlow );
}
`;

function Fireflies({ count }) {
  const { geometry, material } = useMemo(() => {
    const rng = makeRng(44);
    const pos = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      let x;
      let z;
      if (i % 3 === 0) {
        x = TSUKUBAI.x + (rng() - 0.5) * 3;
        z = TSUKUBAI.z + (rng() - 0.5) * 3;
      } else {
        // Tepi timur rumpun bambu (sisi yang menghadap halaman).
        const u = rng() * 2 - 1;
        x = BAMBOO.x + BAMBOO.rx * (0.7 + rng() * 0.6);
        z = BAMBOO.z + u * BAMBOO.rz * 0.9;
      }
      pos.set([x, groundY(x, z) + 0.3 + rng() * 1.6, z], i * 3);
      phase[i] = rng();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: FLY_VERT,
      fragmentShader: FLY_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry: g, material: m };
  }, [count]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame((_, delta) => {
    material.uniforms.uTime.value += Math.min(delta, 0.05);
  });
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export default function MenaraLife({ isMobile }) {
  return (
    <group>
      <Petals count={isMobile ? 60 : 140} />
      <Birds />
      <Fireflies count={isMobile ? 18 : 36} />
    </group>
  );
}
