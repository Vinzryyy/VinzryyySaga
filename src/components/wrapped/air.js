/* Air: cahaya kaustik yang dihitung dari gelombang di permukaannya, pasir berkilau di dasar, sinar dari atas, gelembung, dan plankton.
   Kaustik digambar ulang tiap bingkai ke satu gambar kecil, lalu dipakai semua benda, jadi cahayanya jatuh di tempat yang sama. */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, HalfFloatType,
  InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, OneFactor,
  OrthographicCamera, PlaneGeometry, Points, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, ShadowMaterial,
  SphereGeometry, Vector2, Vector3, Vector4, WebGLRenderTarget,
} from 'three';
import { acakan } from './bentuk.js';
import { DUYUNG_Y, KERANG_X, KOPER_X } from './tetapan.js';

const UBIN = 17; // satu petak kaustik = 17 cm
export const AIR = {
  uKaus: { value: null },
  uKausKuat: { value: 1 },
  uArahC: { value: new Vector3(-.5, .82, .62).normalize() },
  uJam: { value: 0 },
  uMalam: { value: 0 }
};
export const KAUS = /* glsl */`uniform sampler2D uKaus; uniform float uKausKuat, uMalam, uJam; uniform vec3 uArahC; float kaus(vec3 w) { vec2 p = (w.xz-uArahC.xz/uArahC.y*w.y)/${UBIN.toFixed(1)}; return texture2D(uKaus, p, .8).r*3.3+texture2D(uKaus, p, 3.8).r*1.7; }`;

/** Gelombang [kx, ky] harus bulat supaya petaknya menyambung ke segala arah. */
const GELOMBANG = [[1, 2], [-2, 1], [3, 1], [-1, 3], [2, -3], [4, 1], [-3, -3], [1, -5], [5, -2], [-4, 4], [6, 2], [-2, 6], [7, -3]].map(([x, y], i) => {
  const k = Math.hypot(x, y);
  return [x, y, .43 * (1 - .030 * i) / (39.478 * k * k), 1.05 * Math.sqrt(k) * (i % 2 ? 1 : -1)];
});

export function buatKaustik(R, ukuran = 1024, petak = 190) {
  const rt = new WebGLRenderTarget(ukuran, ukuran, {
    type: HalfFloatType,
    format: RGBAFormat,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    wrapS: RepeatWrapping,
    wrapT: RepeatWrapping,
    anisotropy: 8
  });
  const riak = Array.from({ length: 6 }, () => new Vector4(0, 0, 99, 0));
  const S = new Scene();
  const K = new OrthographicCamera(-.5, .5, .5, -.5, -1, 1);
  const m = new ShaderMaterial({
    uniforms: { uT: { value: 0 }, uRiak: { value: riak } },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    vertexShader: /* glsl */`uniform float uT; uniform vec4 uRiak[6]; varying float vI; const vec4 G[${GELOMBANG.length}] = vec4[](${GELOMBANG.map(g => `vec4(${g.map(x => x.toFixed(6)).join(',')})`).join(',')});
      vec2 lereng(vec2 p) { vec2 g = vec2(0.); for (int i = 0; i < ${GELOMBANG.length}; i++) g += G[i].z*6.28318*G[i].xy*cos(6.28318*dot(G[i].xy, p)+G[i].w*uT+float(i)*2.4);
        for (int i = 0; i < 6; i++) { if (uRiak[i].z > 4.) continue; vec2 d = p-uRiak[i].xy; d -= floor(d+.5); float r = length(d), u = (r-.01-uRiak[i].z*.21)/.024, e = exp(-u*u)*uRiak[i].w*exp(-uRiak[i].z*1.15)*smoothstep(0., .08, uRiak[i].z); g += d/max(r, 1e-4)*e*(-2.4*sin(u*2.4)-2.*u*cos(u*2.4))*.0062; } return g; }
      void main() { vec2 p = position.xy; const float e = .004; vec2 a = p-lereng(p), b = p+vec2(e, 0.)-lereng(p+vec2(e, 0.)), c = p+vec2(0., e)-lereng(p+vec2(0., e)); vec2 dx = (b-a)/e, dy = (c-a)/e; vI = 1./max(abs(dx.x*dy.y-dx.y*dy.x), .10); gl_Position = projectionMatrix*vec4(a, 0., 1.); }`,
    fragmentShader: 'varying float vI; void main() { gl_FragColor = vec4(vec3(vI*.2), 1.); }'
  });
  const q = new Mesh(new PlaneGeometry(1.34, 1.34, petak, petak), m);
  q.frustumCulled = false;
  S.add(q);
  AIR.uKaus.value = rt.texture;
  let no = 0;
  return {
    rt,
    riak,
    sentuh(x, z, kuat = 1) {
      riak[no++ % 6].set(x / UBIN, z / UBIN, 0, kuat);
    },
    bergerak: () => riak.some(r => r.z < 4),
    gambar(t, dt = 0) {
      m.uniforms.uT.value = t;
      for (const r of riak) {
        r.z = Math.min(99, r.z + dt);
      }
      const lama = R.getRenderTarget();
      const a = R.autoClear;
      const s = R.shadowMap.autoUpdate;
      const n = R.shadowMap.needsUpdate;
      const w = R.getClearColor(new Color());
      const v = R.getClearAlpha();
      R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false;
      R.setClearColor(0, 1);
      R.autoClear = true;
      R.setRenderTarget(rt);
      R.render(S, K);
      R.setRenderTarget(lama);
      R.autoClear = a;
      R.shadowMap.autoUpdate = s;
      R.shadowMap.needsUpdate = n;
      R.setClearColor(w, v);
    }
  };
}

/** Bahan bawaan three.js yang ikut kena cahaya air. ket: atribut aKet per contoh (naik, menyala, kilat, acak). kilau: serpihan glitter di dalam resin. */
export function basahi(m, { ket = false, kilau = 0, butir = 24, pendar = 0, redup = null, uvKilau = false, aurora = 0 } = {}) {
  const U = { ...AIR, uRedup: redup || { value: 0 } };
  m.userData.u = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vDunia; varying vec3 vLokal; ${ket ? 'attribute vec4 aKet; varying vec4 vKet;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvLokal = ${uvKilau ? 'vec3(uv, 0.)' : 'position'}; ${ket ? 'vKet = aKet; transformed *= 1.+.30*smoothstep(.55, 1., aKet.y); transformed.y += aKet.x;' : ''}`).replace('#include <project_vertex>', '#include <project_vertex>\nvDunia = (inverse(viewMatrix)*mvPosition).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vDunia; varying vec3 vLokal; uniform float uRedup; ${ket ? 'varying vec4 vKet;' : ''} ${KAUS}
      vec3 acak3(vec2 p) { vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973)); q += dot(q, q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
      float kerlip(vec2 p, vec3 V, vec3 N) { float o = 0.; for (int k = 0; k < 2; k++) { vec2 q = p*(k == 0 ? 1. : .47)+float(k)*19.1, i = floor(q), f = fract(q)-.5; vec3 r = acak3(i); f -= (r.xy-.5)*.4; float ada = smoothstep(.34, .16, length(f)); vec3 n = normalize(N+(r.zxy-.5)*1.3); o += ada*pow(max(dot(n, normalize(V+uArahC)), 0.), 130.)*(k == 0 ? 2.2 : 3.6); } return o; }`).replace('#include <metalnessmap_fragment>', /* glsl */`#include <metalnessmap_fragment>
        ${aurora ? `{ vec3 Va = normalize(cameraPosition-vDunia), Na = normalize((vec4(normalize(vNormal), 0.)*viewMatrix).xyz); float c = max(dot(Va, Na), 0.); ${ket ? 'float pj = vLokal.z; diffuseColor.rgb *= mix(.42, 1.10, smoothstep(.10, .82, pj));' : ''} vec3 pl = .5+.5*cos(6.28318*(c*1.15+vDunia.x*.10+vDunia.z*.07+${ket ? 'pj*.35+vKet.w*.12' : '0.'}+vec3(.02, .36, .70))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*.45+pl*.62, ${aurora.toFixed(3)}*(.35+.65*(1.-c)${ket ? '*(.4+.6*pj)' : ''})); }` : ''}`).replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
        float kk = mix(1., .30+.70*kaus(vDunia), uKausKuat); reflectedLight.directDiffuse *= kk; reflectedLight.directSpecular *= mix(1., kk, .6);
        #ifdef USE_CLEARCOAT
        clearcoatSpecularDirect *= mix(1., kk, .5);
        #endif`).replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        { vec3 Vd = normalize(cameraPosition-vDunia), Nd = normalize((vec4(normal, 0.)*viewMatrix).xyz); ${kilau ? `float kr = kerlip(${uvKilau ? 'vLokal.xy' : 'vLokal.xz'}*${butir.toFixed(1)}${ket ? '+floor(vKet.w*97.)*7.' : ''}, Vd, Nd); totalEmissiveRadiance += kr*${kilau.toFixed(3)}*mix(vec3(1.), diffuseColor.rgb, .35)*(1.-.6*uMalam);` : ''}
        ${ket ? `float nyala = smoothstep(0., .5, vKet.y); totalEmissiveRadiance += diffuseColor.rgb*(vKet.z*.9+.16*nyala*uRedup); totalEmissiveRadiance += diffuseColor.rgb*uMalam*${pendar.toFixed(3)}*(.55+.45*sin(uJam*1.3+vKet.w*6.283))*(.35+.65*pow(1.-max(dot(Vd, Nd), 0.), 1.5)+vKet.y*2.6);` : pendar ? `totalEmissiveRadiance += diffuseColor.rgb*uMalam*${pendar.toFixed(3)};` : ''} }`).replace('#include <opaque_fragment>', `${ket ? 'outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(.3, .5, .2)))*vec3(.42, .52, .58)+outgoingLight*.12, uRedup*(1.-smoothstep(0., .5, vKet.y)));' : ''}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `air${[+ket, kilau, butir, pendar, +uvKilau, aurora]}`;
  return m;
}

// ---------- dasar dan latar
/** Warna layar menjadi nilai cahaya; laut() di bawah melengkungkannya kembali. */
export const cahayaDari = h => [1, 3, 5].map(i => {
  const y = Math.min(.985, parseInt(h.slice(i, i + 2), 16) / 255);
  return .155 * y / (1.019 - y);
});
export const LATAR = {
  uAir1: { value: new Vector3(.4, .9, .85) },
  uAir2: { value: new Vector3(.1, .7, .75) },
  uPasir: { value: new Vector3(1, .75, .85) },
  uGelap: { value: new Vector3(.2, .1, .2) },
  uRasio: { value: 1 },
  uPusat: { value: new Vector3() },
  uSinar: { value: 1 },
  uArah: { value: new Vector2() },
  // air dekat permukaan, tempat duyungnya. uLaut: [atas, tengah, dasar, matahari]; uTurun: sudah sejauh mana kamera turun, dalam tinggi layar
  uMuka: { value: 0 },
  uLaut: { value: [0, 1, 2, 3].map(() => new Vector3()) },
  uSurya2: { value: new Vector2(.3, .6) },
  uTurun: { value: 0 },
  // di belakang tulisannya airnya lebih dalam. uTeks: [tepi kanan, tepi atas] di layar, seberapa gelap, lebar peralihannya ke samping
  uTeks: { value: new Vector4(2, -2, 1, 1) }
};
export const LANGIT = /* glsl */`uniform vec3 uAir1, uAir2, uLaut[4]; uniform vec4 uTeks; uniform vec2 uSurya2; uniform float uRasio, uSinar, uMuka, uTurun; float acak1(vec2 p) { vec3 a = fract(vec3(p.xyx)*.1031); a += dot(a, a.yzx+33.33); return fract((a.x+a.y)*a.z); }
  float halus1(float x) { float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(acak1(vec2(i, 3.7)), acak1(vec2(i+1., 3.7)), f); }
  float kisi(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(acak1(i), acak1(i+vec2(1., 0.)), f.x), mix(acak1(i+vec2(0., 1.)), acak1(i+vec2(1., 1.)), f.x), f.y); }
  vec3 laut(vec2 q) {
    vec2 p = vec2(q.x*uRasio, q.y)*.5-vec2(0., uTurun), d = p-uSurya2; float y = p.y+.5+.05*sin(q.x*1.3+uJam*.07), r = length(d*vec2(.78, 1.));
    vec3 c = mix(mix(uLaut[2], uLaut[1], smoothstep(-.05, .6, y)), uLaut[0], pow(smoothstep(.42, 1.25, y), 1.5)), sj = uLaut[0]*.85+uLaut[3]*.10; c = mix(c, uLaut[0]*1.1, .60*exp(-r*r*2.8)); c += uLaut[3]*.62*exp(-r*r*24.)+sj*.22*exp(-r*r*5.);
    float a = atan(d.x, -d.y), s = halus1(a*8.+uJam*.055)*.55+halus1(a*19.-uJam*.08+7.)*.3+halus1(a*43.+uJam*.12+3.)*.15; s = pow(smoothstep(.34, .95, s), 1.8)*smoothstep(1.5, .1, r)*(1.-exp(-r*4.)); c += sj*s*.75;
    float e = p.y-.10; if (e > 0.) { float z = .2/e; vec2 w = vec2((p.x-uSurya2.x)*z*1.1, z*1.6); w += .12*vec2(kisi(w*1.7+uJam*.2), kisi(w*1.7-uJam*.17+9.)); float k = texture2D(uKaus, w*.42).r*1.5+texture2D(uKaus, w*.19+.3).r*1.2; c += mix(uLaut[0], uLaut[3], .35)*max(0., k-.42)*exp(-z*.78)*1.5*mix(.45, 1.2, exp(-r*1.4)); c = mix(c, uLaut[0]*1.15, .45*smoothstep(.2, .55, p.y)*exp(-r*.9)); }
    c *= .90+.32*kisi(p*3.+vec2(uJam*.03, -uJam*.05))*kisi(p*7.-uJam*.04); c *= mix(1., uTeks.z, smoothstep(uTeks.y+.42, uTeks.y-.25, q.y)*smoothstep(uTeks.x+uTeks.w, uTeks.x-.15, q.x)); c = max(c, 0.); return c/(c+.155)*1.019;
  }
  vec3 langit(vec2 q) { vec3 c = vec3(0.); if (uMuka < 1.) { c = mix(uAir1, uAir2, smoothstep(-.35, 1.05, q.y)); vec2 d = vec2((q.x+.55)*uRasio, 2.3-q.y); float a = atan(d.x, d.y), s = halus1(a*9.+uJam*.05)*.5+halus1(a*21.-uJam*.07)*.32+halus1(a*47.+uJam*.09)*.18; s = smoothstep(.42, .86, s)*smoothstep(-1., .9, q.y); c += s*uSinar*(vec3(1.)-c)*.42; } if (uMuka > 0.) c = mix(c, laut(q), uMuka); return c+(acak1(gl_FragCoord.xy)-.5)/170.; }`;

export function buatDasar() {
  const latar = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { ...AIR, ...LATAR },
    vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 q; ${KAUS} ${LANGIT} void main() { gl_FragColor = vec4(langit(q), 1.); }`
  }));
  latar.frustumCulled = false;
  latar.renderOrder = -10;
  const m = new ShadowMaterial({ transparent: false, toneMapped: false });
  const lantai = new Mesh(new PlaneGeometry(150, 150).rotateX(-Math.PI / 2), m);
  lantai.receiveShadow = true;
  lantai.renderOrder = -6;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, AIR, LATAR);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vDunia; varying vec4 vLayar; void main() {').replace('#include <fog_vertex>', '#include <fog_vertex>\nvDunia = (modelMatrix*vec4(transformed, 1.)).xyz; vLayar = gl_Position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', /* glsl */`varying vec3 vDunia; varying vec4 vLayar; uniform vec3 uPasir, uGelap, uPusat; uniform vec2 uArah; ${KAUS} ${LANGIT}
      void main() {`).replace(/gl_FragColor = vec4\( color, opacity \* \( 1\.0 - getShadowMask\(\) \) \);/, /* glsl */`
      vec2 p = vDunia.xz; float mk = getShadowMask(), jauh = length((p-uPusat.xz)*vec2(1., p.y > uPusat.z ? .2 : 1.)), px = max(length(dFdx(p)), length(dFdy(p)));
      vec2 w = p*vec2(.52, 1.)+vec2(kisi(p*.16)*5., kisi(p*.21+9.)*2.6); float alun = sin(w.y*2.1+w.x*.35+kisi(p*.45)*2.6)*.5+.5; alun = alun*alun*(3.-2.*alun);
      float b1 = kisi(p*34.), b2 = kisi(p*13.+4.), dekat = 1.-smoothstep(.03, .11, px); vec3 c = uPasir*(1.+dekat*((b1-.5)*.085+(b2-.5)*.040)+(alun-.5)*.075);
      vec3 rk = vec3(acak1(floor(p*15.)+.5), acak1(floor(p*15.)+7.5), acak1(floor(p*15.)+13.5)); float kl = step(.982, rk.x)*smoothstep(.42, .2, length(fract(p*15.)-.5))*pow(max(0., sin(rk.y*6.283+uJam*(.5+rk.z)+dot(uArah, vec2(9., 7.))*(rk.z-.5)*2.)), 14.)*dekat;
      float k = kaus(vec3(p.x, 0., p.y)), terang = mix(1., k, .80*uKausKuat); vec3 teduh = c*mix(uGelap, vec3(1.), .0); c = mix(teduh, c, mk);
      vec3 putih = mix(vec3(1.), vec3(.45, .95, 1.), uMalam); float t = (terang-1.)*mk; c = t > 0. ? c+(putih-c)*(1.-exp(-t*.36))*mix(1., .50, uMalam) : c*(1.+t*.11); c += kl*.75*putih*mix(.3, 1., mk)*(1.-uMalam*.5);
      float kb = smoothstep(13., 58., jauh); c = mix(c, langit(vLayar.xy/vLayar.w), kb); c += (vec3(1.)-c)*kb*(1.-kb)*1.9*(1.-uMalam); gl_FragColor = vec4(c, 1.);`).replace('#include <colorspace_fragment>', '');
  };
  return { latar, lantai };
}

/** Gelembung sabun kecil yang naik terus. Letaknya dihitung kartu grafis dari waktu saja. */
export const FILM = /* glsl */`vec3 film(float x) { return .80+.20*cos(6.28318*(x+vec3(0., .33, .67))); }
  vec4 gelembung(vec3 N, vec3 V, vec3 T, vec3 K, float t) { float f = 1.-abs(dot(N, V)), rim = pow(f, 2.6); vec3 R = reflect(-V, N); vec3 w = film(f*1.35+N.y*.35+t*.05); float a = smoothstep(.985, .995, dot(R, normalize(vec3(-.5, .72, .5))))+.55*smoothstep(.93, .96, dot(R, normalize(vec3(-.42, .82, .4))))*smoothstep(.10, .16, abs(R.x+.42))+.35*smoothstep(.965, .985, dot(R, normalize(vec3(.55, -.62, .5)))); return vec4(w+a, clamp(rim*.92+.045+a, 0., 1.)); }`;

export function buatGelembung(n = 46) {
  const g = new SphereGeometry(1, 28, 20);
  const a = acakan(17);
  const d = new Float32Array(n * 4);
  const e = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const kecil = i % 6 ? 1 : 0;
    d.set([(a() - .5) * 26, a(), -9 + a() * 21, kecil ? .06 + .13 * a() : .24 + .22 * a()], i * 4);
    e.set([.5 + a() * .7, a() * 6.28, .3 + a() * .5, a()], i * 4);
  }
  g.setAttribute('aL', new InstancedBufferAttribute(d, 4));
  g.setAttribute('aG', new InstancedBufferAttribute(e, 4));
  const m = new InstancedMesh(g, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...AIR, uTinggi: { value: 24 }, uPusat: LATAR.uPusat },
    vertexShader: /* glsl */`attribute vec4 aL, aG; uniform float uJam, uTinggi; uniform vec3 uPusat; varying vec3 vN, vV; void main() { float t = fract(aL.y+uJam*aG.x*.045), r = aL.w*smoothstep(0., .05, t)*smoothstep(1., .9, t); vec3 c = vec3(aL.x+sin(uJam*aG.z*2.+aG.y)*.35, t*uTinggi+.1, aL.z+cos(uJam*aG.z*1.7+aG.y)*.35), n = normalize(position); c.y += floor((max(uTinggi*.5, uPusat.y)-c.y)/uTinggi+.5)*uTinggi; c.x += floor((uPusat.x-aL.x)/26.+.5)*26.; r *= smoothstep(0., 1.6, min(length(c.xz-vec2(0., 4.6)), min(length(c.xz-vec2(${KOPER_X.toFixed(1)}, 2.6)), length(c.xz-vec2(${KERANG_X.toFixed(1)}, 2.6))))-3.2+c.y*.2)*smoothstep(13., 11.6, abs(c.x-uPusat.x)); if (c.y > 20.) r *= max(smoothstep(-1., -3., c.z), smoothstep(6.4, 8.4, length(c.xy-vec2(0., ${DUYUNG_Y.toFixed(1)})))); float w = 1.+.05*sin(uJam*5.*aG.x+n.y*3.+aG.y); vec3 P = c+position*r*vec3(w, 2.-w, w); vN = n; vV = cameraPosition-P; gl_Position = projectionMatrix*viewMatrix*vec4(P, 1.); }`,
    fragmentShader: /* glsl */`uniform float uJam, uMalam; varying vec3 vN, vV; ${FILM} void main() { vec4 c = gelembung(normalize(vN), normalize(vV), vec3(0.), vec3(0.), uJam); gl_FragColor = vec4(c.rgb*mix(1., .5, uMalam), c.a*mix(1., .7, uMalam)); }`
  }), n);
  const M = new Matrix4();
  for (let i = 0; i < n; i++) {
    m.setMatrixAt(i, M);
  }
  m.frustumCulled = false;
  m.renderOrder = 12;
  return m;
}

/** Plankton: titik cahaya kecil yang menyala waktu malam, dan sedikit debu berkilau waktu siang. */
export function buatPlankton(n = 420) {
  const g = new BufferGeometry();
  const a = acakan(23);
  const p = new Float32Array(n * 3);
  const q = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    p.set([(a() - .5) * 30, .3 + a() * 15, -12 + a() * 28], i * 3);
    q.set([a(), a() * 6.28, .5 + a(), a()], i * 4);
  }
  g.setAttribute('position', new BufferAttribute(p, 3));
  g.setAttribute('aQ', new BufferAttribute(q, 4));
  const m = new Points(g, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...AIR, uPx: { value: 60 }, uPusat: LATAR.uPusat },
    vertexShader: /* glsl */`attribute vec4 aQ; uniform float uJam, uMalam, uPx; uniform vec3 uPusat; varying float vA; varying vec3 vW; void main() { vec3 P = position+vec3(sin(uJam*.31*aQ.z+aQ.y), sin(uJam*.23*aQ.z+aQ.y*2.), cos(uJam*.27*aQ.z+aQ.y))*.7; P.x += floor((uPusat.x-position.x)/30.+.5)*30.; P.y += floor((max(7.8, uPusat.y)-position.y)/15.+.5)*15.; vec4 e = viewMatrix*vec4(P, 1.); gl_Position = projectionMatrix*e; float k = pow(.5+.5*sin(uJam*(.6+aQ.z)+aQ.y*3.), 4.); vA = mix(.22*k*step(.62, aQ.x), .25+.75*k, uMalam); vW = mix(vec3(.35, 1., .92), aQ.w > .72 ? vec3(1., .55, .85) : vec3(.55, .8, 1.), step(.5, aQ.w)); gl_PointSize = uPx*(.10+.16*aQ.x)*mix(.8, 1.15, uMalam); }`,
    fragmentShader: 'uniform float uMalam; varying float vA; varying vec3 vW; void main() { vec2 q = (gl_PointCoord-.5)*2.; float r = length(q); float i = exp(-r*r*26.)*1.2+exp(-r*r*4.)*.28*max(0., 1.-r); gl_FragColor = vec4(mix(vec3(1.), vW, uMalam)*i*vA, 1.); }'
  }));
  m.frustumCulled = false;
  m.renderOrder = 13;
  return m;
}
