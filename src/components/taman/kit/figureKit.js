/**
 * Kit sosok orang untuk Peta: warga yang berjalan dan penonton Panggung.
 *
 * Dulu warga = mantel lathe kaku + kepala (pion yang digeser pelan) dan
 * penonton = kerucut hitam. Sekarang satu sosok = satu SkinnedMesh dengan
 * 19 tulang (pinggul, pinggang, kepala, lengan atas/bawah, pergelangan,
 * paha, betis, telapak kaki, mata, mulut), jadi bisa melangkah, menoleh, melambai, duduk, bertepuk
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
import { MULUT_Y, ciriWajah, pasangWajah } from './wajahNyata';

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
  // Wajah: mata digepengkan untuk berkedip, senyum bertukar dengan mulut
  // terbuka saat bicara (faceBlink / poseTalk di figureMotion.js).
  'eyes',
  'smile',
  'talk',
  // Telapak kaki: tetap rata di tanah saat kaki melangkah.
  'footL',
  'footR',
  // Kain rok dan jubah: ikut paha dan betis, tapi rebah menipis saat
  // pahanya mendatar, jadi menutup kaki waktu duduk (tidak berdiri kaku).
  'kainL',
  'kainR',
  'kainBL',
  'kainBR',
];
export const B = Object.fromEntries(BONE_NAMES.map((n, i) => [n, i]));
const PARENT = [-1, 0, 1, 2, 2, 4, 2, 6, 1, 8, 1, 10, 5, 7, 3, 3, 3, 9, 11, 1, 1, 1, 1];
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

// Tinggi mata (headY) sama dengan warga lama; kepala lebih kecil dan kaki
// lebih panjang supaya perbandingannya mendekati manusia. Anak-anak tetap
// berkepala besar.
export const BODIES = {
  tall: { headY: 0.85, hs: 0.093, sw: 0.114, hw: 0.102, girth: 0.96, scale: 0.82 },
  medium: { headY: 0.73, hs: 0.103, sw: 0.122, hw: 0.11, girth: 0.93, scale: 0.75 },
  short: { headY: 0.6, hs: 0.122, sw: 0.112, hw: 0.104, girth: 0.88, scale: 0.7 },
  elder: { headY: 0.745, hs: 0.102, sw: 0.124, hw: 0.12, girth: 0.98, scale: 0.75 },
  slim: { headY: 0.79, hs: 0.097, sw: 0.107, hw: 0.1, girth: 0.86, scale: 0.78 },
  teen: { headY: 0.68, hs: 0.108, sw: 0.109, hw: 0.099, girth: 0.86, scale: 0.735 },
  big: { headY: 0.8, hs: 0.102, sw: 0.146, hw: 0.13, girth: 1.12, scale: 0.8 },
  stout: { headY: 0.73, hs: 0.106, sw: 0.144, hw: 0.14, girth: 1.08, scale: 0.76 },
  // Perbandingan manusia sungguhan (tinggi ±6,5 kepala), dipakai Pulau Tunas.
  dewasa: { headY: 0.93, hs: 0.079, sw: 0.121, hw: 0.099, girth: 0.86, scale: 0.75 },
  ramping: { headY: 0.92, hs: 0.077, sw: 0.105, hw: 0.092, girth: 0.78, scale: 0.735 },
  remaja: { headY: 0.86, hs: 0.079, sw: 0.102, hw: 0.09, girth: 0.77, scale: 0.72 },
  kekar: { headY: 0.9, hs: 0.081, sw: 0.137, hw: 0.124, girth: 1.0, scale: 0.75 },
  bocah: { headY: 0.72, hs: 0.086, sw: 0.092, hw: 0.084, girth: 0.72, scale: 0.7 },
  lansia: { headY: 0.885, hs: 0.08, sw: 0.118, hw: 0.106, girth: 0.88, scale: 0.74 },
};
/** Badan berproporsi manusia memakai muka dari wajahNyata.js. */
const NYATA = new Set(['dewasa', 'ramping', 'remaja', 'kekar', 'bocah', 'lansia']);
export const badanTua = (body) => body === 'elder' || body === 'lansia';

export function figureMetrics(body = 'medium') {
  const b = BODIES[body] || BODIES.medium;
  const neckTop = b.headY - b.hs * 0.82;
  const shoulderY = neckTop - 0.042;
  const hipY = shoulderY * (body === 'short' ? 0.5 : 0.54);
  const kneeY = hipY * 0.5;
  const waistY = hipY + (shoulderY - hipY) * 0.36;
  const armLen = (shoulderY - hipY) * (body === 'short' ? 1.06 : 1.2);
  return {
    ...b,
    nyata: NYATA.has(body),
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
    shoulderX: NYATA.has(body) ? b.sw * 0.95 : b.sw - 0.002,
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
const PATTERN_ID = { dots: 1, flowers: 2, stripes: 3, checks: 4, batik: 5, bands: 6 };

/**
 * Kain: warna dasar (atau corak), lebih gelap ke bawah (bayangan lipatan),
 * sedikit lebih terang di muka atas, belang tipis serat.
 */
function cloth(g, hex, y0, y1, { lo = 0.8, accent = null, pattern = null, seed = 0 } = {}) {
  const base = new THREE.Color(hex);
  const acc = accent && PATTERN_ID[pattern] ? new THREE.Color(accent) : null;
  const n = g.attributes.position.count;
  const pat = acc ? new Float32Array(n * 2) : null;
  const accArr = acc ? new Float32Array(n * 3) : null;
  let i = 0;
  tint(g, (x, y, z, nx, ny) => {
    _o.copy(base);
    const t = clamp((y - y0) / Math.max(1e-4, y1 - y0), 0, 1);
    const k = (lo + (1 - lo) * t) * (1 + 0.08 * ny) * (1 + 0.035 * Math.sin(x * 71 + y * 53 + z * 37 + seed));
    if (acc) {
      pat[i * 2] = PATTERN_ID[pattern];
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
  g.userData.kain = true;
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
      [B.kainL, wThigh * side],
      [B.kainR, wThigh * (1 - side)],
      [B.kainBL, wShin * side],
      [B.kainBR, wShin * (1 - side)],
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

/** Lengan/kaki: profil [jari-jari, y] dari bawah ke atas, berporos di x. */
function limb(x, rings, segs, zs = 1) {
  const pts = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const [r0, y0] = rings[i];
    const [r1, y1] = rings[i + 1];
    const n = Math.max(1, Math.round((y1 - y0) / 0.022));
    for (let k = 0; k < n; k++) pts.push([lerp(r0, r1, smoothstep(0, 1, k / n) * 0.5 + (k / n) * 0.5), lerp(y0, y1, k / n)]);
  }
  pts.push(rings[rings.length - 1]);
  const g = lathe(pts, segs);
  if (zs !== 1) g.scale(1, 1, zs);
  g.translate(x, 0, 0);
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

/** Ciri wajah tetap per orang, diturunkan dari benih dan warna sosoknya. */
function faceTraits(s) {
  let h = 2166136261;
  for (const ch of `${s.seed}|${s.skin}|${s.hair}|${s.top}|${s.body}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const pick = (k) => ((h >>> k) & 15) / 15;
  const kid = s.body === 'short';
  return {
    eye: (kid ? 1.1 : 0.94) + 0.1 * pick(0),
    gap: 0.35 + 0.045 * pick(4),
    browTilt: -0.05 + 0.24 * pick(8),
    browH: 0.27 + 0.05 * pick(12),
    browW: (kid ? 0.8 : 1) * (0.9 + 0.3 * pick(16)),
    nose: (kid ? 0.8 : 1) * (0.9 + 0.45 * pick(20)),
    smile: 0.9 + 0.35 * pick(24),
    jaw: kid ? 0.05 : 0.09 + 0.07 * pick(3),
    fringe: (h >>> 9) % 4,
    freckles: (h >>> 14) % 4 === 0,
  };
}

/** Titik di permukaan kepala: a = arah (0 depan), y relatif pusat. */
function onFace(hs, x, y, jaw, out = 0) {
  const k = 1 - jaw * smoothstep(0, -hs, y);
  const sx = x / k;
  return 0.97 * Math.sqrt(Math.max(0, hs * hs - sx * sx - (y / 0.98) * (y / 0.98))) + out;
}

function buildHead(m, s, parts) {
  if (NYATA.has(s.body)) return buildHeadNyata(m, s, parts);
  const hs = m.hs;
  const hp = [];
  const skin = s.skin;
  const f = faceTraits(s);
  const elder = s.body === 'elder';
  const put = (g, bone = B.head) => {
    hp.push(g);
    g.userData.bone = bone;
    return g;
  };
  // Kepala: rahang sedikit mengecil, pipi merona dicat halus di kulit.
  const head = new THREE.SphereGeometry(hs, 26, 18);
  head.scale(1, 0.98, 0.97);
  const hpos = head.attributes.position;
  for (let i = 0; i < hpos.count; i++) {
    hpos.setX(i, hpos.getX(i) * (1 - f.jaw * smoothstep(0, -hs, hpos.getY(i))));
  }
  const skinC = new THREE.Color(skin);
  const rosy = new THREE.Color(skin).lerp(new THREE.Color('#e2705c'), 0.62);
  const stubble = s.hairStyle === 'bald' ? new THREE.Color(skin).lerp(new THREE.Color(s.hair), 0.16) : null;
  put(
    tint(head, (x, y, z) => {
      _o.copy(skinC);
      const d = Math.hypot((Math.abs(x) - hs * 0.56) / 0.25, (y + hs * 0.3) / 0.17) / hs;
      if (z > 0) _o.lerp(rosy, 0.85 * Math.exp(-d * d * 1.5));
      if (stubble) _o.lerp(stubble, smoothstep(hs * 0.3, hs * 0.5, y - z * 0.25));
      return _o.multiplyScalar(0.9 + 0.1 * smoothstep(-hs, hs * 0.3, y));
    }),
  );
  for (const sx of [-1, 1]) {
    put(solid(ball(hs * 0.2, [sx * hs * 0.97, -hs * 0.06, -hs * 0.04], 10, [0.42, 1, 0.72]), skin, 0.95));
    put(solid(ball(hs * 0.11, [sx * hs * 1.03, -hs * 0.05, -hs * 0.01], 8, [0.34, 1, 0.7]), hexMix(skin, '#b8604e', 0.35)));
  }
  put(solid(ball(hs * 0.082 * f.nose, [0, -hs * 0.19, hs * 0.955], 10, [1, 0.82, 0.85]), hexMix(skin, '#d8705a', 0.16)));
  for (const sx of [-1, 1]) {
    const ex = sx * hs * f.gap;
    const ey = -hs * 0.03;
    const ez = onFace(hs, ex, ey, f.jaw, -hs * 0.035);
    const yaw = Math.atan2(ex, ez);
    const eye = new THREE.SphereGeometry(hs * 0.138 * f.eye, 12, 8);
    eye.scale(0.8, 1.16, 0.46);
    put(solid(place(eye, { p: [ex, ey, ez], r: [0, yaw, 0] }), '#22150f'), B.eyes);
    put(solid(ball(hs * 0.044 * f.eye, [ex - hs * 0.035, ey + hs * 0.062 * f.eye, ez + hs * 0.05], 8), '#fff6ea'), B.eyes);
    put(solid(ball(hs * 0.021 * f.eye, [ex + hs * 0.04, ey - hs * 0.055, ez + hs * 0.052], 6), '#d8c4b0'), B.eyes);
    const by = ey + hs * f.browH;
    const brow = roundedBox(hs * 0.25 * f.browW, hs * 0.05, hs * 0.05, hs * 0.024, 4, 2, 2);
    const bp = brow.attributes.position;
    for (let i = 0; i < bp.count; i++) bp.setY(i, bp.getY(i) - Math.pow(bp.getX(i) / (hs * 0.13), 2) * hs * 0.03);
    put(solid(place(brow, { p: [ex * 1.04, by, onFace(hs, ex * 1.04, by, f.jaw, 0)], r: [-0.3, yaw, -sx * f.browTilt] }), s.brow));
    if (elder) {
      // Garis senyum di sudut mata.
      for (const k of [0, 1]) {
        const lx = sx * hs * (0.6 + 0.02 * k);
        const ly = -hs * (0.03 + 0.1 * k);
        const line = roundedBox(hs * 0.12, hs * 0.018, hs * 0.02, hs * 0.008);
        put(solid(place(line, { p: [lx, ly, onFace(hs, lx, ly, f.jaw, 0)], r: [0, Math.atan2(lx, hs * 0.75), sx * (0.3 - 0.55 * k)] }), skin, 0.72));
      }
    }
    if (f.freckles && !elder) {
      for (const [fx, fy] of [[0.4, -0.2], [0.5, -0.25], [0.31, -0.27]]) {
        const x = sx * hs * fx;
        put(solid(ball(hs * 0.02, [x, hs * fy, onFace(hs, x, hs * fy, f.jaw, -hs * 0.004)], 6), hexMix(skin, '#8a4a30', 0.5)));
      }
    }
  }
  const my = -hs * 0.36;
  const smile = new THREE.TorusGeometry(hs * 0.115 * f.smile, hs * 0.023, 6, 14, Math.PI * 0.86);
  smile.rotateZ(Math.PI * 0.07);
  put(solid(place(smile, { p: [0, my, onFace(hs, 0, my - hs * 0.08, f.jaw, hs * 0.004)], r: [0.34, 0, Math.PI] }), '#6b2f27'), B.smile);
  const open = ball(hs * 0.1, [0, my - hs * 0.05, onFace(hs, 0, my - hs * 0.05, f.jaw, -hs * 0.012)], 12, [1, 1, 0.34]);
  put(solid(open, '#5a211d'), B.talk);
  put(solid(ball(hs * 0.06, [0, my - hs * 0.09, onFace(hs, 0, my - hs * 0.09, f.jaw, hs * 0.006)], 8, [1, 0.6, 0.34]), '#d0665c'), B.talk);

  if (s.beard) {
    for (const sx of [-1, 1]) {
      const x = sx * hs * 0.1;
      const y = -hs * 0.29;
      put(solid(place(ball(hs * 0.1, [0, 0, 0], 9, [1.25, 0.42, 0.5]), { p: [x, y, onFace(hs, x, y, f.jaw, hs * 0.0)], r: [0, sx * 0.12, -sx * 0.22] }), s.hair, 0.95));
    }
  }
  if (s.beard === 'janggut') {
    // Janggut mengikuti rahang, dari cambang ke dagu.
    const jaw = new THREE.SphereGeometry(hs, 30, 9, Math.PI * 0.02, Math.PI * 0.96);
    const jp = jaw.attributes.position;
    for (let j = 0; j <= 9; j++) {
      for (let i = 0; i <= 30; i++) {
        const a = -1.55 + (3.1 * i) / 30;
        const top = curve([[0, 2.27], [0.22, 2.2], [0.42, 1.98], [0.9, 1.86], [1.55, 1.5]], Math.abs(a)) + 0.02 * Math.sin(a * 31);
        const v = j / 9;
        const th = lerp(top, 2.95, v);
        const thick = 0.985 + 0.075 * smoothstep(0, 0.3, v) + 0.05 * Math.exp(-((a / 0.5) ** 2)) * smoothstep(0.1, 0.6, v);
        const y = Math.cos(th);
        const taper = 1 - f.jaw * smoothstep(0, -1, y);
        jp.setXYZ(j * 31 + i, Math.sin(a) * Math.sin(th) * hs * thick * taper, y * hs * 0.98 * thick, Math.cos(a) * Math.sin(th) * hs * 0.97 * thick);
      }
    }
    jaw.computeVertexNormals();
    put(hairPaint(jaw, s.hair));
  }

  buildHair(m, s, f, put);
  buildHeadGear(m, s, { push: (g) => put(g) });

  for (const g of hp) {
    g.translate(0, m.headY, 0);
    parts.push(rig(g, g.userData.bone, g.userData.weigh));
  }
}

function buildHeadNyata(m, s, parts) {
  const f = ciriWajah(s);
  const hp = [];
  const put = (g, bone = B.head) => {
    g.userData.bone = bone;
    hp.push(g);
  };
  pasangWajah({ m, s, f, put, tint, solid, ball, B });
  buildHair(m, s, f, put);
  buildHeadGear(m, s, { push: (g) => put(g) });
  for (const g of hp) {
    // Kepala manusia lebih sempit dari bola; rambut dan topinya ikut. Kerudung
    // yang jatuh ke bahu tetap selebar bahunya.
    if (!g.userData.weigh) g.scale(0.88, 1, 1);
    g.translate(0, m.headY, 0);
    parts.push(rig(g, g.userData.bone, g.userData.weigh));
  }
}

/** Nilai halus lewat titik-titik [sudut, nilai] (sudut naik). */
function curve(keys, a) {
  if (a <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (a <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smoothstep(keys[i - 1][0], keys[i][0], a));
  }
  return keys[keys.length - 1][1];
}

/**
 * Rambut satu cangkang: turun dari ubun-ubun sampai garis rambut `edge(a)`
 * (sudut dari puncak; a = 0 depan, ± ke kiri/kanan). Tepinya bergerigi
 * jadi helai-helai, permukaannya beralur, dan bibirnya melipat ke dalam
 * supaya tampak tebal. `hang` > 0: rambut di bawah telinga jatuh lurus.
 */
function hairShell(hs, hex, edge, { puff = 0.1, locks = 15, jag = 0.09, hang = 0, seed = 0, lean = 0 } = {}) {
  const SEG = 48;
  const RING = 8;
  const pos = [];
  const shade = [];
  const idx = [];
  for (let j = 0; j <= RING + 2; j++) {
    const lip = j > RING;
    const u = j > RING + 1 ? 0.55 : Math.min(1, j / RING);
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * TAU - Math.PI;
      // Lebar helai tidak seragam: frekuensinya digoyang pelan.
      const w = a * locks * 0.5 + 0.9 * Math.sin(a * 2 + seed) + 0.5 * Math.sin(a * 5 + seed * 1.7);
      const ridge = Math.abs(Math.sin(w + lean * u));
      const th = Math.max(0.02, (edge(a) + jag * (ridge - 0.6)) * u);
      const body = 1 + puff * (0.75 + 0.45 * Math.sin(Math.min(th, Math.PI / 2) * 1.2)) + 0.03 * (ridge - 0.5) * smoothstep(0.15, 0.8, u);
      const R = hs * (lip ? 0.95 : body - 0.045 * smoothstep(0.86, 1, u));
      const over = Math.max(0, th - Math.PI / 2);
      const flat = lerp(Math.sin(th), 1 - 0.05 * over, over > 0 ? hang : 0);
      const drop = over > 0 ? lerp(Math.cos(th), -over, hang) : Math.cos(th);
      pos.push(Math.sin(a) * flat * R, drop * (lip && over > 0 ? hs * body : R) + hs * 0.015, Math.cos(a) * flat * R * 0.99);
      shade.push(lip ? 0.6 : (0.74 + 0.3 * ridge) * (1.06 - 0.2 * u));
    }
  }
  for (let j = 0; j <= RING + 1; j++) {
    for (let i = 0; i < SEG; i++) {
      const a = j * SEG + i;
      const b = j * SEG + ((i + 1) % SEG);
      idx.push(a, a + SEG, b, b, a + SEG, b + SEG);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const base = new THREE.Color(hex);
  let k = 0;
  return tint(g, () => _o.copy(base).multiplyScalar(shade[k++]));
}

/** Untaian rambut dari titik ke titik, menipis di ujung. */
function lock(hs, hex, pts, r, flat = 0.75) {
  const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0] * hs, p[1] * hs, p[2] * hs)));
  const g = new THREE.TubeGeometry(path, 9, r * hs, 7, false);
  const p = g.attributes.position;
  const c = new THREE.Vector3();
  for (let i = 0; i <= 9; i++) {
    path.getPointAt(i / 9, c);
    const k = i === 0 ? 0.55 : Math.pow(Math.max(0, 1 - Math.pow(i / 9, 3.2)), 0.6) + 0.02;
    for (let j = 0; j <= 7; j++) {
      const n = i * 8 + j;
      p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k * flat);
    }
  }
  g.computeVertexNormals();
  const base = new THREE.Color(hex);
  return tint(g, (x, y, z) => _o.copy(base).multiplyScalar(0.86 + 0.14 * Math.sin(Math.atan2(x - pts[0][0] * hs, z - pts[0][2] * hs) * 5)));
}

// Garis poni (sudut dari puncak) sepanjang arah muka; alis ada di ~1,3.
const FRINGES = [
  [[-1, 1.17], [0, 1.08], [1, 1.17]], // rata
  [[-1, 1.24], [-0.35, 1.06], [0.45, 0.84], [1, 1.14]], // disisir ke samping
  [[-1, 1.22], [-0.5, 1.06], [0, 0.78], [0.5, 1.06], [1, 1.22]], // belah tengah
  [[-1, 1.02], [0, 0.88], [1, 1.02]], // dahi terbuka
];

// Gaya yang memakai cangkang rambut gaya lain sebagai dasar.
const LONG_STYLES = { wavy: 'long', curly: 'short', spiky: 'short', braid: 'pony-dasar' };

/** Kerudung: membingkai wajah, lalu jatuh menutup leher dan bahu. */
function buildHijab(m, s, put) {
  const hs = m.hs;
  const SEG = 36;
  const N = 11;
  const pos = [];
  const idx = [];
  const color = s.hijab || s.hair;
  const nyata = NYATA.has(s.body); // dagunya lebih rendah, mukanya lebih sempit
  const grid = (rows, close) => {
    const base = pos.length / 3 - rows * SEG;
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < SEG; i++) {
        const a = base + j * SEG + i;
        const b = base + j * SEG + ((i + 1) % SEG);
        if (close) idx.push(a, a + SEG, b, b, a + SEG, b + SEG);
        else idx.push(a, b, a + SEG, b, b + SEG, a + SEG);
      }
    }
  };
  // Kepala: cincin dari tepi wajah (melipat ke dalam) ke belakang.
  for (let j = 0; j <= N; j++) {
    const u = j / N;
    for (let i = 0; i < SEG; i++) {
      const psi = (i / SEG) * TAU;
      const open = 0.98 - 0.1 * Math.max(0, Math.sin(psi)) + 0.03 * Math.cos(psi * 2);
      const phi = lerp(open, Math.PI, Math.max(0, (j - 1) / (N - 1)));
      const R = hs * (j === 0 ? 1.0 : 1.095 + 0.02 * Math.sin(u * Math.PI) + 0.02 * smoothstep(0.35, 0, u));
      const y = Math.sin(psi) * Math.sin(phi) * R;
      pos.push(Math.cos(psi) * Math.sin(phi) * R, nyata && y < 0 ? y * 1.15 : y, Math.cos(phi) * R * 0.99);
    }
  }
  grid(N + 1, true);
  const head = new THREE.BufferGeometry();
  head.setAttribute('position', new THREE.Float32BufferAttribute(pos.splice(0), 3));
  head.setIndex(idx.splice(0));
  head.computeVertexNormals();
  put(cloth(head, color, -hs * 1.1, hs * 1.1, { lo: 0.88 }));
  // Jatuhnya kain: dari bawah pipi, menyempit di leher, lalu menutup bahu
  // dan pangkal lengan. [y, jari-jari kiri-kanan, jari-jari depan-belakang]
  const H = m.shoulderY - m.headY;
  const K = [
    ...(nyata
      ? [[-hs * 0.84, hs * 0.8, hs * 0.87], [-hs * 1.12, hs * 0.7, hs * 0.76]]
      : [[-hs * 0.66, hs * 0.89, hs * 0.87], [-hs * 0.95, hs * 0.8, hs * 0.8]]),
    [H + 0.034, m.sw * 0.66, m.sw * 0.68],
    [H + 0.028, m.sw * 0.98, m.sw * 0.84],
    [H + 0.008, m.sw + 0.036, m.sw * 0.94],
    [H - 0.045, m.sw + 0.05, m.sw * 0.97],
    [H - 0.094, m.sw + 0.05, m.sw * 0.99],
  ];
  const y0 = K[0][0];
  const y1 = K[K.length - 1][0];
  const path = new THREE.CatmullRomCurve3(K.map((q) => new THREE.Vector3(q[1], q[0], q[2])), false, 'centripetal');
  const rows = 17;
  const c = new THREE.Vector3();
  for (let j = 0; j < rows; j++) {
    const u = j / (rows - 1);
    path.getPoint(u, c);
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * TAU;
      const front = Math.cos(a);
      const fold = 1 + 0.028 * u * u * Math.sin(a * 6 + s.seed);
      const drop = u * u * u * (front > 0 ? 0.05 * front : -0.03 * front);
      pos.push(Math.sin(a) * c.x * fold, c.y - drop, Math.cos(a) * c.z * fold);
    }
  }
  grid(rows, true);
  const drape = new THREE.BufferGeometry();
  drape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  drape.setIndex(idx);
  drape.computeVertexNormals();
  drape.userData.weigh = (x, y) => {
    const w = smoothstep(m.neckTop + 0.012, m.shoulderY + 0.006, y);
    return [
      [B.head, 1 - w],
      [B.spine, w],
    ];
  };
  put(cloth(drape, color, y1, y0, { lo: 0.84, accent: s.hijabAccent, pattern: s.hijabAccent ? 'dots' : null, seed: s.seed }));
  if (s.hairPin) put(solid(ball(hs * 0.075, [hs * 0.42, -hs * 0.98, hs * 0.7], 8), s.hairPin));
}

function buildHair(m, s, f, put) {
  const hs = m.hs;
  const hc = s.hair;
  const st = LONG_STYLES[s.hairStyle] || s.hairStyle;
  if (st === 'bald') return;
  if (st === 'hijab') return buildHijab(m, s, put);
  const hooded = s.gear.includes('hood');
  const covered = hooded || s.gear.includes('caping') || s.gear.includes('brim') || s.gear.includes('beret') || s.gear.includes('cap') || s.gear.includes('peci');
  const cropped = st === 'cropped';
  const tied = st === 'bun' || st === 'pony' || st === 'twin' || st === 'pony-dasar';
  let kind = s.fringe ?? f.fringe;
  if (cropped) kind = 3;
  else if (st === 'bob') kind = kind % 3;
  const front = FRINGES[kind];
  // Sisi: cambang di depan telinga, telinga terbuka, lalu tengkuk.
  const side = st === 'bob' ? 2.06 : st === 'long' ? 1.95 : cropped ? 1.42 : 1.62;
  const ear = st === 'bob' ? 2.12 : st === 'long' ? 2.2 : 1.36;
  const back = st === 'bob' ? 2.16 : st === 'long' ? 2.95 : cropped ? 1.98 : tied ? 2.1 : 2.16;
  const edge = (a) => {
    if (Math.abs(a) <= 1) return curve(front, a);
    const end = a > 0 ? front[front.length - 1][1] : front[0][1];
    return curve([[1, end], [1.2, side], [1.36, side], [1.62, ear], [2.15, back], [Math.PI, back]], Math.abs(a));
  };
  const shell = hairShell(hs, hc, edge, {
      puff: cropped ? 0.045 : covered ? 0.05 : tied ? 0.07 : 0.1,
      locks: cropped ? 22 : 15,
      jag: cropped ? 0.05 : st === 'bob' ? 0.06 : 0.1,
      hang: st === 'bob' ? 0.82 : st === 'long' ? 0.9 : 0.12,
      seed: s.seed,
      lean: kind === 1 ? 1.1 : 0.25,
    });
  if (s.hairStyle === 'wavy') {
    // Ombak: makin ke ujung makin mengembang ke kiri-kanan.
    const wp = shell.attributes.position;
    for (let i = 0; i < wp.count; i++) {
      const y = wp.getY(i) / hs;
      const k = smoothstep(0.15, -0.9, y);
      const wave = 1 + k * (0.17 + 0.13 * Math.sin(y * 7.5 + Math.atan2(wp.getX(i), wp.getZ(i)) * 2));
      wp.setX(i, wp.getX(i) * wave);
      if (wp.getZ(i) < 0) wp.setZ(i, wp.getZ(i) * (1 + k * 0.1 * Math.sin(y * 7.5 + 1)));
    }
    shell.computeVertexNormals();
  }
  put(shell);
  if (hooded) return;
  if (s.hairStyle === 'curly') {
    // Keriting: gumpalan bola di atas cangkang, menyisakan wajah.
    const n = 44;
    for (let k = 0; k < n; k++) {
      const y = 1 - ((k + 0.5) / n) * 1.45;
      const a = k * 2.399963 + s.seed;
      const q = Math.sqrt(Math.max(0, 1 - y * y));
      const x = Math.sin(a) * q;
      const z = Math.cos(a) * q;
      if (z > 0.1 && y < 0.62 - 0.25 * Math.abs(x)) continue;
      if (covered && y > 0.3) continue;
      const g = new THREE.IcosahedronGeometry(hs * (0.27 + 0.05 * Math.sin(k * 5.1)), 1);
      g.setIndex([...Array(g.attributes.position.count).keys()]);
      g.computeVertexNormals();
      const nn = g.attributes.normal;
      const np = g.attributes.position;
      for (let i = 0; i < np.count; i++) {
        const v = Math.hypot(np.getX(i), np.getY(i), np.getZ(i)) || 1;
        nn.setXYZ(i, np.getX(i) / v, np.getY(i) / v, np.getZ(i) / v);
      }
      put(hairPaint(place(g, { p: [x * hs * 1.02, y * hs * 1.02 + hs * 0.06, z * hs * 1.0 - hs * 0.04] }), hc));
    }
  }
  if (s.hairStyle === 'spiky' && !covered) {
    for (let k = 0; k < 11; k++) {
      const a = k * 2.399963 + s.seed;
      const q = 0.62 * Math.sqrt((k + 0.4) / 11);
      const x = Math.sin(a) * q;
      const z = Math.cos(a) * q - 0.05;
      const y = Math.sqrt(1 - x * x - z * z);
      put(lock(hs, hc, [[x * 0.95, y * 0.92, z * 0.95], [x * 1.1, y * 1.12, z * 1.05 + 0.03], [x * 1.35, y * 1.3, z * 1.1 + 0.12]], 0.19, 1));
    }
  }
  if (s.hairStyle === 'braid') {
    // Satu kepang di punggung: simpul berselang kiri dan kanan.
    for (let k = 0; k < 7; k++) {
      const y = 0.05 - k * 0.235;
      const w = 0.235 - k * 0.016;
      put(hairPaint(place(ball(hs * w, [0, 0, 0], 9, [1.05, 0.78, 0.8]), { p: [hs * (k % 2 ? 0.075 : -0.075), hs * y, -hs * (1.1 + 0.05 * Math.sin(k * 0.6))], r: [0, 0, k % 2 ? 0.5 : -0.5] }), hc));
    }
    put(solid(ball(hs * 0.12, [0, -hs * 1.54, -hs * 1.08], 8, [1.2, 0.7, 1.2]), s.hairPin || '#e0566a'));
    put(lock(hs, hc, [[0, -1.56, -1.08], [0, -1.7, -1.09], [0, -1.9, -1.05]], 0.13, 1));
  }
  if ((st === 'short' || cropped) && !covered && !s.gear.includes('headband')) {
    // Beberapa helai di ubun-ubun supaya siluetnya tidak bulat sempurna.
    const n = cropped ? 0 : 3;
    for (let k = 0; k < n; k++) {
      const a = s.seed * 1.3 + k * 1.1;
      const x = Math.sin(a) * 0.2;
      const z = Math.cos(a) * 0.16 - 0.12;
      put(lock(hs, hc, [[x * 0.4, 1.02, z], [x * 1.1, 1.16, z + 0.02], [x * 2.1, 1.17, z + 0.1]], 0.12));
    }
  }
  if (st === 'bun') {
    put(hairPaint(ball(hs * 0.4, [0, hs * 0.92, -hs * 0.62], 12, [1, 0.88, 1]), hc));
    const wrap = new THREE.TorusGeometry(hs * 0.3, hs * 0.09, 6, 14);
    put(hairPaint(place(wrap, { p: [0, hs * 0.78, -hs * 0.53], r: [-0.95 + Math.PI / 2, 0, 0] }), hc));
    if (s.hairPin) {
      const pin = tube(0, hs * 0.55, -hs * 0.55, hs * 0.03, hs * 0.03, 6);
      put(solid(place(pin, { p: [0, hs * 1.0, -hs * 0.6], r: [0, 0, 1.2] }), '#8a5a34'));
      put(solid(ball(hs * 0.1, [hs * 0.52, hs * 1.2, -hs * 0.6], 8), s.hairPin));
    }
  }
  const tie = s.hairPin || '#c8423a';
  if (st === 'pony') {
    put(lock(hs, hc, [[0, 0.5, -0.95], [0, 0.42, -1.4], [0, -0.2, -1.55], [0, -0.95, -1.36]], 0.25, 0.9));
    put(solid(place(new THREE.TorusGeometry(hs * 0.17, hs * 0.06, 6, 14), { p: [0, hs * 0.5, -hs * 1.08], r: [0.1, 0, 0] }), tie));
  }
  if (st === 'twin') {
    for (const sx of [-1, 1]) {
      put(lock(hs, hc, [[sx * 0.86, 0.12, -0.5], [sx * 1.26, 0.02, -0.58], [sx * 1.36, -0.45, -0.5], [sx * 1.2, -0.95, -0.36]], 0.21, 1));
      put(solid(ball(hs * 0.13, [sx * hs * 1.06, hs * 0.1, -hs * 0.54], 8), s.hairPin || '#e0566a'));
    }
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
  if (g.includes('peci')) {
    const c = s.hatColor || '#1c1a20';
    const body = new THREE.CylinderGeometry(hs * 0.93, hs * 1.075, hs * 0.62, 26, 1, false);
    hp.push(solid(place(body, { p: [0, hs * 0.86, -hs * 0.04], r: [-0.08, 0, 0] }), c, 1.1));
  }
  if (g.includes('cap')) {
    const c = s.hatColor || '#3f6f9f';
    const dome = new THREE.SphereGeometry(hs * 1.125, 22, 9, 0, TAU, 0, Math.PI * 0.42);
    hp.push(cloth(place(dome, { p: [0, hs * 0.1, -hs * 0.03], r: [-0.1, 0, 0] }), c, 0, hs * 1.2, { lo: 0.86 }));
    const visor = new THREE.CylinderGeometry(hs * 0.74, hs * 0.78, hs * 0.05, 20, 1, false, -Math.PI / 2, Math.PI);
    visor.scale(1.06, 1, 1.05);
    hp.push(solid(place(visor, { p: [0, hs * 0.43, hs * 0.72], r: [0.16, 0, 0] }), c, 0.82));
    hp.push(solid(ball(hs * 0.07, [0, hs * 1.21, -hs * 0.13], 7), c, 0.82));
  }
  if (g.includes('headphones')) {
    const c = s.hatColor || '#2c2c34';
    const arc = new THREE.TorusGeometry(hs * 1.17, hs * 0.05, 6, 22, Math.PI);
    hp.push(solid(place(arc, { p: [0, 0, -hs * 0.03] }), c));
    for (const sx of [-1, 1]) {
      hp.push(solid(place(new THREE.CylinderGeometry(hs * 0.25, hs * 0.27, hs * 0.17, 14), { p: [sx * hs * 1.15, -hs * 0.05, -hs * 0.03], r: [0, 0, Math.PI / 2] }), s.accent || '#e0566a'));
      hp.push(solid(place(new THREE.CylinderGeometry(hs * 0.2, hs * 0.2, hs * 0.05, 14), { p: [sx * hs * 1.25, -hs * 0.05, -hs * 0.03], r: [0, 0, Math.PI / 2] }), c));
    }
  }
  if (g.includes('headband')) {
    const band = new THREE.TorusGeometry(hs * 0.995, hs * 0.07, 5, 28);
    band.scale(1.09, 0.97, 1);
    place(band, { p: [0, hs * 0.46, -hs * 0.075], r: [Math.PI / 2 + 0.1, 0, 0] });
    hp.push(solid(band, s.bandColor || '#f3efe6'));
    for (const sx of [-1, 1]) {
      const tail = roundedBox(hs * 0.16, hs * 0.5, hs * 0.04, hs * 0.02);
      hp.push(solid(place(tail, { p: [sx * hs * 0.16, hs * 0.12, -hs * 1.14], r: [0.2, 0, sx * 0.35] }), s.bandColor || '#f3efe6'));
    }
  }
  if (g.includes('hood')) {
    const hood = new THREE.SphereGeometry(hs * 1.2, 18, 12, Math.PI * 0.8, Math.PI * 1.4, 0, Math.PI * 0.72);
    place(hood, { p: [0, hs * 0.08, -hs * 0.06], r: [-0.12, 0, 0] });
    hp.push(cloth(hood, s.cloak || '#4e5468', -hs, hs * 1.2, { lo: 0.75 }));
  }
  if (g.includes('glasses')) {
    for (const sx of [-1, 1]) {
      const ring = new THREE.TorusGeometry(hs * 0.2, hs * 0.022, 6, 22);
      hp.push(solid(place(ring, { p: [sx * hs * 0.37, -hs * 0.04, hs * 0.985], r: [0, sx * 0.34, 0] }), '#3a2a20'));
      const path = [[0.56, 0, 0.93], [0.86, 0.02, 0.64], [1.02, 0.04, 0.2], [1.04, 0.05, -0.06]];
      const temple = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map((q) => new THREE.Vector3(sx * q[0] * hs, q[1] * hs, q[2] * hs))), 8, hs * 0.018, 5, false);
      hp.push(solid(temple, '#3a2a20'));
    }
    hp.push(solid(place(roundedBox(hs * 0.36, hs * 0.03, hs * 0.03, hs * 0.012), { p: [0, 0, hs * 1.045] }), '#3a2a20'));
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
  if (m.nyata) {
    // Bahu manusia: turun dari leher lewat otot pundak, pinggang lebih ramping.
    return [
      [sw * 0.74, y0],
      [sw * 0.76, m.waistY],
      [sw * 0.85, lerp(m.waistY, y1, 0.35)],
      [sw * 0.93, lerp(m.waistY, y1, 0.65)],
      [sw * 0.93, y1 - 0.05],
      [sw * 0.87, y1 - 0.024],
      [sw * 0.72, y1 - 0.004],
      [sw * 0.52, y1 + 0.011],
      [0.052, y1 + 0.024],
      [0.041, y1 + 0.032],
    ];
  }
  // Bahu landai: menyatu dengan pangkal lengan, naik halus ke leher.
  return [
    [sw * 0.76, y0],
    [sw * 0.79, m.waistY],
    [sw * 0.86, lerp(m.waistY, y1, 0.35)],
    [sw * 0.95, lerp(m.waistY, y1, 0.65)],
    [sw * 0.98, y1 - 0.034],
    [sw * 0.94, y1 - 0.013],
    [sw * 0.8, y1 + 0.004],
    [sw * 0.58, y1 + 0.017],
    [0.056, y1 + 0.026],
    [0.044, y1 + 0.03],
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
  // Kemeja: ujungnya menggantung longgar di luar celana.
  const shirt = s.outfit === 'shirt' || s.outfit === 'kebaya';
  const shell = shirt
    ? [[m.hw * 0.98, m.hipY - 0.006], [m.hw * 1.07, m.hipY - 0.01], [m.hw * 1.05, m.hipY + 0.035], [sw * 0.84, m.waistY], ...prof.slice(2)]
    : prof;
  const g = lathe(shell, 28);
  g.scale(1, 1, 0.84);
  cloth(g, s.top, shirt ? m.hipY : y0, y1, {
    lo: 0.88,
    accent: s.accent,
    pattern: s.pattern,
    seed: s.seed,
  });
  parts.push(rig(g, 0, torsoWeights(m)));

  const neck = tube(0, m.neckTop + 0.02, y1 - 0.01, 0.034, 0.041, 14);
  parts.push(rig(solid(neck, s.skin, 0.84), B.spine));
  if (shirt && !s.collar && !s.hoodie && !s.overall) {
    // Kerah lipat dan kancing.
    const rim = new THREE.TorusGeometry(0.05, 0.009, 6, 20);
    parts.push(rig(solid(place(rim, { p: [0, y1 + 0.029, 0.002], r: [Math.PI / 2 + 0.12, 0, 0] }), s.top, 1.12), B.spine));
    const bottom = m.hipY + 0.03;
    for (let k = 0; k < 4; k++) {
      const y = lerp(y1 - 0.03, bottom, k / 3.4);
      parts.push(rig(solid(ball(0.0062, [0, y, 0.84 * profileR(shell, y) + 0.001], 8, [1, 1, 0.5]), hexMix(s.top, '#fff4e0', 0.6)), 0, torsoWeights(m)));
    }
  }
  if (s.jacket) {
    // Jaket terbuka: baju dalam terlihat di celah depan, tepinya berpita.
    const jr = shell.filter(([, y]) => y < y1 + 0.01).map(([rr, y]) => new THREE.Vector2(rr + 0.0095, y));
    const gap = 0.38;
    const jk = new THREE.LatheGeometry(jr, 26, gap, TAU - gap * 2);
    jk.scale(1, 1, 0.86);
    parts.push(rig(cloth(jk, s.jacket, m.hipY, y1, { lo: 0.86 }), 0, torsoWeights(m)));
    for (const sx of [-1, 1]) {
      const edge = [];
      for (let k = 0; k <= 8; k++) {
        const q = jr[0].y + ((jr[jr.length - 1].y - 0.004 - jr[0].y) * k) / 8;
        const rr = profileR(shell, q) + 0.0105;
        edge.push(new THREE.Vector3(sx * Math.sin(gap) * rr, q, Math.cos(gap) * rr * 0.86));
      }
      parts.push(rig(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 12, 0.0052, 5, false), s.jacket, 0.8), 0, torsoWeights(m)));
    }
    const rim = new THREE.TorusGeometry(0.058, 0.0135, 7, 22);
    parts.push(rig(solid(place(rim, { p: [0, y1 + 0.02, -0.006], r: [Math.PI / 2 + 0.2, 0, 0] }), s.jacket, 0.92), B.spine));
  }
  if (s.hoodie) {
    // Tudung terlipat di tengkuk, tali, saku kanguru, karet di ujung bawah.
    const hood = new THREE.TorusGeometry(0.063, 0.024, 8, 24);
    hood.scale(1.05, 1.12, 1);
    parts.push(rig(cloth(place(hood, { p: [0, y1 + 0.018, -0.014], r: [Math.PI / 2 + 0.3, 0, 0] }), s.top, y1 - 0.02, y1 + 0.05, { lo: 0.82 }), B.spine));
    parts.push(rig(cloth(ball(0.05, [0, y1 - 0.004, -m.sw * 0.72], 12, [1.35, 0.85, 0.7]), s.top, y1 - 0.05, y1 + 0.04, { lo: 0.8 }), B.spine));
    for (const sx of [-1, 1]) {
      const yy = y1 - 0.045;
      parts.push(rig(solid(place(new THREE.CylinderGeometry(0.0032, 0.0032, 0.056, 5), { p: [sx * 0.022, yy, 0.84 * profileR(shell, yy) + 0.003], r: [0.1, 0, 0] }), hexMix(s.top, '#fff4e0', 0.75)), B.spine));
    }
    const from = shirt ? m.hipY + 0.02 : y0 + 0.01;
    const pr = [];
    for (let k = 0; k <= 4; k++) {
      const q = lerp(from, m.waistY + 0.012, k / 4);
      pr.push(new THREE.Vector2(profileR(shell, q) + 0.006, q));
    }
    const pocket = new THREE.LatheGeometry(pr, 8, -0.62, 1.24);
    pocket.scale(1, 1, 0.85);
    parts.push(rig(solid(pocket, s.top, 0.84), 0, torsoWeights(m)));
    if (shirt) {
      const hemR = m.hw * 1.07 + 0.003;
      const rib = new THREE.CylinderGeometry(hemR, hemR * 0.985, 0.02, 28, 1, true);
      rib.scale(1, 1, 0.85);
      parts.push(rig(solid(place(rib, { p: [0, m.hipY + 0.002, 0] }), s.top, 0.8), B.hips));
    }
  }
  if (s.overall) {
    // Baju kodok: dada dan dua tali di atas kaus.
    const from = m.hipY - 0.016;
    const top = lerp(m.waistY, y1, 0.62);
    const ring = (y) => new THREE.Vector2((y < m.hipY + 0.012 ? m.hw * 1.07 : profileR(shell, y)) + 0.0065, y);
    const seat = new THREE.LatheGeometry([from, m.hipY + 0.01, m.hipY + 0.035, m.waistY, m.waistY + 0.012].map(ring), 28);
    const bib = new THREE.LatheGeometry([m.waistY - 0.01, lerp(m.waistY, top, 0.5), top].map(ring), 10, -0.74, 1.48);
    for (const q of [seat, bib]) {
      q.scale(1, 1, 0.85);
      parts.push(rig(cloth(q, s.overall, from, top, { lo: 0.9 }), 0, torsoWeights(m)));
    }
    for (const sx of [-1, 1]) {
      const path = [[0.42, top - 0.01, 1], [0.46, y1 - 0.02, 0.86], [0.46, y1 + 0.022, 0.1], [0.36, y1 - 0.01, -0.82], [0.2, m.waistY + 0.03, -0.95]].map(([kx, y, kz]) => {
        const rr = profileR(prof, y) + 0.006;
        return new THREE.Vector3(sx * sw * kx, y, Math.abs(kz) < 0.2 ? 0 : Math.sign(kz) * 0.85 * Math.sqrt(Math.max(1e-6, rr * rr - (sw * kx) ** 2)));
      });
      parts.push(rig(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 20, 0.0078, 5, false), s.overall, 0.92), 0, torsoWeights(m)));
      parts.push(rig(solid(ball(0.0085, [sx * sw * 0.42, top - 0.008, path[0].z + 0.007], 8, [1, 1, 0.5]), '#e8c860'), 0, torsoWeights(m)));
    }
  }
  if (s.apron) {
    // Celemek: lembar kain sendiri di atas baju (tepinya tajam).
    const from = s.obi ? m.waistY + 0.016 : y0 + 0.001;
    const bib = [[profileR(prof, from), from], ...prof].filter(([, y]) => y >= from && y < y1 - 0.02).map(([rr, y]) => [rr + (s.collar ? 0.009 : 0.005), y]);
    const g2 = new THREE.LatheGeometry(bib.map(([rr, y]) => new THREE.Vector2(rr, y)), 6, (-3 / 28) * TAU, (6 / 28) * TAU);
    g2.scale(1, 1, 0.84);
    parts.push(rig(cloth(g2, s.apron, y0, y1, { lo: 0.92 }), 0, torsoWeights(m)));
    for (const sx of s.collar ? [] : [-1, 1]) {
      const strap = roundedBox(0.014, 0.062, 0.006, 0.003, 2, 4, 2);
      parts.push(rig(solid(place(strap, { p: [sx * sw * 0.44, y1 - 0.012, sw * 0.68], r: [-0.62, 0, sx * 0.1] }), s.apron, 0.94), B.spine));
    }
    if (!s.obi) {
      const tieR = sw * 0.8 + 0.009;
      const belt = new THREE.CylinderGeometry(tieR, tieR, 0.016, 28, 1, true);
      belt.scale(1, 1, 0.9);
      parts.push(rig(solid(place(belt, { p: [0, m.waistY, 0] }), s.apron, 0.88), B.spine));
    }
  }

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
  // Kain kebaya masuk di balik ujung atasannya.
  const top = o === 'kebaya' ? m.hipY + 0.016 : m.waistY + 0.01;
  let hem = null;
  let flare = 1.08;
  if (o === 'robe') {
    hem = m.kneeY * 0.38;
    flare = 1.12;
  } else if (o === 'kebaya') {
    // Kain panjang: ramping, sampai mata kaki.
    hem = m.kneeY * 0.3;
    flare = 0.98;
  } else if (o === 'dress') {
    hem = s.longSkirt ? m.kneeY * 0.42 : m.kneeY * 1.02;
    flare = 1.4;
  } else if (o === 'tunic' || o === 'happi') {
    hem = (m.hipY + m.kneeY) / 2 + 0.01;
    flare = 1.2;
  }
  if (o === 'dress' && !s.obi && !s.apron) {
    // Pita pinggang menutup sambungan atasan dan rok.
    const br = sw * 0.8 + 0.009;
    const sash = new THREE.CylinderGeometry(br, br * 1.01, 0.022, 28, 1, true);
    sash.scale(1, 1, 0.9);
    parts.push(rig(solid(place(sash, { p: [0, m.waistY, 0] }), hexShade(s.top, 0.72)), B.spine));
  }
  if (hem !== null) {
    // Pangkal rok sedikit di luar pinggang badan: tepinya menimpa badan,
    // tidak berimpit (berimpit = garis bergerigi).
    const rTop = o === 'kebaya' ? m.hw * 0.95 : sw * 0.8 + 0.004;
    const rHip = m.hw * (o === 'kebaya' ? 0.98 : 1.07);
    const rHem = m.hw * flare + 0.01;
    const kain = o === 'kebaya' || s.longSkirt;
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
      accent: (kain && s.skirtAccent) || s.accent,
      pattern: (kain && s.skirtPattern) || s.pattern,
      seed: s.seed + 3,
    });
    parts.push(rig(g, 0, legWeights(m)));
    if (s.apron) {
      const lap = prof.slice(1).filter(([, y]) => y > hem + 0.018 && (!s.obi || y < m.waistY - 0.004)).map(([rr, y]) => new THREE.Vector2(rr + 0.006, y));
      const g2 = new THREE.LatheGeometry(lap, 8, (-4 / 28) * TAU, (8 / 28) * TAU);
      g2.scale(1, 1, 0.88);
      parts.push(rig(cloth(g2, s.apron, hem, top, { lo: 0.86 }), 0, legWeights(m)));
    }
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
        : [
            // Celana: menyatu ke pangkal paha, atasnya tertutup ujung kemeja.
            [m.hw * 0.3, m.hipY - 0.062],
            [m.hw * 0.72, m.hipY - 0.05],
            [m.hw * 0.95, m.hipY - 0.022],
            [m.hw * 0.98, m.hipY + 0.012],
            [sw * 0.66, m.hipY + 0.05],
          ],
      18,
    );
    pel.scale(1, 1, 0.88);
    parts.push(rig(cloth(pel, s.bottom, m.hipY - 0.06, top, { lo: 0.85 }), B.hips));
  }
  // Kaki: paha + lutut ikut paha, betis + kaus kaki ikut betis.
  const bareThigh = o === 'dress' || o === 'kebaya' || s.shorts;
  const thighC = bareThigh ? s.skin : o === 'robe' ? s.skirt || s.top : s.bottom;
  const shinC = o === 'shirt' || o === 'tunic' || o === 'happi' ? (s.shorts ? s.skin : s.bottom) : s.skin;
  const sockTop = s.socks ? (o === 'robe' ? m.kneeY * 0.42 : m.kneeY * 0.62) : -1;
  for (const sx of [1, -1]) {
    const x = sx * m.hipX;
    const tb = sx > 0 ? B.thighL : B.thighR;
    const sb = sx > 0 ? B.shinL : B.shinR;
    // Satu kaki menerus: lututnya melentur halus, betis dan mata kaki
    // berbentuk. Celana panjang jatuh lurus dan menutup mata kaki.
    const trousers = shinC === s.bottom && !s.shorts && o !== 'robe' && o !== 'dress';
    const kr = m.shinR * 1.08;
    const leg = limb(
      x,
      [
        [trousers ? m.shinR * 1.02 : m.shinR * 0.66, ANKLE - 0.012],
        [trousers ? m.shinR * 1.05 : m.shinR * 0.68, ANKLE + 0.012],
        [trousers ? m.shinR * 1.03 : m.shinR * 0.98, m.kneeY * 0.62],
        [m.shinR * 1.0, m.kneeY - 0.026],
        [kr, m.kneeY],
        [kr * 1.02, m.kneeY + 0.026],
        [m.thighR * 1.0, lerp(m.kneeY, m.hipY, 0.62)],
        [m.thighR * 1.06, m.hipY - 0.012],
        [m.thighR * 0.8, m.hipY + 0.026],
        [0.0005, m.hipY + 0.04],
      ],
      14,
    );
    const cThigh = new THREE.Color(thighC);
    const cShin = new THREE.Color(shinC);
    // Gaun: celana dalaman pendek di balik rok.
    const dalam = o === 'dress' ? hexShade(s.skirt || s.top, 0.5) : null;
    const dalamY = lerp(m.kneeY, m.hipY, 0.22);
    const sock = new THREE.Color(s.socks || '#ffffff');
    const cut = s.shorts ? m.kneeY + 0.02 : m.kneeY;
    tint(leg, (px, y) => {
      if (y < sockTop) return _o.copy(sock);
      if (dalam && y > dalamY) return _o.set(dalam);
      return _o.copy(y > cut ? cThigh : cShin).multiplyScalar(0.88 + 0.12 * (y / m.hipY));
    });
    parts.push(
      rig(leg, 0, (px, y) => {
        const w = smoothstep(m.kneeY + 0.03, m.kneeY - 0.03, y);
        return [
          [tb, 1 - w],
          [sb, w],
        ];
      }),
    );
    if (s.shorts) {
      // Ujung celana pendek yang longgar.
      parts.push(rig(cloth(limb(x, [[m.thighR * 0.9, m.kneeY + 0.016], [m.thighR * 1.14, m.kneeY + 0.012], [m.thighR * 1.1, m.hipY - 0.01]], 14), s.bottom, m.kneeY, m.hipY, { lo: 0.9 }), tb));
    }
  }
}

/**
 * Tangan berjari: telapak menghadap badan, empat jari sedikit menekuk ke arah
 * telapak (telunjuk paling lurus), jempol ke depan. Titik genggam ada di telapak.
 */
function tangan(m, x, wy, sx) {
  const q = m.hs * 1.12;
  const out = [
    ball(q * 0.13, [x, wy - q * 0.03, 0], 7, [0.8, 1.3, 1]),
    ball(q * 0.225, [x, wy - q * 0.24, q * 0.01], 9, [0.5, 1.08, 0.94]),
  ];
  const jari = (dari, arah, tekuk, panjang, tebal) => {
    const titik = [];
    let a = tekuk * 0.25;
    const p = new THREE.Vector3(...dari);
    titik.push(p.clone());
    for (let k = 0; k < 3; k++) {
      p.x -= sx * Math.sin(a) * panjang * 0.34;
      p.y -= Math.cos(a) * panjang * 0.34 * arah[1];
      p.z += arah[0] * panjang * 0.34;
      titik.push(p.clone());
      a += tekuk * 0.5;
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik), 5, tebal, 6, false);
    const pos = g.attributes.position;
    const pusat = new THREE.Vector3();
    for (let i = 0; i <= 5; i++) {
      g.parameters.path.getPointAt(i / 5, pusat);
      const k = i === 5 ? 0.05 : i === 4 ? 0.82 : 1.02 - 0.04 * i;
      for (let j = 0; j <= 6; j++) {
        const n = i * 7 + j;
        pos.setXYZ(n, pusat.x + (pos.getX(n) - pusat.x) * k, pusat.y + (pos.getY(n) - pusat.y) * k, pusat.z + (pos.getZ(n) - pusat.z) * k);
      }
    }
    g.computeVertexNormals();
    return g;
  };
  [[0.135, 0.4, 0.55], [0.048, 0.45, 0.75], [-0.042, 0.42, 0.9], [-0.125, 0.34, 1.05]].forEach(([z, p, t]) =>
    out.push(jari([x, wy - q * 0.4, q * z], [z * 0.35, 1], t, q * p, q * 0.05)),
  );
  out.push(jari([x - sx * q * 0.02, wy - q * 0.16, q * 0.15], [0.55, 0.85], 0.5, q * 0.38, q * 0.06));
  return out;
}

function buildArms(m, s, parts) {
  const sleeve = s.jacket || s.sleeve || s.top;
  const longSleeve = s.longSleeve !== false;
  for (const sx of [1, -1]) {
    const x = sx * m.shoulderX;
    const ab = sx > 0 ? B.armL : B.armR;
    const fb = sx > 0 ? B.foreL : B.foreR;
    const sy = m.shoulderY;
    const ey = sy - m.upperLen;
    const wy = ey - m.foreLen;
    const hb = sx > 0 ? B.handL : B.handR;
    const bend = (px, y) => {
      const w = smoothstep(ey + 0.028, ey - 0.028, y);
      return [
        [ab, 1 - w],
        [fb, w],
      ];
    };
    const shoulder = (k) => m.nyata ? [
      [m.upperR * 1.1 * k, sy - 0.055],
      [m.upperR * 1.09 * k, sy - 0.032],
      [m.upperR * 0.97 * k, sy - 0.015],
      [m.upperR * 0.74 * k, sy - 0.003],
      [m.upperR * 0.42 * k, sy + 0.004],
      [0.0005, sy + 0.006],
    ] : [
      [m.upperR * 1.06 * k, sy - 0.05],
      [m.upperR * 1.1 * k, sy - 0.022],
      [m.upperR * 1.0 * k, sy - 0.004],
      [m.upperR * 0.8 * k, sy + 0.006],
      [m.upperR * 0.46 * k, sy + 0.012],
      [0.0005, sy + 0.014],
    ];
    // Lengan menerus dari bahu ke pergelangan; siku melentur halus.
    const armC = longSleeve ? sleeve : s.skin;
    const arm = limb(x, [[m.foreR * 0.8, wy - 0.004], [m.foreR * 0.9, wy + 0.02], [m.foreR * 1.04, ey - 0.03], [m.upperR * 0.93, ey + 0.02], ...shoulder(1)], 12);
    parts.push(rig(cloth(arm, armC, wy, sy, { lo: 0.88 }), 0, bend));
    if (!longSleeve) {
      const cap = limb(x, [[m.upperR * 0.98, ey + 0.036], [m.upperR * 1.32, ey + 0.032], ...shoulder(1.14)], 14);
      parts.push(rig(cloth(cap, sleeve, ey, sy, { lo: 0.9, accent: s.accent, pattern: s.pattern, seed: s.seed + 7 }), ab));
    } else if (s.outfit === 'robe' || s.outfit === 'happi') {
      // Lengan jubah (sode): melebar ke pergelangan dan terbuka di ujung.
      const wide = s.outfit === 'robe' ? 0.058 : 0.043;
      const end = s.outfit === 'robe' ? wy + 0.026 : lerp(wy, ey, 0.45);
      const sode = limb(x, [[wide * 0.72, end + 0.02], [wide * 0.96, end], [wide, end + 0.006], [wide * 0.86, ey + 0.01], [m.upperR * 1.2, sy - 0.05], ...shoulder(1.1).slice(1)], 16, 1.22);
      parts.push(rig(cloth(sode, sleeve, end, sy, { lo: 0.8, accent: s.accent, pattern: s.pattern, seed: s.seed + 7 }), 0, bend));
    } else {
      parts.push(rig(solid(limb(x, [[m.foreR * 0.86, wy + 0.002], [m.foreR * 1.01, wy + 0.001], [m.foreR * 1.03, wy + 0.018], [m.foreR * 0.9, wy + 0.018]], 12), s.cuff || hexShade(sleeve, 0.86)), fb));
    }
    if (m.nyata) {
      for (const g of tangan(m, x, wy, sx)) parts.push(rig(solid(g, s.skin, 0.98), hb));
      continue;
    }
    // Tangan: telapak pipih, jari menekuk ke depan, jempol di sisi depan.
    const q = m.hs;
    const hand = [
      ball(q * 0.2, [x, wy - q * 0.12, 0.003], 8, [0.66, 1.05, 0.95]),
      place(ball(q * 0.17, [0, 0, 0], 8, [0.62, 1.0, 1]), { p: [x - sx * q * 0.035, wy - q * 0.27, q * 0.035], r: [-0.3, 0, sx * 0.14] }),
      place(ball(q * 0.075, [0, 0, 0], 6, [0.95, 1.9, 0.95]), { p: [x - sx * q * 0.05, wy - q * 0.17, q * 0.2], r: [-0.5, 0, sx * 0.2] }),
    ];
    for (const g of hand) parts.push(rig(solid(g, s.skin, 0.97), hb));
  }
}

function buildFeet(m, s, parts) {
  for (const sx of [1, -1]) {
    const x = sx * m.hipX;
    const sb = sx > 0 ? B.footL : B.footR;
    if (s.feet === 'geta') {
      parts.push(rig(solid(place(roundedBox(0.064, 0.02, 0.12, 0.006), { p: [x, 0.016, 0.02] }), '#a8784a'), sb));
      for (const dz of [-0.034, 0.042]) {
        parts.push(rig(solid(place(roundedBox(0.058, 0.012, 0.016, 0.004), { p: [x, 0.004, dz] }), '#7c5532'), sb));
      }
      parts.push(rig(solid(place(roundedBox(0.054, 0.036, 0.1, 0.016), { p: [x, 0.044, 0.016] }), s.socks || '#f5f1e8'), sb));
      parts.push(rig(solid(ball(0.011, [x, 0.06, 0.062], 6), s.strap || '#c03a32'), sb));
    } else {
      // Sepatu: tumit dan ujung kaki membulat, lidah naik ke mata kaki.
      const toe = ball(0.036, [x, 0.021, 0.05], 10, [0.98, 0.74, 1.05]);
      const heel = ball(0.033, [x, 0.026, -0.008], 9, [0.94, 1, 1.05]);
      const bridge = ball(0.031, [x, 0.03, 0.022], 9, [0.96, 0.86, 1.25]);
      for (const g of [toe, heel, bridge]) {
        const pp = g.attributes.position;
        for (let i = 0; i < pp.count; i++) pp.setY(i, Math.max(0.006, pp.getY(i)));
        parts.push(rig(solid(g, s.shoes), sb));
      }
      parts.push(rig(solid(place(roundedBox(0.068, 0.012, 0.126, 0.006), { p: [x, 0.006, 0.024] }), s.sole || '#e8dcc8', 0.9), sb));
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
  if (g.includes('sling') || g.includes('camera')) {
    // Tas selempang di pinggul kiri, atau kamera di dada.
    const cam = g.includes('camera');
    const c = cam ? '#2c2622' : s.bag || '#b8743f';
    const zF = sw * 0.84 + 0.013;
    const strap = cam
      ? [[-0.05, H + 0.026, 0], [-0.052, H - 0.03, zF * 0.9], [0, lerp(H, m.waistY, 0.52), zF + 0.006], [0.052, H - 0.03, zF * 0.9], [0.05, H + 0.026, 0], [0, H + 0.03, -0.052]]
      : [[-sw * 0.5, H + 0.02, 0], [-sw * 0.36, H - 0.035, zF * 0.94], [sw * 0.3, m.waistY + 0.03, zF * 0.98], [m.hw * 1.02 + 0.014, m.hipY + 0.04, 0.02], [sw * 0.3, m.waistY + 0.03, -zF * 0.98], [-sw * 0.36, H - 0.035, -zF * 0.94]];
    const band = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strap.map((p) => new THREE.Vector3(...p)), true), 40, 0.0055, 5, true);
    parts.push(rig(solid(band, c, 0.75), 0, torsoWeights(m)));
    if (cam) {
      const y = lerp(H, m.waistY, 0.6);
      parts.push(rig(solid(place(roundedBox(0.074, 0.046, 0.026, 0.008), { p: [0, y, zF + 0.016] }), c), B.spine));
      parts.push(rig(solid(place(new THREE.CylinderGeometry(0.018, 0.02, 0.024, 14), { p: [0, y - 0.001, zF + 0.038], r: [Math.PI / 2, 0, 0] }), '#4a443e'), B.spine));
      parts.push(rig(solid(place(new THREE.CircleGeometry(0.0135, 14), { p: [0, y - 0.001, zF + 0.0506] }), '#7fa8c8'), B.spine));
    } else {
      parts.push(rig(cloth(place(roundedBox(0.03, 0.082, 0.105, 0.014), { p: [m.hw * 1.04 + 0.022, m.hipY + 0.012, 0.018] }), c, m.hipY - 0.03, m.hipY + 0.05, { lo: 0.85 }), B.hips));
      parts.push(rig(solid(place(roundedBox(0.012, 0.044, 0.107, 0.005), { p: [m.hw * 1.04 + 0.034, m.hipY + 0.034, 0.018] }), c, 0.8), B.hips));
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
  if (g.includes('stick')) {
    // Tongkat cahaya: batangnya meneruskan lengan bawah, condong ke depan.
    const [hx, hy] = handAt(-1);
    const c = s.stick || '#ff7ab0';
    const q = { p: [hx, hy, 0.012], r: [Math.PI - 0.5, 0, 0] };
    const bits = [
      solid(new THREE.CylinderGeometry(0.0135, 0.012, 0.066, 9), '#34343e'),
      solid(new THREE.CylinderGeometry(0.0115, 0.0115, 0.13, 9).translate(0, 0.098, 0), c, 1.7),
      solid(new THREE.SphereGeometry(0.0115, 9, 6).translate(0, 0.163, 0), c, 1.7),
    ];
    bits.forEach((g2, k) => {
      if (k) {
        // aPat 9 = menyala sendiri (lihat shader), terang juga saat malam.
        const n = g2.attributes.position.count;
        g2.setAttribute('aPat', new THREE.BufferAttribute(new Float32Array(n * 2).fill(9), 2));
      }
      parts.push(rig(place(g2, q), holdBone(-1)));
    });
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
  outfit: 'tunic', // robe | dress | tunic | happi | shirt | kebaya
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
  jacket: null, // warna jaket terbuka di atas baju
  hoodie: false,
  overall: null, // warna baju kodok
  longSkirt: false,
  skirtAccent: null,
  skirtPattern: null,
  beard: null, // kumis | janggut
  hijab: null, // warna kerudung (hairStyle 'hijab')
  hijabAccent: null,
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
  // Kulit terang tampak kelabu di tempat teduh: rona hangat untuk muka dan tangan.
  if (NYATA.has(s.body)) s.skin = hexMix(s.skin, '#dc8250', 0.24);
  const m = figureMetrics(s.body);
  const parts = [];
  buildHead(m, s, parts);
  buildTorso(m, s, parts);
  buildLower(m, s, parts);
  buildArms(m, s, parts);
  buildFeet(m, s, parts);
  buildGear(m, s, parts);
  parts.forEach(ensurePatternAttrs);
  // Pecahan 0,25 di jenis corak = kain yang berlipat (figLipat); corak dibaca dibulatkan.
  if (m.nyata) for (const g of parts) if (g.userData.kain) for (let i = 0, a = g.attributes.aPat; i < a.count; i++) a.setX(i, a.getX(i) + 0.25);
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
float figH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.103, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float figN( vec3 p ) {
	vec3 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( figH( i ), figH( i + vec3( 1, 0, 0 ) ), f.x ), mix( figH( i + vec3( 0, 1, 0 ) ), figH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
		mix( mix( figH( i + vec3( 0, 0, 1 ) ), figH( i + vec3( 1, 0, 1 ) ), f.x ), mix( figH( i + vec3( 0, 1, 1 ) ), figH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
// Lipatan kain di pose ikat, 0 (lekuk) .. 1: gelombang jatuh tegak dan kerut miring, hanya di sebagian tempat.
float figLipat( vec3 p ) {
	vec3 q = p + 20.0;
	float n = figN( q * 9.0 );
	float tegak = sin( ( p.x + p.z * 0.9 ) * 78.0 + n * 7.0 );
	float miring = sin( p.y * 92.0 + abs( p.x ) * 60.0 + n * 8.0 );
	float m1 = smoothstep( 0.4, 0.8, figN( vec3( q.x * 11.0, q.y * 5.0, q.z * 11.0 ) + 7.0 ) );
	float m2 = smoothstep( 0.48, 0.82, figN( q * 11.0 + 31.0 ) );
	return 0.5 + 0.3 * tegak * m1 + 0.36 * miring * m2;
}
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
	if ( type > 5.5 ) {
		// 6 garis melintang (kaus belang).
		float v = p.y * 19.0 + seed * 0.3;
		float g = fract( v ) - 0.5;
		float w = clamp( fwidth( v ) * 0.75, 1e-4, 0.4 );
		return smoothstep( -w, w, 0.2 - abs( g ) );
	}
	if ( type > 4.5 ) {
		// 5 batik kawung: empat kelopak lonjong bersilang, titik di sela.
		vec2 uv = vec2( a * 13.0, p.y * 19.0 + seed * 0.3 );
		vec2 q = fract( uv ) - 0.5;
		vec2 d1 = vec2( q.x + q.y, q.x - q.y ) * 0.7071;
		vec2 c = abs( d1 ) - vec2( 0.3, 0.0 );
		vec2 e = abs( d1 ) - vec2( 0.0, 0.3 );
		float r = min( length( c * vec2( 0.62, 1.35 ) ), length( e * vec2( 1.35, 0.62 ) ) );
		float dot_ = length( q );
		float w = clamp( max( figDa( a ) * 13.0, fwidth( uv.y ) ) * 0.75, 1e-4, 0.4 );
		return max( smoothstep( -w, w, 0.14 - r ), smoothstep( -w, w, 0.055 - dot_ ) ) * ( 1.0 - smoothstep( 0.25, 0.7, w ) * 0.5 );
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
      '#include <color_fragment>\nif ( vFigPat.x > 0.5 && vFigPat.x < 8.5 ) diffuseColor.rgb = mix( diffuseColor.rgb, vFigAcc, figPattern( vFigRest, floor( vFigPat.x + 0.5 ), vFigPat.y ) );',
    )
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      if ( fract( vFigPat.x ) > 0.15 && vFigPat.x < 8.5 ) {
        // Lipatan memudar saat lebih halus dari beberapa piksel.
        float dekat = 1.0 - smoothstep( 0.004, 0.014, length( fwidth( vFigRest ) ) );
        if ( dekat > 0.01 ) {
          float li = figLipat( vFigRest );
          diffuseColor.rgb *= 1.0 - dekat * 0.16 * smoothstep( 0.5, 0.15, li );
          vec3 dx = dFdx( -vViewPosition ), dy = dFdy( -vViewPosition );
          vec3 r1 = cross( dy, normal ), r2 = cross( normal, dx );
          float det = dot( dx, r1 ) * faceDirection;
          vec3 lereng = sign( det ) * ( dFdx( li ) * r1 + dFdy( li ) * r2 ) * 0.0042;
          normal = normalize( abs( det ) * normal - lereng * dekat );
        }
      }`,
    )
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif ( vFigPat.x > 8.5 ) totalEmissiveRadiance += diffuseColor.rgb * 0.75;');
}
const figureProgramKey = () => 'town-figure-4';

/**
 * Bahan sosok: warna verteks + corak kain per piksel, tanpa noise look
 * kota (lihat kepala berkas). Semua sosok berbagi satu program shader.
 */
export function figureMaterial(opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    metalness: 0,
    // Kain satu lapis (rok, lengan jubah, tudung) punya sisi dalam;
    // bayangannya tetap dari muka belakang supaya tidak berbintik.
    side: THREE.DoubleSide,
    shadowSide: THREE.BackSide,
    ...opts,
  });
  mat.defines = { ...(mat.defines || {}), TOWN_LOOK_OFF: '' };
  mat.onBeforeCompile = figureOnBeforeCompile;
  mat.customProgramCacheKey = figureProgramKey;
  return mat;
}

const noRaycast = () => {};

/**
 * Tulang kain dihitung dari paha dan betis tiap kali matriksnya diperbarui.
 * Paha tegak: persis ikut kaki. Paha mendatar (duduk): ditipiskan ke tebal
 * paha dan sedikit naik, supaya kain rebah di pangkuan dan tidak menembus
 * dudukan.
 */
const _kain = new THREE.Matrix4();
const _bawah = new THREE.Vector3();
const KEMBANG = { dress: 1.4, robe: 1.12, kebaya: 0.98, tunic: 1.2, happi: 1.2 };
function jatuhkanKain(bones, m, s) {
  const tebal = (m.hw * (KEMBANG[s.outfit] || 1.1) + 0.01) * 0.88;
  const tipis = Math.min(1, (m.thighR * (s.outfit === 'robe' ? 1.5 : 1.32)) / tebal);
  const ramping = s.outfit === 'dress' ? 0.2 : 0.06;
  const pasang = (kain, thigh, shin) => {
    kain.updateMatrix = function updateMatrix() {
      thigh.updateMatrix();
      this.matrix.copy(thigh.matrix);
      _bawah.set(0, -1, 0).applyQuaternion(thigh.quaternion);
      const k = smoothstep(0.35, 1.25, Math.acos(Math.min(1, Math.max(-1, -_bawah.y))));
      if (shin) {
        shin.updateMatrix();
        this.matrix.multiply(shin.matrix);
      }
      if (k > 0) {
        this.matrix.multiply(_kain.makeScale(1 - ramping * k, 1, 1 - (1 - tipis) * k));
        if (!shin) this.matrix.multiply(_kain.makeTranslation(0, 0, (0.012 * k) / tipis));
      }
      this.matrixWorldNeedsUpdate = true;
    };
  };
  pasang(bones[B.kainL], bones[B.thighL], null);
  pasang(bones[B.kainR], bones[B.thighR], null);
  pasang(bones[B.kainBL], bones[B.thighL], bones[B.shinL]);
  pasang(bones[B.kainBR], bones[B.thighR], bones[B.shinR]);
}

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
    [0, m.headY - m.hs * 0.03 - m.neckTop, 0],
    [0, m.headY + m.hs * (NYATA.has(s.body) ? MULUT_Y : -0.4) - m.neckTop, 0],
    [0, m.headY + m.hs * (NYATA.has(s.body) ? MULUT_Y : -0.41) - m.neckTop, 0],
    [0, -(m.kneeY - ANKLE), 0],
    [0, -(m.kneeY - ANKLE), 0],
    [m.hipX, 0, 0],
    [-m.hipX, 0, 0],
    [m.hipX, m.kneeY - m.hipY, 0],
    [-m.hipX, m.kneeY - m.hipY, 0],
  ];
  for (let i = 0; i < BONE_NAMES.length; i++) {
    const b = new THREE.Bone();
    b.name = BONE_NAMES[i];
    b.position.fromArray(pos[i]);
    if (PARENT[i] >= 0) bones[PARENT[i]].add(b);
    bones.push(b);
  }
  jatuhkanKain(bones, m, s);
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.add(bones[0]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones), mesh.matrixWorld);
  bones[B.talk].scale.setScalar(0.001);
  // Bola batas longgar (pose duduk / tangan di atas kepala).
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, m.headY * 0.55, 0), m.headY * 0.8 + 0.12);
  mesh.raycast = noRaycast;
  mesh.userData.figure = true;
  return { mesh, bones, m, s };
}

export function disposeFigure(fig) {
  fig.mesh.skeleton?.dispose();
}
