/**
 * Lagu pengamen Braga: karangan sendiri, petikan gitar tiga ketuk di G.
 * [detik, Hz, keras]. Bas di ketuk satu, akor di dua dan tiga, melodi di atasnya.
 */
const KETUK = 0.46;
const N = { G2: 98, A2: 110, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, 'F#3': 185, G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, 'F#4': 369.99, G4: 392, A4: 440, B4: 493.88, D5: 587.33 };
const AKOR = { G: ['G2', 'B3', 'D4'], Em: ['E3', 'G3', 'B3'], C: ['C3', 'G3', 'E4'], D: ['D3', 'A3', 'F#4'] };
const BAR = [
  ['G', [[0, 'B4'], [2, 'A4']]],
  ['Em', [[0, 'G4'], [1.5, 'E4'], [2, 'G4']]],
  ['C', [[0, 'E4'], [1, 'G4'], [2, 'A4']]],
  ['D', [[0, 'A4'], [2.5, 'F#4']]],
  ['G', [[0, 'G4'], [1, 'B4'], [2, 'D5']]],
  ['Em', [[0, 'B4'], [1.5, 'A4'], [2, 'G4']]],
  ['C', [[0, 'E4'], [1, 'D4'], [2, 'E4']]],
  ['D', [[0, 'F#4'], [1, 'A4'], [2, 'F#4']]],
  ['Em', [[0, 'G4'], [2, 'E4']]],
  ['C', [[0, 'G4'], [1, 'A4'], [2, 'B4']]],
  ['D', [[0, 'A4'], [1.5, 'F#4'], [2, 'D4']]],
  ['G', [[0, 'G4']]],
];
export const LAGU_BRAGA = BAR.flatMap(([a, melodi], b) => {
  const [bas, x, y] = AKOR[a];
  const at = (k) => (b * 3 + k) * KETUK;
  return [[at(0), N[bas], 0.9], [at(1), N[x], 0.4], [at(1) + 0.02, N[y], 0.4], [at(2), N[x], 0.34], [at(2) + 0.02, N[y], 0.34], ...melodi.map(([k, n]) => [at(k) + 0.012, N[n], 1])];
}).sort((p, q) => p[0] - q[0]);
export const LAMA_BRAGA = BAR.length * 3 * KETUK + 1;
/** Sedang main sampai `sampai` (detik jam scene); dibaca pose pengamennya. */
export const gitar = { sampai: 0, kini: 0, ketuk: KETUK };
