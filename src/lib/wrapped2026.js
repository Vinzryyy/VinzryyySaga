/**
 * Eli 2026 Wrapped (/wrapped-2026): menyusun show dan live setahun dari data situs.
 *
 * Fungsi murni, dipakai halaman dan tesnya. Teks, kamera, dan bendanya ada
 * di components/wrapped.
 */

import { dayKeyWIB } from '../utils/calendar.js';
import { susunPerjalanan } from './perjalanan.js';
import { isTheaterEntry } from './showMilestone.js';

export const TAHUN = '2026';

/** Nama resmi JKT48 untuk judul setlist di log show dan jadwal; padanannya sama dengan SetlistGrid di /schedule. */
const NAMA_RESMI = {
  'te wo tsunaginagara': 'Sambil Menggandeng Erat Tanganku',
  'ramune no nomikata': 'Cara Meminum Ramune',
  'renai kinshi jourei': 'Aturan Anti Cinta',
  'seishun girls': 'Gadis-Gadis Remaja',
  'seifuku no me': 'Tunas di Balik Seragam',
  'theater no megami': 'Dewi Theater',
  'dream bakudan': 'Dream Bakudan',
};

/** Judul bisa datang dari luar (jadwal) dan dipasang sebagai HTML, jadi tanda kurung siku dan kutipnya dibuang. */
export const namaSetlist = (judul) => {
  const j = String(judul ?? '').replace(/[<>&"]/g, '').trim();
  return NAMA_RESMI[j.toLowerCase()] ?? j;
};

/**
 * Show teater Eli di 2026: isi log show, ditambah show di jadwal sesudah log itu
 * berakhir. Sama seperti hitungan di beranda, sebuah show baru dihitung
 * sehari setelah tampil. `semua`: seluruh show Eli sejak 2018 menurut hitungan
 * resmi JKT48, untuk sisik duyungnya.
 *
 * Show Ramadan (`specials` di log) ikut di `show` saja: JKT48 tidak memasukkannya
 * ke hitungan resmi. Nomornya negatif (-1, -2, ...) supaya nomor show lain tidak
 * bergeser; tulisannya lewat sebutanShow.
 * → { show: [{ no, tgl, setlist }], semua: [sama], lagi: { no, tgl, jam, setlist } | null }
 */
export const showWrapped = (log, events, kini = Date.now()) => {
  const semua = (log?.shows ?? []).filter((s) => s?.date).map((s) => ({ no: s.no, tgl: s.date, setlist: namaSetlist(s.setlist) }));
  const hariIni = dayKeyWIB(new Date(kini));
  const akhirLog = [log?.asOfDate, semua.at(-1)?.tgl].filter(Boolean).sort().at(-1) ?? '';
  const sisa = (events ?? [])
    .filter(isTheaterEntry)
    .map((e) => ({ tgl: dayKeyWIB(e.date), jam: e.start_time || '', setlist: namaSetlist(e.set_list ?? e.title) }))
    .filter((e) => e.tgl?.startsWith(TAHUN) && e.tgl > akhirLog)
    .sort((a, b) => `${a.tgl}${a.jam}`.localeCompare(`${b.tgl}${b.jam}`));
  let no = semua.at(-1)?.no ?? 0;
  for (const e of sisa) if (e.tgl < hariIni) semua.push({ no: ++no, tgl: e.tgl, setlist: e.setlist });
  const depan = sisa.find((e) => e.tgl >= hariIni);
  const show = semua.filter((s) => s.tgl.startsWith(TAHUN));
  (log?.specials ?? [])
    .filter((s) => s?.date?.startsWith(TAHUN))
    .forEach((s, i) => show.push({ no: -(i + 1), tgl: s.date, setlist: namaSetlist(s.title) }));
  show.sort((a, b) => a.tgl.localeCompare(b.tgl)); // yang setanggal tetap menurut urutan log
  return { show, semua, lagi: depan ? { no: no + 1, ...depan } : null };
};

/**
 * Log show sampai kemarin, untuk Rekap 2026: isi log ditambah show di jadwal
 * yang tampil sesudah log itu berakhir, dengan nama setlist yang sama. Yang
 * menghitung showWrapped, jadi angka Rekap dan Wrapped tidak bisa berbeda.
 */
export const logTerkini = (log, events, kini) => {
  const isi = (log?.shows ?? []).filter((s) => s?.date);
  const baru = showWrapped(log, events, kini).semua.slice(isi.length).map((s) => ({ no: s.no, date: s.tgl, setlist: s.setlist }));
  return {
    ...log,
    shows: [...isi.map((s) => ({ ...s, setlist: namaSetlist(s.setlist) })), ...baru],
    totalShows: baru.at(-1)?.no ?? log?.totalShows,
    asOfDate: baru.at(-1)?.date ?? log?.asOfDate,
  };
};

/** 'Show ke-400', atau 'Show Ramadan' untuk yang di luar hitungan resmi. */
export const sebutanShow = ({ no }) => (no > 0 ? `Show ke-${no}` : 'Show Ramadan');

const MENIT = 60_000;
const JEDA = 30 * MENIT; // live yang putus lalu disambung dalam 30 menit dihitung satu
const waktu = (tgl, jam) => Date.parse(`${tgl}T${jam}:00+07:00`);
const jamWIB = (ms) => new Date(ms + 7 * 60 * MENIT).toISOString().slice(11, 16);

/**
 * Semua live Eli di 2026: daftar tetap (data/wrapped2026.js), lalu Rekap Live
 * untuk yang dimulai sesudah daftar itu habis.
 * → { live: [{ tgl, jam, lama }], tambahan: jumlah live dari Rekap Live }
 */
export const liveWrapped = (daftar, recaps) => {
  const live = daftar.map(([tgl, jam, lama]) => ({ tgl, jam, lama }));
  const akhir = live.at(-1);
  let batas = akhir ? waktu(akhir.tgl, akhir.jam) + (akhir.lama ?? 0) * MENIT : 0;
  let tambahan = 0;
  const baru = (recaps ?? [])
    .map((r) => ({ mulai: Date.parse(r?.startedAt), lama: Math.round((r?.durationSec ?? 0) / 60) }))
    .filter((r) => r.mulai > batas && r.lama > 0 && dayKeyWIB(new Date(r.mulai))?.startsWith(TAHUN))
    .sort((a, b) => a.mulai - b.mulai);
  for (const r of baru) {
    if (r.mulai - batas <= JEDA && live.length) {
      const x = live.at(-1);
      x.lama = (x.lama ?? 0) + r.lama;
    } else {
      live.push({ tgl: dayKeyWIB(new Date(r.mulai)), jam: jamWIB(r.mulai), lama: r.lama });
      tambahan++;
    }
    batas = Math.max(batas, r.mulai + r.lama * MENIT);
  }
  return { live, tambahan };
};

/** Lama semua live dalam jam, dibulatkan ke bawah. Live yang lamanya tidak tercatat tidak ikut. */
export const jamLive = (live) => Math.floor(live.reduce((a, x) => a + (x.lama ?? 0), 0) / 60);

/** Semua yang dibutuhkan isi Wrapped. `events` kosong berarti jadwalnya gagal dimuat. */
export const dataWrapped = ({ log, events, recaps, daftarLive, liveSampai, liveSumber, cadangan, obrolan, kini = Date.now() }) => {
  const { show, semua, lagi } = showWrapped(log, events ?? cadangan, kini);
  const { live, tambahan } = liveWrapped(daftarLive, recaps);
  const hariIni = dayKeyWIB(new Date(kini));
  return {
    show,
    semua,
    lagi,
    live,
    liveSumber,
    liveTambahan: tambahan,
    liveSampai: [liveSampai, live.at(-1)?.tgl ?? ''].sort().at(-1),
    hariIni: hariIni > `${TAHUN}-12-31` ? `${TAHUN}-12-31` : hariIni,
    perjalanan: susunPerjalanan(logTerkini(log, events ?? cadangan, kini)),
    obrolan,
  };
};
