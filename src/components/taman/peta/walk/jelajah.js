/**
 * Menjelajah kota tanpa penanda di layar, dari pelajaran beberapa game dunia
 * terbuka:
 *   - angin yang menunjukkan jalan, bukan panah (Ghost of Tsushima);
 *   - tempat tinggi untuk melihat lalu memilih tujuan sendiri (Zelda BotW);
 *   - jalan yang sepi dibalas dengan kejutan kecil (A Short Hike);
 *   - catatan berisi kabar, bukan daftar tugas (Outer Wilds).
 *
 * Modul murni: data tempat, kejutan, titik pandang, dan apa yang sudah
 * ditemukan (di perangkat ini saja). Kejutan tidak bercerita tentang Eli.
 */
import { adaPada, WARGA } from '../linimasa/daftarWarga';
import { DEK, bandungToWorld } from '../linimasa/bandung';
import { MENARA_P } from '../linimasa/timur';
import { cityY } from '../tanah';
import { ISLAND_BY_ID, LINIMASA_LANDMARKS, STATIONS, linimasaActive } from '../linimasa/layout';
import { getKisahRead } from '../linimasa/kisahRead';
import { townHour } from '../dayClock';

const KEY = 'armeniaca.jelajah';
const RAHASIA_KEY = 'armeniaca-discoveries';

// ------------------------------------------------------------ data

/** Tempat yang punya nama; h = tinggi label dari tanah, r = jarak dianggap tiba. */
export const TEMPAT = [
  { id: 'pohon', nama: 'Pohon Terakhir', x: 0, z: 0, h: 4.6, r: 3.3 },
  { id: 'gerbang', nama: 'Gerbang', x: 0, z: 8.2, h: 4.4, r: 2.3 },
  { id: 'telaga', nama: 'Telaga Harapan', x: -7, z: -1, h: 2.4, r: 3.6 },
  { id: 'arsip', nama: 'Perpustakaan', x: 7, z: -1, h: 4.2, r: 4.1 },
  { id: 'menara', nama: 'Menara Jam', x: 0, z: -8, h: 6.6, r: 3.4 },
  { id: 'panggung', nama: 'Panggung Terbuka', x: 5, z: 5, h: 2.6, r: 3.1 },
  { id: 'airmancur', nama: 'Air Mancur', x: -3, z: 3.5, h: 1.8, r: 2.1 },
  ...STATIONS.map((S) => ({
    id: `st-${S.id}`,
    nama: S.id === 'kota' || S.terminal ? S.name : S.id === 'bandung' ? 'Pulau Bandung' : ISLAND_BY_ID[S.island].name,
    x: S.x,
    z: S.z,
    h: 2.6,
    r: 2.6,
    lini: true,
  })),
];

/**
 * Pasir di tepi air pada sudut deg (dari utara searah jarum jam). R dari pantai
 * lama yang bundar: selisihnya dari 20 menggeser ke air (+) atau ke darat (-).
 */
export const pantai = (deg, R) => {
  const a = (deg * Math.PI) / 180;
  const ux = Math.sin(a);
  const uz = -Math.cos(a);
  let r = 17.6;
  while (r < 40 && cityY(ux * r, uz * r) > -1.15) r += 0.05;
  r += Math.max(0, R - 20) * 0.4;
  return { x: ux * r, z: uz * r };
};
const penjual = WARGA.find((w) => w.id === 'balon');
const diBalon = bandungToWorld(...penjual.di);
/**
 * Kejutan kecil: `kabar` dibaca di catatan sebelum ketemu, `kata` sesudahnya.
 * jam: [mulai, selesai] WIB bila hanya ada pada waktu tertentu.
 */
export const KEJUTAN = [
  { id: 'kodok', nama: 'Kodok pantai utara', ...pantai(8, 20.2), kabar: 'Ada yang suka melompat di pantai utara.', kata: 'Tiga ekor, dan ketiganya pemalu.' },
  { id: 'lonceng', nama: 'Lonceng angin', ...pantai(50, 19.6), kabar: 'Kalau angin timur laut sedang lewat, terdengar denting kecil.', kata: 'Berdenting tiap kali ada yang lewat.' },
  { id: 'kerang', nama: 'Kerang besar', ...pantai(94, 20.75), kabar: 'Di pantai timur, laut bisa didengar dari dalam sesuatu.', kata: 'Suara lautnya tersimpan di dalam.' },
  { id: 'kepiting', nama: 'Kepiting pasir', ...pantai(124, 20.4), kabar: 'Penghuni pantai tenggara jalannya menyamping.', kata: 'Belum sempat disapa, sudah masuk pasir.' },
  { id: 'batu', nama: 'Susunan batu', ...pantai(268, 19.8), kabar: 'Seseorang mulai menyusun batu di pantai barat, lalu pulang.', kata: 'Sekarang ada batu darimu juga.' },
  { id: 'perahu', nama: 'Perahu kertas', ...pantai(316, 20.3), kabar: 'Perahu kecil di barat laut masih menunggu didorong.', kata: 'Akhirnya berlayar.' },
  { id: 'kunang', nama: 'Kunang-kunang', ...pantai(238, 19.7), jam: [18.5, 29], kabar: 'Setelah gelap, pantai barat daya punya lampu sendiri.', kata: 'Mereka cuma datang kalau malam.' },
  { id: 'kabut', nama: 'Kabut pagi', ...pantai(340, 19.7), jam: [5, 8], kabar: 'Yang bangun pagi bisa melihat laut utara menghilang.', kata: 'Sebentar lagi matahari mengangkatnya.' },
  { id: 'balon', nama: 'Penjual balon', x: diBalon.x, z: diBalon.z, jam: penjual.jam, lini: true, kabar: 'Ada yang berjualan warna di Bandung, sore saja.', kata: 'Besok sore ia datang lagi.' },
];

const dek = bandungToWorld(DEK.x, DEK.z);
const barat = bandungToWorld(-7.9, -2.8);
const menara = bandungToWorld(MENARA_P.x, MENARA_P.z);
/** Titik pandang: berdiri di sini, nama tempat di kejauhan muncul. */
export const PANDANG = [
  { id: 'pandang-pulau', x: -11.4, z: 12, r: 1.2, teropong: true },
  { id: 'pandang-bandung', x: 11.6, z: 11.8, r: 1.2, teropong: true },
  { id: 'pandang-kawah', x: dek.x, z: dek.z, r: 0.9, lini: true },
  { id: 'pandang-tepi', x: barat.x, z: barat.z, r: 0.6, lini: true },
  { id: 'pandang-menara', x: menara.x, z: menara.z, r: 0.75, lini: true },
];

// ------------------------------------------------------------ keadaan

const bacaSet = (key) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return new Set(Array.isArray(v) ? v : []);
  } catch {
    return new Set();
  }
};

let state = {
  ketemu: bacaSet(KEY),
  // Titik pandang tempat pemain berdiri, dan tempat yang sedang di tengah layar.
  pandang: null,
  bidik: null,
  // Tujuan yang dipilih sendiri dari titik pandang.
  tujuan: null,
  // Pulau dengan koleksi kelopak tempat pemain berada (kit/kelopakRuang.js).
  koleksi: null,
  pesan: null,
};
const listeners = new Set();
export const getJelajah = () => state;
export function subscribeJelajah(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setJelajah(next) {
  state = { ...state, ...next };
  for (const fn of listeners) fn();
}

let nomor = 0;
/** bawah: tampil di bawah layar, karena balon obrolan sedang di atas. */
export const kabari = (judul, teks = '', bawah = false, cerita = false) => {
  const pesan = { no: ++nomor, judul, teks, bawah, cerita };
  if (tahan) tahan.pesan = pesan;
  else setJelajah({ pesan });
};
let tahan = null;
/** Selama pertunjukan kabar lain menunggu; yang terakhir muncul sesudahnya. */
export function tahanKabar(on) {
  const sisa = tahan?.pesan;
  tahan = on ? { pesan: sisa ?? null } : null;
  if (!on && sisa) setJelajah({ pesan: sisa });
}
/** Kabar dari pertunjukan itu sendiri. */
export const kabariLangsung = (judul, teks = '') => setJelajah({ pesan: { no: ++nomor, judul, teks, bawah: false } });

/** Tandai sudah ditemukan; true bila baru. */
export function tandai(id) {
  if (state.ketemu.has(id)) return false;
  const ketemu = new Set(state.ketemu).add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...ketemu]));
  } catch {
    /* cukup di kunjungan ini */
  }
  setJelajah({ ketemu });
  return true;
}

/** Kejutan ditemukan: catat dan beri tahu sekali. */
export function temukan(id, bawah = false) {
  const K = KEJUTAN.find((k) => k.id === id);
  if (K && tandai(id)) kabari(K.nama, K.kata, bawah);
}

export const aktif = (T) => !T.lini || linimasaActive();
/** Kejutan ini sedang ada sekarang? */
export const sedangAda = (K, jam = townHour()) => aktif(K) && (!K.jam || adaPada(K.jam, jam));

/** Ajakan di titik pandang; labelnya mengikuti tempat di tengah layar. */
export const PANDANG_LANDMARKS = PANDANG.map((P) => ({
  id: P.id,
  get label() {
    return state.bidik ? `Ikuti angin ke ${state.bidik.nama}` : 'Lihat sekeliling, pilih tujuan';
  },
  x: P.x,
  z: P.z,
  radius: P.r,
  lini: P.lini,
}));

// ------------------------------------------------------------ tujuan angin

/** Semua yang belum ditemukan. `rahasia` = benda tersembunyi yang sudah muncul. */
export function belumKetemu(rahasia = []) {
  const kisah = getKisahRead();
  const dapat = bacaSet(RAHASIA_KEY);
  return [
    ...TEMPAT.filter((t) => aktif(t) && !state.ketemu.has(t.id)).map((t) => ({ ...t, jenis: 'tempat' })),
    ...KEJUTAN.filter((k) => sedangAda(k) && !state.ketemu.has(k.id)).map((k) => ({ ...k, r: 1.5, jenis: 'rahasia' })),
    ...rahasia.filter((h) => !dapat.has(h.id)).map((h) => ({ id: h.id, x: h.pos[0], z: h.pos[2], r: 1.4, jenis: 'rahasia' })),
    ...(linimasaActive() ? LINIMASA_LANDMARKS : [])
      .filter((l) => l.id.startsWith('kisah-') && !kisah.has(l.id))
      .map((l) => ({ id: l.id, x: l.x, z: l.z, r: l.radius, jenis: 'kisah' })),
  ];
}

/**
 * Ke mana angin bertiup. `jarak(x, z, r)` = panjang jalan kaki (Infinity bila
 * harus menyeberang). Yang terdekat lebih dulu; kalau semuanya di seberang,
 * angin menuju stasiun yang bisa dicapai.
 */
export function pilihTujuan(jarak, rahasia, lewati = [], titipan = null) {
  // Pilihan pemain dulu, lalu titipan yang sedang dibawa, baru yang belum ketemu.
  const utama = state.tujuan ?? titipan;
  const semua = utama ? [utama] : belumKetemu(rahasia);
  // Yang baru saja ditunjuk dari dekat dilewati dulu, kecuali tinggal itu.
  const sisa = semua.filter((c) => !lewati.includes(c.id));
  const calon = sisa.length ? sisa : semua;
  let best = null;
  let bd = Infinity;
  for (const c of calon) {
    const d = jarak(c.x, c.z, Math.max(1.2, c.r));
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  if (best) return { ...best, dekat: best.jenis !== 'tempat' && best.jenis !== 'titipan' && bd < 1.8 };
  if (!calon.length) return { ...TEMPAT[0], jenis: 'habis' };
  for (const l of STATIONS) {
    const d = jarak(l.x, l.z, 2.6);
    if (d < bd) {
      bd = d;
      best = l;
    }
  }
  return best && { id: best.id, x: best.x, z: best.z, r: 2.6, jenis: 'kereta', nama: best.name, ke: calon[0].nama };
}

export function kataAngin(T, arah = '') {
  const ikuti = `${arah}Ikuti kelopaknya.`;
  if (T.dekat) return ['Anginnya berputar di sini', 'Ada sesuatu di dekatmu. Lihat sekeliling.'];
  if (T.jenis === 'habis') return ['Semua sudah kamu temukan', 'Anginnya pulang ke Pohon Terakhir.'];
  if (T.jenis === 'kereta') return [`Angin bertiup ke ${T.nama}`, T.ke ? `Naik kereta untuk ke ${T.ke}.` : 'Lanjutkan dengan kereta.'];
  if (T.jenis === 'rahasia') return ['Angin menemukan sesuatu', ikuti];
  if (T.jenis === 'kisah') return ['Angin menuju sebuah kisah', ikuti];
  if (T.jenis === 'titipan') return [T.judul, ikuti];
  return [`Angin bertiup ke ${T.nama}`, ikuti];
}
