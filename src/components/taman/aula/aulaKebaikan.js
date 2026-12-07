/**
 * Kertas tempel Aula (r6): jawaban pemain untuk "Kebaikan apa yang sudah
 * kamu lakukan?". Satu kertas = satu sel di dinding 7×5. Hanya tersimpan
 * di perangkat ini (localStorage); tidak dikirim ke mana pun, jadi tidak
 * ada yang perlu dimoderasi dan tidak ada yang membaca selain pemiliknya.
 */
const KEY = 'armeniaca.aulaKebaikan';
export const NOTE_MAX = 80;
export const NOTE_CELLS = 35;

const EMPTY = { notes: {} };
let snap = read();
const listeners = new Set();

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!v || typeof v.notes !== 'object' || !v.notes) return EMPTY;
    const notes = {};
    for (const [k, n] of Object.entries(v.notes)) {
      const i = Number(k);
      if (!Number.isInteger(i) || i < 0 || i >= NOTE_CELLS) continue;
      if (!n || typeof n.text !== 'string' || !n.text.trim()) continue;
      notes[i] = { text: n.text.slice(0, NOTE_MAX), at: typeof n.at === 'string' ? n.at : '' };
    }
    return { notes };
  } catch {
    return EMPTY;
  }
}

function commit(next) {
  snap = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(snap));
  } catch {
    /* penyimpanan penuh/diblokir: tetap berlaku di kunjungan ini */
  }
  for (const fn of listeners) fn();
}

export const getNotes = () => snap;
export function subscribeNotes(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export const countNotes = (s = snap) => Object.keys(s.notes).length;

const clean = (text) => String(text).replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX);

/** Tulis (atau ganti) kertas di sel `cell`; true bila tersimpan. */
export function writeNote(cell, text, now = new Date()) {
  const t = clean(text);
  if (!t || !Number.isInteger(cell) || cell < 0 || cell >= NOTE_CELLS) return false;
  commit({ notes: { ...snap.notes, [cell]: { text: t, at: now.toISOString() } } });
  return true;
}

export function removeNote(cell) {
  if (!snap.notes[cell]) return false;
  const notes = { ...snap.notes };
  delete notes[cell];
  commit({ notes });
  return true;
}
