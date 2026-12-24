/* Hiasan tiap babak: tali huruf nama kota, gelembung sebutan, untaian 97 huruf e, titik cahaya para penonton live, dan semburan gelembung. */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DynamicDrawUsage, Group,
  InstancedBufferAttribute, InstancedMesh, LinearMipmapLinearFilter, Matrix4, Mesh, PlaneGeometry, Points,
  ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { acakan } from './bentuk.js';
import { AIR, FILM } from './air.js';
import { kanvas } from './bahan.js';
import { fis, manikHuruf, mesh } from './hp.js';
import { kerang } from './bentuk.js';

/** Tali huruf menggantung dari atas. kata: 'SURABAYA★★★'. Diayun seperti bandul, bagian bawahnya menyusul. */
export function buatTaliKota(kata, B, { besar = 1, atas = 5 } = {}) {
  const g = new Group();
  const h = new Group();
  const naik = Math.max(0, atas - 9) * .362;
  const { m, kotak } = manikHuruf();
  const bola = new SphereGeometry(1, 20, 14);
  const toska = fis({ color: '#2fdcd2', roughness: .14, clearcoat: 1, clearcoatRoughness: .03, iridescence: 1 }, { aurora: .5 });
  const a = acakan(kata.length * 7 + kata.charCodeAt(0));
  let y = naik;
  let induk = g;
  const mutiara = (r, b = B.butir) => {
    const o = mesh(bola, b, induk);
    o.position.y = y - r;
    o.scale.setScalar(r);
    y -= r * 2 + .012;
  };
  for (let i = 0; i < atas; i++) {
    mutiara(.15 + .05 * (i % 2));
  }
  mutiara(.21, toska);
  const isi = [...kata];
  isi.forEach((x, i) => {
    if (i === Math.ceil(isi.length / 2)) {
      h.position.y = y;
      g.add(h);
      induk = h;
      y = 0;
    }
    if (x === ' ') {
      mutiara(.15);
      mutiara(.19, toska);
      mutiara(.15);
      return;
    }
    const o = mesh(kotak(x), m, induk);
    o.position.y = y - .31;
    o.rotation.set(0, (a() - .5) * .5, (a() - .5) * .10);
    y -= .645;
  });
  mutiara(.21, toska);
  mutiara(.16);
  const k = mesh(kerang('#ff86bf', '#fff4ec', 9), B.cat, h);
  k.position.y = y + .02;
  k.rotation.set(Math.PI / 2, 0, 0);
  k.scale.setScalar(.56);
  g.scale.setScalar(besar);
  g.userData = { q: { x: 0, v: 0 }, w: { x: 0, v: 0 }, h, panjang: (-h.position.y - y + .9) * besar };
  return g;
}

/** Gelembung sabun besar berisi kata. */
const bahanSabun = () => new ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { ...AIR, uPecah: { value: 0 }, uAcak: { value: 0 } },
  vertexShader: /* glsl */`uniform float uJam, uPecah, uAcak; varying vec3 vN, vV; void main() { vec3 n = normalize(position); float w = 1.+.035*sin(uJam*1.7+n.y*3.+uAcak*6.)+.03*sin(uJam*2.3+n.x*4.+uAcak*9.)+uPecah*.35; vec4 P = modelMatrix*vec4(position*w, 1.); vN = normalize(mat3(modelMatrix)*n); vV = cameraPosition-P.xyz; gl_Position = projectionMatrix*viewMatrix*P; }`,
  fragmentShader: /* glsl */`uniform float uJam, uPecah, uAcak; varying vec3 vN, vV; ${FILM} float ac(vec2 p) { vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); } void main() { vec3 N = normalize(vN), V = normalize(vV); vec4 c = gelembung(N, V, vec3(0.), vec3(0.), uJam+uAcak*20.); float f = max(dot(N, V), 0.); float t = N.y*2.+N.x+sin(N.x*3.+uJam*.4+uAcak*6.)*.6; vec3 p = .72+.28*cos(6.28318*(t*.35+vec3(0., .33, .67))); c.rgb = mix(p, c.rgb, clamp(c.a*1.2, 0., 1.)); c.a = max(c.a, .30+.16*pow(1.-f, 1.5)); if (uPecah > 0. && ac(floor(N.xy*14.)) < uPecah*1.15) discard; gl_FragColor = vec4(c.rgb, c.a*(1.-uPecah*.5)); }`
});

export function buatSebutan(kata, jumlah, r, no) {
  const g = new Group();
  const b = new Mesh(new SphereGeometry(1, 40, 28), bahanSabun());
  b.material.uniforms.uAcak.value = no * .37 % 1;
  b.scale.setScalar(r);
  b.renderOrder = 16 + no * .1;
  const [k, c] = kanvas(512, 256);
  const isi = r > .95 ? [kata, jumlah.toLocaleString('id-ID') + ' kali'] : [kata];
  const T = new CanvasTexture(k);
  T.minFilter = LinearMipmapLinearFilter;
  T.anisotropy = 8;
  let u = 150;
  const f = q => `820 ${q}px 'Mona 88', 'Mona Sans', sans-serif`;
  do {
    c.font = f(u);
    u -= 2;
  } while (c.measureText(kata).width > 440 && u > 20);
  c.textAlign = 'center';
  c.fillStyle = '#062b36';
  c.fillText(kata, 256, isi[1] ? 138 : 128 + u * .32);
  if (isi[1]) {
    c.font = "720 50px 'Mona 88', 'Mona Sans', sans-serif";
    c.fillText(isi[1], 256, 204);
  }
  const t = new Mesh(new PlaneGeometry(2, 1), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: T }, a: { value: 1 } },
    vertexShader: 'varying vec2 u; void main() { u = uv; vec4 P = viewMatrix*modelMatrix*vec4(0., 0., 0., 1.); P.xy += position.xy*length(modelMatrix[0].xyz); P.z += .02; gl_Position = projectionMatrix*P; }',
    fragmentShader: 'uniform sampler2D t; uniform float a; varying vec2 u; void main() { vec4 c = texture2D(t, u); gl_FragColor = vec4(${INK}, c.a*a); }'.replace('${INK}', 'vec3(.0235, .1686, .2118)')
  }));
  t.scale.setScalar(r * .94);
  t.renderOrder = b.renderOrder + .05;
  t.frustumCulled = false;
  g.add(b, t);
  g.userData = { b, t, r, kata, jumlah, pecah: 0, q: { x: 0, v: 0 }, fase: no * 2.4 };
  return g;
}

/** Satu kata "budhe" dengan 97 huruf e: tiap huruf satu gelembung kecil, naik melingkari Eli. */
export function buatUntaian(jumlahE) {
  const kata = [...'budh', ...'e'.repeat(jumlahE)];
  const n = kata.length;
  const [k, c] = kanvas(640, 128);
  const jenis = ['b', 'u', 'd', 'h', 'e'];
  c.textAlign = 'center';
  jenis.forEach((h, i) => {
    const x = i * 128 + 64;
    const g = c.createRadialGradient(x - 14, 48, 8, x, 64, 58);
    g.addColorStop(0, 'rgba(255,255,255,.96)');
    g.addColorStop(.7, 'rgba(255,236,246,.90)');
    g.addColorStop(1, 'rgba(150,240,235,.95)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, 64, 56, 0, 7);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.95)';
    c.lineWidth = 5;
    c.stroke();
    c.fillStyle = '#062b36';
    c.font = "840 84px 'Mona Sans', sans-serif";
    c.fillText(h, x, h === 'e' || h === 'u' ? 88 : 94);
  });
  const T = new CanvasTexture(k);
  T.minFilter = LinearMipmapLinearFilter;
  T.anisotropy = 8;
  const g = new PlaneGeometry(1, 1);
  const a = new Float32Array(n * 2);
  kata.forEach((h, i) => {
    a[i * 2] = i / (n - 1);
    a[i * 2 + 1] = jenis.indexOf(h);
  });
  g.setAttribute('aI', new InstancedBufferAttribute(a, 2));
  const m = new InstancedMesh(g, new ShaderMaterial({
    transparent: true,
    uniforms: {
      ...AIR,
      t: { value: T },
      uMaju: { value: 0 },
      uLebar: { value: new Vector3(3.5, 2.7, .36) },
      uNaik: { value: new Vector3(2.75, 5.25, 2.15) }
    },
    vertexShader: /* glsl */`attribute vec2 aI; uniform float uJam, uMaju; uniform vec3 uLebar, uNaik; varying vec2 u; void main() { float s = aI.x, a = .50+s*uNaik.z*6.28318, k = smoothstep(s*.86, s*.86+.10, uMaju); vec3 c = vec3(-cos(a)*uLebar.x, mix(uNaik.x, uNaik.y, s)+.10*sin(uJam*1.3+s*22.)-(1.-k)*1.4, .55+sin(a)*uLebar.y); vec4 P = viewMatrix*modelMatrix*vec4(c, 1.); P.xy += position.xy*uLebar.z*k*(1.+.05*sin(uJam*2.+s*50.)); u = vec2((aI.y+uv.x)/5., uv.y); gl_Position = projectionMatrix*P; }`,
    fragmentShader: 'uniform sampler2D t; varying vec2 u; void main() { vec4 c = texture2D(t, u); if (c.a < .4) discard; gl_FragColor = c; }'
  }), n);
  const M = new Matrix4();
  for (let i = 0; i < n; i++) {
    m.setMatrixAt(i, M);
  }
  m.frustumCulled = false;
  m.renderOrder = 8;
  return m;
}

/** Satu titik cahaya untuk tiap orang yang menulis komentar malam itu. Letaknya di layar, supaya semuanya kelihatan di ukuran layar apa pun. */
export function buatOrang(n) {
  const g = new BufferGeometry();
  const a = acakan(77);
  const p = new Float32Array(n * 3);
  const q = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    q.set([(i + .5) / n, a() * 6.283, a(), a()], i * 4);
  }
  g.setAttribute('position', new BufferAttribute(p, 3));
  g.setAttribute('aQ', new BufferAttribute(q, 4));
  const m = new Points(g, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
    uniforms: { ...AIR, uNyala: { value: 0 }, uUkur: { value: 20 }, uGeser: { value: new Vector3() } },
    vertexShader: /* glsl */`attribute vec4 aQ; uniform float uJam, uNyala, uUkur; uniform vec3 uGeser; varying float vA; varying vec3 vW; void main() { float k = smoothstep(aQ.x-.004, aQ.x+.02, uNyala), baru = k*exp(-max(0., uNyala-aQ.x)*18.); vec2 P = position.xy+vec2(sin(uJam*(.2+.2*aQ.z)+aQ.y), cos(uJam*(.17+.2*aQ.w)+aQ.y*2.))*.007+uGeser.xy*(.012+.03*aQ.z); vA = k*(.62+.38*sin(uJam*(.8+aQ.z)+aQ.y))+baru*.9; vW = aQ.w > .80 ? vec3(1., .60, .85) : aQ.w > .42 ? vec3(.45, 1., .92) : vec3(.62, .82, 1.); gl_Position = vec4(P, 0., 1.); gl_PointSize = uUkur*(.62+.60*aQ.z)*(1.+baru*.8); }`,
    fragmentShader: 'varying float vA; varying vec3 vW; void main() { float r = length(gl_PointCoord-.5)*2.; if (r > 1.) discard; gl_FragColor = vec4(mix(vW, vec3(1.), exp(-r*r*30.))*(exp(-r*r*34.)*1.25+exp(-r*r*5.)*.26*(1.-r))*vA, 1.); }'
  }));
  m.frustumCulled = false;
  m.renderOrder = 25;
  m.userData.atur = kotak => aturOrang(g.attributes.position, kotak);
  aturOrang(g.attributes.position, []);
  return m;
}

/** Menyebar titik rata di layar, di luar kotak tulisan. kotak: [x0, y0, x1, y1] dalam -1..1. */
function aturOrang(p, kotak) {
  const a = acakan(78);
  const e = 1.32471795724;
  const a1 = 1 / e;
  const a2 = 1 / (e * e);
  let i = 0;
  for (let k = 1; i < p.count && k < 9000; k++) {
    const x = ((.5 + a1 * k) % 1 * 2 - 1) * .985 + (a() - .5) * .03;
    const y = ((.5 + a2 * k) % 1 * 2 - 1) * .975 + (a() - .5) * .03;
    if (kotak.some(([u, v, w, z]) => x > u && x < w && y > v && y < z)) {
      continue;
    }
    p.setXYZ(i++, x, y, 0);
  }
  p.needsUpdate = true;
}

/** Semburan gelembung kecil dari satu titik. */
export function buatSembur(n = 60) {
  const g = new SphereGeometry(1, 18, 12);
  const A = new InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4);
  const V = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
  for (const x of [A, V]) {
    x.setUsage(DynamicDrawUsage);
  }
  g.setAttribute('aA', A);
  g.setAttribute('aV', V);
  const m = new InstancedMesh(g, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...AIR },
    vertexShader: /* glsl */`attribute vec4 aA, aV; uniform float uJam; varying vec3 vN, vV; void main() { float t = uJam-aA.w, l = clamp(t/1.7, 0., 1.), r = aV.w*smoothstep(0., .08, l)*(1.-smoothstep(.75, 1., l)); if (t < 0. || t > 1.7) r = 0.; vec3 c = aA.xyz+aV.xyz*(1.-exp(-t*3.2))/3.2*2.+vec3(sin(t*5.+aV.w*90.)*.08, t*t*.55+t*.6, 0.), P = c+position*r; vN = normalize(position); vV = cameraPosition-P; gl_Position = projectionMatrix*viewMatrix*vec4(P, 1.); }`,
    fragmentShader: `uniform float uJam; varying vec3 vN, vV; ${FILM} void main() { gl_FragColor = gelembung(normalize(vN), normalize(vV), vec3(0.), vec3(0.), uJam); }`
  }), n);
  const M = new Matrix4();
  const a = acakan(5);
  let no = 0;
  for (let i = 0; i < n; i++) {
    m.setMatrixAt(i, M);
  }
  m.frustumCulled = false;
  m.renderOrder = 18;
  let sampai = -9;
  return {
    m,
    sembur(p, jml = 9, kuat = 1) {
      for (let k = 0; k < jml; k++) {
        const i = no++ % n;
        const t = a() * 6.283;
        const u = (.5 + a()) * kuat;
        A.setXYZW(i, p.x, p.y, p.z, AIR.uJam.value - a() * .04);
        V.setXYZW(i, Math.cos(t) * u, (.4 + a() * 1.3) * kuat, Math.sin(t) * u * .6 + .4, .05 + .13 * a() * a() + .03);
      }
      A.needsUpdate = V.needsUpdate = true;
      sampai = AIR.uJam.value + 1.8;
    },
    hidup: () => AIR.uJam.value < sampai
  };
}
