/**
 * Angka-angka mode jalan kaki Peta (fase 2, sudut pandang orang pertama).
 *
 * Skala: warga Peta tingginya ±0,63–0,78 unit, jadi mata pengunjung
 * ditaruh di 0,6, setinggi mata warga. Gerbang 4,4 unit terasa megah
 * dari bawah, sama seperti kota yang dilihat dari jalan.
 */
import { HALTE_KOSONG_LANDMARK } from '../linimasa/muter';
import { KERETA_LANDMARKS } from '../linimasa/jadwalKereta';
import { LEPAS, bolehLepas } from '../linimasa/jejakSenja';
import { MAIN_LANDMARKS } from '../linimasa/mainPulau';
import { BUKU_LANDMARK } from '../linimasa/buku';
import { MALAM_LANDMARK } from '../linimasa/malamKota';
import { TUNAS_LANDMARKS } from '../linimasa/tunasSibuk';
import { KONSER_LANDMARKS } from '../linimasa/konser';
import { LINIMASA_LANDMARKS } from '../linimasa/layout';
import { NAMA_LANDMARKS } from '../linimasa/namaStasiun';
import { PAPAN_KOTA_LANDMARK } from '../linimasa/papanKota';
import { BANGKU_LANDMARKS } from './bangku';
import { CEPAT_LANDMARKS } from '../linimasa/cepat';
import { NAIK_LANDMARKS, TURUN_LANDMARK } from '../linimasa/naikAngkot';
import { PANDANG_LANDMARKS } from './jelajah';
import { getTas } from '../../cerita/tasPos';
import { LAPAK, OMIKUJI, PAPAN_ACARA, POHON_TAMAN } from '../town/tataLetak';
import { CERITA_LANDMARKS } from '../../cerita/tempat';
import { CICIPAN, berlangsung, kiosBuka } from '../acara';

export const WALK = {
  eye: 0.6,
  radius: 0.17,
  walkSpeed: 1.25,
  runSpeed: 2.4,
  accel: 10,
  // Rintangan = bagian benda yang berada di pita [stepHeight, headroom]
  // di atas tanah setempat. Di bawahnya bisa dilangkahi (batu jalan
  // setapak ±0,2), di atasnya lewat di atas kepala.
  stepHeight: 0.24,
  headroom: 0.82,
  // Jarak terjauh untuk mengetuk/mengklik benda.
  reach: 3.2,
  lookSpeed: 0.0022,
  touchLookSpeed: 0.0075,
  pitchLimit: 1.15,
  stepLength: 0.36,
  bob: 0.011,
  fovLandscape: 62,
  fovPortrait: 80,
  enterDuration: 1.9,
  exitDuration: 1.4,
  // Kabut menentukan jarak pandang di tanah: ujung pulau berkabut lembut.
  fogNear: 9,
  fogFar: 66,
  aimInterval: 0.1,
};

/**
 * Titik turun: di jalan setapak, menghadap Pohon Terakhir. Dipilih yang
 * paling searah dengan sisi kamera peta saat tombol ditekan, jadi kamu
 * turun di sisi kota yang sedang dilihat.
 */
export const WALK_SPAWNS = [
  { x: 0, z: 5.4 },
  { x: 4.3, z: -0.75 },
  { x: -0.35, z: -4.7 },
  { x: -3.3, z: -0.6 },
];

/**
 * Tempat yang bisa dibuka dengan E atau tombol saat didekati. Posisi
 * mengikuti landmarks/ (Peta*.jsx); radius = jarak dari pusat (atau dari ruas,
 * untuk lorong) tempat ajakan mulai muncul.
 */
export const WALK_LANDMARKS = [
  // Momen Jalan Linimasa (aktif hanya saat tampil; lihat linimasa/layout.js).
  ...LINIMASA_LANDMARKS,
  // Papan nama Eli di stasiun yang punya kartu Kisah.
  ...NAMA_LANDMARKS,
  // Papan konser, ikon kota, dan Panggung Terakhir.
  ...KONSER_LANDMARKS,
  PAPAN_KOTA_LANDMARK,
  // Bakso, kipas, latihan cermin, dan barang yang tertinggal di Pulau Tunas.
  ...TUNAS_LANDMARKS,
  // Tantangan dan mainan di empat pulau lainnya.
  ...MAIN_LANDMARKS,
  MALAM_LANDMARK,
  BUKU_LANDMARK,
  // Naik dan turun Kereta Kenangan.
  ...KERETA_LANDMARKS,
  // Titik pandang: pilih tujuan angin.
  ...PANDANG_LANDMARKS,
  // Bangku; 'duduk-berdiri' dipasang pengendali selama duduk.
  ...BANGKU_LANDMARKS,
  // Lentera cerita di Terminal Senja; menang dari ajakan harapan di sebelahnya.
  {
    id: 'senja-lepas', label: 'Lepaskan lentera', x: LEPAS[0], z: LEPAS[1], radius: 1.6, lini: true, dulu: 1,
    get mati() {
      return !bolehLepas();
    },
  },
  // Cerita Tas Pos: petugas stasiun dan pintu rumah penerima surat.
  ...CERITA_LANDMARKS,
  ...NAIK_LANDMARKS,
  HALTE_KOSONG_LANDMARK,
  ...CEPAT_LANDMARKS,
  TURUN_LANDMARK,
  { id: 'duduk-berdiri', label: 'Berdiri', x: 1e6, z: 1e6, radius: 0 },
  { id: 'pohon', label: 'Hampiri Pohon Terakhir', x: 0, z: 0, radius: 3.3 },
  { id: 'gerbang', label: 'Lewati Gerbang', x: 0, z: 8.2, radius: 2.3 },
  { id: 'lorong', label: 'Masuki Konstelasi Perjalanan', seg: [0, 2.7, 0, 6.6], radius: 0.9 },
  { id: 'telaga', label: 'Hampiri Telaga Harapan', x: -7, z: -1, radius: 3.6 },
  { id: 'arsip', label: 'Masuki Perpustakaan', x: 7, z: -1, radius: 4.1 },
  { id: 'menara', label: 'Masuki Menara Jam', x: 0, z: -8, radius: 3.4 },
  { id: 'panggung', label: 'Naik ke Panggung Terbuka', x: 5, z: 5, radius: 3.1 },
  { id: 'airmancur', label: 'Lihat Air Mancur', x: -3, z: 3.5, radius: 2.1 },
  // Mencicipi dagangan selama kiosnya buka, dan acara kota (acara.js).
  ...LAPAK.map((L, i) => ({
    id: `acara-cicip-${i}`,
    label: `Cicipi ${CICIPAN[i].nama.toLowerCase()}`,
    x: L.pos[0] - Math.sign(L.pos[0]) * 0.55,
    z: L.pos[2],
    radius: 0.62,
    get mati() {
      return !kiosBuka();
    },
  })),
  { id: 'acara-papan', label: 'Baca papan acara', x: PAPAN_ACARA.pos[0], z: PAPAN_ACARA.pos[2], radius: 1.1 },
  { id: 'acara-petik', label: 'Petik aprikot', x: POHON_TAMAN[0].pos[0], z: POHON_TAMAN[0].pos[2], radius: 1.1,
    // Diam selama aprikot untuk Tas Pos sedang dipetik, supaya hitungannya tidak membingungkan.
    get mati() {
      return getTas().selai === 'dicari';
    },
  },
  {
    id: 'acara-lentera',
    label: 'Lepas satu lentera',
    x: -5.3,
    z: 0.95,
    radius: 1.1,
    get mati() {
      return !berlangsung('lentera');
    },
  },
  { id: 'omikuji', label: 'Tarik kertas omikuji', x: OMIKUJI.pos[0], z: OMIKUJI.pos[2], radius: 1.5 },
];

/** sessionStorage: posisi terakhir saat masuk ruangan dari mode jalan. */
export const WALK_RESUME_KEY = 'armeniaca-peta-walk';
export const WALK_RESUME_MAX_AGE = 30 * 60 * 1000;

/** Objek bersama antara HUD (DOM) dan pengendali (di dalam Canvas). */
export function createWalkBus() {
  return {
    joy: { x: 0, y: 0 },
    look: { dx: 0, dy: 0 },
    pose: null,
    orbitPose: null,
    interactAt: null,
    // Turun dari Kereta Kenangan, atau lewati perjalanannya (diisi pengendali): ('kereta-turun') => void
    kereta: null,
    // Tombol penumpang di kereta: ('pandangan' | 'henti') => void
    penumpang: null,
    // Naik kereta langsung ke stasiun pilihan (PindahPulau): (id stasiun) => void
    pergi: null,
    // Penjaga memanggil kereta ke stasiun: (id) => void; keretaTiba() = sudah berhenti di sana
    panggil: null,
    keretaTiba: null,
    // Keadaan pengendali (peta tabrakan, sedang naik kereta) untuk AnginJelajah.
    jalan: null,
    // Angin penuntun: tiup ke yang belum ditemukan, atau ikuti pilihan di titik pandang.
    tiup: null,
    ikuti: null,
    // Duduk/berdiri (id bangku), mode foto ({ zoom }), dan pengambil fotonya.
    duduk: null,
    foto: null,
    jepret: null,
    // Kunci kursor pernah ditolak di halaman ini → mode seret.
    lockFailed: false,
    hud: { cross: null, crossLabel: null, gelap: null, ruas: null, nama: null, jalur: null },
  };
}

// Murni (tanpa menghapus): penginisialisasi useState dipanggil dua kali
// di StrictMode. Hapus dengan clearWalkResume() setelah mount.
export function readWalkResume() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(WALK_RESUME_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    if (!v || Date.now() - v.t > WALK_RESUME_MAX_AGE) return null;
    if (![v.x, v.z, v.yaw, v.pitch].every(Number.isFinite)) return null;
    return { x: v.x, z: v.z, yaw: v.yaw, pitch: v.pitch };
  } catch {
    return null;
  }
}

export function clearWalkResume() {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(WALK_RESUME_KEY);
  } catch {
    // Diabaikan.
  }
}

export function writeWalkResume(pose) {
  if (typeof window === 'undefined' || !pose) return;
  try {
    window.sessionStorage.setItem(
      WALK_RESUME_KEY,
      JSON.stringify({ x: pose.x, z: pose.z, yaw: pose.yaw, pitch: pose.pitch, t: Date.now() }),
    );
  } catch {
    // Penyimpanan penuh atau diblokir: kembali ke peta seperti biasa.
  }
}
