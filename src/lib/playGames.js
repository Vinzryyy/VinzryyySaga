export const OMIKUJI_MEASURES = [
  'omikuji_ikat', 'omikuji_simpan', 'omikuji_share', 'omikuji_sue', 'omikuji_daikichi', 'omikuji_kembali_sue', 'omikuji_kembali_daikichi',
];

/**
 * Games the play counter knows (playCounter.js, scripts/plays-report.mjs).
 * The rules (database.rules.json, plays and play_by) list the same ones.
 */
export const PLAY_GAMES = [
  'armepack', 'kuis', 'memory', 'tebak', 'lemari', 'irama', 'town', 'kapan', 'sorter', 'photostrip', 'omikuji',
  // Omikuji Lembayung's own measures (reports/Omikuji Lembayung keren dan viral.md, conclusion): visitors
  // who tied / kept / shared their slip, who drew a 末吉 / 大吉, and who came back the day after one.
  ...OMIKUJI_MEASURES,
];
