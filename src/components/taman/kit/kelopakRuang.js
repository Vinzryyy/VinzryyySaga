/**
 * Kelopak tersembunyi di dalam ruangan: lima per ruang, keluar dari benda
 * yang disentuh (RuangSentuh.jsx). Disimpan di perangkat ini saja. Modul murni.
 */
const KEY = 'armeniaca.kelopakRuang';
/**
 * Lima kelopak tiap ruang membentuk satu bunga. petunjuk dibaca sebelum
 * ketemu, kata sesudahnya; keduanya hanya tentang benda di ruangan rekaan ini.
 * Bendanya di sanggar/layout.js dan teater/layout.js.
 */
export const RUANG_KELOPAK = {
  bandung: {
    nama: 'Pulau Bandung',
    bunga: 'Patrakomala',
    warna: '#f2553a',
    cat: '#ee3a1e',
    pijar: '#c01800',
    runcing: false,
    ajakan: 'Jelajahi pulaunya untuk mencari sisanya.',
    penutup: 'Bunga khas Kota Bandung ini mekar di dekat panggung tari, dan akan tetap di sana.',
    isi: [
      { id: 'angkot', nama: 'Kelopak angkot', petunjuk: 'Di jalan toko, ada klakson yang boleh dicoba.', kata: 'Jatuh dari atap angkot waktu klaksonnya bunyi.' },
      { id: 'gerobak', nama: 'Kelopak batagor', petunjuk: 'Dekat gapura, cari gerobak yang wajannya masih panas.', kata: 'Hampir saja ikut digoreng.' },
      { id: 'payung', nama: 'Kelopak payung', petunjuk: 'Di tempat orang ngopi, ada yang bisa berputar.', kata: 'Dari tadi ia berteduh di bawah payung.' },
      { id: 'piringan', nama: 'Kelopak piringan hitam', petunjuk: 'Di sebuah etalase, tiga lingkaran hitam menunggu diputar.', kata: 'Ikut berputar bersama lagunya.' },
      { id: 'kawah', nama: 'Kelopak puncak', petunjuk: 'Naiki tangga batunya sampai puncak.', kata: 'Hadiah untuk yang mau mendaki.' },
    ],
  },
  sanggar: {
    nama: 'Sanggar Tari',
    bunga: 'Bunga Selendang',
    warna: '#ffc247',
    cat: '#ff9d0a',
    pijar: '#d85f00',
    runcing: true,
    penutup: 'Bunganya mekar di pot sebelah cermin, dan akan tetap di sana.',
    isi: [
      { id: 'gong', nama: 'Kelopak gong', petunjuk: 'Yang dengungnya paling panjang di ruangan ini.', kata: 'Dengungnya belum habis, kelopaknya sudah di tanganmu.' },
      { id: 'selendang', nama: 'Kelopak selendang', petunjuk: 'Terselip di kain yang sewarna daun.', kata: 'Selendang hijau yang menyimpannya.' },
      { id: 'mahkota', nama: 'Kelopak mahkota', petunjuk: 'Di rak atas, ada yang ingin berputar.', kata: 'Mahkota kedua dari kiri. Sekali disentuh, ia berputar dua kali.' },
      { id: 'sepatu', nama: 'Kelopak sepatu', petunjuk: 'Di bangku dekat pintu, sepasang ingin meloncat.', kata: 'Sepatu merah muda, dan ia masih mau meloncat lagi.' },
      { id: 'tas', nama: 'Kelopak tas', petunjuk: 'Ada yang ditinggal di lantai dekat pintu.', kata: 'Terselip di saku depan tas biru.' },
    ],
  },
  teater: {
    nama: 'Gedung Teater',
    bunga: 'Bunga Panggung',
    warna: '#ff9db6',
    cat: '#ff6c94',
    pijar: '#f02860',
    runcing: false,
    penutup: 'Bunganya mekar di tepi panggung, dan akan tetap di sana.',
    isi: [
      { id: 'lentera', nama: 'Kelopak lampu gantung', petunjuk: 'Di bawah balkon kiri, satu lampu gantung menyimpan sesuatu.', kata: 'Lampu ketiga di sisi kiri. Ayunannya pelan sekali.' },
      { id: 'bunga', nama: 'Kelopak bunga logam', petunjuk: 'Bunga yang tidak pernah layu, di kanan panggung.', kata: 'Bunganya dari logam, tapi kelopak yang ini sungguhan.' },
      { id: 'sorot', nama: 'Kelopak lampu sorot', petunjuk: 'Lihat ke atas. Satu lampu di sebelah kiri suka menggeleng.', kata: 'Lampu sorot kedua dari kiri.' },
      { id: 'penonton', nama: 'Kelopak penonton', petunjuk: 'Seorang penonton berbaju biru sudah tidak sabar.', kata: 'Ia bersorak dulu, baru memberikan kelopaknya.' },
      { id: 'tirai', nama: 'Kelopak tirai', petunjuk: 'Ada yang bersembunyi di lipatan kain merah sebelah kiri.', kata: 'Jatuh dari lipatan tirai yang paling pinggir.' },
    ],
  },
};
const kunci = (ruang) => RUANG_KELOPAK[ruang].isi.map((k) => `${ruang}:${k.id}`);
const semua = new Set(Object.keys(RUANG_KELOPAK).flatMap(kunci));

const baca = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return new Set(Array.isArray(v) ? v.filter((k) => semua.has(k)) : []);
  } catch {
    return new Set();
  }
};
let state = baca();
const pendengar = new Set();
export const getKelopak = () => state;
export function subscribeKelopak(fn) {
  pendengar.add(fn);
  return () => pendengar.delete(fn);
}
export const sudah = (ruang, id) => state.has(`${ruang}:${id}`);
/** Simpan satu kelopak; true bila baru. */
export function ambilKelopak(ruang, id) {
  const k = `${ruang}:${id}`;
  if (!semua.has(k) || state.has(k)) return false;
  state = new Set(state).add(k);
  try {
    localStorage.setItem(KEY, JSON.stringify([...state]));
  } catch {
    /* cukup di kunjungan ini */
  }
  for (const fn of pendengar) fn();
  return true;
}
export const jumlahKelopak = (ruang, s = state) => kunci(ruang).filter((k) => s.has(k)).length;
export const totalKelopak = (ruang) => RUANG_KELOPAK[ruang].isi.length;
/** Kalimat untuk kartu di peta. */
export const kabarKelopak = (ruang) => {
  const n = jumlahKelopak(ruang);
  const t = totalKelopak(ruang);
  return n === t ? `${RUANG_KELOPAK[ruang].bunga} sudah mekar di dalam.` : `Kelopak tersembunyi: ${n} dari ${t}. Coba sentuh benda-benda di dalamnya.`;
};
/** Nada saat kelopak ke-n sampai: naik satu tangga tiap kelopak. */
export const NADA_KELOPAK = [523.25, 587.33, 659.25, 783.99, 1046.5];
/** Pesan untuk kelopak yang baru didapat. */
export const kabarKelopakBaru = (ruang, id) => {
  const R = RUANG_KELOPAK[ruang];
  const k = R.isi.find((q) => q.id === id);
  return jumlahKelopak(ruang) === R.isi.length ? [`${R.bunga} mekar`, R.penutup] : [k.nama, k.kata];
};
