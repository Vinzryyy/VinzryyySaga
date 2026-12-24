/**
 * Mesin kecil untuk cerita berjejak (Langit Biru, Mimpi, Terminal Senja):
 * penyimpan keadaan, telapak kaki di antara perhentian, dan syarat tiba.
 * Modul murni. Perhentian: { id, x, z, r, via, judul, teks, butuh(state) }.
 */
import { STATIONS, linimasaGroundY, stationToWorld } from './layout';

/** (x, z) di bingkai lokal stasiun `id` → [x, z] dunia. */
export const diStasiun = (id) => {
  const S = STATIONS.find((s) => s.id === id);
  return (x, z) => Object.values(stationToWorld(S, x, z));
};
export const titik = ([x, z]) => ({ x, z });

/** Telapak [x, y, z, arah, perhentian tujuan]; via: null = tanpa jejak. */
export function buatTelapak(langkah) {
  const out = [];
  for (let k = 1; k < langkah.length; k++) {
    if (!langkah[k].via) continue;
    const pts = [[langkah[k - 1].x, langkah[k - 1].z], ...langkah[k].via, [langkah[k].x, langkah[k].z]];
    let sisa = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dz = pts[i + 1][1] - pts[i][1];
      const l = Math.hypot(dx, dz);
      if (l < 1e-6) continue;
      let d = sisa;
      for (; d < l; d += 0.2) {
        const s = out.length % 2 ? 0.06 : -0.06;
        const x = pts[i][0] + (dx * d - dz * s) / l;
        const z = pts[i][1] + (dz * d + dx * s) / l;
        out.push([x, Math.max(0, linimasaGroundY(x, z) ?? 0) + 0.042, z, Math.atan2(dx, dz), k]);
      }
      sisa = d - l;
    }
  }
  return out;
}

/** Keadaan satu cerita. AWAL tanpa at/teks; keduanya selalu ada. */
export function buatJejak(langkah, AWAL) {
  const awal = { at: -1, teks: null, usai: false, padam: false, ...AWAL };
  let state = awal;
  const pendengar = new Set();
  const get = () => state;
  const set = (next) => {
    state = { ...state, ...next };
    for (const fn of pendengar) fn();
  };
  return {
    get,
    set,
    subscribe(fn) {
      pendengar.add(fn);
      return () => pendengar.delete(fn);
    },
    reset: () => set(awal),
    /** Sudah melewati perhentian `id`? */
    lewat: (id, s = state) => s.at >= langkah.findIndex((l) => l.id === id),
    /** Perhentian berikutnya tercapai di (x, z)? */
    sampai(x, z) {
      const T = langkah[state.at + 1];
      if (!T || Math.hypot(T.x - x, T.z - z) > T.r || (T.butuh && !T.butuh(state))) return null;
      set({ at: state.at + 1, teks: T });
      return T;
    },
  };
}
/** Kalimat sebelumnya sudah selesai dibaca. */
export const tenang = (s) => !s.teks;
