/**
 * Data harapan Telaga Harapan (fungsi murni, tanpa three.js).
 *
 * Sumber: SITE_CONFIG.wishes.seeds + kiriman live Firebase. Digabung,
 * dibuang duplikatnya, diurutkan terbaru dulu, diambil 11 supaya telaga
 * tidak sesak. Harapan pertama (terbaru) jadi teratai besar "Wish utama";
 * posisi tiap teratai dihitung scene (layout.lotusAnchors).
 */
import { BLOOM_COLORS, LEAF_COLORS } from '../r3/constants';

export const MAX_WISHES = 11;
export const TELAGA_INTRO_STORAGE_KEY = 'taman-r3-intro-seen';

export function buildWishList(firebaseWishes, seeds, limit = MAX_WISHES) {
  const merged = [...firebaseWishes, ...seeds];
  // Seeds bisa sama dengan kiriman live yang sudah masuk Firebase.
  const seen = new Set();
  const unique = merged.filter((w) => {
    const key = `${(w.name || '').toLowerCase()}|${(w.message || '').slice(0, 40)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  unique.sort((a, b) => {
    const ad = a.date ? new Date(a.date).getTime() : 0;
    const bd = b.date ? new Date(b.date).getTime() : 0;
    return bd - ad;
  });
  return unique.slice(0, limit);
}

/** Daftar harapan → data teratai (id, teks, warna, sudut putar, fase hanyut). */
export function buildPads(wishes) {
  return wishes.map((w, i) => {
    const isCenter = i === 0;
    const k = i - 1;
    return {
      id: isCenter ? `pad-${w.id || 'seed-0'}-c` : `pad-${w.id || `seed-${k}`}-${k}`,
      name: w.name || 'Anonymous',
      handle: w.handle || '',
      message: w.message || '',
      date: w.date || '',
      isCenter,
      leafColor: LEAF_COLORS[i % LEAF_COLORS.length],
      bloomColor: BLOOM_COLORS[i % BLOOM_COLORS.length],
      tilt: isCenter ? 0 : ((k * 73) % 360) * (Math.PI / 180),
      phase: isCenter ? 0 : k * 0.7,
    };
  });
}
