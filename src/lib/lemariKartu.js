/** Pilihan kartu Imut dan Photobooth: warna, jumlah kotak, dan muka di tiap kotak. */
import { EKSPRESI } from '../data/lemariWajah';

/** `latar` di balik bintik, `tinta` untuk tulisan, `telinga` untuk telinga beruangnya. */
export const WARNA_KARTU = [
  { id: 'pink', label: 'Pink', latar: '#ffd6e0', tinta: '#6b2a3c', telinga: '#f7a3b9' },
  { id: 'biru', label: 'Biru', latar: '#c9e6f7', tinta: '#23465e', telinga: '#8cc5e8' },
  { id: 'mint', label: 'Mint', latar: '#cdeed6', tinta: '#22503a', telinga: '#8fd0a4' },
  { id: 'ungu', label: 'Ungu', latar: '#ddd3fb', tinta: '#43327a', telinga: '#b3a0ee' },
  { id: 'kuning', label: 'Kuning', latar: '#ffe9a6', tinta: '#65430f', telinga: '#f6c453' },
  { id: 'peach', label: 'Peach', latar: '#ffd9bf', tinta: '#6d3520', telinga: '#f6a77c' },
];
export const warnaKartu = (id) => WARNA_KARTU.find((w) => w.id === id) || WARNA_KARTU[0];

/** Photobooth: seluruh badan + 3 muka (bawaan, supaya bajunya terlihat), 2 × 2, atau 3 × 3 muka. */
export const KOTAK = [3, 4, 9];
const LUCU = ['kucing', 'ngakak', 'gembung', 'melet', 'terpukau', 'juling', 'mewek', 'bengong', 'lapar'];
const ada = (id) => EKSPRESI.some((e) => e.id === id);

/** Muka di tiap kotak: pilihan pemain (`muka`), atau ekspresi Eli sekarang lalu yang lucu-lucu. */
export const wajahBooth = (ekspresi, muka = null, kotak = 3) => {
  // Di isi 3, ekspresi Eli sekarang sudah dipakai foto seluruh badannya.
  const lucu = LUCU.filter((e) => e !== ekspresi);
  const bawaan = kotak === 3 ? lucu : [ekspresi, ...lucu];
  return Array.from({ length: kotak }, (_, i) => (ada(muka?.[i]) ? muka[i] : bawaan[i]));
};
/** `kotak` muka berbeda secara acak. */
export const acakMuka = (kotak, acak = Math.random) => {
  const sisa = EKSPRESI.map((e) => e.id);
  return Array.from({ length: kotak }, () => sisa.splice(Math.floor(acak() * sisa.length), 1)[0]);
};

const KEY = 'armeniaca_lemari_kartu';
export const bacaKartu = () => {
  let v = null;
  try {
    v = JSON.parse(localStorage.getItem(KEY));
  } catch {
    // Penyimpanan ditutup atau rusak: pakai bawaan.
  }
  return {
    warna: warnaKartu(v?.warna).id,
    kotak: KOTAK.includes(v?.kotak) ? v.kotak : 3,
    muka: Array.isArray(v?.muka) ? v.muka.slice(0, 9).map((m) => (ada(m) ? m : null)) : null,
  };
};
export const tulisKartu = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    // Pilihannya tetap berlaku sampai halaman ditutup.
  }
};
