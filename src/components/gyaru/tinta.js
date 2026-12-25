/* Pena glitter: tinta gel putih penuh serpihan yang berkilat kalau cahaya atau kursor bergerak. */
import { Color, DoubleSide, LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, CanvasTexture, Vector2 } from 'three';
import { kanvasTulisan, susun, titik } from '../wrapped/huruf.js';

export const ARAH = { uArah: { value: new Vector2() }, uT: { value: 0 } };
export const GLITTER = /* glsl */ `
  uniform vec2 uArah; uniform float uT;
  vec3 h3(vec2 p) { vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973)); q += dot(q, q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
  vec3 serpih(vec2 p, vec3 dasar) { // p dalam ukuran butir
    vec3 w = dasar, hv = normalize(vec3(uArah*1.1+vec2(.25*sin(uT*.31), .22*cos(uT*.27)), 1.)); for (int k = 0; k < 2; k++) { vec2 q = p*(k == 0 ? 1. : .43)+float(k)*17.3, i = floor(q); vec3 r = h3(i); vec2 f = fract(q)-.5-(r.xy-.5)*.4; float ada = smoothstep(.52, .30, length(f)), kl = dot(normalize(vec3((r.zx-.5)*1.5, 1.)), hv); vec3 pl = .82+.18*cos(6.2832*(r.y+vec3(0., .33, .67))); w = mix(w, dasar*(.70+.34*kl)*pl, ada*.62); w += pl*ada*pow(max(kl, 0.), k == 0 ? 90. : 160.)*(k == 0 ? .75 : 1.5); } return w; }`;

const bahan = (tekstur, o) =>
  new ShaderMaterial({
    uniforms: {
      ...ARAH,
      tulis: { value: tekstur },
      uMaju: { value: 1 },
      uUkur: { value: new Vector2(o.w, o.h) },
      uButir: { value: o.butir },
      uTinta: { value: new Color().setStyle(o.tinta, '') },
      uTepi: { value: new Color().setStyle(o.tepi, '') },
      uAda: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    depthTest: !o.layar,
    side: DoubleSide,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
    uniform sampler2D tulis; uniform float uMaju, uButir, uAda; uniform vec2 uUkur; uniform vec3 uTinta, uTepi; varying vec2 vUv; ${GLITTER}
    void main() { vec3 s = texture2D(tulis, vUv).rgb; float b = smoothstep(uMaju+.010, uMaju-.006, s.g), inti = s.r*b, tepi = s.b*b; if (tepi < .004) discard; vec2 e = 3.2/uUkur;
      vec2 g = vec2(texture2D(tulis, vUv+vec2(e.x, 0.)).r-texture2D(tulis, vUv-vec2(e.x, 0.)).r, texture2D(tulis, vUv+vec2(0., e.y)).r-texture2D(tulis, vUv-vec2(0., e.y)).r); vec3 n = normalize(vec3(-g, .8)); float l = dot(n, normalize(vec3(-.5, .75, .55)));
      vec3 c = serpih(vUv*uUkur/uButir, uTinta)*(.80+.30*l)+.35*pow(max(l, 0.), 14.); gl_FragColor = vec4(mix(uTepi, c, inti), tepi*uAda); }`,
  });

/** Goresan bebas dari path SVG, seukuran dengan huruf. */
const jalur = (L) => {
  const G = L.map((d) => titik(d));
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const g of G)
    for (const [x, y] of g) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  return { G, x0, y0, x1, y1 };
};

/** Tulisan tangan glitter. Hasilnya satu bidang selebar o.lebar (satuan bebas) dengan titik nol di tengah. */
export function tulisan(
  baris,
  { tinta = '#fbeef5', tepi = '#a1084f', butir = 3.2, skala = 1.5, tebal = 21, lebarTepi = 12, layar = false, ...sus } = {},
) {
  const S = sus.jalur ? jalur(sus.jalur) : susun(baris, sus),
    K = kanvasTulisan(S, { skala, tebal, tepi: lebarTepi }),
    t = new CanvasTexture(K.kanvas);
  t.minFilter = t.magFilter = LinearFilter;
  t.generateMipmaps = false;
  const m = new Mesh(new PlaneGeometry(1, 1), bahan(t, { w: K.w, h: K.h, tinta, tepi, butir: (butir * skala) / 1.5, layar }));
  m.userData = { w: K.lebar, h: K.tinggi, total: K.total, x: (S.x0 + S.x1) / 2, y: (S.y0 + S.y1) / 2 };
  m.renderOrder = 30;
  m.frustumCulled = false;
  return m;
}
