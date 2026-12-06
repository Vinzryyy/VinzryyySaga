/**
 * Tekstur detail alam dari Blender (scripts/blender/tekstur_alam.py),
 * ditempel triplanar di koordinat dunia sehingga tidak butuh UV:
 *
 * - kulit-kayu.webp: alur dan lempeng kulit kayu, untuk barkMaterial
 *   (semua pohon berdaun Peta, Lorong, Telaga, Menara).
 * - tanah-detail.webp: kerikil, daun gugur, ranting, gumpalan tanah, untuk
 *   dataran pulau Peta.
 *
 * Kanal R = albedo (rata-rata 0,5, mengalikan warna per verteks), G = tinggi
 * (dipakai sebagai bump lewat turunan layar). Detail memudar dengan jarak
 * supaya tidak berkilau dari kamera peta.
 */
import * as THREE from 'three';

const BASE = import.meta.env.BASE_URL || '/';
const cache = new Map();

function detailTexture(name) {
  if (cache.has(name)) return cache.get(name);
  const tex = new THREE.TextureLoader().load(`${BASE}models/${name}.webp`);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  cache.set(name, tex);
  return tex;
}

/**
 * Pasang detail triplanar pada material MeshStandard. `scale` = ulangan per
 * unit dunia, `amp` = kuat albedo, `bump` = kuat bump, `far` = jarak pudar.
 */
export function withNatureDetail(material, name, { scale = 1, amp = 0.5, bump = 0.02, far = 12 } = {}) {
  const uniforms = {
    uDetail: { value: detailTexture(name) },
    uDetailScale: { value: scale },
    uDetailAmp: { value: amp },
    uDetailBump: { value: bump },
    uDetailFar: { value: far },
  };
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `varying vec3 vDetWp;\nvarying vec3 vDetWn;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
	vDetWp = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
	vDetWn = normalize( mat3( modelMatrix ) * objectNormal );`,
    );
    shader.fragmentShader = /* glsl */ `
uniform sampler2D uDetail;
uniform float uDetailScale;
uniform float uDetailAmp;
uniform float uDetailBump;
uniform float uDetailFar;
varying vec3 vDetWp;
varying vec3 vDetWn;
vec3 detPerturb( vec3 surfPos, vec3 surfNorm, vec2 dHdxy, float fd ) {
	vec3 sx = normalize( dFdx( surfPos ) );
	vec3 sy = normalize( dFdy( surfPos ) );
	vec3 r1 = cross( sy, surfNorm );
	vec3 r2 = cross( surfNorm, sx );
	float det = dot( sx, r1 ) * fd;
	vec3 grad = sign( det ) * ( dHdxy.x * r1 + dHdxy.y * r2 );
	return normalize( abs( det ) * surfNorm - grad );
}
${shader.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
	vec3 detW = pow( abs( normalize( vDetWn ) ), vec3( 4.0 ) );
	detW /= dot( detW, vec3( 1.0 ) );
	vec3 detP = vDetWp * uDetailScale;
	vec2 det = texture2D( uDetail, detP.zy ).rg * detW.x
		+ texture2D( uDetail, detP.xz ).rg * detW.y
		+ texture2D( uDetail, detP.xy ).rg * detW.z;
	float detFade = 1.0 - smoothstep( uDetailFar * 0.4, uDetailFar, length( vViewPosition ) );
	diffuseColor.rgb *= 1.0 + ( det.r - 0.5 ) * 2.0 * uDetailAmp * ( 0.35 + 0.65 * detFade );
	vec2 detDh = vec2( dFdx( det.g ), dFdy( det.g ) ) * uDetailBump * detFade;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
	normal = detPerturb( - vViewPosition, normal, detDh, faceDirection );`,
      );
  };
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|detail-${name}`;
  return material;
}
