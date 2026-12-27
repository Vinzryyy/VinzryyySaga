/**
 * Angkot yang bisa dinaiki di enam halte Jalan Lingkar. Keadaan bersama antara
 * penggambar (LapanganSate.jsx) dan pengendali jalan (walk/PetaWalk.jsx).
 */
import { isMotionOff } from '../../../../lib/motionPref';
import { kabari } from '../walk/jelajah';
import { bandungReady, bandungToWorld, worldToBandung, BANDUNG } from './bandung';
import { buatLalin, halteDepan, majuLalin } from './lapangan';
import { mulaiNaik, sopirBercerita } from './muter';
import { HALTE, JALAN_HALF, letakRaya, maju, tinggiRaya } from './lingkar';

export const lalin = buatLalin();
const ANGKOT = lalin.filter((k) => k.jenis === 'angkot');
let terakhir = -1;

/** Satu langkah lalu lintas per frame, siapa pun yang memanggil lebih dulu. */
export function langkahLalin(t, camera, dt, onKlakson) {
  if (terakhir === t) return;
  terakhir = t;
  if (isMotionOff()) return;
  const naik = ANGKOT.find((k) => k.naik);
  const p = !naik && camera.position.y < 3.2 ? worldToBandung(camera.position.x, camera.position.z) : null;
  majuLalin(lalin, Math.min(dt, 0.05), p && [p.x, p.z]);
  for (const A of ANGKOT) {
    if (A.tunggu > 4 && !A.klakson) {
      A.klakson = true;
      onKlakson?.(A);
    } else if (A.tunggu === 0) A.klakson = false;
  }
  if (!naik) return;
  if (naik.kiri) return;
  const { h, ke } = halteDepan(naik.s);
  sopirBercerita(h, ke, t);
}

export const getarLalin = (t, i, v) => (isMotionOff() ? 0 : 0.004 * Math.sin(t * 23 + i) * (0.4 + Math.min(1, v)));

const diHalte = (h) => ANGKOT.find((A) => A.v < 0.12 && Math.min(maju(A.s, h.s), maju(h.s, A.s)) < 1.1);

// Mata penumpang di kursi depan kiri (bingkai angkot, moncong +x; sopir di kanan).
const MATA = { x: 0.13, y: 0.655, z: -0.17 };
/** Ajakan naik di tiap halte. */
export const NAIK_LANDMARKS = HALTE.map((h) => ({
  id: `duduk-angkot-${h.id}`,
  label: 'Naik angkot keliling pulau',
  ...bandungToWorld(h.tunggu.x, h.tunggu.z),
  radius: 0.9,
  lini: true,
  get mati() {
    return h.tutup || !bandungReady() || isMotionOff();
  },
}));
export const TURUN_LANDMARK = { id: 'duduk-turun', label: 'Kiri, Pak!', x: 1e6, z: 1e6, radius: 0 };

/** Tumpangan dari halte `id`, atau null bila angkotnya belum di sana (yang terdekat dipanggil). */
export function tumpangan(id) {
  const h = HALTE.find((q) => q.id === id);
  const A = diHalte(h);
  if (!A) {
    for (const k of ANGKOT) k.dipanggil = null;
    const B = ANGKOT.reduce((a, b) => (maju(b.s, h.s) < maju(a.s, h.s) ? b : a));
    B.dipanggil = h.id;
    kabari('Angkotnya menuju ke sini', 'Tunggu sebentar di halte.');
    return null;
  }
  A.dipesan = true; // jangan jalan selagi penumpang masuk
  return {
    langkah: langkahLalin,
    /** Posisi mata dan arah pandang di dunia. */
    pose(t) {
      const p = letakRaya(A.s);
      const c = Math.cos(p.yaw);
      const s = Math.sin(p.yaw);
      const w = bandungToWorld(p.x + MATA.x * c + MATA.z * s, p.z - MATA.x * s + MATA.z * c);
      return { x: w.x, y: MATA.y + tinggiRaya(p.x, p.z) + getarLalin(t, 0, A.v), z: w.z, yaw: p.yaw + BANDUNG.rotY - Math.PI / 2 };
    },
    masuk() {
      Object.assign(A, { naik: true, dipesan: false, dipanggil: null, ngetem: 0, lewat: h.id, kiri: false });
      mulaiNaik();
    },
    minta() {
      A.kiri = true;
    },
    berhenti: () => A.v < 0.03 || isMotionOff(),
    /** Turun di tepi jalan (di halte: sisi tempat menunggunya), menghadap angkotnya. */
    turun() {
      const n = HALTE.find((q) => Math.min(maju(A.s, q.s), maju(q.s, A.s)) < 2.5);
      const p = letakRaya(A.s);
      const q = letakRaya(A.s, (n?.d ?? 1) * (JALAN_HALF + 0.38));
      const w = bandungToWorld(q.x, q.z);
      const f = bandungToWorld(p.x, p.z);
      return { x: w.x, z: w.z, yaw: Math.atan2(-(f.x - w.x), -(f.z - w.z)) };
    },
    selesai() {
      Object.assign(A, { naik: false, dipesan: false, kiri: false });
      mulaiNaik(); // lembar yang baru selesai diceritakan langsung masuk buku
    },
  };
}
