/* Koper mermaid gyaru: cangkang mutiara bergaris seperti koper aluminium yang Eli bawa, sudutnya macan toska, tepinya permata.
   Stikernya panggung Eli di 2026 di luar show teater. Bisa dibaca, dikelupas, dan dipindah; sudutnya menggulung waktu diangkat. */
import {
  BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, LinearFilter,
  LinearMipmapLinearFilter, Mesh, ShaderMaterial, SphereGeometry, Texture, TorusGeometry, Vector2, Vector3,
} from 'three';
import { acakan, bintangLaut, campur, kembangSepatu, kerang, papan, taruh, tepian } from './bentuk.js';
import { kanvas, tekstur } from './bahan.js';
import { kelompok } from './permata.js';
import { AIR, KAUS } from './air.js';
import { KOPER_X as KX } from './tetapan.js';
import { fis, mesh, std } from './hp.js';

export const KL = 9.8;
export const KT = 11.2;
const KY = 6.55;
const KP = -.17; // lebar, tinggi, tinggi tengah mukanya dari pasir, dan putarannya
const HP2 = Math.PI / 2;
const TEBAL = 2.05;
const RUSUK = .745;
const NR = 11;
const MUKA = TEBAL + .135; // stiker menempel di atas rusuk
/** [nama, x, y, tinggi, miring]: x dan y dalam cm dari tengah muka koper. Yang belakangan ada di atas. */
export const TEMPAT = [['belitung', -2.9, 3.15, 4.3, 7], ['sctv', 2.95, 3.0, 4.5, -5], ['manado', -3.1, -1.45, 4.4, 5], ['gtv', 3.3, -.95, 4.3, -5], ['jogja', -.1, 3.1, 3.6, -4], ['mnctv', 0, -.75, 4.9, 2], ['t-belitung', -4.0, 1.2, 1.7, -9], ['t-empatratus', -1.2, 4.72, 1.5, -10], ['t-jogja', 1.28, 4.5, 1.85, 7], ['t-blokm', 3.95, 4.4, 1.7, 8], ['t-manado', -3.8, -4.05, 2.0, 8], ['t-surabaya', -1.5, -4.2, 1.62, -5], ['t-senyum', .72, -4.05, 1.85, 7], ['t-kosong', 2.95, -4.15, 2.25, -4]];
const HIAS = /* glsl */`float rusuk(float x) { float f = fract(x/${RUSUK.toFixed(3)}+.5)-.5; return f; }`;
const bahanStiker = (T, w, h, rusuk = 1) => new ShaderMaterial({
  uniforms: {
    ...AIR,
    gambar: { value: T },
    uBesar: { value: new Vector2(w, h) },
    uPusat: { value: new Vector3() },
    uPutar: { value: 0 },
    uAngkat: { value: 0 },
    uGulung: { value: 0 },
    uTepi: { value: 1 },
    uTampak: { value: 1 },
    uBayang: { value: 0 },
    uKabur: { value: 1 },
    uRusuk: { value: rusuk },
    uGerak: { value: new Vector2() }
  },
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
  // bagian yang menggulung kelihatan dari belakang
  vertexShader: /* glsl */`
    uniform vec2 uBesar; uniform vec3 uPusat; uniform float uPutar, uAngkat, uGulung, uTepi, uBayang; varying vec2 vUv; varying float vNz, vNaik, vX; varying vec3 vW, vV;
    void main() {
      vUv = uv; vec2 q = (uv-.5)*uBesar, d = normalize(vec2(1., -.9)); float um = dot(uBesar*.5, abs(d)), u = dot(q, d), S = uTepi-um*2.*uGulung, R = um*.15, k = max(0., u-S), a = k/R;
      float b = k <= 0. ? u : a < 3.14159 ? S+R*sin(a) : S-(k-3.14159*R); vNaik = k <= 0. ? 0. : a < 3.14159 ? R*(1.-cos(a)) : 2.*R; vNz = k <= 0. ? 1. : cos(min(a, 3.14159)); q += d*(b-u);
      float c = cos(uPutar), n = sin(uPutar); q = vec2(c*q.x-n*q.y, n*q.x+c*q.y)*(1.+.05*uAngkat); float z = vNaik+max(0., uAngkat)*.62; vec3 P = vec3(uPusat.xy+q, uPusat.z+z);
      if (uBayang > 0.) P = vec3(uPusat.xy+q+vec2(.05, -.07)+vec2(.62, -1.02)*z*.62, uPusat.z-.006); // jatuh searah lampu
      vX = P.x; vec4 W = modelMatrix*vec4(P, 1.); vW = W.xyz; vV = cameraPosition-W.xyz; gl_Position = projectionMatrix*viewMatrix*W; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D gambar; uniform float uAngkat, uTampak, uBayang, uKabur, uRusuk; uniform vec2 uGerak; varying vec2 vUv; varying float vNz, vNaik, vX; varying vec3 vW, vV; ${KAUS} ${HIAS}
    void main() {
      if (uBayang > 0.) { float a = (textureLod(gambar, vUv, uKabur).a+textureLod(gambar, vUv, uKabur+1.2).a)*.5; gl_FragColor = vec4(.20, .03, .22, a*uBayang*uTampak); return; }
      vec4 g = texture(gambar, vUv, -.6); float tempel = uRusuk*(1.-uAngkat)*(1.-smoothstep(0., .10, vNaik)), f = rusuk(vX), sela = exp(-pow((.5-abs(f))/.055, 2.)); // sela rusuk terasa di bawah stiker yang menempel
      vec3 N = normalize(vec3(-f*.34*tempel+sign(f)*sela*.55*tempel, 0., 1.)), H = normalize(normalize(vV)+vec3(-.40+uGerak.x*.25, .66+uGerak.y*.2, .55)); float kilap = pow(max(dot(N, H), 0.), 46.);
      vec3 c = vNz > 0. ? g.rgb : vec3(.93, .90, .95); c *= vNz > 0. ? mix(.72, 1., smoothstep(0., .9, vNz)) : mix(.74, .97, -vNz); c *= 1.-.17*sela*tempel; c *= mix(1., .93+.07*min(kaus(vW), 2.4), uKausKuat);
      if (vNz > 0.) { c += (1.-c)*kilap*mix(.30, .14, uAngkat); c += .20*smoothstep(.55, .8, vNz)*smoothstep(.98, .82, vNz); } gl_FragColor = vec4(c, g.a*uTampak); }`
});

/** Kisi yang segitiganya urut dari pojok kiri atas ke kanan bawah, supaya bagian yang menggulung digambar paling akhir. */
function kisiStiker(n = 26) {
  const p = [];
  const t = [];
  const ix = [];
  const L = [];
  for (let y = 0; y <= n; y++) {
    for (let x = 0; x <= n; x++) {
      p.push(x / n - .5, .5 - y / n, 0);
      t.push(x / n, 1 - y / n);
    }
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      L.push([x + y * .9, y * (n + 1) + x]);
    }
  }
  L.sort((a, b) => a[0] - b[0]).forEach(([, a]) => ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2));
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(t), 2));
  g.setIndex(ix);
  return g;
}

export function buatKoper(B, tenang) {
  const akar = new Group();
  const badan = new Group();
  akar.add(badan);
  akar.position.set(KX, 0, 0);
  akar.rotation.y = KP;
  badan.position.y = KY;
  const cangkang = fis({
    color: '#ffdfee',
    metalness: .10,
    roughness: .24,
    clearcoat: 1,
    clearcoatRoughness: .05,
    iridescence: .9,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [220, 460]
  }, { aurora: .20 });
  const emas = std({
    color: '#ffc85e',
    metalness: .74,
    roughness: .24,
    emissive: '#8a5208',
    emissiveIntensity: .30
  });
  const tMacan = tekstur(B.kMacan, { ulang: true });
  tMacan.repeat.set(.72, .72);
  const macan = fis({ map: tMacan, roughness: .30, clearcoat: 1, clearcoatRoughness: .05 }, { kilau: .4, butir: 14 });

  // ---------- cangkang depan dan belakang, bingkai emas di tengah, rusuk di mukanya
  mesh(papan(KL, KT, TEBAL, 1.55, .62), cangkang, badan);
  mesh(papan(KL, KT, TEBAL, 1.55, .62).rotateY(Math.PI), cangkang, badan);
  const pita = mesh(papan(KL + .16, KT + .16, .42, 1.63, .13), emas, badan);
  pita.position.z = -.21;
  {
    const g = papan(RUSUK - .085, 1, .135, .2, .06, { n: 5, m: 4, cincin: 2 });
    const T = [];
    for (let i = 0; i < NR; i++) {
      const x = (i - (NR - 1) / 2) * RUSUK;
      const tepi = Math.max(0, Math.abs(x) + RUSUK / 2 - (KL / 2 - 1.62));
      const t = KT - 1.5 - tepi * tepi * .9;
      const q = papan(RUSUK - .085, t, .135, .30, .06, { n: 6, m: 4, cincin: 2 });
      T.push([q, taruh(x, 0, TEBAL)]);
    }
    g.dispose();
    mesh(campur(T.map(([q, M]) => [q, M, '#ffffff'])), cangkang, badan);
  }

  // ---------- sudut macan dengan paku emas
  const sudut = papan(2.35, 2.35, TEBAL + .10, 1.12, .34, { n: 10 });
  const paku = [];
  for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const o = mesh(sudut, macan, badan);
    o.position.set(sx * (KL / 2 - 1.10), sy * (KT / 2 - 1.10), 0);
    for (const [u, v] of [[.62, .62], [.62, -.55], [-.55, .62]]) {
      paku.push([sx * (KL / 2 - 1.10 + u), sy * (KT / 2 - 1.10 + v), TEBAL + .10]);
    }
  }
  {
    const g = new InstancedMesh(new SphereGeometry(1, 20, 14), emas, paku.length);
    paku.forEach(([x, y, z], i) => g.setMatrixAt(i, taruh(x, y, z, 0, 0, 0, [.12, .12, .032])));
    g.frustumCulled = false;
    badan.add(g);
  }

  // ---------- permata di sekeliling muka
  {
    const T = tepian(KL - .86, KT - .86, 1.18, 24);
    const L = [];
    const a = acakan(14);
    const pil = ['#ffffff', '#57e6dc', '#ffd1e4', '#ff6fae', '#cdbcff'];
    let sisa = 0;
    for (let i = 0; i < T.length; i++) {
      const p = T[i];
      const q = T[(i + 1) % T.length];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!l) {
        continue;
      }
      let s = sisa;
      while (s < l) {
        const x = p[0] + (q[0] - p[0]) * s / l;
        const y = p[1] + (q[1] - p[1]) * s / l;
        if (Math.abs(x) < KL / 2 - 2.28 || Math.abs(y) < KT / 2 - 2.28) {
          L.push([x, y, TEBAL - .01, 0, 0, 1, .135, pil[Math.floor(a() * 5)]]);
        }
        s += .285;
      }
      sisa = s - l;
    }
    const k = kelompok(L, 11);
    badan.add(k.batu, k.bintang);
    B.permata.push(k);
  }

  // ---------- gagang tarik, gagang jinjing mutiara, roda
  {
    const y0 = KT / 2;
    for (const s of [-1, 1]) {
      const o = mesh(new CylinderGeometry(.13, .13, 2.5, 18), B.perak, badan);
      o.position.set(s * 1.72, y0 + 1.05, -1.1);
    }
    const p = mesh(papan(4.35, .82, .82, .40, .30, { n: 8 }), macan, badan);
    p.position.set(0, y0 + 2.42, -1.51);
    const T = [];
    const n = 15;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * i / n;
      T.push([Math.cos(a) * 1.42, y0 + .10 + Math.sin(a) * .92, .55, i % 2 ? .17 : .215]);
    }
    const b = new InstancedMesh(new SphereGeometry(1, 22, 16), B.butir, T.length);
    T.forEach(([x, y, z, r], i) => b.setMatrixAt(i, taruh(x, y, z, 0, 0, 0, r)));
    b.castShadow = b.receiveShadow = true;
    b.frustumCulled = false;
    badan.add(b);
    for (const s of [-1, 1]) {
      const o = mesh(papan(.72, .34, .72, .16, .08), emas, badan);
      o.position.set(s * 1.42, y0 + .08, .19);
    }
  }
  for (const s of [-1, 1]) {
    for (const z of [1.05, -1.05]) {
      const g = new Group();
      g.position.set(s * (KL / 2 - 1.25), .52, z);
      mesh(papan(.92, .52, .92, .16, .1).translate(0, .43, -.46), B.perak, g);
      for (const u of [-.24, .24]) {
        mesh(new TorusGeometry(.34, .18, 14, 36), macan, g).position.z = u;
        const o = mesh(new SphereGeometry(.23, 24, 16), B.butir, g, { bayang: false });
        o.position.z = u;
      }
      g.rotation.y = s * .35;
      akar.add(g);
    }
  }

  // ---------- gantungan nama di gagang tarik, berayun waktu kopernya disentuh
  const gantung = new Group();
  gantung.position.set(1.98, KT / 2 + 2.40, -1.1);
  badan.add(gantung);
  {
    const cincin = mesh(new TorusGeometry(.52, .055, 12, 48), emas, gantung);
    cincin.position.y = .02;
    cincin.rotation.y = HP2 - .25;
    const [k, c] = kanvas(512, 720);
    c.fillStyle = '#ff9d2e';
    c.fillRect(0, 0, 512, 720);
    c.fillStyle = '#fff6ea';
    c.beginPath();
    c.roundRect(44, 176, 424, 500, 56);
    c.fill();
    c.fillStyle = '#062b36';
    c.textAlign = 'center';
    c.font = "860 226px 'Mona 112', 'Mona Sans', sans-serif";
    c.fillText('Eli', 256, 412);
    c.font = "800 140px 'Mona 88', 'Mona Sans', sans-serif";
    c.fillText('2026', 256, 590);
    const w = 1.32;
    const h = 1.86;
    const o = mesh(papan(w, h, .12, .30, .05), fis({ map: tekstur(k), roughness: .34, clearcoat: 1, clearcoatRoughness: .08 }), gantung);
    o.position.set(0, -.50 - h / 2, .42);
    const l = mesh(new TorusGeometry(.13, .045, 10, 28), emas, gantung);
    l.position.set(0, -.72, .55);
  }

  // ---------- di pasir: kerang, bintang laut, kembang sepatu
  {
    const L = [[kembangSepatu(), taruh(-5.15, .52, 2.55, .85, -.35, .2, 1.18)], [bintangLaut('#ff9a3d', '#ffdca8'), taruh(-3.55, .10, 3.55, .10, .5, 0, .74)], [kerang('#ff86bf', '#fff4ec', 9), taruh(4.75, .12, 3.05, -.10, .35, 0, .86)], [kerang('#8fe9e2', '#ffffff', 8), taruh(5.75, .10, 1.85, -.05, 1.2, 0, .56)]];
    mesh(campur(L), B.cat, akar);
    const a = acakan(27);
    const P = [];
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1;
      const r = .09 + .20 * a() * a();
      P.push([s * (3.1 + a() * 3.3), r * .8, 1.9 + a() * 2.3, r]);
    }
    const b = new InstancedMesh(new SphereGeometry(1, 20, 14), B.butir, P.length);
    P.forEach(([x, y, z, r], i) => b.setMatrixAt(i, taruh(x, y, z, 0, 0, 0, r)));
    b.castShadow = b.receiveShadow = true;
    b.frustumCulled = false;
    akar.add(b);
  }

  // ---------- stiker
  const kisi = kisiStiker();
  const S = [];
  akar.updateMatrixWorld();
  async function tempelkan(G, R) {
    // G: { nama: { g: alamat gambar, w, h } }
    const L = await Promise.all(TEMPAT.map(async ([n, x, y, t, miring]) => {
      const o = G[n];
      const g = new Image();
      g.src = o.g;
      await g.decode();
      const T = new Texture(g);
      T.minFilter = LinearMipmapLinearFilter;
      T.magFilter = LinearFilter;
      T.anisotropy = 8;
      T.needsUpdate = true;
      R.initTexture(T);
      const w = t * o.w / o.h;
      const m = bahanStiker(T, w, t, n.startsWith('t-') ? 1 : .3);
      const bm = bahanStiker(T, w, t);
      bm.uniforms = { ...m.uniforms, uBayang: { value: .5 }, uKabur: { value: 1 } };
      const kh = 72;
      const kw = Math.max(8, Math.round(kh * o.w / o.h));
      const [, c] = kanvas(kw, kh);
      c.drawImage(g, 0, 0, kw, kh);
      const px = c.getImageData(0, 0, kw, kh).data;
      let tepi = 0;
      const isi = Uint8Array.from({ length: kw * kh }, (_, j) => px[j * 4 + 3]);
      for (let v = 0; v < kh; v++) {
        for (let u = 0; u < kw; u++) {
          if (isi[v * kw + u] > 90) {
            tepi = Math.max(tepi, ((u + 1) / kw - .5) * w * .74329 + ((v + 1) / kh - .5) * t * .66896);
          }
        }
      }
      m.uniforms.uTepi.value = tepi;
      const muka = new Mesh(kisi, m);
      const bayang = new Mesh(kisi, bm);
      for (const q of [muka, bayang]) {
        q.frustumCulled = q.visible = false;
      }
      return {
        n,
        x,
        y,
        x0: x,
        y0: y,
        w,
        t,
        r: miring * Math.PI / 180,
        a: 0,
        va: 0,
        ta: 0,
        g: 0,
        tg: 0,
        ada: tenang ? 1 : 0,
        muka,
        bayang,
        m,
        kabur: Math.log2(Math.max(1, o.h / t / 58)),
        isi: (u, v) => isi[Math.min(kh - 1, Math.floor(v * kh)) * kw + Math.min(kw - 1, Math.floor(u * kw))] > 90,
        tetap: n === 't-kosong'
      };
    }));
    for (const s of L) {
      badan.add(s.bayang, s.muka);
    }
    S.push(...L);
    urutkan();
  }
  const urutkan = () => S.forEach((s, i) => {
    s.bayang.renderOrder = 6 + i * .02;
    s.muka.renderOrder = 6.01 + i * .02;
    s.lapis = i;
  });
  /** Stiker di titik muka koper (cm dari tengah), yang paling atas dulu. */
  function kena(x, y) {
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i];
      if (s.ada < .9) {
        continue;
      }
      const dx = x - s.x;
      const dy = y - s.y;
      const c = Math.cos(-s.r);
      const n = Math.sin(-s.r);
      const u = (c * dx - n * dy) / s.w + .5;
      const v = .5 - (n * dx + c * dy) / s.t;
      if (u > 0 && u < 1 && v > 0 && v < 1 && s.isi(u, v)) {
        return s;
      }
    }
    return null;
  }
  function keDepan(s) {
    const i = S.indexOf(s);
    if (i < 0 || s.tetap) {
      return;
    }
    S.splice(i, 1);
    S.push(s);
    urutkan();
  }
  const batas = s => {
    s.x = Math.max(-KL / 2 + .55, Math.min(KL / 2 - .55, s.x));
    s.y = Math.max(-KT / 2 + .55, Math.min(KT / 2 - .55, s.y));
  };
  const ayun = { x: 0, v: 0 };
  function langkah(dt, mulai) {
    // mulai: detik sejak kopernya kelihatan; stikernya menempel satu per satu. Mengembalikan true selama masih ada yang bergerak
    let gerak = false;
    S.forEach(s => {
      if (tenang) {
        s.ada = 1;
        s.a = s.ta;
        s.g = s.tg;
        return;
      }
      if (s.ada < 1) {
        gerak = true;
        const t = mulai - .12 - TEMPAT.findIndex(q => q[0] === s.n) * .075;
        if (t < 0) {
          s.ada = 0;
          return;
        }
        if (!s.ada) {
          s.a = 1;
          s.g = .18;
          s.va = 0;
        }
        s.ada = Math.min(1, s.ada + dt * 8);
      }
      const n = Math.max(1, Math.ceil(dt / .008));
      const h = dt / n;
      for (let k = 0; k < n; k++) {
        s.va += ((s.ta - s.a) * 420 - s.va * 30) * h;
        s.a = Math.max(-.02, s.a + s.va * h);
      }
      s.g += (s.tg - s.g) * Math.min(1, dt * 13);
      if (Math.abs(s.ta - s.a) + Math.abs(s.va) * .02 + Math.abs(s.tg - s.g) > .002) {
        gerak = true;
      } else {
        s.a = s.ta;
        s.g = s.tg;
        s.va = 0;
      }
    });
    if (!tenang) {
      const h = dt / 4;
      for (let k = 0; k < 4; k++) {
        ayun.v += (-ayun.x * 38 - ayun.v * 1.3) * h;
        ayun.x += ayun.v * h;
      }
    }
    gantung.rotation.z = ayun.x;
    gantung.rotation.x = -.05;
    return gerak;
  }
  function terapkan(gx, gy) {
    for (const s of S) {
      const u = s.m.uniforms;
      const ada = s.ada > .01;
      s.muka.visible = ada;
      s.bayang.visible = ada && s.n !== 't-kosong';
      if (!ada) {
        continue;
      }
      u.uPusat.value.set(s.x, s.y, MUKA + .010 + s.lapis * .0016);
      u.uPutar.value = s.r;
      u.uAngkat.value = s.a;
      u.uGulung.value = s.g;
      u.uTampak.value = s.ada;
      u.uGerak.value.set(gx, gy);
      s.bayang.material.uniforms.uKabur.value = Math.max(0, s.kabur) + .6 + Math.max(0, s.a) * 2.4;
      s.bayang.material.uniforms.uBayang.value = .46 - .16 * Math.max(0, s.a);
    }
  }
  return {
    akar,
    badan,
    S,
    tempelkan,
    kena,
    keDepan,
    batas,
    langkah,
    terapkan,
    ayun,
    gantung,
    muka: MUKA
  };
}
