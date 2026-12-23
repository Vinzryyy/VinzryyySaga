/** Daftar tujuan "Pindah pulau", urut jalur kereta (murni, tanpa React/three). */
import { BANDUNG } from '../linimasa/bandung';
import { ISLANDS, STATIONS } from '../linimasa/layout';

const ISI = {
  kota: 'Kota utama',
  bandung: 'Awal cerita, kota kelahiran',
  tunas: 'Jakarta, malam pertama di panggung',
  sorot: 'Panggung konser dan seratus lampu',
  langit: 'Mercusuar dan kedai teh',
  mimpi: 'Bab terbaru',
  senja: 'Ujung jalur, tempat lentera',
};
const warna = { kota: '#e2a05f', bandung: BANDUNG.color, senja: '#e0705f', ...Object.fromEntries(ISLANDS.map((I) => [I.id, I.color])) };
const namaPulau = { kota: 'Kota Armeniaca', bandung: 'Pulau Bandung', senja: 'Terminal Senja', ...Object.fromEntries(ISLANDS.map((I) => [I.id, I.name])) };

export const TUJUAN = STATIONS.map((S) => ({ id: S.id, nama: namaPulau[S.id], isi: ISI[S.id], s: S.s, warna: warna[S.id] }));

/** Stasiun terdekat bila cukup dekat untuk disebut "di sini", selain itu null. */
export function stasiunTerdekat(x, z, batas = 9) {
  let id = null;
  let d = batas;
  for (const S of STATIONS) {
    const q = Math.hypot(S.x - x, S.z - z);
    if (q < d) [id, d] = [S.id, q];
  }
  return id;
}
