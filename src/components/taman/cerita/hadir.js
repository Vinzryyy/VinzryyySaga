/**
 * Siapa yang sedang di luar rumah. Warga yang masuk rumah (atau tidak digambar,
 * di HP) hilang dari ACTIVE; suratnya diantar ke pintunya.
 */
import { ACTIVE } from '../peta/wargaRoute';

const UID = new Map();
/** Dipanggil TownVillagers: nomor sosok tiap warga desa. */
export const catatUid = (defs, awal) => defs.forEach((d, i) => UID.set(d.id, awal + i));
/** Letak warga sekarang, atau null bila tidak di luar. */
export const letak = (id) => ACTIVE.get(UID.get(id)) ?? null;
export const diLuar = (id) => ACTIVE.has(UID.get(id));

// Siapa yang ada di rumah saat pintunya dibuka: ruang → boolean.
const DALAM = new Map();
export const catatMasuk = (ruang, ada) => DALAM.set(ruang, ada);
export const adaDiDalam = (ruang) => DALAM.get(ruang);
