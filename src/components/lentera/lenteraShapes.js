/**
 * Shapes for Malam Lentera, shared by the SVG art (LenteraArt.jsx) and the
 * canvas card (lenteraCard.js), so the "15" looks the same everywhere.
 *
 * The "15" is drawn here by hand, not taken from any JKT48 logo: a "1" and
 * a "5" as two strokes in a 240 × 200 box, strung with fifteen paper
 * lanterns, one per milestone, in lighting order. Five sit on the "1" (the
 * flag, then down the stem), ten on the "5" (the top bar from the right,
 * the neck, then round the bowl to the tail). Each corner gets a lantern,
 * so the numeral reads even while few are lit. Lantern 15, the tail of the
 * "5", completes it on the anniversary night.
 */

export const FIFTEEN_STROKES = [
  'M45 58 L79 30 L79 170',
  'M191 30 L127 30 L119 94 C133 84 155 82 171 90 C191 100 199 124 191 146 C183 166 161 176 139 172 C125 170 113 162 105 150',
];

/** Centre of the drawn strokes inside the 240 × 200 box. */
export const FIFTEEN_CENTER = [120, 103];

// The bowl's five lanterns are spread evenly along its length (224 units),
// worked out once from the curves above.
export const FIFTEEN_POINTS = [
  [45, 58], [79, 30], [79, 77], [79, 123], [79, 170],
  [191, 30], [159, 30], [127, 30], [123, 62], [119, 94],
  [162, 86.7], [192.5, 116.7], [183, 158.6], [142, 172.5], [105, 150],
];

// One paper lantern around (0, 0): about 18 wide, from y = -12 (top cap)
// to 10.4 (bottom ring), with its flame hanging to about 15.
export const LANTERN_BODY = 'M-6.5 -9.5 C-10.5 -6 -10.5 3 -5.5 8.5 L5.5 8.5 C10.5 3 10.5 -6 6.5 -9.5 Z';
export const LANTERN_RIBS = 'M-2.4 -9.6 C-4 -4 -4 3 -2.2 8.4 M2.4 -9.6 C4 -4 4 3 2.2 8.4';

export const LANTERN_COLORS = {
  paper: ['#FFF0B8', '#FFB648', '#E2702C'],
  stroke: '#C4612A',
  rib: '#D9772F',
  cap: '#7A3B1F',
  flame: '#FFF1BF',
  halo: '#FFD27A',
};

/** Mulberry32: the same stars for the same seed, so a scene never reshuffles. */
export const seededRandom = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
