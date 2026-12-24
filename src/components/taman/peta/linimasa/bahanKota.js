/**
 * Bahan Pulau Tunas yang dibuat mendekati aslinya: kaca yang memantulkan langit
 * dan kota (tanpa cubemap), dinding dengan panel dan bekas aliran hujan, beton
 * trotoar, dan aspal. Semua fungsi noise dijepit supaya tidak pernah NaN.
 */
import * as THREE from 'three';

/** Malam 0..1 dan jam bersama; diisi PulauTunas tiap frame. */
export const uMalam = { value: 0 };

const DASAR = `
  float kH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float kN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(kH(i), kH(i + vec2(1.0, 0.0)), f.x), mix(kH(i + vec2(0.0, 1.0)), kH(i + vec2(1.0, 1.0)), f.x), f.y); }
  float kF(vec2 p) { return 0.55 * kN(p) + 0.3 * kN(p * 2.1 + 7.0) + 0.15 * kN(p * 4.3 + 3.0); }`;

/** Warna yang dilihat pantulan ke arah R (dunia): langit, awan, siluet kota, tanah. */
const PANTUL = `
  uniform float uMalam;
  vec3 langitK(vec3 R) {
    float h = clamp(R.y, 0.0, 1.0);
    vec3 siang = mix(vec3(0.74, 0.83, 0.89), vec3(0.16, 0.36, 0.63), pow(h, 0.55));
    vec3 gelap = mix(vec3(0.17, 0.13, 0.27), vec3(0.018, 0.022, 0.07), pow(h, 0.5));
    vec2 q = R.xz / (0.25 + h);
    float awan = smoothstep(0.5, 0.78, kF(q * 1.3 + 4.0)) * smoothstep(0.03, 0.25, h);
    vec3 c = mix(mix(siang, vec3(0.93, 0.95, 0.96), awan * 0.75), gelap, uMalam);
    float az = atan(R.z, R.x) * 5.5;
    float t = 0.05 + 0.24 * kH(vec2(floor(az), 3.0)) * step(0.25, kH(vec2(floor(az), 9.0)));
    float gedung = 1.0 - smoothstep(t, t + 0.012, R.y);
    vec3 g = mix(vec3(0.33, 0.39, 0.44) * (0.75 + 0.4 * kH(vec2(floor(az), 1.0))), vec3(0.03, 0.032, 0.06), uMalam);
    float titik = step(0.8, kH(floor(vec2(az * 9.0, R.y * 90.0)))) * uMalam;
    c = mix(c, g + titik * vec3(0.5, 0.36, 0.18), gedung);
    vec3 tanah = mix(vec3(0.34, 0.36, 0.31), vec3(0.035, 0.03, 0.045), uMalam);
    return mix(tanah, c, smoothstep(-0.05, 0.02, R.y));
  }`;

const VS = (extra = '') => ({ pars: `#include <common>\nvarying vec3 vKota; varying vec3 vKotaN;${extra ? `\nattribute vec4 aKaca; varying vec4 vKaca;` : ''}`, isi: `#include <project_vertex>
  { vec4 kp = vec4(transformed, 1.0); vec3 kn = objectNormal;
  #ifdef USE_INSTANCING
    kp = instanceMatrix * kp; kn = mat3(instanceMatrix) * kn;
  #endif
  vKota = (modelMatrix * kp).xyz; vKotaN = mat3(modelMatrix) * kn; ${extra} }` });

/**
 * Kaca jendela buram: di belakangnya ruang gelap, tirai, atau lampu; di
 * depannya pantulan. Tiap panel dimiringkan sedikit supaya pantulannya patah
 * seperti kaca gedung sungguhan. isi = bagian jendela yang menyala saat malam.
 * kabut = seberapa jauh warnanya larut ke udara (garis langit).
 */
export function kacaKota({ isi = 0.42, kabut = 0, tint = '#3d5a68', kuat = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
  const uT = { value: new THREE.Color(tint) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uMalam = uMalam;
    s.uniforms.uTint = uT;
    const v = VS('vKaca = aKaca;');
    s.vertexShader = s.vertexShader.replace('#include <common>', v.pars).replace('#include <project_vertex>', v.isi);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vKota; varying vec3 vKotaN; varying vec4 vKaca; uniform vec3 uTint;${DASAR}${PANTUL}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vec3(0.012);')
      .replace(
        '#include <emissivemap_fragment>',
        `{
          vec3 V = normalize(vKota - cameraPosition);
          vec3 N = normalize(vKotaN);
          float b = vKaca.z;
          vec3 miring = vec3(kH(vec2(b, 1.0)), kH(vec2(b, 2.0)), kH(vec2(b, 3.0))) - 0.5;
          vec2 gel = vec2(kN(vKaca.xy * 2.5 + b * 40.0), kN(vKaca.yx * 2.5 + b * 71.0)) - 0.5;
          vec3 Nk = normalize(N + miring * 0.045 + vec3(gel.x, gel.y, gel.x) * 0.02);
          float F = 0.1 + 0.9 * pow(clamp(1.0 - abs(dot(V, Nk)), 0.0, 1.0), 4.0);
          vec3 pantul = langitK(reflect(V, Nk));
          // Ruang di balik kaca: gelap ke atas, sebagian bertirai.
          float tirai = step(0.55, kH(vec2(b, 5.0)));
          float turun = 1.0 - (0.25 + 0.6 * kH(vec2(b, 6.0)));
          float t = tirai * smoothstep(turun, turun + 0.01, vKaca.y);
          float bilah = 0.86 + 0.14 * step(0.35, fract(vKaca.y * 16.0));
          vec3 ruang = mix(vec3(0.05, 0.058, 0.065) * (0.6 + 0.8 * (1.0 - vKaca.y)), vec3(0.4, 0.38, 0.34) * bilah, t) * (1.0 - 0.94 * uMalam);
          float nyala = step(kH(vec2(b, 7.0)), ${isi.toFixed(2)}) * smoothstep(0.25, 0.75, uMalam + 0.25 * kH(vec2(b, 8.0)));
          vec3 lampu = mix(vec3(1.0, 0.7, 0.38), vec3(0.78, 0.88, 1.0), step(0.72, kH(vec2(b, 9.0))));
          float plafon = 0.35 + 0.75 * smoothstep(0.2, 1.0, vKaca.y);
          ruang += nyala * lampu * plafon * (0.45 + 0.5 * kH(vec2(b, 10.0))) * mix(1.0, 0.72 * bilah, t);
          vec3 k = ruang * (1.0 - F) + pantul * mix(uTint * 1.5, vec3(1.0), F) * (0.34 + 0.66 * F) * ${kuat.toFixed(2)};
          float tepi = min(min(vKaca.x, 1.0 - vKaca.x), min(vKaca.y, 1.0 - vKaca.y));
          k *= 0.72 + 0.28 * smoothstep(0.0, 0.07, tepi);
          k = mix(k, mix(vec3(0.64, 0.75, 0.83), vec3(0.045, 0.045, 0.115), uMalam), ${kabut.toFixed(2)} * (1.0 - 0.6 * nyala));
          totalEmissiveRadiance += clamp(k, 0.0, 4.0);
        }`,
      );
  };
  m.customProgramCacheKey = () => `kaca-kota|${isi}|${kabut}|${kuat}`;
  return m;
}

/** Kaca bening etalase: tembus pandang, pantulannya menguat di sudut miring. */
export function kacaBening(dasar = 0.07) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uMalam },
    vertexShader: 'varying vec3 vP; varying vec3 vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec3 vN; ${DASAR}${PANTUL}
      void main() { vec3 V = normalize(vP - cameraPosition); vec3 N = normalize(vN); if (dot(V, N) > 0.0) N = -N;
        N = normalize(N + 0.012 * (vec3(kN(vP.xy * 5.0), kN(vP.yz * 5.0), kN(vP.zx * 5.0)) - 0.5));
        float F = ${dasar.toFixed(2)} + 0.8 * pow(clamp(1.0 + dot(V, N), 0.0, 1.0), 4.0);
        gl_FragColor = vec4(langitK(reflect(V, N)), clamp(F * mix(1.5, 0.9, uMalam), 0.0, 0.85));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Tempelkan warna GLSL (membaca vKota, vKotaN, mengubah diffuseColor dan roughnessFactor). */
function tempel(m, kunci, warna, kasar = '') {
  m.onBeforeCompile = (s) => {
    s.uniforms.uMalam = uMalam;
    const v = VS();
    s.vertexShader = s.vertexShader.replace('#include <common>', v.pars).replace('#include <project_vertex>', v.isi);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vKota; varying vec3 vKotaN;${DASAR}${PANTUL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${warna}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${kasar}`);
  };
  m.customProgramCacheKey = () => `kota|${kunci}`;
  m.needsUpdate = true;
  return m;
}

/** Dinding gedung: debu, bekas aliran hujan dari atas, dan kaki yang kusam. */
export function dindingKota(asal) {
  const m = asal.clone();
  m.userData = {};
  return tempel(
    m,
    'dinding',
    `{ vec3 n = normalize(vKotaN); float tegak = 1.0 - smoothstep(0.35, 0.7, abs(n.y));
      float u = dot(vKota.xz, normalize(vec2(-n.z, n.x) + 1e-4));
      float terang = smoothstep(0.18, 0.5, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b) * 1.2));
      float alur = kN(vec2(u * 26.0, vKota.y * 0.9)) * 0.6 + kN(vec2(u * 61.0, vKota.y * 1.7 + 4.0)) * 0.4;
      float noda = smoothstep(0.52, 0.86, alur) * tegak * (0.35 + 0.65 * kN(vec2(u * 2.2, vKota.y * 1.4)));
      vec3 c = diffuseColor.rgb * (0.9 + 0.14 * kF(vec2(u, vKota.y) * 1.8)) * (0.965 + 0.06 * kN(vec2(u, vKota.y) * 55.0));
      c *= 1.0 - vec3(0.26, 0.27, 0.3) * noda * (0.35 + 0.65 * terang);
      float kaki = (1.0 - smoothstep(0.05, 0.34, vKota.y + 0.12 * kN(vec2(u * 6.0, 1.0)))) * tegak;
      c *= 1.0 - kaki * vec3(0.24, 0.26, 0.32);
      diffuseColor.rgb = clamp(c, 0.0, 1.0); }`,
    'roughnessFactor = clamp(roughnessFactor - 0.28 + 0.3 * kN(vKota.xy * 7.0 + vKota.z * 5.0), 0.3, 1.0);',
  );
}

/**
 * Bangunan kayu dan genteng yang sudah lama kena cuaca (stasiun dan bangunan
 * bab): noda hujan di dinding, lumut tipis di genteng, warna atap memudar.
 * Mengubah bahan aslinya, karena bahan itu hanya dipakai pulau ini.
 */
export function dindingTua(m) {
  if (m.userData.tua) return m;
  m.userData.tua = true;
  return tempel(
    m,
    'tua',
    `{ vec3 n = normalize(vKotaN); float tegak = 1.0 - smoothstep(0.35, 0.7, abs(n.y)); float atas = smoothstep(0.35, 0.75, n.y);
      float u = dot(vKota.xz, normalize(vec2(-n.z, n.x) + 1e-4));
      vec3 c = diffuseColor.rgb;
      // Ungu cat baru jadi ungu kelabu, tiap lajur pudar berbeda.
      float ungu = smoothstep(0.0, 0.05, min(c.b - c.g, c.r - c.g * 0.9));
      float abu = dot(c, vec3(0.3, 0.55, 0.15));
      c = mix(c, mix(vec3(abu), c, 0.3) * vec3(0.66, 0.63, 0.64), ungu * (0.75 + 0.25 * kN(vKota.xz * 5.0)));
      float terang = smoothstep(0.18, 0.5, min(c.r, min(c.g, c.b) * 1.2));
      float alur = kN(vec2(u * 26.0, vKota.y * 0.9)) * 0.6 + kN(vec2(u * 61.0, vKota.y * 1.7 + 4.0)) * 0.4;
      float noda = smoothstep(0.5, 0.86, alur) * tegak * (0.35 + 0.65 * kN(vec2(u * 2.2, vKota.y * 1.4)));
      c *= (0.88 + 0.18 * kF(vec2(u, vKota.y) * 1.8)) * (0.95 + 0.08 * kN(vec2(u, vKota.y) * 55.0));
      c *= 1.0 - vec3(0.24, 0.26, 0.31) * noda * (0.35 + 0.65 * terang);
      c *= 1.0 - (1.0 - smoothstep(0.08, 0.42, vKota.y + 0.12 * kN(vec2(u * 6.0, 1.0)))) * tegak * vec3(0.22, 0.24, 0.31);
      float lumut = atas * smoothstep(0.62, 0.86, kF(vKota.xz * 3.4 + 2.0)) * smoothstep(0.4, 0.7, vKota.y);
      c = mix(c * mix(1.0, 0.86 + 0.24 * kF(vKota.xz * 6.0), atas), vec3(0.1, 0.12, 0.055), lumut * 0.5);
      diffuseColor.rgb = clamp(c, 0.0, 1.0); }`,
    'roughnessFactor = clamp(roughnessFactor - 0.12 + 0.22 * kN(vKota.xz * 7.0 + vKota.y * 5.0), 0.3, 1.0);',
  );
}

/** Cat kendaraan: mengilap memantulkan langit, berdebu di bagian bawah. */
export function catKendaraan(asal) {
  const m = asal.clone();
  m.userData = {};
  tempel(
    m,
    'cat-mobil',
    `float debu = clamp((1.0 - smoothstep(0.12, 0.42, vKota.y)) * (0.45 + 0.7 * kF(vKota.xz * 6.0 + vKota.y * 9.0)), 0.0, 0.8);
     diffuseColor.rgb = mix(diffuseColor.rgb * (0.92 + 0.12 * kF(vKota.xz * 3.0)), vec3(0.24, 0.21, 0.17), debu * mix(0.12, 0.55, smoothstep(0.015, 0.05, max(diffuseColor.r, diffuseColor.b))));`,
    'roughnessFactor = max(mix(0.34, 0.9, debu), 1.0 - smoothstep(0.015, 0.05, max(diffuseColor.r, diffuseColor.b)));',
  );
  const dulu = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    dulu(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      { vec3 V = normalize(vKota - cameraPosition); vec3 N = normalize(vKotaN);
        float F = 0.05 + 0.6 * pow(clamp(1.0 - abs(dot(V, N)), 0.0, 1.0), 4.0);
        float cat = smoothstep(0.03, 0.08, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));
        totalEmissiveRadiance += langitK(reflect(V, N)) * F * cat * (1.0 - debu); }`,
    );
  };
  return m;
}

/** Beton paving: butiran, noda basah, tepi yang gelap, dan sedikit lumut di sela. */
export function betonTrotoar() {
  return tempel(
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 }),
    'trotoar',
    `{ float butir = kN(vKota.xz * 170.0) * 0.5 + kN(vKota.xz * 71.0) * 0.5;
      float luas = kF(vKota.xz * 1.1); float noda = smoothstep(0.56, 0.8, kF(vKota.xz * 2.7 + 11.0));
      vec3 c = diffuseColor.rgb * (0.84 + 0.24 * butir) * (0.84 + 0.26 * luas);
      c = mix(c, c * vec3(0.66, 0.65, 0.62), noda * 0.75);
      c = mix(c, vec3(0.2, 0.22, 0.15), 0.3 * smoothstep(0.62, 0.85, kF(vKota.xz * 1.9 + 31.0)) * step(0.5, 1.0 - smoothstep(0.018, 0.03, vKota.y)));
      diffuseColor.rgb = c; }`,
    'roughnessFactor = clamp(roughnessFactor - 0.42 * smoothstep(0.56, 0.8, kF(vKota.xz * 2.7 + 11.0)), 0.35, 1.0);',
  );
}

/** Aspal dan marka: kerikil, tambalan, retak, bekas ban. */
export function aspalKota(asal, jalan) {
  const m = asal.clone();
  m.userData = {};
  const c = Math.cos(jalan.yaw).toFixed(4);
  const s = Math.sin(jalan.yaw).toFixed(4);
  return tempel(
    m,
    'aspal',
    `if (normalize(vKotaN).y > 0.7 && vKota.y < 0.056) { vec2 d = vKota.xz - vec2(${jalan.x.toFixed(3)}, ${jalan.z.toFixed(3)});
      vec2 j = vec2(${c} * d.x - ${s} * d.y, ${s} * d.x + ${c} * d.y);
      float cat = smoothstep(0.3, 0.45, diffuseColor.r); float butir = kN(j * 190.0) * 0.6 + kN(j * 83.0) * 0.4;
      vec3 a = vec3(0.075, 0.076, 0.08) * (0.6 + 0.85 * butir) * (0.8 + 0.5 * kF(j * 1.6));
      float ban = exp(-pow((abs(j.x) - 0.2) / 0.07, 2.0)); a *= 1.0 - 0.28 * ban;
      float tambal = step(0.72, kN(floor(j * vec2(2.4, 1.3)) + 5.0)); a = mix(a, a * 0.62, tambal);
      float rt = abs(kF(j * 3.1 + 2.0) - 0.5); a *= 0.45 + 0.55 * smoothstep(0.0, 0.012, rt);
      float aus = smoothstep(0.3, 0.62, kF(j * 11.0) + 0.2 * butir);
      diffuseColor.rgb = mix(a, vec3(0.62, 0.61, 0.57) * (0.8 + 0.25 * butir), cat * aus * 0.9); }`,
  );
}

/** Rangka beton menara di kejauhan: warna titik, larut ke udara sesuai jarak barisnya. */
export function rangkaMenara(kabut) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  return tempel(
    m,
    `menara|${kabut}`,
    `{ float a = kN(vec2(vKota.x * 5.0 + vKota.z * 5.0, vKota.y * 0.7)); diffuseColor.rgb *= 0.82 + 0.24 * a;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.73, 0.81), ${kabut.toFixed(2)}); }`,
  );
}

/** Genangan di trotoar dan aspal: bercak tak beraturan yang memantulkan langit dan kota, beriak oleh hujan. */
export function genanganKota() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: { uMalam, uBasah: { value: 0 }, uHujan: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vP; varying vec2 vQ; void main() { vQ = uv - 0.5; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec2 vQ; uniform float uBasah, uHujan, uT;${DASAR}${PANTUL}
      vec2 riak(vec2 p, float t) {
        vec2 i = floor(p), f = fract(p) - 0.5;
        float h = kH(i + 3.0), u = fract(t * (0.8 + 0.5 * h) + h);
        vec2 q = f - (vec2(kH(i), kH(i + 9.0)) - 0.5) * 0.5;
        float d = length(q), w = sin((d - u * 0.45) * 70.0) * exp(-pow((d - u * 0.45) * 16.0, 2.0)) * (1.0 - u);
        return q / (d + 1e-3) * w;
      }
      void main() {
        float tepi = length(vQ) * 2.0 + 0.75 * (kF(vP.xz * 5.0) - 0.5);
        float a = smoothstep(0.86, 0.72, tepi / max(0.05, 0.45 + 0.55 * uBasah)) * smoothstep(0.02, 0.3, uBasah);
        if (a < 0.01) discard;
        vec2 r = (riak(vP.xz * 9.0, uT) + riak(vP.xz * 13.0 + 4.0, uT * 1.2)) * 0.22 * uHujan;
        vec3 V = normalize(vP - cameraPosition), N = normalize(vec3(r.x, 1.0, r.y));
        vec3 R = reflect(V, N); R.y = abs(R.y);
        float fr = 0.3 + 0.7 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 3.0);
        vec3 c = langitK(R);
        c = mix(c, mix(vec3(0.56, 0.61, 0.65), vec3(0.05, 0.055, 0.09), uMalam), 0.45 * uHujan * step(0.12, R.y));
        gl_FragColor = vec4(mix(vec3(0.05, 0.052, 0.055), c, fr), a * (0.62 + 0.35 * fr));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
