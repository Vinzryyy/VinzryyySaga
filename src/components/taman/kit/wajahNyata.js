/**
 * Wajah berproporsi manusia untuk badan dewasa, ramping, remaja, kekar, bocah,
 * dan lansia (warga pulau): rongga mata, batang hidung, tulang pipi, bibir, dan
 * dagu dibentuk di satu permukaan `muka(x, y)`; mata, alis, dan bibir adalah
 * tambalan tipis yang mengikuti permukaan itu. Satuan: jari-jari kepala (hs).
 */
import * as THREE from 'three';

const { clamp, lerp, smoothstep: halus } = THREE.MathUtils;
const g1 = (d, w) => Math.exp(-((d / w) ** 2));
const step = (a, b, v) => (a < b ? halus(v, a, b) : 1 - halus(v, b, a));
const _w = new THREE.Color();
const campur = (a, b, t) => `#${new THREE.Color(a).lerp(_w.set(b), t).getHexString()}`;

export const MATA_Y = -0.03;
export const MULUT_Y = -0.56;
const DAGU = 1.08;
const IRIS = ['#3a2316', '#2c1a12', '#4a2d1a', '#33201a'];

/** Ciri tetap per orang dari benih dan warnanya. */
export function ciriWajah(s) {
  let h = 2166136261;
  for (const ch of `${s.seed}|${s.skin}|${s.hair}|${s.top}|${s.body}|nyata`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = (k) => {
    const v = Math.imul(h ^ (k * 0x9e3779b1), 2654435761);
    return ((v ^ (v >>> 15)) >>> 0) / 4294967296;
  };
  const anak = s.body === 'bocah';
  const tua = s.body === 'lansia';
  const tegas = !anak && (Boolean(s.beard) || ['cropped', 'spiky', 'bald'].includes(s.hairStyle));
  return {
    anak,
    tua,
    tegas,
    hidungW: (anak ? 0.88 : 1) * (0.9 + 0.3 * r(1)) * (tegas ? 1.08 : 1),
    hidungH: (anak ? 0.62 : 0.85) + 0.3 * r(2),
    mataW: (anak ? 0.185 : 0.168) + 0.018 * r(3),
    mataH: (anak ? 0.096 : 0.074) + 0.018 * r(4) - (tua ? 0.014 : 0),
    miring: -0.01 + 0.035 * r(5),
    jarak: 0.345 + 0.03 * r(6),
    bibirW: (anak ? 0.165 : 0.19) + 0.035 * r(7),
    bibirT: (tegas || tua ? 0.8 : 1) * (0.85 + 0.35 * r(8)),
    rahang: (anak ? 0.24 : tegas ? 0.2 : 0.29) + 0.05 * r(9),
    pipi: (anak ? 1.3 : 0.75) + 0.4 * r(10),
    alisT: (anak ? 0.72 : tegas ? 1.25 : 0.85) + 0.25 * r(11),
    alisY: 0.205 + 0.03 * r(12),
    alisMiring: 0.02 + 0.05 * r(13),
    senyum: 0.02 + 0.03 * r(14),
    iris: IRIS[Math.floor(r(15) * 4) % 4],
    bintik: !tua && r(16) < 0.18,
    fringe: Math.floor(r(17) * 4) % 4,
  };
}

/** Lebar kepala di ketinggian y (pelipis 0,95; mengecil ke rahang). */
const lebar = (f, y) => 0.97 - f.rahang * step(-0.2, -1.05, y) - 0.02 * step(0.1, -0.3, y);

/** Tonjolan (+) dan cekungan (−) muka. */
function relief(f, x, y) {
  const ax = Math.abs(x);
  const turun = clamp((0.14 - y) / 0.5, 0, 1);
  const hw = lerp(0.075, 0.125, turun) * f.hidungW;
  const hidung = g1(x, hw) * (0.05 + 0.165 * turun ** 1.35) * f.hidungH * step(0.34, 0.04, y) * step(-0.5, -0.35, y);
  const tua = f.tua ? -0.022 * g1(ax - 0.29 - 0.12 * clamp(-y - 0.34, 0, 0.4), 0.035) * step(-0.3, -0.4, y) * step(-0.72, -0.58, y) : 0;
  return (
    hidung +
    0.06 * g1(ax - 0.115 * f.hidungW, 0.055) * g1(y + 0.355, 0.06) -
    0.07 * g1(ax - f.jarak, 0.19) * g1(y - MATA_Y, 0.14) +
    (f.tegas ? 0.034 : 0.018) * g1(ax - 0.3, 0.28) * g1(y - 0.19, 0.1) +
    0.035 * f.pipi * g1(ax - 0.5, 0.2) * g1(y + 0.3, 0.18) +
    0.06 * g1(x, 0.27) * g1(y - MULUT_Y - 0.03, 0.2) -
    0.026 * g1(x, 0.2) * g1(y + 0.76, 0.07) +
    (f.anak ? 0.035 : 0.06) * g1(x, 0.22) * g1(y + 0.93, 0.13) +
    tua
  );
}

/** Kedalaman muka (z) di (x, y). */
export function muka(f, x, y) {
  const q = 1 - (x / lebar(f, y)) ** 2 - (y / (y < 0 ? DAGU : 0.98)) ** 2;
  return 0.97 * Math.max(0, q) ** (0.5 - 0.09 * step(0, -0.6, y)) + relief(f, x, y);
}

/** Kisi nu × nv dari titik(u, v) → [x, y, z]; dihaluskan. */
function kisi(nu, nv, titik) {
  const pos = [];
  const idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...titik(i / nu, j / nv));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function kepala(f, hs) {
  // Kisi lebih rapat di muka dan jarang di belakang kepala.
  const NU = 36;
  const NV = 30;
  const g = kisi(NU, NV, (u, v) => {
    const t = u * 2 - 1;
    const a = Math.PI * (0.28 * t + 0.72 * t ** 3);
    const th = Math.PI * v;
    const y = Math.cos(th) * (v > 0.5 ? DAGU : 0.98);
    const x = Math.sin(a) * Math.sin(th) * lebar(f, y);
    const depan = Math.cos(a);
    if (depan > 0) return [x, y, lerp(0.97 * depan * Math.sin(th), muka(f, x, y), step(0, 0.25, depan))];
    // Tengkuk naik ke belakang telinga, bukan dagu yang melingkar.
    return [x, y, 0.97 * depan * Math.sin(th) * (1 - 0.12 * step(-0.4, -1, y))];
  });
  const n = g.attributes.normal;
  const p = new THREE.Vector3();
  for (let j = 0; j <= NV; j++) {
    const a = j * (NU + 1);
    const b = a + NU;
    p.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, p.x, p.y, p.z);
    n.setXYZ(b, p.x, p.y, p.z);
  }
  g.scale(hs, hs, hs);
  return g;
}

/**
 * Pasang kepala dan mukanya. put(geometri, tulang) milik figureKit; solid/tint
 * pewarna verteksnya; B nama tulang.
 */
export function pasangWajah({ m, s, f, put, tint, solid, ball, B }) {
  const hs = m.hs;
  const kulit = new THREE.Color(s.skin);
  const rona = new THREE.Color(s.skin).lerp(_w.set('#d8604c'), 0.5);
  const teduh = new THREE.Color(s.skin).lerp(_w.set('#7a3a2a'), 0.42);
  const cukur = f.tegas && !f.tua ? new THREE.Color(s.skin).lerp(_w.set(s.hair), 0.2) : null;
  const gundul = s.hairStyle === 'bald' ? new THREE.Color(s.skin).lerp(_w.set(s.hair), 0.16) : null;
  const o = new THREE.Color();
  put(
    tint(kepala(f, hs), (px, py, pz) => {
      const x = px / hs;
      const y = py / hs;
      const ax = Math.abs(x);
      o.copy(kulit);
      if (pz > 0) {
        o.lerp(rona, 0.5 * f.pipi * g1(Math.hypot((ax - 0.5) / 0.23, (y + 0.3) / 0.17), 1) + 0.3 * g1(x, 0.1) * g1(y + 0.33, 0.09));
        // Teduh di rongga mata, sisi hidung, bawah hidung, dan bawah bibir.
        o.lerp(
          teduh,
          0.3 * g1(ax - 0.25, 0.1) * g1(y - 0.06, 0.09) + 0.2 * g1(ax - 0.2, 0.05) * g1(y + 0.3, 0.12) + 0.3 * g1(x, 0.12) * g1(y + 0.445, 0.035) + 0.22 * g1(x, 0.14) * g1(y + 0.735, 0.05),
        );
        if (cukur) o.lerp(cukur, 0.75 * step(-0.42, -0.62, y));
      }
      if (gundul) o.lerp(gundul, step(0.3, 0.5, y - (pz / hs) * 0.25));
      return o.multiplyScalar(1 - 0.24 * step(-0.72, -1.05, y));
    }),
  );

  // Telinga: daun, lekuk, dan cuping.
  for (const sx of [-1, 1]) {
    put(solid(ball(hs * 0.19, [sx * hs * 0.96, -hs * 0.08, -hs * 0.08], 12, [0.36, 1.15, 0.66]), s.skin, 0.96));
    put(solid(ball(hs * 0.12, [sx * hs * 1.005, -hs * 0.05, -hs * 0.05], 10, [0.34, 1.1, 0.62]), campur(s.skin, '#a04c3c', 0.4)));
    put(solid(ball(hs * 0.065, [sx * hs * 0.95, -hs * 0.29, -hs * 0.05], 8, [0.5, 1, 0.9]), s.skin, 0.96));
  }

  const di = (x, y, out) => [x * hs, y * hs, (muka(f, x, y) + out) * hs];
  /** Pita sepanjang garis(u) → [x, y, setengah tebal], u 0..1. */
  const pita = (garis, warna, out, tulang, n = 8) =>
    put(
      solid(
        kisi(n, 2, (u, v) => {
          const [x, y, t] = garis(u);
          return di(x, y + t * (1 - 2 * v), out * (v === 0.5 ? 1.5 : 0.7));
        }),
        warna,
      ),
      tulang,
    );

  for (const sx of [-1, 1]) {
    // Urutan u dibalik di kiri supaya semua muka menghadap depan.
    const dari = (u) => (sx > 0 ? u : 1 - u) * 2 - 1; // −1 sudut dalam, 1 sudut luar
    const cx = f.jarak;
    const X = (k) => sx * (cx + k * f.mataW);
    const naik = (k) => MATA_Y + f.miring * k;
    const atas = (k) => naik(k) + f.mataH * (1 - Math.abs(k + 0.12 * (1 - k * k)) ** 2.3);
    const bawah = (k) => naik(k) - f.mataH * 0.72 * (1 - Math.abs(k - 0.1 * (1 - k * k)) ** 2.2);
    const bola = (k) => 0.026 + 0.03 * Math.max(0, 1 - k * k);
    put(
      solid(
        kisi(8, 3, (u, v) => {
          const k = dari(u);
          return di(X(k), lerp(atas(k), bawah(k), v), bola(k));
        }),
        '#efe6dc',
      ),
      B.eyes,
    );
    // Iris dan pupil terpotong kelopak.
    const ix = 0.02;
    const cakram = (r, warna, out) =>
      put(
        solid(
          kisi(10, 1, (u, v) => {
            const dx = (u * 2 - 1) * r;
            const t = Math.sqrt(Math.max(0, r * r - dx * dx));
            const k = (sx * dx) / f.mataW + ix;
            const y0 = MATA_Y + 0.008;
            return di(X(k), lerp(Math.min(y0 + t, atas(k)), Math.max(y0 - t, bawah(k)), v), bola(k) + out);
          }),
          warna,
        ),
        B.eyes,
      );
    const ri = f.anak ? 0.092 : 0.08;
    cakram(ri, campur(f.iris, '#120a08', 0.55), 0.008);
    cakram(ri * 0.82, f.iris, 0.013);
    cakram(ri * 0.46, '#0c0706', 0.018);
    put(solid(ball(hs * 0.018, di(sx * cx - 0.028, MATA_Y + 0.036, bola(0) + 0.018), 6), '#ffffff'), B.eyes);
    // Bulu mata atas menebal ke luar; garis bawah tipis; lipatan kelopak.
    const bulu = f.tegas ? 0.013 : 0.018;
    pita((u) => {
      const k = dari(u) * 1.05;
      return [X(k), atas(clamp(k, -1, 1)) + 0.006, bulu * (0.55 + 0.45 * k) + 0.004];
    }, '#1d120e', 0.05, B.eyes);
    pita((u) => {
      const k = dari(u);
      return [X(k), bawah(k) - 0.004, 0.006];
    }, campur(s.skin, '#5a2a20', 0.5), 0.045, B.eyes);
    pita((u) => {
      const k = dari(u);
      return [X(k), atas(k) + 0.045 + 0.012 * (1 - k * k), 0.007 * (1 - 0.7 * k * k)];
    }, campur(s.skin, '#6a3226', 0.42), 0.012, B.head);
    // Alis: tebal di pangkal, meruncing dan turun di ujung.
    pita((u) => {
      const k = (dari(u) + 1) / 2;
      return [sx * lerp(0.17, 0.57, k), f.alisY + f.alisMiring * Math.sin(Math.min(1, k * 1.45) * Math.PI * 0.5) - 0.085 * step(0.6, 1, k), 0.027 * f.alisT * (0.75 + 0.5 * k) * (1 - 0.92 * step(0.45, 1, k))];
    }, s.brow, 0.016, B.head, 9);
    // Lubang hidung.
    put(solid(ball(hs * 0.03, di(sx * 0.062 * f.hidungW, -0.412, -0.004), 7), campur(s.skin, '#3a1712', 0.72)));
    if (f.tua) {
      for (const j of [0, 1, 2])
        pita((u) => [sx * lerp(0.57, 0.7, sx > 0 ? u : 1 - u), 0.02 - 0.055 * j - (0.07 * (j - 1)) * (sx > 0 ? u : 1 - u), 0.006], campur(s.skin, '#6a3226', 0.4), 0.008, B.head, 4);
      pita((u) => [sx * (0.17 + 0.17 * Math.sin((sx > 0 ? u : 1 - u) * 1.5)), -0.11 - 0.05 * Math.sin(u * Math.PI), 0.008], campur(s.skin, '#6a3226', 0.3), 0.01, B.head, 6);
    }
    if (f.bintik) for (const [x, y] of [[0.3, -0.2], [0.42, -0.24], [0.36, -0.31], [0.52, -0.2]]) put(solid(ball(hs * 0.015, di(sx * x, y, -0.004), 5), campur(s.skin, '#8a4a30', 0.45)));
  }
  if (f.tua) for (const y of [0.33, 0.41]) pita((u) => [lerp(-0.3, 0.3, u), y + 0.015 * Math.cos(u * 9), 0.006], campur(s.skin, '#6a3226', 0.28), 0.008, B.head, 10);

  // Bibir: atas berlekuk di tengah, bawah lebih penuh, sudutnya naik sedikit.
  const bibir = campur(s.skin, f.tegas || f.tua ? '#9a4c40' : '#b83f42', f.tegas || f.tua ? 0.46 : 0.62);
  const W = f.bibirW;
  const garis = (k) => MULUT_Y + f.senyum * k * k - 0.012 * g1(k, 0.25);
  const T = 0.05 * f.bibirT;
  const tutup = (k) => Math.max(0, 1 - Math.abs(k) ** 2.4);
  const lapis = (dariY, keY, warna, tulang, tebal) =>
    put(
      solid(
        kisi(12, 3, (u, v) => {
          const k = u * 2 - 1;
          return di(k * W, lerp(dariY(k), keY(k), v), 0.01 + tebal * Math.sin(v * Math.PI) * tutup(k));
        }),
        warna,
      ),
      tulang,
    );
  const puncak = (k) => garis(k) + T * tutup(k) * (0.82 + 0.3 * g1(Math.abs(k) - 0.27, 0.2));
  const dasar = (k) => garis(k) - T * 1.3 * tutup(k);
  lapis(puncak, garis, campur(bibir, '#5a1f1c', 0.14), B.smile, 0.014);
  lapis(garis, dasar, bibir, B.smile, 0.022);
  pita((u) => [(u * 2 - 1) * W * 1.06, garis(u * 2 - 1), 0.007 + 0.004 * g1(u * 2 - 1, 0.6)], '#4f1d1a', 0.018, B.smile, 10);
  // Bicara: bibir melingkari mulut terbuka, gigi atas tipis.
  const bulat = (r, ty) => [(k) => MULUT_Y + ty * Math.sqrt(Math.max(0, 1 - k * k)) * r, (k) => MULUT_Y - 0.01 - ty * 1.25 * Math.sqrt(Math.max(0, 1 - k * k)) * r];
  const [a1, b1] = bulat(1, 0.115);
  const [a2, b2] = bulat(0.66, 0.1);
  const oval = (atas, bawah, w, warna, out) => put(solid(kisi(10, 2, (u, v) => di((u * 2 - 1) * w, lerp(atas(u * 2 - 1), bawah(u * 2 - 1), v), out)), warna), B.talk);
  oval(a1, b1, W * 0.84, bibir, 0.024);
  oval(a2, b2, W * 0.68, '#3c1312', 0.032);
  oval((k) => a2(k), (k) => a2(k) - 0.03 * Math.sqrt(Math.max(0, 1 - k * k)), W * 0.56, '#f0e8de', 0.038);

  if (s.beard) {
    const rambut = campur(s.hair, s.skin, 0.12);
    for (const sx of [-1, 1])
      pita((u) => {
        const k = sx > 0 ? u : 1 - u;
        return [sx * lerp(0.012, W * 1.12, k), MULUT_Y + 0.105 - 0.075 * k * k, 0.034 * (1 - 0.8 * k ** 2)];
      }, rambut, 0.034, B.head, 8);
  }
  const rambutJanggut = campur(s.hair, s.skin, 0.16);
  if (s.beard === 'janggut') {
    // Janggut dari cambang, turun mengikuti rahang, menutup dagu.
    put(
      tint(
        kisi(22, 6, (u, v) => {
          const a = (u * 2 - 1) * 1.45;
          const b = Math.abs(a);
          const y = lerp(b < 0.5 ? lerp(-0.76, -0.5, step(0.16, 0.5, b)) : lerp(-0.5, -0.02, step(0.5, 1.45, b)), lerp(-1.1, -0.42, step(0.75, 1.45, b)), v) - 0.03 * g1(a, 0.4) * v;
          const yy = Math.max(-1.06, y);
          const r = Math.sqrt(Math.max(0.03, 1 - (yy / DAGU) ** 2));
          const x = Math.sin(a) * r * lebar(f, yy);
          const tebal = 0.008 + (0.035 * step(0, 0.35, v) + 0.05 * g1(a, 0.5) * v) * step(1.45, 0.95, b);
          const z = b < 1.2 ? muka(f, x, yy) : 0.97 * Math.cos(a) * r;
          return [(x + Math.sin(a) * tebal) * hs, y * hs, (z + Math.cos(a) * tebal) * hs];
        }),
        (x, y, z) => o.set(rambutJanggut).multiplyScalar(0.92 + 0.14 * Math.sin(x * 900 + z * 500)),
      ),
    );
  }
}
