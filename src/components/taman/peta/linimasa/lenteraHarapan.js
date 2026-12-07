/**
 * Lentera Harapan · #WhenThePetalsFall — lampion langit (seperti tradisi
 * Kongming / Cap Go Meh) yang dilepas pemain dari teras Terminal Senja,
 * masing-masing membawa harapannya untuk lembaran baru Eli setelah lulus.
 *
 * Sengaja terpisah dari Malam Lentera (/26): tidak ada pohon atau hitungan
 * bersama. Lentera tersimpan di perangkat pemain (localStorage) dan tetap
 * menyala di langit. Kalau pemain mencentang persetujuan di form, harapannya
 * juga dikirim ke petal book untuk Eli (src/lib/lenteraBook.js, dibaca
 * admin dulu); lentera itu ditandai `book: true`.
 *
 * Lentera didapat: yang pertama langsung, sesudahnya satu tiap READS_PER
 * kartu Kereta Kenangan yang dibaca (satu kartu dihitung sekali sehari,
 * supaya tidak bisa dikejar dengan klik berulang).
 */
const KEY = 'armeniaca.lenteraHarapan';
export const READS_PER = 20;
export const MSG_MAX = 140;
const SEEN_KEEP = 400;

const EMPTY = { lanterns: [], reads: 0, seen: {} };
let snap = read();
const listeners = new Set();

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!v || typeof v !== 'object') return EMPTY;
    // Versi pertama: { at } satu lentera tanpa pesan.
    if (typeof v.at === 'string') return { ...EMPTY, lanterns: [{ at: v.at, msg: '' }] };
    const lanterns = Array.isArray(v.lanterns)
      ? v.lanterns
          .filter((l) => l && typeof l.at === 'string')
          .map((l) => ({ at: l.at, msg: typeof l.msg === 'string' ? l.msg.slice(0, MSG_MAX) : '', ...(l.book ? { book: true } : {}) }))
      : [];
    const reads = Number.isFinite(v.reads) && v.reads > 0 ? Math.floor(v.reads) : 0;
    const seen = v.seen && typeof v.seen === 'object' ? v.seen : {};
    return { lanterns, reads, seen };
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

/** { lanterns: [{ at, msg }], reads, seen } */
export const getLentera = () => snap;

export function subscribeLentera(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Jumlah lentera yang sudah didapat (termasuk yang sudah dilepas). */
export const earnedOf = (s = snap) => 1 + Math.floor(s.reads / READS_PER);
/** Lentera yang menunggu di dai, siap diisi harapan. */
export const availableOf = (s = snap) => Math.max(0, earnedOf(s) - s.lanterns.length);
/** Kartu yang masih perlu dibaca sampai lentera berikutnya. */
export const readsToNext = (s = snap) => READS_PER - (s.reads % READS_PER);

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/**
 * Catat satu kartu Kereta Kenangan yang dibaca. Kembalikan true bila bacaan
 * ini membuat satu lentera baru tersedia.
 */
export function recordRead(id, now = new Date()) {
  const day = dayKey(now);
  if (!id || snap.seen[id] === day) return false;
  const before = earnedOf();
  let seen = { ...snap.seen, [id]: day };
  const keys = Object.keys(seen);
  if (keys.length > SEEN_KEEP) seen = Object.fromEntries(keys.slice(-SEEN_KEEP).map((k) => [k, seen[k]]));
  const next = { ...snap, reads: snap.reads + 1, seen };
  commit(next);
  return earnedOf(next) > before;
}

/** Lepaskan satu lentera berisi harapan; true bila berhasil. book: harapannya sudah terkirim ke petal book. */
export function releaseLentera(msg = '', now = new Date(), { book = false } = {}) {
  if (availableOf() <= 0) return false;
  const text = String(msg).replace(/\s+/g, ' ').trim().slice(0, MSG_MAX);
  const lantern = { at: now.toISOString(), msg: text, ...(book ? { book: true } : {}) };
  commit({ ...snap, lanterns: [...snap.lanterns, lantern] });
  return true;
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const tanggal = (iso) => {
  const d = new Date(iso);
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
};

/** Kartu "Lihat Lentera Harapan": harapan-harapan pemain sendiri, terbaru dulu. */
export function lenteraCard(s = snap) {
  const list = [...s.lanterns].reverse();
  const lines = list.map(
    (l) => `${tanggal(l.at)}${l.book ? ' · dikirim ke petal book' : ''}\n${l.msg ? `“${l.msg}”` : '(dilepas tanpa tulisan)'}`,
  );
  const sent = list.some((l) => l.book);
  const next = readsToNext(s);
  return {
    name: 'Lentera Harapan',
    eyebrow: `#WhenThePetalsFall · ${list.length} lentera di langit Senja`,
    longDesc:
      (lines.length ? lines.join('\n\n') : 'Belum ada lentera yang dilepas.') +
      `\n\nBaca ${next} kartu lagi di Kereta Kenangan untuk mendapat lentera berikutnya. ` +
      (sent
        ? 'Harapan yang dikirim ke petal book dibaca admin dulu, lalu dijilid untuk Eli dan diserahkan lewat jalur resmi. Yang lain hanya tersimpan di perangkat ini.'
        : 'Harapanmu hanya tersimpan di perangkat ini.'),
    accent: '#f4c4d0',
  };
}
