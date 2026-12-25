/**
 * Lapisan look ArmeniacaTown (revamp Fase 1, 4 Des 2026).
 *
 * Patch sekali ke shader bawaan three.js begitu modul ini di-import,
 * jadi semua kanvas Town kebagian tanpa menyentuh ribuan material
 * deklaratif satu per satu:
 *
 * 1. MeshStandardMaterial / MeshPhysicalMaterial yang opaque dan tanpa
 *    tekstur (map) dapat noise world-space: variasi warna (fbm), bintik
 *    halus yang memudar sendiri di kejauhan (fwidth, biar nggak
 *    shimmer), kotoran di cekungan noise, dan kekasaran yang ikut naik
 *    turun. Default-nya sengaja halus untuk ruangan lama; kit revamp
 *    menaikkan per material lewat defines (lihat kit/materials.js).
 *    Opt-out per material: defines.TOWN_LOOK_OFF.
 *    Angkanya sampai ke shader lewat uniform, lihat "Angka look" di bawah.
 *
 * 2. PointsMaterial tanpa map digambar bulat, bukan kotak. Titik kecil
 *    (debu) tepinya tegas, titik besar (kabut) lembut penuh, ditentukan
 *    dari ukuran titik di layar. Opt-out: defines.TOWN_SQUARE_POINTS.
 *
 * Patch ke ShaderLib (bukan onBeforeCompile) supaya cache program three
 * tetap normal: key = shaderID + defines, nggak ada program dobel.
 */
import * as THREE from 'three';

const TAG = '// town-look r1';

/* Angka look: urutannya = isi uniform uTown. */
export const TOWN_KEYS = ['TOWN_AMP', 'TOWN_DIRT', 'TOWN_SCALE', 'TOWN_GRIME'];
export const TOWN_DEFAULTS = [0.085, 0.2, 1, 0];

const STD_VERT_PARS = /* glsl */ `
${TAG}
#ifndef TOWN_LOOK_OFF
	varying vec3 vTownWp;
#endif
`;

const STD_VERT_MAIN = /* glsl */ `
#ifndef TOWN_LOOK_OFF
	vec4 townWp = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		townWp = batchingMatrix * townWp;
	#endif
	#ifdef USE_INSTANCING
		townWp = instanceMatrix * townWp;
	#endif
	vTownWp = ( modelMatrix * townWp ).xyz;
#endif
`;

// OPAQUE cuma ada di prefix fragment, jadi keputusan "kena look atau
// nggak" diambil di sini. Vertex selalu nulis vTownWp (varying yang
// nggak dibaca fragment itu legal).
const STD_FRAG_PARS = /* glsl */ `
${TAG}
#if defined( OPAQUE ) && ! defined( USE_MAP ) && ! defined( TOWN_LOOK_OFF )
	#define TOWN_LOOK
#endif
#ifdef TOWN_LOOK
	uniform vec4 uTown;
	#ifndef TOWN_AMP
		#define TOWN_AMP uTown.x
	#endif
	#ifndef TOWN_DIRT
		#define TOWN_DIRT uTown.y
	#endif
	#ifndef TOWN_SCALE
		#define TOWN_SCALE uTown.z
	#endif
	#ifndef TOWN_GRIME
		#define TOWN_GRIME uTown.w
	#endif
	varying vec3 vTownWp;
	float townHash( vec3 p ) {
		p = fract( p * 0.3183099 + 0.1 );
		p *= 17.0;
		return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) );
	}
	float townNoise( vec3 x ) {
		vec3 i = floor( x );
		vec3 f = fract( x );
		f = f * f * ( 3.0 - 2.0 * f );
		return mix(
			mix( mix( townHash( i ), townHash( i + vec3( 1.0, 0.0, 0.0 ) ), f.x ),
				mix( townHash( i + vec3( 0.0, 1.0, 0.0 ) ), townHash( i + vec3( 1.0, 1.0, 0.0 ) ), f.x ), f.y ),
			mix( mix( townHash( i + vec3( 0.0, 0.0, 1.0 ) ), townHash( i + vec3( 1.0, 0.0, 1.0 ) ), f.x ),
				mix( townHash( i + vec3( 0.0, 1.0, 1.0 ) ), townHash( i + vec3( 1.0, 1.0, 1.0 ) ), f.x ), f.y ),
			f.z );
	}
	float townFbm( vec3 p ) {
		return townNoise( p ) * 0.5 + townNoise( p * 2.03 + 7.1 ) * 0.3 + townNoise( p * 4.1 + 3.3 ) * 0.2;
	}
#endif
`;

const STD_FRAG_COLOR = /* glsl */ `
#ifdef TOWN_LOOK
	vec3 townP = vTownWp * TOWN_SCALE;
	float townB = townFbm( townP * 0.9 );
	vec3 townGp = townP * 11.0;
	float townG = mix( townNoise( townGp ), 0.5, smoothstep( 0.4, 1.2, length( fwidth( townGp ) ) ) );
	float townDirt = clamp( smoothstep( 0.58, 0.85, townB ) * TOWN_DIRT
		+ ( 1.0 - smoothstep( 0.0, 0.8, vTownWp.y ) ) * TOWN_GRIME, 0.0, 1.0 );
	diffuseColor.rgb *= 1.0 + ( townB - 0.5 ) * 2.0 * TOWN_AMP + ( townG - 0.5 ) * 0.5 * TOWN_AMP;
	diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.78, 0.7, 0.6 ), townDirt );
#endif
`;

const STD_FRAG_ROUGH = /* glsl */ `
#ifdef TOWN_LOOK
	roughnessFactor = clamp( roughnessFactor + ( townB - 0.5 ) * 0.3 + townDirt * 0.15, 0.06, 1.0 );
#endif
`;

const PTS_FRAG_MAIN = /* glsl */ `
#if ! defined( USE_MAP ) && ! defined( USE_ALPHAMAP ) && ! defined( TOWN_SQUARE_POINTS )
	float townPd = length( gl_PointCoord - 0.5 ) * 2.0;
	if ( townPd > 1.0 ) discard;
	float townSoft = mix( 0.72, 0.0, smoothstep( 3.0, 40.0, vTownPs ) );
	diffuseColor.a *= 1.0 - smoothstep( townSoft, 1.0, townPd );
#endif
`;

// Terapkan semua penggantian atau tidak sama sekali: shader setengah
// dipatch (varying di vertex tapi nggak di fragment) gagal link.
function applyAll(source, steps, label) {
  let out = source;
  for (const [find, replacement] of steps) {
    if (!out.includes(find)) {
      if (import.meta.env.DEV) {
        console.warn(`[town-look] "${find}" tidak ada di ${label}; patch dilewati.`);
      }
      return null;
    }
    out = out.replace(find, replacement);
  }
  return out;
}

/**
 * Angka look per material lewat uniform, bukan #define. Sebagai define, tiap
 * kombinasi angka jadi program sendiri dengan isi yang sama: puluhan program
 * di Gerbang, ratusan di Peta, dan masing-masing menahan halaman saat diracik
 * (Safari, kunjungan pertama: lebih dari 10 detik).
 *
 * Materialnya tetap ditulis dengan defines. Tepat sebelum three menghitung
 * kunci programnya, angkanya dipindah ke material.town; onBeforeCompile bawaan
 * lalu mengisikannya ke uTown. Material dengan onBeforeCompile sendiri dan
 * angka yang bukan angka (StaticBatch: 'vBatchTown.x') tetap memakai define.
 */
function installTownNumbers() {
  const proto = THREE.Material.prototype;
  const baseKey = proto.customProgramCacheKey;

  function setTownNumbers(shader) {
    // `this` kosong kalau pengaitnya dipanggil berantai sebagai fungsi biasa
    if (this?.town && shader.uniforms.uTown) shader.uniforms.uTown.value = this.town;
  }
  proto.onBeforeCompile = setTownNumbers;

  proto.customProgramCacheKey = function townProgramKey() {
    const d = this.defines;
    if (d && this.onBeforeCompile === setTownNumbers && TOWN_KEYS.some((k) => k in d)) {
      const old = this.town ? this.town.toArray() : TOWN_DEFAULTS;
      const numbers = TOWN_KEYS.map((k, i) => (k in d ? Number(d[k]) : old[i]));
      if (!numbers.some(Number.isNaN)) {
        // Vektornya tetap satu per material: angka yang diganti belakangan
        // langsung terpakai, tanpa program baru.
        this.town = (this.town ?? new THREE.Vector4()).fromArray(numbers);
        for (const k of TOWN_KEYS) delete d[k];
      }
    }
    return baseKey.call(this);
  };
}

/** Defines material lengkap dengan angka look-nya, di mana pun angkanya sekarang. */
export function townDefines(material) {
  const d = { ...(material.defines || {}) };
  if (material.town) TOWN_KEYS.forEach((k, i) => { d[k] = material.town.getComponent(i).toFixed(4); });
  return d;
}

export function installTownLook() {
  const lib = THREE.ShaderLib;

  for (const id of ['standard', 'physical']) {
    const shader = lib[id];
    if (!shader || shader.vertexShader.includes(TAG)) continue;
    const vert = applyAll(
      shader.vertexShader,
      [
        ['#include <common>', `#include <common>\n${STD_VERT_PARS}`],
        ['#include <worldpos_vertex>', `#include <worldpos_vertex>\n${STD_VERT_MAIN}`],
      ],
      `${id}.vert`,
    );
    const frag = applyAll(
      shader.fragmentShader,
      [
        ['#include <common>', `#include <common>\n${STD_FRAG_PARS}`],
        ['#include <color_fragment>', `#include <color_fragment>\n${STD_FRAG_COLOR}`],
        ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${STD_FRAG_ROUGH}`],
      ],
      `${id}.frag`,
    );
    if (vert && frag) {
      shader.vertexShader = vert;
      shader.fragmentShader = frag;
      shader.uniforms.uTown = { value: new THREE.Vector4(...TOWN_DEFAULTS) };
    }
  }

  const points = lib.points;
  if (points && !points.vertexShader.includes(TAG)) {
    const vert = applyAll(
      points.vertexShader,
      [
        ['uniform float scale;', `uniform float scale;\n${TAG}\nvarying float vTownPs;`],
        ['#include <fog_vertex>', '#include <fog_vertex>\n\tvTownPs = gl_PointSize;'],
      ],
      'points.vert',
    );
    const frag = applyAll(
      points.fragmentShader,
      [
        ['uniform float opacity;', `uniform float opacity;\n${TAG}\nvarying float vTownPs;`],
        ['#include <color_fragment>', `#include <color_fragment>\n${PTS_FRAG_MAIN}`],
      ],
      'points.frag',
    );
    if (vert && frag) {
      points.vertexShader = vert;
      points.fragmentShader = frag;
    }
  }
}

// Dev saja: ?look=0 mematikan lapisan look untuk perbandingan sebelum/sesudah.
const lookOff =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('look') === '0';
if (!lookOff) {
  installTownLook();
  installTownNumbers();
}
