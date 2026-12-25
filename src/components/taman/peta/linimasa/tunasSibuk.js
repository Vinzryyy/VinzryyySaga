/**
 * Yang bisa dikerjakan di Pulau Tunas: semangkuk bakso, kipas, klakson, jadwal,
 * latihan di depan cermin, dan lima barang murid yang tertinggal. Juga jadwal
 * bus dan bajaj, dan hujan sorenya. Modul murni; digambar TunasHidup.jsx.
 */
import { townHour } from '../dayClock';
import { TANTANGAN, bulat, catat, kataHasil, polaAcak, setPapan, tingkatOf } from './tantangan';
import { AULA, GEROBAK, HALTE_KOTA, MOTOR, diMuka } from './tunasTata';

/** Titik di bingkai model GedungAula (skala dan geseran sama dengan PulauTunas.jsx) → dunia. */
export const SKALA_AULA = 0.92;
export const LANTAI_AULA = 0.102;
export const diAula = (lx, lz) => diMuka(AULA, lx * SKALA_AULA, lz * SKALA_AULA - 0.22);
export const diHalte = (lx, lz) => [HALTE_KOTA.x + Math.cos(HALTE_KOTA.r) * lx + Math.sin(HALTE_KOTA.r) * lz, HALTE_KOTA.z - Math.sin(HALTE_KOTA.r) * lx + Math.cos(HALTE_KOTA.r) * lz];

// ------------------------------------------------------------ keadaan

const KEY = 'armeniaca.tunas-barang';
const baca = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((id) => BARANG.some((b) => b.id === id)) : [];
  } catch {
    return [];
  }
};
/** Barang yang tertinggal: letak, yang punya, dan kalimat saat ketemu. */
export const BARANG = [
  { id: 'sepatu', nama: 'Sepatu sebelah kiri', x: -8.75, z: 32.35, y: 0.02, kata: 'Yang sebelah kanan masih menunggu di Aula.' },
  { id: 'botol', nama: 'Botol minum', x: diHalte(-0.3, -0.08)[0], z: diHalte(-0.3, -0.08)[1], y: 0.291, kata: 'Ketinggalan di halte. Namanya ditulis pakai spidol, tapi sudah luntur.' },
  { id: 'bando', nama: 'Bando kuning', x: -2.72, z: 29.72, y: 0.02, kata: 'Pasti lepas waktu berlari pulang.' },
  { id: 'buku', nama: 'Buku catatan gerakan', x: -6.95, z: 34.3, y: 0.02, kata: 'Penuh panah kecil dan angka satu sampai delapan.' },
  { id: 'headphone', nama: 'Headphone', x: -3.1, z: 34.4, y: 0.02, kata: 'Lagunya masih jalan, pelan sekali.' },
];
let state = {
  kipas: false,
  // Mangkuk: 'kosong' | 'siap' | 'habis'; sisa 1..0 selama dimakan.
  bakso: 'kosong',
  cermin: null, // { mulai, ke, tepat } selama latihan
  bawa: [],
  kembali: typeof localStorage === 'undefined' ? [] : baca(),
};
const listeners = new Set();
export const getSibuk = () => state;
export function subscribeSibuk(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setSibuk(next) {
  state = { ...state, ...next };
  for (const fn of listeners) fn();
}
export const barangLengkap = (s = state) => s.kembali.length === BARANG.length;

function kembalikan() {
  const kembali = [...new Set([...state.kembali, ...state.bawa])];
  const n = state.bawa.length;
  setSibuk({ kembali, bawa: [] });
  try {
    localStorage.setItem(KEY, JSON.stringify(kembali));
  } catch {
    /* cukup di kunjungan ini */
  }
  const sisa = BARANG.length - kembali.length;
  if (!sisa) return ['Semua barang kembali', 'Besok tidak ada yang latihan dengan sepatu sebelah.'];
  return [n > 1 ? `${n} barang dikembalikan` : 'Satu barang dikembalikan', `Masih ada ${sisa} lagi di sekitar pulau.`];
}

// ------------------------------------------------------------ ajakan

const kabarHidup = (id) => typeof window !== 'undefined' && window.dispatchEvent(new CustomEvent('arme:tunas', { detail: id }));
const [KX, KZ] = diAula(0.7, 0.0);
const [JX, JZ] = diAula(0.62, -0.14);
const [CX, CZ] = diAula(0, 0.05);
const [BX, BZ] = diAula(0.52, 0.56);
const spot = (id, label, x, z, radius, mati) => ({ id, label, x, z, radius, lini: true, dulu: 1, get mati() { return mati ? mati() : false; } });
export const TUNAS_LANDMARKS = [
  spot('tunas-bakso', 'Pesan bakso', GEROBAK.x, GEROBAK.z + 0.25, 0.85, () => state.bakso === 'siap'),
  ...MOTOR.map((m, i) => spot(`tunas-motor-${i}`, 'Bunyikan klakson motor', m.x, m.z, 0.72)),
  spot('tunas-kipas', 'Tekan sakelar kipas', KX, KZ, 0.42, () => Boolean(state.cermin)),
  spot('tunas-jadwal', 'Baca jadwal latihan', JX, JZ, 0.36, () => Boolean(state.cermin)),
  { ...spot('tunas-cermin', '', CX, CZ, 0.62), get label() { return `Latihan di depan cermin (${TANTANGAN.cermin.tingkat[tingkatOf('cermin')]})`; }, get mati() { return Boolean(state.cermin); } },
  spot('tunas-henti', 'Berhenti latihan', CX, CZ, 1.4, () => !state.cermin),
  {
    ...spot('tunas-kotak', '', BX, BZ, 0.7),
    get label() { return state.bawa.length > 1 ? `Kembalikan ${state.bawa.length} barang` : 'Kembalikan barangnya'; },
    get mati() { return !state.bawa.length || Boolean(state.cermin); },
  },
  ...BARANG.map((b) => spot(`tunas-ambil-${b.id}`, `Ambil ${b.nama.toLowerCase()}`, b.x, b.z, 0.8, () => state.bawa.includes(b.id) || state.kembali.includes(b.id))),
];

/** Jalankan ajakan; kembaliannya [judul, teks] untuk kabar di layar, atau null. */
export function lakukanTunas(id) {
  const apa = id.slice('tunas-'.length);
  if (apa === 'bakso') {
    setSibuk({ bakso: 'siap' });
    kabarHidup('tuang');
    return ['Satu mangkuk, kuahnya banyak', 'Ditaruh di meja kecil. Duduk dulu di kursi merah.'];
  }
  if (apa.startsWith('motor-')) {
    kabarHidup(apa);
    return null;
  }
  if (apa === 'kipas') {
    setSibuk({ kipas: !state.kipas });
    kabarHidup('klik');
    return null;
  }
  if (apa === 'jadwal') return ['Jadwal latihan', 'Senin pemanasan dan vokal, Rabu gerak dasar, Jumat formasi. Sabtu ditulis merah: ulang dari awal.'];
  if (apa === 'cermin') {
    mulaiCermin();
    return ['Ikuti pelatih', ['Injak silang yang menyala di cermin.', 'Lebih cepat, dan urutannya berubah.', 'Silangnya cuma berkedip. Lihat gerak pelatih.'][state.cermin.t]];
  }
  if (apa === 'henti') {
    hentiCermin();
    return ['Istirahat dulu', 'Tanda silangnya masih di sana kalau mau mengulang.'];
  }
  if (apa === 'kotak') {
    kabarHidup('lengkap');
    return kembalikan();
  }
  const b = BARANG.find((q) => `ambil-${q.id}` === apa);
  if (!b || state.bawa.includes(b.id) || state.kembali.includes(b.id)) return null;
  setSibuk({ bawa: [...state.bawa, b.id] });
  kabarHidup('klik');
  return [b.nama, `${b.kata} Bawa ke Aula Belajar.`];
}

// ------------------------------------------------------------ latihan di depan cermin

/** Empat tanda silang di lantai Aula: 0 1 dekat cermin, 2 3 dekat pintu (bingkai model). */
export const TANDA = [[-0.25, -0.1], [0.25, -0.1], [-0.25, 0.2], [0.25, 0.2]];
export const HITUNGAN = [2, 3, 1, 0, 2, 1, 3, 0];
/** Tiap tingkat: jarak ketukan (ms), banyak hitungan, dan lama silangnya menyala. */
export const TINGKAT_CERMIN = [{ ketuk: 1500, n: 8, kedip: 1450 }, { ketuk: 1150, n: 10, kedip: 1100 }, { ketuk: 950, n: 12, kedip: 330 }];
/** Tunggu sampai pesan pembuka hilang: di HP ia menutupi cermin. */
const ANCANG = 5200;
export const abaCermin = { pad: -1, at: -1e9, contoh: false, girang: -1e9, lama: 1250 };
function mulaiCermin(now = performance.now()) {
  const t = tingkatOf('cermin');
  const { ketuk, n } = TINGKAT_CERMIN[t];
  abaCermin.lama = ketuk - 200;
  // Tingkat pertama memakai pola tetap supaya bisa dihafal.
  setSibuk({ cermin: { t, pola: t ? polaAcak(n) : HITUNGAN, mulai: now + ANCANG, ke: -1, tepat: 0 } });
}
export function hentiCermin() {
  abaCermin.pad = -1;
  setSibuk({ cermin: null });
  setPapan(null);
}
/** Tanda silang tempat pengunjung berdiri di (x, z), atau null. */
export function tandaDi(x, z) {
  let best = null;
  let d = 0.24;
  TANDA.forEach(([a, b], i) => {
    const [tx, tz] = diAula(a, b);
    const q = Math.hypot(tx - x, tz - z);
    if (q < d) [best, d] = [i, q];
  });
  return best;
}
const kena = { ke: -1, ya: false };
/**
 * Satu langkah latihan: dipanggil tiap frame dengan tanda yang diinjak.
 * Kembalian: 'ketuk' | 'tepat' | 'selesai' | null.
 */
export function langkahCermin(tanda, now = performance.now()) {
  const C = state.cermin;
  if (!C) return null;
  const { ketuk } = TINGKAT_CERMIN[C.t];
  const n = C.pola.length;
  const ke = Math.floor((now - C.mulai) / ketuk);
  if (ke < 0) return null;
  if (ke >= n) {
    abaCermin.girang = now;
    setSibuk({ cermin: null });
    setPapan(null);
    kena.ke = -1;
    return 'selesai';
  }
  setPapan({ id: 'cermin', tingkat: C.t, teks: `${C.tepat} tepat, hitungan ${ke + 1} dari ${n}`, sisa: bulat(1 - (now - C.mulai) / (ketuk * n)) });
  if (ke !== C.ke) {
    C.ke = ke;
    kena.ke = ke;
    kena.ya = false;
    Object.assign(abaCermin, { pad: C.pola[ke], at: now, contoh: false });
    return 'ketuk';
  }
  if (!kena.ya && tanda === C.pola[ke]) {
    kena.ya = true;
    C.tepat += 1;
    return 'tepat';
  }
  return null;
}
/** Silang mana yang menyala sekarang, atau -1. Di tingkat Gladi cuma berkedip. */
export const silangMenyala = (now = performance.now()) => {
  const C = state.cermin;
  return C && C.ke >= 0 && now - abaCermin.at < TINGKAT_CERMIN[C.t].kedip ? abaCermin.pad : -1;
};
/** Kabar penutup, sekaligus mencatat rekor dan tingkat berikutnya. */
export function nilaiCermin({ tepat, t, pola }) {
  const h = catat('cermin', t, tepat / pola.length, tepat);
  return [`${tepat} dari ${pola.length} hitungan tepat`, kataHasil('cermin', h, t)];
}

// ------------------------------------------------------------ bus dan bajaj

/** Semua di bingkai jalan (lx ke timur, lz ke selatan); arah 0 = moncong ke selatan. */
export const JAUH = 15;
const HALTE_LZ = 0.42;
const PUTAR = { lx: 0.28, lz: 5.5, r: 1.0, lz2: 4.5, r2: 0.77 };
const halus = (u) => u * u * (3 - 2 * u);
export const SIKLUS_BUS = 110;
const BERANGKAT = 45;
const HILANG = 58;
const DATANG = 70;
const MUNDUR = 84;
const PARKIR = 95;
const seperempat = Math.PI / 2;

/** Letak bus pada detik t di siklusnya. */
export function busPada(t) {
  const s = ((t % SIKLUS_BUS) + SIKLUS_BUS) % SIKLUS_BUS;
  if (s >= BERANGKAT && s < HILANG) {
    const u = (s - BERANGKAT) / (HILANG - BERANGKAT);
    const lz = HALTE_LZ + (JAUH - HALTE_LZ) * u * u * (1.7 - 0.7 * u);
    const q = Math.min(1, Math.max(0, (lz - 2) / 3.4));
    const miring = lz > 2 && lz < 5.4 ? Math.atan((-0.33 / 3.4) * 6 * q * (1 - q)) : 0;
    return { ada: true, lx: 0.05 - 0.33 * halus(q), lz, arah: miring, fase: 'pergi' };
  }
  if (s >= HILANG && s < DATANG) return { ada: false, lx: 0, lz: JAUH, arah: 0, fase: 'jauh' };
  if (s >= DATANG && s < MUNDUR) {
    const u = (s - DATANG) / (MUNDUR - DATANG);
    const lurus = JAUH - PUTAR.lz;
    const d = (lurus + PUTAR.r * seperempat) * (1 - (1 - u) ** 2);
    if (d < lurus) return { ada: true, lx: PUTAR.lx, lz: JAUH - d, arah: Math.PI, fase: 'datang' };
    const a = (d - lurus) / PUTAR.r;
    return { ada: true, lx: PUTAR.lx - PUTAR.r + PUTAR.r * Math.cos(a), lz: PUTAR.lz - PUTAR.r * Math.sin(a), arah: Math.PI + a, fase: 'datang' };
  }
  if (s >= MUNDUR && s < PARKIR) {
    const u = halus((s - MUNDUR) / (PARKIR - MUNDUR));
    const cx = PUTAR.lx - PUTAR.r;
    const cz = PUTAR.lz2 - PUTAR.r2;
    const busur = PUTAR.r2 * seperempat;
    const d = (busur + cz - HALTE_LZ) * u;
    if (d < busur) {
      const a = d / PUTAR.r2;
      return { ada: true, lx: cx + PUTAR.r2 * Math.sin(a), lz: cz + PUTAR.r2 * Math.cos(a), arah: 1.5 * Math.PI + a, fase: 'mundur' };
    }
    return { ada: true, lx: 0.05, lz: cz - (d - busur), arah: 2 * Math.PI, fase: 'mundur' };
  }
  return { ada: true, lx: 0.05, lz: HALTE_LZ, arah: 0, fase: 'parkir' };
}

/** Bajaj kedua: datang selagi bus parkir, putar balik di tempat, lalu pergi lagi. */
export function bajajPada(t) {
  const s = ((t % SIKLUS_BUS) + SIKLUS_BUS) % SIKLUS_BUS;
  const [a, b, c, d] = [4, 16, 20, 33];
  const R = 0.36;
  const Z = 5.0;
  if (s < a || s >= d) return { ada: false, lx: 0, lz: JAUH, arah: 0 };
  if (s < b) {
    const u = (s - a) / (b - a);
    return { ada: true, lx: 0.28, lz: JAUH - (JAUH - Z) * (1 - (1 - u) ** 1.6), arah: Math.PI };
  }
  if (s < c) {
    const q = halus((s - b) / (c - b)) * Math.PI;
    return { ada: true, lx: 0.28 - R + R * Math.cos(q), lz: Z - R * Math.sin(q), arah: Math.PI + q };
  }
  const u = (s - c) / (d - c);
  const lz = Z + (JAUH - Z) * u ** 1.6;
  return { ada: true, lx: -0.44 + 0.16 * halus(Math.min(1, (lz - Z) / 2.5)), lz, arah: 0 };
}

// ------------------------------------------------------------ hujan sore

/** Hujan sore tiap hari di Pulau Tunas, 0..1, pada jam kota. */
export const hujanSore = (jam = townHour()) => Math.max(0, Math.min(1, Math.min(jam - 15.5, 16.6 - jam) / 0.08));
