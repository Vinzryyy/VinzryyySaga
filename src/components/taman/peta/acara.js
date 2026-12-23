/**
 * Acara harian kota (WIB). Senin sampai Jumat: malam lentera di Telaga.
 * Sabtu dan Minggu: pasar malam di jalan Gerbang. Jam buka kios juga di sini,
 * supaya penjual, penutup kios, dan ajakan mencicipi selalu sepakat.
 *
 * Dev saja: window.__setTownHari(6) memaksa hari (0 = Minggu, null = asli).
 */
import { townHour } from './dayClock';

let devHari = null;
let fmt = null;
const NAMA = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Hari WIB: 0 = Minggu … 6 = Sabtu. */
export function hariWIB(kini = new Date()) {
  if (devHari !== null) return devHari;
  fmt ??= new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'short' });
  return Math.max(0, NAMA.indexOf(fmt.format(kini)));
}
if (import.meta.env?.DEV && typeof window !== 'undefined') {
  window.__setTownHari = (h) => {
    devHari = h ?? null;
  };
}

export const ACARA = {
  lentera: { id: 'lentera', nama: 'Malam Lentera', jam: [18.5, 22], kabar: 'Mulai 18.30 di Telaga. Siapa saja boleh melepas satu lentera.' },
  pasar: { id: 'pasar', nama: 'Pasar Malam', jam: [18.5, 22], kabar: 'Kios buka sampai 22.00, lampionnya menyala sepanjang jalan Gerbang.' },
};
export const akhirPekan = (hari = hariWIB()) => hari === 0 || hari === 6;
export const acaraHariIni = (hari = hariWIB()) => (akhirPekan(hari) ? ACARA.pasar : ACARA.lentera);
/** Acara `id` sedang berlangsung? */
export function berlangsung(id, jam = townHour(), hari = hariWIB()) {
  const A = acaraHariIni(hari);
  return A.id === id && jam >= A.jam[0] && jam < A.jam[1];
}

/** Kios buka dari pagi sampai petang; di akhir pekan sampai pasar malam usai. */
export const kiosBuka = (jam = townHour(), hari = hariWIB()) => jam >= 6.5 && jam < (akhirPekan(hari) ? 22 : 18.5);

/** Dagangan tiap lapak: urutannya sama dengan LAPAK di town/tataLetak.js. */
export const CICIPAN = [
  { nama: 'Jeruk kios merah', kata: 'Manis di gigitan pertama, asamnya datang belakangan.' },
  { nama: 'Sate bakar', kata: 'Masih berasap. Penjualnya bilang tiup dulu, jangan buru-buru.' },
  { nama: 'Selai aprikot', kata: 'Sesendok di atas roti hangat. Rasanya seperti sore.' },
  { nama: 'Apel kebun', kata: 'Renyah, dan suaranya bikin orang sebelah menoleh.' },
  { nama: 'Dango dan teh', kata: 'Tiga bulatan kenyal, satu cangkir hangat. Pas untuk berhenti sebentar.' },
];
const PETIKAN = [
  'Satu yang paling oranye. Kulitnya masih hangat kena matahari.',
  'Yang ini jatuh sendiri ke telapak tangan, seperti memang sudah waktunya.',
  'Kecil, tapi manisnya paling lama tinggal.',
];

let petik = 0;
const lentera = { n: 0 };
export const getLentera = () => lentera.n;

/** Isi pesan untuk ajakan `acara-*`, atau null bila bukan ajakan kota. */
export function lakukan(id) {
  if (id === 'acara-papan') {
    const A = acaraHariIni();
    return [`Malam ini: ${A.nama}`, A.kabar];
  }
  if (id === 'acara-petik') return ['Aprikot', PETIKAN[petik++ % PETIKAN.length]];
  if (id === 'acara-lentera') {
    lentera.n += 1;
    return ['Lentera dilepas', 'Ia berputar sekali, lalu bergabung dengan yang lain.'];
  }
  const C = id.startsWith('acara-cicip-') ? CICIPAN[Number(id.slice(12))] : null;
  return C ? [C.nama, C.kata] : null;
}
