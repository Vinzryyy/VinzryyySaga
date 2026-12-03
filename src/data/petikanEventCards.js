/**
 * ArmePack event cards (P5 of the mini-games report): limited cards won
 * through a small mission during an event, kept apart from the main set so
 * "51/51 lengkap" stays reachable for everyone who comes later.
 *
 * The art reuses Arme's existing Emote Labs pieces; the event look comes
 * from EventCard's frame (the "15" is drawn by us, never a JKT48 logo).
 *
 *   id       stable storage id (aprikot_event_cards)
 *   window   WIB dates, inclusive; the mission only works inside it
 *   mission  what to do, shown on the page
 *   frame    big numeral drawn behind the art
 */

const EM = (filename) => `/EmoteLabs/${encodeURI(filename)}`;

export const EVENT_CARDS = [
  {
    id: 'edisi-15-tahun-jkt48',
    title: '15 Tahun JKT48',
    caption:
      'Lima belas tahun panggung JKT48, delapan tahun bersama Eli. Di malam ulang tahun itu Arme ikut menyalakan lentera, satu untuk setiap tahun.',
    image: EM('Arme_Sparkling_2026-05-27-07-52-00.webp'),
    window: { start: '2026-12-17', end: '2026-12-19' },
    mission: 'Petik ArmePack sekali pada 17–19 Desember 2026.',
    frame: '15',
    label: '15 Tahun JKT48 · 8 Tahun Eli',
  },
];

/** Days before an event when the page starts teasing it. */
export const EVENT_TEASE_DAYS = 14;
