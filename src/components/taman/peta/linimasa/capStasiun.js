/**
 * Cap stasiun (eki stamp) Kereta Kenangan: tiap stasiun punya satu cap tinta
 * yang tercetak ke buku kecil saat pemain tiba di sana. Isinya hanya nama
 * stasiun, ornamen pulau, dan tahun bab (dari ISLANDS); tidak ada gambar Eli
 * dan tidak ada kata yang dikarang. Tersimpan di perangkat ini saja.
 */
import { BANDUNG } from './bandung';
import { ISLANDS, STATIONS } from './layout';

const KEY = 'armeniaca.capStasiun';
const ISL = Object.fromEntries(ISLANDS.map((I) => [I.id, I]));
const FIRST = ISLANDS[0].years.split('–')[0];
const LAST = ISLANDS[ISLANDS.length - 1].years.split('–').pop();

/** Satu cap per stasiun, urut sepanjang rel. */
export const CAPS = STATIONS.map((S) => {
  if (S.id === 'kota') return { id: 'kota', name: S.name, years: `${FIRST}–${LAST}`, mark: 'kota', color: '#b0563c' };
  // Prolog: dari tahun lahir Eli sampai tahun audisi.
  if (S.id === 'bandung') return { id: 'bandung', name: S.name, years: `2000–${FIRST}`, mark: 'bandung', color: BANDUNG.color };
  if (S.terminal) return { id: S.id, name: S.name, years: LAST, mark: 'senja', color: '#c0504a' };
  const I = ISL[S.island];
  return { id: S.id, name: S.name, years: I.years, mark: I.id, color: I.color };
});
const IDS = new Set(CAPS.map((c) => c.id));

/** Prompt mode jalan → stasiun yang baru saja "dicapai". */
export function capForPrompt(promptId) {
  if (!promptId) return null;
  if (promptId === 'stasiun') return 'kota';
  if (promptId.startsWith('kereta-')) return IDS.has(promptId.slice(7)) ? promptId.slice(7) : null;
  if (promptId.startsWith('pulau-')) return IDS.has(promptId.slice(6)) ? promptId.slice(6) : null;
  // Teras Terminal Senja: bangku, prasasti kelulusan, Lentera Harapan.
  if (promptId === 'kisah-jalan' || promptId === 'lentera-harapan' || promptId.startsWith('lini:grad')) return 'senja';
  return null;
}

let snap = read();
const listeners = new Set();

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (!v || typeof v !== 'object') return {};
    return Object.fromEntries(Object.entries(v).filter(([k, at]) => IDS.has(k) && typeof at === 'string'));
  } catch {
    return {};
  }
}

/** { [stationId]: ISO tanggal dicap } */
export const getCaps = () => snap;

export function subscribeCaps(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Cetak cap stasiun (sekali); true bila baru tercetak. */
export function stampCap(id, now = new Date()) {
  if (!IDS.has(id) || snap[id]) return false;
  snap = { ...snap, [id]: now.toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(snap));
  } catch {
    /* tetap tercetak di kunjungan ini */
  }
  for (const fn of listeners) fn();
  return true;
}
