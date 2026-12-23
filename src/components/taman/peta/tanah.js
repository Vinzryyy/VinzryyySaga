/**
 * Bentuk daratan Peta Kota: satu teluk, bukan pulau-pulau berundak.
 *
 *   - Pulau kota: dataran lama (r ≈ 17,6) tetap rata, lalu lereng landai ke
 *     pantai. Tiga semenanjung (utara, timur laut, timur) memberi garis pantai
 *     berlekuk, hutan, dan bukit kecil.
 *   - Bulan sabit: empat pulau bab (Tunas, Sorot, Langit, Mimpi) menyatu di
 *     satu daratan. Dataran lamanya tetap persis di y = 0, jadi bangunan, rel
 *     dan penanda tidak bergeser; di bawah jembatan rel ada lembah kecil.
 *   - Jembatan merah kota → Mimpi dan dermaga.
 *
 * Pulau Bandung punya tanah sendiri (linimasa/bandung.js).
 *
 * Modul murni tanpa impor dari linimasa/layout: layout yang memanggil sabitY()
 * dengan jarak ke dataran lamanya, supaya tidak ada impor melingkar. Dipakai
 * geometri, air, rumput dan mode jalan kaki, jadi semuanya selalu cocok.
 */
const DEG = Math.PI / 180;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const sm = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const polar = (th, r) => ({ x: Math.cos(th * DEG) * r, z: Math.sin(th * DEG) * r });
/** Gabungan halus dua jarak bertanda. */
const smin = (a, b, k) => {
  const h = clamp01(0.5 + (0.5 * (b - a)) / k);
  return b + (a - b) * h - k * h * (1 - h);
};
// Gelombang lebar (±1) dan rapat (±1): lekuk pantai dan gundukan kecil.
const n1 = (x, z) => 0.6 * Math.sin(x * 0.37 + 1.1 + Math.sin(z * 0.29) * 1.3) * Math.cos(z * 0.41 - 0.7) + 0.4 * Math.sin(x * 0.23 - z * 0.52 + 2.4);
const n2 = (x, z) => 0.6 * Math.sin(x * 0.93 + z * 0.71 + 0.4) * Math.cos(z * 1.17 - x * 0.38) + 0.4 * Math.sin(x * 1.51 - z * 1.07 + 1.9);

export const ISLAND_R = 17.6;
export const WATER_Y = -1.7;
/** Tanah lebih rendah dari ini tertutup air sepenuhnya dan tidak digambar. */
export const SEABED_Y = -2.6;

// ------------------------------------------------------------ garis pantai kota

// Jumlah sinus berfase tetap mengelilingi pulau.
const COAST_A = [0.32, 0.22, 0.14, 0.08];
const COAST_F = [3, 5, 9, 14];
const COAST_P = [
  [0.7, 2.1, 4.0, 1.3], // tepi dataran
  [2.9, 0.4, 5.2, 3.6], // lebar lereng
  [4.4, 1.8, 0.9, 5.9], // lebar pantai
];
const COAST_SUM = COAST_A.reduce((s, v) => s + v, 0);
function coastU(th, k) {
  let s = 0;
  for (let i = 0; i < 4; i++) s += COAST_A[i] * Math.sin(COAST_F[i] * th + COAST_P[k][i]);
  return clamp01((s / COAST_SUM + 1) * 0.5);
}
export const edgeR = (th) => ISLAND_R + 0.45 * coastU(th, 0);
const shoreW = (th) => 1.5 + 1.1 * coastU(th, 1) + 0.9 + 1.0 * coastU(th, 2) + 0.58;

// ------------------------------------------------------------ profil & bukit

/** Turun dari dataran (u = 0) ke garis air (u = 1), lalu dasar laut. */
function drop(u, w) {
  if (u <= 0) return 0;
  if (u <= 1) return -1.45 * sm(0, 0.66, u) - 0.25 * sm(0.5, 1, u);
  return -1.7 - (u - 1) * w * 0.42;
}

const HILLS = [
  // [arah, jarak, tinggi, jari-jari]
  { city: true, th: -48, r: 24.8, h: 3.2, q: 6.2 }, // bukit pandang
  { city: true, th: -68, r: 24, h: 1.6, q: 4.4 },
  { city: true, th: -122, r: 24, h: 1.2, q: 4 },
  { th: 125, r: 38.4, h: 1.5, q: 4 }, // punggung bukit di belakang panggung Sorot
  { th: 150.5, r: 39.6, h: 2.8, q: 4.8 }, // tanjung Langit
  { th: 143.5, r: 38.4, h: 1.3, q: 3.4 },
].map((H) => ({ ...H, ...polar(H.th, H.r) }));

function hills(x, z, city) {
  let y = 0;
  for (const H of HILLS) {
    if (!!H.city !== city) continue;
    const d = Math.hypot(x - H.x, z - H.z);
    if (d < H.q * 1.4) y += H.h * (1 - sm(0.12, 1, (d / H.q) * (1 + 0.22 * n2(x, z))));
  }
  return y;
}

// Pantai berbatu: lerengnya pendek dan curam.
const CLIFFS = [
  { th: 151, r: 43.5, q: 6 },
  { th: -48, r: 30, q: 6 },
].map((C) => ({ ...C, ...polar(C.th, C.r) }));
function cliff(x, z) {
  let k = 0;
  for (const C of CLIFFS) k = Math.max(k, 1 - sm(C.q * 0.55, C.q, Math.hypot(x - C.x, z - C.z)));
  return k;
}

// ------------------------------------------------------------ jembatan & dermaga

/** Jembatan merah: kota (barat) → Pulau Mimpi, melengkung di atas selat. */
export const JEMBATAN = (() => {
  const a = { x: -19.7, z: 4.4 };
  const b = { x: -26.1, z: 5.15 };
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  return { a, b, len, ux: (b.x - a.x) / len, uz: (b.z - a.z) / len, half: 0.7, arch: 0.72, y: 0.03 };
})();
export const jembatanY = (s) => JEMBATAN.y + JEMBATAN.arch * 4 * (s / JEMBATAN.len) * (1 - s / JEMBATAN.len);

const PIER_TH = -148;
const PIER_Y = -1.28;

/** Jarak bertanda ke dataran kota (termasuk semenanjung) dan ke dataran lama. */
const LOBES = [
  { th: -48, r: 21.5, q: 8.2 },
  { th: -68, r: 22, q: 5.5 },
  { th: -122, r: 21, q: 6 },
  { th: 8, r: 21, q: 4.4 },
].map((L) => ({ ...L, ...polar(L.th, L.r) }));
// Tumpuan jembatan merah: dataran menjorok supaya jalannya tidak turun dulu.
const LANDING = { x: -18.3, z: 4.25, q: 1.75 };

/** Tinggi tanah pulau kota di (x, z), tanpa dek dan peron. */
export function cityY(x, z) {
  const r = Math.hypot(x, z);
  if (r <= ISLAND_R) return 0;
  if (r > 42) return SEABED_Y - 1;
  const th = Math.atan2(z, x);
  const d0 = r - edgeR(th);
  const land = Math.hypot(x - LANDING.x, z - LANDING.z) - LANDING.q;
  const dOld = Math.min(d0, land);
  if (dOld <= 0) return 0;
  let d = smin(d0, land, 0.5);
  const wob = 1 + 0.2 * n1(x, z) + 0.06 * n2(x, z);
  for (const L of LOBES) d = smin(d, Math.hypot(x - L.x, z - L.z) - L.q * wob, 1.6);
  const c = cliff(x, z);
  // Di bawah jembatan merah lerengnya lebih pendek, supaya selatnya cukup lebar.
  const j = 1 - sm(0.8, 3.6, land);
  const w = (shoreW(th) * (1 - c) + 2.1 * c) * (1 - j) + 1.75 * j;
  const top = (-0.3 + 0.1 * n2(x, z)) * sm(0, 2.6, dOld);
  return Math.min(0, top) + hills(x, z, true) * sm(0.2, 3, dOld) * (1 - sm(0.2, 1.3, d / w)) + drop(d / w, w);
}

// ------------------------------------------------------------ bulan sabit

const TH = [97, 100, 112, 124, 136, 148, 154, 162, 171, 178];
const INNER = [33, 29, 30.2, 28.5, 30.4, 28.5, 29.4, 30.0, 27.5, 31];
const OUTER = [34, 37.6, 36.6, 40.0, 37, 42.4, 42.4, 36.5, 38.3, 33.5];
function lerpTh(th, A) {
  if (th <= TH[0]) return A[0];
  for (let i = 1; i < TH.length; i++) if (th <= TH[i]) return A[i - 1] + ((A[i] - A[i - 1]) * sm(TH[i - 1], TH[i], th));
  return A[A.length - 1];
}
/**
 * Panggung Terakhir (linimasa/konser.js): tanjung utara Pulau Mimpi, lurus di
 * depan ujung rel dan membelakangi laut. r: tanah diratakan untuk panggung dan
 * penonton; q: jari-jari tanjungnya.
 */
export const PANGGUNG = { x: -31.7, z: -6.6, rotY: 0.2, r: 4.6, q: 5.5 };

/** Lembah di bawah jembatan rel antar-bab. */
const NECKS = [112, 136, 160];

/**
 * Tinggi tanah bulan sabit di (x, z). dOld: jarak bertanda ke dataran pulau
 * bab lama; hillOld: bukit lama (Panggung Bukit). null = laut.
 */
export function sabitY(x, z, dOld, hillOld = 0) {
  if (dOld <= 0) return hillOld;
  if (dOld > 14) return null;
  const R = Math.hypot(x, z);
  let th = Math.atan2(z, x) / DEG;
  if (th < 0) th += 360;
  let d = dOld;
  if (th > 88 && th < 188) {
    const e = 0.9 * n1(x, z);
    const dc = Math.max(lerpTh(th, INNER) + e - R, R - lerpTh(th, OUTER) - e * 0.9, (97 - th) * R * DEG, (th - 178) * R * DEG);
    d = smin(dOld, dc, 1.2);
  }
  const dp = Math.hypot(x - PANGGUNG.x, z - PANGGUNG.z);
  d = smin(d, dp - PANGGUNG.q * (1 + 0.08 * n1(x, z)), 1.6);
  const inner = 1 - sm(27.5, 31, R);
  const c = Math.max(cliff(x, z), 0);
  const w = (4.7 + 1.2 * n1(x, z)) * (1 - inner) * (1 - c) + 2.3 * inner * (1 - c) + 2.1 * c;
  const k = sm(0, 1.6, dOld);
  let neck = 0;
  for (const t of NECKS) neck += Math.exp(-(((th - t) / 2.5) ** 2));
  let y = Math.min(0, (-0.12 + 0.09 * n2(x, z) - 0.62 * neck) * k) + drop(d / w, w);
  y += hills(x, z, false) * sm(0.2, 3, dOld) * (1 - sm(0.2, 1.3, d / w));
  y *= sm(PANGGUNG.r, PANGGUNG.r + 2, dp);
  // Selat di antara kota dan bulan sabit selalu berair.
  if (R < 27) {
    const s = R - edgeR(Math.atan2(z, x)) - shoreW(Math.atan2(z, x));
    y = Math.min(y, -2.5 + 2.5 * sm(0.7, 2.6, s));
  }
  return y < SEABED_Y ? null : y;
}

// ------------------------------------------------------------ dermaga

/** Dermaga di teluk barat laut: badan lurus dan ujung melintang. */
export const DERMAGA = (() => {
  const u = polar(PIER_TH, 1);
  let r0 = ISLAND_R;
  while (cityY(u.x * r0, u.z * r0) > PIER_Y - 0.02 && r0 < 30) r0 += 0.05;
  r0 -= 0.25;
  const r1 = r0 + 7.6;
  return { ux: u.x, uz: u.z, r0, r1, y: PIER_Y, half: 0.6, head: 1.9, headLen: 1.3 };
})();

/** Lantai kayu (jembatan merah, dermaga) di (x, z), atau null. */
export function dekY(x, z, pad = 0) {
  const J = JEMBATAN;
  const jx = x - J.a.x;
  const jz = z - J.a.z;
  const s = jx * J.ux + jz * J.uz;
  if (s >= -0.1 && s <= J.len + 0.1 && Math.abs(jx * J.uz - jz * J.ux) <= J.half + pad) return jembatanY(Math.min(J.len, Math.max(0, s)));
  const D = DERMAGA;
  const r = x * D.ux + z * D.uz;
  const side = Math.abs(x * D.uz - z * D.ux);
  if (r >= D.r0 && r <= D.r1 + pad && side <= (r > D.r1 - D.headLen ? D.head : D.half) + pad) return D.y;
  return null;
}

// ------------------------------------------------------------ jalan tanah

function curve(P) {
  const q = [P[0], ...P, P[P.length - 1]];
  const out = [];
  const f = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 1; i < q.length - 2; i++) {
    const n = Math.max(2, Math.ceil(Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) / 0.3));
    for (let k = 0; k < n; k++) out.push([0, 1].map((a) => f(q[i - 1][a], q[i][a], q[i + 1][a], q[i + 2][a], k / n)));
  }
  out.push(P[P.length - 1]);
  return out;
}
const P = (th, r) => {
  const p = polar(th, r);
  return [p.x, p.z];
};
/** Jalan baru: titik-titik berjarak ±0,3 dan setengah lebarnya. */
export const JALUR = [
  { id: 'jembatan', half: 0.55, pts: curve([[-10.4, 3.3], [-14, 4.5], [JEMBATAN.a.x, JEMBATAN.a.z]]) },
  { id: 'dermaga', half: 0.48, pts: curve([[-9.2, -6.6], [-12.4, -8.4], P(PIER_TH, DERMAGA.r0 + 0.1)]) },
  { id: 'bukit', half: 0.42, pts: curve([[7.4, -10.2], P(-52, 17), P(-59, 19.6), P(-58, 23), P(-48.5, 24.6)]) },
  { id: 'sabit', half: 0.42, pts: curve([P(99.5, 36.5), P(104, 36.5), P(110, 35.5), P(114, 34.6), P(119, 36.8), P(127, 37.4), P(135, 35.4), P(141, 37.2), P(148.5, 38.3), P(155, 36.8), P(162, 34.4)]) },
  // Dari jembatan merah dan dari teras Senja, bertemu di depan Panggung Terakhir.
  { id: 'akhir', half: 0.42, pts: curve([[-33.71, 0.61], [-34.2, -0.2], [-34.1, -1.2], [-33, -2.2], [-31.4, -2.8], [-29.6, -2.2], [-27.9, -0.6], [-26.9, 1.4], [-26.4, 3.4], [-26.7, 5.2]]) },
  // Jalan Tur: mengitari pulau utama, dari ujung jembatan merah dan kembali ke sana.
  {
    id: 'tur',
    half: 0.4,
    pts: curve([
      [-14.6, 4.7], [-14.3, 6.6], [-12.6, 8.2], [-10.5, 8.7], [-8.4, 8.5], [-6.3, 8.4], [-4.2, 9.25], [-2.1, 9.9], [0, 11.1], [2.1, 11.05], [4.1, 11.6], [5.5, 10.5],
      [6.7, 9.45], [8.7, 9.5], [10.8, 9.1], [12.7, 7.2], [14.2, 5.1], [14.9, 3], [15.2, 0.9], [15.15, -1.2], [14.6, -3.3], [13.65, -5.4], [13.2, -7.5], [12.2, -9.4],
      [10.2, -11.3], [8.1, -12.9], [6, -13.7], [3.9, -13.9], [1.8, -14.8], [-0.3, -15.2], [-2.4, -15], [-4.4, -14.3], [-6.4, -13], [-8.5, -12.1], [-10.4, -10.9],
      [-11.4, -9.2], [-12.9, -7.8], [-14.8, -6.5], [-16, -5], [-16.8, -3.4], [-17, -1.8], [-16.7, -0.1], [-15.9, 1.6], [-15.1, 3.2], [-14.6, 4.6],
    ]),
  },
];
export function jalurDist(x, z) {
  let best = Infinity;
  for (const { pts } of JALUR)
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const dx = pts[i + 1][0] - ax;
      const dz = pts[i + 1][1] - az;
      const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) best = d;
    }
  return best;
}
