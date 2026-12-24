/* Samudra: peta laut yang diseberangi duyungnya, dari kota ke kota tempat Eli tampil di 2026. Satu satuan = satu derajat.
   Gambar petanya (warna tanah, jarak ke pantai, dalamnya laut) sudah dihitung lebih dulu dari data/petaIndonesia.js.
   Air, buih, untaian maniknya, dan jejak duyungnya dihitung di sini tiap bingkai. */
import {
  BufferAttribute, BufferGeometry, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, ShaderMaterial, Texture,
  Vector3, Vector4,
} from 'three';
import { AIR, KAUS, LANGIT, LATAR } from './air.js';
import { buatPelayaran } from './pelayaran.js';
import { garisRuas } from '../../lib/perjalanan.js';
import { RUMAH } from '../../data/perjalanan2026.js';

/** Tinggi petanya di dunia, sama dengan tempat duyungnya. */
export const PETA_Y = 44;
/** Bujur yang jatuh di tengah dunia. */
const BUJUR = 115.8;
/** Batas gambar petanya, sama dengan di alat pembuatnya: [bujur barat, lintang selatan, bujur timur, lintang utara]. */
const DEKAT = [104, -10.2, 127, 3.8];
const JAUH = [90, -16, 144, 14];
/** Jarak ke pantai yang disimpan di gambarnya, dalam derajat. */
const JARAK = 0.5;
const PER_RUAS = 80;

const rad = (d) => (d * Math.PI) / 180;
const camp = (a, b, t) => a + (b - a) * t;
const jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const halus = (x) => { const t = jepit(x); return t * t * (3 - 2 * t); };
const lipat = (a) => a - Math.round(a / 360) * 360;

const petaV = 'varying vec2 vP; varying vec4 vL; void main() { vec4 w = modelMatrix*vec4(position, 1.); vP = w.xz; vL = projectionMatrix*viewMatrix*w; gl_Position = vL; }';
/** uKd, uKj: [tepi barat, tepi utara, 1/lebar, 1/tinggi] kedua gambar tanahnya. uDuyung: [x, z, jari-jari, ada]; uArahD: [arah x, arah z, laju]. uPusatP: [x, z, tinggi layar dalam derajat]. */
const petaF = /* glsl */`uniform sampler2D uDekat, uJauh, uPantai, uDalam; uniform vec4 uKd, uKj, uDuyung, uRiakP[3]; uniform vec3 uArahD, uPusatP; uniform float uAda; varying vec2 vP; varying vec4 vL; ${KAUS} ${LANGIT}
  vec3 lautan(float q) { vec3 c = mix(vec3(.80, .97, .90), vec3(.42, .87, .82), smoothstep(0., .07, q)); c = mix(c, vec3(.15, .70, .75), smoothstep(.04, .22, q)); c = mix(c, vec3(.05, .50, .66), smoothstep(.20, .46, q)); c = mix(c, vec3(.03, .31, .52), smoothstep(.44, .72, q)); return mix(c, vec3(.02, .20, .39), smoothstep(.70, 1., q)); }
  float awan(vec2 p) { const mat2 m = mat2(1.62, 1.24, -1.24, 1.62); vec2 w = p*.27+vec2(uJam*.012, -uJam*.007); w += .62*(vec2(kisi(w*1.1+vec2(3.7, 1.9)), kisi(w*1.1+vec2(8.3, 6.1)))-.5); float a = kisi(w)*.46; w = m*w+uJam*.013; a += kisi(w)*.27; w = m*w; a += kisi(w)*.15; w = m*w-uJam*.02; a += kisi(w)*.08; return a+kisi(m*w)*.04; }
  vec2 diGambar(vec2 p, vec4 k) { return vec2((p.x-k.x)*k.z, 1.-(p.y-k.y)*k.w); }
  void main() {
    vec2 q = vL.xy/vL.w, qr = q*vec2(uRasio, 1.); float bj = kisi(qr*4.+uJam*.08)*.6+kisi(qr*11.-uJam*.1)*.4, muncul = uAda*1.3-.15, a = smoothstep(bj-.14, bj, muncul); if (a <= 0.) discard;
    vec2 p = vP, uj = diGambar(p, uKj); float px = max(length(dFdx(p)), length(dFdy(p)))*.8, n1 = mix(.5, kisi(p*7.+3.), smoothstep(.10, .04, px)), n2 = mix(.5, kisi(p*24.), smoothstep(.036, .014, px)), rinci = smoothstep(.034, .012, px);
    float habis = p.y+(n1-.5)*.9, s = (texture2D(uPantai, uj).r*2.-1.)*${JARAK.toFixed(2)}+(kisi(p*31.)+.5*kisi(p*71.+5.)-.75)*.016*rinci-smoothstep(12.2, 13.4, habis)*1.1, kd = max(0., -s), dl = mix(texture2D(uDalam, uj).r, .84, smoothstep(11.6, 14.6, habis));
    float qd = dl*smoothstep(-.01, .30, kd)+.03*(n1-.5)*smoothstep(0., .2, kd); vec3 c = lautan(qd);
    // kilau airnya: ukurannya tetap di layar walaupun kameranya mendekat
    float l = log2(uPusatP.z/9.), i0 = floor(l); vec2 w = p*.55*exp2(-i0)+vec2(uJam*.004, -uJam*.003); float k = mix(texture2D(uKaus, w).r, texture2D(uKaus, w*.5).r, l-i0)*5.; c *= 1.+(k-1.)*mix(.075, .03, qd); c += max(0., k-1.5)*mix(vec3(.036, .044, .038), vec3(.006, .020, .027), qd);
    // buih: menempel di pantai, lalu dua larik yang datang pelan
    float tb = max(.017, px*1.35), b1 = smoothstep(tb*2., tb*.5, kd+(n2-.5)*tb), g = kd/max(.05, px*5.5), b2 = smoothstep(.70, 1., sin(g*6.2832+uJam*.8+n1*6.))*smoothstep(2.3, .7, g)*smoothstep(.46, .28, kd)*smoothstep(.25, .75, n2); // jarak ke pantai hanya tercatat sampai setengah derajat
    c = mix(c, vec3(.97, 1., 1.), clamp(b1*.80+b2*.42, 0., 1.));
    vec2 ud = diGambar(p, uKd), td = smoothstep(vec2(0.), vec2(.05, .08), ud)*smoothstep(vec2(1.), vec2(.95, .92), ud); vec3 tn = mix(texture2D(uJauh, uj, -.6).rgb, texture2D(uDekat, ud, -.6).rgb, td.x*td.y);
    tn *= 1.+((kisi(p*62.)-.5)*.16+(kisi(p*140.)-.5)*.10)*rinci; tn = mix(vec3(.98, .90, .76), tn, smoothstep(0., max(.012, px*1.5), s-tb*.25)); float darat = smoothstep(-px*.7, px*.7, s); c = mix(c, tn, darat);
    for (int i = 0; i < 3; i++) { float t = uRiakP[i].z; if (t > 3.) continue; float r = length(p-uRiakP[i].xy)/uPusatP.z, e = (r-.012-t*.075)/.0055; c += vec3(.5, .55, .55)*exp(-e*e)*uRiakP[i].w*exp(-t*1.5)*(1.-.6*darat); }
    // bayangan duyungnya di air, dan jejak renangnya
    vec2 e = p-uDuyung.xy; float R = uDuyung.z, u = dot(e, -uArahD.xy), v = dot(e, vec2(-uArahD.y, uArahD.x)), uu = clamp(u/(R*3.4), 0., 1.), lb = R*mix(.92, .34, uu), dk = length(vec2(u-uu*R*3.4, v)); c *= 1.-.5*uDuyung.w*smoothstep(lb*1.45, lb*.2, dk);
    if (uArahD.z > .01) { float jl = u/(R*4.7), v1 = (abs(v)-R*.17-max(u, 0.)*.22)/(R*.14*(1.+max(jl, 0.)*2.4)), jj = exp(-v1*v1)*smoothstep(-.03, .05, jl)*smoothstep(1., .1, jl)*(.35+.65*kisi(e*7./R+uJam)); c = mix(c, vec3(1.), jj*.66*uArahD.z*(1.-darat)); }
    // tulisannya terbaca: airnya lebih dalam di belakangnya, dan awannya menyingkir
    float td2 = smoothstep(uTeks.y+.42, uTeks.y-.22, q.y)*smoothstep(uTeks.x+uTeks.w, uTeks.x-.12, q.x)*uTeks.z;
    // awan: di tepi petanya, di kejauhan, dan tipis di atas layar supaya tombol dan pitanya terbaca
    float lt = -p.y, jauh = length((p-uPusatP.xy)/uPusatP.z), atas = smoothstep(.42, 1.12, q.y);
    if (atas > 0. || lt > 6.2 || lt < -10.6 || abs(p.x-1.2) > 21.6 || jauh > .85) {
      float ka = awan(p), g = ka-.5, kb = max(max(smoothstep(8.3, 11.4, lt+g*4.2), smoothstep(-11.9, -14.2, lt-g*2.6)), max(smoothstep(23., 25.4, abs(p.x-1.2)+g*3.4), smoothstep(1.05, 1.9, jauh+g*.36)));
      kb = 1.-(1.-kb)*(1.-atas*.62*smoothstep(.1, .62, ka+atas*.3)); c = mix(c, mix(vec3(.66, .86, .93), vec3(.955, .99, 1.), smoothstep(.22, .72, ka)), kb*(1.-td2));
    }
    c = mix(c, vec3(.012, .16, .27)+c*.16, td2);
    c = mix(c, vec3(.92, 1., 1.), (1.-smoothstep(.0, .16, muncul-bj))*.75); gl_FragColor = vec4(c+(acak1(gl_FragCoord.xy)-.5)/170., a);
  }`;

const manikV = 'attribute vec3 aN; attribute vec4 aS; uniform float uLebar; varying vec2 vQ; flat varying vec3 vR; void main() { vec3 p = position; p.xz += aN.xy*aS.y*uLebar; vQ = aS.xy; vR = vec3(aS.zw, aN.z); gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.); }';
/** Untaian manik di sepanjang rute. vR: [ruas ke-, panjangnya, pulang]. Jarak antarmaniknya mengikuti layar: yang di sela-sela mengecil waktu kameranya menjauh. */
const manikF = /* glsl */`uniform float uLebar, uBiji, uMaju, uPilih, uAda, uJam; varying vec2 vQ; flat varying vec3 vR;
  void main() {
    float l = max(0., log2(vR.y/uBiji)), k = floor(l), n = exp2(k+1.), jr = vR.y/n, i = clamp(floor(vQ.x/jr+.5), 0., n), ini = uPilih < 0. ? .55 : 1.-step(.5, abs(uPilih-vR.x)), sela = mod(i, 2.), sampai = clamp((uMaju-vR.x)*n-i+1., 0., 1.);
    float r = uLebar*.58*mix(1., smoothstep(0., .9, l-k), sela)*sampai*mix(.74, 1.06, ini); if (r <= 0. || i < .5 && vR.x > .5) discard;
    vec2 q = vec2(vQ.x-i*jr, vQ.y*uLebar)/r; float d = length(q), aa = fwidth(d); if (d > 1.7) discard;
    vec3 N = vec3(q.x, q.y, sqrt(max(0., 1.-d*d))); float nl = max(0., dot(N, normalize(vec3(-.45, -.55, .7)))), kl = pow(max(0., dot(N, normalize(vec3(-.28, -.36, .89)))), 34.);
    vec3 dasar = mix(vec3(1., .47, .73), vec3(1., .96, .98), vR.z), pl = .5+.5*cos(6.28318*(N.z*1.1+N.y*.4+vec3(0., .33, .67))), c = dasar*(.70+.44*nl)+(pl-.5)*.12+kl*.85; c = mix(c, c*1.08, ini);
    float isi = smoothstep(1.+aa, 1.-aa, d), b = (1.-isi)*smoothstep(1.7, .9, d)*.36; gl_FragColor = vec4(mix(vec3(.0, .14, .24), c, isi), max(isi*mix(.80, 1., ini), b)*uAda);
  }`;

/**
 * rute: hasil susunPerjalanan() (lib/perjalanan.js).
 * Kota: { x, z } di peta. Pose duyungnya di sini: ekornya di belakang arah renangnya, fotonya selalu tegak.
 */
export function buatSamudra(rute, tenang) {
  const akar = new Group();
  akar.visible = false;
  const diPeta = ([b, l]) => ({ x: b - BUJUR, z: -l });
  const kota = Object.fromEntries(rute.kota.map((k) => [k.id, diPeta(k.letak)]));
  const garis = rute.ruas.map(({ dari, ke }) => {
    const { titik, panjang, laut } = garisRuas(dari, ke, PER_RUAS);
    return { T: titik.map(diPeta), panjang, laut };
  });
  const lari = buatPelayaran(rute.ruas, tenang);

  // ---------- peta
  const tekstur = Object.fromEntries(['dekat', 'jauh', 'pantai', 'dalam'].map((n) => [n, { value: null }]));
  const kawasan = ([b0, l0, b1, l1]) => new Vector4(b0 - BUJUR, -l1, 1 / (b1 - b0), 1 / (l1 - l0));
  const U = {
    uDekat: tekstur.dekat, uJauh: tekstur.jauh, uPantai: tekstur.pantai, uDalam: tekstur.dalam,
    uKd: { value: kawasan(DEKAT) }, uKj: { value: kawasan(JAUH) },
    uAda: { value: 0 },
    uDuyung: { value: new Vector4(0, 0, 1, 0) }, uArahD: { value: new Vector3(1, 0, 0) },
    uRiakP: { value: [0, 1, 2].map(() => new Vector4(0, 0, 99, 0)) },
    uPusatP: { value: new Vector3(0, 0, 20) },
  };
  const peta = new Mesh(new PlaneGeometry(190, 150).rotateX(-Math.PI / 2), new ShaderMaterial({ vertexShader: petaV, fragmentShader: petaF, uniforms: { ...AIR, ...LATAR, ...U }, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }));
  peta.position.set(0, PETA_Y, 0);
  peta.frustumCulled = false;
  peta.renderOrder = -5;

  // ---------- untaian manik di rutenya
  const M = { uLebar: { value: 0.1 }, uBiji: { value: 0.3 }, uMaju: { value: 0 }, uPilih: { value: 0 }, uAda: U.uAda, uJam: AIR.uJam };
  const g = new BufferGeometry();
  {
    const P = [];
    const N = [];
    const S = [];
    const I = [];
    garis.forEach(({ T, panjang }, j) => {
      const awal = P.length / 3;
      const pulang = rute.ruas[j].ke === RUMAH ? 1 : 0;
      T.forEach(({ x, z }, i) => {
        const a = T[Math.max(0, i - 1)];
        const b = T[Math.min(PER_RUAS, i + 1)];
        const h = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        for (const sisi of [-1, 1]) {
          P.push(x, 0, z);
          N.push(-(b.z - a.z) / h, (b.x - a.x) / h, pulang);
          S.push((i / PER_RUAS) * panjang, sisi, j, panjang);
        }
        if (i < PER_RUAS) {
          const k = awal + i * 2;
          I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      });
    });
    for (const [nama, isi, n] of [['position', P, 3], ['aN', N, 3], ['aS', S, 4]]) g.setAttribute(nama, new BufferAttribute(new Float32Array(isi), n));
    g.setIndex(I);
  }
  const manik = new Mesh(g, new ShaderMaterial({ vertexShader: manikV, fragmentShader: manikF, uniforms: M, transparent: true, depthWrite: false, side: DoubleSide }));
  manik.position.y = PETA_Y;
  manik.frustumCulled = false;
  manik.renderOrder = -4;
  akar.add(peta, manik);

  // ---------- keadaan
  let siap = false;
  let hadir = 0; // petanya baru selesai dimuat: munculnya pelan
  let ada = 0;
  let riakKe = 0;
  const kotak = (T) => {
    const x = T.map((t) => t.x);
    const z = T.map((t) => t.z);
    const [a, b, c, d] = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)];
    return { x: (a + b) / 2, z: (c + d) / 2, w: b - a, h: d - c };
  };
  const semuanya = kotak(garis.flatMap((r) => r.T));
  const bingkai = garis.map((r) => kotak(r.T));
  const pandang = { ...semuanya }; // yang sedang dilihat kamera
  const D = { x: 0, z: 0, dx: 1, dz: 0, laju: 0, arah: 0, ekor: [180, 180, 180, 180, 180], lompat: 0, tumbuh: 1, v: 0, diam: 1 };
  /** Porsi ruas yang sudah ditempuh, mulai dan berhentinya halus. */
  const porsi = () => camp(lari.maju, halus(lari.maju), 0.85);
  const diRuas = (j, f) => {
    const { T } = garis[j];
    const x = jepit(f) * PER_RUAS;
    const i = Math.min(PER_RUAS - 1, Math.floor(x));
    const [a, b] = [T[i], T[i + 1]];
    return { x: camp(a.x, b.x, x - i), z: camp(a.z, b.z, x - i), dx: b.x - a.x, dz: b.z - a.z };
  };
  function tempatkan() {
    const akhir = lari.semua;
    const j = akhir ? lari.n - 1 : lari.ke;
    const p = diRuas(j, akhir ? 1 : porsi());
    if (Math.hypot(p.x - D.x, p.z - D.z) > 0.9) D.tumbuh = tenang ? 1 : 0; // pindah tempat, bukan berenang: tumbuh lagi di tempat barunya
    const h = Math.hypot(p.dx, p.dz) || 1;
    Object.assign(D, { x: p.x, z: p.z, dx: p.dx / h, dz: p.dz / h });
    D.lompat = akhir || garis[j].laut ? 0 : Math.sin(Math.PI * porsi());
  }
  tempatkan();
  D.tumbuh = 1;

  const kiri = new Vector3();
  const atas = new Vector3();
  const mundur = new Vector3();
  const v = new Vector3();
  const pose = { g: [0, 0, 2.7], e: [-0.36, 4.9, 0.92, D.ekor, [0, 3, 3, 0, 0], 0], pakai: [180, 1.1], bunga: [138, 0.5], kecil: 9, sirip: 0.9 };

  return {
    akar,
    lari,
    kota,
    D,
    get siap() { return siap; },
    /** Seberapa penuh petanya sudah muncul, 0 sampai 1. */
    get ada() { return ada; },
    porsi,
    /** Satu gambar petanya: 'dekat', 'jauh', 'pantai', atau 'dalam'. */
    pasang(n, gambar, R) {
      const T = new Texture(gambar);
      T.minFilter = n === 'pantai' || n === 'dalam' ? LinearFilter : LinearMipmapLinearFilter;
      T.generateMipmaps = T.minFilter !== LinearFilter;
      T.anisotropy = 8;
      T.needsUpdate = true;
      tekstur[n].value = T;
      R.initTexture(T);
    },
    /** Gambarnya sudah di kartu grafis dan bahannya sudah disusun: boleh digambar. ditunggu: bagiannya sedang dilihat, jadi munculnya pelan. */
    nyalakan(ditunggu) {
      siap = true;
      hadir = ditunggu && !tenang ? 0 : 1;
    },
    sentuh(x, z) { U.uRiakP.value[riakKe++ % 3].set(x, z, 0, 1); },
    /** aktif: bagiannya sedang dibuka dan petanya sudah tampak. Mengembalikan kabar dari pelayaran.js. */
    langkah(dt, aktif) {
      const kabar = aktif ? lari.langkah(dt) : '';
      tempatkan();
      const jalan = aktif && lari.maju < 1 && lari.jalan || (lari.maju > 0 && lari.maju < 1);
      D.laju += ((jalan ? 1 : 0) - D.laju) * (tenang ? 1 : 1 - Math.exp(-dt * 5));
      D.diam += ((jalan ? 0 : 1) - D.diam) * (tenang ? 1 : 1 - Math.exp(-dt * 4));
      const n = Math.max(1, Math.ceil(dt / 0.01));
      for (let i = 0; i < n && !tenang; i++) {
        D.v += ((1 - D.tumbuh) * 120 - D.v * 13) * (dt / n);
        D.tumbuh += D.v * (dt / n);
      }
      for (const r of U.uRiakP.value) r.z = Math.min(99, r.z + dt);
      if (siap) hadir = Math.min(1, hadir + dt / 0.7);
      const t = lari.semua || (lari.ke === 0 && lari.maju === 0) ? semuanya : bingkai[lari.ke];
      const e = tenang ? 1 : 1 - Math.exp(-dt * 2.6);
      for (const k of ['x', 'z', 'w', 'h']) pandang[k] += (t[k] - pandang[k]) * e;
      return kabar;
    },
    /** L: ruang di layar yang bebas dari tulisan, r: jari-jari gelembungnya, dalam piksel. Di atas kotanya disisakan tempat untuk gelembung itu, di bawahnya untuk nama kotanya. */
    bidik(L, Lw, Lh, hp, r) {
      const el = hp ? 62 : 57;
      const samping = hp ? r + 8 : r * 1.7;
      const [atas, bawah] = [r * 2.3, 46];
      const w = Math.max(120, L.x1 - L.x0 - 2 * samping);
      const h = Math.max(60, L.y1 - L.y0 - atas - bawah);
      const px = Math.min(w / Math.max(pandang.w, hp ? 2.6 : 3.4), h / Math.max(pandang.h * Math.sin(rad(el)), 1.2));
      return { t: [pandang.x, PETA_Y, pandang.z], T: Lh / px, az: 0, el, putar: 0, sx: (L.x0 + L.x1) / Lw - 1, sy: 1 - (L.y0 + atas + L.y1 - bawah) / Lh };
    },
    /** Setelah kameranya ditempatkan. T: tinggi layar dalam derajat, di titik yang dilihat kamera. */
    terapkan(K, T, pusat, Lh, dekat) {
      const y = K.position.y - PETA_Y;
      const jarak = T / 2 / Math.tan(rad(11));
      ada = dekat ? jepit((y - Math.min(1, jarak * 0.06)) / Math.min(11, jarak * 0.5)) * hadir : 0;
      akar.visible = ada > 0;
      if (!akar.visible) return;
      U.uAda.value = ada;
      U.uPusatP.value.set(pusat[0], pusat[2], T);
      const px = T / Lh;
      M.uLebar.value = px * 8.4;
      M.uBiji.value = px * 13;
      M.uMaju.value = lari.semua ? lari.n : lari.ke + porsi();
      M.uPilih.value = lari.semua ? -1 : lari.ke;
    },
    /** Memasang duyungnya di petanya. Lp: jari-jari gelembungnya, dalam piksel. */
    renangkan(duyung, K, Lh, Lp, dt) {
      const e = K.matrixWorld.elements;
      kiri.set(e[0], e[1], e[2]);
      atas.set(e[4], e[5], e[6]);
      mundur.set(e[8], e[9], e[10]);
      // arah renangnya di layar
      v.set(D.dx, 0, D.dz);
      const [ax, ay] = [v.dot(kiri), v.dot(atas) * (1 - 0.72 * D.diam)];
      const arah = (Math.atan2(ay, ax) * 180) / Math.PI + 180;
      D.ekor.forEach((a, i) => {
        const tuju = i ? D.ekor[i - 1] : arah;
        D.ekor[i] = a + lipat(tuju - a) * (tenang ? 1 : 1 - Math.exp(-dt * (i ? 9 : 7)));
        if (i) D.ekor[i] = D.ekor[i - 1] + lipat(D.ekor[i] - D.ekor[i - 1]);
      });
      pose.pakai[0] = D.ekor[0];
      const dalam = v.set(D.x, PETA_Y, D.z).sub(K.position).dot(mundur) * -1;
      const r = Lp * ((dalam * 2 * Math.tan(rad(11))) / Lh); // jari-jarinya di dunia
      const s = (r / 2.7) * Math.max(0.001, D.tumbuh) * halus(ada * 1.6 - 0.6);
      const naik = r * (0.95 + 0.42 * D.diam + 1.1 * D.lompat);
      const maju = r * 3; // didekatkan ke kamera, supaya ekornya tidak tenggelam di peta
      const f = (dalam - maju) / dalam;
      duyung.akar.position.set(D.x, PETA_Y, D.z).addScaledVector(atas, naik).sub(K.position).multiplyScalar(f).add(K.position);
      duyung.akar.quaternion.copy(K.quaternion);
      duyung.akar.scale.setScalar(s * f);
      U.uDuyung.value.set(D.x, D.z, r * D.tumbuh * (1 - 0.25 * D.lompat), ada * (1 - 0.4 * D.lompat));
      // di petanya, bayangan dan jejaknya searah ekor yang terlihat
      const [bx, bz] = [Math.cos(rad(D.ekor[0])), Math.sin(rad(D.ekor[0])) / Math.min(-0.3, atas.z)];
      const h = Math.hypot(bx, bz);
      U.uArahD.value.set(-bx / h, -bz / h, D.laju * (1 - D.lompat));
      return pose;
    },
    titikKota: (id, w) => w.set(kota[id].x, PETA_Y, kota[id].z),
  };
}
