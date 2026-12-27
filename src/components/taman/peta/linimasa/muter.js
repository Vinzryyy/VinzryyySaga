/**
 * «Muter Sekali Lagi»: kenapa ada pasar kain, danau, pantai, dan yang lain di
 * Pulau Bandung. Angkot bapaknya Pak Sopir dulu cuma memutari bundaran; tiap
 * penumpang yang bilang "lebih jauh sedikit, Pak" menjadi satu tempat baru.
 *
 * Pak Sopir bercerita di jalan menuju tiap halte, warga di sana melanjutkan,
 * dan ceritanya menjadi lembar di Buku Perjalanan. Setelah lengkap, halte
 * terakhir yang belum bernama boleh dinamai pengunjung. Semua tokohnya rekaan
 * dan tidak pernah bicara tentang Eli. Disimpan di perangkat ini saja.
 */
import { kabari } from '../walk/jelajah';
import { bandungToWorld } from './bandung';
import { HALTE } from './lingkar';

const KEY = 'armeniaca.muter';
export const JUDUL_MUTER = 'Muter Sekali Lagi';
export const NAMA_MAKS = 22;

/** sopir: kalimatnya menjelang `halte`; warga + kata: kelanjutannya di tempat itu. */
export const BAGIAN = [
  {
    id: 'bundaran',
    judul: 'Satu Bundaran',
    petunjuk: 'Naik angkot dari halte mana saja. Pak Sopir suka bercerita.',
    lembar: 'Dulu angkot di sini cuma memutari bundaran Gedung Sate. Sore-sore isinya anak-anak pulang sekolah, menuju sanggar tari. Lalu ada yang bertanya, "Pak, bisa lebih jauh sedikit?" Bapak tidak pernah belajar bilang tidak.',
    sopir: ['Dulu rutenya cuma bundaran itu, lho. Bapak saya yang nyetir.', 'Sorenya penuh anak pulang sekolah, mau ke sanggar. Ributnya sampai ke klakson.', 'Lalu ada yang tanya, "Pak, bisa lebih jauh sedikit?" Dari situ jalannya jadi sepanjang ini.'],
  },
  {
    id: 'kain',
    halte: 'kain',
    judul: 'Tiga Meter Kain',
    petunjuk: 'Di pasar kain ada penjahit yang dulu selalu ketiduran di angkot.',
    lembar: 'Penumpang pertama yang minta lebih jauh seorang penjahit. Ia mencari kain untuk jok angkot, dan Bapak mengantarnya sampai ke tempat orang menurunkan gulungan kain. Besoknya sudah ada yang menggelar lapak.',
    sopir: ['Yang pertama minta itu penjahit. Perlunya cuma tiga meter kain.'],
    warga: 'kain-penjahit',
    kata: ['Waktu itu saya cuma butuh tiga meter, buat jok angkotnya.', 'Bapak menunggu saya memilih warna. Dua jam. Sampai pedagang lain ikut datang.', 'Akhirnya jadi pasar. Joknya jadi juga, tapi belakangan.'],
  },
  {
    id: 'danau',
    halte: 'danau',
    judul: 'Lapak yang Mengapung',
    petunjuk: 'Penjual buah di danau tahu kenapa tokonya bisa mengapung.',
    lembar: 'Hujan semalaman merendam lapak-lapak di ujung timur. Paginya para pedagang tidak pulang. Mereka mencari perahu, dan airnya dibiarkan jadi danau.',
    sopir: ['Sebentar lagi danau. Dulunya bukan danau.'],
    warga: 'apung-buah',
    kata: ['Dulu lapak kami di tanah, persis di bawah perahu ini.', 'Semalam hujan, paginya jeruk saya sudah berenang duluan.', 'Angkotnya tetap datang bawa pembeli. Masa kami yang tutup? Ya sudah, cari perahu.'],
  },
  {
    id: 'pantai',
    halte: 'pantai',
    judul: 'Tikar yang Kurang Lebar',
    petunjuk: 'Di padang timur, ibu yang piknik pernah kehabisan tempat.',
    lembar: 'Bekal yang selalu dilebihkan butuh tikar yang lebih lebar. Bapak mengantar rombongan itu terus ke timur sampai jalannya habis di laut, lalu membelokkan setirnya menyusuri pantai.',
    sopir: ['Di depan jalannya dulu mentok laut. Bapak ngerem, penumpangnya malah tepuk tangan.', 'Besoknya Bapak balik lagi, lalu belok. Jadilah jalan pantai ini.'],
    warga: 'piknik',
    kata: ['Di taman kota, tikarnya sampai menutupi jalan orang.', 'Saya tanya ke Bapak sopir, ada tempat yang lebih lapang? Beliau jalan terus.', 'Berhentinya di laut. Katanya, "Ini cukup, Bu?" Cukup, Pak. Cukup sekali.'],
  },
  {
    id: 'sarapan',
    halte: 'sarapan',
    judul: 'Sebelum Matahari',
    petunjuk: 'Di pojok sarapan, penjualnya bangun lebih pagi dari para sopir.',
    lembar: 'Angkot pertama berangkat jam lima, sebelum ada warung yang buka. Seorang penjual kupat tahu mulai menunggu sopir-sopir di tempat matahari paling dulu sampai. Yang lain ikut membawa pancinya masing-masing.',
    sopir: ['Nah, ini penyelamat kami. Berangkat jam lima, perut belum ada isinya.', 'Bapak dulu selalu pesan dua. Satu lagi buat penumpang pertama.'],
    warga: 'sarapan-ibu',
    kata: ['Ada angkot lewat sini tiap jam lima, sopirnya sarapan angin.', 'Kasihan. Besoknya saya bawa kupat tahu. Lusanya tetangga bawa mie kocok.', 'Sekarang lengkap, ada yamin, ada bandros. Mataharinya juga paling pagi di sini.'],
  },
  {
    id: 'teh',
    halte: 'teh',
    judul: 'Lampu Pertama',
    petunjuk: 'Pemetik teh di bukit ingat waktu jalannya masih gelap. Beliau ada sampai sore.',
    lembar: 'Para pemetik teh pulang berjalan kaki dalam gelap. Bapak mulai menunggu mereka tiap petang dengan lampu depan menyala. Lama-lama jalannya diberi lampu sendiri.',
    sopir: ['Kalau petang, Bapak parkir di kaki bukit. Lampunya dinyalakan, mesinnya tidak.', 'Ditanya penumpang, "Nunggu siapa, Pak?" Jawabnya, "Yang masih di atas."'],
    warga: 'teh-c',
    kata: ['Dulu kalau kemalaman, kami turun bukit sambil pegangan baju teman.', 'Suatu petang ada lampu angkot di bawah. Besoknya ada lagi. Besoknya lagi.', 'Sekarang lampunya sudah berjajar. Tapi kami masih suka menyapa angkot yang lewat.'],
  },
  {
    id: 'cepat',
    halte: 'cepat',
    judul: 'Supaya Bisa Pulang',
    petunjuk: 'Petugas peron tahu kenapa keretanya harus cepat.',
    lembar: 'Banyak yang berangkat ke Jakarta dan jarang pulang, karena jalannya jauh. Kereta cepat dibangun supaya pulang sebentar tetap bisa. Jembatan bambunya dibiarkan, untuk yang ingin pelan-pelan.',
    sopir: ['Di stasiun itu Bapak paling lama ngetem. Ada saja yang belum selesai pamitan.', 'Yang berangkat banyak. Yang pulang, dulu jarang.'],
    warga: 'peron-cepat',
    kata: ['Orang kira kereta ini supaya cepat berangkat. Bukan. Supaya cepat pulang.', 'Dulu ada ibu yang tiap Sabtu menunggu di sini, padahal keretanya belum ada.', 'Sekarang anaknya sampai sebelum tehnya dingin. Jembatan bambu tetap ada, buat yang tidak buru-buru.'],
  },
  {
    id: 'kampung',
    halte: 'kampung',
    judul: 'Turun di Rumah Biru',
    petunjuk: 'Tukang cat di Kampung Warni punya alasan untuk tiap warna.',
    lembar: 'Penumpang yang mengantuk sering kebablasan, karena semua rumah terlihat sama. Warga lalu mengecat rumahnya berbeda-beda, supaya setiap orang tahu kapan ia sudah sampai.',
    sopir: ['Dulu semua rumah di depan warnanya sama. Tiap malam ada saja yang kebablasan.'],
    warga: 'kampung-cat',
    kata: ['Rumah di sini dulu putih semua. Yang ketiduran di angkot suka salah masuk.', 'Pernah ada yang sudah makan malam, baru sadar itu dapur tetangga.', 'Makanya saya cat. Sekarang tinggal bilang, "Kiri, Pak, rumah biru."'],
  },
  {
    id: 'menara',
    halte: 'kampung',
    judul: 'Yang Datang dari Jauh',
    petunjuk: 'Anak kampung yang suka naik menara sedang menunggu sesuatu.',
    lembar: 'Anak-anak kampung ingin tahu lebih dulu siapa yang pulang hari itu. Mereka memanjat pinus sampai ibu-ibunya cemas, jadi warga membuatkan menara yang ada tangganya.',
    sopir: ['Lihat menara di belakang rumah? Kalau ada yang melambai, saya balas klakson.'],
    warga: 'kampung-pulang',
    kata: ['Dari atas, angkotnya kelihatan waktu masih sekecil kancing.', 'Dulu kakak-kakakku naiknya ke pohon pinus. Dimarahi, terus dibikinkan menara.', 'Aku yang teriak kalau ada yang pulang. Jadi nasinya bisa dihangatkan dulu.'],
  },
];
/** Setelah semuanya terdengar. */
export const PENUTUP_MUTER = ['Sudah dengar semuanya, ya? Tinggal satu halte lagi, di pantai barat.', 'Papannya kosong. Kata Bapak, "Itu buat penumpang yang belum naik."', 'Saya kira sekarang orangnya sudah naik. Kamu saja yang kasih nama.'];

const kosong = () => HALTE.find((h) => h.id === 'kosong');
const OLEH = new Map(BAGIAN.filter((B) => B.warga).map((B) => [B.warga, B]));
export const pencerita = [...OLEH.keys()];

// ------------------------------------------------------------ keadaan

export const rapikanNama = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/^halte /i, '').slice(0, NAMA_MAKS).trim();
function baca() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ada: BAGIAN.map((B) => B.id).filter((id) => Array.isArray(v?.ada) && v.ada.includes(id)), nama: rapikanNama(v?.nama) };
  } catch {
    return { ada: [], nama: '' };
  }
}
// ada: bagian yang sudah didengar; nama: nama halte terakhir; tulis: kotak namanya terbuka.
let state = { ...baca(), tulis: false };
const listeners = new Set();
export const getMuter = () => state;
export function subscribeMuter(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const pasangNama = () => {
  const h = kosong();
  h.nama = state.nama || 'Tanpa Nama';
  h.tutup = !state.nama; // angkot belum berhenti di halte yang belum bernama
};
export function setMuter(next) {
  state = { ...state, ...next };
  pasangNama();
  if (next.ada || next.nama !== undefined) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ada: state.ada, nama: state.nama }));
    } catch {
      /* cukup di kunjungan ini */
    }
  }
  for (const fn of listeners) fn();
}
pasangNama();

export const muterLengkap = (s = state) => s.ada.length === BAGIAN.length;
export const punyaMuter = (warga, s = state) => OLEH.has(warga) && !s.ada.includes(OLEH.get(warga).id);
/** Kalimat warga ini untuk ceritanya, atau null bila sudah didengar. */
export const muterDari = (warga) => (punyaMuter(warga) ? OLEH.get(warga).kata : null);

function tambah(B) {
  if (state.ada.includes(B.id)) return;
  setMuter({ ada: [...state.ada, B.id] });
  kabari(`Lembar baru: ${B.judul}`, muterLengkap() ? 'Semua cerita terkumpul. Ada satu halte di pantai barat yang belum bernama.' : `${state.ada.length} dari ${BAGIAN.length} cerita «${JUDUL_MUTER}».`, true);
}
/** Kalimat `kata` baru saja ditampilkan; kalimat terakhir menyelesaikan bagiannya. */
export function dengarMuter(warga, kata) {
  const B = OLEH.get(warga);
  if (B && B.kata.at(-1) === kata) tambah(B);
}

export function namaiHalte(s) {
  const nama = rapikanNama(s);
  if (!nama || !muterLengkap()) return false;
  setMuter({ nama, tulis: false });
  kabari(`Halte ${nama}`, 'Mulai sekarang angkot berhenti di sini. Bapak pasti senang.');
  return true;
}

// ------------------------------------------------------------ Pak Sopir di jalan

const JEDA = 5; // detik per kalimat, sedikit lebih lama dari kabarnya tampil
const terucap = new Set(); // sekali per kunjungan
const S = { antre: [], sampai: 0, lembar: null, halte: null };
export function mulaiNaik() {
  if (S.lembar) tambah(S.lembar); // turun tepat setelah kalimat terakhir
  Object.assign(S, { antre: [], sampai: 0, lembar: null, halte: null });
  // Yang terpotong karena turun diceritakan lagi dari awal.
  terucap.delete(BAGIAN[0].id);
  terucap.delete('penutup');
}
/** Tiap frame selama naik: `h` halte berikutnya, `ke` jaraknya, `t` detik. */
export function sopirBercerita(h, ke, t) {
  if (t < S.sampai && S.sampai - t < 60) return;
  if (S.lembar) {
    tambah(S.lembar);
    S.lembar = null;
    S.sampai = t + 4;
    return;
  }
  // Nama halte menyela cerita, supaya yang mau turun tidak terlewat.
  if (ke < 4.5 && ke > 0.4 && S.halte !== h.id) {
    S.halte = h.id;
    S.sampai = t + 3;
    kabari(`Halte ${h.nama}`, 'Mau turun di sini? Bilang "Kiri, Pak!"');
    return;
  }
  if (!S.antre.length) {
    const akhir = muterLengkap() && !state.nama;
    const B = BAGIAN[0];
    const antre = (kunci, kata, selesai) => {
      if (terucap.has(kunci)) return;
      terucap.add(kunci);
      S.antre.push(...kata.map((k, i) => ({ k, selesai: i === kata.length - 1 ? selesai : null })));
    };
    if (!state.ada.includes(B.id)) antre(B.id, B.sopir, B);
    else if (akhir) antre('penutup', PENUTUP_MUTER);
    else for (const C of BAGIAN) if (C.halte === h.id && ke > 5 && !state.ada.includes(C.id)) antre(C.id, C.sopir);
  }
  const x = S.antre.shift();
  if (x) {
    S.sampai = t + JEDA;
    kabari('Pak Sopir', x.k, false, true);
    S.lembar = x.selesai ?? null;
  }
}
export const lupakanUcapan = () => {
  terucap.clear();
  Object.assign(S, { antre: [], sampai: 0, lembar: null, halte: null });
};

// ------------------------------------------------------------ halte terakhir

const letak = kosong();
export const HALTE_KOSONG_LANDMARK = {
  id: 'muter-nama',
  get label() {
    return state.nama ? 'Ganti nama halte' : muterLengkap() ? 'Beri nama halte ini' : 'Baca papan halte';
  },
  // Sesudah bernama, titik naiknya angkot di tengah; papan namanya di ujung peneduh.
  get x() {
    return bandungToWorld(letak.teduh.x, letak.teduh.z + (state.nama ? 1.35 : 0)).x;
  },
  get z() {
    return bandungToWorld(letak.teduh.x, letak.teduh.z + (state.nama ? 1.35 : 0)).z;
  },
  get radius() {
    return state.nama ? 0.6 : 1.4;
  },
  lini: true,
};
export function sentuhHalteKosong() {
  if (muterLengkap()) setMuter({ tulis: true });
  else kabari('Papannya masih kosong', state.ada.length ? 'Belum semua ceritanya terkumpul. Lihat Buku Perjalanan.' : 'Naik angkot, lalu tanya Pak Sopir.');
}
/** Tujuan angin setelah semua cerita terkumpul. */
export const tujuanMuter = () => (muterLengkap() && !state.nama ? { id: 'muter-nama', jenis: 'titipan', judul: 'Halte yang belum bernama', nama: 'Halte tanpa nama', r: 1.6, ...bandungToWorld(letak.teduh.x, letak.teduh.z) } : null);
