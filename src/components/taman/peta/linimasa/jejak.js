/**
 * Jejak kaki kecil di Pulau Bandung: satu hari Helisma sepulang sekolah,
 * dijalani bukan dibaca. Tiap perhentian memunculkan satu kalimat Eli di layar
 * dan menyalakan jejak berikutnya; di akhir, panggung kecilnya menari rampak.
 *
 * Modul murni. Kalimat bertanda kutip persis seperti tweet @H_EliJKT48;
 * selebihnya suara Armeniaca. Koordinat lokal Pulau Bandung.
 */
import { JPO, LAPANGAN, TARI, bandungH, diJalan } from './bandung';

const OKT = '25 Oktober 2026';
/** Urutan perhentian; `via` = belokan dari perhentian sebelumnya. */
export const LANGKAH = [
  { id: 'mulai', x: TARI.x, z: TARI.z, r: 1.9, teks: 'Ada jejak kaki kecil menuju jalan toko. Ikuti, yuk.' },
  { id: 'jembatan', x: JPO.x, z: JPO.z, r: 0.8, via: [[TARI.x, -3.75], [-4.3, -2.9]], teks: 'Jejaknya berhenti sebentar di kolong jembatan. Ada pesan di dindingnya.' },
  // Menyambung kalimat di kereta: "... buat pulang paling cepet".
  { id: 'pulang', x: 0.75, z: -3.2, r: 0.75, via: [[-4.4, -2.4], [-2.6, -3.0]], judul: 'Sepulang sekolah', kutip: 'biar bisa cpt cpt buat ke sanggar', tanggal: OKT },
  { id: 'cermin', x: 3.4, z: -2.1, r: 0.75, via: [[2.9, -3.2], [3.4, -2.9]], judul: 'Di depan kaca toko kain', kutip: 'harus bisa makeup sendiri sanggul dll', tanggal: '22 Mei 2019' },
  { id: 'lapangan', x: LAPANGAN.x - 1.1, z: LAPANGAN.z, r: 0.75, via: [[4.4, -2.6], [6.6, -2.65]], teks: 'Jejaknya sampai ke air mancur, lalu berbalik. Sanggarnya sudah menunggu.' },
  { id: 'sanggar', x: 4.0, z: -6.6, r: 0.8, via: [[6.6, -2.95], [5.3, -3.2], [5.25, -3.7], [5.45, -5.4], [4.9, -6.4]], judul: 'Di sanggar', kutip: 'Belajar koreo baru, ikut jam tambahan', tanggal: OKT },
  { id: 'intip', x: 2.05, z: -5.3, r: 0.7, via: [[2.8, -6.75], [2.2, -6.0]], judul: 'Dari balik dinding bambu', kutip: 'ngintip koreo biar bisa ikut kelas senior', tanggal: OKT },
  { id: 'rampak', x: TARI.x, z: -3.8, r: 0.7, via: [[1.9, -4.3], [1.2, -3.3], [-2.4, -3.2]], judul: 'Menari ramai-ramai', kutip: 'berasa lagi jadi anggota idol grup', tanggal: OKT },
];
export const PENUTUP = { id: 'penutup', teks: 'Bertahun-tahun kemudian, ia benar-benar jadi anggota idol grup.' };
export const LAMA_TEKS = 8.5;
export const LAMA_RAMPAK = 24;

const lantai = (x, z) => (diJalan(x, z) ? 0.056 : bandungH(x, z) + 0.014);

/** Telapak [x, y, z, arah, perhentian tujuan]; kiri dan kanan bergantian. */
export const TELAPAK = (() => {
  const out = [];
  for (let k = 1; k < LANGKAH.length; k++) {
    const from = k === 1 ? { x: TARI.x, z: -4.05 } : LANGKAH[k - 1];
    const pts = [[from.x, from.z], ...LANGKAH[k].via, [LANGKAH[k].x, LANGKAH[k].z]];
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
  setJejak({ at: k, teks: T, rampak: k === LANGKAH.length - 1 });
  return T;
}
