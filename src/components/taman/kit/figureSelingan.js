/**
 * Gerak selingan: hal-hal kecil yang dilakukan orang saat berdiri menunggu
 * atau berjalan santai (menguap, meregang, menengok, bersin, ...). Tiap warga
 * memilih sendiri secara acak, dengan jeda acak, tidak mengulang yang baru
 * saja dilakukan, dan punya kesukaan masing-masing (dari seed-nya).
 *
 * selingan(st, fig, dt, ctx) dipanggil sekali per frame sesudah pose dasar dan
 * sebelum poseLook; mengembalikan tinggi lompatan (satuan sosok).
 */
import { Vector3 } from 'three';
import { B } from './figureKit';
import { poseLompat, poseStretch, poseWave, reachArm } from './figureMotion';

const jepit = (x) => Math.max(0, Math.min(1, x));
const halus = (x) => {
  const v = jepit(x);
  return v * v * (3 - 2 * v);
};
/** Naik di awal, turun di akhir: 0 → 1 → 0 selama [a, b] detik. */
const antara = (u, a, b, r = 0.3) => halus((u - a) / r) * halus((b - u) / r);
const _t = new Vector3();
const _p = new Vector3();
const tangan = (f, kiri, x, y, z, px, py, pz, k, r = 0) => reachArm(f, kiri, _t.set(x, y, z), _p.set(px, py, pz), k, r);
const rot = (f, i) => f.bones[i].rotation;

/**
 * lama: detik. tangan: 0 badan saja, 1 satu tangan bebas, 2 dua tangan.
 * lebar: perlu ruang di kiri-kanan. jalan: boleh sambil berjalan.
 * cocok(ctx): syarat lain. pose(f, u, k, c): u detik sejak mulai, k bobot.
 */
export const SELINGAN = {
  /** Menengok jauh ke kiri lalu ke kanan, bahu ikut. */
  tengok: {
    lama: 3.8,
    tangan: 0,
    jalan: true,
    pose(f, u, k, c) {
      const s = c.arah * (antara(u, 0.1, 1.8, 0.55) - antara(u, 1.9, 3.7, 0.55));
      rot(f, B.spine).y += 0.3 * s * k;
      rot(f, B.head).y += 0.55 * s * k;
    },
  },
  /** Bersenandung: badan bergoyang, kepala miring mengikuti. */
  senandung: {
    lama: 5.5,
    tangan: 0,
    jalan: true,
    pose(f, u, k) {
      const s = Math.sin(u * 3.4);
      rot(f, B.spine).z += 0.07 * s * k;
      rot(f, B.head).z += 0.13 * s * k;
      rot(f, B.head).x += 0.05 * Math.abs(s) * k;
      f.bones[B.smile].scale.y *= 1 + 0.35 * k;
    },
  },
  /** Berjinjit mengintip dari balik keramaian. */
  jinjit: {
    lama: 2.8,
    tangan: 0,
    pose(f, u, k, c) {
      const n = antara(u, 0.1, 2.7, 0.45) * k;
      for (const i of [B.footL, B.footR]) rot(f, i).x += 0.55 * n;
      rot(f, B.head).x -= 0.1 * n;
      rot(f, B.spine).z += 0.06 * c.arah * Math.sin(u * 2) * n;
      return 0.026 * n;
    },
  },
  /** Bersin: kepala tertarik ke belakang, lalu terangguk. */
  bersin: {
    lama: 2.3,
    tangan: 1,
    pose(f, u, k, c) {
      const siap = antara(u, 0.1, 1.05, 0.5) * k;
      const hacih = antara(u, 1.0, 1.75, 0.13) * k;
      rot(f, B.head).x += -0.24 * siap + 0.3 * hacih;
      rot(f, B.spine).x += -0.07 * siap + 0.24 * hacih;
      f.bones[B.eyes].scale.y *= 1 - 0.88 * Math.max(siap, hacih);
      mulut(f, c, antara(u, 0.55, 2.1, 0.32) * k);
    },
  },
  /** Menguap, mulut ditutup tangan, mata terpejam. */
  menguap: {
    lama: 3.2,
    tangan: 1,
    jalan: true,
    cocok: (c) => c.jam < 9 || c.jam > 18,
    pose(f, u, k, c) {
      const n = antara(u, 0.2, 2.9, 0.6) * k;
      rot(f, B.head).x -= 0.2 * n;
      rot(f, B.spine).x -= 0.05 * n;
      f.bones[B.eyes].scale.y *= 1 - 0.85 * n;
      mulut(f, c, n, 1.04);
    },
  },
  /** Meregang ke atas, condong ke dua sisi. */
  regang: {
    lama: 4.2,
    tangan: 2,
    lebar: true,
    pose(f, u, k, c) {
      const n = antara(u, 0, 4.1, 0.6) * k;
      poseStretch(f, u, n);
      const s = c.arah * Math.sin(jepit((u - 0.7) / 2.8) * Math.PI * 2) * n;
      rot(f, B.spine).z += 0.2 * s;
      rot(f, B.hips).z -= 0.04 * s;
    },
  },
  /** Tangan di pinggang, badan diputar pelan ke dua sisi. */
  putarPinggang: {
    lama: 4.4,
    tangan: 2,
    lebar: true,
    pose(f, u, k, c) {
      const n = antara(u, 0, 4.3, 0.45) * k;
      const m = f.m;
      const s = c.arah * Math.sin(jepit((u - 0.5) / 3.3) * Math.PI * 4) * n;
      for (const sx of [1, -1]) tangan(f, sx > 0, sx * (m.hw + 0.018), m.waistY - 0.035, 0.03, sx, 0, -0.45, n);
      rot(f, B.spine).y += 0.34 * s;
      rot(f, B.head).y -= 0.16 * s;
    },
  },
  /** Menyeka dahi: siang hari. */
  sekaDahi: {
    lama: 2.4,
    tangan: 1,
    jalan: true,
    cocok: (c) => c.jam > 9 && c.jam < 17 && !c.topi,
    pose(f, u, k, c) {
      const n = antara(u, 0, 2.3, 0.5) * k;
      const m = f.m;
      const sx = c.kiri ? 1 : -1;
      const x = sx * m.hs * (0.5 - 0.75 * halus((u - 0.6) / 1.0));
      tangan(f, c.kiri, x, m.headY + m.hs * 0.5, m.hs * 1.1, sx, -0.1, 0.1, n, m.hs * 0.1);
      rot(f, B.head).x -= 0.06 * n;
    },
  },
  /** Menepuk-nepuk debu dari baju. */
  tepukBaju: {
    lama: 2.8,
    tangan: 2,
    pose(f, u, k) {
      const n = antara(u, 0, 2.7, 0.4) * k;
      const m = f.m;
      for (const sx of [1, -1]) {
        const p = Math.max(0, Math.sin(u * 9 + (sx > 0 ? 0 : Math.PI)));
        tangan(f, sx > 0, sx * m.hw * 0.7, m.waistY - 0.015 - 0.03 * p, m.sw * 0.84 + 0.035 + 0.03 * (1 - p), sx, -0.3, -0.35, n);
      }
      rot(f, B.spine).x += 0.09 * n;
      rot(f, B.head).x += 0.22 * n;
    },
  },
  /** Menggosok telapak lalu meniupnya: pagi dan malam. */
  gosokTangan: {
    lama: 3.4,
    tangan: 2,
    cocok: (c) => c.jam < 8.5 || c.jam > 18.5,
    pose(f, u, k) {
      const n = antara(u, 0, 3.3, 0.45) * k;
      const m = f.m;
      const tiup = antara(u, 1.7, 3.1, 0.4);
      const y = m.waistY + (m.headY - m.hs * 1.0 - m.waistY) * (0.45 + 0.5 * tiup);
      const g = 0.013 * Math.sin(u * 13) * (1 - tiup);
      const z = m.sw * 0.84 + 0.055 + 0.035 * tiup;
      for (const sx of [1, -1]) tangan(f, sx > 0, sx * 0.016, y + sx * g, z, sx, -0.8, -0.2, n);
      rot(f, B.head).x += 0.16 * tiup * n;
      rot(f, B.spine).x += 0.04 * n;
    },
  },
  /** Berpikir: dagu di tangan, siku ditopang tangan satunya. */
  berpikir: {
    lama: 4.6,
    tangan: 2,
    pose(f, u, k, c) {
      const n = antara(u, 0, 4.5, 0.5) * k;
      const m = f.m;
      const sx = c.kiri ? 1 : -1;
      const z = m.sw * 0.84;
      tangan(f, c.kiri, sx * m.hs * 0.16, m.headY - m.hs * 1.12, m.hs * 0.95, sx * 0.3, -1, 0.15, n, m.hs * 0.2);
      tangan(f, !c.kiri, sx * m.sw * 0.35, m.waistY + 0.012, z + 0.03, -sx, -0.6, -0.2, n);
      rot(f, B.head).z -= sx * 0.09 * n;
      rot(f, B.head).x += (0.03 - 0.16 * antara(u, 2.4, 4.2, 0.4)) * n;
    },
  },
  /** Teringat sesuatu yang menyenangkan: kepalan kecil, "yes". */
  semangat: {
    lama: 1.9,
    tangan: 1,
    jalan: true,
    cocok: (c) => !c.tua,
    pose(f, u, k, c) {
      const n = antara(u, 0, 1.8, 0.28) * k;
      const m = f.m;
      const sx = c.kiri ? 1 : -1;
      const tarik = halus((u - 0.45) / 0.18);
      tangan(f, c.kiri, sx * m.sw * 0.95, m.shoulderY + 0.045 - 0.06 * tarik, m.sw + 0.05 - 0.03 * tarik, sx * 0.4, -1, -0.2, n);
      rot(f, B.spine).x += 0.07 * tarik * n;
      f.bones[B.smile].scale.x *= 1 + 0.3 * n;
    },
  },
  /** Joget kecil: lutut memantul, kepalan bergantian naik. */
  joget: {
    lama: 5,
    tangan: 2,
    lebar: true,
    cocok: (c) => !c.tua,
    pose(f, u, k) {
      const n = antara(u, 0, 4.9, 0.45) * k;
      const m = f.m;
      const s = Math.sin(u * 5.2);
      const q = 0.2 * (0.5 - 0.5 * Math.cos(u * 10.4)) * n;
      for (const [th, sh, ft] of [[B.thighL, B.shinL, B.footL], [B.thighR, B.shinR, B.footR]]) {
        rot(f, th).x -= q;
        rot(f, sh).x += q * 2;
        rot(f, ft).x -= q;
      }
      f.bones[B.hips].position.y -= m.legLen * (1 - Math.cos(q));
      rot(f, B.spine).z += 0.09 * s * n;
      rot(f, B.head).z -= 0.1 * s * n;
      for (const sx of [1, -1]) tangan(f, sx > 0, sx * (m.sw + 0.02), m.waistY + 0.05 + 0.035 * sx * s, m.sw + 0.05, sx * 0.8, -0.7, -0.3, n);
      f.bones[B.smile].scale.x *= 1 + 0.25 * n;
    },
  },
  /** Lompat bintang beberapa kali (anak-anak). */
  bintang: {
    lama: 3.4,
    tangan: 2,
    lebar: true,
    cocok: (c) => c.anak,
    pose: (f, u, k) => poseLompat(f, u, antara(u, 0, 3.4, 0.2) * k),
  },
  /** Melambai ke warga lain yang tampak di depannya (ctx.sapa = sudutnya). */
  lambai: {
    lama: 2.2,
    tangan: 1,
    jalan: true,
    cocok: (c) => c.sapa !== null,
    pose(f, u, k, c) {
      poseWave(f, u, antara(u, 0, 2.1, 0.3) * k, c.kiri);
      f.bones[B.smile].scale.x *= 1 + 0.2 * k;
    },
  },
};
export const NAMA_SELINGAN = Object.keys(SELINGAN);

/** Punggung tangan di depan mulut. */
function mulut(f, c, k, z = 1.22) {
  const m = f.m;
  const sx = c.kiri ? 1 : -1;
  tangan(f, c.kiri, sx * m.hs * 0.1, m.headY - m.hs * 0.42, m.hs * z, sx * 0.6, -1, 0.1, k, m.hs * 0.12);
}

/** Kesukaan: tiap warga lebih sering melakukan sebagian gerak (0,25 … 1,75). */
const suka = (seed, i) => {
  const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return 0.25 + 1.5 * (x - Math.floor(x));
};

export const selinganBaru = (seed = 0) => ({ seed, nama: null, u: 0, k: 0, jeda: 1 + (Math.abs(seed * 3.7) % 5), lalu: [], kiri: false, arah: 1 });

/** Lebih jarang dari yang lain, supaya tidak terasa diulang-ulang. */
const JARANG = { bersin: 0.25, lambai: 0.5, senandung: 0.6, menguap: 0.5 };

/** Gerak yang boleh dilakukan dalam keadaan ini. */
export function pilihan(ctx) {
  const bebas = (ctx.L ? 1 : 0) + (ctx.R ? 1 : 0);
  return NAMA_SELINGAN.filter((n) => {
    const g = SELINGAN[n];
    return bebas >= g.tangan && (!g.lebar || ctx.lega) && (!ctx.jalan || g.jalan) && (!g.cocok || g.cocok(ctx));
  });
}

/** Membalas lambaian: langsung melambai kalau sedang menganggur. */
export function balasLambai(st, ctx) {
  if (st.nama || !ctx.boleh || !(ctx.L || ctx.R)) return false;
  Object.assign(st, { nama: 'lambai', u: 0, k: 1, putus: false, kiri: !ctx.R });
  return true;
}

/**
 * ctx: { boleh, jalan, L, R (tangan bebas), lega, jam, tua, anak, topi,
 *        sapa (sudut ke warga lain, atau null), rnd }
 */
export function selingan(st, fig, dt, ctx) {
  const g = st.nama && SELINGAN[st.nama];
  fig.selingan = g && g.tangan ? halus(Math.min(st.u / 0.3, (g.lama - st.u) / 0.3)) * st.k : 0;
  if (!g) {
    if (!ctx.boleh) return 0;
    st.jeda -= dt;
    if (st.jeda > 0) return 0;
    const ada = pilihan(ctx).filter((n) => !st.lalu.includes(n));
    if (!ada.length) {
      st.jeda = 2;
      return 0;
    }
    const w = ada.map((n) => suka(st.seed, NAMA_SELINGAN.indexOf(n)) * (JARANG[n] ?? 1));
    let r = ctx.rnd() * w.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < ada.length - 1 && (r -= w[i]) > 0) i++;
    st.nama = ada[i];
    st.lalu = [...st.lalu, ada[i]].slice(-3);
    st.u = 0;
    st.k = 1;
    // Satu tangan: yang bebas; kalau dua-duanya bebas, acak.
    st.kiri = ctx.L && (!ctx.R || ctx.rnd() < 0.4);
    st.arah = ctx.rnd() < 0.5 ? 1 : -1;
    return 0;
  }
  st.u += dt;
  // Terputus (disapa, mulai berjalan, tangannya jadi sibuk): lepas halus.
  const penuh = g.tangan === 2 ? ctx.L && ctx.R : g.tangan === 1 ? (st.kiri ? ctx.L : ctx.R) : true;
  const terus = ctx.boleh && penuh && (!ctx.jalan || g.jalan) && (!g.lebar || ctx.lega);
  if (!terus) st.putus = true;
  st.k = st.putus ? Math.max(0, st.k - dt * 2) : 1;
  if (st.u >= g.lama || st.k <= 0) {
    st.nama = null;
    st.putus = false;
    st.jeda = 2 + ctx.rnd() * 6;
    return 0;
  }
  return g.pose(fig, st.u, halus(st.k), { kiri: st.kiri, arah: st.arah, jam: ctx.jam }) || 0;
}
