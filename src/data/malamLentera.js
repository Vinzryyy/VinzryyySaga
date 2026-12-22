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
 * The fifteen milestones sit one step apart above START_COUNT. Since 22 Dec
 * 2026 they count from the tree's very first watering: 1.850, 3.700 … 27.750.
 *
 * The event ran with 28.000 and 80, which expected about 100 waterings a
 * day. There were about 5, so the total never reached the first milestone
 * and the keepsake stood at "0 dari 15". The tree had 27.824 waterings
 * before the event began, so all fifteen are now lit whatever FINAL_COUNT is.
 *
 * For another event, take START_COUNT from the live total on launch day and
 * LANTERN_STEP from the waterings of the two weeks before it, not a guess.
 */
export const START_COUNT = 0;
export const LANTERN_STEP = 1_850;

/**
 * The lantern total the keepsake is frozen at, filled in by hand after the
 * event. While it is null the page shows the live total, which goes on
 * counting waterings made after LENTERA_ENDS.
 *
 * 27.924 is tree_support/total as read on 22 Dec 2026, 09.05 WIB, so it
 * holds roughly ten waterings from after the end. The exact number had to be
 * worked out on 20 Dec: the total minus the sum of `n` over the
 * tree_support_by entries whose `at` is ≥ 1797699600000 (20 Dec 00:00 WIB).
 * A record keeps just the visitor's last day, so from the 21st on it can no
 * longer be known for certain.
 */
export const FINAL_COUNT = 27_924;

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
