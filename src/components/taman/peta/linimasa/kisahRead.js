/**
 * Titik kisah yang sudah dibaca (disimpan di perangkat, tanpa akun). Cahaya
 * penunjuk di atas titik kisah padam setelah kartunya dibuka.
 */
const KEY = 'armeniaca.kisahDibaca';
const listeners = new Set();
let cache = null;

function load() {
  if (cache) return cache;
  try {
    cache = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  } catch {
    cache = new Set();
  }
  return cache;
}

let snapshot = null;
export function getKisahRead() {
  if (!snapshot) snapshot = new Set(load());
  return snapshot;
}

export function markKisahRead(id) {
  const s = load();
  if (s.has(id)) return;
  s.add(id);
  snapshot = null;
  try {
    localStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    /* penyimpanan penuh atau diblokir: cukup di memori */
  }
  for (const fn of listeners) fn();
}

export function subscribeKisahRead(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
