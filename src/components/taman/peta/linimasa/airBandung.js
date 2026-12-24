/**
 * Bahan air dan kaca jendela Pulau Bandung.
 *
 * Air (sungai, kolam, kawah): arus bergaris, buih di tepi, pantulan langit
 * dan kilau lampu pulau di malam hari. Posisi dibaca di bingkai lokal pulau,
 * jadi geometrinya tidak boleh diberi position sendiri.
 */
import * as THREE from 'three';
import { BANDUNG, CRATER, FALL_X, JPO, SATE } from './bandung';
import { LIGHTS, N_LIGHTS, lampLit, uNight } from './cahayaBandung';

export const uAir = { value: 0 }; // detik; berhenti saat animasi dijeda

const NOISE = `
  float aH(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
  float aN(vec2 q) {
    vec2 i = floor(q), f = fract(q);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(aH(i), aH(i + vec2(1, 0)), f.x), mix(aH(i + vec2(0, 1)), aH(i + vec2(1, 1)), f.x), f.y);
  }`;

/** 0–1: setebal apa kabut Kawah Putih; hanya tebal bila dilihat dari dek (lihat Kabut). */
export const uKabut = { value: 0 };

/** Tirai kabut di atas danau: warnanya sama dengan kabut kejauhan, jadi ujung kawah dan laut di belakangnya hilang. */
export const TIRAI = new THREE.ShaderMaterial({
  fog: true,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
  vertexShader: `
    attribute float aPekat;
    varying vec3 vP; varying float vPekat;
    #include <fog_pars_vertex>
    void main() {
      vP = position; vPekat = aPekat;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `
    uniform float uT, uKabut;
    varying vec3 vP; varying float vPekat;
    #include <fog_pars_fragment>
    ${NOISE}
    void main() {
      float n = aN(vec2(vP.x * 0.8 + uT * 0.07, vP.y * 1.3 - uT * 0.03)) * 0.65 + aN(vec2(vP.x * 2.1 - uT * 0.05, vP.y * 2.6 + vP.z)) * 0.35;
      float atas = 1.0 - smoothstep(6.3, 9.2, vP.y + (n - 0.5) * 1.6);
      #ifdef USE_FOG
        gl_FragColor = vec4(fogColor, uKabut * atas * min(1.0, vPekat * (0.86 + 0.28 * n)));
      #else
        discard;
      #endif
    }`,
});
TIRAI.uniforms.uT = uAir;
TIRAI.uniforms.uKabut = uKabut;

/** jenis: 0 sungai, 1 kolam di kaki air terjun, 2 danau kawah. */
function bahanAir(jenis, dalam, dangkal, kabut = false) {
  const m = new THREE.ShaderMaterial({
    fog: true,
    side: THREE.DoubleSide,
    defines: kabut ? { JENIS: jenis, KABUT: 1 } : { JENIS: jenis },
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uDalam: { value: new THREE.Color(dalam) },
      uDangkal: { value: new THREE.Color(dangkal) },
    },
    vertexShader: `
      attribute float aTepi;
      varying vec3 vP; varying vec3 vW; varying float vTepi;
      #include <fog_pars_vertex>
      void main() {
        vP = position; vTepi = aTepi;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uDalam, uDangkal;
      uniform float uT, uLampNight, uKabut;
      uniform vec4 uLamps[${N_LIGHTS}];
      varying vec3 vP; varying vec3 vW; varying float vTepi;
      #include <fog_pars_fragment>
      ${NOISE}
      float tinggi(vec2 p) {
        #if JENIS == 0
          vec2 q = vec2((p.x - (${FALL_X.toFixed(2)}) - 0.12 * sin(p.y * 1.3)) * 9.0, p.y * 2.6 + uT * 1.5);
          return aN(q) * 0.6 + aN(q * vec2(2.1, 2.4) + vec2(3.0, uT * 0.9)) * 0.4;
        #elif JENIS == 1
          float r = length(p - vec2(${FALL_X.toFixed(2)}, 1.62));
          return 0.5 + 0.28 * sin(r * 34.0 - uT * 5.0) * smoothstep(0.75, 0.1, r) + 0.4 * (aN(p * 11.0 + uT * 0.6) - 0.5);
        #else
          return aN(p * 3.2 + vec2(uT * 0.12, uT * 0.07)) * 0.6 + aN(p * 7.5 - uT * 0.1) * 0.4;
        #endif
      }
      void main() {
        vec2 p = vP.xz;
        float h = tinggi(p);
        float e = 0.02;
        vec2 g = vec2(tinggi(p + vec2(e, 0.0)) - h, tinggi(p + vec2(0.0, e)) - h) / e;
        vec3 n = normalize(vec3(-g.x * ${jenis === 2 ? '0.05' : '0.035'}, 1.0, -g.y * ${jenis === 2 ? '0.05' : '0.035'}));
        vec3 v = normalize(cameraPosition - vW);
        float tepi = clamp(vTepi, 0.0, 1.0);
        vec3 c = mix(uDalam, uDangkal, smoothstep(0.25, 0.95, tepi) * 0.8 + 0.2 * h);
        c *= mix(1.0, 0.3, uLampNight);
        // Langit: jingga siang-sore, ungu gelap malam.
        float fr = 0.04 + 0.5 * pow(1.0 - max(0.0, dot(n, v)), 3.0);
        c = mix(c, mix(vec3(0.95, 0.72, 0.52), vec3(0.09, 0.07, 0.2), uLampNight), fr);
        // Garis arus dan buih.
        float garis = smoothstep(${jenis === 2 ? '0.78, 0.9' : '0.62, 0.8'}, h);
        #if JENIS == 0
          float buih = 0.7 * smoothstep(0.86, 1.12, tepi + 0.35 * (aN(vec2(p.x * 16.0, p.y * 9.0 + uT * 1.7)) - 0.5));
          buih = max(buih, smoothstep(0.55, 0.85, h) * smoothstep(0.1, 1.1, p.y));
        #elif JENIS == 1
          float r2_ = length((p - vec2(${FALL_X.toFixed(2)}, 1.62)) * vec2(1.0, 1.3));
          float buih = smoothstep(0.42, 0.1, r2_ + 0.22 * (aN(p * 17.0 + vec2(0.0, uT * 2.2)) - 0.5));
        #else
          float buih = 0.55 * smoothstep(0.86, 1.0, tepi + 0.1 * (h - 0.5));
        #endif
        vec3 putih = mix(vec3(0.93, 0.98, 1.0), vec3(0.16, 0.24, 0.36), uLampNight);
        c = mix(c, putih, clamp(garis * 0.16 + buih * 0.7, 0.0, 0.9));
        // Kilau lampu di permukaan yang beriak.
        if (uLampNight > 0.01) {
          vec3 r = reflect(-v, n);
          vec3 kilau = vec3(0.0);
          for (int i = 0; i < ${N_LIGHTS}; i++) {
            vec3 d = uLamps[i].xyz - vW;
            float l2 = dot(d, d);
            if (l2 > 30.0) continue;
            vec3 dn = d / sqrt(l2);
            // Memanjang ke arah mata seperti pantulan di air sungguhan.
            float s = max(0.0, dot(normalize(vec3(r.x, r.y * 0.55, r.z)), normalize(vec3(dn.x, dn.y * 0.55, dn.z))));
            kilau += uLamps[i].w * (pow(s, 240.0) * 0.55 + 0.012 / (0.5 + l2));
          }
          c += vec3(1.0, 0.6, 0.26) * min(kilau, vec3(0.75)) * uLampNight;
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        #if defined(KABUT) && defined(USE_FOG)
          // Air memudar ke warna kabut sebelum sampai ke tepi belakangnya.
          vec2 dk = (p - vec2(${CRATER.x.toFixed(2)}, ${CRATER.z.toFixed(2)})) / vec2(${CRATER.lebar.toFixed(2)}, ${CRATER.dalam.toFixed(2)});
          float jauh = dk.y + 0.35 * abs(dk.x) + 0.3 * (aN(p * 1.3 + vec2(uT * 0.1, 0.0)) - 0.5);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, uKabut * smoothstep(-0.35, 0.95, jauh));
        #endif
      }`,
  });
  m.uniforms.uT = uAir;
  m.uniforms.uKabut = uKabut;
  m.uniforms.uLampNight = uNight;
  m.uniforms.uLamps = { value: LIGHTS };
  return m;
}
export const SUNGAI = bahanAir(0, '#14707f', '#3fa9a8');
export const KOLAM = bahanAir(1, '#1b7f8c', '#5cbfbb');
/** Mata air di puncak: tenang seperti danau, warnanya seperti sungai. */
export const SUMBER_AIR = bahanAir(2, '#14707f', '#3fa9a8');
/** Kolam air mancur di lapangan. */
export const AIR_MANCUR = bahanAir(2, '#2a8c9c', '#7cc9cb');
export const KAWAH = bahanAir(2, '#2fa9ab', '#6cc6bb', true);

/** aTepi untuk lingkaran: 0 di pusat, 1 di tepi. */
export function tepiLingkaran(g, r) {
  const p = g.attributes.position;
  const a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = Math.hypot(p.getX(i), p.getZ(i)) / r;
  g.setAttribute('aTepi', new THREE.BufferAttribute(a, 1));
  return g;
}

// ------------------------------------------------------------ rumput dasar

/** Tanah: belang rumput dan bintik tanah, supaya padangnya tidak hijau rata. */
export const TANAH_GLSL = `
  {
    vec2 q = vLampPos.xz;
    float a = bN(q * 0.75), b = bN(q * 2.6 + 7.0), c = bN(q * 15.0);
    float hijau = smoothstep(0.02, 0.1, diffuseColor.g - diffuseColor.r);
    vec3 muda = diffuseColor.rgb * vec3(1.26, 1.13, 0.72);
    vec3 tua = diffuseColor.rgb * vec3(0.62, 0.78, 0.66);
    vec3 r = mix(tua, muda, smoothstep(0.25, 0.75, a * 0.6 + b * 0.4));
    r *= 0.9 + 0.2 * c;
    // Hijau rumput asli lebih kusam dan kecokelatan.
    r = mix(vec3(dot(r, vec3(0.3, 0.6, 0.1))), r, 0.62) * vec3(0.86, 0.74, 0.62);
    r = mix(r, vec3(0.13, 0.095, 0.055), 0.5 * smoothstep(0.6, 0.9, b));
    diffuseColor.rgb = mix(diffuseColor.rgb * (0.9 + 0.2 * b), r, hijau);
  }`;

/** Batu tangga dan pijakan: bercak, retak halus, lumut di sela. */
export const BATU_GLSL = `
  {
    vec2 q = vLampPos.xz * 1.3 + vLampPos.y * vec2(1.1, -0.9);
    float b = bN(q * 5.0), c = bN(q * 21.0), l = bN(q * 2.3 + 4.0);
    diffuseColor.rgb *= 0.72 + 0.3 * b + 0.22 * c;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.19, 0.06), 0.65 * smoothstep(0.52, 0.8, l * 0.75 + c * 0.25));
  }`;

/**
 * Dinding putih yang menua (hanya warna terang): noda hujan turun dari tiap
 * lis, kusam di kaki dinding. `nat`: garis sambungan panel batu.
 */
const f3 = (v) => v.toFixed(4);
const dinding = ({ x, z }, lis, nat) => `
  {
    vec3 dp = vLampPos - vec3(${f3(BANDUNG.x)}, 0.0, ${f3(BANDUNG.z)});
    const vec2 R_ = vec2(${f3(Math.cos(BANDUNG.rotY))}, ${f3(Math.sin(BANDUNG.rotY))});
    vec3 lp = vec3(dp.x * R_.x - dp.z * R_.y - (${f3(x)}), dp.y, dp.x * R_.y + dp.z * R_.x - (${f3(z)}));
    vec3 ln = normalize(cross(dFdx(lp), dFdy(lp)));
    float terang = smoothstep(0.3, 0.5, min(diffuseColor.r, diffuseColor.b * 1.15));
    float tegak = 1.0 - smoothstep(0.4, 0.7, abs(ln.y));
    float u = abs(ln.x) > abs(ln.z) ? lp.z : lp.x;
    vec3 c = diffuseColor.rgb * mix(vec3(0.8, 0.81, 0.8), vec3(0.98, 0.97, 0.94), bN(vec2(u, lp.y) * 2.3));
    c *= 0.95 + 0.08 * bN(vec2(u, lp.y) * 24.0);
    ${nat ? `vec2 pq = tegak > 0.5 ? vec2(u, lp.y - 0.12) / vec2(0.36, 0.235) : lp.xz / vec2(0.3, 0.36);
    float brs = floor(pq.y);
    if (tegak > 0.5) pq.x += 0.5 * mod(brs, 2.0);
    c *= 0.9 + 0.13 * bH(vec2(floor(pq.x), brs) + 3.0);
    vec2 tp = (0.5 - abs(fract(pq) - 0.5)) * (tegak > 0.5 ? vec2(0.36, 0.235) : vec2(0.3, 0.36));
    float aa = fwidth(u) + fwidth(lp.y) + fwidth(lp.x) * 0.5;
    float garis = 1.0 - smoothstep(0.001, 0.0022 + aa, min(tp.x, tp.y));
    c *= 1.0 - 0.42 * garis * clamp(0.004 / (aa + 0.002), 0.2, 1.0);` : ''}
    float noda = 0.0;
    ${lis.map(([y, p]) => `if (lp.y < ${f3(y)}) noda = max(noda, (1.0 - smoothstep(0.0, ${f3(p)} * (0.35 + bN(vec2(u * 9.0, ${f3(y)}))), ${f3(y)} - lp.y)));`).join('\n    ')}
    float alur = 0.35 + 0.65 * smoothstep(0.3, 0.75, bN(vec2(u * 38.0, lp.y * 1.3)) * 0.6 + bN(vec2(u * 11.0, lp.y * 0.7 + 5.0)) * 0.4);
    c *= 1.0 - tegak * 0.42 * noda * alur * vec3(0.9, 0.95, 1.05);
    float kaki = (1.0 - smoothstep(0.08, 0.42, lp.y + 0.16 * bN(vec2(u * 7.0, 2.0)))) * tegak;
    c = mix(c, c * vec3(0.6, 0.6, 0.5), kaki * 0.75);
    diffuseColor.rgb = mix(diffuseColor.rgb, c, terang);
  }`;
/**
 * Toko dan stasiun tua: plester bergelombang, noda hujan yang turun dari
 * tepian, cat mengelupas sampai plesternya, kaki dinding lembap, dan atap berdebu.
 */
export const TOKO_TUA_GLSL = `
  vec3 nT = normalize(cross(dFdx(vLampPos), dFdy(vLampPos)));
  float tegakT = 1.0 - smoothstep(0.35, 0.7, abs(nT.y));
  // Koordinat di bingkai pulau: sumbu dominan, supaya dinding lengkung tidak berbintik.
  const vec2 RT = vec2(${f3(Math.cos(BANDUNG.rotY))}, ${f3(Math.sin(BANDUNG.rotY))});
  vec2 sT = vec2(vLampPos.x * RT.x - vLampPos.z * RT.y, vLampPos.x * RT.y + vLampPos.z * RT.x);
  vec2 aT = abs(vec2(nT.x * RT.x - nT.z * RT.y, nT.x * RT.y + nT.z * RT.x));
  vec2 pT = vec2(aT.x > aT.y ? sT.y : sT.x, vLampPos.y);
  float kupasT = 0.0;
  float terangT = 0.0;
  {
    vec3 c = diffuseColor.rgb;
    float terang = smoothstep(0.2, 0.5, min(c.r, min(c.g, c.b) * 1.15));
    terangT = terang;
    float besar = 0.6 * bN(pT * 2.3) + 0.4 * bN(pT * 5.9 + 3.0);
    c *= 0.9 + 0.18 * besar;
    float alur = 0.6 * bN(vec2(pT.x * 24.0, pT.y * 0.9)) + 0.4 * bN(vec2(pT.x * 57.0, pT.y * 1.8 + 4.0));
    float noda = smoothstep(0.5, 0.85, alur) * tegakT * (0.3 + 0.7 * bN(vec2(pT.x * 2.0, pT.y * 1.6 + 9.0)));
    c *= 1.0 - vec3(0.27, 0.29, 0.34) * noda * (0.4 + 0.6 * terang);
    // Cat mengelupas: lebih sering di dekat tanah, tepinya bergerigi dan gelap.
    float bidang = 0.5 * bN(pT * 4.3 + 11.0) + 0.3 * bN(pT * 11.0) + 0.2 * bN(pT * 31.0);
    float batas = 0.7 - 0.13 * (1.0 - smoothstep(0.1, 0.9, pT.y));
    kupasT = smoothstep(batas, batas + 0.02, bidang) * tegakT * terang;
    float bibir = smoothstep(batas - 0.03, batas, bidang) * tegakT * terang - kupasT;
    c = mix(c, vec3(0.36, 0.31, 0.25) * (0.8 + 0.4 * bN(pT * 60.0)), kupasT * 0.8);
    c *= 1.0 - 0.18 * bibir;
    float kaki = (1.0 - smoothstep(0.06, 0.46, pT.y + 0.16 * bN(vec2(pT.x * 6.0, 1.0)))) * tegakT;
    c *= 1.0 - kaki * vec3(0.24, 0.24, 0.32);
    float atas = smoothstep(0.6, 0.85, abs(nT.y)) * smoothstep(0.7, 1.0, pT.y);
    c = mix(c, c * 0.62 + vec3(0.045, 0.05, 0.028), atas * (0.35 + 0.5 * smoothstep(0.45, 0.75, bN(vLampPos.xz * 4.0))));
    diffuseColor.rgb = clamp(c, 0.0, 1.0);
  }`;
/** Relief plester (satuan dunia); bagian terkelupas sedikit masuk. */
export const TOKO_TIMBUL = '(0.0045 * bN(pT * 8.0) + 0.0012 * bN(pT * 24.0) - 0.004 * kupasT) * tegakT * terangT * (1.0 - smoothstep(3.0, 7.0, length(vViewPosition)))';
export const DINDING_JPO_GLSL = dinding(JPO, [[1.57, 0.4], [1.73, 0.2], [2.38, 0.35]], true);
export const DINDING_SATE_GLSL = dinding(SATE, [[0.8, 0.16], [1.33, 0.22], [1.58, 0.25]], false);

// ------------------------------------------------------------ jendela

/**
 * Beri tiap kaca (bagian geometri yang tersambung) koordinat dan benihnya
 * sendiri: aKaca = (u, v, benih, jenis); jenis 1 = jendela atas bertirai,
 * 2 = jendela lebar stasiun, 0 = etalase dan jam (kuning polos).
 */
export function geometriKaca(asal, { stasiun = false } = {}) {
  const g = asal.clone();
  const P = g.attributes.position;
  const I = g.index;
  const n = P.count;
  const ayah = Array.from({ length: n }, (_, i) => i);
  const cari = (i) => {
    while (ayah[i] !== i) i = ayah[i] = ayah[ayah[i]];
    return i;
  };
  // Titik kembar (beda normal) juga satu kaca.
  const sama = new Map();
  for (let i = 0; i < n; i++) {
    const k = `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`;
    if (sama.has(k)) ayah[cari(i)] = cari(sama.get(k));
    else sama.set(k, i);
  }
  const jml = I ? I.count : n;
  const at = (i) => (I ? I.getX(i) : i);
  for (let i = 0; i < jml; i += 3) {
    ayah[cari(at(i + 1))] = cari(at(i));
    ayah[cari(at(i + 2))] = cari(at(i));
  }
  const kaca = new Map();
  for (let i = 0; i < n; i++) {
    const r = cari(i);
    let K = kaca.get(r);
    if (!K) kaca.set(r, (K = { b: new THREE.Box3(), i: [] }));
    K.b.expandByPoint(new THREE.Vector3().fromBufferAttribute(P, i));
    K.i.push(i);
  }
  const a = new Float32Array(n * 4);
  let no = 0;
  for (const K of kaca.values()) {
    no++;
    const s = K.b.getSize(new THREE.Vector3());
    const bulat = K.i.length > 40 && Math.abs(Math.max(s.x, s.z) - s.y) < 0.05;
    const jenis = bulat || s.y < 0.2 ? 0 : stasiun ? 2 : K.b.min.y > 0.98 ? 1 : 0;
    const datarX = s.x >= s.z;
    const lebar = Math.max(datarX ? s.x : s.z, 1e-4);
    for (const i of K.i) {
      const u = ((datarX ? P.getX(i) - K.b.min.x : P.getZ(i) - K.b.min.z)) / lebar;
      a.set([u, (P.getY(i) - K.b.min.y) / Math.max(s.y, 1e-4), (no * 0.754877) % 1, jenis], i * 4);
    }
  }
  g.setAttribute('aKaca', new THREE.BufferAttribute(a, 4));
  return g;
}

const GLOW = new THREE.MeshStandardMaterial({ color: '#ffd99a', emissive: '#ffb65c', emissiveIntensity: 0.38, roughness: 0.4 });
GLOW.onBeforeCompile = (s) => {
  s.uniforms.uT = uAir;
  s.uniforms.uMalam = uNight;
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 aKaca;\nvarying vec4 vKaca;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKaca = aKaca;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec4 vKaca;\nuniform float uT, uMalam;')
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        vec2 k = vKaca.xy;
        float benih = vKaca.z, jenis = floor(vKaca.w + 0.5);
        vec3 f = vec3(1.0);
        if (jenis > 0.5) {
          // Langit-langit lebih terang dekat lampu, sudut ruangan lebih gelap.
          float lampu = length((k - vec2(0.5, 0.86)) * vec2(0.8, 1.0));
          f = mix(vec3(1.18, 1.12, 1.0), vec3(0.62, 0.5, 0.42), smoothstep(0.0, 1.0, lampu));
          if (jenis < 1.5) {
            // Sebagian kamar gelap, sebagian lebih hangat.
            f *= mix(1.0, 0.42, step(0.8, benih));
            f *= mix(vec3(1.0), vec3(1.06, 0.88, 0.7), step(0.45, benih));
            // Tirai kiri-kanan berlipit, bukaannya berbeda tiap jendela.
            float buka = 0.2 + 0.13 * fract(benih * 7.7);
            float sisi = min(k.x, 1.0 - k.x) + 0.05 * smoothstep(0.0, 0.9, 1.0 - k.y);
            float tirai = 1.0 - smoothstep(buka - 0.012, buka + 0.012, sisi);
            vec3 kain = mix(vec3(0.95, 0.66, 0.5), vec3(0.78, 0.74, 0.6), step(0.5, fract(benih * 3.3)));
            f = mix(f, kain * (0.62 + 0.24 * sin(sisi * 95.0)) * mix(1.0, 0.5, step(0.8, benih)), tirai);
          }
          // Bayangan orang sesekali lewat di balik kaca.
          float giliran = step(0.35, fract(benih * 5.1)) * step(benih, 0.8);
          float jalan = fract(uT * 0.021 + benih * 9.0) * 5.0 - 2.0;
          if (jenis > 1.5) jalan = fract(uT * 0.016 + benih * 9.0) * 3.0 - 1.0;
          vec2 o = (k - vec2(jalan, 0.0)) * vec2(jenis > 1.5 ? 2.6 : 1.0, 1.0);
          float badan = min(length((o - vec2(0.0, 0.56)) * vec2(1.25, 1.0)) - 0.12, length((o - vec2(0.0, 0.1)) * vec2(1.25, 0.8)) - 0.27);
          float muka = jenis < 1.5 ? smoothstep(0.17, 0.24, min(k.x, 1.0 - k.x)) : 1.0;
          f *= 1.0 - 0.6 * (1.0 - smoothstep(-0.02, 0.05, badan)) * giliran * muka;
        }
        diffuseColor.rgb *= mix(vec3(1.0), f, 0.9);
        totalEmissiveRadiance *= f;
      }`,
    );
};
GLOW.customProgramCacheKey = () => 'bandung-kaca';
export { GLOW };

export const batuLit = (warna, kasar = 0.95) => lampLit(new THREE.MeshStandardMaterial({ color: warna, roughness: kasar }));
