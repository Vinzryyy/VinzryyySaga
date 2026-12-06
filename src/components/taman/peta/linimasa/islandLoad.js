/**
 * Muat model per pulau (Tahap 5). Model stasiun dan bangunan bab dipecah satu
 * GLB per pulau; pulau yang didekati kamera (radius NEAR) langsung dimuat,
 * sisanya menyusul satu per satu dari yang terdekat, berjeda, supaya unduhan
 * dan unggah tekstur ke GPU tidak menumpuk sekaligus. Sekali dimuat, tetap.
 */
import { ISLANDS } from './layout';

export const LOAD_ISLANDS = ['tunas', 'sorot', 'langit', 'mimpi'];
const CENTER = Object.fromEntries(ISLANDS.filter((I) => LOAD_ISLANDS.includes(I.id)).map((I) => [I.id, I]));

let enabled = new Set();
const listeners = new Set();
export const getIslandLoad = () => enabled;
export function subscribeIslandLoad(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function enable(id) {
  if (enabled.has(id)) return;
  enabled = new Set(enabled).add(id);
  for (const fn of listeners) fn();
}
export function resetIslandLoad() {
  enabled = new Set();
  for (const fn of listeners) fn();
}

/**
 * Dipanggil tiap bingkai dengan posisi kamera dan waktu (detik).
 * near: radius langsung-muat; first: jeda sebelum muat latar pertama;
 * gap: jeda antar-pulau di latar.
 */
export function makeIslandLoader({ near = 16, first = 2, gap = 3 } = {}) {
  let t0 = null;
  let last = -Infinity;
  let check = 0;
  return (x, z, t) => {
    if (t0 === null) t0 = t;
    if (t < check) return;
    check = t + 0.4;
    const rest = LOAD_ISLANDS.filter((id) => !enabled.has(id) && CENTER[id])
      .map((id) => ({ id, d: Math.hypot(CENTER[id].x - x, CENTER[id].z - z) }))
      .sort((a, b) => a.d - b.d);
    if (!rest.length) return;
    for (const r of rest) if (r.d < near) enable(r.id);
    if (t - t0 > first && t - last > gap && !enabled.has(rest[0].id)) {
      enable(rest[0].id);
      last = t;
    }
  };
}
