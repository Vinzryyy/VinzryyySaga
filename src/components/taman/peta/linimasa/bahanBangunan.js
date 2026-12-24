/**
 * Bangunan kota utama yang terlihat sudah lama ditinggali: serat kayu, plester
 * yang tidak rata, bekas aliran hujan, kaki dinding yang kusam, genteng yang
 * pudarnya berbeda-beda, dan lumut tipis di atap. Hanya bahannya; bentuk,
 * tekstur panggang, dan tabrakannya tetap.
 */
const GLSL = `
  varying vec3 vBg; varying vec3 vBn;
  float gH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float gN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(gH(i), gH(i + vec2(1.0, 0.0)), f.x), mix(gH(i + vec2(0.0, 1.0)), gH(i + vec2(1.0, 1.0)), f.x), f.y); }
  float gF(vec2 p) { return 0.55 * gN(p) + 0.3 * gN(p * 2.1 + 7.0) + 0.15 * gN(p * 4.3 + 3.0); }
  float gTinggi;`;
const WARNA = `{
  vec3 n = normalize(vBn);
  float tegak = 1.0 - smoothstep(0.3, 0.6, abs(n.y));
  float atap = smoothstep(0.3, 0.6, n.y) * smoothstep(0.55, 0.9, vBg.y);
  float u = dot(vBg.xz, normalize(vec2(-n.z, n.x) + 1e-4));
  vec3 c = diffuseColor.rgb;
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  float jauh = 1.0 - smoothstep(5.0, 12.0, distance(cameraPosition, vBg));
  float plester = smoothstep(0.22, 0.45, l) * tegak;
  float kayu = (1.0 - smoothstep(0.1, 0.24, l)) * smoothstep(0.0, 0.03, c.r - c.b) * (1.0 - atap);
  // Serat kayu memanjang: rapat ke samping, panjang ke atas.
  float serat = 0.6 * gN(vec2(u * 95.0 + 2.0 * gN(vec2(u * 9.0, vBg.y * 3.0)), vBg.y * 5.0)) + 0.4 * gN(vec2(u * 210.0, vBg.y * 11.0));
  c *= mix(1.0, 0.58 + 0.84 * serat, kayu * jauh);
  c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.08, 1.0, 0.92), kayu * 0.22 * gF(vec2(u, vBg.y) * 3.0));
  // Plester: bercak lebar, bintik halus, aliran hujan dari atas.
  c *= mix(1.0, (0.8 + 0.28 * gF(vec2(u, vBg.y) * 2.4)) * (0.96 + 0.07 * gN(vec2(u, vBg.y) * 70.0)), plester);
  float alur = 0.6 * gN(vec2(u * 24.0, vBg.y * 0.9)) + 0.4 * gN(vec2(u * 57.0, vBg.y * 1.7 + 4.0));
  c *= 1.0 - vec3(0.34, 0.37, 0.43) * smoothstep(0.48, 0.82, alur) * tegak * (0.35 + 0.65 * plester);
  c *= 1.0 - (1.0 - smoothstep(0.03, 0.36, vBg.y + 0.12 * gN(vec2(u * 6.0, 1.0)))) * tegak * vec3(0.36, 0.4, 0.48);
  // Genteng: tiap petak pudar berbeda, lumut di bagian yang lembap.
  vec2 g = vec2(dot(vBg.xz, normalize(vec2(-n.z, n.x) + 1e-4)) * 11.0, vBg.y * 15.0);
  c *= mix(1.0, 0.66 + 0.6 * gH(floor(g)), atap * jauh * 0.85);
  c *= mix(1.0, 0.86 + 0.24 * gF(vBg.xz * 5.0), atap);
  c = mix(c, vec3(0.105, 0.125, 0.055), 0.6 * atap * smoothstep(0.52, 0.8, gF(vBg.xz * 3.1 + 2.0)));
  diffuseColor.rgb = clamp(c, 0.0, 1.0);
  gTinggi = jauh * (0.006 * serat * kayu + (0.0028 * gF(vec2(u, vBg.y) * 42.0) + 0.005 * gF(vec2(u, vBg.y) * 9.0)) * plester);
}`;
const TIMBUL = `#include <normal_fragment_maps>
  { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float d = dot(sx, r1);
    vec3 gr = sign(d) * (dFdx(gTinggi) * r1 + dFdy(gTinggi) * r2);
    normal = normalize(abs(d) * normal - gr); }`;

/** Pasang pada MeshStandardMaterial (juga bisa langsung sebagai ref JSX). */
export function bangunanLama(m) {
  if (!m || m.userData.bangunanLama) return m;
  m.userData.bangunanLama = true;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBg; varying vec3 vBn;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      { vec4 bp = vec4(transformed, 1.0); vec3 bn = objectNormal;
      #ifdef USE_INSTANCING
        bp = instanceMatrix * bp; bn = mat3(instanceMatrix) * bn;
      #endif
      vBg = (modelMatrix * bp).xyz; vBn = mat3(modelMatrix) * bn; }`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>${GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${WARNA}`)
      .replace('#include <normal_fragment_maps>', TIMBUL);
  };
  m.customProgramCacheKey = () => 'bangunan-lama';
  m.needsUpdate = true;
  return m;
}
