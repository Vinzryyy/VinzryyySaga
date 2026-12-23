/** Irama kendang Pulau Bandung: panggung tari, sanggar, dan air mancur Gedung Sate memakai pola yang sama. */
// Pukulan [detik, bunyi]: pola sendiri, delapan ketuk lalu gong.
export const KENDANG = [
  [0, 'dang'], [0.28, 'pak'], [0.42, 'pak'], [0.56, 'dut'], [0.84, 'dang'], [0.98, 'pak'], [1.12, 'dut'],
  [1.4, 'dang'], [1.54, 'dang'], [1.68, 'pak'], [1.96, 'dut'], [2.1, 'pak'], [2.24, 'dang'], [2.52, 'pak'], [2.66, 'pak'], [2.8, 'dut'],
  [3.08, 'dang'], [3.22, 'pak'], [3.36, 'dang'], [3.5, 'pak'], [3.64, 'dut'], [3.92, 'gong'],
];
/** Panjang satu putaran, sehingga putaran berikutnya jatuh tepat di ketukan. */
export const PUTARAN = 4.48;
const BERAT = KENDANG.filter(([, b]) => b !== 'pak');

/** 1 tepat saat pukulan berat, lalu meluruh; 0 sebelum mulai. */
export function ketukan(t) {
  if (t < 0) return 0;
  const u = t % PUTARAN;
  let lalu = BERAT[0][0];
  for (const [at] of BERAT) if (at <= u) lalu = at;
  return Math.exp(-5 * (u - lalu));
}
/** Pukulan untuk n putaran: [detik, bunyi]. */
export const putaranKendang = (n) => Array.from({ length: n }, (_, i) => KENDANG.map(([at, b]) => [at + i * PUTARAN, b])).flat();
/** Acara air mancur: k = 0..1 seberapa ramai; dibaca anak-anak yang ikut menari. */
export const acara = { k: 0 };
