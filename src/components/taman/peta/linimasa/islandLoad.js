/**
 * Muat model per pulau (Tahap 5). Model stasiun dan bangunan bab dipecah satu
 * GLB per pulau; pulau yang didekati kamera (radius NEAR) langsung dimuat,
 * sisanya menyusul satu per satu dari yang terdekat, berjeda, supaya unduhan
 * dan unggah tekstur ke GPU tidak menumpuk sekaligus. Sekali dimuat, tetap.
 *
 * LOD tekstur (desktop): pulau yang jauh dari kamera memakai tekstur warna
 * setengah resolusi tanpa relief (seperti HP); pulau dalam radius lod.in
 * berganti ke tekstur penuh dan baru turun lagi setelah melewati lod.out.
 * Dari jauh mipmap memang memilih tingkat yang lebih kecil, jadi tidak
 * terlihat bedanya, tapi memori GPU tidak menampung semua tekstur penuh.
 *
 * Pulau Bandung dua bagian: 'bandung-jauh' (tanah, pohon) menyusul paling akhir
 * supaya siluetnya terlihat; 'bandung' (toko dan isinya, paling berat) hanya
 * dimuat saat didekati, tidak pernah di latar. Bagian timurnya ('bandung-timur':
 * perahu dan kios) punya pusat sendiri.
 */
import { BANDUNG, bandungToWorld } from './bandung';
import { SELATAN } from './selatan';
import { TIMUR } from './timur';
import { ISLANDS, STATIONS } from './layout';

export const LOAD_ISLANDS = ['tunas', 'sorot', 'langit', 'mimpi', 'bandung-jauh'];
const CENTER = Object.fromEntries(ISLANDS.filter((I) => LOAD_ISLANDS.includes(I.id)).map((I) => [I.id, I]));
CENTER['bandung-jauh'] = BANDUNG;
/** Radius muat 'bandung': sampai peron Stasiun Kota (22), tidak sampai tengah kota (33). */
export const BANDUNG_NEAR = 24;
export const PUSAT_TIMUR = bandungToWorld(TIMUR.x, TIMUR.z);
export const PUSAT_SELATAN = bandungToWorld(SELATAN.x, SELATAN.z);
const TIMUR_NEAR = 21;
// LOD tekstur juga untuk Stasiun Kota (tekstur 3072, selalu dimuat).
const LOD_CENTER = { ...CENTER, kota: STATIONS.find((S) => S.id === 'kota'), bandung: BANDUNG };
// Pulau Bandung lebih lebar dari pulau lain.
const LOD_PAD = { bandung: 9 };

let enabled = new Set();
let near = new Set();
const listeners = new Set();
export const getIslandLoad = () => enabled;
/** Pulau yang sedang memakai tekstur penuh (LOD dekat). */
export const getIslandNear = () => near;
export function subscribeIslandLoad(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function enable(id) {
  if (enabled.has(id)) return;
  enabled = new Set(enabled).add(id);
  for (const fn of listeners) fn();
}
function setNear(id, on) {
  if (near.has(id) === on) return;
  near = new Set(near);
  if (on) near.add(id);
  else near.delete(id);
  for (const fn of listeners) fn();
}
export function resetIslandLoad() {
  enabled = new Set();
  near = new Set();
  for (const fn of listeners) fn();
}

/**
 * Dipanggil tiap bingkai dengan posisi kamera dan waktu (detik).
 * near: radius langsung-muat; first: jeda sebelum muat latar pertama;
 * gap: jeda antar-pulau di latar. lod: { in, out } radius LOD tekstur, atau
 * null (HP: selalu tekstur kecil).
 */
export function makeIslandLoader({ near: nearR = 16, first = 2, gap = 3, lod = null } = {}) {
  let t0 = null;
  let last = -Infinity;
  let check = 0;
  return (x, z, t) => {
    if (t0 === null) t0 = t;
    if (t < check) return;
    check = t + 0.4;
    if (lod) {
      for (const [id, C] of Object.entries(LOD_CENTER)) {
        if (!C) continue;
        let d = Math.hypot(C.x - x, C.z - z);
        // Semua bagian Bandung memakai tekstur yang sama: bergantinya harus serentak.
        if (id === 'bandung') d = Math.min(d, ...[PUSAT_TIMUR, PUSAT_SELATAN].map((p) => Math.hypot(p.x - x, p.z - z)));
        d -= LOD_PAD[id] || 0;
        if (d < lod.in) setNear(id, true);
        else if (d > lod.out) setNear(id, false);
      }
    }
    if (!enabled.has('bandung') && Math.hypot(BANDUNG.x - x, BANDUNG.z - z) < BANDUNG_NEAR) enable('bandung');
    if (!enabled.has('bandung-timur') && Math.hypot(PUSAT_TIMUR.x - x, PUSAT_TIMUR.z - z) < TIMUR_NEAR) enable('bandung-timur');
    const rest = LOAD_ISLANDS.filter((id) => !enabled.has(id) && CENTER[id])
      .map((id) => ({ id, d: Math.hypot(CENTER[id].x - x, CENTER[id].z - z) }))
      .sort((a, b) => (a.id === 'bandung-jauh') - (b.id === 'bandung-jauh') || a.d - b.d);
    if (!rest.length) return;
    for (const r of rest) if (r.d < nearR) enable(r.id);
    if (t - t0 > first && t - last > gap && !enabled.has(rest[0].id)) {
      enable(rest[0].id);
      last = t;
    }
  };
}
