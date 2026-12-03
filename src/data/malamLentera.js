/**
 * Malam Lentera — the tree's lantern season for JKT48's 15th anniversary.
 *
 * JKT48 debuted on 17 Dec 2011 and Eli was announced as a member on
 * 29 Sep 2018, hence "15 tahun JKT48 · 8 tahun Eli". While the event runs,
 * every watering of Pohon untuk Eli (/26) lights one lantern, and the
 * lantern total IS the tree's total: the event starts from every watering
 * that came before it, not from zero (the endowed-progress note under idea 5
 * in reports/Ide mini game baru VinzryyySaga.md).
 *
 * Fifteen milestones, one lantern of the drawn "15" each, open fifteen
 * moments of ELI_TIMELINE. Everything worth tuning once the live rate is
 * known lives here. src/lib/malamLentera.js reads it, and its tests keep
 * this file consistent: 15 milestones, moments that exist, dates in order,
 * Arme's line matching the dialog catalog.
 *
 * Instants are written in WIB (+07:00).
 */

/** First instant of the event: from here each watering lights a lantern. */
export const LENTERA_STARTS = '2026-12-06T00:00:00+07:00';

/**
 * The scene lights up at the first minute of 17 Dec WIB, JKT48's 15th
 * anniversary, when fans post their wishes. The drawn "15" glows, lantern 15
 * may light, and Arme's line can play. The scene stays lit after the end.
 */
export const LENTERA_LIGHTS_UP = '2026-12-17T00:00:00+07:00';

/**
 * End of the event, exclusive: the first instant after 19 Dec 23:59:59 WIB,
 * the night of the "AYO SENYUMLAH" concert. The count freezes, the tree goes
 * back to normal and /malam-lentera stays as a keepsake. It sits on a WIB day
 * boundary on purpose: every watering made on 20 Dec WIB is after the end
 * (see FINAL_COUNT).
 */
export const LENTERA_ENDS = '2026-12-20T00:00:00+07:00';

/**
 * The fifteen milestones sit above the count the event starts from, one
 * step apart: START_COUNT + 1 × LANTERN_STEP … START_COUNT + 15 ×
 * LANTERN_STEP, i.e. 28.080, 28.160 … 29.200 with the defaults.
 *
 * On launch day, set START_COUNT to the live total (rounded down) and
 * LANTERN_STEP to about (waterings expected from launch to 16 Dec) ÷ 15, so
 * lantern 15 is ready for the 17th. Setting START_COUNT one or two steps
 * lower lights one or two lanterns from the first minute instead: the stamp
 * card handed over with stamps already on it (the endowed-progress note).
 *
 * The defaults assume about 100 waterings a day: about 27.800 on 2 Dec, so
 * about 28.200 at launch. Lanterns 1 and 2 are then already lit on day one,
 * a new one follows roughly every 19 hours, and lantern 15's count arrives
 * around 16 Dec. At 150 a day it arrives about 11 Dec and waits for the
 * anniversary night (notBefore below); under about 75 a day it misses the
 * end, so lower LANTERN_STEP if the first days run slow.
 */
export const START_COUNT = 28_000;
export const LANTERN_STEP = 80;

/**
 * The lantern total at LENTERA_ENDS, filled in by hand after the event
 * (e.g. 29_512). The tree keeps counting afterwards, and no database path
 * stops at the end, so until this is set the keepsake shows the live total.
 * Exact value: on 20 Dec (WIB), tree_support/total minus the sum of `n` over
 * the tree_support_by entries whose `at` is ≥ 1797699600000 (20 Dec 00:00
 * WIB), i.e. minus the waterings made after the end.
 */
export const FINAL_COUNT = null;

/** The two dates behind the frame line (the tests check it adds up). */
export const JKT48_DEBUT = '2011-12-17';
export const ELI_JOINED = '2018-09-29';
export const LENTERA_FRAME = '15 tahun JKT48 · 8 tahun Eli';

/**
 * The fifteen milestones in lighting order. Each opens one ELI_TIMELINE
 * moment (by id), oldest first: Eli's eight years, from the audition to
 * "Ayo Senyumlah", the single the anniversary concert is named after. The
 * last one also waits for the anniversary night (notBefore), so the drawn
 * "15" is completed on the 17th even if the count gets there earlier.
 */
export const MILESTONES = [
  { moment: 'audition' },
  { moment: 'theater-debut' },
  { moment: 'team-kiii' },
  { moment: 'show-100' },
  { moment: 'first-senbatsu' },
  { moment: 'new-formation-2021' },
  { moment: 'show-200' },
  { moment: 'sayonara-crawl' },
  { moment: 'show-300' },
  { moment: 'undergirl-bibir-2024' },
  { moment: 'belajar-konseling' },
  { moment: 'pertaruhan-cinta-shonichi' },
  { moment: 'team-dream' },
  { moment: 'show-400' },
  { moment: 'ayo-senyumlah-mv', notBefore: LENTERA_LIGHTS_UP },
];

/**
 * Arme's recorded line for the night: a human recording, line 1 of the
 * 'lampu-pertama' dialog in armeDialogs.js (the tests check they match).
 * Copied rather than imported, so the page doesn't load the whole catalog.
 */
export const ARME_LINE = {
  text: 'Lampu pertama itu mulai menyala malam ini.',
  audio: `/AI/${encodeURI('100. Lampu pertama itu mulai menyala malem ini..mp3')}`,
};
