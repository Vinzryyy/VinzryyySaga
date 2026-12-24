/* Permata tempel: cahaya dibiaskan masuk, memantul di lapisan perak di belakangnya, lalu keluar lagi, dihitung untuk tiap titik layar. */
import {
  AdditiveBlending, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry,
  Quaternion, ShaderMaterial, Vector3,
} from 'three';
import { acakan, H_PERMATA, MUKA, permata } from './bentuk.js';

export const CAHAYA = {
  uL: { value: new Vector3(-.5, .82, .62).normalize() },
  uT: { value: 0 },
  uKertas: { value: new Color('#ff5fa8') },
  uKamera: { value: new Vector3() },
  uRasio: { value: 1 },
  uKuat: { value: 1 }
};
const RUANG = /* glsl */`
  uniform vec3 uL, uKertas; uniform float uT;
  float ka(vec3 d, vec3 n, vec3 u, vec2 s) { float t = dot(d, n); if (t <= .02) return 0.; vec3 v = cross(n, u), p = d/t; vec2 q = abs(vec2(dot(p, u), dot(p, v))); q = smoothstep(s, s*.82, q); return q.x*q.y; }
  float acak(vec2 p) { vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  vec3 ruang(vec3 d) {
    vec3 c = mix(uKertas*.55, vec3(.20, .16, .19), smoothstep(-.35, .12, d.y)); c = mix(c, vec3(.62, .58, .62), smoothstep(.25, 1., d.y));
    c += vec3(5.2)*ka(d, normalize(vec3(-.55, .72, .42)), normalize(vec3(.6, 0., .78)), vec2(.62, .36));
    c += vec3(3.4, 3.2, 3.6)*ka(d, normalize(vec3(.92, .25, .28)), vec3(0., 1., 0.), vec2(.95, .16));
    c += vec3(3.8, 3.4, 3.4)*ka(d, normalize(vec3(0., .8, -.62)), vec3(1., 0., 0.), vec2(.9, .16));
    c += vec3(3.0, 2.8, 2.9)*ka(d, normalize(vec3(.18, .30, 1.)), vec3(1., 0., 0.), vec2(.30, .22));
    c += vec3(2.6, 1.6, 2.1)*ka(d, normalize(vec3(-.9, -.05, .3)), vec3(0., 1., 0.), vec2(.8, .1));
    vec2 g = vec2(atan(d.z, d.x)*3.2, d.y*4.6), i = floor(g), f = fract(g)-.5; float r = acak(i+7.); c += vec3(15.)*step(.72, r)*smoothstep(.17, .10, length(f))*step(-.55, d.y); // lampu-lampu kecil
    float k = dot(d, uL); c += vec3(70., 66., 62.)*smoothstep(.9968, .9984, k); return c;
  }`;
const bahan = () => new ShaderMaterial({
  uniforms: { ...CAHAYA, uRedup: { value: 0 } },
  vertexShader: /* glsl */`
    attribute vec4 aKet; varying vec3 vP, vV; flat varying vec3 vN, vW; flat varying vec4 vK; flat varying mat3 vB;
    void main() { mat4 M = modelMatrix*instanceMatrix; vec3 e = vec3(length(M[0].xyz), 0., 0.); mat3 B = mat3(M)/e.x; vec4 P = instanceMatrix*vec4(position*(1.+.42*smoothstep(.55, 1., aKet.y)), 1.); P.xyz += normalize(mat3(instanceMatrix)*vec3(0., 1., 0.))*aKet.x; P = modelMatrix*P; vP = position; vN = normal; vB = B; vV = transpose(B)*(cameraPosition-P.xyz)/e.x; vK = aKet;
      #ifdef USE_INSTANCING_COLOR
      vW = instanceColor;
      #else
      vW = vec3(1.);
      #endif
      gl_Position = projectionMatrix*viewMatrix*P; }`,
  fragmentShader: /* glsl */`
    uniform float uRedup; varying vec3 vP, vV; flat varying vec3 vN, vW; flat varying vec4 vK; flat varying mat3 vB; ${RUANG}
    const float H = ${H_PERMATA.toFixed(3)};
    vec3 muka(vec2 p) { float r = length(p), a = atan(p.y, p.x); if (r < .5) return vec3(0., 1., 0.); float s = (floor(a/.785398)+.5)*.785398; if (r < .76) return normalize(vec3(cos(s)*.62, 1., sin(s)*.62)); s = (floor(a/.392699)+.5)*.392699; return normalize(vec3(cos(s)*1.35, 1., sin(s)*1.35)); }
    void main() {
      vec3 V = normalize(vV), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float c = clamp(dot(N, V), 0., 1.), F = .05+.95*pow(1.-c, 5.);
      vec3 R = vB*reflect(-V, N), depan = ruang(R), T = refract(-V, N, 1./1.56), w = vW;
      float t = (vP.y+.02)/max(.12, -T.y); vec3 P = vP+T*t; float a = atan(P.z, P.x), s = (floor(a/.785398+.5))*.785398; vec3 nb = normalize(vec3(cos(s)*.30, 1., sin(s)*.30)*vec3(step(.2, length(P.xz)), 1., step(.2, length(P.xz)))); // lapisan perak bersudut
      T = reflect(T, nb); T.y = abs(T.y); float t2 = (H*.72-P.y)/max(.15, T.y); vec3 Q = P+T*t2; vec3 nk = -muka(Q.xz); if (dot(T, nk) > 0.) nk = -nk; vec3 dalam = vec3(0.); float jalan = t+t2;
      for (int k = 0; k < 3; k++) { vec3 E = refract(T, nk, 1.545+.022*float(k)); if (dot(E, E) < .01) { vec3 b = reflect(T, nk); b.y = -b.y; E = b; dalam[k] = ruang(vB*E)[k]*.55; } else dalam[k] = ruang(vB*E)[k]; }
      vec3 serap = pow(max(w, vec3(.012)), vec3(.55+.55*jalan)); float h = dot(R, vec3(.7, 1.3, .4))*2.2+vK.w*6.; vec3 ab = .62+.38*cos(6.2832*(h+vec3(0., .33, .67)));
      vec3 o = dalam*serap*.92+depan*mix(vec3(1.), ab, .75)*(F+.075); o += w*w*.05; // cahaya dari permata tetangga
      o *= mix(1., .45, smoothstep(.80, 1.02, length(vP.xz))*(1.-smoothstep(.0, .3, vP.y/H))); o = mix(o, vec3(dot(o, vec3(.3, .5, .2)))*vec3(.20, .12, .16)+o*.10, uRedup*(1.-smoothstep(0., .5, vK.y))); o *= 1.+.55*uRedup*smoothstep(0., .5, vK.y); o *= 1.+.9*vK.z;
      gl_FragColor = vec4(o, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});

/** Bintang kecil yang menyala saat satu muka permata pas memantulkan lampu utama ke kamera. */
const bahanBintang = () => new ShaderMaterial({
  uniforms: { ...CAHAYA, uUkur: { value: 1 }, uRedup: { value: 0 } },
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  vertexShader: /* glsl */`
    attribute vec4 aKet; uniform vec3 uL; uniform float uRasio, uUkur, uRedup, uKuat; varying vec2 vQ; varying float vA; varying vec3 vC; const vec3 MK[9] = vec3[9](${MUKA.map(m => `vec3(${m.map(x => x.toFixed(4)).join(',')})`).join(',')});
    void main() { mat4 M = modelMatrix*instanceMatrix; float e = length(M[0].xyz); mat3 B = mat3(M)/e; vec3 P = (M*vec4(0., ${H_PERMATA.toFixed(2)}, 0., 1.)).xyz+B[1]*(aKet.x+.02), V = normalize(cameraPosition-P), h = normalize(V+uL); float s = 0.; for (int i = 0; i < 9; i++) s = max(s, dot(B*MK[i], h)); s = smoothstep(.9945, .9996, s)*step(.02, dot(B[1], V)); s = max(s, aKet.z*.9); s *= (.35+.65*fract(aKet.w*17.3))*(1.-uRedup*(1.-smoothstep(0., .5, aKet.y)))*uKuat; s = max(s, .95*smoothstep(.55, 1., aKet.y));
      vQ = position.xy*2.; vA = s; vC = mix(vec3(1.), .6+.4*cos(6.28*(aKet.w+vec3(0., .33, .67))), .28); vec4 C = projectionMatrix*viewMatrix*vec4(P, 1.); float u = (.20+.95*s)*uUkur*sqrt(e/.16); C.xy += position.xy*vec2(uRasio, 1.)*u*projectionMatrix[1][1]; C.z -= .02; gl_Position = s < .015 ? vec4(2., 2., 2., 1.) : C; }`,
  fragmentShader: /* glsl */`varying vec2 vQ; varying float vA; varying vec3 vC; void main() { vec2 q = abs(vQ); float r = length(vQ), i = exp(-q.y*34.)*pow(max(0., 1.-q.x), 3.)+exp(-q.x*34.)*pow(max(0., 1.-q.y), 3.); i = i*.9+exp(-r*r*70.)*1.3+.13*exp(-r*r*9.)*max(0., 1.-r); gl_FragColor = vec4(vC*i*min(1.4, vA*1.6), 1.); }`
});
const a = new Vector3();
const Y = new Vector3(0, 1, 0);
const q = new Quaternion();
const p = new Quaternion();
const M = new Matrix4();
const S = new Vector3();

/** titik: [x, y, z, nx, ny, nz, jari-jari, warna] */
export function kelompok(titik, benih = 3) {
  const n = titik.length;
  const ac = acakan(benih);
  const g = permata();
  const m = new InstancedMesh(g, bahan(), n);
  const ket = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
  const w = new Color();
  ket.setUsage(DynamicDrawUsage);
  titik.forEach(([x, y, z, nx, ny, nz, r, c], i) => {
    a.set(nx + (ac() - .5) * .11, ny + (ac() - .5) * .11, nz + (ac() - .5) * .11).normalize();
    q.setFromUnitVectors(Y, a);
    p.setFromAxisAngle(Y, ac() * 6.2832);
    q.multiply(p);
    M.compose(new Vector3(x, y, z), q, S.set(r, r, r));
    m.setMatrixAt(i, M);
    m.setColorAt(i, w.set(c));
    ket.setXYZW(i, 0, 0, 0, ac());
  });
  g.setAttribute('aKet', ket);
  m.frustumCulled = false;
  const b = new InstancedMesh(new PlaneGeometry(2, 2).setAttribute('aKet', ket), bahanBintang(), n);
  b.instanceMatrix = m.instanceMatrix;
  b.frustumCulled = false;
  b.renderOrder = 20;
  return { batu: m, bintang: b, ket };
}
