/**
 * Berkas cahaya lembut: kerucut terbuka dari `from` ke `to`, terang di
 * pangkal lalu memudar ke ujung dan ke tepi siluet, jadi terbaca sebagai
 * cahaya di udara, bukan benda padat. Aditif, tanpa tulis kedalaman, dan
 * tidak ikut pass bayangan (RoomShadows melewati ShaderMaterial).
 *
 * Dipakai untuk pancaran Mercusuar di pohon Peta. Dulu pancaran itu
 * kerucut meshBasic polos yang tidak di-tonemap, sehingga di Peta jadi
 * gumpalan putih menyilaukan.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

const SHAFT_VERT = /* glsl */ `
uniform float uLength;
varying float vAlong;
varying float vFacing;
void main() {
	vAlong = clamp( position.y / uLength, 0.0, 1.0 );
	vec4 mv = modelViewMatrix * vec4( position, 1.0 );
	vec3 n = normalize( normalMatrix * normal );
	vFacing = abs( dot( n, normalize( -mv.xyz ) ) );
	gl_Position = projectionMatrix * mv;
}
`;

const SHAFT_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlong;
varying float vFacing;
void main() {
	// Clamp di fragment: interpolasi varying bisa sedikit lewat 1, dan
	// pow() basis negatif = NaN, yang lalu disebar Bloom ke seluruh layar.
	float along = clamp( vAlong, 0.0, 1.0 );
	float facing = clamp( vFacing, 1e-4, 1.0 );
	float a = uOpacity
		* pow( facing, 1.6 )
		* pow( max( 1.0 - along, 1e-4 ), 1.35 )
		* smoothstep( 0.0, 0.1, along );
	gl_FragColor = vec4( uColor, clamp( a, 0.0, 1.0 ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

const _up = new THREE.Vector3(0, 1, 0);
// Cahaya tidak bisa diklik/di-hover (tidak mencuri hover dari pohon).
const noRaycast = () => null;

export default function LightShaft({
  from = [0, 0, 0],
  to = [0, 1, 0],
  r0 = 0.05,
  r1 = 0.4,
  color = '#ffe0a0',
  opacity = 0.3,
  segments = 24,
}) {
  const [fx, fy, fz] = from;
  const [tx, ty, tz] = to;
  const { geometry, quaternion, length } = useMemo(() => {
    const dir = new THREE.Vector3(tx - fx, ty - fy, tz - fz);
    const len = Math.max(dir.length(), 1e-3);
    // Pangkal (r0) di y = 0, ujung (r1) di y = len.
    const g = new THREE.CylinderGeometry(r1, r0, len, segments, 1, true);
    g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(_up, dir.normalize());
    return { geometry: g, quaternion: q, length: len };
  }, [fx, fy, fz, tx, ty, tz, r0, r1, segments]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacity },
          uLength: { value: length },
        },
        vertexShader: SHAFT_VERT,
        fragmentShader: SHAFT_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    // Warna & opasitas diperbarui lewat uniform di bawah, bukan buat ulang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    material.uniforms.uColor.value.set(color);
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uLength.value = length;
  }, [material, color, opacity, length]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={from}
      quaternion={quaternion}
      renderOrder={2}
      userData={{ noShadow: true }}
      raycast={noRaycast}
    />
  );
}
