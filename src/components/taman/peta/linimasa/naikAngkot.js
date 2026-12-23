/**
 * Angkot yang bisa dinaiki di lapangan Gedung Sate. Keadaan bersama antara
 * penggambar (LapanganSate.jsx) dan pengendali jalan (walk/PetaWalk.jsx).
 */
import { isMotionOff } from '../../../../lib/motionPref';
import { kabari } from '../walk/jelajah';
import { LAPANGAN, bandungReady, bandungToWorld, titikLingkar, worldToBandung, BANDUNG } from './bandung';
import { HALTE, buatLalin, letakLalin, majuLalin } from './lapangan';

export const lalin = buatLalin();
const A = lalin[0];
let terakhir = -1;

/** Satu langkah lalu lintas per frame, siapa pun yang memanggil lebih dulu. */
export function langkahLalin(t, camera, dt, onKlakson) {
  if (terakhir === t) return;
  terakhir = t;
  if (isMotionOff()) return;
  const p = !A.naik && camera.position.y < 1.6 ? worldToBandung(camera.position.x, camera.position.z) : null;
  majuLalin(lalin, Math.min(dt, 0.05), p && [p.x, p.z]);
  if (A.tunggu > 4 && !A.klakson) {
    A.klakson = true;
    onKlakson?.(A);
  } else if (A.tunggu === 0) A.klakson = false;
}

export const getarLalin = (t, i, v) => (isMotionOff() ? 0 : 0.004 * Math.sin(t * 23 + i) * (0.4 + v));

const [hx, hz] = titikLingkar(HALTE, 0.8);
/** Dekat halte dan pelan: pintunya bisa dinaiki. */
export function angkotDiHalte() {
  const p = letakLalin(A.a);
  const [tx, tz] = titikLingkar(HALTE);
  return A.v < 0.12 && Math.hypot(p.x - tx, p.z - tz) < 1.3;
}

// Mata penumpang di kursi depan kiri (bingkai angkot, moncong +x; sopir di kanan).
const MATA = { x: 0.13, y: 0.655, z: -0.17 };
const halte = bandungToWorld(hx, hz);
export const NAIK_LANDMARK = {
  id: 'duduk-angkot',
  label: 'Naik angkot',
  x: halte.x,
  z: halte.z,
  radius: 0.8,
  lini: true,
  get mati() {
    return !bandungReady() || isMotionOff();
  },
};
export const TURUN_LANDMARK = { id: 'duduk-turun', label: 'Kiri, Pak!', x: 1e6, z: 1e6, radius: 0 };

/** Tumpangan untuk pengendali jalan, atau null bila angkotnya belum di halte. */
export function tumpangan() {
  if (!angkotDiHalte()) {
    A.dipanggil = true;
    kabari('Angkotnya menuju ke sini', 'Tunggu sebentar di halte.');
    return null;
  }
  A.dipesan = true; // jangan jalan selagi penumpang masuk
  return {
    langkah: langkahLalin,
    /** Posisi mata dan arah pandang di dunia. */
    pose(t) {
      const p = letakLalin(A.a);
      const c = Math.cos(p.yaw);
      const s = Math.sin(p.yaw);
      const w = bandungToWorld(p.x + MATA.x * c + MATA.z * s, p.z - MATA.x * s + MATA.z * c);
      return { x: w.x, y: MATA.y + 0.052 + getarLalin(t, 0, A.v), z: w.z, yaw: p.yaw + BANDUNG.rotY - Math.PI / 2 };
    },
    masuk() {
      Object.assign(A, { naik: true, dipesan: false, dipanggil: false, ngetem: 0, lewat: true, kiri: false });
    },
    minta() {
      A.kiri = true;
    },
    berhenti: () => A.v < 0.03 || isMotionOff(),
    /** Turun di trotoar luar, menghadap air mancur. */
    turun() {
      const w = bandungToWorld(...titikLingkar(A.a, 0.86));
      const f = bandungToWorld(LAPANGAN.x, LAPANGAN.z);
      return { x: w.x, z: w.z, yaw: Math.atan2(-(f.x - w.x), -(f.z - w.z)) };
    },
    selesai() {
      Object.assign(A, { naik: false, dipesan: false, kiri: false });
    },
  };
}
