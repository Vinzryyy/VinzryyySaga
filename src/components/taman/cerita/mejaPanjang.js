/**
 * Meja panjang di halaman kampung (penutup cerita Tas Pos), di celah utara antara
 * dua rumah. Bingkai meja: u sepanjang meja, v menjauhi pohon. Tanpa three.js.
 */
import { KAMPUNG } from '../peta/town/tataLetak';

const ARAH = (235 * Math.PI) / 180;
const LUAR = [Math.cos(ARAH), Math.sin(ARAH)];
export const MEJA = { x: KAMPUNG.x + LUAR[0] * 1.35, z: KAMPUNG.z + LUAR[1] * 1.35, rot: Math.atan2(LUAR[0], LUAR[1]), panjang: 1.62, lebar: 0.42, tinggi: 0.38, bangku: 0.25 };
/** Titik (u, v) di bingkai meja ke dunia [x, z]. */
export const diMeja = (u, v) => {
  const c = Math.cos(MEJA.rot);
  const s = Math.sin(MEJA.rot);
  return [MEJA.x + u * c + v * s, MEJA.z - u * s + v * c];
};
const SELA = 0.37;
const V = 0.37;
const u = (i) => (i - 1.5) * SELA;
/** Para tamu: baris dalam membelakangi pohon, baris luar menghadapnya. */
export const TAMU = [
  { id: 'kota-bangku', u: u(0), v: -V, sandaran: true },
  { id: 'jual-selai', u: u(1), v: -V },
  { id: 'kampung-obrol-a', u: u(2), v: -V },
  { id: 'kampung-obrol-b', u: u(3), v: -V },
  { id: 'jual-sate', u: u(1), v: V },
  { id: 'kampung-sapu', u: u(2), v: V },
  { id: 'kota-sumur', u: u(3), v: V },
];
export const ID_TAMU = new Set([...TAMU.map((t) => t.id), 'pembuat-lentera']);
/** Pembuat lentera berdiri di ujung jauh; kursi pemain di ujung dekat. */
export const BERDIRI = { u: 1.04, v: 0 };
export const KURSI_PEMAIN = { u: u(0), v: V };
/** Sebelum bergeser, baris luar duduk renggang dan kursinya masih di kolong meja. */
export const RENGGANG = [-0.34, 0.1, 0.54];
/** Kotak yang tidak boleh dilewati warga (bingkai meja, setengah ukuran). */
export const KOTAK_MEJA = { x: MEJA.x, z: MEJA.z, rot: MEJA.rot, hu: MEJA.panjang / 2, hv: V + 0.13 };
