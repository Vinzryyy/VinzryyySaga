/** Stiker di kartu Lemari Eli: { id, jenis, x, y, besar, putar }; x dan y pecahan kartu (0..1). */
export const GRUP_STIKER = [
  { id: 'hewan', label: 'Hewan' },
  { id: 'tulisan', label: 'Tulisan' },
  { id: 'hias', label: 'Hias' },
  { id: 'makanan', label: 'Jajan' },
  { id: 'panggung', label: 'Panggung' },
];
export const JENIS_STIKER = [
  { id: 'kucing', label: 'Kucing', grup: 'hewan' },
  { id: 'bebek', label: 'Bebek', grup: 'hewan' },
  { id: 'kodok', label: 'Kodok', grup: 'hewan' },
  { id: 'kelinci', label: 'Kelinci', grup: 'hewan' },
  { id: 'beruang', label: 'Beruang', grup: 'hewan' },
  { id: 'panda', label: 'Panda', grup: 'hewan' },
  { id: 'rubah', label: 'Rubah', grup: 'hewan' },
  { id: 'lebah', label: 'Lebah', grup: 'hewan' },
  { id: 'telapak', label: 'Telapak kucing', grup: 'hewan' },
  { id: 'gemes', label: 'Gemes!', grup: 'tulisan' },
  { id: 'lucu', label: 'Lucu!', grup: 'tulisan' },
  { id: 'wkwk', label: 'Wkwk', grup: 'tulisan' },
  { id: 'oshi', label: 'Oshiku', grup: 'tulisan' },
  { id: 'cantik', label: 'Cantik', grup: 'tulisan' },
  { id: 'yeay', label: 'Yeay!', grup: 'tulisan' },
  { id: 'hati', label: 'Hati', grup: 'hias' },
  { id: 'bintang', label: 'Bintang', grup: 'hias' },
  { id: 'pita', label: 'Pita', grup: 'hias' },
  { id: 'kilau', label: 'Kilau', grup: 'hias' },
  { id: 'bunga', label: 'Bunga', grup: 'hias' },
  { id: 'awan', label: 'Awan', grup: 'hias' },
  { id: 'pelangi', label: 'Pelangi', grup: 'hias' },
  { id: 'bulan', label: 'Bulan', grup: 'hias' },
  { id: 'stroberi', label: 'Stroberi', grup: 'makanan' },
  { id: 'boba', label: 'Boba', grup: 'makanan' },
  { id: 'donat', label: 'Donat', grup: 'makanan' },
  { id: 'eskrim', label: 'Es krim', grup: 'makanan' },
  { id: 'onigiri', label: 'Onigiri', grup: 'makanan' },
  { id: 'lightstick', label: 'Lightstick', grup: 'panggung' },
  { id: 'mik', label: 'Mikrofon', grup: 'panggung' },
  { id: 'not', label: 'Not lagu', grup: 'panggung' },
  { id: 'mahkota', label: 'Mahkota', grup: 'panggung' },
];
export const STIKER_MAX = 12;
export const LEBAR_STIKER = 96; // di papan 540 px
export const BESAR_MIN = 0.6;
export const BESAR_MAX = 2.2;

// Tempat pertama tiap stiker: di sekeliling Eli, tidak menutup wajahnya.
const TEMPAT = [[0.15, 0.3, -10], [0.85, 0.34, 10], [0.16, 0.56, 8], [0.84, 0.6, -8], [0.3, 0.2, -6], [0.7, 0.19, 8], [0.12, 0.43, -12], [0.88, 0.47, 12], [0.28, 0.68, 6], [0.72, 0.7, -6], [0.13, 0.7, -8], [0.87, 0.73, 8]];
const batas = (v, a, b) => Math.min(b, Math.max(a, v));

export const tambahStiker = (daftar, jenis) => {
  if (daftar.length >= STIKER_MAX || !JENIS_STIKER.some((j) => j.id === jenis)) return daftar;
  const kosong = TEMPAT.find(([x, y]) => !daftar.some((s) => Math.hypot(s.x - x, s.y - y) < 0.08)) || TEMPAT[daftar.length % TEMPAT.length];
  const id = 1 + Math.max(0, ...daftar.map((s) => s.id));
  return [...daftar, { id, jenis, x: kosong[0], y: kosong[1], besar: 1, putar: kosong[2] }];
};
export const ubahStiker = (daftar, id, baru) =>
  daftar.map((s) => (s.id === id ? { ...s, ...baru, besar: batas(baru.besar ?? s.besar, BESAR_MIN, BESAR_MAX), putar: (baru.putar ?? s.putar) % 360 } : s));
/** Titik tengahnya selalu di dalam kartu, supaya stiker tidak hilang. */
export const geserStiker = (daftar, id, x, y) => daftar.map((s) => (s.id === id ? { ...s, x: batas(x, 0.02, 0.98), y: batas(y, 0.02, 0.98) } : s));
