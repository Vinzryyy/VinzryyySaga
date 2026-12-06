/**
 * Material bersama Lorong Pohon. Dibuat sekali per modul (scene hanya
 * satu), dipakai lewat prop material={...} supaya R3F tidak membuangnya.
 */
import * as THREE from 'three';
import { townMaterial } from '../kit/materials';
import { withNatureDetail } from '../kit/natureDetail';
import { leafAtlas } from './treeShapes';

/** Waktu angin bersama (detik), dimajukan LorongScene tiap frame. */
export const WIND_TIME = { value: 0 };

let bark = null;
let core = null;
let leaf = null;

export function barkMaterial() {
  // Alur kulit kayu Blender (triplanar) di atas warna per verteks.
  if (!bark)
    bark = withNatureDetail(
      townMaterial('#ffffff', { vertexColors: true, roughness: 0.95, amp: 0.12, dirt: 0.4, scale: 2.4, grime: 0.15 }),
      'kulit-kayu',
      { scale: 1.6, amp: 0.55, bump: 0.035, far: 14 },
    );
  return bark;
}

export function coreMaterial() {
  if (!core) core = townMaterial('#ffffff', { vertexColors: true, roughness: 0.9, amp: 0.14, dirt: 0.25, scale: 1.6 });
  return core;
}

/**
 * Daun: kartu alpha-test dua sisi. Normal tidak dibalik di sisi belakang
 * (normal kartu = arah keluar tajuk, jadi kedua sisi diterangi sama),
 * dan ujung tajuk bergoyang pelan oleh angin di GPU.
 */
export function leafMaterial() {
  if (leaf) return leaf;
  leaf = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: leafAtlas(),
    alphaTest: 0.42,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  leaf.defines = { TOWN_AMP: '0.0600', TOWN_DIRT: '0.1000', TOWN_SCALE: '2.0000', TOWN_GRIME: '0.0000' };
  leaf.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = WIND_TIME;
    shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
	float lwH = smoothstep( 1.2, 4.6, transformed.y );
	float lwP = transformed.x * 0.9 + transformed.z * 0.6;
	transformed.x += sin( uWindTime * 1.6 + lwP ) * 0.03 * lwH;
	transformed.z += cos( uWindTime * 1.25 + lwP * 1.3 ) * 0.024 * lwH;
	transformed.y += sin( uWindTime * 2.1 + lwP * 2.0 ) * 0.012 * lwH;`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
	#if NUM_DIR_LIGHTS > 0
	{
		// Cahaya bulan menembus daun: tepi perak saat memandang ke arah bulan.
		vec3 lv = directionalLights[ 0 ].direction;
		vec3 vd = normalize( vViewPosition );
		float scatter = pow( saturate( dot( lv, - vd ) ), 3.0 );
		float wrap = saturate( dot( normal, lv ) * 0.5 + 0.5 );
		outgoingLight += diffuseColor.rgb * directionalLights[ 0 ].color * ( scatter * 0.6 + wrap * 0.1 );
	}
	#endif
	#include <opaque_fragment>`,
      );
  };
  leaf.customProgramCacheKey = () => 'lorong-leaf';
  return leaf;
}
