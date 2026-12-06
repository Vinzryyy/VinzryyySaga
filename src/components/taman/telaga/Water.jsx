/**
 * Air Telaga Harapan: satu bidang datar di y = 0 yang menutupi kolam
 * dan anak sungai, dengan shader sendiri.
 *
 * - Pantulan cermin sungguhan (desktop): scene dirender ulang dari
 *   kamera cermin ke tekstur setengah resolusi (sekali per frame, tepat
 *   sebelum air digambar), lalu digeser riak. Rumput dan benda kecil di
 *   lapisan NO_REFLECT tidak ikut, supaya murah. Ponsel: gradien langit.
 * - Fresnel: dekat dermaga air bening (dasar kolam dan koi terlihat),
 *   makin jauh makin memantulkan langit, pohon dan jembatan.
 * - Kedalaman dipanggang dari groundY ke tekstur: tepi air memudar
 *   lembut ke tanah basah, air dalam hijau gelap.
 * - Riak angin halus, kilau matahari, dan cincin riak (addRipple) saat
 *   ikan muncul atau teratai disentuh.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SUN_DIR, WATER_Y, groundY } from './layout';

export const WATER_RECT = { x0: -14, x1: 20, z0: -26, z1: 4.5 };
/** Lapisan benda yang tidak ikut dipantulkan (rumput, debu, bunga kecil). */
export const NO_REFLECT_LAYER = 3;

const RINGS = 8;

/** Semua mesh di dalamnya dipindah ke NO_REFLECT_LAYER (tidak terpantul). */
export function NoReflect({ children }) {
  const ref = useRef();
  useLayoutEffect(() => {
    ref.current?.traverse((o) => o.layers.set(NO_REFLECT_LAYER));
  });
  return <group ref={ref}>{children}</group>;
}
const DEPTH_RANGE = 1.8;
const DEPTH_OFFSET = 0.3;

// Cincin riak bersama: { x, z, mulai, kekuatan }, ditulis addRipple().
const ripples = {
  rings: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -100, 0)),
  next: 0,
  time: 0,
};

/** Riak melingkar di (x, z), kekuatan 0..1.5. */
export function addRipple(x, z, strength = 1) {
  const r = ripples.rings[ripples.next];
  r.set(x, z, ripples.time, strength);
  ripples.next = (ripples.next + 1) % RINGS;
}

function bakeDepth(res) {
  const { x0, x1, z0, z1 } = WATER_RECT;
  const data = new Uint8Array(res * res);
  for (let j = 0; j < res; j++) {
    const z = z0 + ((j + 0.5) / res) * (z1 - z0);
    for (let i = 0; i < res; i++) {
      const x = x0 + ((i + 0.5) / res) * (x1 - x0);
      const depth = WATER_Y - groundY(x, z);
      data[j * res + i] = Math.round(THREE.MathUtils.clamp((depth + DEPTH_OFFSET) / DEPTH_RANGE, 0, 1) * 255);
    }
  }
  const t = new THREE.DataTexture(data, res, res, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const WATER_VERT = /* glsl */ `
uniform mat4 uTexMat;
varying vec3 vWp;
varying vec4 vRefl;
#include <fog_pars_vertex>
void main() {
	vec4 wp = modelMatrix * vec4( position, 1.0 );
	vWp = wp.xyz;
	vRefl = uTexMat * wp;
	vec4 mvPosition = viewMatrix * wp;
	gl_Position = projectionMatrix * mvPosition;
	#include <fog_vertex>
}
`;

const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform sampler2D uDepth;
uniform vec4 uRect;
uniform sampler2D uReflect;
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec4 uRings[ ${RINGS} ];
varying vec3 vWp;
varying vec4 vRefl;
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
// Riak angin: tiga lapis noise bergeser ke arah berbeda (permukaan kolam tenang).
float waveH( vec2 p ) {
	vec2 p1 = p * vec2( 0.9, 1.5 ) + vec2( uTime * 0.09, uTime * 0.05 );
	vec2 p2 = p * 2.6 + vec2( - uTime * 0.08, uTime * 0.11 );
	vec2 p3 = p * 6.1 + vec2( uTime * 0.19, - uTime * 0.15 );
	return wNoise( p1 ) + 0.42 * wNoise( p2 ) + 0.16 * wNoise( p3 );
}

void main() {
	vec2 xz = vWp.xz;
	float depth = texture2D( uDepth, ( xz - uRect.xy ) * uRect.zw ).r * ${DEPTH_RANGE.toFixed(2)} - ${DEPTH_OFFSET.toFixed(2)};
	if ( depth < -0.01 ) discard;

	vec3 toCam = cameraPosition - vWp;
	float viewDist = length( toCam );
	vec3 V = toCam / viewDist;

	float e = 0.05;
	float h0 = waveH( xz );
	vec2 g = vec2( waveH( xz + vec2( e, 0.0 ) ) - h0, waveH( xz + vec2( 0.0, e ) ) - h0 ) / e;
	g *= 0.019 * ( 1.0 - smoothstep( 9.0, 48.0, viewDist ) ) * smoothstep( 0.0, 0.25, depth );
	// Cincin riak: gelombang tipis yang menjalar keluar dan meredup.
	for ( int i = 0; i < ${RINGS}; i ++ ) {
		vec4 r = uRings[ i ];
		float age = uTime - r.z;
		if ( age < 0.0 || age > 6.0 ) continue;
		vec2 dv = xz - r.xy;
		float d = length( dv ) + 1e-4;
		float k = d - age * 0.5;
		float env = exp( - k * k * 9.0 ) * exp( - age * 0.75 ) * r.w * smoothstep( 0.0, 0.25, age ) / ( 1.0 + d * 1.5 );
		g += ( dv / d ) * cos( k * 16.0 ) * env * 0.16;
	}
	vec3 N = normalize( vec3( - g.x, 1.0, - g.y ) );
	vec3 R = reflect( - V, N );

	#ifdef USE_PLANAR
		vec4 rc = vRefl;
		rc.xy += N.xz * rc.w * 0.1;
		vec3 refl = textureProj( uReflect, rc ).rgb;
	#else
		float hh = clamp( R.y, 0.0, 1.0 );
		vec3 refl = mix( uMid, uTop, smoothstep( 0.16, 0.78, hh ) );
		#ifdef USE_FOG
			refl = mix( fogColor, refl, smoothstep( 0.0, 0.2, hh ) );
		#endif
		float sg = max( dot( R, uSunDir ), 0.0 );
		refl += uSunCol * ( pow( sg, 500.0 ) * 6.0 + pow( sg, 40.0 ) * 0.35 );
	#endif

	// Kilau matahari tajam di puncak riak (jalur kerlip ke arah matahari).
	float s = max( dot( R, uSunDir ), 0.0 );
	vec3 glint = uSunCol * pow( s, 2400.0 ) * 18.0;

	float F = 0.02 + 0.98 * pow( 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), 5.0 );
	// Jalan cahaya menembus air sampai dasar (miring = lebih panjang).
	float optical = depth / max( V.y, 0.08 );
	float T = exp( - optical * 1.5 );
	vec3 body = mix( uShallow, uDeep, smoothstep( 0.08, 1.1, depth ) );
	float a = 1.0 - T * ( 1.0 - F );
	vec3 col = ( body * ( 1.0 - T ) * ( 1.0 - F ) + refl * F + glint ) / max( a, 1e-3 );
	// Tepi air memudar ke tanah basah.
	a *= smoothstep( -0.01, 0.07, depth );

	gl_FragColor = vec4( col, a );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}
`;

const _plane = new THREE.Plane();
const _normal = new THREE.Vector3(0, 1, 0);
const _wp = new THREE.Vector3();
const _cp = new THREE.Vector3();
const _rot = new THREE.Matrix4();
const _look = new THREE.Vector3();
const _target = new THREE.Vector3();
const _view = new THREE.Vector3();
const _clip = new THREE.Vector4();
const _q = new THREE.Vector4();
const _size = new THREE.Vector2();
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/**
 * palette = { top, mid, sun } (sRGB hex) untuk pantulan langit di ponsel
 * dan warna kilau matahari. planar = pantulan cermin (desktop).
 */
export default function TelagaWater({ planar = true, palette, scale = 0.5 }) {
  const meshRef = useRef();
  const depthTex = useMemo(() => bakeDepth(planar ? 256 : 160), [planar]);
  const geometry = useMemo(() => {
    const { x0, x1, z0, z1 } = WATER_RECT;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    return g;
  }, []);
  const reflector = useMemo(() => {
    if (!planar) return null;
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: true });
    rt.texture.generateMipmaps = false;
    const camera = new THREE.PerspectiveCamera();
    camera.layers.set(0);
    return { rt, camera, texMat: new THREE.Matrix4(), tick: 0, done: -1 };
  }, [planar]);
  const material = useMemo(() => {
    const { x0, x1, z0, z1 } = WATER_RECT;
    const m = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uRect: { value: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) },
          uTop: { value: new THREE.Color(palette.top) },
          uMid: { value: new THREE.Color(palette.mid) },
          uSunCol: { value: new THREE.Color(palette.sun) },
          uSunDir: { value: SUN_DIR.clone() },
          uDeep: { value: new THREE.Color('#14231b') },
          uShallow: { value: new THREE.Color('#4a5636') },
          uTexMat: { value: new THREE.Matrix4() },
        },
      ]),
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      fog: true,
      transparent: true,
      depthWrite: true,
    });
    // UniformsUtils.merge menyalin nilai: tekstur & larik riak dipasang langsung.
    m.uniforms.uDepth = { value: depthTex };
    m.uniforms.uRings = { value: ripples.rings };
    m.uniforms.uReflect = { value: reflector ? reflector.rt.texture : null };
    if (reflector) m.defines.USE_PLANAR = '';
    return m;
  }, [palette, depthTex, reflector]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      depthTex.dispose();
      reflector?.rt.dispose();
    },
    [geometry, material, depthTex, reflector],
  );

  // Pantulan dirender tepat sebelum air digambar, dengan matriks kamera
  // final frame ini (setelah kontrol bergerak), paling banyak sekali per
  // frame animasi (tick dimajukan useFrame di bawah).
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !reflector) return undefined;
    mesh.onBeforeRender = (renderer, scene, camera) => {
      if (reflector.done === reflector.tick || !camera.isPerspectiveCamera) return;
      reflector.done = reflector.tick;
      const { rt, camera: vc, texMat } = reflector;
      renderer.getDrawingBufferSize(_size);
      const w = Math.max(1, Math.round(_size.x * scale));
      const h = Math.max(1, Math.round(_size.y * scale));
      if (rt.width !== w || rt.height !== h) rt.setSize(w, h);

      _wp.set(0, WATER_Y, 0);
      _cp.setFromMatrixPosition(camera.matrixWorld);
      _view.subVectors(_wp, _cp);
      if (_view.dot(_normal) > 0) return;
      _view.reflect(_normal).negate().add(_wp);
      _rot.extractRotation(camera.matrixWorld);
      _look.set(0, 0, -1).applyMatrix4(_rot).add(_cp);
      _target.subVectors(_wp, _look).reflect(_normal).negate().add(_wp);
      vc.position.copy(_view);
      vc.up.set(0, 1, 0).applyMatrix4(_rot).reflect(_normal);
      vc.lookAt(_target);
      vc.far = camera.far;
      vc.updateMatrixWorld();
      vc.projectionMatrix.copy(camera.projectionMatrix);

      texMat.copy(BIAS).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      material.uniforms.uTexMat.value.copy(texMat);

      // Bidang potong miring: yang di bawah air tidak ikut terpantul.
      _plane.setFromNormalAndCoplanarPoint(_normal, _wp).applyMatrix4(vc.matrixWorldInverse);
      _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
      const pm = vc.projectionMatrix.elements;
      _q.set((Math.sign(_clip.x) + pm[8]) / pm[0], (Math.sign(_clip.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
      _clip.multiplyScalar(2 / _clip.dot(_q));
      pm[2] = _clip.x;
      pm[6] = _clip.y;
      pm[10] = _clip.z + 1 - 0.003;
      pm[14] = _clip.w;

      mesh.visible = false;
      const prevTarget = renderer.getRenderTarget();
      const prevXr = renderer.xr.enabled;
      const prevShadow = renderer.shadowMap.autoUpdate;
      renderer.xr.enabled = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt);
      renderer.state.buffers.depth.setMask(true);
      if (renderer.autoClear === false) renderer.clear();
      renderer.render(scene, vc);
      renderer.xr.enabled = prevXr;
      renderer.shadowMap.autoUpdate = prevShadow;
      renderer.setRenderTarget(prevTarget);
      mesh.visible = true;
    };
    return () => {
      mesh.onBeforeRender = () => {};
    };
  }, [reflector, material, scale]);

  // Riak acak sesekali (ikan kecil, serangga) supaya air terasa hidup.
  const nextDrop = useRef(2);
  useFrame((_, delta) => {
    if (reflector) reflector.tick++;
    ripples.time += Math.min(delta, 0.1);
    material.uniforms.uTime.value = ripples.time;
    if (ripples.time > nextDrop.current) {
      nextDrop.current = ripples.time + 2.5 + Math.random() * 4;
      const a = Math.random() * Math.PI * 2;
      const r = 2 + Math.random() * 7;
      addRipple(Math.cos(a) * r * 1.1, -7 + Math.sin(a) * r * 0.8, 0.35 + Math.random() * 0.4);
    }
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      renderOrder={-1}
      userData={{ noShadow: true }}
      raycast={() => null}
    />
  );
}
