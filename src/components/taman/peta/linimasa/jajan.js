/**
 * Jajanan hangat di Pulau Bandung: diberikan penjualnya setelah disapa,
 * dipegang di layar, dan habis pelan-pelan selama pengunjung diam atau duduk.
 * Tidak ada uang dan tidak ada yang disimpan.
 */
export const JAJAN = {
  surabi: { nama: 'Surabi hangat', teks: 'Diam sebentar, dimakan pelan-pelan.', suap: 4, habis: 'Pinggirnya memang paling enak.' },
  cuanki: { nama: 'Semangkuk cuanki', teks: 'Kuahnya panas. Paling enak dimakan sambil diam.', suap: 5, habis: 'Mangkuknya sudah dikembalikan ke Mang Cuanki.' },
  jagung: { nama: 'Jagung bakar', teks: 'Duduk di bangku panjang itu. Lampunya di depan.', suap: 6, habis: 'Sisa bonggolnya. Giginya juga hangat.' },
  bandrek: { nama: 'Segelas bandrek', teks: 'Jahenya terasa sampai ke tangan.', suap: 5, habis: 'Dinginnya sudah pergi.' },
};
export const JEDA_SUAP = 4.5; // detik diam di antara dua suapan

let state = { id: null, sisa: 0, no: 0 };
const listeners = new Set();
export const getJajan = () => state;
export function subscribeJajan(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const set = (next) => {
  state = next;
  for (const fn of listeners) fn();
};
/** Sapaan tiap penjual, supaya meja dagangannya juga bisa disentuh: id warga -> fungsi klik. */
export const PENJUAL = new Map();
const giliran = new Map();
/** Penjual `warga` memberi dagangannya; bergantian kalau punya lebih dari satu. Null: tangan masih penuh. */
export function beriJajan(warga, daftar) {
  if (state.id) return null;
  const n = giliran.get(warga) ?? 0;
  giliran.set(warga, n + 1);
  const id = daftar[n % daftar.length];
  set({ id, sisa: JAJAN[id].suap, no: state.no + 1 });
  return JAJAN[id];
}
/** Satu suapan; mengembalikan jajanan yang baru saja habis, atau null. */
export function suap() {
  if (!state.id) return null;
  if (state.sisa > 1) {
    set({ ...state, sisa: state.sisa - 1 });
    return null;
  }
  const J = JAJAN[state.id];
  set({ ...state, id: null, sisa: 0 });
  return J;
}
export const lepasJajan = () => state.id && set({ ...state, id: null, sisa: 0 });
