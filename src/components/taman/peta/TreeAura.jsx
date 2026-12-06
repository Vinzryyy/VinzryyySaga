/**
 * Aura di kaki Pohon Terakhir (revamp). Dulu: 3–5 cincin pipih
 * meshBasic tanpa tonemap, yang dari atas terbaca seperti papan sasaran.
 * Sekarang satu cakram pendar lembut dengan riak pelan yang menjalar
 * keluar. Makna lamanya tetap: aura melebar saat hitungan siraman naik
 * (outer dari pemanggil) dan makin terang mendekati fase legacy.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const AURA_VERT = /* glsl */ `
varying vec2 vP;
void main() {
	vP = position.xy;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`;

const AURA_FRAG = /* glsl */ `
uniform float uTime;
uniform float uInner;
uniform float uOuter;
uniform float uOpacity;
uniform vec3 uColorIn;
uniform vec3 uColorOut;
varying vec2 vP;
void main() {
	// Geometri lingkaran satuan yang diskalakan uOuter.
	float r = length( vP ) * uOuter;
	float t = clamp( ( r - uInner ) / max( uOuter - uInner, 0.001 ), 0.0, 1.0 );
	float body = smoothstep( 0.0, 0.16, t ) * ( 1.0 - smoothstep( 0.45, 1.0, t ) );
	float ripple = 0.5 + 0.5 * sin( r * 7.0 - uTime * 0.9 );
	float a = uOpacity * body * ( 0.62 + 0.38 * ripple );
	gl_FragColor = vec4( mix( uColorIn, uColorOut, t ), a );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

export default function TreeAura({ inner = 0.62, outer = 1.75, opacity = 0.3, y = 0.02 }) {
  const geometry = useMemo(() => new THREE.CircleGeometry(1, 64), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uInner: { value: inner },
          uOuter: { value: outer },
          uOpacity: { value: opacity },
          uColorIn: { value: new THREE.Color('#ffc78e') },
          uColorOut: { value: new THREE.Color('#e48f5a') },
        },
        vertexShader: AURA_VERT,
        fragmentShader: AURA_FRAG,
        transparent: true,
        depthWrite: false,
      }),
    // Nilai awal saja; perubahan lewat efek di bawah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  useEffect(() => {
    const u = material.uniforms;
    u.uInner.value = inner;
    u.uOuter.value = outer;
    u.uOpacity.value = opacity;
  }, [material, inner, outer, opacity]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, delta) => {
    material.uniforms.uTime.value += Math.min(delta, 0.1);
  });
  return (
    <mesh
      geometry={geometry}
      material={material}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, y, 0]}
      scale={outer}
      renderOrder={1}
      userData={{ noShadow: true }}
      raycast={() => null}
    />
  );
}
