/**
 * Tempat singgah: kenangan kecil Eli di Bandung yang pernah ia ceritakan
 * sendiri di live. Bukan kutipan, hanya diceritakan ulang singkat (rekaman
 * teksnya otomatis), selalu dengan tanggal live-nya. Yang menyangkut keluarga
 * dan daerah rumahnya tidak dimasukkan. Boleh didatangi dengan urutan apa pun;
 * disimpan di perangkat ini saja.
 */
import { DI_SINGGAH } from './tempatMuter';

const KEY = 'armeniaca.singgah';
/** maju = jarak perhentian di depan tempatnya. */
const di = (id, maju) => {
  const { x, z, r } = DI_SINGGAH[id];
  return { x: x + Math.sin(r) * maju, z: z + Math.cos(r) * maju };
};
export const SINGGAH = [
  {
    id: 'payet',
    ...di('payet', 0.95),
    r: 0.95,
    judul: 'Rok dan manik-manik',
    teks: 'Ia bisa memayet baju, karena dulu menari Jaipong. Roknya memang harus berat.',
    sumber: 'Cerita Eli di IDN Live, 19 Juni 2025',
    petunjuk: 'Di ujung pasar kain ada rok yang belum selesai dihias.',
  },
  {
    id: 'perpisahan',
    ...di('perpisahan', 0.9),
    r: 1.3,
    judul: 'Perpisahan sekolah',
    // \u2060: judulnya tidak terpotong di akhir baris. Teksnya turun supaya papan panggungnya terbaca.
    teks: 'Di perpisahan SD, ia menari Roly\u2060-\u2060Poly bersama teman-temannya.',
    teksBawah: true,
    sumber: 'Cerita Eli di Showroom, 23 Desember 2020',
    petunjuk: 'Di padang timur ada panggung sekolah yang lampunya masih menyala.',
  },
  {
    id: 'bakso',
    ...di('bakso', 1.05),
    r: 1.05,
    judul: 'Semangkuk bakso',
    teks: 'Ada bakso langganannya sejak kecil. Yang enak banyak, tapi yang ini punya kenangan.',
    sumber: 'Cerita Eli di Showroom, 25 Agustus 2023',
    petunjuk: 'Dekat Bukit Teh ada gerobak dengan kuah yang selalu hangat.',
  },
];

/** Telapak kecil dari tepi jalan ke perhentian: [x, y, z, arah, 1]. */
export const TELAPAK_SINGGAH = SINGGAH.flatMap((T) => {
  const { r } = DI_SINGGAH[T.id];
  const [sx, sz] = [Math.sin(r), Math.cos(r)];
  return Array.from({ length: 6 }, (_, i) => {
    const d = 1.1 - i * 0.2;
    const s = i % 2 ? 0.06 : -0.06;
    return [T.x + sx * d + sz * s, 0.016, T.z + sz * d - sx * s, r + Math.PI, 1];
  });
});

function baca() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return SINGGAH.map((T) => T.id).filter((id) => Array.isArray(v) && v.includes(id));
  } catch {
    return [];
  }
}
let ada = baca();
let di_ = null; // perhentian yang sedang diinjak
const listeners = new Set();
export const getSinggah = () => ada;
export function subscribeSinggah(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setSinggah(next) {
  ada = next;
  di_ = null;
  try {
    localStorage.setItem(KEY, JSON.stringify(ada));
  } catch {
    /* cukup di kunjungan ini */
  }
  for (const fn of listeners) fn();
}
/** Pengunjung di (x, z) lokal: kalimat tempat singgah yang baru didatangi, atau null. */
export function singgahDi(x, z) {
  if (di_) {
    if (Math.hypot(di_.x - x, di_.z - z) < di_.r + 1.2) return null;
    di_ = null;
  }
  const T = SINGGAH.find((q) => Math.hypot(q.x - x, q.z - z) < q.r);
  if (!T) return null;
  if (!ada.includes(T.id)) setSinggah([...ada, T.id]);
  di_ = T;
  window.dispatchEvent(new CustomEvent('arme:singgah', { detail: T.id }));
  return { id: `singgah-${T.id}`, judul: T.judul, teks: T.teks, sumber: T.sumber, teksBawah: T.teksBawah };
}
