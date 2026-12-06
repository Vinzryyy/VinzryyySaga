/**
 * Suasana Lorong Pohon: kunang-kunang (titik bercahaya yang berkedip
 * sendiri-sendiri, padam serempak sesekali, dan menyingkir saat
 * didekati), kabut tipis yang mengikuti permukaan tanah (tidak lagi
 * cakram sprite), dan bisikan kenangan lama yang muncul samar di tepi
 * jalan dengan ukuran huruf tetap.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { makeRng } from '../kit/rng';
import { getFireflyBlackout } from '../r1/utils';
import { MEMORY_FRAGMENTS } from '../r1/atmosphere';
import { PATH_HALF, groundY, pathX } from './layout';

const ss = THREE.MathUtils.smoothstep;

// ------------------------------------------------------------ kunang-kunang
const FIREFLY_VERT = /* glsl */ `
uniform float uTime;
uniform float uBlackout;
uniform float uScale;
attribute vec4 aSeed;
varying float vGlow;
varying float vFade;
void main() {
  float t = uTime;
  vec3 p = position;
  // Melayang pelan di lintasan lissajous milik sendiri.
  p.x += sin(t * (0.21 + aSeed.x * 0.2) + aSeed.y * 6.28) * 0.9;
  p.y += sin(t * (0.33 + aSeed.z * 0.25) + aSeed.x * 6.28) * 0.35;
  p.z += cos(t * (0.17 + aSeed.y * 0.2) + aSeed.z * 6.28) * 0.9;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  // Menyingkir dari kamera (orang yang lewat).
  vec3 away = wp.xyz - cameraPosition;
  float d = length(away);
  wp.xyz += normalize(away + vec3(0.0, 0.001, 0.0)) * max(0.0, 2.4 - d) * 0.9;
  vec4 mv = viewMatrix * wp;
  gl_Position = projectionMatrix * mv;
  // Kedip: nyala lembut beberapa detik sekali, tiap kunang punya irama sendiri.
  float ph = fract(t * (0.08 + aSeed.w * 0.07) + aSeed.y);
  float blink = smoothstep(0.0, 0.08, ph) * (1.0 - smoothstep(0.18, 0.42, ph));
  vGlow = (0.12 + blink * 0.88) * (1.0 - uBlackout);
  float dist = -mv.z;
  vFade = 1.0 - smoothstep(16.0, 34.0, dist);
  gl_PointSize = uScale * (0.9 + blink * 0.6) / max(dist, 0.5);
}
`;

const FIREFLY_FRAG = /* glsl */ `
varying float vGlow;
varying float vFade;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c) * 2.0;
  float core = exp(-r * r * 18.0);
  float halo = exp(-r * r * 3.2) * 0.35;
  float a = (core + halo) * vGlow * vFade;
  if (a < 0.003) discard;
  vec3 col = mix(vec3(0.75, 0.95, 0.45), vec3(1.0, 0.97, 0.7), core);
  // Blending aditif mengalikan rgb dengan alpha sendiri.
  gl_FragColor = vec4(col * 2.2, a);
  #include <colorspace_fragment>
}
`;

function Fireflies({ count }) {
  const geo = useMemo(() => {
    const rng = makeRng(77);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      // Lebih banyak di padang dan di tepi jalan, sedikit di terowongan.
      const z = 3 - Math.pow(rng(), 0.9) * 33;
      const side = rng() < 0.5 ? -1 : 1;
      const x = pathX(z) + side * (PATH_HALF + 0.3 + Math.pow(rng(), 1.4) * 5.5);
      pos[i * 3] = x;
      pos[i * 3 + 1] = groundY(x, z) + 0.35 + Math.pow(rng(), 1.6) * 2.2;
      pos[i * 3 + 2] = z;
      seed[i * 4] = rng();
      seed[i * 4 + 1] = rng();
      seed[i * 4 + 2] = rng();
      seed[i * 4 + 3] = rng();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, -14), 40);
    return g;
  }, [count]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uBlackout: { value: 0 }, uScale: { value: 150 } },
        vertexShader: FIREFLY_VERT,
        fragmentShader: FIREFLY_FRAG,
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
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    mat.uniforms.uTime.value = t;
    mat.uniforms.uBlackout.value = getFireflyBlackout(t);
    // Ukuran titik mengikuti tinggi kanvas (px), supaya sama di semua layar.
    mat.uniforms.uScale.value = state.size.height * state.viewport.dpr * 0.075;
  });
  return <points geometry={geo} material={mat} renderOrder={3} frustumCulled={false} />;
}

// ------------------------------------------------------------------- kabut
const MIST_VERT = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const MIST_FRAG = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
void main() {
  vec2 p = vWorld.xz * 0.16 + vec2(uTime * 0.018, uTime * 0.011);
  float n = fbm(p + fbm(p * 0.7 - uTime * 0.01) * 0.8);
  float a = smoothstep(0.42, 0.78, n) * uOpacity;
  float d = distance(vWorld, cameraPosition);
  // Tipis di dekat mata (tidak jadi lembaran), hilang di kejauhan ke kabut.
  a *= smoothstep(1.2, 5.5, d);
  float fogK = smoothstep(uFogNear, uFogFar, d);
  vec3 col = mix(uColor, uFogColor, fogK);
  a *= 1.0 - fogK * 0.6;
  if (a < 0.002) discard;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}
`;

function mistGeometry(offset, isMobile) {
  const g = new THREE.PlaneGeometry(30, 50, isMobile ? 30 : 48, isMobile ? 50 : 80);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, -15);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, groundY(pos.getX(i), pos.getZ(i)) + offset);
  }
  g.computeBoundingSphere();
  return g;
}

function GroundMist({ isMobile, fog }) {
  const layers = useMemo(
    () =>
      [
        { offset: 0.22, opacity: 0.16 },
        { offset: 0.6, opacity: 0.09 },
      ].map((l) => ({ ...l, geo: mistGeometry(l.offset, isMobile) })),
    [isMobile],
  );
  const mats = useMemo(
    () =>
      layers.map(
        (l, i) =>
          new THREE.ShaderMaterial({
            uniforms: {
              uTime: { value: i * 37 },
              uOpacity: { value: l.opacity },
              uColor: { value: new THREE.Color('#8693bd') },
              uFogColor: { value: new THREE.Color(fog.color) },
              uFogNear: { value: fog.near },
              uFogFar: { value: fog.far },
            },
            vertexShader: MIST_VERT,
            fragmentShader: MIST_FRAG,
            transparent: true,
            depthWrite: false,
          }),
      ),
    [layers, fog.color, fog.near, fog.far],
  );
  useEffect(
    () => () => {
      layers.forEach((l) => l.geo.dispose());
      mats.forEach((m) => m.dispose());
    },
    [layers, mats],
  );
  useFrame((_, delta) => {
    mats.forEach((m) => {
      m.uniforms.uTime.value += delta;
    });
  });
  return layers.map((l, i) => <mesh key={i} geometry={l.geo} material={mats[i]} renderOrder={1} userData={{ noShadow: true }} />);
}

// ------------------------------------------------------- bisikan kenangan
function Whisper({ pos, text, phase, period }) {
  const ref = useRef();
  const p = useMemo(() => new THREE.Vector3(...pos), [pos]);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const u = (t / period + phase) % 1;
    let pulse = 0;
    if (u < 0.12) pulse = u / 0.12;
    else if (u < 0.38) pulse = 1 - (u - 0.12) / 0.26;
    const d = state.camera.position.distanceTo(p);
    const near = ss(d, 1.6, 3.2) * (1 - ss(d, 13, 20));
    ref.current.style.opacity = String(pulse * near * 0.62);
  });
  return (
    <Html position={pos} center occlude={false} zIndexRange={[15, 0]} style={{ pointerEvents: 'none' }}>
      <div
        ref={ref}
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
          fontSize: '12px',
          color: '#fff6e4',
          whiteSpace: 'nowrap',
          opacity: 0,
          textShadow: '0 0 8px rgba(255, 200, 110, 0.45), 0 0 2px rgba(0,0,0,0.6)',
          letterSpacing: '0.5px',
        }}
      >
        {text}
      </div>
    </Html>
  );
}

function MemoryWhispers({ isMobile }) {
  const list = useMemo(() => {
    const src = isMobile ? MEMORY_FRAGMENTS.slice(0, 5) : MEMORY_FRAGMENTS;
    // Posisi lama, ditempatkan di bibir jalan baru setinggi lutut.
    return src.map((f) => {
      const z = f.pos[2];
      const side = Math.sign(f.pos[0]) || 1;
      const x = pathX(z) + side * (PATH_HALF + 0.55 + Math.abs(f.pos[0]) * 0.25);
      return { ...f, pos: [x, groundY(x, z) + 0.8, z] };
    });
  }, [isMobile]);
  return list.map((f, i) => <Whisper key={i} {...f} />);
}

export default function LorongAtmosphere({ isMobile, fog }) {
  return (
    <>
      <Fireflies count={isMobile ? 34 : 80} />
      <GroundMist isMobile={isMobile} fog={fog} />
      <MemoryWhispers isMobile={isMobile} />
    </>
  );
}
