/**
 * Warga yang saling terhubung: kabar yang menuntun ke kejutan (jelajah.js),
 * dan titipan kecil antarwarga. Tanpa skor, tanpa batas waktu.
 *
 * `obrolan(id, dasar)` memberi kalimat seorang warga saat ini, sesuai apa yang
 * sudah ditemukan dan dititipkan. Semua kalimat tetap (bukan dirangkai), supaya
 * bisa diberi suara. Tidak ada yang bercerita tentang Eli.
 */
import { WARGA, adaPada } from '../linimasa/daftarWarga';
import { bandungToWorld } from '../linimasa/bandung';
import { linimasaActive } from '../linimasa/layout';
import { townHour } from '../dayClock';
import { KISAH_BANDUNG, ceritaDari, tujuanLampion } from '../linimasa/kisahBandung';
import { BAGIAN, muterDari, tujuanMuter } from '../linimasa/muter';
import { letak } from '../../cerita/hadir';
import { PENJUAL, POHON_TAMAN, TORII } from '../town/tataLetak';
import { browse, storyKid } from '../wargaRoute';
import { getJelajah, kabari, pantai, temukan } from './jelajah';

const KEY = 'armeniaca.titipan';

/** Nama warga kota (TownVillagers.jsx) saat berbicara. */
export const WARGA_KOTA = {
  'kota-sapu': 'Penyapu jalan',
  'kota-siram': 'Tukang kebun',
  'kota-buah': 'Pembawa buah',
  'kota-sumur': 'Penimba sumur',
  'kota-bangku': 'Nenek di bangku',
  'kota-belanja': 'Pengunjung pasar',
  'kota-kelopak': 'Anak penghitung kelopak',
  'kota-putar': 'Anak yang berputar',
  'jual-jeruk': 'Penjual jeruk',
  'jual-sate': 'Penjual sate bakar',
  'jual-selai': 'Penjual selai',
  'jual-apel': 'Penjual apel',
  'jual-dango': 'Penjual dango',
  'kampung-sapu': 'Penyapu halaman',
  'kampung-obrol-a': 'Tetangga yang bercerita',
  'kampung-obrol-b': 'Tetangga yang mendengar',
  'piknik-a': 'Yang membawa bekal',
  'piknik-b': 'Yang menghabiskan bekal',
  'taman-tidur': 'Yang tidur siang',
  'taman-sandar': 'Penunggu teman',
  'taman-semut': 'Pengamat semut',
  'kampung-ayam': 'Pemberi makan ayam',
  'pembuat-lentera': 'Pembuat lentera',
};

/** kejutan → siapa yang tahu, katanya sebelum dan sesudah kamu menemukannya. */
export const KABAR = {
  kodok: { dari: 'kota-siram', belum: 'Kalau ke pantai utara, jalannya pelan-pelan. Ada yang gampang kaget di atas batu.', sudah: 'Sudah ketemu kodoknya? Kalau hujan, mereka mengajak saudaranya.' },
  lonceng: { dari: 'kota-sumur', belum: 'Waktu nimba tadi, ada denting kecil dari arah pantai timur laut.', sudah: 'Tadi dentingnya ramai sekali. Kamu yang lewat, ya?' },
  kerang: { dari: 'kota-belanja', belum: 'Kios-kios ini belum ada yang jual kerang. Yang besar masih di pantai timur.', sudah: 'Kamu sudah dengar kerangnya? Lautnya kedengaran jauh, padahal di depan mata.' },
  kepiting: { dari: 'sopir', belum: 'Penumpang saya pernah turun di pantai tenggara. Katanya disambut yang jalannya miring.', sudah: 'Nah, kepiting itu. Diajak naik angkot juga tidak mau.' },
  batu: { dari: 'kota-sapu', belum: 'Ada yang menyusun batu di pantai barat, lalu pulang. Belum selesai.', sudah: 'Susunan batunya bertambah satu. Terima kasih sudah meneruskan.' },
  perahu: { dari: 'kota-buah', belum: 'Ada perahu kertas di pantai barat laut. Tinggal didekati, dia berangkat sendiri.', sudah: 'Perahunya sudah berlayar? Semoga ingat jalan pulang.' },
  kunang: { dari: 'menari', belum: 'Kalau sudah gelap, di pantai barat daya ada bintang yang terbangnya rendah.', sudah: 'Kamu lihat bintang rendahnya? Aku hitung sampai sepuluh, terus lupa.' },
  kabut: { dari: 'belanja', belum: 'Coba bangun pagi sekali. Di pantai utara, lautnya hilang ditutup kabut.', sudah: 'Kamu kebagian kabutnya? Aku kesiangan terus.' },
  balon: { dari: 'ngopi-b', belum: 'Nanti sore ada penjual balon di dekat sungai. Dari sini kelihatan warnanya.', sudah: 'Balonnya bagus, kan? Punya kami lepas dua menit setelah dibayar.' },
};

const di = (id) => bandungToWorld(...WARGA.find((w) => w.id === id).di);
const jamDari = (id) => WARGA.find((w) => w.id === id).jam;

/** Layangan kedua jatuh di pantai kota, tidak jauh dari jembatan ke Bandung. */
export const LAYANG_JATUH = pantai(197, 19.9);

/** Kipas penjual sate tersangkut di rumput, di sisi luar tiang torii. */
export const KIPAS_JATUH = { x: TORII.pos[0] + Math.cos(TORII.rot) * 0.86, z: TORII.pos[2] - Math.sin(TORII.rot) * 0.86 };
const titik = (s) => ({ x: s.at[0], z: s.at[1] });
const TIDUR = { x: POHON_TAMAN[2].pos[0] - 0.45, z: POHON_TAMAN[2].pos[2] + 0.26 };

/** cari: benda harus ditemukan dulu; ke: penerimanya. */
export const TITIPAN = [
  {
    id: 'batagor',
    nama: 'Batagor hangat',
    dari: 'batagor',
    ke: 'kota-bangku',
    keNama: 'nenek di bangku dekat Gerbang kota',
    tujuan: { x: 1.65, z: 8.04, jam: [6.2, 19.6] },
    kapan: 'Ia di sana dari pagi sampai petang.',
    minta: ['Kamu mau ke kota? Titip sebungkus, ya.', 'Buat nenek di bangku dekat Gerbang. Dari dulu pesannya selalu satu, bumbunya dipisah.'],
    ingat: ['Batagornya buat nenek di bangku dekat Gerbang kota. Mumpung masih hangat.'],
    terima: ['Wah, dari Mang Batagor? Masih hangat.', 'Bumbunya dipisah. Dia masih ingat rupanya.', 'Duduk dulu sebentar, temani saya makan.'],
    sesudahDari: ['Katanya nenek itu senang, ya? Besok saya bungkuskan lagi.'],
    sesudahKe: ['Batagor kemarin itu enak sekali. Kalau ke Bandung lagi, salam, ya.'],
  },
  {
    id: 'payung',
    nama: 'Payung yang ketinggalan',
    dari: 'petugas',
    ke: 'angklung',
    keNama: 'guru angklung di pendopo Bandung',
    tujuan: { ...di('angklung'), jam: jamDari('angklung') },
    kapan: 'Ia mengajar dari pagi sampai malam.',
    minta: ['Ada payung ketinggalan di kereta pagi. Gagangnya diikat tali angklung.', 'Pemiliknya pasti guru di pendopo. Boleh titip? Saya tidak bisa meninggalkan peron.'],
    ingat: ['Payungnya buat guru angklung di pendopo. Lewat titian bambu lebih cepat.'],
    terima: ['Payung saya! Pantas tadi rasanya ada nada yang kurang.', 'Terima kasih sudah mengantar. Hujan di sini suka datang tanpa mengetuk.'],
    sesudahDari: ['Payungnya sudah sampai, ya? Satu barang pulang, satu orang tidak kehujanan.'],
    sesudahKe: ['Payung itu sekarang saya gantung dekat angklung. Biar tidak lupa lagi.'],
  },
  {
    id: 'layangan',
    nama: 'Layangan yang putus',
    dari: 'layangan',
    ke: 'layangan',
    keNama: 'anak layangan di Bandung',
    tujuan: { ...di('layangan'), jam: jamDari('layangan') },
    cari: { ...LAYANG_JATUH, temu: 'Layangannya ketemu', petunjuk: 'Jatuhnya di pantai kota, dekat jembatan.' },
    kapan: 'Ia bermain dari pagi sampai menjelang magrib.',
    minta: ['Layanganku yang satu lagi putus. Terbangnya ke arah kota.', 'Kayaknya jatuh di pantai dekat jembatan. Kalau ketemu, bawa ke sini, ya!'],
    ingat: ['Belum ketemu? Warnanya biru, ekornya panjang. Di pantai dekat jembatan.'],
    terima: ['Ketemu! Kirain sudah jadi milik laut.', 'Lihat, ya. Sekarang dua-duanya terbang.'],
    sesudahDari: ['Yang biru sekarang paling tinggi. Mungkin senang habis jalan-jalan.'],
    sesudahKe: [],
  },
  // Empat titipan antarwarga kota. `pada`: tempat penerimanya menurut jamnya.
  {
    id: 'apel',
    nama: 'Apel yang miring',
    dari: 'jual-apel',
    ke: 'kota-kelopak',
    keNama: 'anak yang menghitung kelopak, di bunga-bunga barat laut',
    pada: [{ jam: [6.6, 15], x: -5.8, z: -5.75 }, { jam: [15, 19], ...titik(storyKid(0)) }],
    kapan: 'Sore ia ikut mendengarkan dongeng, malam sudah pulang.',
    minta: ['Titip satu apel buat anak yang di dekat bunga. Yang miring, dia sukanya itu.'],
    ingat: ['Apelnya buat anak yang menghitung kelopak. Dekati pelan-pelan, nanti hitungannya buyar.'],
    terima: ['Tiga puluh satu, tiga puluh... yah. Eh, apel miring!', 'Ini dihitung satu, atau satu setengah?'],
    sesudahDari: ['Katanya apelnya dihitung satu setengah. Saya setuju.'],
    sesudahKe: ['Kelopaknya ada tiga puluh empat. Sama apel jadi tiga puluh lima setengah.'],
  },
  {
    id: 'kipas',
    nama: 'Kipas yang terbang',
    dari: 'jual-sate',
    ke: 'jual-sate',
    keNama: 'penjual sate bakar',
    pada: [{ jam: [5.5, 18.4], x: 0.9 * Math.sign(PENJUAL[1].meja[0]), z: PENJUAL[1].meja[1] }],
    cari: { ...KIPAS_JATUH, temu: 'Kipasnya ketemu', petunjuk: 'Terbawa angin ke arah torii.' },
    kapan: 'Ia berjualan dari pagi sampai petang.',
    minta: ['Kipas saya terbawa angin, ke arah torii. Apinya jadi manja, maunya ditiup.'],
    ingat: ['Kipasnya anyaman bambu, pinggirnya hitam. Kayaknya nyangkut dekat torii.'],
    terima: ['Nah, ini dia. Lihat, apinya langsung semangat.'],
    sesudahDari: ['Kipasnya sekarang saya ikat. Kalau terbang lagi, gerobaknya ikut.'],
    sesudahKe: [],
  },
  {
    id: 'teh',
    nama: 'Teh yang keburu dingin',
    dari: 'jual-dango',
    ke: 'taman-tidur',
    keNama: 'orang yang tidur siang di taman timur',
    pada: [{ jam: [7.2, 18.3], ...TIDUR }],
    kapan: 'Ia di bawah pohon dari pagi sampai petang.',
    minta: ['Dari tadi teh ini punya orang yang tidur di taman timur. Titip, ya. Jangan dibangunkan.'],
    ingat: ['Taruh saja di dekatnya. Kalau dia bangun, itu karena wanginya.'],
    terima: ['Hmm? Aku tidak tidur. Aku memeriksa langit dari dalam.', 'Tehnya masih hangat. Berarti aku tidurnya sebentar.'],
    sesudahDari: ['Cangkirnya kembali bersih, ada daunnya satu. Itu caranya bilang terima kasih.'],
    sesudahKe: ['Aku sudah bangun. Ini versi bangunku.'],
  },
  {
    id: 'semut',
    nama: 'Kabar dari jalan semut',
    dari: 'taman-semut',
    ke: 'kampung-ayam',
    keNama: 'pemberi makan ayam di kampung',
    pada: [{ jam: [6, 10], x: 8.1, z: -5.28 }, { jam: [10, 15], ...titik(browse('b1')) }, { jam: [15, 18.3], x: 8.1, z: -5.28 }],
    kapan: 'Siang ia belanja di pasar, malam sudah pulang.',
    minta: ['Tolong bilang ke yang memberi makan ayam, jagungnya jatuh satu di jalan semut.', 'Bukan mengeluh. Semutnya senang sekali. Mereka cuma kewalahan.'],
    ingat: ['Pesannya buat yang memberi makan ayam di kampung. Satu jagung, dua ratus semut.'],
    terima: ['Satu butir, dan mereka angkat bersama-sama?', 'Kalau begitu besok saya jatuhkan dua. Pura-pura tidak sengaja.'],
    sesudahDari: ['Hari ini jatuhnya dua. Mereka sekarang bikin jalan dua arah.'],
    sesudahKe: ['Ayamnya curiga jagungnya berkurang dua. Tolong jangan bilang.'],
  },
];
/** Warga kota yang terlibat titipan: di HP ikut digambar saat pemain mendekat. */
export const WARGA_TITIPAN = new Set(TITIPAN.flatMap((T) => [T.dari, T.ke]).filter((id) => id in WARGA_KOTA));
/** Yang sedang ditunggu pemain: penerima barang yang dibawa. */
export const ditunggu = (id) => TITIPAN.some((T) => T.ke === id && (state[T.id] === 'dibawa' || state[T.id] === 'dicari'));
/** Penerima titipan sekarang: letak sosoknya, atau tempatnya menurut jam; null bila sudah pulang. */
function tujuanDari(T, jam) {
  if (T.pada) {
    const p = T.pada.find((q) => adaPada(q.jam, jam));
    // Penjual didatangi dari depan lapaknya, bukan dari belakang meja.
    return p && T.dari !== T.ke ? letak(T.ke) ?? p : p ?? null;
  }
  return adaPada(T.tujuan.jam, jam) ? T.tujuan : null;
}
const SAH = new Set(['dicari', 'dibawa', 'selesai']);

// ------------------------------------------------------------ keadaan

function baca() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return Object.fromEntries(TITIPAN.filter((t) => SAH.has(v?.[t.id])).map((t) => [t.id, v[t.id]]));
  } catch {
    return {};
  }
}
let state = baca();
const listeners = new Set();
export const getTitipan = () => state;
export function subscribeTitipan(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setTitipan(next) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* cukup di kunjungan ini */
  }
  for (const fn of listeners) fn();
}
const ubah = (id, status) => setTitipan({ ...state, [id]: status });

/** Layangan di pantai dipungut. */
export function pungut(id) {
  if (state[id] !== 'dicari') return;
  ubah(id, 'dibawa');
  const T = TITIPAN.find((t) => t.id === id);
  kabari(T.cari.temu, `Kembalikan ke ${T.keNama}.`);
}

/** Kalimat warga `id` sekarang. Memanggil ini = percakapan dimulai. */
export function obrolan(id, dasar) {
  // Cerita bersambung menunggu titipan yang sedang dibawa ke orang ini.
  const cerita = TITIPAN.some((T) => T.ke === id && state[T.id] === 'dibawa') ? null : muterDari(id) ?? ceritaDari(id);
  if (cerita) return cerita;
  for (const T of TITIPAN) {
    const s = state[T.id];
    if (s === 'dibawa' && id === T.ke) {
      ubah(T.id, 'selesai');
      kabari('Titipan sampai', T.nama, true);
      return T.terima;
    }
    if (id === T.dari) {
      if (!s) {
        ubah(T.id, T.cari ? 'dicari' : 'dibawa');
        kabari(T.nama, T.cari ? T.cari.petunjuk : `Antar ke ${T.keNama}.`, true);
        return [dasar[0], ...T.minta];
      }
      if (s !== 'selesai') return T.ingat;
      return [...T.sesudahDari, ...dasar];
    }
    if (s === 'selesai' && id === T.ke) return [...T.sesudahKe, ...dasar];
  }
  if (id === 'balon') temukan('balon', true);
  const { ketemu } = getJelajah();
  for (const [k, K] of Object.entries(KABAR)) {
    if (K.dari === id) return ketemu.has(k) ? [K.sudah, ...dasar] : [...dasar.slice(0, 1), K.belum, ...dasar.slice(1)];
  }
  return dasar;
}

/** Tujuan angin untuk titipan yang sedang berjalan dan bisa diselesaikan sekarang. */
export function tujuanTitipan(jam = townHour()) {
  if (!linimasaActive()) return null;
  for (const T of TITIPAN) {
    const s = state[T.id];
    if (s === 'dicari') return { id: `titip-${T.id}`, jenis: 'titipan', judul: `Mencari: ${T.nama.toLowerCase()}`, nama: T.nama, r: 1.4, x: T.cari.x, z: T.cari.z };
    const D = s === 'dibawa' ? tujuanDari(T, jam) : null;
    if (D) return { id: `titip-${T.id}`, jenis: 'titipan', judul: `Mengantar: ${T.nama.toLowerCase()}`, nama: T.nama, r: 1.6, x: D.x, z: D.z };
  }
  return tujuanLampion() ?? tujuanMuter();
}

/** Semua kalimat yang bisa diucapkan warga: [id, nama, kalimat]. */
export function semuaKalimat(kota = []) {
  const out = [];
  const nama = Object.fromEntries([...WARGA.map((w) => [w.id, w.nama]), ...Object.entries(WARGA_KOTA)]);
  const tambah = (id, ...k) => k.forEach((t) => out.push([id, nama[id] ?? id, t]));
  for (const [id, dasar] of kota) tambah(id, ...dasar);
  for (const K of Object.values(KABAR)) tambah(K.dari, K.belum, K.sudah);
  for (const T of TITIPAN) {
    tambah(T.dari, ...T.minta, ...T.ingat, ...T.sesudahDari);
    tambah(T.ke, ...T.terima, ...T.sesudahKe);
  }
  for (const K of KISAH_BANDUNG) for (const b of K.bagian ?? []) tambah(b.dari, ...b.kata, ...(K.salah ?? []));
  for (const B of BAGIAN) if (B.warga) tambah(B.warga, ...B.kata);
  return out;
}
