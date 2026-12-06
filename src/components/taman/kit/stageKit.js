/**
 * Panggung Terbuka untuk tinggi mata (Peta, keadaan pulih). Dulu: papan
 * latar kotak, kotak oranye sebagai panggung, tiang dengan kerucut, dan
 * kotak-kotak batu sebagai kursi.
 *
 * Sekarang dibangun sesuai deskripsinya sendiri ("satu spotlight, satu
 * panggung, tirai utuh, papan stage di-polish, audience sengaja kosong"):
 * - pelataran batu melingkar (cincin batu tempel, nat gelap, batu tepi);
 * - panggung papan jati yang dipoles di atas kaki batu kali, tiga anak
 *   tangga kayu di depan;
 * - rangka proscenium: empat tiang, balok, atap pelana genteng dengan
 *   tympanum krem dan jendela bundar yang menyala di malam hari;
 * - tirai beludru merah yang dibuka dan diikat tali emas, valans
 *   bergelombang dengan rumbai emas di atasnya;
 * - latar lukis (CanvasTexture, digambar di PanggungStage.jsx) dalam
 *   bingkai kayu, sayap kisi di kedua sisi belakang;
 * - enam lampu kaki di bibir panggung, dua lentera di sudut atap;
 * - dua baris bangku papan melengkung di atas balok batu, kosong, dengan
 *   lorong di tengah; di ujung lorong satu menara spotlight besi.
 * - taiko di panggung saat puncak festival (geometri terpisah).
 *
 * Bingkai lokal sama dengan grup PetaPanggung: +z = panggung (keluar
 * dari pusat kota), -z = penonton (ke arah pohon), y = 0 tanah.
 */
import * as THREE from 'three';
import { blobGeometry, merge, place, roundedBox } from './geometry';
import { C, Tris, box, gableRoof, hash2, plank, stonePlinth } from './houseKit';
import { mixHex, paint, paintBy } from './paint';
import { smoothstep } from './rng';

const KEEP = ['position', 'normal', 'color'];
const TAU = Math.PI * 2;

export const STAGE = {
  plazaR: 2.02,
  paveY: 0.055,
  deckY: 0.36,
  stX: 1.25,
  stZ0: 0.35,
  stZ1: 1.5,
  postX: 1.13,
  postZF: 0.44,
  postZB: 1.42,
  eaveY: 1.66,
  pitch: 0.5,
  // Latar lukis (dilihat dari penonton, menghadap -z).
  backdrop: { x: 0, y: 0.975, z: 1.37, w: 2.12, h: 1.13 },
  // Spotlight di menara lorong, membidik tengah panggung.
  // Menara di sudut belakang kiri penonton (bukan di lorong tengah, supaya
  // pandangan dari arah plaza ke panggung tidak terhalang).
  spotPivot: [1.36, 1.9, -1.16],
  spotTarget: [0, 0.37, 0.84],
};

const P = {
  stoneA: '#a59479',
  stoneB: '#8b7a62',
  stoneC: '#bcad92',
  curb: '#9a8b74',
  mortar: '#4f463b',
  deckA: '#a8693a',
  deckB: '#8c522e',
  deckC: '#ba7a46',
  post: '#4a2c18',
  postAlt: '#64402a',
  beam: '#3c2414',
  cream: '#efe2c6',
  creamDirt: '#cfc09f',
  velvet: '#a3222a',
  velvetDeep: '#4a0b11',
  velvetHi: '#cf4a42',
  gold: '#d6ad55',
  goldDeep: '#9a7430',
  seatA: '#b47c48',
  seatB: '#956339',
  iron: '#2a2522',
  ironHi: '#4a443e',
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _q = new THREE.Quaternion();
const Y_AXIS = new THREE.Vector3(0, 1, 0);

/** Putar geometri (sumbu +y) ke arah dir, lalu pindahkan ke p. */
function alongDir(g, dir, p) {
  _a.set(dir[0], dir[1], dir[2]).normalize();
  _q.setFromUnitVectors(Y_AXIS, _a);
  g.applyQuaternion(_q);
  g.translate(p[0], p[1], p[2]);
  return g;
}

/** Tiang/pipa dari titik A ke B. */
function rod(A, B, r0, r1, hex, radial = 8) {
  _a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
  const L = _a.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, radial, 1, false);
  paint(g, hex);
  return alongDir(g, [_a.x, _a.y, _a.z], [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]);
}

/* ------------------------------------------------------------------ */
/* Arc blocks (pavers, bench planks)                                   */
/* ------------------------------------------------------------------ */
/**
 * Balok lengkung: jari-jari r0..r1 di sekitar (cx, cz), sudut a0..a1
 * (x = cx + r cos a, z = cz + r sin a), tinggi yLo..yHi. colorAt(s)
 * memberi warna per segmen busur.
 */
function arcBlock(T, cx, cz, r0, r1, a0, a1, yLo, yHi, colorAt, segs = 3, bottom = false) {
  const Pp = (r, a, y) => [cx + r * Math.cos(a), y, cz + r * Math.sin(a)];
  const up = [0, 1, 0];
  for (let s = 0; s < segs; s++) {
    const b0 = a0 + ((a1 - a0) * s) / segs;
    const b1 = a0 + ((a1 - a0) * (s + 1)) / segs;
    const col = colorAt(s);
    T.quad(Pp(r0, b0, yHi), Pp(r0, b1, yHi), Pp(r1, b1, yHi), Pp(r1, b0, yHi), col, up, up, up, up);
    if (bottom) T.quad(Pp(r0, b0, yLo), Pp(r1, b0, yLo), Pp(r1, b1, yLo), Pp(r0, b1, yLo), col);
    T.quad(Pp(r1, b1, yLo), Pp(r1, b0, yLo), Pp(r1, b0, yHi), Pp(r1, b1, yHi), col);
    if (r0 > 1e-4) T.quad(Pp(r0, b0, yLo), Pp(r0, b1, yLo), Pp(r0, b1, yHi), Pp(r0, b0, yHi), col);
  }
  const c0 = colorAt(0);
  const c1 = colorAt(segs - 1);
  T.quad(Pp(r1, a0, yLo), Pp(r0, a0, yLo), Pp(r0, a0, yHi), Pp(r1, a0, yHi), c0);
  T.quad(Pp(r0, a1, yLo), Pp(r1, a1, yLo), Pp(r1, a1, yHi), Pp(r0, a1, yHi), c1);
}

function pavedPlaza() {
  const T = new Tris();
  const { plazaR: R, paveY: Y } = STAGE;
  const col = new THREE.Color();
  const edges = [0, 0.26, 0.48, 0.7, 0.92, 1.14, 1.36, 1.58, 1.8, R];
  const gap = 0.012;
  for (let ri = 0; ri < edges.length - 1; ri++) {
    const curb = ri === edges.length - 2;
    const r0 = ri === 0 ? 0 : edges[ri] + gap / 2;
    const r1 = edges[ri + 1] - gap / 2;
    const rm = Math.max(0.12, (r0 + r1) / 2);
    const n = ri === 0 ? 4 : Math.max(8, Math.round((TAU * rm) / (curb ? 0.34 : 0.27)));
    const off = hash2(ri * 3.1, 7.7) * TAU;
    for (let k = 0; k < n; k++) {
      const ga = gap / (2 * rm);
      const a0 = off + (TAU * k) / n + ga;
      const a1 = off + (TAU * (k + 1)) / n - ga;
      const h = hash2(ri * 31 + k, 2.3);
      const top = Y + (h - 0.5) * 0.006 + (curb ? 0.014 : 0);
      const t = hash2(k * 7.3 + ri, 4.1);
      if (curb) col.copy(mixHex(P.curb, P.stoneB, t));
      else if (t < 0.5) col.copy(mixHex(P.stoneA, P.stoneB, t * 2));
      else col.copy(mixHex(P.stoneA, P.stoneC, (t - 0.5) * 2));
      const segs = Math.max(2, Math.round(((a1 - a0) * r1) / 0.1));
      const c = col.clone();
      arcBlock(T, 0, 0, r0, r1, a0, a1, Y - 0.03, top, () => c, segs);
    }
  }
  const g = T.geometry();
  // Nat: cakram gelap di bawah batu, tepinya sedikit melebar ke tanah.
  const base = paint(new THREE.CylinderGeometry(R + 0.015, R + 0.06, Y + 0.008, 48, 1), P.mortar);
  base.translate(0, (Y + 0.008) / 2 - 0.02, 0);
  return [g, base];
}

/* ------------------------------------------------------------------ */
/* Cloth surfaces (curtains, valance)                                  */
/* ------------------------------------------------------------------ */
/**
 * Permukaan parametrik fn(u, v) → [x, y, z] dengan muka depan menghadap
 * `facing`, plus muka belakang (lebih gelap) tergeser `thick`.
 */
export function clothSurface(T, nu, nv, fn, colorAt, facing, thick = 0.007) {
  const pts = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(fn(i / nu, j / nv));
  const id = (i, j) => j * (nu + 1) + i;
  const nrm = [];
  const du = new THREE.Vector3();
  const dv = new THREE.Vector3();
  const n = new THREE.Vector3();
  const F = new THREE.Vector3(...facing);
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const a = pts[id(Math.min(i + 1, nu), j)];
      const b = pts[id(Math.max(i - 1, 0), j)];
      const c = pts[id(i, Math.min(j + 1, nv))];
      const d = pts[id(i, Math.max(j - 1, 0))];
      du.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      dv.set(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
      n.crossVectors(du, dv).normalize();
      if (n.dot(F) < 0) n.negate();
      nrm.push([n.x, n.y, n.z]);
    }
  }
  // Urutan sudut: (00,10,11,01) memberi normal du×dv; balik bila perlu.
  const mid = id(nu >> 1, nv >> 1);
  du.set(...pts[id((nu >> 1) + 1, nv >> 1)]).sub(new THREE.Vector3(...pts[mid]));
  dv.set(...pts[id(nu >> 1, (nv >> 1) + 1)]).sub(new THREE.Vector3(...pts[mid]));
  const flip = n.crossVectors(du, dv).dot(F) < 0;
  const back = new THREE.Color();
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const k00 = id(i, j);
      const k10 = id(i + 1, j);
      const k11 = id(i + 1, j + 1);
      const k01 = id(i, j + 1);
      const col = colorAt((i + 0.5) / nu, (j + 0.5) / nv);
      const q = flip ? [k00, k01, k11, k10] : [k00, k10, k11, k01];
      T.quad(pts[q[0]], pts[q[1]], pts[q[2]], pts[q[3]], col, nrm[q[0]], nrm[q[1]], nrm[q[2]], nrm[q[3]]);
      // Muka belakang: digeser ke belakang, urutan dibalik.
      const off = (k) => [pts[k][0] - nrm[k][0] * thick, pts[k][1] - nrm[k][1] * thick, pts[k][2] - nrm[k][2] * thick];
      const neg = (k) => [-nrm[k][0], -nrm[k][1], -nrm[k][2]];
      back.copy(col).multiplyScalar(0.55);
      T.quad(off(q[0]), off(q[3]), off(q[2]), off(q[1]), back, neg(q[0]), neg(q[3]), neg(q[2]), neg(q[1]));
    }
  }
}

const velvet = new THREE.Color();
function velvetColor(ridge, v) {
  velvet.copy(mixHex(P.velvetDeep, P.velvet, 0.28 + 0.72 * ridge));
  velvet.lerp(new THREE.Color(P.velvetHi), Math.pow(ridge, 6) * 0.35);
  // Bayangan di bawah valans dan sedikit lebih gelap ke bawah.
  velvet.multiplyScalar(0.72 + 0.28 * smoothstep(0, 0.16, v) - 0.12 * v);
  return velvet;
}

/** Tirai kiri (side = -1) atau kanan (side = 1), dibuka dan diikat. */
function curtain(T, side) {
  const S = STAGE;
  const xOuter = side * (S.postX - 0.048);
  const dir = -side; // dari tiang ke tengah
  const top = S.eaveY - 0.1;
  const bottom = S.deckY + 0.006;
  const tieY = 0.92;
  const vt = (top - tieY) / (top - bottom);
  const wTop = 0.5;
  const wTie = 0.15;
  const wBot = 0.27;
  const folds = 6;
  const z0 = S.postZF + 0.09;
  const width = (v) => (v < vt ? wTop + (wTie - wTop) * smoothstep(0, 1, v / vt) : wTie + (wBot - wTie) * smoothstep(0, 1, (v - vt) / (1 - vt)));
  clothSurface(
    T,
    36,
    22,
    (u, v) => {
      const w = width(v);
      const amp = 0.02 * Math.sqrt(wTop / w);
      const y = top - v * (top - bottom);
      // Bagian bawah ikatan sedikit mengembang ke depan.
      const belly = v > vt ? Math.sin(((v - vt) / (1 - vt)) * Math.PI) * 0.035 * u : 0;
      return [xOuter + dir * u * w, y, z0 - amp * (0.5 - 0.5 * Math.cos(TAU * folds * u)) - belly];
    },
    (u, v) => velvetColor(0.5 - 0.5 * Math.cos(TAU * folds * u), v),
    [0, 0, -1],
  );
  return { x: xOuter + dir * wTie * 0.5, y: tieY, z: z0, w: wTie };
}

function valance(T) {
  const S = STAGE;
  const W = S.postX - 0.045;
  const top = S.eaveY - 0.095;
  const z0 = S.postZF + 0.068;
  const swags = 3;
  const depth = (u) => 0.1 + 0.075 * Math.sin(Math.PI * ((u * swags) % 1));
  const fringe = 0.03;
  const gold = new THREE.Color();
  clothSurface(
    T,
    96,
    8,
    (u, v) => {
      const d = depth(u) + fringe;
      const ridge = 0.5 - 0.5 * Math.cos(TAU * 22 * u);
      return [-W + 2 * W * u, top - v * d, z0 - 0.012 * ridge * (0.35 + 0.65 * v)];
    },
    (u, v) => {
      const d = depth(u) + fringe;
      if (v * d > depth(u)) {
        gold.copy(mixHex(P.goldDeep, P.gold, 0.5 + 0.5 * Math.sin(u * 900)));
        return gold;
      }
      return velvetColor(0.5 - 0.5 * Math.cos(TAU * 22 * u), 0.3 + v * 0.4);
    },
    [0, 0, -1],
    0.006,
  );
}

/* ------------------------------------------------------------------ */
/* Stage parts                                                         */
/* ------------------------------------------------------------------ */
function stageDeck(parts, wood) {
  const S = STAGE;
  const hz = (S.stZ1 - S.stZ0) / 2;
  const cz = (S.stZ0 + S.stZ1) / 2;
  const tmp = [];
  stonePlinth(tmp, S.stX - 0.01, hz - 0.01, S.paveY - 0.01, S.deckY - 0.075, 501);
  for (const g of tmp) place(g, { p: [0, 0, cz] });
  parts.push(...tmp);
  // Lis papan gelap mengelilingi bibir panggung.
  const fy = S.deckY - 0.0365;
  wood.push(plank(S.stX * 2 + 0.06, 0.075, 0.03, P.post, P.postAlt, 1, [0, fy, S.stZ0 - 0.015]));
  wood.push(plank(S.stX * 2 + 0.06, 0.075, 0.03, P.post, P.postAlt, 2, [0, fy, S.stZ1 + 0.015]));
  for (const s of [-1, 1]) wood.push(plank(0.03, 0.074, S.stZ1 - S.stZ0 + 0.002, P.post, P.postAlt, 3 + s, [s * (S.stX + 0.015), fy, cz]));
  // Papan lantai: memanjang x, tiap papan sedikit beda warna, nat tipis.
  const n = 12;
  const tones = [P.deckA, P.deckB, P.deckC];
  for (let i = 0; i < n; i++) {
    const z0 = S.stZ0 + ((S.stZ1 - S.stZ0) * i) / n;
    const z1 = S.stZ0 + ((S.stZ1 - S.stZ0) * (i + 1)) / n;
    const t = hash2(i, 9.1);
    const base = mixHex(tones[0], tones[i % 3], 0.6).getStyle();
    const alt = mixHex(base, tones[(i + 1) % 3], 0.5 + t * 0.4).getStyle();
    wood.push(plank(S.stX * 2 - 0.004, 0.028, z1 - z0 - 0.005, base, alt, 40 + i, [0, S.deckY - 0.014, (z0 + z1) / 2]));
  }
  // Tiga anak tangga di tengah depan (tiap tingkat sedikit lebih sempit,
  // jadi tidak ada muka sisi yang berimpit).
  const steps = [
    { top: 0.158, z0: S.stZ0 - 0.24, w: 0.7 },
    { top: 0.259, z0: S.stZ0 - 0.142, w: 0.66 },
  ];
  steps.forEach((st, i) => {
    const zb = S.stZ0 - 0.032;
    const h = st.top - (S.paveY - 0.01);
    wood.push(plank(st.w, h, zb - st.z0, P.deckB, P.deckA, 70 + i, [0, S.paveY - 0.01 + h / 2, (st.z0 + zb) / 2]));
    // Tepi anak tangga yang lebih terang (aus diinjak).
    wood.push(plank(st.w + 0.01, 0.014, 0.03, P.deckC, P.deckA, 75 + i, [0, st.top + 0.002, st.z0 + 0.016]));
  });
}

function proscenium(parts, wood, glow) {
  const S = STAGE;
  const cz = (S.postZF + S.postZB) / 2;
  const postTop = S.eaveY - 0.1;
  // Tiang: kaki batu, badan kayu gelap, kepala kuningan.
  for (const z of [S.postZF, S.postZB]) {
    for (const s of [-1, 1]) {
      const x = s * S.postX;
      parts.push(box(0.13, 0.06, 0.13, P.stoneC, [x, S.deckY + 0.03, z], [0, 0, 0], 0.012));
      wood.push(plank(0.085, postTop - S.deckY - 0.06, 0.085, P.post, P.postAlt, 90 + s + z, [x, (S.deckY + 0.06 + postTop) / 2, z]));
      parts.push(box(0.11, 0.028, 0.11, P.gold, [x, postTop - 0.014, z], [0, 0, 0], 0.006));
      // Siku penopang di bawah balok depan.
      if (z === S.postZF) {
        const br = Math.hypot(0.16, 0.16);
        wood.push(plank(br, 0.032, 0.04, P.beam, P.post, 95 + s, [x - s * 0.08, postTop - 0.09, z], [0, 0, -s * Math.PI * 0.25]));
      }
    }
  }
  // Balok: depan/belakang menerus melewati tiang; balok samping berhenti di
  // dalam balok depan/belakang dan sedikit lebih pendek (tanpa muka kembar).
  wood.push(plank(S.postX * 2 + 0.18, 0.1, 0.1, P.beam, P.post, 101, [0, S.eaveY - 0.05, S.postZF]));
  wood.push(plank(S.postX * 2 + 0.18, 0.1, 0.1, P.beam, P.post, 102, [0, S.eaveY - 0.05, S.postZB]));
  for (const s of [-1, 1]) wood.push(plank(0.09, 0.085, S.postZB - S.postZF - 0.08, P.beam, P.post, 103 + s, [s * S.postX, S.eaveY - 0.0525, cz]));
  // Atap pelana (bubungan sejajar z, ujung pelana menghadap penonton).
  const roof = [];
  const hw = S.postX + 0.05;
  const r = gableRoof(roof, {
    hw,
    hd: (S.postZB - S.postZF) / 2 + 0.03,
    y1: S.eaveY,
    pitch: S.pitch,
    eave: 0.15,
    gableOver: 0.13,
    courses: 7,
    step: 0.012,
    tones: ['#a8492e', '#8a3a24', '#bd5a38'],
    moss: 0.03,
    seed: 61,
  });
  for (const g of roof) g.translate(0, 0, cz);
  parts.push(...roof);
  // Tympanum depan dan dinding pelana belakang (papan krem berbingkai).
  const tri = new THREE.Shape();
  tri.moveTo(-hw, S.eaveY);
  tri.lineTo(hw, S.eaveY);
  tri.lineTo(0, r.yApex);
  tri.closePath();
  for (const [z, seed] of [[S.postZF - 0.042, 1], [S.postZB + 0.012, 2]]) {
    const g = new THREE.ExtrudeGeometry(tri, { depth: 0.03, bevelEnabled: false, steps: 1, curveSegments: 1 });
    g.translate(0, 0, z);
    parts.push(paintBy(g, (x, y) => mixHex(P.creamDirt, P.cream, smoothstep(S.eaveY, S.eaveY + 0.25, y) * (0.85 + 0.15 * seed / 2))));
  }
  // Jendela bundar (oculus) di tympanum: bingkai emas, 8 jeruji, kaca menyala.
  const oy = S.eaveY + (r.yApex - S.eaveY) * 0.4;
  const oz = S.postZF - 0.046;
  const ring = new THREE.TorusGeometry(0.115, 0.016, 6, 28);
  parts.push(paint(place(ring, { p: [0, oy, oz] }), P.gold));
  for (let i = 0; i < 4; i++) {
    parts.push(box(0.22, 0.012, 0.008, P.beam, [0, oy, oz - 0.005], [0, 0, (i * Math.PI) / 4], 0.003));
  }
  // Kaca 4 mm di depan muka tympanum (bukan sebidang).
  glow.push(place(new THREE.CircleGeometry(0.104, 24), { p: [0, oy, oz], r: [0, Math.PI, 0] }));
  // Dinding belakang: papan vertikal, dilihat dari belakang panggung.
  const n = 20;
  const W = S.postX * 2 + 0.08;
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + (W * (i + 0.5)) / n;
    wood.push(plank(W / n - 0.006, S.eaveY - 0.1 - S.deckY, 0.03, P.postAlt, P.post, 120 + i, [x, (S.eaveY - 0.1 + S.deckY) / 2, S.postZB + 0.02]));
  }
  // Bingkai latar lukis.
  const B = S.backdrop;
  const fz = B.z - 0.012;
  wood.push(plank(B.w + 0.1, 0.05, 0.035, P.beam, P.post, 130, [0, B.y + B.h / 2 + 0.025, fz]));
  wood.push(plank(B.w + 0.1, 0.05, 0.035, P.beam, P.post, 131, [0, B.y - B.h / 2 - 0.025, fz]));
  for (const s of [-1, 1]) wood.push(plank(0.05, B.h, 0.035, P.beam, P.post, 132 + s, [s * (B.w / 2 + 0.025), B.y, fz]));
  // Sayap kisi di separuh belakang kedua sisi.
  for (const s of [-1, 1]) {
    const x = s * (S.postX + 0.002);
    const z0 = 0.95;
    const z1 = S.postZB - 0.05;
    const yTop = 1.32;
    wood.push(plank(0.035, 0.035, z1 - z0, P.beam, P.post, 140 + s, [x, yTop, (z0 + z1) / 2]));
    wood.push(plank(0.035, 0.035, z1 - z0, P.beam, P.post, 142 + s, [x, S.deckY + 0.06, (z0 + z1) / 2]));
    wood.push(plank(0.035, yTop - S.deckY, 0.035, P.beam, P.post, 144 + s, [x, (yTop + S.deckY) / 2, z0]));
    for (let k = 1; k < 8; k++) {
      const z = z0 + ((z1 - z0) * k) / 8;
      wood.push(plank(0.018, yTop - S.deckY - 0.1, 0.012, P.postAlt, P.post, 150 + k, [x, (yTop + S.deckY + 0.06) / 2, z]));
    }
  }
  return r;
}

function footlights(parts, glow) {
  const S = STAGE;
  for (const x of [-0.98, -0.62, -0.28, 0.28, 0.62, 0.98]) {
    const z = S.stZ0 + 0.05;
    parts.push(box(0.1, 0.045, 0.055, P.iron, [x, S.deckY + 0.0225, z], [0, 0, 0], 0.01));
    parts.push(box(0.11, 0.012, 0.075, P.gold, [x, S.deckY + 0.049, z + 0.008], [-0.25, 0, 0], 0.004));
    const bulb = new THREE.SphereGeometry(0.02, 10, 6, 0, TAU, 0, Math.PI / 2);
    glow.push(place(bulb, { p: [x, S.deckY + 0.024, z + 0.03], r: [Math.PI / 2, 0, 0] }));
  }
}

function lanterns(parts, glow) {
  const S = STAGE;
  for (const s of [-1, 1]) {
    const x = s * (S.postX + 0.17);
    const z = S.postZF - 0.02;
    const yb = 1.28;
    const prof = [
      [0.001, 0], [0.05, 0], [0.072, 0.03], [0.08, 0.09], [0.072, 0.15], [0.05, 0.18], [0.001, 0.18],
    ].map(([rr, y]) => new THREE.Vector2(rr, y));
    glow.push(place(new THREE.LatheGeometry(prof, 14), { p: [x, yb, z] }));
    parts.push(paint(place(new THREE.CylinderGeometry(0.052, 0.056, 0.022, 12), { p: [x, yb - 0.009, z] }), P.beam));
    parts.push(paint(place(new THREE.CylinderGeometry(0.056, 0.052, 0.022, 12), { p: [x, yb + 0.189, z] }), P.beam));
    // Rusuk bambu tipis (tiga cincin gelap).
    for (const y of [0.05, 0.09, 0.13]) {
      const rr = y === 0.09 ? 0.081 : 0.077;
      parts.push(paint(place(new THREE.TorusGeometry(rr, 0.003, 4, 20), { p: [x, yb + y, z], r: [Math.PI / 2, 0, 0] }), '#7a3a22'));
    }
    parts.push(rod([x, yb + 0.2, z], [x, 1.6, z], 0.004, 0.004, P.iron, 4));
  }
}

function benches(parts, wood) {
  const S = STAGE;
  const cx = 0;
  const cz = 0.3;
  const seatTop = 0.205;
  const th = 0.03;
  const rows = [
    { rc: 1.21, a0: 0.17, a1: 1.05 },
    { rc: 1.74, a0: 0.12, a1: 0.98 },
  ];
  const T = new Tris();
  const col = new THREE.Color();
  rows.forEach((row, ri) => {
    for (const side of [-1, 1]) {
      const t0 = -Math.PI / 2 + side * row.a0;
      const t1 = -Math.PI / 2 + side * row.a1;
      const lo = Math.min(t0, t1);
      const hi = Math.max(t0, t1);
      const planksR = [
        [row.rc - 0.085, row.rc - 0.006],
        [row.rc + 0.006, row.rc + 0.085],
      ];
      planksR.forEach(([r0, r1], pi) => {
        const segs = Math.max(6, Math.round(((hi - lo) * r1) / 0.06));
        arcBlock(
          T,
          cx,
          cz,
          r0,
          r1,
          lo,
          hi,
          seatTop - th,
          seatTop,
          (s) => {
            const g = Math.sin(s * 1.9 + ri * 3 + pi * 5 + side) * 0.5 + 0.5;
            return col.copy(mixHex(P.seatA, P.seatB, g * 0.8)).clone();
          },
          segs,
          true,
        );
      });
      // Balok batu penyangga, sejajar arah jari-jari.
      for (const t of [0.1, 0.5, 0.9]) {
        const a = lo + (hi - lo) * t;
        const h = seatTop - th - (S.paveY - 0.004);
        const g = roundedBox(0.075, h, 0.17, 0.012, 1, 1, 1);
        paint(g, mixHex(P.stoneB, P.stoneC, hash2(ri * 9 + t * 7, side)));
        place(g, { p: [cx + row.rc * Math.cos(a), S.paveY - 0.004 + h / 2, cz + row.rc * Math.sin(a)], r: [0, Math.PI / 2 - a, 0] });
        parts.push(g);
      }
    }
  });
  wood.push(T.geometry());
}

/** Menara spotlight besi di ujung lorong; mengembalikan posisi lensa. */
function spotlightTower(parts, glow) {
  const S = STAGE;
  const [px, py, pz] = S.spotPivot;
  const hub = [px, 0.86, pz];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + Math.PI / 2;
    const foot = [px + Math.cos(a) * 0.22, S.paveY, pz + Math.sin(a) * 0.22];
    parts.push(rod(foot, hub, 0.012, 0.011, P.iron, 6));
    parts.push(box(0.05, 0.016, 0.05, P.ironHi, [foot[0], S.paveY + 0.008, foot[2]], [0, a, 0], 0.004));
  }
  parts.push(rod([px, 0.82, pz], [px, py - 0.1, pz], 0.016, 0.014, P.iron, 8));
  parts.push(box(0.05, 0.07, 0.05, P.ironHi, [px, 0.86, pz], [0, 0, 0], 0.008));
  // Badan lampu membidik target; kuk (U) tegak lurus arah bidik.
  const d = new THREE.Vector3(S.spotTarget[0] - px, S.spotTarget[1] - py, S.spotTarget[2] - pz).normalize();
  const yaw = Math.atan2(d.x, d.z);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  parts.push(box(0.2, 0.02, 0.03, P.iron, [px, py - 0.1, pz], [0, yaw, 0], 0.005));
  for (const s of [-1, 1]) parts.push(box(0.018, 0.12, 0.03, P.iron, [px + s * 0.095 * cy, py - 0.045, pz - s * 0.095 * sy], [0, yaw, 0], 0.005));
  const can = new THREE.CylinderGeometry(0.068, 0.072, 0.24, 16, 1, false);
  paintBy(can, (x, y) => (y > 0.1 ? new THREE.Color(P.ironHi) : new THREE.Color(P.iron)));
  can.translate(0, 0.02, 0);
  parts.push(alongDir(can, [d.x, d.y, d.z], [px, py, pz]));
  // Tutup belakang dan sirip pendingin.
  const capBack = paint(new THREE.CylinderGeometry(0.05, 0.068, 0.04, 14), P.iron);
  capBack.translate(0, -0.12, 0);
  parts.push(alongDir(capBack, [d.x, d.y, d.z], [px, py, pz]));
  for (const y of [-0.06, -0.02, 0.02]) {
    const fin = paint(new THREE.TorusGeometry(0.073, 0.005, 4, 18), P.ironHi);
    fin.rotateX(Math.PI / 2);
    fin.translate(0, y, 0);
    parts.push(alongDir(fin, [d.x, d.y, d.z], [px, py, pz]));
  }
  // Pintu-pintu cahaya (barn doors) di depan lensa.
  const lensC = [px + d.x * 0.142, py + d.y * 0.142, pz + d.z * 0.142];
  for (let k = 0; k < 4; k++) {
    // Bingkai lokal: +y = arah sinar. Daun berengsel di bibir lensa
    // (offset +z), terbuka 0,5 rad ke luar, lalu diputar ke 4 sisi.
    const flap = paint(new THREE.BoxGeometry(0.11, 0.06, 0.004), P.iron);
    flap.translate(0, 0.03, 0);
    flap.rotateX(0.5);
    flap.translate(0, 0, 0.07);
    flap.rotateY((k * Math.PI) / 2);
    parts.push(alongDir(flap, [d.x, d.y, d.z], lensC));
  }
  const lens = new THREE.CircleGeometry(0.058, 20);
  lens.rotateX(-Math.PI / 2);
  glow.push(alongDir(lens, [d.x, d.y, d.z], [lensC[0] - d.x * 0.002, lensC[1] - d.y * 0.002, lensC[2] - d.z * 0.002]));
  return { lens: lensC, dir: [d.x, d.y, d.z] };
}

/** Kerucut sinar (aditif, memudar ke ujung), dari lensa ke panggung. */
function beamGeometry(lens) {
  const T = STAGE.spotTarget;
  const L = Math.hypot(T[0] - lens[0], T[1] - lens[1], T[2] - lens[2]);
  const g = new THREE.CylinderGeometry(0.05, 0.34, L, 28, 6, true);
  paintBy(g, (x, y) => {
    const t = 0.5 - y / L; // 0 di lensa, 1 di panggung
    const k = 0.95 * (1 - t) + 0.22 * t;
    return new THREE.Color(k, k * 0.93, k * 0.78);
  });
  // +y geometri = ke arah lensa.
  const dir = [lens[0] - T[0], lens[1] - T[1], lens[2] - T[2]];
  return alongDir(g, dir, [(lens[0] + T[0]) / 2, (lens[1] + T[1]) / 2, (lens[2] + T[2]) / 2]);
}

/** Taiko di dudukan kayu (puncak festival). */
function taiko() {
  const S = STAGE;
  const parts = [];
  const x = -0.68;
  const z = 1.02;
  const tilt = 0.28;
  const cy = S.deckY + 0.33;
  // Badan tong: lathe, sumbu y lalu direbahkan ke arah penonton.
  const prof = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    prof.push(new THREE.Vector2(0.205 + 0.034 * Math.sin(Math.PI * t), -0.17 + 0.34 * t));
  }
  const body = new THREE.LatheGeometry(prof, 28);
  paintBy(body, (px, py, pz) => {
    const a = Math.atan2(pz, px);
    const grain = Math.sin(a * 14 + py * 9) * 0.5 + 0.5;
    return mixHex('#5e1d14', '#8a2e1e', 0.35 + 0.65 * grain);
  });
  const heads = [];
  for (const s of [-1, 1]) {
    const head = new THREE.CircleGeometry(0.207, 28);
    paintBy(head, (px, py) => {
      const rr = Math.hypot(px, py);
      return rr > 0.17 ? new THREE.Color('#c9b48a') : mixHex('#efe2c4', '#e2d0aa', rr / 0.17);
    });
    head.rotateX(s > 0 ? -Math.PI / 2 : Math.PI / 2);
    head.translate(0, s * 0.1705, 0);
    heads.push(head);
    // Paku kuningan berbaris di dekat tiap kulit.
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * TAU;
      const tack = paint(new THREE.SphereGeometry(0.009, 6, 4), C.brass);
      tack.translate(Math.cos(a) * 0.214, s * 0.145, Math.sin(a) * 0.214);
      heads.push(tack);
    }
  }
  const drum = merge([body, ...heads], KEEP);
  // Kulit +y menghadap penonton (-z) dan sedikit mendongak.
  drum.rotateX(-(Math.PI / 2 - tilt));
  drum.translate(x, cy, z);
  parts.push(drum);
  // Dudukan: dua rangka samping + palang.
  for (const s of [-1, 1]) {
    const sx = x + s * 0.26;
    parts.push(plank(0.04, 0.4, 0.04, P.beam, P.post, 200 + s, [sx, S.deckY + 0.2, z - 0.12], [0.22, 0, 0]));
    parts.push(plank(0.04, 0.4, 0.04, P.beam, P.post, 202 + s, [sx, S.deckY + 0.2, z + 0.12], [-0.22, 0, 0]));
    parts.push(plank(0.04, 0.035, 0.34, P.beam, P.post, 204 + s, [sx, S.deckY + 0.3, z]));
  }
  parts.push(plank(0.56, 0.035, 0.04, P.beam, P.post, 206, [x, S.deckY + 0.06, z]));
  // Sepasang bachi bersandar di dudukan.
  for (const k of [0, 1]) {
    parts.push(rod([x + 0.3 + k * 0.035, S.deckY + 0.004, z - 0.2], [x + 0.26 + k * 0.03, S.deckY + 0.36, z - 0.06], 0.012, 0.01, '#d9b282', 6));
  }
  return merge(parts, KEEP);
}

let cached = null;
let drumCached = null;

/**
 * { body, wood, glow, beam } untuk Panggung pulih (dibuat sekali).
 * body/wood = berwarna per verteks; glow = posisi+normal (material
 * menyala); beam = kerucut aditif berwarna per verteks.
 */
export function stageGeometries() {
  if (cached) return cached;
  const parts = [];
  const wood = [];
  const glow = [];
  parts.push(...pavedPlaza());
  stageDeck(parts, wood);
  proscenium(parts, wood, glow);
  footlights(parts, glow);
  lanterns(parts, glow);
  benches(parts, wood);
  const spot = spotlightTower(parts, glow);
  // Tirai, valans dan pengikat emas.
  const cloth = new Tris();
  const ties = [curtain(cloth, -1), curtain(cloth, 1)];
  valance(cloth);
  parts.push(cloth.geometry());
  for (const t of ties) {
    parts.push(box(t.w + 0.05, 0.03, 0.075, P.gold, [t.x, t.y, t.z - 0.02], [0, 0, 0], 0.01));
    const tassel = paint(new THREE.ConeGeometry(0.018, 0.07, 8), P.gold);
    parts.push(place(tassel, { p: [t.x, t.y - 0.06, t.z - 0.05] }));
    parts.push(rod([t.x, t.y - 0.015, t.z - 0.05], [t.x, t.y - 0.03, t.z - 0.05], 0.004, 0.004, P.goldDeep, 4));
  }
  // Semak kecil di sisi tangga (biar tidak terlalu steril).
  for (const s of [-1, 1]) {
    const bush = paint(blobGeometry(0.11, 300 + s, { detail: 1, amount: 0.25, squash: 0.75 }), mixHex(C.leaf, C.leafLight, 0.35));
    parts.push(place(bush, { p: [s * 0.55, STAGE.paveY + 0.06, STAGE.stZ0 - 0.12] }));
  }
  const body = merge(parts, KEEP);
  const woodG = merge(wood, KEEP);
  const glowG = merge(glow, ['position', 'normal']);
  const beam = beamGeometry(spot.lens);
  for (const g of [body, woodG, glowG, beam]) {
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }
  cached = { body, wood: woodG, glow: glowG, beam, lens: spot.lens };
  return cached;
}

/** Geometri taiko (berwarna per verteks), dibuat sekali saat perlu. */
export function stageDrumGeometry() {
  if (!drumCached) {
    drumCached = taiko();
    drumCached.computeBoundingSphere();
  }
  return drumCached;
}

