/**
 * Udara Pulau Bandung: selalu seperti baru selesai hujan. Pagi sudah agak
 * kering; sore dan malam jalannya basah dan memantulkan toko dan lampunya.
 * Modul murni + uniform bersama; yang menggerakkan UdaraBandung.jsx.
 */
import * as THREE from 'three';
import { BANDUNG, TOKO } from './bandung';

const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Basahnya jalan 0..1 menurut jam. */
export const basahPada = (jam) => 0.6 + 0.4 * Math.max(sm(12, 15, jam), 1 - sm(4, 7, jam));
/** Hangatnya cahaya kabut 0..1: paling terasa sore, hilang malam. */
export const hangatPada = (jam) => sm(5, 6.5, jam) * (1 - sm(17.8, 18.8, jam)) * (0.55 + 0.45 * sm(13.5, 15.5, jam));

export const uBasah = { value: 0.8 };
export const uKaki = { value: new THREE.Color('#e8cfae') }; // langit di kaki cakrawala
export const uAtas = { value: new THREE.Color('#8fb0cc') };
export const uRiak = { value: 0 };

const f = (v) => v.toFixed(4);
const WARNA = ['vec3(.42,.12,.10)', 'vec3(.10,.27,.22)', 'vec3(.12,.13,.34)', 'vec3(.45,.20,.10)'];
/**
 * Tambahan shader untuk permukaan jalan (lampLit, opsi `genang`): genangan tak
 * beraturan yang memantulkan langit, muka toko Braga (bidang z tetap, digambar
 * dari angka), dan lampu yang memanjang ke arah mata.
 */
export const GENANG = {
  kepala: 'uniform float uBasah, uRiak; uniform vec3 uKaki, uAtas; float genangan = 0.0; float basahDi = 0.0;',
  warna: `
  {
    vec3 gn = normalize(cross(dFdx(vLampPos), dFdy(vLampPos)));
    float gelap = 1.0 - smoothstep(0.2, 0.42, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)));
    basahDi = smoothstep(0.92, 0.98, abs(gn.y)) * uBasah;
    float g = bN(vLampPos.xz * vec2(0.9, 1.3)) * 0.62 + bN(vLampPos.xz * 3.1 + 9.0) * 0.38;
    genangan = smoothstep(0.55 - 0.1 * uBasah, 0.72 - 0.1 * uBasah, g) * basahDi * (0.45 + 0.55 * gelap);
    diffuseColor.rgb *= 1.0 - basahDi * (0.2 + 0.26 * genangan);
  }`,
  kilap: 'roughnessFactor = mix(roughnessFactor * (1.0 - 0.4 * basahDi), 0.12, genangan);',
  pantul: (n) => `
  if (basahDi > 0.01) {
    vec3 v = normalize(vLampPos - cameraPosition);
    vec2 r2 = vec2(bN(vLampPos.xz * 24.0 + uRiak), bN(vLampPos.xz * 24.0 + 40.0 - uRiak)) - 0.5;
    vec3 r = normalize(vec3(v.x + 0.02 * r2.x, abs(v.y) + 0.012, v.z + 0.02 * r2.y));
    float fr = 0.07 + 0.93 * pow(1.0 - r.y, 4.0);
    vec3 langit = mix(uKaki, uAtas, smoothstep(0.02, 0.75, r.y));
    vec2 dp = vLampPos.xz - vec2(${f(BANDUNG.x)}, ${f(BANDUNG.z)});
    const vec2 q = vec2(${f(Math.cos(BANDUNG.rotY))}, ${f(Math.sin(BANDUNG.rotY))});
    vec2 lp = vec2(dp.x * q.x - dp.y * q.y, dp.x * q.y + dp.y * q.x);
    vec2 lr = vec2(r.x * q.x - r.z * q.y, r.x * q.y + r.z * q.x);
    float jarak = (-1.62 - lp.y) / max(lr.y, 0.001);
    if (lr.y > 0.0 && lp.y < -1.62 && lp.y > -3.9) {
      vec2 h = vec2(lp.x + lr.x * jarak, r.y * jarak);
      vec3 dinding = vec3(0.5, 0.43, 0.33);
      vec3 kanopi = vec3(0.3);
      float ada = 0.0;
      ${TOKO.map(([, x], i) => `if (abs(h.x - (${f(x)})) < 0.88) { ada = 1.0; kanopi = ${WARNA[i]}; h.x -= ${f(x)}; }`).join('\n      ')}
      vec3 kaca = mix(vec3(0.12, 0.13, 0.14), vec3(1.25, 0.72, 0.3), 0.18 + 0.82 * uLampNight);
      vec3 c = dinding * mix(1.0, 0.16, uLampNight);
      c = mix(c, kaca, smoothstep(0.72, 0.66, abs(h.x)) * smoothstep(0.16, 0.2, h.y) * smoothstep(0.86, 0.8, h.y));
      vec3 lajur = mix(kanopi, vec3(0.75, 0.7, 0.6), step(0.5, fract(h.x * 4.5))) * mix(1.0, 0.35, uLampNight);
      c = mix(c, lajur, smoothstep(0.86, 0.88, h.y) * smoothstep(1.1, 1.08, h.y));
      c = mix(c, kaca, smoothstep(0.1, 0.07, abs(abs(h.x) - 0.36)) * smoothstep(1.24, 1.27, h.y) * smoothstep(1.62, 1.59, h.y));
      langit = mix(langit, c, ada * smoothstep(1.98, 1.9, h.y));
    }
    float kuat = clamp(fr * (genangan + 0.16 * basahDi) * 1.15, 0.0, 0.62 + 0.25 * uLampNight);
    outgoingLight = mix(outgoingLight, langit, kuat);
    if (uLampNight > 0.01) {
      vec3 kilau = vec3(0.0);
      for (int i = 0; i < ${n}; i++) {
        vec3 d = uLamps[i].xyz - vLampPos;
        float l2 = dot(d, d);
        if (l2 > 34.0) continue;
        vec3 dn = d / sqrt(l2);
        float s = max(0.0, dot(normalize(vec3(r.x, r.y * 0.45, r.z)), normalize(vec3(dn.x, dn.y * 0.45, dn.z))));
        kilau += uLamps[i].w * pow(s, 180.0) * vec3(1.0, 0.62, 0.28);
      }
      outgoingLight += min(kilau, vec3(1.1)) * uLampNight * (0.16 * basahDi + 0.7 * genangan);
    }
  }`,
};
