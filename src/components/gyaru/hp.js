/* HP lipat yang didandani seperti outfit Eli di Jogja: pita macan, kerah bulu, anting hoop, dan satu permata untuk tiap show. */
import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { bingkai, kain, susunPermata } from './bentuk.js';
import { acakan, geo, papan, satukan, taruh, tepian } from '../wrapped/bentuk.js';
import { petaBulu, petaTuts } from './bahan.js';
import { kanvas, macan, tekstur } from '../wrapped/bahan.js';
import { kelompok } from '../wrapped/permata.js';

export const W = 5.3,
  P = 10.1,
  TB = 1.15,
  TL = 0.95,
  ZT = 4.96,
  HP2 = Math.PI / 2;
const mesh = (g, m, induk, { bayang = true, terima = true } = {}) => {
  const o = new Mesh(g, m);
  o.castShadow = bayang;
  o.receiveShadow = terima;
  induk?.add(o);
  return o;
};
const std = (o) => new MeshStandardMaterial(o),
  fis = (o) => new MeshPhysicalMaterial(o);

// Warna permata menurut tahun show: cokelat macan di 2018, makin terang, lalu makin pink sampai 2026
export const WARNA_TAHUN = {
  2018: '#4a1d10',
  2019: '#8a4218',
  2020: '#cf8a3c',
  2021: '#f3cf8e',
  2022: '#fdf6f2',
  2023: '#ffc6dc',
  2024: '#ff8dbd',
  2025: '#ff4b9b',
  2026: '#f5147a',
};

/** Nomor show yang permatanya besar: yang pertama dan tiap kelipatan seratus. */
export const permataBesar = (jumlah) => [1, ...Array.from({ length: Math.floor(jumlah / 100) }, (_, i) => (i + 1) * 100)];

export function buatHP({ show, gambarLogo }) {
  const akar = new Group(),
    badan = new Group(),
    tutup = new Group(),
    engsel = new Group();
  akar.add(badan, engsel);
  engsel.position.set(0, TB, 0);
  engsel.add(tutup);
  const kMacan = macan(),
    tMacan = tekstur(kMacan, { ulang: true }),
    tPanel = tekstur(kMacan, { ulang: true });
  tPanel.repeat.set(0.8, 1.54);
  const mutiara = fis({ color: '#fff3ef', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.3 }),
    emas = std({ color: '#ffd9a0', metalness: 1, roughness: 0.16 }),
    perak = std({ color: '#f4f1f3', metalness: 1, roughness: 0.12 }),
    hitam = fis({ color: '#07060a', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.02 }),
    gelap = std({ color: '#2b1a20', roughness: 0.6 });
  const B = { mutiara, emas, perak, hitam, gelap, tMacan, kMacan };

  // ---------- badan bawah: atasnya tuts, bawahnya ruang baterai
  const zB = 4.75;
  mesh(papan(W, P, 0.62, 0.95, 0.24).rotateX(-HP2), mutiara, badan).position.set(0, TB - 0.62, zB);
  mesh(bingkai(W, P, 0.56, 0.95, 0.26, 4.3, 6.7, 0.34, 0.95).rotateX(HP2), mutiara, badan).position.set(0, 0.56, zB);
  const panel = mesh(
    papan(4.62, 9.2, 0.05, 0.66, 0.04, { alas: false }).rotateX(-HP2),
    fis({ map: tPanel, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.06 }),
    badan,
    { bayang: false },
  );
  panel.position.set(0, TB - 0.012, zB + 0.06);
  {
    // tuts
    const tT = tekstur(petaTuts()),
      g = papan(1.26, 0.72, 0.2, 0.3, 0.09, { cembung: 0.03, n: 6, m: 4, cincin: 3 }).rotateX(-HP2),
      uv = g.attributes.uv,
      dasar = uv.array.slice(),
      mt = fis({ map: tT, color: '#fffdfb', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04, emissive: '#ff8dbd', emissiveIntensity: 0 }),
      T = [];
    const tuts = (i, x, z, sx = 1, sz = 1) => {
      const q = g.clone(),
        a = new Float32Array(dasar.length);
      for (let k = 0; k < a.length; k += 2) {
        a[k] = ((i % 5) + 0.5 + (dasar[k] - 0.5) * 0.95 * sx) / 5;
        a[k + 1] = 1 - (Math.floor(i / 5) + 0.5 - (dasar[k + 1] - 0.5) * 0.678 * sz) / 4;
      }
      q.setAttribute('uv', new BufferAttribute(a, 2));
      const o = mesh(q, mt, badan);
      o.position.set(x, TB, z);
      o.scale.set(sx, 1, sz);
      o.userData.tuts = i;
      T.push(o);
    };
    for (let i = 0; i < 12; i++) tuts(i, ((i % 3) - 1) * 1.42, 5.05 + Math.floor(i / 3) * 0.92);
    tuts(12, -1.55, 4.0, 0.9, 0.9);
    tuts(13, 1.55, 4.0, 0.9, 0.9);
    tuts(15, -1.55, 2.35, 0.9, 0.9);
    tuts(14, 1.55, 2.35, 0.9, 0.9);
    B.tuts = T;
    const cincin = new TorusGeometry(0.98, 0.13, 12, 60).rotateX(HP2);
    mesh(cincin, emas, badan).position.set(0, TB + 0.07, 3.18);
    mesh(new CylinderGeometry(0.86, 0.86, 0.12, 48), mutiara, badan).position.set(0, TB + 0.05, 3.18);
    const L = [],
      u = 0.192;
    [[-2, -1, 1, 2], [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5], [-2, -1, 0, 1, 2], [-1.5, -0.5, 0.5, 1.5], [-1, 0, 1], [-0.5, 0.5], [0]].forEach((x, j) =>
      x.forEach((v) => L.push([v * u, TB + 0.108, 3.18 + (j - 2.7) * u * 0.94, 0, 1, 0, u * 0.5, '#ff2f8e'])),
    );
    B.hati = kelompok(L, 13);
    badan.add(B.hati.batu, B.hati.bintang);
  }

  // ---------- tutup: dalamnya layar, luarnya permata
  const LL = 9.7,
    cembung = 0.17,
    tebal = TL - 0.03;
  mesh(papan(W, LL, tebal, 0.95, 0.26, { cembung, cincin: 14 }).rotateX(-HP2), mutiara, tutup).position.set(0, 0.03, ZT);
  mesh(
    papan(4.62, 8.92, 0.04, 0.62, 0.03, { alas: false }).rotateX(HP2),
    fis({ color: '#ff4f9e', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.04 }),
    tutup,
    { bayang: false },
  ).position.set(0, 0.045, ZT + 0.02);
  const layar = mesh(papan(4.34, 7.55, 0.02, 0.22, 0.012, { alas: false, n: 6 }).rotateX(HP2), new MeshBasicMaterial({ toneMapped: false }), tutup, {
    bayang: false,
  });
  layar.position.set(0, 0.012, ZT + 0.16);
  B.layar = layar.material;
  mesh(papan(1.05, 0.13, 0.03, 0.065, 0.02, { alas: false, n: 5, m: 3, cincin: 2 }).rotateX(HP2), emas, tutup, { bayang: false }).position.set(
    0,
    0.01,
    ZT + 4.18,
  );
  if (gambarLogo) {
    const [k, c] = kanvas(512, 200);
    c.drawImage(gambarLogo, 0, 0, 512, 195);
    const l = mesh(new PlaneGeometry(1.5, 0.586), new MeshBasicMaterial({ map: tekstur(k), transparent: true, opacity: 0.92 }), tutup, {
      bayang: false,
      terima: false,
    });
    l.geometry.rotateX(HP2);
    l.position.set(0, -0.002, ZT - 4.02);
    l.scale.setScalar(0.82);
  }
  mesh(new CylinderGeometry(0.5, 0.5, W - 0.7, 32).rotateZ(HP2), mutiara, akar).position.set(0, TB - 0.02, -0.04);

  // permata di muka luar: satu untuk satu show, ditambah satu dudukan kosong
  const N = show.length,
    besar = new Map([...permataBesar(N).map((no) => [no - 1, 1.95]), [N, 1.7]]),
    kecilLayar = { x: 0, y: 1.72, w: 2.42, h: 1.2, R: 0.3 },
    lebar = 4.98,
    tinggi = 8.42,
    zP = 5.42,
    susun = susunPermata(N + 1, besar, { w: lebar, h: tinggi, R: 0.74, layar: kecilLayar });
  const kubah = (x, y) => cembung * Math.max(0, 1 - ((2 * x) / (W - 0.52)) ** 2) * Math.max(0, 1 - ((2 * y) / (LL - 0.52)) ** 2),
    diTutup = (x, z) => {
      const Y = ZT - z,
        e = 0.02;
      return [
        x,
        0.03 + tebal + kubah(x, Y) - 0.015,
        z,
        -(kubah(x + e, Y) - kubah(x - e, Y)) / (2 * e),
        1,
        (kubah(x, Y + e) - kubah(x, Y - e)) / (2 * e),
      ];
    };
  const letakPermata = Array.from({ length: N }, (_, i) => [
      ...diTutup(susun.X[i], zP - susun.Y[i]),
      susun.r[i] * 0.985,
      WARNA_TAHUN[show[i][0].slice(0, 4)],
    ]),
    utama = kelompok(letakPermata, 21);
  tutup.add(utama.batu, utama.bintang);
  const [kx, ky, kz] = diTutup(susun.X[N], zP - susun.Y[N]),
    rK = susun.r[N],
    kosong = new Group();
  kosong.position.set(kx, ky, kz);
  tutup.add(kosong);
  mesh(new TorusGeometry(rK * 0.8, rK * 0.13, 10, 36).rotateX(HP2), emas, kosong).position.y = 0.05;
  mesh(new CylinderGeometry(rK * 0.74, rK * 0.74, 0.02, 30), gelap, kosong, { bayang: false }).position.y = 0.015;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3,
      o = mesh(new CylinderGeometry(rK * 0.07, rK * 0.1, 0.2, 8), emas, kosong);
    o.position.set(Math.cos(a) * rK * 0.82, 0.1, Math.sin(a) * rK * 0.82);
  }
  {
    // butiran perak kecil di sela-sela permata
    const L = [],
      ac = acakan(5);
    for (let k = 0; k < 9000 && L.length < 420; k++) {
      const x = (ac() - 0.5) * lebar,
        y = (ac() - 0.5) * tinggi,
        u = Math.max(0, Math.abs(x - kecilLayar.x) - kecilLayar.w / 2),
        v = Math.max(0, Math.abs(y - kecilLayar.y) - kecilLayar.h / 2);
      if (Math.hypot(u, v) < 0.05 || Math.hypot(Math.max(0, Math.abs(x) - lebar / 2 + 0.74), Math.max(0, Math.abs(y) - tinggi / 2 + 0.74)) > 0.7)
        continue;
      let d = 1;
      for (let i = 0; i <= N && d > 0.036; i++) d = Math.min(d, Math.hypot(susun.X[i] - x, susun.Y[i] - y) - susun.r[i]);
      if (d < 0.036) continue;
      let s = Math.min(0.062, d);
      for (const q of L) {
        s = Math.min(s, Math.hypot(q[0] - x, q[1] - y) - q[2]);
        if (s < 0.036) break;
      }
      if (s >= 0.036) L.push([x, y, s]);
    }
    const b = new InstancedMesh(new SphereGeometry(1, 10, 8), perak, L.length);
    L.forEach(([x, y, s], i) => {
      const [a, h, z] = diTutup(x, zP - y);
      b.setMatrixAt(i, taruh(a, h + s * 0.7, z, 0, 0, 0, s));
    });
    b.frustumCulled = false;
    tutup.add(b);
  }
  // layar kecil di luar
  const zK = zP - kecilLayar.y,
    [, yK] = diTutup(0, zK);
  mesh(papan(kecilLayar.w - 0.02, kecilLayar.h - 0.02, 0.12, 0.3, 0.05).rotateX(-HP2), perak, tutup).position.set(0, yK - 0.05, zK);
  mesh(papan(kecilLayar.w - 0.2, kecilLayar.h - 0.2, 0.02, 0.22, 0.012, { alas: false }).rotateX(-HP2), hitam, tutup, { bayang: false }).position.set(
    0,
    yK + 0.062,
    zK,
  );
  const [kk, ck] = kanvas(512, 236),
    tKecil = tekstur(kk),
    muka = mesh(new PlaneGeometry(2.0, 0.92).rotateX(-HP2), new MeshBasicMaterial({ map: tKecil, transparent: true, toneMapped: false }), tutup, {
      bayang: false,
      terima: false,
    });
  muka.position.set(0, yK + 0.088, zK);
  let isiKecil = '';
  const tulisKecil = (a, b = '') => {
    if (a + '|' + b === isiKecil) return;
    isiKecil = a + '|' + b;
    ck.clearRect(0, 0, 512, 236);
    ck.textAlign = 'center';
    ck.fillStyle = '#ffe3f0';
    ck.font = "760 128px 'Mona 112', 'Mona Sans', sans-serif";
    ck.fillText(a, 256, b ? 128 : 162);
    ck.font = "650 48px 'Mona Sans', sans-serif";
    ck.fillStyle = '#ff9ccb';
    ck.fillText(b, 256, 200);
    tKecil.needsUpdate = true;
  };

  // permata bingkai di sekeliling layar dan tuts (hiasan, tidak dihitung)
  const keliling = (w, h, R, jarak) => {
    const T = tepian(w, h, R, 24),
      L = [];
    let sisa = 0;
    for (let i = 0; i < T.length; i++) {
      const a = T[i],
        b = T[(i + 1) % T.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!l) continue;
      let s = sisa;
      while (s < l) {
        L.push([a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l]);
        s += jarak;
      }
      sisa = s - l;
    }
    return L;
  };
  const pilihan = ['#ffffff', '#ff6fae', '#ffd1e4', '#ff3d92', '#fff1e2'],
    ac = acakan(9),
    bawah = kelompok(
      keliling(4.95, 9.68, 0.8, 0.262)
        .filter(([, y]) => zB - y > 0.9)
        .map(([x, y]) => [x, TB - 0.01, zB - y, 0, 1, 0, 0.124, pilihan[Math.floor(ac() * 5)]]),
      4,
    ),
    dalam = kelompok(
      keliling(4.95, 9.28, 0.8, 0.262).map(([x, y]) => [x, 0.04, ZT + y, 0, -1, 0, 0.124, pilihan[Math.floor(ac() * 5)]]),
      8,
    );
  badan.add(bawah.batu, bawah.bintang);
  tutup.add(dalam.batu, dalam.bintang);

  // ---------- pita macan di dua sudut tutup
  const satin = fis({
      map: tMacan,
      side: DoubleSide,
      roughness: 0.5,
      sheen: 1,
      sheenRoughness: 0.35,
      sheenColor: new Color('#fff0e4'),
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
    }),
    pita = (s) => {
      const g = new Group(),
        pelan = (x) => {
          x = Math.max(0, Math.min(1, x));
          return x * x * (3 - 2 * x);
        },
        lebarPita = (x) => (x < 0.58 ? 0.17 + 0.47 * pelan(x / 0.58) : 0.64 - 0.13 * ((x - 0.58) / 0.42) ** 2),
        X = (t) => (1 - Math.cos(t * Math.PI * 2)) / 2;
      const putaran = (k, z0) =>
        kain(
          (t) => {
            const a = t * Math.PI * 2,
              x = X(t);
            return [
              k * 1.7 * Math.pow(x, 0.86),
              0.16 * x - 0.1 * x * x + 0.04 * Math.sin(a),
              z0 + 0.46 * Math.sin(a) * (0.62 + 0.38 * x) * (1 - 0.22 * x),
            ];
          },
          () => [0.12 * k, 1, 0],
          (t) => lebarPita(X(t)),
          {
            n: 72,
            m: 16,
            ulang: 0.235,
            lipat: (t, q) => {
              const u = Math.min(t, 1 - t),
                z = (t - 0.5) / 0.15;
              return (
                -k * 0.3 * q * q * Math.exp(-z * z) +
                0.075 * Math.exp(-u * 7) * Math.cos(q * 8.5) +
                0.03 * Math.sin(q * 4.6 + t * 5) * (1 - Math.exp(-z * z))
              );
            },
          },
        );
      const ekor = (k, pj, z0) =>
        kain(
          (t) => [
            k * (0.08 + 0.4 * Math.pow(t, 0.75) + 0.1 * Math.sin(t * 5.4)),
            -0.05 - pj * t,
            z0 + 0.2 * Math.min(1, t * 5) + 0.1 * Math.sin(t * 7.5 + k),
          ],
          (t) => [Math.cos(0.32 * Math.sin(t * 5.6 + k)), 0.12, Math.sin(0.32 * Math.sin(t * 5.6 + k))],
          (t) => 0.15 + 0.17 * Math.min(1, t * 5),
          { n: 56, m: 6, ulang: 0.235, ujung: 0.34 },
        );
      const besar = s > 0 ? 1 : 1;
      mesh(satukan([[putaran(1, 0.04)], [putaran(-1, 0.04)]]), satin, g);
      mesh(satukan([[ekor(0.95 * s, 4.3 * besar, 0.1)], [ekor(-0.75 * s, 3.4 * besar, 0.03)]]), satin, g);
      const simpul = new SphereGeometry(1, 40, 28);
      {
        const q = simpul.attributes.position;
        for (let i = 0; i < q.count; i++) {
          const x = q.getX(i),
            y = q.getY(i),
            z = q.getZ(i),
            m = 1 - 0.1 * Math.exp(-y * y * 9) + 0.05 * Math.cos(Math.atan2(z, x) * 7);
          q.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), 0.86) * 0.35 * m, Math.sign(y) * Math.pow(Math.abs(y), 0.82) * 0.44, z * 0.33 * m);
        }
        simpul.computeVertexNormals();
      }
      const uv = simpul.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.26 + 0.3);
      mesh(simpul, satin, g).position.z = 0.22;
      return g;
    };
  const pitaKi = pita(-1),
    pitaKa = pita(1);
  for (const [g, s] of [
    [pitaKi, -1],
    [pitaKa, 1],
  ]) {
    g.position.set(s * 2.42, -0.18, 9.42);
    g.rotation.set(HP2, 0, 0);
    g.rotateZ(-s * 0.3);
    g.scale.setScalar(1.02);
    tutup.add(g);
  }
  B.pita = [pitaKi, pitaKa];

  // ---------- kerah bulu melingkari engsel
  const bulu = buatBulu();
  akar.add(bulu);
  bulu.position.set(0, TB + 0.3, 0.3);
  B.bulu = bulu;

  // ---------- gantungan: mutiara, huruf E L I, dan anting hoop
  const tali = buatTali(B);
  akar.add(tali);
  return {
    akar,
    badan,
    tutup,
    engsel,
    tali,
    B,
    utama,
    bawah,
    dalam,
    susun,
    kosong,
    tulisKecil,
    letakPermata,
    zP,
    permatanya: [utama, bawah, dalam],
    posisiKosong: [kx, ky, kz],
    rK,
  };
}

function buatBulu() {
  const L = 5.75,
    r = 0.4,
    na = 40,
    nb = 70,
    lapis = 30,
    p = [],
    n = [],
    uv = [],
    h = [],
    ix = [];
  let o = 0;
  for (let k = 0; k < lapis; k++) {
    for (let i = 0; i <= nb; i++) {
      const t = i / nb,
        x = (t - 0.5) * L,
        u = Math.max(0, Math.abs(x) - (L / 2 - r)) / r,
        s = Math.sqrt(Math.max(0, 1 - u * u)),
        nx = Math.sign(x) * u;
      for (let j = 0; j <= na; j++) {
        const a = (j / na) * Math.PI * 2;
        p.push(x, Math.cos(a) * r * s, Math.sin(a) * r * s);
        n.push(nx, Math.cos(a) * s, Math.sin(a) * s);
        uv.push(t * L * 0.62, (j / na) * 1.75);
        h.push(k / (lapis - 1));
      }
    }
    for (let i = 0; i < nb; i++)
      for (let j = 0; j < na; j++) {
        const a = o + i * (na + 1) + j;
        ix.push(a, a + na + 1, a + 1, a + 1, a + na + 1, a + na + 2);
      }
    o += (nb + 1) * (na + 1);
  }
  const g = geo(p, n, uv, ix);
  g.setAttribute('aH', new BufferAttribute(new Float32Array(h), 1));
  const m = new ShaderMaterial({
      uniforms: {
        peta: { value: petaBulu() },
        uL: { value: new Vector3(-0.5, 0.82, 0.62).normalize() },
        uGoyang: { value: 0 },
        uTekan: { value: 0 },
      },
      side: DoubleSide,
      alphaToCoverage: true,
      vertexShader: /* glsl */ `attribute float aH; uniform float uGoyang, uTekan; varying vec2 vUv; varying float vH; varying vec3 vN, vD; varying float vX;
      void main() { vUv = uv; vH = aH; vX = position.x; float pj = .80*(.80+.24*sin(position.x*3.1+normal.y*2.)+.14*sin(position.x*7.7+normal.z*5.)); vec3 q = position+normal*aH*pj; q.y -= aH*aH*(.30+.10*sin(position.x*5.)); q.x += aH*aH*(.12*sin(position.x*4.3+normal.y*3.)+uGoyang); q.z += aH*aH*.10*sin(position.x*6.1); q.y *= 1.-uTekan*.35; vN = normalize(mat3(modelMatrix)*normal); vec4 P = modelMatrix*vec4(q, 1.); vD = cameraPosition-P.xyz; gl_Position = projectionMatrix*viewMatrix*P; }`,
      fragmentShader: /* glsl */ `uniform sampler2D peta; uniform vec3 uL; varying vec2 vUv; varying float vH; varying vec3 vN, vD; varying float vX;
      void main() { vec2 u = vUv+vec2(.05*sin(vUv.y*9.+vUv.x*3.), 0.)*vH*vH; vec4 s = texture2D(peta, u); float a = smoothstep(vH*.96-.04, vH*.96+.05, s.r); if (vH > .02 && a < .02) discard;
        vec3 N = normalize(vN), V = normalize(vD); float g = .5+.5*sin(vX*2.3+s.g*5.), ujung = smoothstep(.35, 1., vH); vec3 c = mix(vec3(.62, .55, .53), vec3(.93, .90, .87), smoothstep(.05, .7, vH)); c = mix(c, vec3(.30, .245, .24), smoothstep(.62, .96, .55*g+.55*s.g)*.72); c = mix(c, vec3(1.), .5*step(.80, s.g)*ujung);
        float l = max(0., dot(N, uL)*.62+.38), tepi = pow(1.-abs(dot(N, V)), 2.); c *= mix(.34, 1., pow(vH, .8))*(.42+.86*l); c += tepi*vH*.20*vec3(1., .86, .92); gl_FragColor = vec4(c, vH < .02 ? 1. : a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    b = new Mesh(g, m);
  b.castShadow = false;
  const inti = new Mesh(new CylinderGeometry(0.86, 0.86, L - 0.1, 20).rotateZ(HP2), new MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  inti.castShadow = true;
  b.add(inti);
  return b;
}

function buatTali(B) {
  const g = new Group(),
    J = [
      [2.75, 0.5, 0.6],
      [3.35, 0.34, 1.5],
      [3.95, 0.28, 2.7],
      [4.1, 0.28, 4.0],
      [3.86, 0.28, 5.3],
      [4.0, 0.28, 6.6],
      [4.55, 0.28, 7.8],
    ],
    C = (t) => {
      const n = J.length - 1,
        y = Math.max(0, Math.min(0.9999, t)) * n,
        i = Math.floor(y),
        f = y - i,
        a = J[Math.max(0, i - 1)],
        b = J[i],
        c = J[i + 1],
        d = J[Math.min(n, i + 2)];
      return [0, 1, 2].map(
        (k) => b[k] + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + f * (3 * (b[k] - c[k]) + d[k] - a[k]))),
      );
    };
  const mut = new MeshPhysicalMaterial({
      color: '#fff4ee',
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      iridescence: 0.6,
      iridescenceIOR: 1.35,
    }),
    bola = new SphereGeometry(1, 28, 18),
    tabel = [0];
  let lama = C(0);
  for (let i = 1; i <= 400; i++) {
    const q = C(i / 400);
    tabel.push(tabel[i - 1] + Math.hypot(...q.map((x, k) => x - lama[k])));
    lama = q;
  }
  const di = (l) => {
    let i = 0;
    while (i < 400 && tabel[i] < l) i++;
    return i / 400;
  };
  const [k, c] = kanvas(768, 256);
  ['E', 'L', 'I'].forEach((h, i) => {
    c.fillStyle = '#fffaf6';
    c.fillRect(i * 256, 0, 256, 256);
    c.strokeStyle = '#ff5fa8';
    c.lineWidth = 12;
    c.strokeRect(i * 256 + 30, 30, 196, 196);
    c.fillStyle = '#1c0a10';
    c.font = "880 176px 'Mona Sans', sans-serif";
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(h, i * 256 + 128, 138);
  });
  const tH = tekstur(k),
    plastik = new MeshPhysicalMaterial({ map: tH, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05 });
  let l = 0.35;
  const ukuran = [0.2, 0.24, 0.24, 0.28, 'E', 0.22, 'L', 0.22, 'I', 0.28, 0.24, 0.24, 0.24, 0.2, 0.2];
  for (const u of ukuran) {
    const r = typeof u === 'number' ? u : 0.33;
    l += r;
    const t = di(l),
      q = C(t),
      v = C(Math.min(1, t + 0.01)),
      a = Math.atan2(v[0] - q[0], v[2] - q[2]);
    if (typeof u === 'number') {
      const o = mesh(bola, u > 0.25 ? B.perak : mut, g);
      o.position.set(q[0], Math.max(u, q[1]), q[2]);
      o.scale.setScalar(u);
    } else {
      const i = 'ELI'.indexOf(u),
        s = papan(0.62, 0.62, 0.62, 0.16, 0.13, { n: 6, m: 4, cincin: 3 }),
        uv = s.attributes.uv,
        nr = s.attributes.normal;
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, (i + (nr.getZ(j) > 0.3 ? 0.5 + (uv.getX(j) - 0.5) * 0.96 : 0.04)) / 3, nr.getZ(j) > 0.3 ? uv.getY(j) : 0.04);
      const o = mesh(s, plastik, g);
      s.translate(0, 0, -0.31);
      s.rotateX(-HP2);
      o.position.set(q[0], 0.33, q[2]);
      o.rotation.y = a * 0.5 + [0.16, -0.12, 0.1][i];
    }
    l += r + 0.015;
  }
  const [hx, , hz] = C(di(l + 0.1));
  const hoop = mesh(new TorusGeometry(1.0, 0.075, 14, 80), B.perak, g);
  hoop.rotation.set(HP2 - 0.06, 0, 0);
  hoop.position.set(hx + 0.25, 0.1, hz + 0.92);
  const sambung = mesh(new TorusGeometry(0.2, 0.035, 10, 30), B.emas, g);
  sambung.position.set(hx + 0.08, 0.16, hz);
  sambung.rotation.set(1.2, 0.5, 0);
  g.userData.hoop = hoop;
  return g;
}
