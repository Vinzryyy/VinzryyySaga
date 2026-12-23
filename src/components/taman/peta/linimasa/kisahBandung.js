/**
 * Bandung Sejuta Kisah: enam warga dengan cerita bersambung, dan satu lembar
 * untuk gadis kecil yang jejaknya diikuti sampai kereta (jejak.js).
 *
 * Tiap disapa, seorang pencerita melanjutkan satu bagian. Lembarnya masuk buku
 * setelah bagian terakhirnya selesai didengar. Semua cerita warga rekaan
 * Armeniaca dan tidak pernah tentang Eli; lembar `gadis` hanya memuat yang
 * pernah ditulis @H_EliJKT48. Disimpan di perangkat ini saja.
 */
import { kabari } from '../walk/jelajah';
import { LAPANGAN, bandungToWorld } from './bandung';

const KEY = 'armeniaca.kisahBandung';
export const JUDUL_BANDUNG = 'Bandung Sejuta Kisah';

/** bagian: { dari: siapa yang menceritakan, kata: kalimatnya }. */
export const KISAH_BANDUNG = [
  {
    id: 'halaman',
    judul: 'Satu Halaman',
    petunjuk: 'Di meja kopi, ada yang belum selesai menulis.',
    lembar: 'Seorang penulis ingin menulis satu halaman tentang Bandung. Yang jadi cuma judulnya. Sisanya ia biarkan kosong, untuk diisi siapa saja yang lewat.',
    bagian: [
      { dari: 'ngopi-a', kata: ['Aku mau menulis tentang Bandung. Satu halaman saja.', 'Baru satu kalimat, sudah ada yang lewat dengan cerita yang lebih bagus.'] },
      { dari: 'ngopi-a', kata: ['Kutulis kota ini punya seribu kisah. Kucoret, kurang.', 'Kutulis seratus ribu. Kopiku keburu dingin, kucoret lagi.'] },
      { dari: 'ngopi-a', kata: ['Akhirnya jadi juga. Judulnya: Bandung Sejuta Kisah.', 'Halamannya sengaja kubiarkan kosong. Biar diisi yang lewat. Kamu juga.'] },
    ],
  },
  {
    id: 'kopi',
    judul: 'Utang Segelas Kopi',
    petunjuk: 'Dua sahabat di meja sebelahnya belum juga pulang.',
    lembar: 'Dua sahabat punya utang segelas kopi sejak sekolah. Belum pernah dilunasi, supaya selalu ada alasan untuk bertemu lagi.',
    salah: ['Bagian itu dia yang paling ingat. Tanya yang di seberangku.'],
    bagian: [
      { dari: 'ngopi-b', kata: ['Waktu sekolah, aku pinjam uang jajannya buat segelas kopi.', 'Janjinya kubayar minggu depan.'] },
      { dari: 'ngopi-c', kata: ['Minggu depannya dia datang. Dompetnya ketinggalan.', 'Minggu berikutnya lagi, aku yang pura-pura lupa menagih.'] },
      { dari: 'ngopi-b', kata: ['Sudah belasan tahun. Utangnya masih satu gelas.', 'Kalau lunas, nanti kami tidak punya alasan buat ketemu.'] },
    ],
  },
  {
    id: 'jok',
    judul: 'Penumpang Terakhir',
    petunjuk: 'Di samping angkot hijau, ada yang memanggil penumpang.',
    lembar: 'Seorang sopir dulu melambat supaya penumpang terakhirnya tidak terbangun. Bertahun-tahun kemudian, penumpang itu menjahitkan jok baru untuk angkotnya.',
    bagian: [
      { dari: 'sopir', kata: ['Angkot ini dulu punya bapak saya. Joknya sudah tiga kali ganti, klaksonnya belum.', 'Kata Bapak, klakson itu buat menyapa. Bukan buat marah.'] },
      { dari: 'sopir', kata: ['Dulu ada penjahit yang selalu naik paling akhir, lalu ketiduran.', 'Bapak jadi menyetir pelan sekali. Katanya sayang kalau sampai terbangun.'] },
      { dari: 'sopir', kata: ['Waktu saya mulai narik sendiri, penjahit itu naik lagi. Bawa bungkusan besar.', '"Buat bapakmu," katanya. Isinya jok baru. Yang sekarang itu, buatannya.'] },
    ],
  },
  {
    id: 'nada',
    judul: 'Satu Nada',
    petunjuk: 'Guru di pendopo sanggar pernah bosan dengan angklungnya.',
    lembar: 'Seorang anak bosan karena cuma kebagian satu nada, lalu membolos. Ternyata tiap sampai di nadanya, semua temannya berhenti dan menunggu.',
    bagian: [
      { dari: 'angklung', kata: ['Waktu kecil saya cuma kebagian satu nada, di pojok paling belakang.', 'Saya kesal. Buat apa latihan kalau bunyinya cuma satu?'] },
      { dari: 'angklung', kata: ['Suatu hari saya sengaja tidak datang. Lagunya tetap dimainkan.', 'Tapi tiap sampai di nada saya, semuanya berhenti. Menunggu.'] },
      { dari: 'angklung', kata: ['Sejak itu saya tidak pernah bolos lagi.', 'Makanya sekarang murid di pojok belakang selalu saya sapa paling dulu.'] },
    ],
  },
  {
    id: 'bangku',
    judul: 'Bangku untuk Dua Orang',
    petunjuk: 'Dekat panggung tari, ada yang duduk di bangku tiap sore.',
    lembar: 'Seorang pemain kendang sengaja salah satu ketukan di tiap pentas, supaya satu orang di bangku penonton tertawa. Bangkunya masih ia tempati, separuhnya selalu ia sisakan.',
    bagian: [
      { dari: 'kakek', kata: ['Duduk, duduk. Bangku ini memang buat dua orang.', 'Dulu yang di sebelah saya istri saya. Ia hafal semua tarian di panggung itu.'] },
      { dari: 'kakek', kata: ['Kami kenal gara-gara kendang. Saya salah pukul, ia tertawa paling keras.', 'Sejak itu saya sengaja salah satu ketukan. Tiap pentas.'] },
      { dari: 'kakek', kata: ['Sekarang saya menonton sendiri. Tapi kalau ada yang salah ketuk, saya masih menengok ke sebelah.', 'Anehnya, bangku ini tidak pernah terasa kosong.'] },
    ],
  },
  {
    id: 'bekal',
    judul: 'Bekal Dilebihkan',
    petunjuk: 'Di rumput dekat Gedung Sate, ada yang menggelar tikar sampai petang.',
    lembar: 'Seorang ibu selalu membawa bekal lebih untuk siapa pun yang lewat. Suatu hari ia sendiri yang diberi makan, oleh anak yang dulu ikut makan dari rantangnya.',
    bagian: [
      { dari: 'piknik', kata: ['Bekalnya tiga, yang makan lima. Dari dulu begitu.', 'Selalu ada saja yang lewat dan kelihatan lapar.'] },
      { dari: 'piknik', kata: ['Ini kebiasaan ibu saya. Rantangnya selalu dilebihkan.', 'Waktu kecil saya protes. Kok lauk saya yang dikurangi?'] },
      { dari: 'piknik', kata: ['Pernah saya ke sini tanpa bekal. Ada yang duduk, lalu menyodorkan lemper.', 'Ternyata anak yang dulu sering ikut makan. Sekarang ia yang bawa lebih.'] },
    ],
  },
  {
    id: 'gadis',
    judul: 'Gadis Kecil yang Suka Menari',
    petunjuk: 'Ikuti jejak kaki kecil dari panggung tari sampai ke pintu kereta.',
    lembar: 'Sepulang sekolah ia ingin cepat-cepat sampai ke sanggar. Ia belajar koreo baru, ikut jam tambahan, dan mengintip kelas senior supaya bisa ikut menari di sana. Bertahun-tahun kemudian, ia benar-benar jadi anggota idol grup.',
    sumber: 'Dari tweet @H_EliJKT48, 25 Oktober 2026',
    bagian: null,
  },
];
const PENCERITA = new Map();
for (const K of KISAH_BANDUNG) for (const b of K.bagian ?? []) PENCERITA.set(b.dari, K);
export const pencerita = [...PENCERITA.keys()];
const panjang = (K) => K.bagian?.length ?? 1;

// ------------------------------------------------------------ keadaan

function baca() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    const bab = {};
    for (const K of KISAH_BANDUNG) if (Number.isInteger(v?.bab?.[K.id])) bab[K.id] = Math.max(0, Math.min(panjang(K), v.bab[K.id]));
    return bab;
  } catch {
    return {};
  }
}
// bab: bagian yang sudah didengar per kisah; judul: judul pulau sedang tampil; lepas: lampion sedang naik.
let state = { bab: baca(), judul: false, lepas: false };
const listeners = new Set();
export const getKisah = () => state;
export function subscribeKisah(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setKisah(next) {
  state = { ...state, ...next };
  if (next.bab) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ bab: state.bab }));
    } catch {
      /* cukup di kunjungan ini */
    }
  }
  for (const fn of listeners) fn();
}

export const tamat = (id, s = state) => (s.bab[id] ?? 0) >= panjang(KISAH_BANDUNG.find((K) => K.id === id));
export const jumlahLembar = (s = state) => KISAH_BANDUNG.filter((K) => tamat(K.id, s)).length;
export const lengkap = (s = state) => jumlahLembar(s) === KISAH_BANDUNG.length;

const bagianKini = (K, s) => K?.bagian?.[s.bab[K.id] ?? 0] ?? null;
/** Warga ini punya bagian cerita yang belum didengar? */
export const punyaCerita = (warga, s = state) => bagianKini(PENCERITA.get(warga), s)?.dari === warga;

/** Kalimat cerita untuk warga ini sekarang, atau null bila ceritanya sudah habis. */
export function ceritaDari(warga) {
  const K = PENCERITA.get(warga);
  const b = bagianKini(K, state);
  if (!b) return null;
  return b.dari === warga ? b.kata : K.salah;
}

function tambahLembar(K) {
  const n = jumlahLembar();
  kabari(`Lembar baru: ${K.judul}`, lengkap() ? 'Bukunya lengkap. Datanglah ke air mancur Gedung Sate.' : `${n} dari ${KISAH_BANDUNG.length} kisah ada di buku capmu.`, true);
}
/** Kalimat `kata` baru saja ditampilkan. Kalimat penutup bagian memajukan ceritanya. */
export function dengar(warga, kata) {
  const K = PENCERITA.get(warga);
  const b = bagianKini(K, state);
  if (!b || b.dari !== warga || b.kata.at(-1) !== kata) return;
  setKisah({ bab: { ...state.bab, [K.id]: (state.bab[K.id] ?? 0) + 1 } });
  if (tamat(K.id)) tambahLembar(K);
}
/** Jejak kecil sudah diikuti sampai pintu kereta. */
export function gadisBerangkat() {
  if (tamat('gadis')) return;
  setKisah({ bab: { ...state.bab, gadis: 1 } });
  tambahLembar(KISAH_BANDUNG.find((K) => K.id === 'gadis'));
}

/** Tujuan angin setelah bukunya lengkap. */
let sudahLepas = false;
export const tandaiLepas = () => {
  sudahLepas = true;
};
export function tujuanLampion() {
  if (!lengkap() || sudahLepas) return null;
  return { id: 'kisah-lampion', jenis: 'titipan', judul: 'Tujuh kisah, tujuh lampion', nama: 'Air mancur Gedung Sate', r: 1.6, ...bandungToWorld(LAPANGAN.x - 1.9, LAPANGAN.z) };
}
