/**
 * Material pohon berdaun di Peta: kartu daun yang sama dengan Lorong Pohon
 * (atlas kanvas 2×2, alpha test), tapi angin diukur untuk kota mini. Pohon
 * Peta tingginya ±2,5 unit (warga 0,6), jadi goyangan dan ambang tinggi
 * tajuk dikecilkan; di Lorong pohonnya 5 m.
 *
 * WIND_TIME dipakai bersama dengan Lorong (hanya satu halaman yang terbuka)
 * dan dimajukan PetaWindClock, sekali per frame.
 */
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { leafAtlas, onLeafAtlasLoad } from '../../lorong/treeShapes';
import { WIND_TIME, barkMaterial, coreMaterial } from '../../lorong/materials';
import { townMaterial } from '../../kit/materials';

let leaf = null;
let deco = null;
let atlas = null;

const ALPHA_TEST = 0.42;

function coverage(d, thr, k = 1) {
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] * k >= thr) n++;
  return n / (d.length / 4);
}

/**
 * Atlas daun Lorong dengan mipmap buatan sendiri. Mipmap bawaan merata-
 * ratakan alpha, jadi dari kamera peta (20–30 unit) alpha kartu jatuh di
 * bawah ambang alpha test dan tajuk tampak gundul. Di sini tiap level
 * diperkecil lalu alpha-nya diskalakan sampai cakupannya (piksel di atas
 * ambang) sama dengan level 0.
 */
function alphaMips(src) {
  const thr = ALPHA_TEST * 255;
  const target = coverage(src.getContext('2d').getImageData(0, 0, src.width, src.height).data, thr);
  const levels = [src];
  let prev = src;
  for (let size = src.width / 2; size >= 1; size /= 2) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(prev, 0, 0, size, size);
    const img = g.getImageData(0, 0, size, size);
    const d = img.data;
    let lo = 1;
    let hi = 12;
    for (let it = 0; it < 14; it++) {
      const k = (lo + hi) / 2;
      if (coverage(d, thr, k) < target) lo = k;
      else hi = k;
    }
    for (let i = 3; i < d.length; i += 4) d[i] = Math.min(255, d[i] * hi);
    g.putImageData(img, 0, 0);
    levels.push(c);
    prev = c;
  }
  return levels;
}

export function petaLeafAtlas() {
  if (atlas) return atlas;
  const src = leafAtlas().image;
  atlas = new THREE.CanvasTexture(src);
  atlas.mipmaps = alphaMips(src);
  // Atlas Blender menggantikan kanvas: hitung ulang mipmap ber-alpha.
  onLeafAtlasLoad(() => {
    atlas.mipmaps = alphaMips(src);
    atlas.needsUpdate = true;
  });
  atlas.generateMipmaps = false;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  atlas.needsUpdate = true;
  return atlas;
}

export function petaLeafMaterial() {
  if (leaf) return leaf;
  leaf = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: petaLeafAtlas(),
    alphaTest: ALPHA_TEST,
    alphaToCoverage: true,
    // Warnanya ditulis apa adanya, alpha layar tetap 1: tanpa ini warna
    // halaman tembus di tepi daun dan pohon jauh tampak berpinggiran putih.
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.ZeroFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneFactor,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  leaf.defines = { TOWN_AMP: '0.0600', TOWN_DIRT: '0.1000', TOWN_SCALE: '2.0000', TOWN_GRIME: '0.0000' };
  leaf.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = WIND_TIME;
    shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
	float lwH = smoothstep( 0.45, 2.4, transformed.y );
	float lwP = transformed.x * 2.2 + transformed.z * 1.6;
	transformed.x += sin( uWindTime * 1.6 + lwP ) * 0.014 * lwH;
	transformed.z += cos( uWindTime * 1.25 + lwP * 1.3 ) * 0.011 * lwH;
	transformed.y += sin( uWindTime * 2.1 + lwP * 2.0 ) * 0.005 * lwH;`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
	#if NUM_DIR_LIGHTS > 0
	{
		// Cahaya menembus daun: tepi terang saat memandang ke arah matahari.
		vec3 lv = directionalLights[ 0 ].direction;
		vec3 vd = normalize( vViewPosition );
		float scatter = pow( saturate( dot( lv, - vd ) ), 3.0 );
		float wrap = saturate( dot( normal, lv ) * 0.5 + 0.5 );
		outgoingLight += diffuseColor.rgb * directionalLights[ 0 ].color * ( scatter * 0.5 + wrap * 0.08 );
	}
	#endif
	#include <opaque_fragment>`,
      );
  };
  leaf.customProgramCacheKey = () => 'peta-leaf';
  return leaf;
}

/** Kulit kayu: material yang sama dengan Lorong (warna per verteks). */
export const petaBarkMaterial = barkMaterial;

/** Inti gelap tajuk (supaya tajuk padat dilihat dari jauh). */
export const petaCoreMaterial = coreMaterial;

/** Buah aprikot, sarang, bunga: benda kecil berwarna per verteks. */
export function petaDecoMaterial() {
  if (!deco) deco = townMaterial('#ffffff', { vertexColors: true, roughness: 0.62, amp: 0.08, dirt: 0.1, scale: 3 });
  return deco;
}

/** Majukan waktu angin daun (pasang sekali di scene Peta). */
export function PetaWindClock() {
  useFrame((_, dt) => {
    WIND_TIME.value += Math.min(dt, 0.1);
  });
  return null;
}
