// Tumbuh dan angin di GPU untuk benda instanced (rumput, bunga, tajuk).
// Satu uniform uGrow = jari-jari "gelombang hidup" dalam meter dari
// kaki gerbang. Tiap instance punya aGrow = jarak ambangnya; begitu
// gelombang lewat, instance itu tumbuh. Tanpa update matrix per frame
// di CPU, jadi ribuan helai rumput tetap satu draw call.
import * as THREE from 'three';

export function createGrowthUniforms() {
  return {
    uGrow: { value: 0 },
    uTime: { value: 0 },
    uWind: { value: 1 },
    uGlow: { value: 0.1 },
  };
}

// project_vertex r184 + offset angin di ruang mesh (setelah instancing),
// supaya semua helai condong ke arah yang sama.
const PROJECT_WITH_SWAY = /* glsl */ `
	vec4 mvPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		mvPosition = batchingMatrix * mvPosition;
	#endif
	#ifdef USE_INSTANCING
		mvPosition = instanceMatrix * mvPosition;
	#endif
	mvPosition.xyz += townSway;
	mvPosition = modelViewMatrix * mvPosition;
	gl_Position = projectionMatrix * mvPosition;
`;

const BLADE_PARS = /* glsl */ `
uniform float uGrow;
uniform float uTime;
uniform float uWind;
uniform float uBladeH;
attribute float aGrow;
attribute float aDry;
varying float vGreen;
varying float vBladeY;
`;

// Helai kering (aDry = 1) sudah berdiri setengah tinggi waktu kemarau,
// helai lain baru muncul saat gelombang lewat. Warna kering → hijau
// mengikuti vGreen di fragment.
const BLADE_MAIN = /* glsl */ `
	float townGt = clamp( ( uGrow - aGrow ) / 2.2, 0.0, 1.0 );
	float townGrow = townGt * townGt * ( 3.0 - 2.0 * townGt );
	float townH = max( aDry * 0.55, townGrow );
	vGreen = townGrow;
	vBladeY = clamp( position.y / uBladeH, 0.0, 1.0 );
	transformed.y *= townH;
	transformed.xz *= mix( 0.75, 1.0, townH );
	vec3 townSway = vec3( 0.0 );
	#ifdef USE_INSTANCING
		vec3 townIp = instanceMatrix[ 3 ].xyz;
		float townW = sin( uTime * 1.7 + townIp.x * 0.45 + townIp.z * 0.3 ) * 0.6
			+ sin( uTime * 3.1 + townIp.x * 1.7 - townIp.z ) * 0.25;
		townSway = vec3( 0.1, 0.0, 0.04 ) * townW * vBladeY * vBladeY * townH * uWind
			* mix( 0.35, 1.0, townGrow );
	#endif
`;

const BLADE_FRAG_PARS = /* glsl */ `
uniform vec3 uDry;
uniform float uGlow;
varying float vGreen;
varying float vBladeY;
`;

const BLADE_FRAG_MAIN = /* glsl */ `
	diffuseColor.rgb = mix( uDry, diffuseColor.rgb, vGreen );
	diffuseColor.rgb *= mix( 0.62, 1.1, vBladeY );
`;

// Tembus cahaya palsu: helai yang dilihat melawan matahari tetap
// bercahaya di bagian atas, bukan siluet hitam.
const BLADE_FRAG_GLOW = /* glsl */ `
	totalEmissiveRadiance += diffuseColor.rgb * uGlow * vBladeY * vBladeY;
`;

const BLOB_PARS = /* glsl */ `
uniform float uGrow;
uniform float uTime;
uniform float uWind;
attribute float aGrow;
attribute float aPhase;
`;

// Mekar dengan sedikit lewat ukuran lalu kembali (easeOutBack), lalu
// bergoyang pelan. aGrow sangat negatif = selalu sudah tumbuh.
const BLOB_MAIN = /* glsl */ `
	float townGt = clamp( ( uGrow - aGrow ) / 2.6, 0.0, 1.0 );
	float townX = townGt - 1.0;
	float townGrow = townGt >= 1.0 ? 1.0
		: max( 0.0, 1.0 + 2.70158 * townX * townX * townX + 1.70158 * townX * townX );
	transformed *= townGrow;
	vec3 townSway = vec3( sin( uTime * 0.9 + aPhase ), 0.0, cos( uTime * 0.7 + aPhase * 1.3 ) )
		* 0.02 * uWind * townGrow;
`;

/**
 * Pasang tumbuh + angin ke material (MeshStandardMaterial untuk tampilan,
 * MeshDepthMaterial untuk bayangan yang ikut tumbuh).
 * mode 'blade': atribut aGrow, aDry. mode 'blob': atribut aGrow, aPhase.
 */
export function applyGrowth(material, uniforms, mode, { dryColor = '#9c7a4f', bladeHeight = 0.3 } = {}) {
  const dry = new THREE.Color(dryColor);
  const isBlade = mode === 'blade';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrow = uniforms.uGrow;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;
    if (isBlade) shader.uniforms.uBladeH = { value: bladeHeight };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${isBlade ? BLADE_PARS : BLOB_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${isBlade ? BLADE_MAIN : BLOB_MAIN}`)
      .replace('#include <project_vertex>', PROJECT_WITH_SWAY);
    if (isBlade && !material.isMeshDepthMaterial) {
      shader.uniforms.uDry = { value: dry };
      shader.uniforms.uGlow = uniforms.uGlow;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${BLADE_FRAG_PARS}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${BLADE_FRAG_MAIN}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${BLADE_FRAG_GLOW}`);
    }
  };
  // onBeforeCompile semua mode punya teks yang sama, jadi key-nya harus
  // dibedakan manual; kalau nggak, three memakai ulang program yang salah.
  const key = `town-grow-${mode}-${material.type}`;
  material.customProgramCacheKey = () => key;
  return material;
}

/** Atribut per-instance float (aGrow, aDry, aPhase). */
export function instanceFloat(geometry, name, values) {
  geometry.setAttribute(name, new THREE.InstancedBufferAttribute(Float32Array.from(values), 1));
}
