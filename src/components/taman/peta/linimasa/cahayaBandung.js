/**
 * Cahaya lampu Pulau Bandung: tambahan kecil di shader material pulau ini
 * saja, tanpa PointLight, supaya material seluruh kota tidak ikut
 * menghitungnya. Dipakai bangunan, tanah, air, dan warga pulau.
 */
import * as THREE from 'three';
import { DEK, GEROBAK, JPO, LAMPU_TAMAN, LAMPU_X, LAMPU_Z, LENTERA_JALUR, PAVILION, REL_Z, SATE, SAUNG, TARI, TITIAN, TOKO, TOKO_Z, bandungToWorld } from './bandung';

/** 0 siang … 1 malam; diisi PulauBandung. */
export const uNight = { value: 0 };
export const LIGHTS = [
  ...LAMPU_X.map((x) => [x, 1.36, LAMPU_Z, 1]),
  ...TOKO.map(([, x]) => [x, 0.72, TOKO_Z - 0.95, 0.8]),
  [PAVILION.x, 1.25, PAVILION.z, 0.9],
  [TARI.x, 0.95, TARI.z, 1],
  [TARI.x, 1.0, REL_Z + 1.25, 1],
  [SAUNG.x, SAUNG.y + 1.15, SAUNG.z, 0.7],
  [GEROBAK.x, 1.2, GEROBAK.z, 0.8],
  ...LAMPU_TAMAN.map(([x, z]) => [x, 1.36, z, 1]),
  [SATE.x - 1.35, 0.9, SATE.z + 0.95, 1.1],
  [SATE.x - 1.35, 0.9, SATE.z - 0.95, 1.1], // muka Gedung Sate
  [JPO.x, 1.25, JPO.z, 1],
  [JPO.x - 1, 0.7, JPO.z, 0.8],
  [TITIAN.x, 0.6, TITIAN.z, 0.5],
  [5.42, 1.1, -4.5, 0.8], // lampion di jalan ke sanggar
  [5.2, 1.1, -6.0, 0.8],
  ...LENTERA_JALUR.map(([x, y, z]) => [x, y, z, y > DEK.y ? 0.6 : 0.5]),
].map(([x, y, z, k]) => {
  const p = bandungToWorld(x, z);
  return new THREE.Vector4(p.x, y, p.z, k);
});
export const N_LIGHTS = LIGHTS.length;

const NOISE = `
float bH(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float bN(vec2 q) {
  vec2 i = floor(q), f = fract(q);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(bH(i), bH(i + vec2(1, 0)), f.x), mix(bH(i + vec2(0, 1)), bH(i + vec2(1, 1)), f.x), f.y);
}`;

/**
 * Tambahkan cahaya lampu ke material standar (sekali per material). Tambalan
 * shader yang sudah ada (sosok warga) tetap dipakai. `warna`: GLSL tambahan
 * sesudah warna dasar; `timbul`: tinggi permukaan (float, satuan dunia) untuk
 * relief halus. Keduanya dengan vLampPos = posisi dunia dan bN() = noise 0..1.
 */
export function lampLit(material, { doubleSide = false, warna = '', kunci = '', timbul = '' } = {}) {
  if (material.userData.bandung) return material;
  material.userData.bandung = true;
  if (doubleSide) material.side = THREE.DoubleSide;
  const dulu = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null;
  const kunciDulu = dulu ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = (s, r) => {
    dulu?.call(material, s, r);
    s.uniforms.uLampNight = uNight;
    s.uniforms.uLamps = { value: LIGHTS };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLampPos;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 lampP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lampP = instanceMatrix * lampP;
      #endif
      vLampPos = (modelMatrix * lampP).xyz;`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLampPos;\nuniform float uLampNight;\nuniform vec4 uLamps[${N_LIGHTS}];${warna ? NOISE : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${warna}`)
      .replace(
        '#include <normal_fragment_maps>',
        timbul
          ? `#include <normal_fragment_maps>
        {
          float tinggi = ${timbul};
          vec3 tx = dFdx(-vViewPosition), ty = dFdy(-vViewPosition);
          vec3 r1 = cross(ty, normal), r2 = cross(normal, tx);
          float det = dot(tx, r1) * faceDirection;
          normal = normalize(abs(det) * normal - sign(det) * (dFdx(tinggi) * r1 + dFdy(tinggi) * r2));
        }`
          : '#include <normal_fragment_maps>',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uLampNight > 0.01) {
          vec3 lampN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          float lampSum = 0.0;
          for (int i = 0; i < ${N_LIGHTS}; i++) {
            vec3 d = uLamps[i].xyz - vLampPos;
            float r2 = dot(d, d);
            if (r2 > 7.0) continue;
            float fall = 1.0 - r2 / 7.0;
            lampSum += uLamps[i].w * fall * fall / (0.35 + r2) * (0.3 + 0.7 * max(0.0, dot(lampN, d) / sqrt(r2 + 0.0001)));
          }
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.68, 0.36) * lampSum * 0.75 * uLampNight;
        }`,
      );
  };
  material.customProgramCacheKey = () => `bandung-lamp|${kunci}|${kunciDulu}`;
  material.needsUpdate = true;
  return material;
}
