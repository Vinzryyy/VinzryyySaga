/**
 * Tantangan kecil di tiap pulau: tingkat kesulitan yang mengikuti pemain, rekor
 * yang tersimpan di perangkat, dan papan skor di layar. Tidak ada kata gagal:
 * hasil yang rendah menurunkan tingkatnya satu, hasil yang bagus menaikkannya.
 * Modul murni, tanpa tanggal, nama orang, atau nama grup.
 */
export const TANTANGAN = {
  cermin: { nama: 'Latihan cermin', tingkat: ['Pemanasan', 'Latihan', 'Gladi'], satuan: 'hitungan' },
  sorot: { nama: 'Kejar lampu sorot', tingkat: ['Pelan', 'Lincah', 'Puncak acara'], satuan: '%' },
  kincir: { nama: 'Lari kincir', tingkat: ['Santai', 'Cepat', 'Kencang'], satuan: 'detik', kecil: true },
  ubin: { nama: 'Ingat urutan', tingkat: ['Pelan', 'Sedang', 'Cepat'], satuan: 'langkah' },
  kelopak: { nama: 'Tangkap kelopak', tingkat: ['Tenang', 'Berangin', 'Gugur deras'], satuan: 'kelopak' },
};
const KEY = 'armeniaca.tantangan';
const baca = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
};
let simpanan = typeof localStorage === 'undefined' ? {} : baca();
/** Khusus tes. */
export const muatUlang = () => {
  simpanan = baca();
};
export const tingkatOf = (id) => {
  const t = simpanan[id]?.t;
  return Number.isInteger(t) ? Math.min(2, Math.max(0, t)) : 0;
};
export const rekorOf = (id, t = tingkatOf(id)) => {
  const r = simpanan[id]?.r?.[t];
  return Number.isFinite(r) ? r : null;
};

/**
 * Catat satu permainan. `mutu` 0..1 menentukan tingkat berikutnya, `nilai`
 * adalah angka yang dibandingkan dengan rekor (null: tidak dicatat).
 */
export function catat(id, t, mutu, nilai) {
  const lama = rekorOf(id, t);
  const baru = nilai !== null && nilai > 0 && (lama === null || (TANTANGAN[id].kecil ? nilai < lama : nilai > lama));
  const r = [0, 1, 2].map((i) => (i === t && baru ? nilai : rekorOf(id, i)));
  const berikut = mutu >= 0.8 ? Math.min(2, t + 1) : mutu < 0.4 ? Math.max(0, t - 1) : t;
  simpanan = { ...simpanan, [id]: { t: berikut, r } };
  try {
    localStorage.setItem(KEY, JSON.stringify(simpanan));
  } catch {
    /* cukup di kunjungan ini */
  }
  return { baru, lama, naik: berikut > t, turun: berikut < t, berikut };
}
/** Kalimat penutup: rekor, lalu tingkat berikutnya. */
export function kataHasil(id, h, t) {
  const T = TANTANGAN[id];
  const rekor = h.baru ? 'Rekor baru.' : h.lama !== null ? `Rekormu ${h.lama} ${T.satuan}.` : '';
  const lanjut = h.naik ? `Berikutnya tingkat ${T.tingkat[h.berikut]}.` : h.turun ? `Berikutnya lebih pelan: ${T.tingkat[h.berikut]}.` : t === 2 && h.baru ? 'Ini tingkat tertinggi.' : 'Mau diulang?';
  return `${rekor} ${lanjut}`.trim();
}

// ------------------------------------------------------------ papan skor

/** { id, tingkat, teks, sisa } selama bermain; sisa 0..1 untuk garis waktu, null tanpa waktu. */
let papan = null;
const listeners = new Set();
export const getPapan = () => papan;
export function subscribePapan(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setPapan(p) {
  if (p === papan || (p && papan && p.id === papan.id && p.teks === papan.teks && p.sisa === papan.sisa)) return;
  papan = p;
  for (const fn of listeners) fn();
}
export const bulat = (v) => Math.round(v * 40) / 40;

/** Pola tanpa langkah kembar berturut-turut. */
export function polaAcak(n, banyak = 4, rnd = Math.random) {
  const out = [];
  for (let i = 0; i < n; i++) {
    // Dipilih dari yang bukan langkah sebelumnya, jadi selalu selesai dalam n putaran.
    const m = i ? banyak - 1 : banyak;
    const p = Math.min(m - 1, Math.floor(rnd() * m));
    out.push(i && p >= out[i - 1] ? p + 1 : p);
  }
  return out;
}
