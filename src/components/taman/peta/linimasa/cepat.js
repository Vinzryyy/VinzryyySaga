/**
 * Jadwal kereta cepat dan tumpangannya: bolak-balik sendiri antara dua peron,
 * datang kalau dipanggil, dan berangkat begitu pengunjung duduk.
 */
import { isMotionOff } from '../../../../lib/motionPref';
import { kabari } from '../walk/jelajah';
import { HENTI, PERON, PERON_DI, cepatAt, cepatReady, diPeronKe } from './cepatRel';

// ------------------------------------------------------------ jadwal

export const LAMA_CEPAT = 13; // detik sekali jalan
const NGETEM = 16; // menunggu di peron sebelum berangkat sendiri
/** naik = tujuan pengunjung yang sedang menumpang. di = peron tempatnya berhenti; kalau berjalan, null dan u = 0..1 menuju `ke`. */
export const K = { di: 'bandung', ke: null, u: 0, s: HENTI.bandung, jeda: 0, laju: 0, dipanggil: null, naik: null, dipesan: false };
const lain = (id) => (id === 'bandung' ? 'tunas' : 'bandung');
/** Berangkat dan mengerem halus, tengahnya berkecepatan tetap. */
const luncur = (f, A = 0.32) => {
  const v = 1 / (1 - A);
  return f < A ? (v * f * f) / (2 * A) : f > 1 - A ? 1 - (v * (1 - f) ** 2) / (2 * A) : v * (f - A / 2);
};
export function majuCepat(dt) {
  const s0 = K.s;
  if (K.di) {
    K.jeda += dt;
    const berangkat = K.dipesan ? false : K.naik ? K.di !== K.naik && K.jeda > 1.6 : (K.dipanggil && K.dipanggil !== K.di) || K.jeda > NGETEM;
    if (berangkat) Object.assign(K, { ke: lain(K.di), di: null, u: 0 });
  } else {
    K.u = Math.min(1, K.u + dt / LAMA_CEPAT);
    const [a, b] = [HENTI[lain(K.ke)], HENTI[K.ke]];
    K.s = a + (b - a) * luncur(K.u);
    if (K.u >= 1) tibaDi(K.ke);
  }
  K.laju = dt > 0 ? Math.abs(K.s - s0) / dt : 0;
}
function tibaDi(id) {
  Object.assign(K, { di: id, ke: null, u: 0, s: HENTI[id], jeda: 0, laju: 0 });
  if (K.dipanggil === id) K.dipanggil = null;
}
let terakhir = -1;
/** Satu langkah per bingkai, siapa pun yang memanggil lebih dulu. */
export function langkahCepat(t, dt) {
  if (t === terakhir) return;
  terakhir = t;
  if (!isMotionOff()) majuCepat(Math.min(dt, 0.1));
}
/** Detik sampai kereta berhenti di peron `id`, kalau dipanggil sekarang. */
export const tungguCepat = (id) => (K.di === id ? 0 : K.di ? LAMA_CEPAT : Math.ceil((1 - K.u) * LAMA_CEPAT + (K.ke === id ? 0 : LAMA_CEPAT)));

// ------------------------------------------------------------ menumpang

/** Kursi pengunjung di gerbong tengah (bingkai gerbong: +z ke Tunas, +x kiri arah itu = sisi peron). */
export const KURSI_CEPAT = { x: 0.2, y: 1.02, z: -0.12 };
export const CEPAT_LANDMARKS = [
  ...['bandung', 'tunas'].map((id) => ({
    id: `duduk-cepat-${id}`,
    label: `Kereta cepat ke ${id === 'bandung' ? 'Jakarta · Pulau Tunas' : 'Bandung'}`,
    ...diPeronKe(PERON_DI[id], 0.3, 0.95),
    radius: 1.15,
    lini: true,
    get mati() {
      return !cepatReady();
    },
  })),
  { id: 'duduk-sampai', label: 'Langsung sampai', x: 1e6, z: 1e6, radius: 0 },
];

/** Tumpangan untuk pengendali jalan, atau null bila keretanya belum di peron ini. */
export function tumpanganCepat(dari) {
  const ke = lain(dari);
  if (K.di !== dari) {
    if (isMotionOff()) tibaDi(dari);
    else {
      K.dipanggil = dari;
      kabari('Kereta cepatnya sedang ke sini', `Sekitar ${tungguCepat(dari)} detik lagi.`);
      return null;
    }
  }
  K.dipesan = true; // jangan jalan selagi penumpang masuk
  let lompat = false;
  return {
    cepat: true,
    langkah: (t, camera, dt) => langkahCepat(t, dt),
    pose(t) {
      const p = cepatAt(K.s);
      const { x, y, z } = KURSI_CEPAT;
      const goyang = isMotionOff() ? 0 : 0.0016 * Math.sin(t * 17) * Math.min(1, K.laju / 3);
      // Kiri arah (dx, dz) = (dz, −dx); pandangan awal serong ke jendela kiri, ke arah jalannya.
      return { x: p.x + p.dz * x + p.dx * z, y: y + goyang, z: p.z - p.dx * x + p.dz * z, yaw: Math.atan2(-p.dx, -p.dz) + (ke === 'tunas' ? 0.95 : 2.2) };
    },
    masuk() {
      Object.assign(K, { naik: ke, dipesan: false, jeda: 0, dipanggil: null });
      if (isMotionOff()) tibaDi(ke);
    },
    minta() {
      lompat = true;
    },
    tiba: () => K.di === ke && (K.jeda > 0.9 || isMotionOff()),
    berhenti: () => lompat || K.di === ke,
    turun() {
      if (K.di !== ke) tibaDi(ke);
      const S = PERON_DI[ke];
      const a = diPeronKe(S, 0.95, 1.1);
      const b = diPeronKe(S, S.tx, PERON.z1 + S.run);
      return { x: a.x, z: a.z, yaw: Math.atan2(-(b.x - a.x), -(b.z - a.z)) };
    },
    selesai() {
      Object.assign(K, { naik: null, dipesan: false, jeda: 0 });
    },
  };
}
