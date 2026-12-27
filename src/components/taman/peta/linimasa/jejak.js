/**
 * Jejak kaki kecil di Pulau Bandung: satu hari Helisma sepulang sekolah,
 * dijalani bukan dibaca. Tiap perhentian memunculkan satu kalimat Eli di layar
 * dan menyalakan jejak berikutnya; di akhir, panggung kecilnya menari rampak.
 *
 * Modul murni. Kalimat bertanda kutip persis seperti tweet @H_EliJKT48;
 * selebihnya suara Armeniaca. Koordinat lokal Pulau Bandung.
 */
import { JPO, TARI, bandungH, diJalan, stasiunY } from './bandung';

const OKT = '25 Oktober 2026';
/** Sela di bibir panggung, di antara kendang dan papan nama Jl. Braga. */
const SELA = -3.42;
/** Urutan perhentian; `via` = belokan dari perhentian sebelumnya. */
export const LANGKAH = [
  { id: 'mulai', x: TARI.x, z: TARI.z, r: 1.9, teks: 'Ada jejak kaki kecil menuju jalan toko. Ikuti, yuk.' },
  { id: 'jembatan', x: JPO.x, z: JPO.z, r: 0.8, via: [[SELA, -3.75], [-4.3, -2.9]], teks: 'Jejaknya berhenti sebentar di kolong jembatan. Ada pesan di dindingnya.' },
  // Menyambung kalimat di kereta: "... buat pulang paling cepet".
  { id: 'pulang', x: 0.75, z: -3.2, r: 0.75, via: [[-4.4, -2.4], [-2.6, -3.0]], judul: 'Sepulang sekolah', kutip: 'biar bisa cpt cpt buat ke sanggar', tanggal: OKT },
  { id: 'cermin', x: 3.4, z: -2.1, r: 0.75, via: [[2.9, -3.2], [3.4, -2.9]], judul: 'Di depan kaca toko kain', kutip: 'harus bisa makeup sendiri sanggul dll', tanggal: '22 Mei 2019' },
  { id: 'sanggar', x: 4.0, z: -6.6, r: 0.8, via: [[4.1, -3.1], [5.25, -3.7], [5.45, -5.4], [4.9, -6.4]], judul: 'Di sanggar', kutip: 'Belajar koreo baru, ikut jam tambahan', tanggal: OKT },
  { id: 'intip', x: 2.05, z: -5.3, r: 0.7, via: [[2.8, -6.75], [2.2, -6.0]], judul: 'Dari balik dinding bambu', kutip: 'ngintip koreo biar bisa ikut kelas senior', tanggal: OKT },
  { id: 'rampak', x: SELA, z: -3.75, r: 0.7, via: [[1.75, -4.3], [1.08, -3.95], [1.1, -3.3], [-2.4, -2.95], [-3.3, -3.05]], judul: 'Menari ramai-ramai', kutip: 'berasa lagi jadi anggota idol grup', tanggal: OKT },
  // Titik naik kereta ke Pulau Tunas (jadwalKereta.js, PERON).
  { id: 'berangkat', x: -4.19, z: -8.53, r: 0.75, via: [[-3.49, -4.34], [-3.4, -5.0], [TARI.x, -6.2], [TARI.x, -8.1], [-3.6, -8.25]], teks: 'Jejaknya berakhir di tepi peron, tepat di depan pintu kereta.' },
];
/** Dua telapak terakhir, sampai ke bibir peron. */
const BIBIR = [-4.19, -8.72];
/** Sesudah tarian ramai-ramai. */
export const SAMBUNG = { id: 'sambung', teks: 'Jejaknya belum selesai. Sekarang ia menuju kereta.' };
export const PENUTUP = { id: 'penutup', teks: 'Bertahun-tahun kemudian, ia benar-benar jadi anggota idol grup.' };
export const LAMA_TEKS = 8.5;
export const LAMA_RAMPAK = 24;

const lantai = (x, z) => (Math.hypot(x - TARI.x, z - TARI.z) < TARI.r ? TARI.floor + 0.014 : diJalan(x, z) ? 0.056 : (stasiunY(x, z) ?? bandungH(x, z)) + 0.014);

/** Telapak [x, y, z, arah, perhentian tujuan]; kiri dan kanan bergantian. */
export const TELAPAK = (() => {
  const out = [];
  for (let k = 1; k < LANGKAH.length; k++) {
    const from = k === 1 ? { x: SELA, z: -4.05 } : LANGKAH[k - 1];
    const pts = [[from.x, from.z], ...LANGKAH[k].via, [LANGKAH[k].x, LANGKAH[k].z]];
    if (k === LANGKAH.length - 1) pts.push(BIBIR);
    let carry = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const dx = pts[i + 1][0] - ax;
      const dz = pts[i + 1][1] - az;
      const l = Math.hypot(dx, dz);
      let d = carry;
      for (; d < l; d += 0.2) {
        const s = out.length % 2 ? 0.06 : -0.06;
        const x = ax + (dx * d - dz * s) / l;
        const z = az + (dz * d + dx * s) / l;
        out.push([x, lantai(x, z), z, Math.atan2(dx, dz), k]);
      }
      carry = d - l;
    }
  }
  return out;
})();

// ------------------------------------------------------------ keadaan

// at: perhentian terakhir yang dicapai (-1 belum mulai); teks: yang sedang tampil.
let state = { at: -1, teks: null, rampak: false };
const listeners = new Set();
export const getJejak = () => state;
export function subscribeJejak(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setJejak(next) {
  state = { ...state, ...next };
  for (const fn of listeners) fn();
}
export const resetJejak = () => setJejak({ at: -1, teks: null, rampak: false });

/** Pengunjung di (x, z) lokal: perhentian berikutnya tercapai? */
export function sampai(x, z) {
  const k = state.at + 1;
  const T = LANGKAH[k];
  if (!T || Math.hypot(T.x - x, T.z - z) > T.r) return null;
  setJejak({ at: k, teks: T, rampak: T.id === 'rampak' || state.rampak });
  return T;
}
