/**
 * Karcis Kenangan: satu karcis untuk seluruh perjalanan. Kondektur (atau
 * kedatangan, kalau perjalanannya dilewati) melubanginya sekali per bab.
 * Disimpan di perangkat pengunjung; modul murni.
 */
import { STATIONS } from './layout';

export const KEY = 'armeniaca-karcis';
/** Bab berurutan; Stasiun Kota tidak berlubang karena dari sanalah berangkat. */
export const BAB = STATIONS.filter((S) => S.id !== 'kota').map((S) => ({ id: S.id, nama: S.name.replace(/^(Stasiun|Terminal) /, '') }));

function baca() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(v) ? BAB.map((b) => b.id).filter((id) => v.includes(id)) : [];
  } catch {
    return [];
  }
}

/** lubang: bab yang sudah dilalui. sodor: karcisnya sedang diperlihatkan. baru: lubang terakhir. */
let S = { lubang: baca(), sodor: false, baru: null };
const pendengar = new Set();
const ubah = (p) => {
  S = { ...S, ...p };
  pendengar.forEach((f) => f());
};
export const getKarcis = () => S;
export const subscribeKarcis = (f) => {
  pendengar.add(f);
  return () => pendengar.delete(f);
};
export const muatKarcis = () => ubah({ lubang: baca(), baru: null });
export const sudahLubang = (id) => id === 'kota' || S.lubang.includes(id);
export const penuh = () => S.lubang.length === BAB.length;
export function sodorkan(sodor) {
  if (S.sodor !== sodor) ubah({ sodor });
}
export function lubangi(id) {
  if (sudahLubang(id) || !BAB.some((b) => b.id === id)) return false;
  const lubang = BAB.map((b) => b.id).filter((b) => b === id || S.lubang.includes(b));
  ubah({ lubang, baru: id });
  try {
    localStorage.setItem(KEY, JSON.stringify(lubang));
  } catch {
    /* penyimpanan diblokir: karcisnya berlaku sekali kunjungan ini */
  }
  return true;
}
