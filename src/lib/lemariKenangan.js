/**
 * Lemari Kenangan — garis waktu semua show Eli yang tercatat. Fungsi murni,
 * kecuali muat catatan show dan baca/tulis localStorage di bawah.
 */
import { LEMARI_SETS } from '../data/lemari.js';
import { KENANGAN } from '../data/lemariKenangan.js';
import { applySet, defaultOutfit } from './lemari.js';

/** Nama lagu di catatan show → id Set Panggung. */
const LAGU = {
  'nice to meet you': 'ntmu-isshou',
  'ame no pianist': 'ame-no-pianist',
  'kinjirareta futari': 'kinjirareta',
  'manatsu no christmas rose': 'manatsu',
  'manazashi sayonara': 'manazashi-sayonara',
  'renai kinshi jourei': 'rkj',
  'sahabat atau cinta': 'sahabat-atau-cinta',
  'usotsuki na dachou': 'usotsuki-na-dachou',
  'wimbledon e tsureiteitte': 'wimbledon',
  himawari: 'himawari',
  'junjou shugi': 'junjou-shugi',
  'blue rose': 'blue-rose',
  'onna no ko no dairokkan': 'onna-no-ko',
  'kareha no station': 'kareha',
  'ai no iro': 'ai-no-iro',
};
/** Show yang lagu unitnya kosong di catatan, tapi disebut di cerita kostum (data/lemari.js). */
const SUSULAN = { 390: 'sahabat-atau-cinta', 400: 'manazashi-sayonara' };

const setById = new Map(LEMARI_SETS.map((s) => [s.id, s]));
/** Set Panggung untuk lagu unit di show itu, atau null. */
export const setHari = (show) => setById.get(SUSULAN[show.no] || LAGU[show.unitSong?.toLowerCase()]) || null;

/** Panggungnya: Teater Sementara untuk show di Surabaya dan Yogyakarta, Seitansai untuk 21 Juni 2026. */
const latarHari = (show) => {
  if (show.date === '2026-06-21') return 'bg-seitansai';
  return /Teater Sementara|^Surabaya$|^Yogyakarta$/.test(show.note || '') ? 'bg-teater-sementara' : 'bg-teater';
};

/** Baju latihan, untuk show yang kostumnya belum ada di lemari. */
const LATIHAN = { top: 'top-kaos-hitam', bottom: 'bottom-jogger-abu', shoes: 'shoes-sneakers-hightop' };

/** Yang dipakai Eli di panggung lemari untuk satu show. */
export const gayaHari = (show) => {
  const set = setHari(show);
  const base = set ? applySet(defaultOutfit(), set) : { ...defaultOutfit(), ...LATIHAN };
  return { ...base, bg: latarHari(show) };
};

/** Show berurutan menurut tanggal, lalu nomornya. */
export const urutShow = (log) => [...(log?.shows || [])].sort((a, b) => a.date.localeCompare(b.date) || a.no - b.no);

/** Tahun dan tempat mulainya di garis waktu (0–1). */
export const tahunan = (shows) =>
  shows.flatMap((s, i) => (i && shows[i - 1].date.slice(0, 4) === s.date.slice(0, 4) ? [] : [{ tahun: s.date.slice(0, 4), di: i / Math.max(1, shows.length - 1) }]));

export const kenanganDi = (no) => KENANGAN.find((k) => k.show === no) || null;

/** Kenangan yang belum dibuka sesudah show ke-i; kembali ke awal kalau habis; null kalau semua sudah dibuka. */
export const kenanganBerikut = (shows, i, dibuka) => {
  const sisa = KENANGAN.filter((k) => !dibuka.includes(k.id))
    .map((k) => ({ k, i: shows.findIndex((s) => s.no === k.show) }))
    .filter((x) => x.i >= 0)
    .sort((a, b) => a.i - b.i);
  return (sisa.find((x) => x.i > i) || sisa.find((x) => x.i !== i) || sisa[0])?.k || null;
};

const tanggalFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const tanggalHari = (date) => tanggalFmt.format(new Date(`${date}T00:00:00Z`));

/** Satu baris tentang show: setlist, posisi, dan teman satu unitnya. */
export const ringkasHari = (show) =>
  [show.setlist, /center/i.test(show.position || '') && 'Center', show.partner && `bersama ${show.partner.replace(/, ([^,]+)$/, ' dan $1')}`].filter(Boolean).join(' · ');

// ── Catatan show ──────────────────────────────────────────────────────

let permintaan = null;
/** Satu permintaan untuk seluruh kunjungan; yang gagal boleh dicoba lagi. */
export const muatShow = () => {
  permintaan ??= fetch('/data/eli-show-log.json')
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .then(urutShow)
    .catch((e) => {
      permintaan = null;
      throw e;
    });
  return permintaan;
};

// ── Tersimpan di browser ini saja ─────────────────────────────────────

const KEY = 'armeniaca_lemari_kenangan';
export const CATATAN_MAX = 100;

export const bacaKenangan = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    return {
      dibuka: KENANGAN.map((k) => k.id).filter((id) => Array.isArray(v?.dibuka) && v.dibuka.includes(id)),
      catatan: Object.fromEntries(Object.entries(v?.catatan || {}).filter(([k, t]) => /^\d+$/.test(k) && typeof t === 'string' && t.trim()).map(([k, t]) => [k, t.slice(0, CATATAN_MAX)])),
    };
  } catch {
    return { dibuka: [], catatan: {} };
  }
};
export const tulisKenangan = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};
