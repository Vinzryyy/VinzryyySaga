/* HP lipat mermaid gyaru. Di tutupnya ada ekor dengan satu sisik untuk tiap show Eli di 2026, siripnya jadi pita macan toska.
   Engselnya ditutup busa krim, tempat Eli keluar. Dua belas tutsnya dua belas bulan. */
import {
  BufferAttribute, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group,
  InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from 'three';
import { acakan, barisSisik, bintangLaut, campur, ekor, keong, kembangSepatu, kerang, krim, papan, sirip, sisik, taruh, tepian, tepiSirip } from './bentuk.js';
import { kanvas, macanSirip, macanToska, petaTuts, tekstur } from './bahan.js';
import { kelompok } from './permata.js';
import { basahi } from './air.js';

export const W = 5.3;
export const P = 10.1;
export const TB = 1.15;
const TL = .95;
const ZT = 4.96;
export const HP2 = Math.PI / 2;
export const mesh = (g, m, induk, { bayang = true, terima = true } = {}) => {
  const o = new Mesh(g, m);
  o.castShadow = bayang;
  o.receiveShadow = terima;
  induk?.add(o);
  return o;
};
export const std = (o, b) => basahi(new MeshStandardMaterial(o), b);
export const fis = (o, b) => basahi(new MeshPhysicalMaterial(o), b);
const mutiaraO = {
  color: '#fff1f0',
  roughness: .26,
  clearcoat: 1,
  clearcoatRoughness: .05,
  iridescence: 1,
  iridescenceIOR: 1.45,
  iridescenceThicknessRange: [220, 420]
};

export function buatHP({ show, warna, gambarLogo, redup, lagi = true }) {
  const akar = new Group();
  const badan = new Group();
  const tutup = new Group();
  const engsel = new Group();
  akar.add(badan, engsel);
  engsel.position.set(0, TB, 0);
  engsel.add(tutup);
  const kMacan = macanToska();
  const tPanel = tekstur(kMacan, { ulang: true });
  tPanel.repeat.set(.80, 1.54);
  const mutiara = fis(mutiaraO);
  const emas = std({ color: '#ffdca6', metalness: 1, roughness: .16 });
  const perak = std({ color: '#f1f6fa', metalness: 1, roughness: .12 });
  const hitam = new MeshBasicMaterial({ color: '#06161c', toneMapped: false });
  const gelap = std({ color: '#123039', roughness: .6 });
  const cat = fis({
    vertexColors: true,
    roughness: .30,
    clearcoat: .9,
    clearcoatRoughness: .10,
    iridescence: .55,
    iridescenceIOR: 1.3
  });
  const butir = fis({
    color: '#f7dfe4',
    roughness: .20,
    clearcoat: 1,
    clearcoatRoughness: .04,
    iridescence: 1,
    iridescenceIOR: 1.55,
    iridescenceThicknessRange: [180, 460]
  }, { aurora: .62 });
  const B = { mutiara, emas, perak, hitam, gelap, cat, butir, kMacan };

  // ---------- badan bawah
  const zB = 4.75;
  mesh(papan(W, P, .62, .95, .24).rotateX(-HP2), mutiara, badan).position.set(0, TB - .62, zB);
  mesh(papan(W, P, .56, .95, .26).rotateX(HP2), mutiara, badan).position.set(0, .56, zB);
  mesh(papan(4.62, 9.2, .05, .66, .04, { alas: false }).rotateX(-HP2), fis({ map: tPanel, roughness: .42, clearcoat: 1, clearcoatRoughness: .06 }, { kilau: .5, butir: 17 }), badan, { bayang: false }).position.set(0, TB - .012, zB + .06);
  {
    const tT = tekstur(petaTuts());
    const g = papan(1.26, .72, .2, .3, .09, { cembung: .03, n: 6, m: 4, cincin: 3 }).rotateX(-HP2);
    const dasar = g.attributes.uv.array.slice();
    const T = [];
    const tuts = (i, x, z, sx = 1, sz = 1) => {
      const q = g.clone();
      const a = new Float32Array(dasar.length);
      for (let k = 0; k < a.length; k += 2) {
        a[k] = (i % 5 + .5 + (dasar[k] - .5) * .95 * sx) / 5;
        a[k + 1] = 1 - (Math.floor(i / 5) + .5 - (dasar[k + 1] - .5) * .678 * sz) / 4;
      }
      q.setAttribute('uv', new BufferAttribute(a, 2));
      const o = mesh(q, fis({
        map: tT,
        color: '#fffaf6',
        roughness: .20,
        clearcoat: 1,
        clearcoatRoughness: .04,
        iridescence: .35,
        iridescenceIOR: 1.3,
        emissive: '#19e0d2',
        emissiveMap: tT,
        emissiveIntensity: 0
      }), badan);
      o.position.set(x, TB, z);
      o.scale.set(sx, 1, sz);
      o.userData.tuts = i;
      T.push(o);
    };
    for (let i = 0; i < 12; i++) {
      tuts(i, (i % 3 - 1) * 1.42, 5.05 + Math.floor(i / 3) * .92);
    }
    tuts(12, -1.55, 4.0, .9, .9);
    tuts(13, 1.55, 4.0, .9, .9);
    tuts(15, -1.55, 2.35, .9, .9);
    tuts(14, 1.55, 2.35, .9, .9);
    B.tuts = T;
    mesh(new TorusGeometry(.98, .13, 12, 60).rotateX(HP2), emas, badan).position.set(0, TB + .07, 3.18);
    B.pad = mesh(new CylinderGeometry(.86, .86, .12, 48), mutiara, badan);
    B.pad.position.set(0, TB + .05, 3.18);
    const k = mesh(kerang('#ff7fbb', '#fff2ea', 9), cat, badan);
    k.position.set(0, TB + .10, 3.72);
    k.rotation.y = Math.PI;
    k.scale.set(.66, .55, .66);
    const m = mesh(new SphereGeometry(.17, 24, 16), butir, badan);
    m.position.set(0, TB + .27, 3.60);
  }

  // ---------- tutup: dalamnya layar, luarnya ekor
  const LL = 9.7;
  const cembung = .17;
  const tebal = TL - .03;
  mesh(papan(W, LL, tebal, .95, .26, { cembung, cincin: 14 }).rotateX(-HP2), mutiara, tutup).position.set(0, .03, ZT);
  mesh(papan(4.62, 8.92, .04, .62, .03, { alas: false }).rotateX(HP2), fis({
    color: '#22cfc7',
    roughness: .22,
    clearcoat: 1,
    clearcoatRoughness: .04,
    iridescence: .8,
    iridescenceIOR: 1.4
  }, { kilau: .9, butir: 30, aurora: .3 }), tutup, { bayang: false }).position.set(0, .045, ZT + .02);
  const layar = mesh(papan(4.34, 7.55, .02, .22, .012, { alas: false, n: 6 }).rotateX(HP2), new MeshBasicMaterial({ toneMapped: false }), tutup, { bayang: false });
  layar.position.set(0, .012, ZT + .16);
  B.layar = layar.material;
  B.kaca = layar;
  mesh(papan(1.05, .13, .03, .065, .02, { alas: false, n: 5, m: 3, cincin: 2 }).rotateX(HP2), emas, tutup, { bayang: false }).position.set(0, .01, ZT + 4.18);
  if (gambarLogo) {
    const [k, c] = kanvas(512, 200);
    c.drawImage(gambarLogo, 0, 0, 512, 195);
    const l = mesh(new PlaneGeometry(1.5, .586), new MeshBasicMaterial({ map: tekstur(k), transparent: true, opacity: .92 }), tutup, { bayang: false, terima: false });
    l.geometry.rotateX(HP2);
    l.position.set(0, -.002, ZT - 4.02);
    l.scale.setScalar(.82);
  }
  mesh(new CylinderGeometry(.5, .5, W - .7, 32).rotateZ(HP2), mutiara, akar).position.set(0, TB - .02, -.04);
  const kubah = (x, y) => cembung * Math.max(0, 1 - (2 * x / (W - .52)) ** 2) * Math.max(0, 1 - (2 * y / (LL - .52)) ** 2);
  const alas = (x, z) => .03 + tebal + kubah(x, ZT - z);
  mesh(papan(4.9, 9.3, .03, .78, .02, { alas: false, cembung, cincin: 14 }).rotateX(-HP2), fis({
    color: '#ffb3d9',
    roughness: .20,
    clearcoat: 1,
    clearcoatRoughness: .03,
    iridescence: 1,
    iridescenceIOR: 1.6,
    iridescenceThicknessRange: [240, 520]
  }, { kilau: 1.4, butir: 30, aurora: .55 }), tutup, { bayang: false }).position.set(0, .03 + tebal - .012, ZT);

  // ekor, sisik, sirip
  const N = show.length;
  const E = ekor({ alas, baris: barisSisik(N + (lagi ? 1 : 0)) });
  const gelapToska = fis({ color: '#0a8f93', roughness: .25, clearcoat: 1, clearcoatRoughness: .05, iridescence: 1 }, { kilau: .9, butir: 24, pendar: .10 });
  mesh(E.badan, gelapToska, tutup);
  const gS = sisik();
  const ket = new InstancedBufferAttribute(new Float32Array(N * 4), 4);
  const mS = new InstancedMesh(gS, fis({
    color: '#ffffff',
    roughness: .20,
    metalness: .10,
    clearcoat: 1,
    clearcoatRoughness: .035,
    iridescence: 1,
    iridescenceIOR: 1.75,
    iridescenceThicknessRange: [250, 480],
    side: DoubleSide
  }, { ket: true, kilau: 1.7, butir: 26, pendar: 1.15, redup, aurora: .62 }), N);
  const M = new Matrix4();
  const v = new Vector3();
  const s = new Vector3();
  const ac = acakan(31);
  const w = new Color();
  ket.setUsage(DynamicDrawUsage);
  gS.setAttribute('aKet', ket);
  const letak = E.S.map(q => ({ ...q, t: q.p }));
  for (let i = 0; i < N; i++) {
    const q = E.S[i];
    mS.setMatrixAt(i, M.compose(v.set(...q.p), q.q, s.set(q.lebar, Math.min(q.lebar, q.panjang), q.panjang)));
    mS.setColorAt(i, w.set(warna(show[i])));
    ket.setXYZW(i, 0, 0, 0, ac());
  }
  mS.castShadow = mS.receiveShadow = true;
  mS.frustumCulled = false;
  tutup.add(mS);
  if (lagi) {
    // satu dudukan kosong untuk show berikutnya: sisik bening dengan bingkai emas
    const q = E.S[N];
    const g = new Group();
    const T = [];
    g.position.set(...q.p);
    g.quaternion.copy(q.q);
    g.scale.set(q.lebar, Math.min(q.lebar, q.panjang), q.panjang);
    g.position.y += .05;
    tutup.add(g);
    const kaca = mesh(sisik(), fis({
      color: '#f2fffd',
      roughness: .10,
      transparent: true,
      opacity: .80,
      clearcoat: 1,
      clearcoatRoughness: .02,
      iridescence: 1,
      iridescenceIOR: 1.7,
      iridescenceThicknessRange: [220, 460],
      side: DoubleSide
    }, { pendar: .35, aurora: .5 }), g, { bayang: false });
    kaca.renderOrder = 3;
    for (let i = 0; i <= 28; i++) {
      const a = (1 - i / 28 * 2) * 1.02;
      T.push(new Vector3(Math.sin(a) * .615, .02, Math.cos(a) * 1.03));
    }
    T.unshift(new Vector3(Math.sin(1.02) * .31, .06, Math.cos(1.02) * .5), new Vector3(Math.sin(1.02) * .55, .05, Math.cos(1.02) * .9));
    T.push(new Vector3(-Math.sin(1.02) * .55, .05, Math.cos(1.02) * .9), new Vector3(-Math.sin(1.02) * .31, .06, Math.cos(1.02) * .5), new Vector3(0, .07, .02));
    T.unshift(new Vector3(0, .07, .02));
    mesh(new TubeGeometry(new CatmullRomCurve3(T), 120, .034, 8), emas, g);
    B.kosong = g;
  }
  const gF = sirip();
  const tF = tekstur(macanSirip(), { ulang: true });
  tF.repeat.set(1.45, 1.45);
  const mF = fis({
    map: tF,
    side: DoubleSide,
    roughness: .34,
    sheen: 1,
    sheenRoughness: .3,
    sheenColor: new Color('#ffd6ee'),
    clearcoat: .8,
    clearcoatRoughness: .14,
    iridescence: 1,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [200, 420],
    emissive: '#ffffff',
    emissiveMap: tF,
    emissiveIntensity: .16
  }, { kilau: 1.5, butir: 230, uvKilau: true, pendar: .16, aurora: .20 });
  const gSirip = new Group();
  mesh(gF, mF, gSirip);
  {
    const T = tepiSirip(92);
    const b = new InstancedMesh(new SphereGeometry(1, 12, 9), butir, T.length);
    T.forEach(([x, y, z], i) => b.setMatrixAt(i, taruh(x, y + .01, z, 0, 0, 0, .062 + .02 * (i % 2))));
    b.castShadow = true;
    b.frustumCulled = false;
    gSirip.add(b);
  }
  gSirip.position.set(E.pangkal.p[0], E.pangkal.p[1] - .16, E.pangkal.p[2] - .20);
  gSirip.rotation.y = E.pangkal.putar;
  tutup.add(gSirip);
  B.sirip = gSirip;
  {
    // simpul di pangkal sirip dan ikat pinggang mutiara di pangkal ekor
    const L = [];
    for (let i = 0; i <= 13; i++) {
      const [x, y, z] = E.P(.985, Math.PI * i / 13, 1.12);
      L.push([x, y, z, .10]);
    }
    for (let i = 0; i <= 25; i++) {
      const [x, y, z] = E.P(.0, Math.PI * i / 25, 1.03);
      L.push([x, y, z - .02, .125]);
    }
    for (let i = 0; i <= 21; i++) {
      const [x, y, z] = E.P(.0, Math.PI * (i + .5) / 22, .98);
      L.push([x, y + .02, z - .24, .10]);
    }
    const b = new InstancedMesh(new SphereGeometry(1, 18, 12), butir, L.length);
    L.forEach(([x, y, z, r], i) => b.setMatrixAt(i, taruh(x, y, z, 0, 0, 0, r)));
    b.castShadow = b.receiveShadow = true;
    b.frustumCulled = false;
    tutup.add(b);
    const k = mesh(kerang('#ff7fbb', '#fff4ec', 9), cat, tutup);
    k.position.set(0, alas(0, 3.2) + .80, 2.98);
    k.scale.set(.62, .62, .56);
    k.rotation.x = .42;
    const q = mesh(new SphereGeometry(.17, 24, 16), butir, tutup);
    q.position.set(0, alas(0, 3.2) + .98, 3.30);
  }

  // layar kecil di luar
  const zK = 1.98;
  const yK = alas(0, zK);
  mesh(papan(2.42, 1.16, .16, .3, .05).rotateX(-HP2), perak, tutup).position.set(0, yK - .07, zK);
  mesh(papan(2.24, .98, .02, .22, .012, { alas: false }).rotateX(-HP2), hitam, tutup, { bayang: false }).position.set(0, yK + .083, zK);
  const [kk, ck] = kanvas(512, 224);
  const tKecil = tekstur(kk);
  const muka = mesh(new PlaneGeometry(2.06, .90).rotateX(-HP2), new MeshBasicMaterial({ map: tKecil, transparent: true, toneMapped: false }), tutup, { bayang: false, terima: false });
  muka.position.set(0, yK + .108, zK);
  let isiKecil = '';
  const tulisKecil = (a, b = '') => {
    if (a + '|' + b === isiKecil) {
      return;
    }
    isiKecil = a + '|' + b;
    ck.clearRect(0, 0, 512, 224);
    ck.textAlign = 'center';
    ck.fillStyle = '#dffffb';
    let u = 124;
    do {
      ck.font = `760 ${u}px 'Mona 112', 'Mona Sans', sans-serif`;
      u -= 6;
    } while (ck.measureText(a).width > 470 && u > 40);
    ck.fillText(a, 256, b ? 112 : 154);
    ck.font = "650 48px 'Mona Sans', sans-serif";
    ck.fillStyle = '#6ff0e4';
    ck.fillText(b, 256, 176);
    tKecil.needsUpdate = true;
  };

  // hiasan tutup: mutiara dan permata mengisi sela di kiri kanan ekor
  {
    const a = acakan(12);
    const L = [];
    const tw = 4.62;
    const th = 9.02;
    const jauhEkor = (x, z) => {
      let d = 9;
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        d = Math.min(d, Math.hypot(x - E.cx(t), z - E.cz(t)) - E.w(t));
      }
      return d;
    };
    const layarK = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - 1.21), Math.max(0, Math.abs(z - zK) - .58));
    const dalam = (x, z) => {
      const u = Math.abs(x) - tw / 2 + .7;
      const v = Math.abs(z - ZT) - th / 2 + .7;
      return .7 - (u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v, 0));
    };
    const besar = [[-1.62, 8.28, .98], [1.98, 7.72, .52], [-1.98, 1.2, .5], [2.02, 1.25, .5]];
    for (const [r, coba] of [[.235, 90], [.18, 260], [.135, 900], [.10, 2600], [.066, 5200]]) {
      for (let k = 0; k < coba; k++) {
        const x = (a() - .5) * tw;
        const z = ZT + (a() - .5) * th;
        if (z < .95 || dalam(x, z) < r * .9 || layarK(x, z) < r + .02 || jauhEkor(x, z) < r - .03 || besar.some(([u, q, R]) => Math.hypot(x - u, z - q) < R * .82 + r) || L.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r - .006)) {
          continue;
        }
        L.push([x, z, r, a()]);
      }
    }
    const mut = L.filter(q => q[2] > .2 || q[2] < .08 || q[3] < .36);
    const per = L.filter(q => !mut.includes(q));
    const b = new InstancedMesh(new SphereGeometry(1, 20, 14), butir, mut.length);
    mut.forEach(([x, z, r], i) => {
      b.setMatrixAt(i, taruh(x, alas(x, z) + r * .55, z, 0, 0, 0, r));
    });
    b.castShadow = b.receiveShadow = true;
    b.frustumCulled = false;
    tutup.add(b);
    const pil = ['#ffffff', '#ff5fa9', '#ffc4de', '#57e6dc', '#c3aeff', '#ff8ec2', '#fff0c9'];
    B.permata = [kelompok(per.map(([x, z, r, q]) => [x, alas(x, z) - .01, z, 0, 1, 0, r, pil[Math.floor(q * 97) % 7]]), 6)];
    tutup.add(B.permata[0].batu, B.permata[0].bintang);
    const kb = mesh(kembangSepatu(), cat, tutup);
    kb.position.set(-1.62, alas(-1.6, 8.3) + .02, 8.28);
    kb.scale.setScalar(.80);
    kb.rotation.set(.12, .4, .10);
    const bl = mesh(bintangLaut(), cat, tutup);
    bl.position.set(1.98, alas(1.98, 7.7) - .01, 7.72);
    bl.scale.setScalar(.56);
    bl.rotation.y = .3;
  }

  // permata bingkai di sekeliling layar dan tuts
  const keliling = (w, h, R, jarak) => {
    const T = tepian(w, h, R, 24);
    const L = [];
    let sisa = 0;
    for (let i = 0; i < T.length; i++) {
      const a = T[i];
      const b = T[(i + 1) % T.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!l) {
        continue;
      }
      let s = sisa;
      while (s < l) {
        L.push([a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]);
        s += jarak;
      }
      sisa = s - l;
    }
    return L;
  };
  const pil2 = ['#ffffff', '#57e6dc', '#ffd1e4', '#ff6fae', '#cdbcff'];
  const a2 = acakan(9);
  const bawah = kelompok(keliling(4.95, 9.68, .8, .262).filter(([, y]) => zB - y > .9).map(([x, y]) => [x, TB - .01, zB - y, 0, 1, 0, .124, pil2[Math.floor(a2() * 5)]]), 4);
  const dalam = kelompok(keliling(4.95, 9.28, .8, .262).map(([x, y]) => [x, .04, ZT + y, 0, -1, 0, .124, pil2[Math.floor(a2() * 5)]]), 8);
  badan.add(bawah.batu, bawah.bintang);
  tutup.add(dalam.batu, dalam.bintang);
  B.permata.push(bawah, dalam);
  const busa = buatBusa(B);
  akar.add(busa);
  B.busa = busa;
  const tali = buatTali(B);
  akar.add(tali);
  return { akar, badan, tutup, engsel, tali, B, E, sisik: { m: mS, ket, letak }, tulisKecil, alas };
}

/** Busa laut dari krim, dengan kerang, bintang laut, keong, kembang sepatu, dan mutiara. Eli berdiri di antara barisan depan dan belakang. */
function buatBusa(B) {
  const g = new Group();
  const putih = fis({
    vertexColors: true,
    color: '#ffffff',
    roughness: .42,
    clearcoat: .35,
    clearcoatRoughness: .4,
    sheen: .6,
    sheenRoughness: .5,
    sheenColor: new Color('#ffe9f4'),
    emissive: '#ffe6f0',
    emissiveIntensity: .24
  });
  const bola = fis({
    color: '#ffffff',
    roughness: .22,
    clearcoat: 1,
    clearcoatRoughness: .08,
    iridescence: .7,
    iridescenceIOR: 1.35,
    emissive: '#ffe6f0',
    emissiveIntensity: .24
  });
  const L = [];
  B.busaPutih = [putih, bola];
  for (const [x, z, r, h, p] of [[-2.42, .84, .74, 1.12, 0], [-1.36, 1.12, .80, 1.26, 1.1], [-.16, 1.20, .78, 1.12, 2.3], [1.06, 1.12, .80, 1.30, 3.1], [2.24, .92, .76, 1.14, .6], [-2.00, .30, .74, 1.46, 3.3], [-.86, .36, .74, 1.34, 5.0], [.34, .38, .74, 1.42, .4], [1.52, .34, .74, 1.50, 2.2], [-1.96, -.44, .76, 1.60, 2], [-.74, -.52, .82, 1.72, 4], [.56, -.52, .80, 1.62, 5.1], [1.80, -.44, .78, 1.66, 1.6], [-2.88, .14, .62, 1.10, 2.6], [2.86, .20, .64, 1.12, 3.9]]) {
    L.push([krim(r, h), taruh(x, 0, z, 0, p, 0)]);
  }
  const sisi = new Group();
  const LS = [];
  for (const s of [-1, 1]) {
    for (const [x, z, r, h, y, p] of [[3.35, .62, .98, 1.72, -.86, 1], [3.30, -.42, 1.02, 2.05, -.86, 3], [4.25, .28, 1.00, 1.58, -1.00, 2], [4.16, -.72, .92, 1.62, -1.02, 5], [5.02, .12, .84, 1.16, -1.00, 4], [3.66, 1.24, .86, 1.78, -.92, .5], [2.92, 1.46, .74, 1.42, -.86, 5.2], [4.42, 1.30, .74, 1.28, -1.00, 4.4], [4.72, .96, .62, .78, -1.00, 2.8], [5.62, -.36, .56, .74, -1.00, 1.4]]) {
      LS.push([krim(r, h), taruh(s * x, y, z, 0, p * s, 0)]);
    }
  }
  mesh(campur(LS), putih, sisi);
  {
    const a = acakan(61);
    const P = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 46; i++) {
        const t = a();
        const r = .10 + .26 * a() * a() + (i < 9 ? .14 : 0);
        P.push([s * (2.75 + t * 3.6), -1.0 + r * .72 + (i % 4 ? 0 : .22), 2.02 - t * t * 1.5 + (a() - .5) * .7, r]);
      }
    }
    const b = new InstancedMesh(new SphereGeometry(1, 20, 14), bola, P.length);
    P.forEach(([x, y, z, r], i) => b.setMatrixAt(i, taruh(x, y, z, 0, 0, 0, r)));
    b.castShadow = b.receiveShadow = true;
    b.frustumCulled = false;
    sisi.add(b);
  }
  g.add(sisi);
  g.userData.sisi = sisi;
  mesh(campur(L), putih, g);
  const H = [[kerang('#ff86bf', '#fff4ec', 9), taruh(-.84, .16, 1.92, -1.18, .16, Math.PI + .16, .56)], [kerang('#8fe9e2', '#ffffff', 8), taruh(1.72, .14, 1.86, -1.12, -.22, Math.PI - .22, .46)], [bintangLaut('#ff9a3d', '#ffdca8'), taruh(.42, .50, 1.88, 1.05, .1, .3, .54)], [bintangLaut('#ff6fae', '#ffd9ea'), taruh(-2.74, .74, 1.18, .80, -.4, .4, .46)], [keong('#a98cff', '#fff1f7'), taruh(-1.98, .30, 1.72, .5, .0, -1.0, .48)], [kembangSepatu(), taruh(2.52, 1.00, 1.16, .72, .3, -.35, .86)]];
  mesh(campur(H), B.cat, g);
  const a = acakan(44);
  const T = [[-2.0, .62, 1.42, .2], [-1.42, .28, 1.72, .23], [-.14, .30, 1.74, .19], [.98, .34, 1.72, .22], [1.18, .66, 1.52, .13], [2.12, .28, 1.62, .18], [-2.98, .30, .72, .20], [2.98, .30, .50, .21], [-.34, .62, 1.62, .11], [.02, .14, 1.86, .12], [-1.02, .16, 1.88, .13], [1.42, .16, 1.86, .12], [-2.36, .22, 1.52, .13], [2.52, .20, 1.44, .12]];
  for (let i = 0; i < 46; i++) {
    T.push([(a() - .5) * 5.6, .16 + a() * .86, .10 + a() * 1.5, .035 + .045 * a()]);
  }
  const b = new InstancedMesh(new SphereGeometry(1, 22, 16), B.butir, T.length);
  T.forEach(([x, y, z, r], i) => b.setMatrixAt(i, taruh(x, y, z, 0, 0, 0, r)));
  b.castShadow = b.receiveShadow = true;
  b.frustumCulled = false;
  g.add(b);
  return g;
}
const HURUF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ♥★';
let petaH; /** Dadu huruf seperti manik gelang. Satu bahan untuk semua. */
export function manikHuruf() {
  if (petaH) {
    return petaH;
  }
  const [k, c] = kanvas(1792, 1024);
  [...HURUF].forEach((h, i) => {
    const x = i % 7 * 256;
    const y = Math.floor(i / 7) * 256;
    c.fillStyle = '#fffaf6';
    c.fillRect(x, y, 256, 256);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = h === '♥' ? '#ff3d92' : h === '★' ? '#ff9d2e' : '#062b36';
    if (h === '♥') {
      c.save();
      c.translate(x + 128, y + 122);
      c.scale(1.05, 1.05);
      c.beginPath();
      c.moveTo(0, 72);
      c.bezierCurveTo(-128, -24, -70, -108, 0, -46);
      c.bezierCurveTo(70, -108, 128, -24, 0, 72);
      c.fill();
      c.restore();
    } else if (h === '★') {
      c.beginPath();
      for (let j = 0; j < 10; j++) {
        const a = j * Math.PI / 5 - HP2;
        const r = j % 2 ? 40 : 92;
        c.lineTo(x + 128 + Math.cos(a) * r, y + 134 + Math.sin(a) * r);
      }
      c.fill();
    } else {
      c.font = "880 184px 'Mona Sans', sans-serif";
      c.fillText(h, x + 128, y + 138);
    }
  });
  const m = fis({ map: tekstur(k), roughness: .24, clearcoat: 1, clearcoatRoughness: .04, iridescence: .25 });
  const kotak = h => {
    const i = HURUF.indexOf(h);
    const g = papan(.62, .62, .62, .16, .13, { n: 6, m: 4, cincin: 3 });
    const uv = g.attributes.uv;
    const n = g.attributes.normal;
    for (let j = 0; j < uv.count; j++) {
      const muka = Math.abs(n.getZ(j)) > .3;
      uv.setXY(j, (i % 7 + (muka ? .5 + (uv.getX(j) - .5) * .96 * Math.sign(n.getZ(j)) : .04)) / 7, 1 - (Math.floor(i / 7) + (muka ? .5 - (uv.getY(j) - .5) * .96 : .04)) / 4);
    }
    return g.translate(0, 0, -.31);
  };
  return petaH = { m, kotak };
}

function buatTali(B) {
  const g = new Group();
  const J = [[2.75, .5, .6], [3.35, .34, 1.5], [3.95, .28, 2.7], [4.1, .28, 4.0], [3.86, .28, 5.3], [4.0, .28, 6.6], [4.55, .28, 7.8]];
  const C = t => {
    const n = J.length - 1;
    const y = Math.max(0, Math.min(.9999, t)) * n;
    const i = Math.floor(y);
    const f = y - i;
    const a = J[Math.max(0, i - 1)];
    const b = J[i];
    const c = J[i + 1];
    const d = J[Math.min(n, i + 2)];
    return [0, 1, 2].map(k => b[k] + .5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + f * (3 * (b[k] - c[k]) + d[k] - a[k]))));
  };
  const bola = new SphereGeometry(1, 28, 18);
  const tabel = [0];
  const { m, kotak } = manikHuruf();
  const toska = fis({ color: '#2fdcd2', roughness: .14, clearcoat: 1, clearcoatRoughness: .03, iridescence: 1 });
  let lama = C(0);
  for (let i = 1; i <= 400; i++) {
    const q = C(i / 400);
    tabel.push(tabel[i - 1] + Math.hypot(...q.map((x, k) => x - lama[k])));
    lama = q;
  }
  const di = l => {
    let i = 0;
    while (i < 400 && tabel[i] < l) {
      i++;
    }
    return i / 400;
  };
  let l = .35;
  const ukuran = [.2, .24, .24, .28, 'E', .22, 'L', .22, 'I', .28, .24, .24, .24, .2, .2];
  for (const u of ukuran) {
    const r = typeof u === 'number' ? u : .33;
    l += r;
    const t = di(l);
    const q = C(t);
    const v = C(Math.min(1, t + .01));
    const a = Math.atan2(v[0] - q[0], v[2] - q[2]);
    if (typeof u === 'number') {
      const o = mesh(bola, u > .25 ? toska : B.butir, g);
      o.position.set(q[0], Math.max(u, q[1]), q[2]);
      o.scale.setScalar(u);
    } else {
      const i = 'ELI'.indexOf(u);
      const o = mesh(kotak(u).rotateX(-HP2), m, g);
      o.position.set(q[0], .33, q[2]);
      o.rotation.y = a * .5 + [.16, -.12, .1][i];
    }
    l += r + .015;
  }
  const [hx,, hz] = C(di(l + .1));
  const k = mesh(kerang('#ff86bf', '#fff4ec', 9), B.cat, g);
  k.position.set(hx + .10, .10, hz + .22);
  k.rotation.set(-.06, .28, 0);
  k.scale.setScalar(.92);
  const s = mesh(new TorusGeometry(.2, .035, 10, 30), B.emas, g);
  s.position.set(hx + .05, .2, hz + .06);
  s.rotation.set(1.2, .5, 0);
  return g;
}
