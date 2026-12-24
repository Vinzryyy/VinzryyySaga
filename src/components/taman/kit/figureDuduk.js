/**
 * Ragam duduk, jongkok, dan rebah untuk sosok kit.
 *
 * Satu gaya = letak panggul, pergelangan kaki, arah lutut, badan, dan
 * tangan dalam ruang sosok (kaki di y 0, menghadap +z, kiri = +x). Kaki dan
 * lengan dipecahkan dengan IK, jadi telapak tetap di tanah dan tangan benar-
 * benar menyentuh lutut, dudukan, atau rumput. Ganti gaya = letaknya yang
 * dicampur (bukan sudutnya), begitu juga berdiri ↔ duduk.
 *
 *   poseDuduk(fig, amt, { gaya, seatH, t, seed, sisi, tanganL, tanganR })
 *
 * Panggil tiap bingkai walau amt 0 (menandai fig.seated untuk peredam).
 */
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { B, badanTua } from './figureKit';
import { reachArm } from './figureMotion';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth01 = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/** Gaya di lantai / rumput dan gaya di bangku (butuh seatH). */
export const GAYA_LANTAI = ['sila', 'simpuh', 'selonjor', 'peluk', 'lututSatu', 'simpang', 'jongkok', 'belai', 'ikat', 'rebah', 'tengkurap', 'pohon'];
export const GAYA_BANGKU = ['pangku', 'silang', 'condong', 'topang', 'sandar', 'dagu', 'lipat'];
/** Berdiri bersandar ke batang atau tiang (kegiatan 'lean'). */
export const GAYA_SANDAR = ['sandarTegak'];

/**
 * Pilihan yang pantas untuk pakaiannya: rok dan jubah tidak bersila atau
 * mengangkat lutut; lansia tidak jongkok atau rebah.
 */
export function gayaCocok(spec, bangku) {
  const rok = spec.outfit === 'robe' || spec.outfit === 'dress' || spec.outfit === 'kebaya';
  const tua = badanTua(spec.body);
  if (bangku) {
    if (tua) return ['pangku', 'topang', 'lipat'];
    return rok ? ['pangku', 'topang', 'sandar', 'lipat'] : ['pangku', 'silang', 'condong', 'topang', 'sandar', 'dagu', 'lipat'];
  }
  if (rok) return tua ? ['simpuh'] : ['simpuh', 'selonjor'];
  return tua ? ['sila'] : ['sila', 'selonjor', 'lututSatu', 'peluk', 'simpang'];
}

/* ------------------------------------------------------------------ */
/* Susunan angka satu gaya                                             */
/* ------------------------------------------------------------------ */

const HIP = 0; // letak panggul
const HROT = 3; // putaran panggul
const SP = 6; // tambahan putaran pinggang
const HD = 9; // tambahan putaran kepala
const AL = 12; // pergelangan kaki kiri
const AR = 15;
const KL = 18; // arah lutut kiri
const KR = 21;
const FL = 24; // putaran telapak kiri
const FR = 27;
const TL = 30; // tangan kiri
const TR = 33;
const EL = 36; // arah siku kiri
const ER = 39;
const N = 42;

const ANKLE = 0.045;
const put = (a, i, x, y, z) => {
  a[i] = x;
  a[i + 1] = y;
  a[i + 2] = z;
};

const _m = new Matrix4();
const _m2 = new Matrix4();
const _q = new Quaternion();
const _e = new Euler();
const _h = new Vector3();
const _k = new Vector3();
const _d = new Vector3();
const _p = new Vector3();
const _one = new Vector3(1, 1, 1);

/** Ruas kaki dari pangkal paha: mengisi `out` dengan letak lutut. */
function lutut(m, hip, ax, ay, az, px, py, pz, out) {
  const L1 = m.hipY - m.kneeY;
  const L2 = m.kneeY - ANKLE;
  _d.set(ax, ay, az).sub(hip);
  const raw = _d.length();
  _d.divideScalar(raw || 1);
  const d = clamp(raw, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-4);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  _p.set(px, py, pz);
  _p.addScaledVector(_d, -_p.dot(_d));
  if (_p.lengthSq() < 1e-8) _p.set(0, 0, 1).addScaledVector(_d, -_d.z);
  _p.normalize();
  return out.copy(hip).addScaledVector(_d, a).addScaledVector(_p, h);
}

function pangkalPaha(m, a, left, out) {
  _e.set(a[HROT], a[HROT + 1], a[HROT + 2]);
  return out
    .set(left ? m.hipX : -m.hipX, 0, 0)
    .applyEuler(_e)
    .add(_p.set(a[HIP], a[HIP + 1], a[HIP + 2]));
}

/** Titik di lutut sisi `left` + geseran, untuk tempat tangan. */
function diLutut(m, a, left, slot, dx, dy, dz) {
  pangkalPaha(m, a, left, _h);
  const i = left ? AL : AR;
  const j = left ? KL : KR;
  lutut(m, _h, a[i], a[i + 1], a[i + 2], a[j], a[j + 1], a[j + 2], _k);
  put(a, slot, _k.x + dx, _k.y + dy, _k.z + dz);
}

/** Titik di atas paha sisi `left`, u dari pangkal (0) ke lutut (1). */
function diPaha(m, a, left, slot, u, dx, dy) {
  pangkalPaha(m, a, left, _h);
  const i = left ? AL : AR;
  const j = left ? KL : KR;
  lutut(m, _h, a[i], a[i + 1], a[i + 2], a[j], a[j + 1], a[j + 2], _k);
  _k.sub(_h).multiplyScalar(u).add(_h);
  put(a, slot, _k.x + dx, _k.y + dy, _k.z);
}

/** Titik di badan (koordinat pose tegak) ikut condongnya pinggang. */
function diBadan(m, a, slot, x, y, z) {
  _e.set(a[HROT], a[HROT + 1], a[HROT + 2]);
  _m.compose(_p.set(a[HIP], a[HIP + 1], a[HIP + 2]), _q.setFromEuler(_e), _one);
  _e.set(a[SP], a[SP + 1], a[SP + 2]);
  _m2.compose(_p.set(0, m.waistY - m.hipY, 0), _q.setFromEuler(_e), _one);
  _k.set(x, y - m.waistY, z).applyMatrix4(_m.multiply(_m2));
  put(a, slot, _k.x, _k.y, _k.z);
}

/* ------------------------------------------------------------------ */
/* Gaya                                                                */
/* ------------------------------------------------------------------ */

function dasar(m, a) {
  a.fill(0);
  put(a, HIP, 0, m.hipY, 0);
  put(a, AL, m.hipX, ANKLE, 0);
  put(a, AR, -m.hipX, ANKLE, 0);
  put(a, KL, 0.05, 0, 1);
  put(a, KR, -0.05, 0, 1);
  put(a, EL, 0.5, -0.4, -0.7);
  put(a, ER, -0.5, -0.4, -0.7);
}

// Kain di paha/lutut + tebal telapak: jarak pergelangan ke permukaan.
const TEBAL = 0.022;

const GAYA = {
  /** Berdiri santai: titik awal dan akhir setiap peralihan. */
  berdiri(m, a) {
    dasar(m, a);
    put(a, TL, m.sw + 0.05, m.hipY - 0.01, 0.03);
    put(a, TR, -m.sw - 0.05, m.hipY - 0.01, 0.03);
  },

  /** Bersila, tangan di lutut. */
  sila(m, a, o) {
    dasar(m, a);
    const L = m.kneeY - ANKLE;
    const y = m.shinR * 0.95;
    put(a, HIP, 0, m.thighR * 1.02, -0.02);
    put(a, SP, 0.05 + 0.02 * Math.sin(o.t * 0.5 + o.seed), 0, 0);
    put(a, AL, -0.012, y, L * 1.22);
    put(a, AR, 0.012, y, L * 0.66);
    put(a, KL, 1, 0.12, 0.25);
    put(a, KR, -1, 0.12, 0.25);
    put(a, FL, 0.25, -1.25, 0.5);
    put(a, FR, 0.25, 1.25, -0.5);
    diLutut(m, a, true, TL, -0.018, m.thighR + TEBAL * 0.5, -0.012);
    diLutut(m, a, false, TR, 0.018, m.thighR + TEBAL * 0.5, -0.012);
    put(a, EL, 0.8, -0.5, -0.4);
    put(a, ER, -0.8, -0.5, -0.4);
  },

  /** Bersimpuh: duduk di atas tumit, tangan di paha. */
  simpuh(m, a, o) {
    dasar(m, a);
    const L1 = m.hipY - m.kneeY;
    const L2 = m.kneeY - ANKLE;
    const kz = L1 * 0.94;
    put(a, HIP, 0, m.thighR + m.shinR * 1.55, -0.03);
    put(a, SP, 0.03 + 0.015 * Math.sin(o.t * 0.45 + o.seed), 0, 0);
    const x = m.hipX * 0.9;
    put(a, AL, x, m.shinR * 0.95, kz - L2 * 0.98 - 0.03);
    put(a, AR, -x, m.shinR * 0.95, kz - L2 * 0.98 - 0.03);
    put(a, KL, 0.12, -0.35, 1);
    put(a, KR, -0.12, -0.35, 1);
    put(a, FL, Math.PI * 0.94, 0, 0);
    put(a, FR, Math.PI * 0.94, 0, 0);
    diPaha(m, a, true, TL, 0.62, -0.012, m.thighR + 0.012);
    diPaha(m, a, false, TR, 0.62, 0.012, m.thighR + 0.012);
    put(a, EL, 0.7, -0.3, -0.6);
    put(a, ER, -0.7, -0.3, -0.6);
  },

  /** Selonjor: kaki lurus bersilang, bertumpu di dua tangan di belakang. */
  selonjor(m, a, o) {
    dasar(m, a);
    const L = m.hipY - ANKLE;
    const y = m.shinR * 0.95;
    put(a, HIP, 0, m.thighR * 1.02, -0.04);
    put(a, HROT, -0.2, 0, 0);
    put(a, SP, -0.16, 0, 0);
    put(a, HD, 0.18, 0, 0.05 * Math.sin(o.t * 0.4 + o.seed));
    put(a, AL, 0.03, y, L * 0.93);
    put(a, AR, -0.012, y + m.shinR * 1.5, L * 0.88);
    put(a, KL, 0.25, 1, 0);
    put(a, KR, -0.25, 1, 0);
    const goyang = 0.12 * Math.sin(o.t * 1.6 + o.seed) * smooth01(Math.sin(o.t * 0.31 + o.seed) * 2);
    put(a, FL, -0.18, 0.2, 0);
    put(a, FR, -0.12 + goyang, -0.12 + goyang, 0);
    put(a, TL, m.sw * 1.42, TEBAL, -m.sw * 1.85);
    put(a, TR, -m.sw * 1.42, TEBAL, -m.sw * 1.85);
    put(a, EL, 0.35, 0, -1);
    put(a, ER, -0.35, 0, -1);
  },

  /** Lutut dipeluk. */
  peluk(m, a, o) {
    dasar(m, a);
    const L1 = m.hipY - m.kneeY;
    put(a, HIP, 0, m.thighR * 1.02, -0.05);
    put(a, SP, 0.2 + 0.03 * Math.sin(o.t * 0.6 + o.seed), 0, 0);
    put(a, HD, -0.1, 0, 0);
    put(a, AL, m.hipX * 0.85, ANKLE, L1 * 0.95);
    put(a, AR, -m.hipX * 0.85, ANKLE, L1 * 0.95);
    put(a, KL, 0.05, 1, 0.2);
    put(a, KR, -0.05, 1, 0.2);
    diLutut(m, a, true, TL, -m.hipX * 0.7, -0.028, m.shinR + 0.022);
    diLutut(m, a, false, TR, m.hipX * 0.7, -0.052, m.shinR + 0.024);
    put(a, EL, 1, -0.35, 0);
    put(a, ER, -1, -0.35, 0);
  },

  /** Satu lutut tegak, lengan di atasnya; kaki lain terlipat. */
  lututSatu(m, a, o) {
    dasar(m, a);
    const L1 = m.hipY - m.kneeY;
    const L = m.kneeY - ANKLE;
    put(a, HIP, 0, m.thighR * 1.02, -0.04);
    put(a, HROT, -0.05, 0, 0);
    put(a, SP, 0.02 + 0.02 * Math.sin(o.t * 0.5 + o.seed), 0, -0.05);
    put(a, AL, m.hipX * 1.25, ANKLE, L1 * 0.86);
    put(a, KL, 0.12, 1, 0.2);
    put(a, AR, 0.004, m.shinR * 0.95, L * 0.7);
    put(a, KR, -1, 0.1, 0.35);
    put(a, FR, 0.25, 1.2, -0.5);
    diLutut(m, a, true, TL, 0.0, m.shinR + 0.012, 0.055);
    put(a, EL, 1, 0.1, -0.2);
    put(a, TR, -m.sw * 1.5, TEBAL, -m.sw * 1.0);
    put(a, ER, -0.4, 0, -1);
  },

  /** Jongkok, lengan bertumpu di lutut. */
  jongkok(m, a, o) {
    dasar(m, a);
    const L1 = m.hipY - m.kneeY;
    put(a, HIP, 0, ANKLE + L1 * 0.5, -L1 * 0.42);
    put(a, HROT, 0.2, 0, 0);
    put(a, SP, 0.42 + 0.02 * Math.sin(o.t * 0.7 + o.seed), 0, 0);
    put(a, HD, -0.24, 0, 0);
    put(a, AL, m.hipX * 1.35, ANKLE, 0.012);
    put(a, AR, -m.hipX * 1.35, ANKLE, 0.012);
    put(a, KL, 0.32, 0.6, 1);
    put(a, KR, -0.32, 0.6, 1);
    put(a, FL, 0, 0.25, 0);
    put(a, FR, 0, -0.25, 0);
    diLutut(m, a, true, TL, -m.hipX * 0.85, 0.012, 0.062);
    diLutut(m, a, false, TR, m.hipX * 0.85, 0.0, 0.06);
    put(a, EL, 1, -0.5, 0);
    put(a, ER, -1, -0.5, 0);
  },

  /** Rebah telentang memandang langit, kepala di atas kedua tangan. */
  rebah(m, a, o) {
    dasar(m, a);
    const L1 = m.hipY - m.kneeY;
    const L = m.hipY - ANKLE;
    const hz = 0.14;
    put(a, HIP, 0, m.hw * 0.92, hz);
    put(a, HROT, -Math.PI / 2 + 0.05, 0, 0);
    put(a, SP, 0.03 + 0.012 * Math.sin(o.t * 1.2 + o.seed), 0, 0);
    put(a, HD, 0.16, 0, 0);
    // Kiri menapak dengan lutut tegak, kanan lurus.
    put(a, AL, m.hipX * 1.1, ANKLE, hz + L1 * 0.98);
    put(a, KL, 0.1, 1, 0.1);
    put(a, AR, -m.hipX * 1.35, m.shinR, hz + L * 0.95);
    put(a, KR, -0.2, 1, 0);
    put(a, FR, -1.1, -0.35, 0);
    diBadan(m, a, TL, m.hs * 0.55, m.headY + m.hs * 0.15, -m.hs * 0.85);
    diBadan(m, a, TR, -m.hs * 0.55, m.headY + m.hs * 0.15, -m.hs * 0.85);
    put(a, EL, 1, -0.12, 0.1);
    put(a, ER, -1, -0.12, 0.1);
  },

  /** Kedua lutut ke satu sisi, bertumpu satu tangan. */
  simpang(m, a, o) {
    dasar(m, a);
    const L1 = m.hipY - m.kneeY;
    const L2 = m.kneeY - ANKLE;
    const y = m.shinR * 0.95;
    put(a, HIP, 0.012, m.thighR * 1.02, -0.03);
    put(a, HROT, 0, 0, -0.03);
    put(a, SP, 0.02, 0.1, 0.09 + 0.02 * Math.sin(o.t * 0.45 + o.seed));
    put(a, HD, 0, -0.08, -0.06);
    put(a, AL, m.hipX * 0.1, y, L1 * 0.92);
    put(a, KL, 1, 0.1, 0.7);
    put(a, FL, 0.25, -1.1, 0.4);
    put(a, AR, -m.hipX - L2 * 0.72, y, L1 * 0.52);
    put(a, KR, 0.9, 0.3, 1);
    put(a, FR, 0.3, -1.5, 0.5);
    put(a, TL, m.sw * 1.75, TEBAL, -0.035);
    put(a, EL, 0.2, 0, -1);
    diPaha(m, a, false, TR, 0.75, 0.01, m.thighR + 0.012);
    put(a, ER, -0.8, -0.4, -0.4);
  },

  /** Jongkok sambil mengulurkan satu tangan: mengelus, memetik, memberi makan. */
  belai(m, a, o) {
    GAYA.jongkok(m, a, o);
    a[SP] += 0.1;
    a[HD] += 0.12;
    const u = o.t * 1.9 + o.seed;
    put(a, TR, -0.02 + 0.022 * Math.sin(u), 0.1 + 0.012 * Math.cos(u * 2), m.hipY * 0.82);
    put(a, ER, -0.8, -0.5, -0.2);
  },

  /** Berlutut satu kaki, mengikat tali sepatu. */
  ikat(m, a, o) {
    dasar(m, a);
    const L1 = m.hipY - m.kneeY;
    const L2 = m.kneeY - ANKLE;
    put(a, HIP, 0, m.shinR + L1 * 0.8, -0.02);
    put(a, HROT, 0.25, 0, 0);
    put(a, SP, 0.72, 0.1, 0);
    put(a, HD, 0.12, 0, 0);
    put(a, AL, m.hipX * 1.1, ANKLE, L1 * 0.72);
    put(a, KL, 0.25, 0.8, 1);
    put(a, AR, -m.hipX * 1.05, m.shinR * 1.3, L1 * 0.42 - L2);
    put(a, KR, -0.1, -0.7, 1);
    put(a, FR, 1.15, 0, 0);
    const tarik = 0.5 + 0.5 * Math.sin(o.t * 2.6 + o.seed);
    const z = L1 * 0.72 + 0.045;
    put(a, TL, m.hipX * 1.1 + 0.014 + 0.022 * tarik, ANKLE + 0.024 + 0.014 * tarik, z);
    put(a, TR, m.hipX * 1.1 - 0.014 - 0.022 * tarik, ANKLE + 0.024 + 0.014 * tarik, z);
    put(a, EL, 1, 0, -0.2);
    put(a, ER, -1, 0, -0.2);
  },

  /** Tengkurap, dagu di kedua tangan, betis berayun ke atas. */
  tengkurap(m, a, o) {
    dasar(m, a);
    const L1 = m.hipY - m.kneeY;
    const L2 = m.kneeY - ANKLE;
    const hz = -0.1;
    const y = m.hw * 0.72;
    put(a, HIP, 0, y, hz);
    put(a, HROT, Math.PI / 2 + 0.03, 0, 0);
    put(a, SP, -0.58, 0, 0);
    put(a, HD, -0.72, 0, 0.06 * Math.sin(o.t * 0.5 + o.seed));
    for (const [i, j, k, sx, u] of [
      [AL, KL, FL, 1, 0.42 * Math.sin(o.t * 1.5 + o.seed)],
      [AR, KR, FR, -1, -0.42 * Math.sin(o.t * 1.5 + o.seed)],
    ]) {
      const kz = hz - L1 * 0.97;
      put(a, i, sx * m.hipX * 0.9, m.thighR + L2 * Math.cos(u) * 0.97, kz + 0.02 + L2 * Math.sin(u) * 0.6);
      put(a, j, 0, -1, -0.8);
      put(a, k, Math.PI * 0.85 - u * 0.6, 0, 0);
    }
    diBadan(m, a, TL, m.hs * 0.42, m.headY - m.hs * 1.02, m.hs * 0.62);
    diBadan(m, a, TR, -m.hs * 0.42, m.headY - m.hs * 1.02, m.hs * 0.62);
    put(a, EL, 0.5, -1, 0.35);
    put(a, ER, -0.5, -1, 0.35);
  },

  /** Bersandar di batang pohon, satu lutut tegak, tangan di perut. */
  pohon(m, a, o) {
    dasar(m, a);
    const L1 = m.hipY - m.kneeY;
    const L = m.hipY - ANKLE;
    const napas = Math.sin(o.t * 1.1 + o.seed);
    put(a, HIP, 0, m.thighR * 1.02, 0.03);
    put(a, HROT, -0.1, 0, 0);
    put(a, SP, -0.04 + 0.018 * napas, 0, 0);
    put(a, HD, 0.26 + 0.03 * napas, 0.1, 0.1);
    put(a, AL, m.hipX * 1.1, ANKLE, 0.03 + L1 * 0.9);
    put(a, KL, 0.2, 1, 0.2);
    put(a, AR, -m.hipX * 1.2, m.shinR * 0.95, 0.03 + L * 0.95);
    put(a, KR, -0.2, 1, 0);
    put(a, FR, -0.25, -0.3, 0);
    diBadan(m, a, TL, -0.012, m.waistY + 0.012, m.sw * 0.84 + 0.03);
    diBadan(m, a, TR, 0.012, m.waistY - 0.008, m.sw * 0.84 + 0.045);
    put(a, EL, 1, -0.5, -0.3);
    put(a, ER, -1, -0.5, -0.3);
  },

  /** Berdiri menyandar, satu telapak di batang, lengan bersedekap. */
  sandarTegak(m, a, o) {
    dasar(m, a);
    const geser = 0.012 * Math.sin(o.t * 0.4 + o.seed);
    put(a, HIP, geser, m.hipY - 0.016, 0);
    put(a, HROT, -0.09, 0, 0);
    put(a, SP, 0.02, 0, -geser);
    put(a, HD, 0.06, 0, 0.04);
    put(a, AR, -m.hipX, ANKLE, 0.055);
    put(a, AL, m.hipX, ANKLE + 0.075, -0.065);
    put(a, KL, 0.1, 0.1, 1);
    put(a, FL, 0.75, 0, 0);
    sedekap(m, a);
  },

  /** Duduk tegak, tangan di pangkuan, kaki berayun kalau menjuntai. */
  pangku(m, a, o) {
    kakiBangku(m, a, o, 1);
    put(a, SP, 0.03, 0, 0);
    diPaha(m, a, true, TL, 0.62, -m.hipX * 0.5, m.thighR + 0.012);
    diPaha(m, a, false, TR, 0.55, m.hipX * 0.5, m.thighR + 0.014);
  },

  /** Kaki kanan disilangkan di atas lutut kiri, tangan bertaut di lutut. */
  silang(m, a, o) {
    kakiBangku(m, a, o, 0);
    const L1 = m.hipY - m.kneeY;
    const L2 = m.kneeY - ANKLE;
    const y = a[HIP + 1];
    put(a, HROT, -0.04, 0, 0.03);
    put(a, SP, 0.02, 0, -0.04);
    const ayun = 0.012 * Math.sin(o.t * 1.5 + o.seed);
    put(a, AR, m.hipX * 1.15, y + m.thighR * 1.5 - L2 * 0.88, L1 * 1.0 + L2 * 0.38 + ayun);
    put(a, KR, 0.12, 1, 0.35);
    put(a, FR, 0.35 + ayun * 8, 0.12, 0);
    diLutut(m, a, false, TR, -0.012, m.thighR + 0.008, -0.03);
    diLutut(m, a, false, TL, 0.026, m.thighR + 0.018, -0.02);
  },

  /** Condong ke depan, siku di paha, tangan bertaut. */
  condong(m, a, o) {
    kakiBangku(m, a, o, 0.25);
    put(a, HROT, 0.12, 0, 0);
    put(a, SP, 0.46 + 0.02 * Math.sin(o.t * 0.5 + o.seed), 0, 0);
    put(a, HD, -0.34, 0, 0);
    const L1 = m.hipY - m.kneeY;
    const y = a[HIP + 1] + m.thighR + 0.045;
    put(a, TL, 0.014, y, L1 * 1.04);
    put(a, TR, -0.014, y - 0.012, L1 * 1.01);
    put(a, EL, 1, -0.7, -0.2);
    put(a, ER, -1, -0.7, -0.2);
  },

  /** Tangan bertumpu di dudukan, bahu terangkat, kaki berayun. */
  topang(m, a, o) {
    kakiBangku(m, a, o, 1.4);
    put(a, HROT, -0.05, 0, 0);
    put(a, SP, 0.1, 0, 0.03 * Math.sin(o.t * 0.6 + o.seed));
    put(a, HD, -0.08, 0, 0);
    const y = o.seatH + 0.028;
    put(a, TL, m.hw + 0.052, y, 0.02);
    put(a, TR, -m.hw - 0.052, y, 0.02);
    put(a, EL, 0.6, 0, -1);
    put(a, ER, -0.6, 0, -1);
  },

  /** Siku di paha, dagu di tangan, melamun. */
  dagu(m, a, o) {
    GAYA.condong(m, a, o);
    a[SP] = 0.5;
    a[SP + 1] = -0.08;
    a[HD] = -0.3;
    a[HD + 2] = 0.1 + 0.02 * Math.sin(o.t * 0.4 + o.seed);
    diBadan(m, a, TR, -m.hs * 0.12, m.headY - m.hs * 1.12, m.hs * 0.62);
    put(a, ER, -0.5, -1, 0.2);
    diPaha(m, a, true, TL, 0.7, -m.hipX * 0.6, m.thighR + 0.014);
    put(a, EL, 1, -0.3, -0.3);
  },

  /** Tegak bersedekap, pergelangan kaki bersilang. */
  lipat(m, a, o) {
    GAYA.sandar(m, a, o);
    a[HROT] = -0.04;
    sedekap(m, a);
  },

  /** Bersandar ke belakang, kaki dijulurkan dan bersilang. */
  sandar(m, a, o) {
    kakiBangku(m, a, o, 0);
    const L1 = m.hipY - m.kneeY;
    const L2 = m.kneeY - ANKLE;
    put(a, HROT, -0.1, 0, 0);
    put(a, SP, -0.06, 0, 0.02 * Math.sin(o.t * 0.5 + o.seed));
    put(a, HD, 0.1, 0, 0);
    const y = Math.max(ANKLE, a[HIP + 1] - L2 * 0.72);
    put(a, AL, 0.012, y, L1 * 0.97 + L2 * 0.66);
    put(a, AR, -0.012, y + m.shinR * 1.3, L1 * 0.97 + L2 * 0.72);
    put(a, FL, -0.3, 0, 0);
    put(a, FR, -0.35, 0, 0);
    diBadan(m, a, TL, 0.02, m.hipY + 0.045, m.hw * 0.88 + 0.03);
    diBadan(m, a, TR, -0.02, m.hipY + 0.035, m.hw * 0.88 + 0.045);
    put(a, EL, 1, -0.4, -0.3);
    put(a, ER, -1, -0.4, -0.3);
  },
};

/** Kedua lengan terlipat di depan dada. */
function sedekap(m, a) {
  const y = m.waistY + (m.shoulderY - m.waistY) * 0.42;
  const z = m.sw * 0.84;
  diBadan(m, a, TL, -m.sw * 0.3, y + 0.004, z + 0.012);
  diBadan(m, a, TR, m.sw * 0.3, y - 0.004, z + 0.044);
  put(a, EL, 0.25, -1, 0);
  put(a, ER, -0.25, -1, 0);
}

/** Panggul di dudukan; telapak menapak kalau sampai, kalau tidak menjuntai. */
function kakiBangku(m, a, o, ayun) {
  dasar(m, a);
  const L1 = m.hipY - m.kneeY;
  const L2 = m.kneeY - ANKLE;
  const y = o.seatH + m.thighR * 0.85;
  const x = m.hipX * 1.12;
  put(a, HIP, 0, y, 0);
  // Paha tidak boleh turun menembus papan: kalau dudukannya sedikit saja
  // lebih tinggi dari lutut, telapaknya yang menjuntai.
  const gantung = y - L2 * 0.98 - ANKLE > m.thighR * 0.25;
  const s = gantung ? Math.sin(o.t * 1.25 + o.seed) * 0.2 * ayun : 0;
  for (const [i, sx, u] of [
    [AL, 1, s],
    [AR, -1, -s],
  ]) {
    const ky = y - L1 * (gantung ? 0.03 : 0);
    put(a, i, sx * x, Math.max(ANKLE, ky - L2 * Math.cos(u)), L1 * 0.99 - L2 * Math.sin(u) + (gantung ? 0 : 0.012));
  }
  put(a, KL, 0.06, 0.7, 1);
  put(a, KR, -0.06, 0.7, 1);
  put(a, FL, gantung ? 0.18 + s : 0, 0.08, 0);
  put(a, FR, gantung ? 0.18 - s : 0, -0.08, 0);
}

/** Tukar kiri-kanan. */
const PASANG = [
  [AL, AR],
  [KL, KR],
  [TL, TR],
  [EL, ER],
];
function cermin(a) {
  for (const [i, j] of PASANG) {
    for (let k = 0; k < 3; k++) {
      const x = a[i + k];
      const s = k === 0 ? -1 : 1;
      a[i + k] = a[j + k] * s;
      a[j + k] = x * s;
    }
  }
  for (let k = 0; k < 3; k++) {
    const x = a[FL + k];
    const s = k === 0 ? 1 : -1;
    a[FL + k] = a[FR + k] * s;
    a[FR + k] = x * s;
  }
  a[HIP] *= -1;
  for (const i of [HROT, SP, HD]) {
    a[i + 1] *= -1;
    a[i + 2] *= -1;
  }
}

/* ------------------------------------------------------------------ */
/* Pemakaian                                                           */
/* ------------------------------------------------------------------ */

const CHAIN_HIP = [B.root, B.hips];
const _mh = new Matrix4();
const _mi = new Matrix4();
const _u = new Vector3();
const _f = new Vector3();
const _n = new Vector3();
const _x = new Vector3();
const _hip = new Vector3();
const _knee = new Vector3();
const _t = new Vector3();
const _pole = new Vector3();
const _qa = new Quaternion();
const _qb = new Quaternion();
const _basis = new Matrix4();
const X_AXIS = new Vector3(1, 0, 0);

function rantai(fig, list, out) {
  out.identity();
  for (const i of list) {
    fig.bones[i].updateMatrix();
    out.multiply(fig.bones[i].matrix);
  }
  return out;
}

/**
 * Kaki dua ruas: pergelangan ke (ax, ay, az), lutut condong ke arah pole,
 * telapak diputar ke `foot` (euler ruang sosok).
 */
function reachLeg(fig, left, a, amt) {
  const b = fig.bones;
  const m = fig.m;
  const i = left ? AL : AR;
  const j = left ? KL : KR;
  const k = left ? FL : FR;
  const thigh = b[left ? B.thighL : B.thighR];
  const shin = b[left ? B.shinL : B.shinR];
  const foot = b[left ? B.footL : B.footR];
  rantai(fig, CHAIN_HIP, _mh);
  _mi.copy(_mh).invert();
  _hip.copy(thigh.position).applyMatrix4(_mh);
  lutut(m, _hip, a[i], a[i + 1], a[i + 2], a[j], a[j + 1], a[j + 2], _knee);
  _u.subVectors(_knee, _hip).normalize();
  _f.set(a[i], a[i + 1], a[i + 2]).sub(_knee).normalize();
  _u.transformDirection(_mi);
  _f.transformDirection(_mi);
  _n.crossVectors(_u, _f);
  // Kaki lurus: engsel lutut diambil dari arah lutut yang diminta.
  if (_n.lengthSq() < 1e-6) _n.crossVectors(_pole.set(a[j], a[j + 1], a[j + 2]).transformDirection(_mi), _u);
  _n.normalize();
  const bend = Math.acos(clamp(_u.dot(_f), -1, 1));
  _x.crossVectors(_u, _n);
  _basis.makeBasis(_n, _u.negate(), _x);
  _qa.setFromRotationMatrix(_basis);
  thigh.quaternion.slerp(_qa, amt);
  shin.quaternion.slerp(_qb.setFromAxisAngle(X_AXIS, bend), amt);
  // Telapak.
  thigh.updateMatrix();
  shin.updateMatrix();
  _mh.multiply(thigh.matrix).multiply(shin.matrix);
  _qa.setFromRotationMatrix(_mh).invert();
  _qb.setFromEuler(_e.set(a[k], a[k + 1], a[k + 2]));
  foot.quaternion.slerp(_qa.multiply(_qb), amt);
}

const DURASI = 1.5;
const OPSI = { t: 0, seed: 0, seatH: 0 };

function isi(m, a, gaya, sisi) {
  (GAYA[gaya] || GAYA.pangku)(m, a, OPSI);
  if (sisi < 0) cermin(a);
}

/**
 * Duduk dengan `gaya`, amt 0..1 dari berdiri. Gaya berganti dengan halus.
 * tanganL/tanganR 0..1: seberapa tangan itu ikut (0 = sedang dipakai).
 */
export function poseDuduk(fig, amt, { gaya, seatH = 0, t = 0, seed = 0, sisi = 1, tanganL = 1, tanganR = 1 }) {
  fig.seated = amt;
  if (amt <= 0.001) {
    if (fig.duduk) fig.duduk.kini = null;
    return;
  }
  const m = fig.m;
  const d = fig.duduk || (fig.duduk = { kini: null, sisi: 1, lama: null, lamaSisi: 1, sejak: 0, a: new Float32Array(N), b: new Float32Array(N), c: new Float32Array(N) });
  if (!d.kini) {
    d.kini = gaya;
    d.sisi = sisi;
    d.lama = null;
  } else if ((d.kini !== gaya || d.sisi !== sisi) && !d.lama) {
    d.lama = d.kini;
    d.lamaSisi = d.sisi;
    d.kini = gaya;
    d.sisi = sisi;
    d.sejak = t;
  }
  OPSI.t = t;
  OPSI.seed = seed;
  OPSI.seatH = seatH;
  const a = d.a;
  isi(m, a, d.kini, d.sisi);
  if (d.lama) {
    const u = (t - d.sejak) / DURASI;
    if (u >= 1 || u < 0) d.lama = null;
    else {
      isi(m, d.b, d.lama, d.lamaSisi);
      const k = smooth01(u);
      for (let i = 0; i < N; i++) a[i] = d.b[i] + (a[i] - d.b[i]) * k;
      // Kaki bergantian terangkat sedikit, badan ikut menggeser tumpuan.
      const kiri = Math.sin(Math.PI * smooth01(u * 1.5));
      const kanan = Math.sin(Math.PI * smooth01(u * 1.5 - 0.5));
      a[AL + 1] += 0.03 * kiri;
      a[AR + 1] += 0.03 * kanan;
      a[HIP + 1] += 0.012 * Math.sin(Math.PI * k);
      a[SP + 2] += 0.07 * (kanan - kiri);
    }
  }
  // Berdiri ↔ duduk: panggul turun lewat belakang, badan condong ke depan
  // mengimbangi, telapak hampir tidak bergeser sampai badannya rendah.
  const turun = smooth01(amt);
  if (amt < 0.999) {
    GAYA.berdiri(m, d.c);
    const c = d.c;
    const kaki = seatH > 0 ? turun : smooth01((amt - 0.35) / 0.65);
    for (let i = 0; i < N; i++) {
      const kk = (i >= AL && i < TL) ? kaki : turun;
      a[i] = c[i] + (a[i] - c[i]) * kk;
    }
    const tengah = Math.sin(Math.PI * turun);
    a[HIP + 2] -= 0.05 * tengah;
    a[SP] += 0.38 * tengah;
    a[HD] -= 0.2 * tengah;
  }
  const w = smooth01(amt * 5);
  const b = fig.bones;
  const hips = b[B.hips];
  hips.position.lerp(_t.set(a[HIP], a[HIP + 1], a[HIP + 2]), w);
  hips.rotation.set(
    hips.rotation.x + (a[HROT] - hips.rotation.x) * w,
    hips.rotation.y + (a[HROT + 1] - hips.rotation.y) * w,
    hips.rotation.z + (a[HROT + 2] - hips.rotation.z) * w,
  );
  b[B.spine].rotation.x += a[SP] * w;
  b[B.spine].rotation.y += a[SP + 1] * w;
  b[B.spine].rotation.z += a[SP + 2] * w;
  b[B.head].rotation.x += a[HD] * w;
  b[B.head].rotation.y += a[HD + 1] * w;
  b[B.head].rotation.z += a[HD + 2] * w;
  reachLeg(fig, true, a, w);
  reachLeg(fig, false, a, w);
  const reach = m.hs * 0.2;
  reachArm(fig, true, _t.set(a[TL], a[TL + 1], a[TL + 2]), _pole.set(a[EL], a[EL + 1], a[EL + 2]), w * tanganL, reach);
  reachArm(fig, false, _t.set(a[TR], a[TR + 1], a[TR + 2]), _pole.set(a[ER], a[ER + 1], a[ER + 2]), w * tanganR, reach);
}

/**
 * Pemilih gaya untuk yang duduk lama: sesekali ganti posisi. st menyimpan
 * { gaya, sisi, ganti }; panggil ulang() saat baru datang.
 */
export function pilihGaya(st, daftar, t, rnd) {
  if (!st.gaya || !daftar.includes(st.gaya) || t > st.ganti) {
    const lain = daftar.length > 1 ? daftar.filter((g) => g !== st.gaya) : daftar;
    st.gaya = lain[Math.floor(rnd() * lain.length) % lain.length];
    st.sisi = rnd() < 0.5 ? 1 : -1;
    st.ganti = t + 16 + rnd() * 18;
  }
  return st;
}

/* ------------------------------------------------------------------ */
/* Mengobrol                                                           */
/* ------------------------------------------------------------------ */

const GILIRAN = 5.2;

/** Giliran bicara dua orang (urut 0/1), kadang sama-sama diam. */
export function giliranObrol(t, urut) {
  const n = Math.floor(t / GILIRAN);
  const u = t / GILIRAN - n;
  if (n % 5 === 4) return 0;
  return n % 2 === urut ? smooth01(u * 8) * smooth01((1 - u) * 8) : 0;
}

const pelan = (bone, axis, v, k) => {
  bone.rotation[axis] += (v - bone.rotation[axis]) * k;
};

/**
 * Bahasa tubuh obrolan. bicara 0..1: tangan memberi isyarat menurut
 * kalimatnya (membuka, ke diri sendiri, dua tangan, menunjuk kecil);
 * mendengar 0..1: mengangguk di ujung kalimat, kepala miring.
 * sisi = tangan yang dipakai (1 kiri, −1 kanan).
 */
export function poseObrol(fig, t, seed, bicara, mendengar, sisi = -1, tangan = 1) {
  const b = fig.bones;
  if (mendengar > 0.01) {
    const u = (t + seed) % 3.4;
    const angguk = u < 1 ? Math.sin(u * Math.PI * 2) * Math.sin(u * Math.PI) : 0;
    b[B.head].rotation.x += 0.13 * angguk * mendengar;
    b[B.head].rotation.z += 0.07 * Math.sin(t * 0.33 + seed) * mendengar;
  }
  if (bicara <= 0.01) return;
  const n = Math.floor(t / 1.9);
  const u = t / 1.9 - n;
  const k = smooth01(u * 4.5) * smooth01((1 - u) * 4.5) * bicara * tangan;
  const ketuk = Math.sin(u * Math.PI * 3);
  const jenis = ((Math.imul(n + 11, 2654435761) ^ Math.imul(Math.round(seed * 10) + 5, 40503)) >>> 9) % 5;
  b[B.spine].rotation.x += 0.05 * bicara;
  b[B.spine].rotation.y += sisi * 0.06 * ketuk * k;
  b[B.head].rotation.x += 0.05 * ketuk * k;
  const satu = (s, kk) => {
    const arm = b[s > 0 ? B.armL : B.armR];
    const fore = b[s > 0 ? B.foreL : B.foreR];
    pelan(arm, 'y', 0, kk);
    pelan(fore, 'y', 0, kk);
    if (jenis === 1) {
      // Ke diri sendiri: telapak ke dada.
      pelan(arm, 'x', -0.5, kk);
      pelan(arm, 'z', s * 0.34, kk);
      pelan(fore, 'x', -1.95 + 0.06 * ketuk, kk);
      pelan(fore, 'z', -s * 0.5, kk);
    } else if (jenis === 3) {
      // Menunjuk kecil ke depan.
      pelan(arm, 'x', -0.95, kk);
      pelan(arm, 'z', s * 0.16, kk);
      pelan(fore, 'x', -0.85 - 0.16 * ketuk, kk);
      pelan(fore, 'z', 0, kk);
    } else {
      // Membuka telapak.
      pelan(arm, 'x', -0.72 - 0.1 * ketuk, kk);
      pelan(arm, 'z', s * (0.3 + 0.08 * ketuk), kk);
      pelan(fore, 'x', -1.15 + 0.16 * ketuk, kk);
      pelan(fore, 'z', s * 0.3, kk);
    }
  };
  if (jenis !== 4) satu(sisi, k);
  if (jenis === 2) satu(-sisi, k * 0.9);
}
