/**
 * Cahaya lampu Pulau Bandung: tambahan kecil di shader material pulau ini
 * saja, tanpa PointLight, supaya material seluruh kota tidak ikut
 * menghitungnya. Dipakai bangunan, tanah, air, dan warga pulau.
 */
import * as THREE from 'three';
import { HALTE } from './lingkar';
import { GENANG, uAtas, uBasah, uKaki, uRiak } from './basahBandung';
import { DI_SINGGAH } from './tempatMuter';
import { LAMPU_SELATAN, PERON_CEPAT } from './selatan';
import { GAPURA, KIOS, LAMPU_RINDANG, LENTERA_DANAU, MENARA_P, gangDi } from './timur';
import { WARUNG, DEK, GEROBAK, JPO, LAMPU_TAMAN, LAMPU_X, LAMPU_Z, LENTERA_JALUR, PAVILION, REL_Z, SATE, SAUNG, TARI, TITIAN, TOKO, TOKO_Z, bandungToWorld } from './bandung';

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
  [-7.4, 1.1, -0.9, 0.8], // tungku surabi
  [WARUNG.x, WARUNG.y + 0.95, WARUNG.z - 0.1, 0.8],
  ...LAMPU_TAMAN.map(([x, z]) => [x, 1.36, z, 1]),
  [SATE.x - 1.35, 0.9, SATE.z + 0.95, 1.1],
  [SATE.x - 1.35, 0.9, SATE.z - 0.95, 1.1], // muka Gedung Sate
  [JPO.x, 1.25, JPO.z, 1],
  [JPO.x - 1, 0.7, JPO.z, 0.8],
  [TITIAN.x, 0.6, TITIAN.z, 0.5],
  ...LAMPU_RINDANG.map(([x, z]) => [x, 1.36, z, 1]),
  ...[1, 3, 5].map((i) => [...LENTERA_DANAU[i], 0.9]),
  [GAPURA.x, 1.2, GAPURA.z, 0.8],
  [gangDi(0, 0)[0], 1.3, gangDi(0, 0)[1], 1],
  [MENARA_P.x, MENARA_P.y + 1.2, MENARA_P.z, 0.9],
  [KIOS.x, 1.0, KIOS.z + 0.5, 0.8],
  ...HALTE.map((h) => [h.teduh.x, 1.1, h.teduh.z, 0.9]),
  ...Object.values(DI_SINGGAH).map((d) => [d.x + Math.sin(d.r) * 0.3, 1.2, d.z + Math.cos(d.r) * 0.3, 0.8]),
  ...LAMPU_SELATAN.map(([x, z]) => [x, 1.36, z, 1]),
  [PERON_CEPAT.x, 1.9, PERON_CEPAT.z + 1.2, 1],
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
 * relief halus; `genang`: jalan basah yang memantul (basahBandung.js). Semuanya dengan vLampPos = posisi dunia dan bN() = noise 0..1.
 */
export function lampLit(material, { doubleSide = false, warna = '', kunci = '', timbul = '', genang = false } = {}) {
  if (material.userData.bandung) return material;
  material.userData.bandung = true;
  if (doubleSide) material.side = THREE.DoubleSide;
  const dulu = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null;
  const kunciDulu = dulu ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = (s, r) => {
    dulu?.call(material, s, r);
    s.uniforms.uLampNight = uNight;
    s.uniforms.uLamps = { value: LIGHTS };
    if (genang) Object.assign(s.uniforms, { uBasah, uKaki, uAtas, uRiak });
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
      .replace('#include <common>', `#include <common>\nvarying vec3 vLampPos;\nuniform float uLampNight;\nuniform vec4 uLamps[${N_LIGHTS}];${warna || genang ? NOISE : ''}${genang ? `\n${GENANG.kepala}` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${warna}${genang ? GENANG.warna : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${genang ? GENANG.kilap : ''}`)
      .replace('#include <opaque_fragment>', `${genang ? GENANG.pantul(N_LIGHTS) : ''}\n#include <opaque_fragment>`)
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
  material.customProgramCacheKey = () => `bandung-lamp|${kunci}|${genang}|${kunciDulu}`;
  material.needsUpdate = true;
  return material;
}
