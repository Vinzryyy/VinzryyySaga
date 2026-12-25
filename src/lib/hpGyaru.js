/**
 * HP Gyaru Eli (/mini-games/hp-gyaru): menyusun show teater untuk permatanya.
 * Fungsi murni. Jumlah, nomor, dan nama setlist-nya dari showWrapped, jadi
 * selalu sama dengan Wrapped dan Rekap 2026.
 */
import { showWrapped } from './wrapped2026.js';

const bersih = (s) => String(s ?? '').replace(/[<>&"]/g, '').trim();

/** → { show: [[tanggal, nomor setlist, '', unit song]], setlist: [nama], lagi: { tgl, setlist } | null } */
export const dataGyaru = (log, events, kini) => {
  const { semua, lagi } = showWrapped(log, events, kini);
  const unit = new Map((log?.shows ?? []).map((s) => [s.no, bersih(s.unitSong)]));
  const setlist = [...new Set(semua.map((s) => s.setlist))];
  return {
    show: semua.map((s) => [s.tgl, setlist.indexOf(s.setlist), '', unit.get(s.no) ?? '']),
    setlist,
    lagi: lagi && { tgl: lagi.tgl, setlist: lagi.setlist },
  };
};
