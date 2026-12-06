/**
 * Langit Lorong Pohon: kubah senja (gradien biru tua, sisa jingga di
 * ujung jalan), bintang prosedural yang berkelip, Bima Sakti tipis,
 * bulan bermuka maria dengan halo lembut, bintang terang penanda, dan
 * bintang jatuh sesekali.
 *
 * Semua ada di <FollowCamera>: grup yang ikut posisi kamera tiap frame,
 * jadi langit tak berhingga jauhnya (tanpa paralaks saat berjalan) dan
 * tidak pernah tampil sebagai cakram besar di dekat kamera.
 */
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ANCHOR_STARS, MOON_DIR, skyDir } from './layout';
import { starTexture } from './glow';

export const SKY_COLORS = {
  zenith: '#050918',
  upper: '#0d1634',
  horizon: '#24305a',
  warm: '#b9734f',
  fog: '#1d2546',
};

const NOISE_GLSL = /* glsl */ `
float lpHash13( vec3 p ) {
	p = fract( p * 0.1031 );
	p += dot( p, p.zyx + 31.32 );
	return fract( ( p.x + p.y ) * p.z );
}
vec3 lpHash33( vec3 p ) {
	p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
	p += dot( p, p.yxz + 33.33 );
	return fract( ( p.xxy + p.yxx ) * p.zyx );
}
float lpNoise( vec3 p ) {
	vec3 i = floor( p );
	vec3 f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	float a = lpHash13( i );
	float b = lpHash13( i + vec3( 1.0, 0.0, 0.0 ) );
	float c = lpHash13( i + vec3( 0.0, 1.0, 0.0 ) );
	float d = lpHash13( i + vec3( 1.0, 1.0, 0.0 ) );
	float e = lpHash13( i + vec3( 0.0, 0.0, 1.0 ) );
	float g = lpHash13( i + vec3( 1.0, 0.0, 1.0 ) );
	float h = lpHash13( i + vec3( 0.0, 1.0, 1.0 ) );
	float k = lpHash13( i + vec3( 1.0, 1.0, 1.0 ) );
	return mix( mix( mix( a, b, f.x ), mix( c, d, f.x ), f.y ), mix( mix( e, g, f.x ), mix( h, k, f.x ), f.y ), f.z );
}
float lpFbm( vec3 p ) {
	float v = 0.0;
	float a = 0.5;
	for ( int i = 0; i < 4; i ++ ) {
		v += a * lpNoise( p );
		p = p * 2.03 + 11.7;
		a *= 0.5;
	}
	return v;
}
`;

const DOME_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
	vDir = position;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`;

const DOME_FRAG = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uUpper;
uniform vec3 uHorizon;
uniform vec3 uWarm;
uniform vec3 uFog;
uniform vec3 uMoonDir;
uniform vec3 uMilky;
uniform float uTime;
uniform float uStarBoost;
varying vec3 vDir;
${NOISE_GLSL}

// Satu lapis bintang: sel 3D di arah pandang, paling banyak satu bintang
// per sel, ukuran dalam satuan sel.
float starLayer( vec3 dir, float scale, float density, float radius ) {
	vec3 p = dir * scale;
	vec3 cell = floor( p );
	float h = lpHash13( cell );
	if ( h > density ) return 0.0;
	vec3 sp = lpHash33( cell + 7.1 ) * 0.7 + 0.15;
	float d = length( p - cell - sp );
	float b = smoothstep( radius, 0.0, d );
	float tw = 0.72 + 0.28 * sin( uTime * ( 1.3 + h * 37.0 ) + h * 91.0 );
	float mag = 0.35 + 0.65 * fract( h * 57.3 );
	return b * b * tw * mag;
}

void main() {
	vec3 dir = normalize( vDir );
	float h = dir.y;
	vec3 c = mix( uHorizon, uUpper, smoothstep( 0.0, 0.38, h ) );
	c = mix( c, uZenith, smoothstep( 0.32, 0.96, h ) );

	// Sisa senja: jingga redup di arah ujung jalan (−z), hanya dekat cakrawala.
	float az = atan( dir.x, -dir.z );
	float warmAz = pow( max( 0.0, cos( az * 0.85 ) ), 2.2 );
	float warm = warmAz * exp( -max( h, 0.0 ) * 8.5 );
	c = mix( c, uWarm, warm * 0.72 );

	// Bima Sakti: pita tipis kebiruan dengan jalur debu gelap.
	float band = exp( -pow( dot( dir, uMilky ), 2.0 ) / 0.028 );
	float mwA = lpFbm( dir * 5.5 );
	float mwB = smoothstep( 0.5, 0.72, lpFbm( dir * 11.0 + 4.0 ) );
	float mw = band * ( 0.45 + 0.55 * mwA ) * ( 1.0 - 0.65 * mwB );
	c += vec3( 0.56, 0.62, 0.86 ) * mw * 0.085 * smoothstep( 0.04, 0.35, h );

	// Halo bulan: korona rapat + pendar lebar yang lembut.
	float md = max( dot( dir, uMoonDir ), 0.0 );
	c += vec3( 1.0, 0.92, 0.78 ) * ( pow( md, 1400.0 ) * 0.5 + pow( md, 140.0 ) * 0.11 + pow( md, 14.0 ) * 0.045 );

	float stars = starLayer( dir, 150.0, 0.07, 0.24 ) + starLayer( dir, 64.0, 0.05, 0.15 ) * 1.6
		+ band * starLayer( dir, 260.0, 0.22, 0.3 ) * 0.7;
	float moonDim = 1.0 - pow( md, 24.0 ) * 0.85;
	c += vec3( 0.93, 0.95, 1.0 ) * stars * smoothstep( 0.03, 0.3, h ) * moonDim * ( 1.0 + uStarBoost );

	// Cakrawala = warna kabut, supaya tanah jauh dan langit menyatu.
	c = mix( uFog, c, smoothstep( -0.02, 0.1, h ) );
	gl_FragColor = vec4( c, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

const MOON_VERT = /* glsl */ `
varying vec3 vLocal;
varying vec3 vN;
varying vec3 vView;
void main() {
	vLocal = position;
	vN = normalize( normalMatrix * normal );
	vec4 mv = modelViewMatrix * vec4( position, 1.0 );
	vView = normalize( -mv.xyz );
	gl_Position = projectionMatrix * mv;
}
`;

const MOON_FRAG = /* glsl */ `
varying vec3 vLocal;
varying vec3 vN;
varying vec3 vView;
${NOISE_GLSL}
void main() {
	vec3 p = normalize( vLocal );
	float maria = smoothstep( 0.5, 0.64, lpFbm( p * 2.2 + vec3( 3.1, 1.7, 0.4 ) ) );
	float detail = lpFbm( p * 10.0 );
	float pits = smoothstep( 0.62, 0.78, lpNoise( p * 23.0 ) );
	vec3 base = mix( vec3( 1.0, 0.96, 0.88 ), vec3( 0.66, 0.66, 0.7 ), maria * 0.78 );
	base *= 0.86 + 0.26 * detail - pits * 0.08;
	float mu = max( dot( normalize( vN ), normalize( vView ) ), 0.0 );
	float limb = mix( 0.7, 1.0, pow( mu, 0.4 ) );
	gl_FragColor = vec4( base * limb * 1.45, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

/** Grup yang mengikuti posisi kamera (langit tak berhingga). */
export function FollowCamera({ children }) {
  const ref = useRef();
  useFrame((state) => {
    if (ref.current) ref.current.position.copy(state.camera.position);
  });
  return <group ref={ref}>{children}</group>;
}

function SkyDome({ starBoostRef }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uZenith: { value: new THREE.Color(SKY_COLORS.zenith) },
          uUpper: { value: new THREE.Color(SKY_COLORS.upper) },
          uHorizon: { value: new THREE.Color(SKY_COLORS.horizon) },
          uWarm: { value: new THREE.Color(SKY_COLORS.warm) },
          uFog: { value: new THREE.Color(SKY_COLORS.fog) },
          uMoonDir: { value: MOON_DIR.clone() },
          uMilky: { value: new THREE.Vector3(0.62, 0.3, 0.72).normalize() },
          uTime: { value: 0 },
          uStarBoost: { value: 0 },
        },
        vertexShader: DOME_VERT,
        fragmentShader: DOME_FRAG,
      }),
    [],
  );
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uStarBoost.value = starBoostRef.current;
  });
  return (
    <mesh renderOrder={-10} frustumCulled={false} material={material} userData={{ noShadow: true }}>
      <sphereGeometry args={[200, 48, 24]} />
    </mesh>
  );
}

function Moon() {
  const material = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: MOON_VERT, fragmentShader: MOON_FRAG, fog: false }),
    [],
  );
  const pos = useMemo(() => MOON_DIR.clone().multiplyScalar(150).toArray(), []);
  return (
    <mesh position={pos} renderOrder={-9} material={material} userData={{ noShadow: true }}>
      <sphereGeometry args={[3.7, 40, 28]} />
    </mesh>
  );
}

/** Enam bintang terang; menyala bersamaan saat bintang tertua diklik. */
function AnchorStars({ signatureEvent, starBoostRef, isMobile }) {
  const refs = useRef([]);
  const list = isMobile ? ANCHOR_STARS.slice(0, 4) : ANCHOR_STARS;
  const items = useMemo(
    () => list.map((s) => ({ ...s, pos: skyDir(s.az, s.el).multiplyScalar(70).toArray() })),
    [list],
  );
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    let boost = 0;
    if (signatureEvent?.type === 'old') {
      const dt = t - signatureEvent.time;
      if (dt > 0 && dt < 3.5) boost = dt < 0.4 ? dt / 0.4 : dt < 2.5 ? 1 : (3.5 - dt) / 1;
    }
    starBoostRef.current = boost * 0.6;
    items.forEach((s, i) => {
      const sp = refs.current[i];
      if (!sp) return;
      const fast = 0.5 + 0.5 * Math.sin(t * 5 + s.phase);
      const slow = 0.5 + 0.5 * Math.sin(t * 0.6 + s.phase * 1.4);
      sp.material.opacity = 0.62 + fast * 0.14 + slow * 0.14 + boost * 0.35;
      sp.scale.setScalar(s.size * 2.6 * (1 + boost * 0.55));
    });
  });
  const map = starTexture();
  return items.map((s, i) => (
    <sprite
      key={i}
      ref={(el) => {
        refs.current[i] = el;
      }}
      position={s.pos}
      renderOrder={-8}
    >
      <spriteMaterial
        map={map}
        color={s.color}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        fog={false}
        toneMapped={false}
      />
    </sprite>
  ));
}

const _h = new THREE.Vector3();
const _t = new THREE.Vector3();
const _s = new THREE.Vector3();
const _v = new THREE.Vector3();

/** Bintang jatuh tiap 18–40 detik: garis cahaya yang menipis di ekornya. */
function ShootingStar() {
  const st = useRef({ next: 9 + Math.random() * 14, t0: 0, active: false, a: new THREE.Vector3(), b: new THREE.Vector3() });
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array([1, 1, 0, 0]), 1));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: { uFade: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float alpha;
        varying float vA;
        void main() { vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vA;
        void main() { gl_FragColor = vec4( vec3( 1.0, 0.97, 0.9 ) * 1.6, vA * vA * uFade ); }
      `,
    });
    return { geometry: g, material: m };
  }, []);
  const meshRef = useRef();
  useFrame((state) => {
    const s = st.current;
    const t = state.clock.elapsedTime;
    if (!s.active) {
      if (meshRef.current) meshRef.current.visible = false;
      if (t < s.next) return;
      const az = Math.random() * 360;
      const el = 38 + Math.random() * 30;
      skyDir(az, el, s.a);
      skyDir(az + (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 8), el - 9 - Math.random() * 6, s.b);
      s.t0 = t;
      s.active = true;
    }
    const u = (t - s.t0) / 0.95;
    if (u >= 1) {
      s.active = false;
      s.next = t + 18 + Math.random() * 22;
      return;
    }
    const head = Math.min(1, u * 1.25);
    const tail = Math.max(0, u * 1.25 - 0.35);
    _h.lerpVectors(s.a, s.b, head).normalize().multiplyScalar(80);
    _t.lerpVectors(s.a, s.b, tail).normalize().multiplyScalar(80);
    _v.copy(_h).normalize();
    _s.subVectors(_h, _t).cross(_v).normalize().multiplyScalar(0.09);
    const p = geometry.attributes.position;
    p.setXYZ(0, _h.x + _s.x, _h.y + _s.y, _h.z + _s.z);
    p.setXYZ(1, _h.x - _s.x, _h.y - _s.y, _h.z - _s.z);
    p.setXYZ(2, _t.x, _t.y, _t.z);
    p.setXYZ(3, _t.x, _t.y, _t.z);
    p.needsUpdate = true;
    geometry.computeBoundingSphere();
    material.uniforms.uFade.value = Math.sin(u * Math.PI);
    if (meshRef.current) meshRef.current.visible = true;
  });
  return <mesh ref={meshRef} geometry={geometry} material={material} frustumCulled={false} renderOrder={-7} />;
}

export default function LorongSky({ signatureEvent, isMobile }) {
  const starBoostRef = useRef(0);
  return (
    <FollowCamera>
      <SkyDome starBoostRef={starBoostRef} />
      <Moon />
      <AnchorStars signatureEvent={signatureEvent} starBoostRef={starBoostRef} isMobile={isMobile} />
      {!isMobile && <ShootingStar />}
    </FollowCamera>
  );
}
