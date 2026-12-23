/**
 * Jam kota (WIB) bersama untuk Peta. Langit, jendela rumah, warga dan
 * penonton membaca jam yang sama, jadi semuanya berganti bersama:
 *
 *   pagi   05.00–10.00  menyapu, menyiram, menimba
 *   siang  10.00–15.00  ramai di pasar
 *   sore   15.00–18.30  berkumpul menonton di Panggung
 *   malam  18.30–22.00  pulang ke rumah yang jendelanya menyala
 *   larut  22.00–05.00  kota tidur, tinggal beberapa yang berjaga
 *
 * Dev saja: ?hour=20.5 memaksa jam, dan window.__setTownHour(20.5) di
 * konsol menggantinya tanpa memuat ulang (null = kembali ke jam asli).
 */
import { useEffect, useState } from 'react';

let fmt = null;
let devHour = null;
let pinjam = null; // jam panggung sebuah acara (pinjamJam)
let cache = { at: -1e12, h: 12 };
const subs = new Set();

function readHour() {
  if (pinjam !== null) return pinjam;
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    if (devHour !== null) return devHour;
    const forced = parseFloat(new URLSearchParams(window.location.search).get('hour'));
    if (Number.isFinite(forced)) return ((forced % 24) + 24) % 24;
  }
  try {
    fmt ??= new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    });
    const parts = fmt.formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 12);
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    return (h % 24) + m / 60;
  } catch {
    return 12;
  }
}

/** Jam WIB desimal sekarang (14.5 = 14.30). Murah: dibaca ulang tiap 15 detik. */
export function townHour() {
  const now = Date.now();
  if (now - cache.at > 15000) cache = { at: now, h: readHour() };
  return cache.h;
}

/** Jam WIB sebagai state React, diperbarui tiap menit (dan saat jam dev diganti). */
export function useTownHour() {
  const [hour, setHour] = useState(townHour);
  useEffect(() => {
    const update = () => setHour(townHour());
    subs.add(update);
    const id = setInterval(update, 60_000);
    return () => {
      subs.delete(update);
      clearInterval(id);
    };
  }, []);
  return hour;
}

/** Pinjam jam untuk sebuah acara (mis. malam debut di Pulau Tunas); null = kembali ke jam asli. */
export function pinjamJam(h) {
  if (pinjam === h) return;
  pinjam = h;
  cache.at = -1e12;
  subs.forEach((f) => f());
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.__setTownHour = (h) => {
    devHour = h === null || h === undefined ? null : ((Number(h) % 24) + 24) % 24;
    cache.at = -1e12;
    subs.forEach((f) => f());
    return townHour();
  };
}

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** 0 = tengah hari, 1 = tengah malam (kosinus, tanpa batas tajam). */
export const nightnessOf = (h) => (1 - Math.cos(((h - 12) * Math.PI) / 12)) / 2;

/** Jam emas Peta: 1 sepanjang siang–sore, meredup ke 0 ±17.30–21.20. */
export function goldenOf(h) {
  const t = clamp01((nightnessOf(h) - 0.42) / (0.88 - 0.42));
  return 1 - t * t * (3 - 2 * t);
}

export const nightOf = (h) => 1 - goldenOf(h);

export const PHASES = ['pagi', 'siang', 'sore', 'malam', 'larut'];

export function dayPhase(h) {
  const x = ((h % 24) + 24) % 24;
  if (x >= 5 && x < 10) return 'pagi';
  if (x >= 10 && x < 15) return 'siang';
  if (x >= 15 && x < 18.5) return 'sore';
  if (x >= 18.5 && x < 22) return 'malam';
  return 'larut';
}

/**
 * Nilai yang mengikuti jam dari titik-titik [jam, nilai] (berurutan,
 * 0–24), diinterpolasi lurus dan berputar di tengah malam.
 */
export function hourCurve(keys, h) {
  const x = ((h % 24) + 24) % 24;
  for (let i = 1; i < keys.length; i++) {
    const [h1, v1] = keys[i];
    const [h0, v0] = keys[i - 1];
    if (x <= h1) return h1 > h0 ? v0 + ((x - h0) / (h1 - h0)) * (v1 - v0) : v1;
  }
  return keys[keys.length - 1][1];
}
