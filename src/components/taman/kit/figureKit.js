/**
 * Kit sosok orang untuk Peta: warga yang berjalan dan penonton Panggung.
 *
 * Dulu warga = mantel lathe kaku + kepala (pion yang digeser pelan) dan
 * penonton = kerucut hitam. Sekarang satu sosok = satu SkinnedMesh dengan
 * 14 tulang (pinggul, pinggang, kepala, lengan atas/bawah, pergelangan,
 * paha, betis), jadi bisa melangkah, menoleh, melambai, duduk, bertepuk
 * tangan dan memegang barang dengan dua tangan.
 *
 * Geometri: kepala (mata berkilau, alis, senyum, telinga), rambut sesuai
 * gaya, badan, rok/jubah/celana, lengan, kaki dan barang bawaan diberi
 * warna per verteks lalu digabung. Tiap verteks diikat ke tulangnya. Rok,
 * jubah dan ekor mantel diikat bertahap dari pinggul ke paha lalu betis
 * (seperti kain), jadi ikut melangkah dan melipat di pangkuan saat duduk.
 *
 * Geometri di-cache per spesifikasi (dipakai bersama), tulang dibuat per
 * sosok. Material: MeshStandardMaterial vertexColors tanpa lapisan noise
 * look (TOWN_LOOK_OFF), karena noise ruang-dunia "berenang" di badan yang
 * bergerak; variasi kain sudah dicat di warna verteks.
 *
 * Satuan: satu "unit sosok" (kepala di y 0,6–0,85); grup sosok diskalakan
 * `m.scale` (0,7–0,82) supaya tingginya sama dengan warga lama.
 */
import * as THREE from 'three';
import { merge, place, roundedBox } from './geometry';
import { clamp, lerp, smoothstep } from './rng';

const TAU = Math.PI * 2;

export const BONE_NAMES = [
  'root',
  'hips',
  'spine',
  'head',
  'armL',
  'foreL',
  'armR',
  'foreR',
  'thighL',
  'shinL',
  'thighR',
  'shinR',
  // Pergelangan: telapak dan barang yang dipegang ikut tulang ini, jadi
  // sapu, gayung, ember dan keranjang bisa diarahkan lepas dari lengan.
  'handL',
  'handR',
];
export const B = Object.fromEntries(BONE_NAMES.map((n, i) => [n, i]));
const PARENT = [-1, 0, 1, 2, 2, 4, 2, 6, 1, 8, 1, 10, 5, 7];
const KEEP = ['position', 'normal', 'color', 'skinIndex', 'skinWeight', 'aPat', 'aAcc'];
const ANKLE = 0.045;

/** Titik genggam: kepala sosok × HAND_GRIP di bawah pergelangan. */
export const HAND_GRIP = 0.14;
/** Sapu: genggaman kanan `grip` dari ujung lidi, gagang `top` di atasnya. */
export const BROOM = { grip: 0.4, top: 0.17, z: 0.012 };
/** Gayung: pusat mangkuk di bawah genggaman, mulut mangkuk menghadap +z. */
export const LADLE = { cup: 0.212, z: 0.016 };
/** Ember: pusat badan ember relatif titik genggam, tinggi air dan bibir. */
export const BUCKET = { dx: 0.008, dy: -0.088, dz: 0.01, water: 0.024, rim: 0.035, r: 0.046 };

/* ------------------------------------------------------------------ */
/* Ukuran badan                                                        */
/* ------------------------------------------------------------------ */

// headY/hs sama dengan varian warga lama (tinggi kepala tidak berubah).
export const BODIES = {
  tall: { headY: 0.85, hs: 0.105, sw: 0.125, hw: 0.112, girth: 1, scale: 0.82 },
  medium: { headY: 0.72, hs: 0.12, sw: 0.138, hw: 0.124, girth: 1, scale: 0.75 },
  short: { headY: 0.6, hs: 0.135, sw: 0.128, hw: 0.118, girth: 0.95, scale: 0.7 },
  elder: { headY: 0.74, hs: 0.116, sw: 0.14, hw: 0.134, girth: 1.06, scale: 0.75 },
  stout: { headY: 0.72, hs: 0.12, sw: 0.156, hw: 0.152, girth: 1.14, scale: 0.76 },
};

export function figureMetrics(body = 'medium') {
  const b = BODIES[body] || BODIES.medium;
  const neckTop = b.headY - b.hs * 0.8;
  const shoulderY = neckTop - 0.034;
  const hipY = shoulderY * 0.5;
  const kneeY = hipY * 0.5;
  const waistY = hipY + (shoulderY - hipY) * 0.36;
  const armLen = (shoulderY - hipY) * 1.06;
  return {
    ...b,
    neckTop,
    shoulderY,
    hipY,
    kneeY,
    waistY,
    hipX: b.hw * 0.47,
    thighR: 0.047 * b.girth,
    shinR: 0.037 * b.girth,
    upperR: 0.033 * b.girth,
    foreR: 0.029 * b.girth,
    upperLen: armLen * 0.5,
    foreLen: armLen * 0.44,
    shoulderX: b.sw + 0.004,
    legLen: hipY - ANKLE,
  };
}

/* ------------------------------------------------------------------ */
/* Pembantu warna dan ikatan tulang                                    */
/* ------------------------------------------------------------------ */

const _c = new THREE.Color();
const _o = new THREE.Color();

function tint(g, fn) {
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = fn(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i));
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

function solid(g, hex, k = 1) {
  _c.set(hex).multiplyScalar(k);
  return tint(g, () => _c);
}

function hexMix(a, b, t) {
  return `#${_c.set(a).lerp(_o.set(b), t).getHexString()}`;
}

function hexShade(a, k) {
  return `#${_c.set(a).multiplyScalar(k).getHexString()}`;
}

/*
 * Corak kain (bintik, bunga, garis, kotak) dihitung per piksel di shader
 * (lihat FIG_PATTERN_GLSL): mesh lathe terlalu kasar untuk corak yang
 * dicat per verteks, hasilnya belang seperti loreng. Verteks cuma membawa
 * jenis corak + benih (aPat) dan warna aksen yang sudah diberi bayangan
 * yang sama dengan warna dasarnya (aAcc).
 */
const PATTERN_ID = { dots: 1, flowers: 2, stripes: 3, checks: 4 };

/**
 * Kain: warna dasar (atau corak), lebih gelap ke bawah (bayangan lipatan),
 * sedikit lebih terang di muka atas, belang tipis serat.
 * apron: { color, y0, y1, half } = celemek dicat di muka depan.
 */
function cloth(g, hex, y0, y1, { lo = 0.8, accent = null, pattern = null, seed = 0, apron = null } = {}) {
  const base = new THREE.Color(hex);
  const acc = accent && PATTERN_ID[pattern] ? new THREE.Color(accent) : null;
  const apr = apron ? new THREE.Color(apron.color) : null;
  const n = g.attributes.position.count;
  const pat = acc ? new Float32Array(n * 2) : null;
  const accArr = acc ? new Float32Array(n * 3) : null;
  let i = 0;
  tint(g, (x, y, z, nx, ny) => {
    const inApron = apr && y > apron.y0 && y < apron.y1 && z > 0 && Math.abs(Math.atan2(x, z)) < apron.half;
    _o.copy(inApron ? apr : base);
    const t = clamp((y - y0) / Math.max(1e-4, y1 - y0), 0, 1);
    const k = (lo + (1 - lo) * t) * (1 + 0.08 * ny) * (1 + 0.035 * Math.sin(x * 71 + y * 53 + z * 37 + seed));
    if (acc) {
      pat[i * 2] = inApron ? 0 : PATTERN_ID[pattern];
      pat[i * 2 + 1] = seed;
      accArr[i * 3] = acc.r * k;
      accArr[i * 3 + 1] = acc.g * k;
      accArr[i * 3 + 2] = acc.b * k;
    }
    i++;
    return _o.multiplyScalar(k);
  });
  if (acc) {
    g.setAttribute('aPat', new THREE.BufferAttribute(pat, 2));
    g.setAttribute('aAcc', new THREE.BufferAttribute(accArr, 3));
  }
  return g;
}

// Bagian tanpa corak: atribut corak kosong supaya semua bisa digabung.
function ensurePatternAttrs(g) {
  const n = g.attributes.position.count;
  if (!g.attributes.aPat) g.setAttribute('aPat', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.aAcc) g.setAttribute('aAcc', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  return g;
}

/** Rambut: lebih terang di atas, garis sisiran tipis. */
function hairPaint(g, hex) {
  const base = new THREE.Color(hex);
  return tint(g, (x, y, z, nx, ny) =>
    _o.copy(base).multiplyScalar((0.86 + 0.18 * Math.max(0, ny)) * (1 + 0.07 * Math.sin(Math.atan2(x, z) * 22))),
  );
}

/**
 * skinIndex/skinWeight. Tanpa `weigh`: semua verteks ke satu tulang.
 * weigh(x, y, z) → [[tulang, bobot], …] (maks 4 diambil, dinormalkan).
 */
function rig(g, bone, weigh = null) {
  const pos = g.attributes.position;
  const n = pos.count;
  const si = new Float32Array(n * 4);
  const sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    if (!weigh) {
      si[i * 4] = bone;
      sw[i * 4] = 1;
      continue;
    }
    const list = weigh(pos.getX(i), pos.getY(i), pos.getZ(i))
      .filter((e) => e[1] > 1e-4)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    let total = 0;
    for (const e of list) total += e[1];
    list.forEach((e, k) => {
      si[i * 4 + k] = e[0];
      sw[i * 4 + k] = e[1] / (total || 1);
    });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}

/** Kain bagian bawah: pinggul → paha → betis, kiri/kanan dibagi halus di tengah. */
function legWeights(m) {
  return (x, y) => {
    const side = smoothstep(-0.045, 0.045, x);
    const toThigh = smoothstep(m.hipY + 0.015, m.hipY - (m.hipY - m.kneeY) * 0.7, y);
    const toShin = smoothstep(m.kneeY + 0.02, m.kneeY - 0.05, y);
    const wThigh = toThigh * (1 - toShin);
    const wShin = toThigh * toShin;
    return [
      [B.hips, 1 - toThigh],
      [B.thighL, wThigh * side],
      [B.thighR, wThigh * (1 - side)],
      [B.shinL, wShin * side],
      [B.shinR, wShin * (1 - side)],
    ];
  };
}

function torsoWeights(m) {
  return (x, y) => {
    const w = smoothstep(m.waistY - 0.045, m.waistY + 0.04, y);
    return [
      [B.spine, w],
      [B.hips, 1 - w],
    ];
  };
}

function lathe(profile, segs) {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)),
    segs,
  );
}

/** Silinder antara dua titik (tegak di pose ikat) + opsional tutup bola. */
function tube(x, yTop, yBot, rTop, rBot, segs = 10) {
  const g = new THREE.CylinderGeometry(rTop, rBot, yTop - yBot, segs, 1, true);
  g.translate(x, (yTop + yBot) / 2, 0);
  return g;
}

function ball(r, p, segs = 10, scale = null) {
  const g = new THREE.SphereGeometry(r, segs, Math.max(6, Math.round(segs * 0.7)));
  if (scale) g.scale(scale[0], scale[1], scale[2]);
  g.translate(p[0], p[1], p[2]);
  return g;
}

/* ------------------------------------------------------------------ */
/* Bagian-bagian sosok                                                 */
/* ------------------------------------------------------------------ */

function buildHead(m, s, parts) {
  const hs = m.hs;
  const hp = [];
  const skin = s.skin;
  const head = new THREE.SphereGeometry(hs, 20, 16);
  head.scale(1, 0.97, 0.97);
  const skinC = new THREE.Color(skin);
  hp.push(tint(head, (x, y) => _o.copy(skinC).multiplyScalar(0.9 + 0.1 * smoothstep(-hs, hs * 0.3, y))));
  for (const sx of [-1, 1]) {
    hp.push(solid(ball(hs * 0.2, [sx * hs * 0.95, -hs * 0.06, -hs * 0.02], 8, [0.45, 1, 0.75]), skin, 0.93));
  }
  hp.push(solid(ball(hs * 0.075, [0, -hs * 0.2, hs * 0.955], 8, [1, 0.8, 0.8]), skin, 0.96));
  for (const sx of [-1, 1]) {
    const ex = sx * hs * 0.37;
    const ey = -hs * 0.03;
    const ez = 0.97 * Math.sqrt(hs * hs - ex * ex - ey * ey) - hs * 0.03;
    const yaw = Math.atan2(ex, ez);
    const eye = new THREE.SphereGeometry(hs * 0.14, 10, 8);
    eye.scale(0.78, 1.18, 0.5);
    hp.push(solid(place(eye, { p: [ex, ey, ez], r: [0, yaw, 0] }), '#22150f'));
    hp.push(solid(ball(hs * 0.042, [ex - hs * 0.035, ey + hs * 0.06, ez + hs * 0.055], 6), '#fff6ea'));
    const brow = roundedBox(hs * 0.27, hs * 0.055, hs * 0.06, hs * 0.026);
    hp.push(solid(place(brow, { p: [ex * 1.02, ey + hs * 0.29, ez - hs * 0.04], r: [-0.3, yaw, -sx * 0.1] }), s.brow));
    const blush = new THREE.SphereGeometry(hs * 0.15, 8, 6);
    blush.scale(1, 0.55, 0.3);
    hp.push(solid(place(blush, { p: [sx * hs * 0.58, -hs * 0.31, hs * 0.78], r: [0, sx * 0.62, 0] }), hexMix(skin, '#e8806e', 0.48)));
  }
  const mouth = new THREE.TorusGeometry(hs * 0.11, hs * 0.024, 4, 10, Math.PI);
  place(mouth, { p: [0, -hs * 0.35, hs * 0.885], r: [0.28, 0, Math.PI] });
  hp.push(solid(mouth, '#6b2f27'));

  buildHair(m, s, hp);
  buildHeadGear(m, s, hp);

  for (const g of hp) {
    g.translate(0, m.headY, 0);
    parts.push(rig(g, B.head));
  }
}

function buildHair(m, s, hp) {
  const hs = m.hs;
  const hc = s.hair;
  const st = s.hairStyle;
  const hooded = s.gear.includes('hood');
  if (st === 'bald') {
    const band = new THREE.SphereGeometry(hs * 1.04, 16, 6, Math.PI * 0.9, Math.PI * 1.2, Math.PI * 0.46, Math.PI * 0.2);
    hp.push(hairPaint(band, hc));
    return;
  }
  if (hooded) return;
  const cropped = st === 'cropped';
  const cap = new THREE.SphereGeometry(hs * (cropped ? 1.045 : 1.075), 20, 12, 0, TAU, 0, Math.PI * (cropped ? 0.5 : 0.56));
  place(cap, { p: [0, hs * 0.05, -hs * 0.06], r: [-0.28, 0, 0] });
  hp.push(hairPaint(cap, hc));
  const bangs = new THREE.SphereGeometry(
    hs * 1.04,
    18,
    5,
    Math.PI * 0.07,
    Math.PI * 0.86,
    Math.PI * 0.14,
    Math.PI * (cropped ? 0.14 : 0.21),
  );
  place(bangs, { p: [0, hs * 0.04, 0] });
  hp.push(hairPaint(bangs, hc));
  const nape = () => {
    const g = new THREE.SphereGeometry(hs * 1.045, 16, 6, Math.PI * 1.04, Math.PI * 0.92, Math.PI * 0.48, Math.PI * 0.24);
    hp.push(hairPaint(g, hc));
  };
  if (st === 'short' || st === 'cropped') nape();
  if (st === 'long') {
    hp.push(hairPaint(ball(hs * 0.95, [0, -hs * 0.55, -hs * 0.5], 14, [1.06, 1.42, 0.56]), hc));
    for (const sx of [-1, 1]) {
      hp.push(hairPaint(ball(hs * 0.3, [sx * hs * 0.86, -hs * 0.42, hs * 0.08], 8, [0.5, 1.6, 0.7]), hc));
    }
  }
  if (st === 'bun') {
    nape();
    hp.push(hairPaint(ball(hs * 0.42, [0, hs * 0.82, -hs * 0.5], 12), hc));
    if (s.hairPin) hp.push(solid(ball(hs * 0.1, [hs * 0.3, hs * 1.02, -hs * 0.36], 6), s.hairPin));
  }
  if (st === 'pony') {
    nape();
    const tail = new THREE.SphereGeometry(hs * 0.3, 10, 10);
    tail.scale(0.85, 2.5, 0.8);
    hp.push(hairPaint(place(tail, { p: [0, -hs * 0.42, -hs * 1.13], r: [0.28, 0, 0] }), hc));
    hp.push(solid(place(new THREE.TorusGeometry(hs * 0.14, hs * 0.05, 5, 10), { p: [0, hs * 0.28, -hs * 1.03], r: [1.3, 0, 0] }), s.hairPin || '#c8423a'));
  }
  if (st === 'twin') {
    nape();
    for (const sx of [-1, 1]) {
      const t = new THREE.SphereGeometry(hs * 0.27, 10, 8);
      t.scale(0.75, 1.9, 0.75);
      hp.push(hairPaint(place(t, { p: [sx * hs * 0.95, -hs * 0.45, -hs * 0.32], r: [0, 0, sx * 0.22] }), hc));
      hp.push(solid(ball(hs * 0.11, [sx * hs * 0.9, hs * 0.08, -hs * 0.36], 6), s.hairPin || '#e0566a'));
    }
  }
  if (st === 'bob') {
    const g = new THREE.SphereGeometry(hs * 1.11, 18, 10, Math.PI * 0.78, Math.PI * 1.44, Math.PI * 0.28, Math.PI * 0.46);
    g.scale(1, 1, 0.97);
    hp.push(hairPaint(place(g, { p: [0, hs * 0.02, -hs * 0.02] }), hc));
  }
}

function buildHeadGear(m, s, hp) {
  const hs = m.hs;
  const g = s.gear;
  if (g.includes('caping')) {
    const cone = new THREE.ConeGeometry(hs * 2.15, hs * 0.95, 22, 1);
    place(cone, { p: [0, hs * 0.86, -hs * 0.02] });
    const straw = new THREE.Color('#cfa65a');
    hp.push(
      tint(cone, (x, y, z, nx, ny) =>
        _o.copy(straw).multiplyScalar((ny < 0 ? 0.62 : 1) * (0.9 + 0.1 * Math.sin(Math.atan2(x, z) * 26))),
      ),
    );
    hp.push(solid(tube(0, hs * 0.62, hs * 0.48, hs * 1.0, hs * 1.03, 16), '#7a5a2e'));
  }
  if (g.includes('brim')) {
    const felt = s.hatColor || '#5a4636';
    hp.push(solid(place(new THREE.CylinderGeometry(hs * 1.85, hs * 1.85, hs * 0.07, 24), { p: [0, hs * 0.6, -hs * 0.03] }), felt));
    hp.push(solid(place(new THREE.CylinderGeometry(hs * 0.86, hs * 1.0, hs * 0.62, 18), { p: [0, hs * 0.92, -hs * 0.03] }), felt, 1.08));
    hp.push(solid(place(new THREE.CylinderGeometry(hs * 1.01, hs * 1.02, hs * 0.13, 18), { p: [0, hs * 0.7, -hs * 0.03] }), '#2c211a'));
  }
  if (g.includes('beret')) {
    const beret = new THREE.SphereGeometry(hs * 0.97, 16, 8);
    beret.scale(1.16, 0.42, 1.16);
    hp.push(solid(place(beret, { p: [hs * 0.12, hs * 0.86, -hs * 0.05], r: [0, 0, -0.24] }), s.hatColor || '#5b3a4a'));
    hp.push(solid(ball(hs * 0.08, [hs * 0.02, hs * 1.27, -hs * 0.05], 6), s.hatColor || '#5b3a4a', 0.8));
  }
  if (g.includes('headband')) {
    const band = new THREE.TorusGeometry(hs * 1.0, hs * 0.075, 5, 24);
    place(band, { p: [0, hs * 0.34, -hs * 0.02], r: [Math.PI / 2 + 0.16, 0, 0] });
    hp.push(solid(band, s.bandColor || '#f3efe6'));
    for (const sx of [-1, 1]) {
      const tail = roundedBox(hs * 0.16, hs * 0.5, hs * 0.04, hs * 0.02);
      hp.push(solid(place(tail, { p: [sx * hs * 0.14, hs * 0.05, -hs * 1.02], r: [0.3, 0, sx * 0.35] }), s.bandColor || '#f3efe6'));
    }
  }
  if (g.includes('hood')) {
    const hood = new THREE.SphereGeometry(hs * 1.2, 18, 12, Math.PI * 0.8, Math.PI * 1.4, 0, Math.PI * 0.72);
    place(hood, { p: [0, hs * 0.08, -hs * 0.06], r: [-0.12, 0, 0] });
    hp.push(cloth(hood, s.cloak || '#4e5468', -hs, hs * 1.2, { lo: 0.75 }));
  }
  if (g.includes('glasses')) {
    for (const sx of [-1, 1]) {
      const ring = new THREE.TorusGeometry(hs * 0.17, hs * 0.022, 4, 14);
      hp.push(solid(place(ring, { p: [sx * hs * 0.37, -hs * 0.03, hs * 0.96], r: [0, sx * 0.3, 0] }), '#3a2a20'));
    }
    hp.push(solid(place(roundedBox(hs * 0.22, hs * 0.03, hs * 0.03, hs * 0.012), { p: [0, -hs * 0.0, hs * 1.0] }), '#3a2a20'));
  }
}

/**
 * Pita kerah di permukaan badan (penampang elips: jari-jari R(y) di x,
 * zs·R(y) di z). Dari sisi leher (x = ±0,052) turun ke tengah, sedikit
 * melewati garis tengah supaya kedua pita bersilang.
 */
function collarRibbon(R, zs, sx, yTop, yBot, w, lift) {
  const N = 12;
  const pos = [];
  const nor = [];
  const idx = [];
  const at = (u) => {
    const y = lerp(yTop, yBot, u);
    const x = sx * lerp(0.052, -0.014, Math.pow(u, 0.85));
    const r = Math.max(R(y), Math.abs(x) + 0.004);
    return new THREE.Vector3(x, y, zs * Math.sqrt(Math.max(0, r * r - x * x)));
  };
  const t = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let k = 0; k <= N; k++) {
    const u = k / N;
    const c = at(u);
    t.copy(at(Math.min(1, u + 0.01))).sub(at(Math.max(0, u - 0.01))).normalize();
    n.set(c.x, 0, c.z / (zs * zs)).normalize();
    b.crossVectors(t, n).normalize();
    for (const side of [-1, 1]) {
      const v = c.clone().addScaledVector(b, (side * w) / 2).addScaledVector(n, lift);
      pos.push(v.x, v.y, v.z);
      nor.push(n.x, n.y, n.z);
    }
  }
  for (let k = 0; k < N; k++) {
    const a = k * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

function torsoProfile(m) {
  const y0 = m.waistY - 0.055;
  const y1 = m.shoulderY;
  const sw = m.sw;
  return [
    [sw * 0.76, y0],
    [sw * 0.8, m.waistY],
    [sw * 0.93, lerp(m.waistY, y1, 0.55)],
    [sw * 1.0, y1 - 0.03],
    [sw * 0.93, y1 - 0.006],
    [sw * 0.7, y1 + 0.012],
    [0.062, y1 + 0.021],
    [0.046, y1 + 0.023],
  ];
}

/** Jari-jari badan (arah x) di ketinggian y, dari profil lathe. */
function profileR(prof, y) {
  for (let k = 0; k < prof.length - 1; k++) {
    const [r0, a0] = prof[k];
    const [r1, a1] = prof[k + 1];
    if (y >= a0 && y <= a1) return lerp(r0, r1, (y - a0) / (a1 - a0));
  }
  return y < prof[0][1] ? prof[0][0] : prof[prof.length - 1][0];
}

function buildTorso(m, s, parts) {
  const y0 = m.waistY - 0.055;
  const y1 = m.shoulderY;
  const sw = m.sw;
  const prof = torsoProfile(m);
  const g = lathe(prof, 24);
  g.scale(1, 1, 0.84);
  cloth(g, s.top, y0, y1, {
    lo: 0.88,
    accent: s.accent,
    pattern: s.pattern,
    seed: s.seed,
    apron: s.apron ? { color: s.apron, y0: m.waistY - 0.1, y1: y1 - 0.045, half: 0.62 } : null,
  });
  parts.push(rig(g, 0, torsoWeights(m)));

  const neck = tube(0, m.neckTop + 0.012, y1 - 0.01, 0.036, 0.043, 10);
  parts.push(rig(solid(neck, s.skin, 0.88), B.spine));

  // Kerah V (jubah, happi, mantel): dua pita yang menempel di lengkung
  // dada, dari sisi leher turun menyilang di atas obi. Kiri di atas kanan
  // (cara memakai kimono), jadi pita kiri sedikit lebih menonjol.
  if (s.collar) {
    const R = (y) => profileR(prof, y);
    for (const sx of [-1, 1]) {
      const band = collarRibbon(R, 0.84, sx, y1 + 0.004, m.waistY + 0.012, 0.026, sx > 0 ? 0.0052 : 0.0034);
      parts.push(rig(solid(band, s.collar), 0, torsoWeights(m)));
    }
  }
  // Ikat pinggang / obi (dengan pita di punggung).
  if (s.obi) {
    const h = s.outfit === 'robe' ? 0.075 : 0.034;
    // Sedikit lebih besar dari pinggang badan dan pangkal rok, supaya
    // sambungan keduanya tertutup rapi.
    const r = sw * 0.8 + 0.009;
    const obi = new THREE.CylinderGeometry(r, r * 1.02, h, 24, 1, true);
    obi.scale(1, 1, 0.9);
    obi.translate(0, m.waistY, 0);
    parts.push(rig(cloth(obi, s.obi, m.waistY - h, m.waistY + h, { lo: 0.85 }), B.spine));
    if (s.outfit === 'robe') {
      for (const sx of [-1, 1]) {
        const loop = new THREE.SphereGeometry(0.05, 10, 8);
        loop.scale(1, 0.62, 0.42);
        parts.push(rig(solid(place(loop, { p: [sx * 0.045, m.waistY + 0.012, -r * 0.9 - 0.018], r: [0, 0, sx * 0.35] }), s.obi, 1.06), B.spine));
      }
      parts.push(rig(solid(ball(0.024, [0, m.waistY + 0.01, -r * 0.9 - 0.022], 8), s.obi, 0.85), B.spine));
    } else {
      parts.push(rig(solid(place(roundedBox(0.05, 0.04, 0.016, 0.006), { p: [0, m.waistY, r * 0.9 + 0.004] }), s.buckle || '#c9a456'), B.spine));
    }
  }
}

function buildLower(m, s, parts) {
  const o = s.outfit;
  const sw = m.sw;
  const top = m.waistY + 0.01;
  let hem = null;
  let flare = 1.08;
  if (o === 'robe') {
    hem = m.kneeY * 0.38;
    flare = 1.12;
  } else if (o === 'dress') {
    hem = m.kneeY * 1.02;
    flare = 1.4;
  } else if (o === 'tunic' || o === 'happi') {
    hem = (m.hipY + m.kneeY) / 2 + 0.01;
    flare = 1.2;
  }
  if (hem !== null) {
    // Pangkal rok sedikit di luar pinggang badan: tepinya menimpa badan,
    // tidak berimpit (berimpit = garis bergerigi).
    const rTop = sw * 0.8 + 0.004;
    const rHip = m.hw * 1.07;
    const rHem = m.hw * flare + 0.01;
    const prof = [[rHem * 0.86, hem + 0.014]];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const y = hem + (top - hem) * (i / n);
      const r = y < m.hipY ? lerp(rHem, rHip, smoothstep(hem, m.hipY, y)) : lerp(rHip, rTop, smoothstep(m.hipY, top, y));
      prof.push([r, y]);
    }
    const g = lathe(prof, 28);
    g.scale(1, 1, 0.88);
    cloth(g, s.skirt || s.top, hem, top, {
      lo: 0.76,
      accent: s.accent,
      pattern: s.pattern,
      seed: s.seed + 3,
      apron: s.apron ? { color: s.apron, y0: hem + 0.02, y1: top + 0.02, half: 0.7 } : null,
    });
    parts.push(rig(g, 0, legWeights(m)));
  }
  // Panggul (celana). Kemeja: naik sampai pinggang, menutup ujung baju.
  // Tunik/happi: cuma pengisi di balik rok, berhenti di bawah pinggang
  // dan lebih ramping dari rok supaya tidak menembus keluar.
  if (o === 'shirt' || o === 'tunic' || o === 'happi') {
    const under = o !== 'shirt';
    const pel = lathe(
      under
        ? [
            [m.hw * 0.62, m.hipY - 0.055],
            [m.hw * 0.92, m.hipY - 0.012],
            [m.hw * 0.95, m.hipY + 0.02],
            [sw * 0.62, m.hipY + 0.07],
          ]
        : (() => {
            // Ujung kemeja (tepi bawah badan, y0) menggantung di luar
            // celana: di atas y0 panggul lebih ramping dari badan.
            const y0 = m.waistY - 0.055;
            return [
              [m.hw * 0.62, m.hipY - 0.055],
              [m.hw * 0.96, m.hipY - 0.012],
              [m.hw * 1.0, Math.min(m.hipY + 0.03, y0 - 0.012)],
              [sw * 0.7, y0],
              [sw * 0.6, y0 + 0.03],
            ];
          })(),
      18,
    );
    pel.scale(1, 1, 0.88);
    parts.push(rig(cloth(pel, s.bottom, m.hipY - 0.06, top, { lo: 0.85 }), B.hips));
  }
  // Kaki: paha + lutut ikut paha, betis + kaus kaki ikut betis.
  const bareThigh = o === 'dress' || s.shorts;
  const thighC = bareThigh ? s.skin : o === 'robe' ? s.skirt || s.top : s.bottom;
  const shinC = o === 'shirt' || o === 'tunic' || o === 'happi' ? (s.shorts ? s.skin : s.bottom) : s.skin;
  const sockTop = s.socks ? (o === 'robe' ? m.kneeY * 0.42 : m.kneeY * 0.62) : -1;
  for (const sx of [1, -1]) {
    const x = sx * m.hipX;
    const tb = sx > 0 ? B.thighL : B.thighR;
    const sb = sx > 0 ? B.shinL : B.shinR;
    parts.push(rig(cloth(tube(x, m.hipY, m.kneeY, m.thighR, m.shinR * 1.06, 12), thighC, m.kneeY, m.hipY, { lo: 0.88 }), tb));
    parts.push(rig(solid(ball(m.thighR, [x, m.hipY, 0], 12), thighC), tb));
    parts.push(rig(solid(ball(m.shinR * 1.06, [x, m.kneeY, 0], 10), thighC), tb));
    const shin = tube(x, m.kneeY, ANKLE, m.shinR, m.shinR * 0.78, 12);
    const sc = new THREE.Color(shinC);
    const sock = new THREE.Color(s.socks || '#ffffff');
    parts.push(rig(tint(shin, (px, y) => (y < sockTop ? _o.copy(sock) : _o.copy(sc).multiplyScalar(0.92 + 0.08 * (y / m.kneeY)))), sb));
  }
}

function buildArms(m, s, parts) {
  const sleeve = s.sleeve || s.top;
  const longSleeve = s.longSleeve !== false;
  for (const sx of [1, -1]) {
    const x = sx * m.shoulderX;
    const ab = sx > 0 ? B.armL : B.armR;
    const fb = sx > 0 ? B.foreL : B.foreR;
    const sy = m.shoulderY;
    const ey = sy - m.upperLen;
    const wy = ey - m.foreLen;
    parts.push(rig(solid(ball(m.upperR * 1.32, [x, sy - 0.006, 0], 12), sleeve), ab));
    parts.push(rig(cloth(tube(x, sy, ey, m.upperR * 1.1, m.upperR * 0.96, 10), sleeve, ey, sy, { lo: 0.86 }), ab));
    const foreC = longSleeve ? sleeve : s.skin;
    parts.push(rig(solid(ball(m.foreR * 1.06, [x, ey, 0], 10), longSleeve ? sleeve : s.skin), fb));
    parts.push(rig(cloth(tube(x, ey, wy, m.foreR, m.foreR * 0.86, 10), foreC, wy, ey, { lo: 0.9 }), fb));
    if (longSleeve && s.cuff) parts.push(rig(solid(tube(x, wy + 0.016, wy, m.foreR * 0.98, m.foreR * 0.92, 10), s.cuff), fb));
    parts.push(rig(solid(ball(m.hs * 0.24, [x, wy - m.hs * 0.12, 0.004], 10, [0.82, 1.05, 0.9]), s.skin), sx > 0 ? B.handL : B.handR));
    // Lengan jubah lebar (sode) menggantung dari lengan atas.
    if (s.outfit === 'robe') {
      const sode = roundedBox(0.03, m.upperLen * 1.05, 0.125, 0.012);
      place(sode, { p: [x + sx * 0.006, sy - m.upperLen * 0.72, -0.022] });
      parts.push(rig(cloth(sode, sleeve, sy - m.upperLen * 1.3, sy, { lo: 0.8, accent: s.accent, pattern: s.pattern, seed: s.seed + 7 }), ab));
    }
  }
}

function buildFeet(m, s, parts) {
  for (const sx of [1, -1]) {
    const x = sx * m.hipX;
    const sb = sx > 0 ? B.shinL : B.shinR;
    if (s.feet === 'geta') {
      parts.push(rig(solid(place(roundedBox(0.064, 0.02, 0.12, 0.006), { p: [x, 0.016, 0.02] }), '#a8784a'), sb));
      for (const dz of [-0.034, 0.042]) {
        parts.push(rig(solid(place(roundedBox(0.058, 0.012, 0.016, 0.004), { p: [x, 0.004, dz] }), '#7c5532'), sb));
      }
      parts.push(rig(solid(place(roundedBox(0.054, 0.036, 0.1, 0.016), { p: [x, 0.044, 0.016] }), s.socks || '#f5f1e8'), sb));
      parts.push(rig(solid(ball(0.011, [x, 0.06, 0.062], 6), s.strap || '#c03a32'), sb));
    } else {
      const shoe = roundedBox(0.07, 0.046, 0.122, 0.02);
      parts.push(rig(solid(place(shoe, { p: [x, 0.023, 0.024] }), s.shoes), sb));
      parts.push(rig(solid(place(roundedBox(0.072, 0.012, 0.124, 0.005), { p: [x, 0.006, 0.024] }), s.sole || '#e8dcc8', 0.9), sb));
    }
  }
}

function buildGear(m, s, parts) {
  const g = s.gear;
  const sw = m.sw;
  const H = m.shoulderY;
  const back = -sw * 0.82;
  if (g.includes('scarf')) {
    const scarf = new THREE.TorusGeometry(0.06, 0.026, 6, 16);
    place(scarf, { p: [0, H + 0.012, 0], r: [Math.PI / 2, 0, 0] });
    parts.push(rig(solid(scarf, s.scarf || '#b8553f'), B.spine));
    const tail = roundedBox(0.046, 0.13, 0.02, 0.008);
    parts.push(rig(solid(place(tail, { p: [0.045, H - 0.06, sw * 0.82 + 0.006], r: [0.12, 0, 0.12] }), s.scarf || '#b8553f', 0.92), B.spine));
  }
  if (g.includes('bundle')) {
    const bag = new THREE.SphereGeometry(0.1, 12, 10);
    bag.scale(1, 0.9, 0.72);
    parts.push(rig(cloth(place(bag, { p: [0, H - 0.07, back - 0.06] }), s.bag || '#6f7f9a', H - 0.16, H, { lo: 0.8 }), B.spine));
    parts.push(rig(solid(ball(0.03, [0.03, H + 0.01, back * 0.5], 8), s.bag || '#6f7f9a', 0.8), B.spine));
    const strap = roundedBox(0.028, (H - m.waistY) * 1.15, 0.012, 0.006);
    parts.push(rig(solid(place(strap, { p: [0.025, (H + m.waistY) / 2 + 0.01, sw * 0.82 + 0.004], r: [0, 0, -0.5] }), s.bag || '#6f7f9a', 0.75), B.spine));
  }
  if (g.includes('backpack')) {
    parts.push(rig(cloth(place(roundedBox(0.15, 0.17, 0.08, 0.03), { p: [0, H - 0.1, back - 0.035] }), s.bag || '#d0663e', H - 0.2, H, { lo: 0.85 }), B.spine));
    parts.push(rig(solid(place(roundedBox(0.11, 0.06, 0.02, 0.01), { p: [0, H - 0.15, back - 0.08] }), s.bag || '#d0663e', 0.82), B.spine));
    for (const sx of [-1, 1]) {
      const st = roundedBox(0.02, (H - m.waistY) * 0.95, 0.01, 0.004);
      parts.push(rig(solid(place(st, { p: [sx * sw * 0.42, (H + m.waistY) / 2 + 0.02, sw * 0.8 + 0.004], r: [-0.08, 0, 0] }), '#5a3a2a'), B.spine));
    }
  }
  if (g.includes('case')) {
    const box = roundedBox(0.085, (H - m.hipY) * 1.5, 0.05, 0.02);
    parts.push(rig(solid(place(box, { p: [0.02, (H + m.hipY) / 2 + 0.02, back - 0.035], r: [0, 0, 0.32] }), '#4a3328'), B.spine));
    const strap = roundedBox(0.024, (H - m.waistY) * 1.2, 0.012, 0.006);
    parts.push(rig(solid(place(strap, { p: [-0.02, (H + m.waistY) / 2 + 0.01, sw * 0.82 + 0.004], r: [0, 0, 0.5] }), '#2e2018'), B.spine));
  }
  if (g.includes('cloak')) {
    // Mantel bertudung pengembara: menutup bahu sampai pinggul.
    const prof = [
      [m.hw * 1.32, m.hipY - 0.02],
      [m.hw * 1.24, m.waistY],
      [sw * 1.12, H - 0.04],
      [sw * 0.98, H + 0.004],
      [sw * 0.6, H + 0.026],
      [0.07, H + 0.034],
    ];
    const cl = lathe(prof, 24);
    cl.scale(1, 1, 0.86);
    parts.push(rig(cloth(cl, s.cloak || '#4e5468', m.hipY, H, { lo: 0.8 }), 0, torsoWeights(m)));
  }
  // Barang di tangan (pose ikat: lengan lurus ke bawah), diikat ke tulang
  // pergelangan. Titik genggam = HAND_GRIP di bawah pergelangan.
  const handAt = (sx) => [sx * m.shoulderX, m.shoulderY - m.upperLen - m.foreLen - m.hs * HAND_GRIP];
  const holdBone = (sx) => (sx > 0 ? B.handL : B.handR);
  if (g.includes('book')) {
    const [hx, hy] = handAt(1);
    const book = roundedBox(0.022, 0.12, 0.09, 0.006);
    parts.push(rig(solid(place(book, { p: [hx - 0.022, hy - 0.035, 0.03] }), s.book || '#7a3b3b'), holdBone(1)));
    parts.push(rig(solid(place(roundedBox(0.016, 0.112, 0.082, 0.003), { p: [hx - 0.022, hy - 0.035, 0.034] }), '#f2ead8'), holdBone(1)));
  }
  if (g.includes('basket')) {
    const [hx, hy] = handAt(1);
    const body = new THREE.CylinderGeometry(0.06, 0.045, 0.06, 12, 1, true);
    parts.push(rig(tint(place(body, { p: [hx + 0.01, hy - 0.075, 0.01] }), (x, y) => _o.set('#b8854c').multiplyScalar(0.85 + 0.15 * Math.sin(y * 260))), holdBone(1)));
    parts.push(rig(solid(place(new THREE.CircleGeometry(0.045, 12), { p: [hx + 0.01, hy - 0.104, 0.01], r: [-Math.PI / 2, 0, 0] }), '#8a6034'), holdBone(1)));
    const handle = new THREE.TorusGeometry(0.052, 0.006, 4, 12, Math.PI);
    parts.push(rig(solid(place(handle, { p: [hx + 0.01, hy - 0.048, 0.01], r: [0, Math.PI / 2, 0] }), '#9a6a3a'), holdBone(1)));
    const fruit = s.fruit || '#e88a2c';
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU;
      parts.push(rig(solid(ball(0.02, [hx + 0.01 + Math.cos(a) * 0.028, hy - 0.05 + (k % 2) * 0.008, 0.01 + Math.sin(a) * 0.028], 7), fruit, 0.9 + (k % 3) * 0.06), holdBone(1)));
    }
  }
  if (g.includes('cane')) {
    const [hx, hy] = handAt(-1);
    parts.push(rig(solid(tube(hx, hy + 0.01, 0.0, 0.009, 0.008, 6), '#6a4a30'), holdBone(-1)));
    const crook = new THREE.TorusGeometry(0.022, 0.009, 5, 10, Math.PI);
    parts.push(rig(solid(place(crook, { p: [hx, hy + 0.012, 0.022], r: [0, Math.PI / 2, 0] }), '#6a4a30'), holdBone(-1)));
  }
  if (g.includes('uchiwa')) {
    const [hx, hy] = handAt(-1);
    parts.push(rig(solid(tube(hx, hy + 0.01, hy - 0.06, 0.005, 0.005, 5), '#8a6a4a'), holdBone(-1)));
    const fan = new THREE.CylinderGeometry(0.062, 0.062, 0.005, 18);
    place(fan, { p: [hx, hy - 0.115, 0.004], r: [Math.PI / 2, 0, 0] });
    const fc = new THREE.Color(s.fan || '#f2e6d0');
    const fa = new THREE.Color(s.fanAccent || '#d8485a');
    parts.push(
      rig(
        tint(fan, (x, y) => {
          const d = Math.hypot(x - hx, y - (hy - 0.115));
          return d < 0.03 ? _o.copy(fa) : _o.copy(fc);
        }),
        holdBone(-1),
      ),
    );
  }
  if (g.includes('broom')) {
    // Sapu lidi bergagang panjang (tangan kanan menggenggam BROOM.grip
    // dari ujung lidi, tangan kiri lebih atas saat menyapu). Di pose ikat
    // ujungnya di bawah tanah; pose jalan membawanya tegak seperti tongkat
    // dan pose menyapu mengarahkannya lewat tulang pergelangan.
    const [hx, hy] = handAt(-1);
    const z = BROOM.z;
    const tip = hy - BROOM.grip;
    parts.push(rig(solid(place(tube(hx, hy + BROOM.top, tip + 0.115, 0.0085, 0.0085, 6), { p: [0, 0, z] }), '#a07a48'), holdBone(-1)));
    parts.push(rig(solid(place(tube(hx, tip + 0.13, tip + 0.108, 0.016, 0.016, 8), { p: [0, 0, z] }), '#6a4a2a'), holdBone(-1)));
    const head = new THREE.CylinderGeometry(0.014, 0.05, 0.118, 12, 1, false);
    place(head, { p: [hx, tip + 0.059, z] });
    const straw = new THREE.Color('#c9a35e');
    parts.push(
      rig(
        tint(head, (x, y, zz) => _o.copy(straw).multiplyScalar(0.8 + 0.2 * Math.abs(Math.sin(Math.atan2(x - hx, zz - z) * 9)) - (y < tip + 0.012 ? 0.1 : 0))),
        holdBone(-1),
      ),
    );
  }
  if (g.includes('ladle')) {
    // Gayung bambu (hishaku) untuk memercik air: gagang panjang tergantung
    // dari tangan kanan, mangkuk kecil di ujungnya.
    const [hx, hy] = handAt(-1);
    parts.push(rig(solid(tube(hx, hy + 0.02, hy - LADLE.cup + 0.012, 0.006, 0.006, 6), '#b89a5c'), holdBone(-1)));
    const cup = new THREE.CylinderGeometry(0.024, 0.022, 0.034, 10, 1, false);
    parts.push(rig(solid(place(cup, { p: [hx, hy - LADLE.cup, LADLE.z], r: [Math.PI / 2, 0, 0] }), '#c4a868'), holdBone(-1)));
    parts.push(rig(solid(place(new THREE.CircleGeometry(0.02, 10), { p: [hx, hy - LADLE.cup, LADLE.z + 0.018] }), '#6fa8c8'), holdBone(-1)));
  }
  if (g.includes('bucket')) {
    // Ember kayu (oke): papan berselang warna, dua simpai, air, gagang tali.
    const [hx, hy] = handAt(1);
    const cx = hx + BUCKET.dx;
    const cy = hy + BUCKET.dy;
    const cz = BUCKET.dz;
    const body = new THREE.CylinderGeometry(0.05, 0.043, 0.07, 14, 1, true);
    place(body, { p: [cx, cy, cz] });
    parts.push(
      rig(
        tint(body, (x, y, z) => _o.set('#b98a56').multiplyScalar(0.86 + 0.14 * (Math.floor((Math.atan2(x - cx, z - cz) / TAU) * 14 + 7) % 2))),
        holdBone(1),
      ),
    );
    for (const dy of [0.022, -0.022]) {
      const r = dy > 0 ? 0.0512 : 0.0458;
      parts.push(rig(solid(place(new THREE.CylinderGeometry(r, r, 0.008, 14, 1, true), { p: [cx, cy + dy, cz] }), '#5e4a36'), holdBone(1)));
    }
    parts.push(rig(solid(place(new THREE.CircleGeometry(0.043, 14), { p: [cx, cy - 0.034, cz], r: [-Math.PI / 2, 0, 0] }), '#8a6034'), holdBone(1)));
    parts.push(rig(solid(place(new THREE.CircleGeometry(0.046, 14), { p: [cx, cy + 0.024, cz], r: [-Math.PI / 2, 0, 0] }), '#6fa8c8'), holdBone(1)));
    const handle = new THREE.TorusGeometry(0.049, 0.004, 4, 12, Math.PI);
    parts.push(rig(solid(place(handle, { p: [cx, cy + 0.036, cz], r: [0, Math.PI / 2, 0] }), '#8a7a5a'), holdBone(1)));
  }
  if (g.includes('beads')) {
    // Tasbih (juzu) melingkar di leher: menempel di bahu, menurun ke dada,
    // satu manik besar dan rumbai merah di depan.
    const prof = torsoProfile(m);
    const y1 = m.shoulderY;
    const n = 32;
    for (let k = 0; k < n; k++) {
      const th = (k / n) * TAU;
      const c = Math.cos(th);
      const front = Math.max(0, c);
      const x = Math.sin(th) * (0.058 - 0.012 * smoothstep(0.7, 1, front));
      const y = y1 + 0.028 - 0.07 * smoothstep(0.62, 1, front);
      let z = c * (0.054 + 0.06 * smoothstep(0.15, 0.8, front));
      if (y < y1 + 0.012 && c > 0) {
        const R = profileR(prof, y);
        z = Math.max(z, 0.84 * Math.sqrt(Math.max(0, R * R - x * x)) + 0.007);
      }
      parts.push(rig(solid(ball(0.0072, [x, y, z], 6), k % 2 ? '#3a2418' : '#4e3020'), B.spine));
    }
    const fy = y1 + 0.028 - 0.07;
    const fz = 0.84 * profileR(prof, fy) + 0.012;
    parts.push(rig(solid(ball(0.0115, [0, fy, fz], 8), '#5a3a22'), B.spine));
    const tassel = new THREE.ConeGeometry(0.0085, 0.034, 6);
    parts.push(rig(solid(place(tassel, { p: [0, fy - 0.026, fz + 0.002] }), '#c8443a'), B.spine));
  }
}

/* ------------------------------------------------------------------ */
/* Geometri ter-cache + rig per sosok                                  */
/* ------------------------------------------------------------------ */

const DEFAULTS = {
  body: 'medium',
  outfit: 'tunic', // robe | dress | tunic | happi | shirt
  top: '#c9a290',
  skirt: null,
  bottom: '#5a4a3e',
  sleeve: null,
  longSleeve: true,
  cuff: null,
  accent: null,
  pattern: null,
  collar: null,
  obi: null,
  apron: null,
  skin: '#e8c8a8',
  hair: '#3a2a1e',
  hairStyle: 'short',
  hairPin: null,
  brow: null,
  shoes: '#4a3424',
  feet: 'shoes',
  socks: null,
  shorts: false,
  gear: [],
  seed: 0,
};

const GEO_CACHE = new Map();

export function figureGeometry(spec) {
  const key = JSON.stringify(spec);
  let entry = GEO_CACHE.get(key);
  if (entry) return entry;
  const s = { ...DEFAULTS, ...spec };
  s.gear = s.gear || [];
  if (!s.brow) s.brow = hexShade(s.hair, 0.82);
  const m = figureMetrics(s.body);
  const parts = [];
  buildHead(m, s, parts);
  buildTorso(m, s, parts);
  buildLower(m, s, parts);
  buildArms(m, s, parts);
  buildFeet(m, s, parts);
  buildGear(m, s, parts);
  parts.forEach(ensurePatternAttrs);
  const geometry = merge(parts, KEEP);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  entry = { geometry, m, s };
  GEO_CACHE.set(key, entry);
  return entry;
}

const FIG_PATTERN_GLSL = /* glsl */ `
varying vec2 vFigPat;
varying vec3 vFigAcc;
varying vec3 vFigRest;
// Lebar langkah sudut tanpa lonjakan di sambungan atan (belakang badan).
float figDa( float a ) {
	return min( fwidth( a ), fwidth( fract( a + 0.5 ) ) );
}
float figPattern( vec3 p, float type, float seed ) {
	float a = atan( p.x, p.z ) * 0.15915494 + 0.5;
	if ( type < 2.5 ) {
		// 1 bintik, 2 bunga lima kelopak (tengahnya warna dasar).
		float fl = step( 1.5, type );
		float rows = mix( 15.0, 10.0, fl );
		float cols = mix( 9.0, 7.0, fl );
		float v = p.y * rows + seed * 0.37;
		float row = floor( v );
		float u = a * cols + mod( row, 2.0 ) * 0.5 + seed * 0.21;
		vec2 d = vec2( ( u - floor( u + 0.5 ) ) * 1.18, v - row - 0.5 );
		float r = length( d );
		float edge = 0.27 - r;
		if ( fl > 0.5 ) {
			float th = atan( d.y, d.x );
			edge = min( 0.29 + 0.11 * cos( 5.0 * th + seed * 2.0 ) - r, r - 0.075 );
		}
		float w = clamp( max( fwidth( v ), figDa( a ) * cols ) * 0.75, 1e-4, 0.4 );
		return smoothstep( -w, w, edge );
	}
	if ( type < 3.5 ) {
		// 3 garis tegak.
		float u = a * 16.0 + seed;
		float g = fract( u - 0.16 + 0.5 ) - 0.5;
		float w = clamp( figDa( a ) * 16.0 * 0.75, 1e-4, 0.4 );
		return smoothstep( -w, w, 0.16 - abs( g ) );
	}
	// 4 kotak-kotak (papan catur tersaring).
	vec2 uv = vec2( a * 14.0 + seed, p.y * 22.0 + seed );
	vec2 w = vec2( figDa( a ) * 14.0, fwidth( uv.y ) ) + 0.01;
	vec2 i = 2.0 * ( abs( fract( ( uv - 0.5 * w ) / 2.0 ) - 0.5 ) - abs( fract( ( uv + 0.5 * w ) / 2.0 ) - 0.5 ) ) / w;
	return 0.5 - 0.5 * i.x * i.y;
}
`;

function figureOnBeforeCompile(shader) {
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\nattribute vec2 aPat;\nattribute vec3 aAcc;\nvarying vec2 vFigPat;\nvarying vec3 vFigAcc;\nvarying vec3 vFigRest;',
    )
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFigPat = aPat;\nvFigAcc = aAcc;\nvFigRest = position;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FIG_PATTERN_GLSL}`)
    .replace(
      '#include <color_fragment>',
      '#include <color_fragment>\nif ( vFigPat.x > 0.5 ) diffuseColor.rgb = mix( diffuseColor.rgb, vFigAcc, figPattern( vFigRest, floor( vFigPat.x + 0.5 ), vFigPat.y ) );',
    );
}
const figureProgramKey = () => 'town-figure-1';

/**
 * Bahan sosok: warna verteks + corak kain per piksel, tanpa noise look
 * kota (lihat kepala berkas). Semua sosok berbagi satu program shader.
 */
export function figureMaterial(opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    metalness: 0,
    ...opts,
  });
  mat.defines = { ...(mat.defines || {}), TOWN_LOOK_OFF: '' };
  mat.onBeforeCompile = figureOnBeforeCompile;
  mat.customProgramCacheKey = figureProgramKey;
  return mat;
}

const noRaycast = () => {};

/**
 * Satu sosok siap pakai: { mesh, bones, m, s }. `mesh` sudah membawa
 * tulangnya; letakkan di grup yang diskalakan m.scale. Raycast mesh
 * dimatikan (mahal untuk SkinnedMesh); klik memakai hitbox sendiri.
 */
export function createFigure(spec, material) {
  const { geometry, m, s } = figureGeometry(spec);
  const bones = [];
  const pos = [
    [0, 0, 0],
    [0, m.hipY, 0],
    [0, m.waistY - m.hipY, 0],
    [0, m.neckTop - m.waistY, 0],
    [m.shoulderX, m.shoulderY - m.waistY, 0],
    [0, -m.upperLen, 0],
    [-m.shoulderX, m.shoulderY - m.waistY, 0],
    [0, -m.upperLen, 0],
    [m.hipX, 0, 0],
    [0, -(m.hipY - m.kneeY), 0],
    [-m.hipX, 0, 0],
    [0, -(m.hipY - m.kneeY), 0],
    [0, -m.foreLen, 0],
    [0, -m.foreLen, 0],
  ];
  for (let i = 0; i < BONE_NAMES.length; i++) {
    const b = new THREE.Bone();
    b.name = BONE_NAMES[i];
    b.position.fromArray(pos[i]);
    if (PARENT[i] >= 0) bones[PARENT[i]].add(b);
    bones.push(b);
  }
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.add(bones[0]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones), mesh.matrixWorld);
  // Bola batas longgar (pose duduk / tangan di atas kepala).
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, m.headY * 0.55, 0), m.headY * 0.8 + 0.12);
  mesh.raycast = noRaycast;
  mesh.userData.figure = true;
  return { mesh, bones, m, s };
}

export function disposeFigure(fig) {
  fig.mesh.skeleton?.dispose();
}
