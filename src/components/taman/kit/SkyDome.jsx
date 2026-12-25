/**
 * Langit kit: gradien dua keadaan (A → B lewat mixRef), cakram + pendar
 * matahari, awan tipis memanjang, dan horizon yang selalu sama dengan
 * warna kabut scene, jadi tanah dan langit menyatu tanpa garis.
 *
 * Juga membuat cahaya lingkungan (IBL) dari langit itu sendiri: dua
 * PMREM dipanggang sekali saat mount (keadaan A dan B), lalu ditukar di
 * tengah transisi. Satu matahari + langit sungguhan, sesuai checklist
 * realisme 2 Des.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
	vDir = position;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uFog;
uniform vec3 uTopA;
uniform vec3 uMidA;
uniform vec3 uTopB;
uniform vec3 uMidB;
uniform vec3 uSunA;
uniform vec3 uSunB;
uniform float uMix;
uniform float uFlash;
uniform float uTime;
varying vec3 vDir;

float skyHash( vec2 p ) {
	p = fract( p * vec2( 123.34, 456.21 ) );
	p += dot( p, p + 45.32 );
	return fract( p.x * p.y );
}
float skyNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( skyHash( i ), skyHash( i + vec2( 1.0, 0.0 ) ), f.x ),
		mix( skyHash( i + vec2( 0.0, 1.0 ) ), skyHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
float skyFbm( vec2 p ) {
	float v = 0.0;
	float a = 0.5;
	for ( int i = 0; i < 5; i ++ ) {
		v += a * skyNoise( p );
		p = p * 2.02 + 17.3;
		a *= 0.5;
	}
	return v;
}

void main() {
	vec3 dir = normalize( vDir );
	float h = dir.y;
	vec3 top = mix( uTopA, uTopB, uMix );
	vec3 mid = mix( uMidA, uMidB, uMix );
	vec3 c = mix( mid, top, smoothstep( 0.16, 0.78, h ) );
	// Pita horizon = warna kabut persis di h = 0. Keadaan A (kemarau)
	// pitanya lebih tebal: udara berdebu.
	c = mix( uFog, c, smoothstep( 0.0, mix( 0.34, 0.2, uMix ), h ) );
	c = mix( c, uFog * 0.9, smoothstep( 0.0, -0.25, h ) );

	float s = max( dot( dir, uSunDir ), 0.0 );
	vec3 sunCol = mix( uSunA, uSunB, uMix );
	float disc = smoothstep( mix( 0.9955, 0.99952, uMix ), mix( 0.9989, 0.99972, uMix ), s );
	c += sunCol * (
		disc * mix( 2.0, 10.0, uMix )
		+ pow( s, mix( 5.0, 12.0, uMix ) ) * mix( 0.5, 0.42, uMix )
		+ pow( s, 90.0 ) * mix( 0.45, 1.5, uMix )
	);

	// Awan tipis memanjang, cuma di pita bawah langit.
	vec2 cp = dir.xz / ( h + 0.16 ) * 1.5 + vec2( uTime * 0.003, 0.0 );
	float cl = smoothstep( 0.5, 0.82, skyFbm( cp * vec2( 0.55, 2.3 ) ) )
		* smoothstep( 0.015, 0.12, h ) * ( 1.0 - smoothstep( 0.32, 0.66, h ) );
	vec3 cloudCol = mix( c * 1.1 + 0.03, sunCol * 1.3, pow( s, 3.0 ) * 0.85 );
	c = mix( c, cloudCol, cl * mix( 0.3, 0.72, uMix ) );

	c += vec3( 0.85, 0.9, 1.0 ) * uFlash * 0.7 * smoothstep( -0.05, 0.45, h );
	gl_FragColor = vec4( c, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

function makeSkyMaterial(palette, sunDir) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uFog: { value: new THREE.Color(palette.a.fog) },
      uTopA: { value: new THREE.Color(palette.a.top) },
      uMidA: { value: new THREE.Color(palette.a.mid) },
      uTopB: { value: new THREE.Color(palette.b.top) },
      uMidB: { value: new THREE.Color(palette.b.mid) },
      uSunA: { value: new THREE.Color(palette.a.sun) },
      uSunB: { value: new THREE.Color(palette.b.sun) },
      uMix: { value: 0 },
      uFlash: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
  });
}

/**
 * palette = { a: { top, mid, sun, fog }, b: { ... } } (hex sRGB).
 * mixRef.current 0..1 sudah di-ease oleh pemanggil. flashRef opsional
 * (kilat). envIntensity = [A, B].
 *
 * hidupRef opsional: { top, mid, sun, arah, ibl, versi, bake } menggantikan
 * keadaan B tiap frame (langit yang berganti menurut jam). `versi` yang
 * berubah memanggang ulang IBL B dari warna `bake`.
 */
export default function SkyDome({
  palette,
  sunDir,
  mixRef,
  flashRef,
  hidupRef,
  radius = 160,
  envIntensity = [0.5, 0.75],
}) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const meshRef = useRef();
  const envRef = useRef({ a: null, b: null, current: null, versi: 0 });
  const material = useMemo(() => makeSkyMaterial(palette, sunDir), [palette, sunDir]);
  const geometry = useMemo(() => new THREE.SphereGeometry(radius, 48, 24), [radius]);

  // Panggang IBL dua keadaan dari langit yang sama. Layout effect: sebelum
  // gambar pertama. Kalau sesudahnya, semua program diracik dua kali (tanpa
  // lalu dengan pantulan langit) dan yang pertama langsung terbuang.
  useLayoutEffect(() => {
    const envMaterial = material.clone();
    const awal = hidupRef?.current;
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(geometry, envMaterial));
    const pmrem = new THREE.PMREMGenerator(gl);
    const bake = (mix, fog) => {
      envMaterial.uniforms.uMix.value = mix;
      envMaterial.uniforms.uFog.value.set(fog);
      return pmrem.fromScene(envScene, 0.04, 0.1, radius * 2.5);
    };
    const a = bake(0, palette.a.fog);
    const bakeB = (H) => {
      if (!H) return bake(1, palette.b.fog);
      const u = envMaterial.uniforms;
      u.uTopB.value.copy(H.bake.top);
      u.uMidB.value.copy(H.bake.mid);
      u.uSunB.value.copy(H.bake.sun);
      u.uSunDir.value.copy(H.bake.arahLangit);
      u.uMix.value = 1;
      u.uFog.value.copy(H.bake.fog);
      return pmrem.fromScene(envScene, 0.04, 0.1, radius * 2.5);
    };
    const b = bakeB(awal);
    // Langit tetap: generator tidak dipakai lagi. Langit hidup menyimpannya.
    if (!awal) {
      pmrem.dispose();
      envMaterial.dispose();
    }
    envRef.current = { a, b, current: null, versi: awal?.versi ?? 0, bakeB };
    const prevEnv = scene.environment;
    const prevIntensity = scene.environmentIntensity;
    return () => {
      scene.environment = prevEnv;
      scene.environmentIntensity = prevIntensity;
      a.dispose();
      envRef.current.b?.dispose();
      if (awal) {
        pmrem.dispose();
        envMaterial.dispose();
      }
      envRef.current = { a: null, b: null, current: null, versi: 0 };
    };
  }, [gl, scene, material, geometry, palette, radius, hidupRef]);

  useEffect(
    () => () => {
      material.dispose();
      geometry.dispose();
    },
    [material, geometry],
  );

  useFrame((state, delta) => {
    const mix = mixRef?.current ?? 0;
    const u = material.uniforms;
    u.uMix.value = mix;
    u.uTime.value += delta;
    u.uFlash.value = flashRef?.current ?? 0;
    if (scene.fog) u.uFog.value.copy(scene.fog.color);
    // Kubah ikut kamera: horizon selalu "tak terhingga".
    if (meshRef.current) meshRef.current.position.copy(state.camera.position);

    const env = envRef.current;
    const H = hidupRef?.current;
    if (H) {
      u.uTopB.value.copy(H.top);
      u.uMidB.value.copy(H.mid);
      u.uSunB.value.copy(H.sun);
      u.uSunDir.value.copy(H.arah);
      if (env.b && env.versi !== H.versi) {
        const lama = env.b;
        env.b = env.bakeB(H);
        env.versi = H.versi;
        if (env.current === lama) env.current = null;
        lama.dispose();
      }
    }
    const want = mix < 0.5 ? env.a : env.b;
    if (want && env.current !== want) {
      scene.environment = want.texture;
      env.current = want;
    }
    const terang = H ? H.ibl : envIntensity[1];
    scene.environmentIntensity = envIntensity[0] + (terang - envIntensity[0]) * mix;
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} renderOrder={-1} frustumCulled={false} />;
}
