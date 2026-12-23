/* Kerang besar berisi mutiara: satu mutiara untuk tiap live Eli di 2026. Makin lama live-nya makin besar; yang hitam live jam sahur.
   Mutiaranya jatuh dan bertumpuk sungguhan (bola lawan bola, bola lawan cekungan kerang), jadi bisa disenggol. */
import { Color, Group, InstancedMesh, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three';
import { acakan, bintangLaut, campur, kembangSepatu, kerang, kisi, taruh } from './bentuk.js';
import { kelompok } from './permata.js';
import { KERANG_X as MX } from './tetapan.js';
import { fis, mesh } from './hp.js';

const PI = Math.PI;
const A = 1.10;
const RUSUK = 9;
const PJ = 8.6;
const LB = 1.02; // setengah bukaan kipas, jumlah rusuk, panjang dari engsel ke bibir, dan pengali lebarnya
const halus = (a, b, x) => {
  x = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const antara = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const rgb = h => new Color(h).toArray();

/** Jarak engsel ke bibir untuk arah q (-1..1). */
const bibir = (q, gerigi = 1) => PJ * (1 - .17 * Math.pow(Math.abs(q), 3)) * (1 + .022 * Math.cos(q * PI * RUSUK) * gerigi);
/** Dalamnya cekungan, 0..1. r: 0 di engsel, 1 di bibir. */
const cekung = (r, q) => Math.sin(PI * .955 * Math.pow(r, .72)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(q), 3.2)));

/** Tonjolan tulang kipasnya. */
const tulang = (r, q) => (Math.pow(.5 + .5 * Math.cos(q * PI * RUSUK), .55) - .62) * .30 * Math.pow(Math.min(1, r), .85);

/** Satu daun kerang, cekung ke atas, engselnya di titik nol, bibirnya ke +z. w: [dekat engsel, tengah, bibir, luar, luar muda]. */
function daun(dalam, w) {
  const [w1, w2, w3, w4, w5] = w.map(rgb);
  const tebal = .26;
  return kisi(RUSUK * 14, 58, (u, v) => {
    const q = u * 2 - 1;
    const a = q * A;
    const c = Math.cos(q * PI * RUSUK);
    const lipat = v < .52 ? 0 : v < .60 ? (v - .52) / .08 : 1;
    const r = v < .52 ? v / .52 : v < .60 ? 1 : 1 - (v - .60) / .40;
    const R = bibir(q) * r + Math.sin(lipat * PI) * tebal * .55;
    const rs = tulang(r, q) * (1 - .55 * lipat);
    const y = -dalam * cekung(Math.min(1, r), q) + rs - (1 - Math.cos(lipat * PI)) * .5 * tebal * (.4 + .6 * Math.min(1, r * 3));
    const pita = .5 + .5 * Math.sin(r * 26 + .8 * c);
    const isi = r < .46 ? antara(w1, w2, halus(.04, .46, r)) : antara(w2, w3, halus(.46, 1, r));
    const luar = antara(w4, w5, Math.min(1, pita * .55 + .45 * (.5 - .5 * c)));
    const alur = Math.pow(.5 + .5 * c, .5);
    return [Math.sin(a) * R * LB, y, Math.cos(a) * R, lipat < .5 ? isi.map((x, i) => x * ([.86, .62, .74][i] + [.14, .38, .26][i] * alur)) : luar];
  });
}
const BESAR = m => .0425 * Math.sqrt(Math.max(16, m || 110)); // jari-jari dalam cm; yang lamanya tidak tercatat dibuat sedang
export function buatMutiara(B, tenang, L) {
  // L: [{ lama, hitam }, ...] urut waktu
  const akar = new Group();
  const alas = new Group();
  const N = L.length;
  const ac = acakan(2026);
  akar.position.set(MX, 0, 0);
  akar.add(alas);
  const cat = fis({
    vertexColors: true,
    roughness: .24,
    clearcoat: 1,
    clearcoatRoughness: .05,
    iridescence: 1,
    iridescenceIOR: 1.55,
    iridescenceThicknessRange: [220, 520]
  }, { aurora: .20, kilau: .55, butir: 26 });

  // ---------- dua daun: yang bawah menampung mutiara, yang atas berdiri di belakang Eli
  const DALAM = 2.75;
  const MIRING = .155;
  const Y0 = 3.30;
  const Z0 = -4.0;
  const bawah = mesh(daun(DALAM, ['#ffb7da', '#fff0f6', '#ffd4e8', '#ff63aa', '#ffc7de']), cat, alas);
  bawah.position.set(0, Y0, Z0);
  bawah.rotation.x = MIRING;
  const atas = mesh(daun(1.9, ['#ff2f8e', '#ff7ab8', '#ffb9d9', '#ff63aa', '#ffc7de']), cat, alas);
  atas.position.set(0, Y0 - .35, Z0 + .15);
  atas.rotation.x = -PI / 2 - .20;
  atas.scale.set(1.10, -1, 1.16);
  // permata di bibir daun atas, dan mutiara di engselnya
  {
    const P = [];
    const pil = ['#ffffff', '#57e6dc', '#ffd1e4', '#ffffff', '#cdbcff'];
    const n = 78;
    atas.updateMatrix();
    const v = new Vector3();
    const arah = new Vector3(0, 1, 0).applyMatrix4(atas.matrix).sub(atas.position).normalize();
    for (let i = 0; i < n; i++) {
      const q = (i + .5) / n * 1.92 - .96;
      const a = q * A;
      const R = bibir(q) * .965;
      v.set(Math.sin(a) * R * LB, -1.9 * cekung(.965, q) + tulang(.965, q) + .05, Math.cos(a) * R).applyMatrix4(atas.matrix);
      P.push([v.x, v.y, v.z, arah.x, arah.y, arah.z, .165, pil[i % 5]]);
    }
    const k = kelompok(P, 5);
    alas.add(k.batu, k.bintang);
    B.permata.push(k);
  }
  const hias = [[kembangSepatu(), taruh(-5.35, .55, 4.35, .80, -.45, .2, 1.30)], [kembangSepatu('#ff8a3d', '#ffe0b0'), taruh(5.65, .45, 3.65, .85, .5, -.3, .92)], [bintangLaut('#ff9a3d', '#ffdca8'), taruh(4.10, .10, 5.55, .06, .7, 0, .84)], [kerang('#8fe9e2', '#ffffff', 8), taruh(-3.45, .10, 5.95, -.05, .5, 0, .70)], [bintangLaut('#19c9c2', '#d6fffa'), taruh(-7.1, .08, 2.9, .04, .2, 0, .62)]];
  mesh(campur(hias), B.cat, akar);

  // ---------- mutiara
  const g = new SphereGeometry(1, 28, 20);
  const m = new InstancedMesh(g, fis({
    color: '#ffffff',
    roughness: .15,
    clearcoat: 1,
    clearcoatRoughness: .03,
    iridescence: 1,
    iridescenceIOR: 1.55,
    iridescenceThicknessRange: [180, 460]
  }, { aurora: .40 }), N);
  const M = new Matrix4();
  const Q0 = new Quaternion();
  const S = new Vector3();
  const V = new Vector3();
  const w = new Color();
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  akar.add(m);
  const R = L.map(x => BESAR(x.lama));
  const P = new Float32Array(N * 3);
  const U = new Float32Array(N * 3);
  const warna = L.map(x => new Color(x.emas ? '#ffc648' : x.hitam ? '#15323c' : ['#fff4f6', '#ffe6ef', '#fdf0e2', '#eef6ff'][Math.floor(ac() * 4)]));
  const sorot = new Float32Array(N);
  const PILIH = new Color('#ff4f9e');
  const cm = Math.cos(MIRING);
  const sm = Math.sin(MIRING);
  const n3 = new Vector3();
  /** Titik di koordinat daun: r (0..1 di dalam bibir) dan tinggi permukaannya. */
  function muka(x, z) {
    const a = Math.atan2(x / LB, Math.max(.0001, z));
    const q = a / A;
    const b = bibir(Math.max(-1, Math.min(1, q)), 0);
    const r = Math.hypot(x / LB, z) / b;
    return Math.abs(q) >= 1 || z < 0 ? [2, 0] : [r, -DALAM * cekung(Math.min(1, r), q)];
  }
  const G = 30; // tarikan ke bawah, cm/s²
  const EZ = -.55; // letak foto Eli
  const PANTUL = .24;
  /** Bagian geser yang ditahan gesekan: seluruhnya kalau gesernya kecil dibanding dorongannya, selebihnya sebagian. */
  const rem = (geser, dorong) => geser < dorong * .55 ? 1 : dorong * .34 / geser;
  const dt0 = 1 / 120;
  const lalu = new Float32Array(N * 3); // letak sebelum langkah ini
  const tolak = new Float32Array(N * 3); // kecepatan pantulan yang ditambahkan sesudahnya
  const laju = new Float32Array(N); // laju sebelum diluruskan
  const kontak = new Uint8Array(N); // ada berapa singgungan di langkah ini
  const berat = R.map(r => r ** 3);
  const dekat = new Uint16Array(N * N); // pasangan yang cukup dekat untuk bersinggungan di langkah ini: i, j, i, j, ...
  let nDekat = 0;
  const bidang = new Float32Array(N * 8); // permukaan kerang di dekat tiap mutiara, dianggap datar selama satu langkah
  const diKerang = new Uint8Array(N);
  const potret = new Float32Array(N * 3); // letak saat terakhir diperiksa sudah diam atau belum
  let jalan = false;
  let mulai = 0;
  let umur = 0; // detik sejak dijatuhkan atau disenggol
  let periksa = 0;
  const bangun = () => {
    jalan = true;
    umur = periksa = 0;
  };
  function jatuh() {
    // Mulai dari atas, bergantian. Yang hitam dan yang emas belakangan supaya ada di atas tumpukan:
    // yang hitam tersebar dari kiri ke kanan, yang emas di depan.
    const kelas = i => L[i].emas ? 2 : L[i].hitam ? 1 : 0;
    const urut = L.map((_, i) => i).sort((a, b) => kelas(a) - kelas(b) || a - b);
    const hitam = urut.filter(k => kelas(k) === 1);
    for (let i = 0; i < N; i++) {
      const k = urut[i];
      const a = ac() * 6.283;
      const d = Math.sqrt(ac()) * 2.7;
      const h = hitam.indexOf(k);
      P[k * 3] = L[k].emas ? -1 : h < 0 ? Math.cos(a) * d : ((h + .5) / hitam.length - .5) * 7;
      P[k * 3 + 1] = 11 + i * .30 + ac() * .3;
      P[k * 3 + 2] = L[k].emas ? 2.2 : h < 0 ? 1.5 + Math.sin(a) * d * .55 : 2 + h % 3 * .5;
      U[k * 3] = U[k * 3 + 2] = 0;
      U[k * 3 + 1] = -7;
    }
    // yang kebetulan saling menembus dipisahkan dulu, supaya tidak terpental di udara
    for (let ulang = 0; ulang < 40; ulang++) {
      lalu.set(P);
      cariDekat();
      for (let i = 0; i < nDekat; i += 2) {
        antarBola(dekat[i], dekat[i + 1], false);
      }
    }
    mulai = 1;
    bangun();
  }
  /** Bola k menyentuh permukaan berarah n (keluar) sedalam d: didorong keluar, gesernya ditahan, dan kalau jatuhnya kencang memantul. */
  function sentuhan(k, nx, ny, nz, d, pertama) {
    P[k] += nx * d;
    P[k + 1] += ny * d;
    P[k + 2] += nz * d;
    kontak[k / 3]++;
    const gx = P[k] - lalu[k];
    const gy = P[k + 1] - lalu[k + 1];
    const gz = P[k + 2] - lalu[k + 2];
    const gn = gx * nx + gy * ny + gz * nz;
    const tx = gx - gn * nx;
    const ty = gy - gn * ny;
    const tz = gz - gn * nz;
    const f = rem(Math.sqrt(tx * tx + ty * ty + tz * tz), d);
    P[k] -= tx * f;
    P[k + 1] -= ty * f;
    P[k + 2] -= tz * f;
    const vn = U[k] * nx + U[k + 1] * ny + U[k + 2] * nz;
    if (pertama && vn < -4) {
      tolak[k] -= nx * vn * PANTUL;
      tolak[k + 1] -= ny * vn * PANTUL;
      tolak[k + 2] -= nz * vn * PANTUL;
    }
  }
  function cariDekat() {
    nDekat = 0;
    for (let i = 0; i < N; i++) {
      const x = P[i * 3];
      const y = P[i * 3 + 1];
      const z = P[i * 3 + 2];
      for (let j = i + 1; j < N; j++) {
        const s = R[i] + R[j] + .3;
        if (Math.abs(P[j * 3] - x) < s && Math.abs(P[j * 3 + 1] - y) < s && Math.abs(P[j * 3 + 2] - z) < s) {
          dekat[nDekat++] = i;
          dekat[nDekat++] = j;
        }
      }
    }
  }
  /** Dua bola yang bersinggungan saling mendorong menurut beratnya. */
  function antarBola(i, j, pertama) {
    const a = i * 3;
    const b = j * 3;
    const s = R[i] + R[j];
    const dx = P[b] - P[a];
    if (dx > s || dx < -s) {
      return;
    }
    const dy = P[b + 1] - P[a + 1];
    if (dy > s || dy < -s) {
      return;
    }
    const dz = P[b + 2] - P[a + 2];
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= s * s || d2 < 1e-9) {
      return;
    }
    const d = Math.sqrt(d2);
    const nx = dx / d;
    const ny = dy / d;
    const nz = dz / d;
    const wi = berat[j] / (berat[i] + berat[j]);
    const wj = 1 - wi;
    kontak[i]++;
    kontak[j]++;
    P[a] -= nx * (s - d) * wi;
    P[a + 1] -= ny * (s - d) * wi;
    P[a + 2] -= nz * (s - d) * wi;
    P[b] += nx * (s - d) * wj;
    P[b + 1] += ny * (s - d) * wj;
    P[b + 2] += nz * (s - d) * wj;
    const gx = P[b] - lalu[b] - P[a] + lalu[a];
    const gy = P[b + 1] - lalu[b + 1] - P[a + 1] + lalu[a + 1];
    const gz = P[b + 2] - lalu[b + 2] - P[a + 2] + lalu[a + 2];
    const gn = gx * nx + gy * ny + gz * nz;
    const tx = gx - gn * nx;
    const ty = gy - gn * ny;
    const tz = gz - gn * nz;
    const f = rem(Math.sqrt(tx * tx + ty * ty + tz * tz), s - d);
    P[a] += tx * f * wi;
    P[a + 1] += ty * f * wi;
    P[a + 2] += tz * f * wi;
    P[b] -= tx * f * wj;
    P[b + 1] -= ty * f * wj;
    P[b + 2] -= tz * f * wj;
    if (!pertama) {
      return;
    }
    const vn = ((U[b] - U[a]) * nx + (U[b + 1] - U[a + 1]) * ny + (U[b + 2] - U[a + 2]) * nz) * PANTUL;
    if (vn < -4 * PANTUL) {
      tolak[a] += nx * vn * wi;
      tolak[a + 1] += ny * vn * wi;
      tolak[a + 2] += nz * vn * wi;
      tolak[b] -= nx * vn * wj;
      tolak[b + 1] -= ny * vn * wj;
      tolak[b + 2] -= nz * vn * wj;
    }
  }
  function denganKerang(i, pertama) {
    const k = i * 3;
    const r = R[i];
    // ke koordinat daun: geser lalu putar balik kemiringannya
    let yo = P[k + 1] - Y0;
    let zo = P[k + 2] - Z0;
    let x = P[k];
    const y = yo * cm + zo * sm;
    let z = -yo * sm + zo * cm;
    const b = i * 8;
    if (pertama) {
      const [q, h0] = muka(x, z);
      diKerang[i] = q < 1 && (y - h0) * .22 < r + .06 ? 1 : 0;
      if (diKerang[i]) {
        const e = .05;
        const hx = Math.max(-3, Math.min(3, (muka(x + e, z)[1] - muka(x - e, z)[1]) / (2 * e)));
        const hz = Math.max(-3, Math.min(3, (muka(x, z + e)[1] - muka(x, z - e)[1]) / (2 * e)));
        n3.set(-hx, 1, -hz).normalize();
        bidang.set([x, z, h0, hx, hz, n3.x, n3.y, n3.z], b);
      }
    }
    if (diKerang[i]) {
      const h = bidang[b + 2] + bidang[b + 3] * (x - bidang[b]) + bidang[b + 4] * (z - bidang[b + 1]);
      const nx = bidang[b + 5];
      const ny = bidang[b + 6];
      const nz = bidang[b + 7];
      const dalam = r + .06 - (y - h) * ny;
      if (dalam > 0) {
        sentuhan(k, nx, ny * cm - nz * sm, ny * sm + nz * cm, dalam, pertama);
      }
    }
    // dinding tak terlihat dari bibir ke atas, jadi tidak ada yang tumpah
    x = P[k];
    yo = Math.min(5, P[k + 1] - Y0);
    zo = P[k + 2] - Z0;
    z = -yo * sm + zo * cm;
    const a = Math.atan2(x / LB, Math.max(.001, z));
    const l = Math.hypot(x / LB, z);
    const am = Math.max(-A * .90, Math.min(A * .90, a));
    const lm = Math.min(l, bibir(am / A, 0) * .955 - r);
    if (am !== a || lm < l) {
      const dx = Math.sin(am) * lm * LB - x;
      const dz = Math.cos(am) * lm - z;
      const d = Math.hypot(dx, dz);
      if (d > 1e-5) {
        sentuhan(k, dx / d, -dz / d * sm, dz / d * cm, d, pertama);
      }
    }
    // tidak menembus foto Eli
    if (Math.abs(P[k]) < 2.5 && P[k + 2] < EZ + r * .55 && P[k + 1] < 9) {
      P[k + 2] = EZ + r * .55;
    }
  }
  /** Satu langkah: jatuh, luruskan semua singgungan, lalu kecepatannya dihitung dari perpindahannya. Dengan begitu tumpukannya bisa diam. */
  function langkahBola(h) {
    umur += h;
    const redam = Math.exp(-h * (.5 + 9 * halus(2.4, 5, umur)));
    for (let i = 0; i < N * 3; i++) {
      if (i % 3 === 1) {
        U[i] -= G * h;
      }
      U[i] *= redam;
      lalu[i] = P[i];
      P[i] += U[i] * h;
      tolak[i] = 0;
    }
    for (let i = 0; i < N; i++) {
      laju[i] = Math.hypot(U[i * 3], U[i * 3 + 1], U[i * 3 + 2]);
      kontak[i] = 0;
    }
    cariDekat();
    for (let ulang = 0; ulang < 4; ulang++) {
      for (let i = 0; i < nDekat; i += 2) {
        antarBola(dekat[i], dekat[i + 1], !ulang);
      }
      for (let i = 0; i < N; i++) {
        denganKerang(i, !ulang);
      }
    }
    for (let i = 0; i < N * 3; i += 3) {
      // dorongan tidak boleh membuat mutiara lebih kencang dari semula, kecuali yang tadinya pelan
      const ux = (P[i] - lalu[i]) / h;
      const uy = (P[i + 1] - lalu[i + 1]) / h;
      const uz = (P[i + 2] - lalu[i + 2]) / h;
      const l = Math.sqrt(ux * ux + uy * uy + uz * uz);
      const tidur = kontak[i / 3] > 1 && l < .45; // sudah tertahan dan nyaris tak bergerak: diam di tempat
      if (tidur) {
        P[i] = lalu[i];
        P[i + 1] = lalu[i + 1];
        P[i + 2] = lalu[i + 2];
        U[i] = U[i + 1] = U[i + 2] = 0;
        continue;
      }
      const m = Math.min(1, Math.max(laju[i / 3], 8) / (l || 1));
      U[i] = ux * m + tolak[i];
      U[i + 1] = uy * m + tolak[i + 1];
      U[i + 2] = uz * m + tolak[i + 2];
    }
    // diam kalau seperempat detik tidak ada yang bergeser, atau paling lama tujuh detik
    if ((periksa += h) >= .25) {
      periksa = 0;
      let jauh = 0;
      for (let i = 0; i < N * 3; i++) {
        jauh = Math.max(jauh, Math.abs(P[i] - potret[i]));
        potret[i] = P[i];
      }
      if (jauh < .012 || umur > 7) {
        jalan = false;
        U.fill(0);
      }
    }
  }
  let sisa = 0;
  /** Memajukan mutiaranya. Mengembalikan true selama masih ada yang bergerak. */
  function langkah(dt, pilih) {
    if (jalan) {
      sisa = Math.min(.05, sisa + dt);
      while (jalan && sisa >= dt0) {
        langkahBola(dt0);
        sisa -= dt0;
      }
    }
    let gerak = jalan;
    const e = tenang ? 1 : 1 - Math.exp(-dt * 14);
    for (let i = 0; i < N; i++) {
      const t = i === pilih ? 1 : 0;
      if (Math.abs(sorot[i] - t) > .002) {
        sorot[i] += (t - sorot[i]) * e;
        gerak = true;
      } else {
        sorot[i] = t;
      }
    }
    return gerak;
  }
  function terapkan() {
    for (let i = 0; i < N; i++) {
      const s = sorot[i];
      const r = R[i] * (1 + .16 * s) * (mulai ? 1 : 0);
      m.setMatrixAt(i, M.compose(V.set(P[i * 3], P[i * 3 + 1] + .22 * s, P[i * 3 + 2] + .12 * s), Q0, S.set(r, r, r)));
      m.setColorAt(i, s ? w.copy(warna[i]).lerp(PILIH, s) : warna[i]);
    }
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
  }
  /** Langsung ke keadaan diam: untuk gerak dikurangi dan untuk gambar uji. */
  function tenangkan() {
    if (!mulai) {
      jatuh();
    }
    while (jalan) {
      langkahBola(dt0);
    }
  }
  /** Senggol dari titik p (koordinat akar) sejauh jr. */
  function senggol(p, kuat = 1, jr = 2.1) {
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      const dx = P[k] - p.x;
      const dy = P[k + 1] - p.y;
      const dz = P[k + 2] - p.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > jr + R[i]) {
        continue;
      }
      const f = (1 - d / (jr + R[i])) * kuat * 9;
      U[k] += dx / (d + .3) * f * .8;
      U[k + 1] += f * 1.15 + 1;
      U[k + 2] += dz / (d + .3) * f * .5;
    }
    bangun();
  }
  const titik = (i, v = new Vector3()) => v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(akar.matrixWorld);
  /** Mutiara terdekat yang kena sinar (koordinat dunia). */
  const o = new Vector3();
  const balik = new Matrix4();
  function kena(sinar) {
    o.copy(sinar.origin).applyMatrix4(balik.copy(akar.matrixWorld).invert());
    const d = sinar.direction;
    let jauh = 1e9;
    let k = -1;
    for (let i = 0; i < N; i++) {
      const x = P[i * 3] - o.x;
      const y = P[i * 3 + 1] - o.y;
      const z = P[i * 3 + 2] - o.z;
      const t = x * d.x + y * d.y + z * d.z;
      const s = x * x + y * y + z * z - t * t;
      const r = R[i] + .05;
      if (s < r * r && t - Math.sqrt(r * r - s) < jauh) {
        jauh = t - Math.sqrt(r * r - s);
        k = i;
      }
    }
    return k;
  }
  return {
    akar,
    N,
    R,
    P,
    langkah,
    terapkan,
    tenangkan,
    jatuh,
    senggol,
    titik,
    kena,
    get jalan() {
      return jalan;
    },
    get mulai() {
      return mulai;
    },
    EZ
  };
}
