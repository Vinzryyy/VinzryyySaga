/**
 * Kemajuan cerita tiap pulau, tersimpan di perangkat ini: memuat ulang halaman
 * atau pulang dari ruangan melanjutkan dari perhentian terakhir. Diulang dari
 * awal hanya lewat buku cap (DaftarCerita.jsx). Modul ini memuat simpanannya
 * begitu diimpor (cerita tiap pulau dan buku cap).
 */
import { LANGKAH, getJejak, resetJejak, setJejak, subscribeJejak } from './jejak';
import { LANGKAH_SOROT, getSorot, resetSorot, setSorot, subscribeSorot } from './jejakSorot';
import { JUMLAH_PERAHU, LANGKAH_LANGIT, getLangit, resetLangit, setLangit, subscribeLangit } from './jejakLangit';
import { BABAK_MIMPI, LANGKAH_MIMPI, getMimpi, resetMimpi, setMimpi, subscribeMimpi } from './jejakMimpi';
import { LANGKAH_SENJA, NYALA_PULAU, getSenja, resetSenja, setSenja, subscribeSenja } from './jejakSenja';
import { LAMPU_PENUH, LANGKAH_TUNAS, getTunas, setTunas, subscribeTunas } from './jejakTunas';

export const KEY = 'armeniaca-cerita-pulau';
const bulat = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null);

/** tutup: hilangkan kalimat di layar; ambil: yang disimpan; pasang: menerapkan simpanan yang sudah diperiksa; ulang: kembali ke awal. */
export const CERITA_PULAU = [
  {
    id: 'bandung', pulau: 'Pulau Bandung', judul: 'Jejak Kecil', jumlah: LANGKAH.length, baca: getJejak, langganan: subscribeJejak,
    tutup: () => setJejak({ teks: null }),
    ambil: () => ({}),
    pasang: (at) => setJejak({ at }),
    ulang: resetJejak,
  },
  {
    id: 'tunas', pulau: 'Pulau Tunas', judul: 'Malam Pertama di Panggung', jumlah: LANGKAH_TUNAS.length, baca: getTunas, langganan: subscribeTunas,
    tutup: () => setTunas({ teks: null }),
    ambil: (s) => ({ lampu: s.lampu, usai: s.usai }),
    pasang: (at, v) => setTunas({ at, lampu: bulat(v.lampu, 0, LAMPU_PENUH) ?? 0, usai: v.usai === true || at === LANGKAH_TUNAS.length - 1 }),
    ulang: () => setTunas({ at: -1, teks: null, lampu: 0, i: 0, fase: 'diam', usai: false, padam: false }),
  },
  {
    id: 'sorot', pulau: 'Pulau Sorot', judul: 'Lampu yang Sempat Padam', jumlah: LANGKAH_SOROT.length, baca: getSorot, langganan: subscribeSorot,
    tutup: () => setSorot({ teks: null }),
    ambil: (s) => ({ lampu: s.lampu, menara: s.menara, usai: s.usai }),
    pasang: (at, v) =>
      setSorot({ at, lampu: bulat(v.lampu, 0, 100) ?? 0, menara: [0, 1, 2].map((i) => v.menara?.[i] === true), usai: v.usai === true || at === LANGKAH_SOROT.length - 1 }),
    ulang: resetSorot,
  },
  {
    id: 'langit', pulau: 'Pulau Langit Biru', judul: 'Tetap Menyala', jumlah: LANGKAH_LANGIT.length, baca: getLangit, langganan: subscribeLangit,
    tutup: () => setLangit({ teks: null }),
    ambil: (s) => ({ perahu: s.perahu, usai: s.usai }),
    pasang: (at, v) => setLangit({ at, perahu: bulat(v.perahu, 0, JUMLAH_PERAHU) ?? 0, usai: v.usai === true || at === LANGKAH_LANGIT.length - 1 }),
    ulang: resetLangit,
  },
  {
    id: 'mimpi', pulau: 'Pulau Mimpi', judul: 'Giliran Mengajari', jumlah: LANGKAH_MIMPI.length, baca: getMimpi, langganan: subscribeMimpi,
    tutup: () => setMimpi({ teks: null }),
    ambil: (s) => ({ babak: s.babak, usai: s.usai }),
    pasang: (at, v) => setMimpi({ at, babak: bulat(v.babak, 0, BABAK_MIMPI) ?? 0, usai: v.usai === true || at === LANGKAH_MIMPI.length - 1 }),
    ulang: resetMimpi,
  },
  {
    id: 'senja', pulau: 'Terminal Senja', judul: 'Perhentian Berikutnya', jumlah: LANGKAH_SENJA.length, baca: getSenja, langganan: subscribeSenja,
    tutup: () => setSenja({ teks: null }),
    ambil: (s) => ({ lepas: s.lepas, nyala: s.pulau, usai: s.usai }),
    pasang: (at, v) => setSenja({ at, lepas: v.lepas === true, pulau: bulat(v.nyala, 0, NYALA_PULAU.length) ?? 0, usai: v.usai === true || at === LANGKAH_SENJA.length - 1 }),
    ulang: resetSenja,
  },
];

/** Semua kalimat jejak di layar ditutup (naik atau turun kereta). */
export const tutupTeks = () => CERITA_PULAU.forEach((C) => C.baca().teks && C.tutup());

// id → { at, n, tamat, … }. n: jumlah perhentian saat disimpan; ceritanya berubah = mulai lagi.
let simpanan = {};
const lanjutan = new Set();

function tulis(C) {
  const s = C.baca();
  const baru = { at: s.at, n: C.jumlah, tamat: Boolean(simpanan[C.id]?.tamat) || s.at === C.jumlah - 1, ...C.ambil(s) };
  if (JSON.stringify(baru) === JSON.stringify(simpanan[C.id])) return;
  if (s.at < 0 && !simpanan[C.id]) return; // belum mulai
  simpanan = { ...simpanan, [C.id]: baru };
  try {
    localStorage.setItem(KEY, JSON.stringify(simpanan));
  } catch {
    /* cukup di kunjungan ini */
  }
}

export function muatCerita() {
  let v = {};
  try {
    v = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    /* simpanan rusak atau diblokir: mulai dari awal */
  }
  simpanan = {};
  lanjutan.clear();
  for (const C of CERITA_PULAU) {
    const q = v[C.id];
    if (!q || typeof q !== 'object') continue;
    const at = q.n === C.jumlah ? bulat(q.at, -1, C.jumlah - 1) ?? -1 : -1;
    simpanan[C.id] = { at, n: C.jumlah, tamat: q.tamat === true };
    if (at < 0) continue;
    C.pasang(at, q);
    if (at < C.jumlah - 1) lanjutan.add(C.id);
  }
}

/** Cerita pulau ini pernah diselesaikan (tetap benar walau sedang diulang)? */
export const pernahTamat = (id) => Boolean(simpanan[id]?.tamat);

/** Sekali per kunjungan: cerita `id` dilanjutkan dari simpanan. */
export const baruLanjut = (id) => lanjutan.delete(id);

if (typeof localStorage !== 'undefined') muatCerita();
for (const C of CERITA_PULAU) C.langganan(() => tulis(C));
