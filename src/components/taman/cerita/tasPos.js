/**
 * Keadaan cerita «Tas Pos»: tersimpan otomatis di perangkat ini.
 * { mulai, sampai: [id surat], kacamata, lem, selai: null | 'dicari' | 'dibawa',
 *   lonceng: null | 'dicari' | 'dibawa' (ceritanya), petik: [nomor pohon], label: 0–2 | null,
 *   lentera: null | 'dibawa' (pintunya sudah terbuka), warna: 0–3 | null,
 *   tulisan: kalimat pemain di surat ketujuh (juga selagi belum dikirim),
 *   tamat: sudah duduk di meja panjang }
 *
 * Adegan (naskah.js) baru mengubah keadaan sesudah dibaca sampai selesai, jadi
 * menutupnya di tengah jalan tidak menghilangkan apa pun.
 */
import { ADEGAN, KERTAS, LABEL, PETUNJUK, SESUDAH, SURAT } from './naskah';

const KEY = 'armeniaca.tasPos';
const ID = new Set(SURAT.map((s) => s.id));
const CARI = new Set(['dicari', 'dibawa']);
const AWAL = { mulai: false, sampai: [], kacamata: null, lem: null, selai: null, petik: [], label: null, lonceng: null, lentera: null, warna: null, tulisan: '', tamat: false };
/** Satu kalimat, supaya muat di amplop dan di layar penutup. */
export const PANJANG_TULISAN = 110;

const rapikan = (t) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, PANJANG_TULISAN) : '');
/** Data simpanan yang rusak atau dari versi lain dibersihkan, bukan ditolak semua. */
export function bersihkan(v) {
  if (!v || typeof v !== 'object' || v.mulai !== true) return AWAL;
  const sampai = Array.isArray(v.sampai) ? [...new Set(v.sampai.filter((id) => ID.has(id)))] : [];
  const cari = (k, surat) => (!sampai.includes(surat) && CARI.has(v[k]) ? v[k] : null);
  const selai = cari('selai', 'selai');
  const petik = selai === 'dicari' && Array.isArray(v.petik) ? [...new Set(v.petik.filter((n) => Number.isInteger(n) && n >= 0 && n < 7))].slice(0, 2) : [];
  const label = sampai.includes('selai') ? (LABEL[v.label] ? v.label : 0) : null;
  // Surat ketujuh tidak bisa sampai mendahului enam yang lain.
  if (sampai.length < SURAT.length && sampai.includes('kosong')) sampai.splice(sampai.indexOf('kosong'), 1);
  const tulisan = rapikan(v.tulisan);
  return { mulai: true, sampai, tulisan, tamat: v.tamat === true && sampai.length === SURAT.length, kacamata: cari('kacamata', 'bangku'), lem: cari('lem', 'sebelah'), selai, petik, label, lonceng: cari('lonceng', 'sumur'), lentera: cari('lentera', 'lentera'), warna: sampai.includes('lentera') ? (KERTAS[v.warna] ? v.warna : 0) : null };
}
function baca() {
  try {
    return bersihkan(JSON.parse(localStorage.getItem(KEY) || 'null'));
  } catch {
    return AWAL;
  }
}

let state = baca();
// Adegan yang sedang tampil: { id, no, dengan: warga yang menoleh } atau null.
let adegan = null;
let no = 0;
const listeners = new Set();
const umumkan = () => {
  for (const fn of listeners) fn();
};
export const getTas = () => state;
export const getAdegan = () => adegan;
export function subscribeTas(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setTas(next) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* cukup di kunjungan ini */
  }
  umumkan();
}
/** Semua surat kembali ke tas di stasiun. */
export function ulangTas() {
  state = AWAL;
  adegan = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* tidak tersimpan sejak awal */
  }
  umumkan();
}

export const semuaSampai = () => state.sampai.length === SURAT.length;
export const sampaikah = (id) => state.sampai.includes(id);
const sampaikan = (id) => (sampaikah(id) ? state : { ...state, sampai: [...state.sampai, id] });

/** Akibat adegan sesudah selesai dibaca. */
const AKIBAT = {
  pembuka: () => ({ ...state, mulai: true }),
  daun: () => sampaikan('daun'),
  kacamata: () => ({ ...state, kacamata: 'dicari' }),
  kacamataMalam: () => ({ ...state, kacamata: 'dicari' }),
  bangku: () => ({ ...sampaikan('bangku'), kacamata: null }),
  sobek: () => ({ ...state, lem: 'dicari' }),
  sebelah: () => ({ ...sampaikan('sebelah'), lem: null }),
  lengket: () => ({ ...state, selai: 'dicari' }),
  selai: (jawab) => ({ ...sampaikan('selai'), selai: null, petik: [], label: jawab ?? 0 }),
  sumur: () => ({ ...state, lonceng: 'dicari' }),
  sumurSudah: () => ({ ...sampaikan('sumur'), lonceng: null }),
  sumurCerita: () => ({ ...sampaikan('sumur'), lonceng: null }),
  ketuk: () => ({ ...state, lentera: 'dibawa' }),
  lentera: (jawab) => ({ ...sampaikan('lentera'), lentera: null, warna: jawab ?? 0 }),
  kosong: () => sampaikan('kosong'),
  penutup: () => ({ ...state, tamat: true }),
  lonceng: () => (state.lonceng === 'dicari' ? { ...state, lonceng: 'dibawa' } : state),
};
export function bukaAdegan(id, dengan = null) {
  if (!ADEGAN[id]) return false;
  adegan = { id, no: ++no, dengan };
  umumkan();
  return true;
}
/** selesai = dibaca sampai akhir (bukan ditutup). Mengembalikan id adegan yang tuntas. */
export function tutupAdegan(selesai, jawab) {
  const A = adegan;
  adegan = null;
  if (A && selesai && AKIBAT[A.id]) setTas(AKIBAT[A.id](jawab));
  else umumkan();
  return A && selesai ? A.id : null;
}

const ambil = (k) => {
  if (state[k] !== 'dicari') return false;
  setTas({ ...state, [k]: 'dibawa' });
  return true;
};
export const simpanTulisan = (t) => setTas({ ...state, tulisan: rapikan(t) });
export const ambilKacamata = () => ambil('kacamata');
export const ambilLem = () => ambil('lem');
/** Satu aprikot dari pohon `i`; tiap pohon hanya memberi satu. Mengembalikan jumlahnya, atau 0. */
export function petikAprikot(i) {
  if (state.selai !== 'dicari' || state.petik.includes(i)) return 0;
  const petik = [...state.petik, i];
  setTas(petik.length < 3 ? { ...state, petik } : { ...state, petik: [], selai: 'dibawa' });
  return petik.length;
}

/** Nenek di rumah dari petang sampai pagi (sama dengan jam tidurnya di TownVillagers). */
export const nenekDiRumah = (jam) => jam >= 19.6 || jam < 6.2;
/** Dua tetangga pulang waktu siang terik dan saat tidur. */
export const tetanggaDiRumah = (jam) => jam >= 21 || jam < 6 || (jam >= 10 && jam < 15);
/** Penjual selai pulang saat petang. */
export const penjualDiRumah = (jam) => jam >= 18.5 || jam < 5;
const TETANGGA = new Set(['kampung-obrol-a', 'kampung-obrol-b']);

/** Adegan yang menunggu bila warga `id` ditemui sekarang, atau null. `malam` = ditemui di rumahnya. */
export function adeganWarga(id, malam = false) {
  if (!state.mulai) return null;
  if (id === 'kampung-sapu' && !sampaikah('daun')) return 'daun';
  if (id === 'kota-bangku' && !sampaikah('bangku')) {
    if (state.kacamata === 'dibawa') return 'bangku';
    if (state.kacamata === 'dicari') return 'kacamataLagi';
    return malam ? 'kacamataMalam' : 'kacamata';
  }
  if (id === 'jual-selai' && !sampaikah('selai')) return state.selai === 'dibawa' ? (malam ? 'selai' : 'keDapur') : state.selai ? 'lengketLagi' : 'lengket';
  if (id === 'kota-sumur' && !sampaikah('sumur')) return state.lonceng === 'dibawa' ? 'sumurCerita' : state.lonceng ? 'sumurLagi' : 'sumur';
  if (id === 'pembuat-lentera') {
    if (sampaikah('lentera')) return suratBerikut()?.id === 'kosong' ? 'kosong' : null;
    return state.lentera === 'dibawa' ? 'lentera' : null;
  }
  if (TETANGGA.has(id) && !sampaikah('sebelah')) return state.lem === 'dibawa' ? 'sebelah' : state.lem ? 'sobekLagi' : 'sobek';
  return null;
}

/** Tambahan kalimat warga sesudah suratnya sampai (diucapkan lebih dulu). */
export const kataSesudah = (id) =>
  [state.sampai.length >= 3 && !sampaikah('lentera') && PETUNJUK[id], ...state.sampai.map((s) => SESUDAH[s]?.[id])].filter(Boolean);

/** Surat berikutnya yang bisa diantar sekarang. */
export const suratBerikut = () => (state.mulai ? (SURAT.find((s) => s.siap && !sampaikah(s.id)) ?? null) : null);

const LENTERA_DEPAN = [-11.11, 4.75];
/** Tempat lentera di depan bengkel [x, z], atau null selama belum dipasang. */
export const lenteraMenyala = () => (state.warna === null ? null : LENTERA_DEPAN);
