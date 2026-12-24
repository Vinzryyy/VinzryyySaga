/**
 * Bab I di Pulau Tunas: dari trainee ke malam debut. Jejak kecil dari Bandung
 * kini memakai sepatu latihan. Tanggal dan kejadiannya dari data/eliProfile.js;
 * kalimatnya suara Armeniaca, tidak ada kutipan karangan.
 *
 * Di plaza, empat ubin menyala berurutan dan pengunjung menirunya. Tiap babak
 * menyalakan sepertiga lampu teater; babak keempat memulai malam debut.
 */
import { STATIONS, STATION_SPEC, linimasaGroundY, stationToWorld } from './layout';
import { PERON } from './jadwalKereta';
import { AULA, LANTAI, TEATER, diMuka } from './tunasTata';

const S = STATIONS.find((s) => s.id === 'tunas');
const st = (x, z) => Object.values(stationToWorld(S, x, z));
const titik = ([x, z]) => ({ x, z });
export const LANGKAH_TUNAS = [
  { id: 'tiba', ...titik(st(STATION_SPEC.tunas.exit, -0.15)), r: 1.1, teks: 'Jejak kecil itu muncul lagi. Sekarang ia memakai sepatu latihan.' },
  { id: 'audisi', x: -2.05, z: 31.52, r: 0.7, via: [st(STATION_SPEC.tunas.exit, -0.95), [-6.03, 31.26], [-4.3, 31.45], [-3.4, 31.3], [-2.5, 31.35]], judul: '29 September 2018', teks: 'Namanya diperkenalkan sebagai trainee Generasi 7.' },
  { id: 'sousenkyo', x: -5.35, z: 33.25, r: 0.65, via: [[-2.5, 31.35], [-3.4, 31.3], [-4.3, 31.6]], judul: '27 Oktober 2018', teks: 'Sousenkyo pertamanya. Belum masuk peringkat, tapi jejaknya tidak berhenti.' },
  { id: 'kelas-a', x: -6.05, z: 33.55, r: 0.45, via: [], judul: '30 Oktober 2018', teks: 'Naik ke Academy Class A.' },
  { id: 'latihan', x: LANTAI.x, z: LANTAI.z, r: 1.0, via: [[-5.35, 33.25], [-4.5, 32.0], diMuka(AULA, 0, 1.15)], judul: 'Lantai latihan', teks: 'Perhatikan ubin yang menyala, lalu injak dengan urutan yang sama.' },
  { id: 'debut', ...titik(diMuka(TEATER, 0, 1.12)), r: 0.75, via: [], judul: '16 Desember 2018', teks: 'Malam debutnya. Pintunya sudah terbuka, masuklah.', lampu: 4 },
  { id: 'lanjut', ...titik(st(PERON.x - 0.12, PERON.z)), r: 0.75, via: [[-6.03, 31.2], st(STATION_SPEC.tunas.exit, -0.95)], teks: 'Dari panggung kecil itu, relnya masih panjang. Berikutnya Pulau Sorot.' },
];

/** Telapak [x, y, z, arah, perhentian tujuan]. */
export const telapakTunas = () => {
  const out = [];
  for (let k = 1; k < LANGKAH_TUNAS.length; k++) {
    const a = LANGKAH_TUNAS[k - 1];
    const pts = [[a.x, a.z], ...LANGKAH_TUNAS[k].via, [LANGKAH_TUNAS[k].x, LANGKAH_TUNAS[k].z]];
    let sisa = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dz = pts[i + 1][1] - pts[i][1];
      const l = Math.hypot(dx, dz);
      let d = sisa;
      for (; d < l; d += 0.2) {
        const s = out.length % 2 ? 0.06 : -0.06;
        const x = pts[i][0] + (dx * d - dz * s) / l;
        const z = pts[i][1] + (dz * d + dx * s) / l;
        const y = Math.hypot(x - S.x, z - S.z) < 3 ? Math.max(0, linimasaGroundY(x, z) ?? 0) : 0;
        out.push([x, y + 0.042, z, Math.atan2(dx, dz), k]);
      }
      sisa = d - l;
    }
  }
  return out;
};

// ------------------------------------------------------------ latihan

/** Urutan ubin tiap babak; ubin yang berurutan selalu bersebelahan. */
export const BABAK = [
  [0, 1],
  [3, 2, 0],
  [1, 3, 2, 0],
  [1, 0, 2, 3, 1],
];
export const LAMPU_PENUH = BABAK.length;
export const NADA_UBIN = [392, 440, 523.25, 587.33];

// usai: malam debut selesai (pengunjung sudah pergi); padam: layar gelap sejenak.
// at: perhentian terakhir; lampu: babak yang selesai; i: ubin benar di babak ini; fase: 'diam' | 'contoh' | 'giliran'.
let state = { at: -1, teks: null, lampu: 0, i: 0, fase: 'diam', usai: false, padam: false };
const listeners = new Set();
export const getTunas = () => state;
export function subscribeTunas(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setTunas(next) {
  state = { ...state, ...next };
  for (const fn of listeners) fn();
}
export const malamDebut = (s = state) => s.lampu >= LAMPU_PENUH && !s.usai;

/** Aba-aba tari terakhir: ubin, saatnya (ms), dan siapa yang bergerak. Dibaca tiap frame oleh WargaPulau. */
export const aba = { pad: -1, at: -1e9, contoh: false, girang: -1e9 };
export function beriAba(pad, contoh) {
  aba.pad = pad;
  aba.contoh = contoh;
  aba.at = performance.now();
}
/**
 * Pose untuk orang ke-i (0 = pelatih): { atas, bawah, sisi } atau null. Baris
 * ubin dekat pelatih = tangan ke atas, baris jauh = tangan ke samping; kiri dan
 * kanan ubin = lengan yang sama. Murid ikut setengah ketukan di belakang.
 */
export function poseAba(i, now = performance.now(), A = aba) {
  const u = (now - A.at - (i ? 90 + i * 60 : 0)) / (A.lama ?? 560);
  if (A.pad < 0 || u <= 0 || u >= 1 || (A.contoh && i > 0)) return null;
  return { k: Math.min(1, u / 0.18, (1 - u) / 0.3), atas: A.pad < 2, kiri: A.pad % 2 === 1 };
}

/** Pengunjung menginjak ubin p saat gilirannya: 'benar' | 'salah' | 'babak' | 'debut' | null. */
export function injak(p) {
  if (state.fase !== 'giliran' || p === null) return null;
  const urut = BABAK[state.lampu];
  if (urut[state.i] === p) {
    if (state.i + 1 < urut.length) {
      setTunas({ i: state.i + 1 });
      return 'benar';
    }
    setTunas({ i: 0, lampu: state.lampu + 1, fase: 'diam' });
    return state.lampu >= LAMPU_PENUH ? 'debut' : 'babak';
  }
  // Sebelum ubin pertamanya benar, lewat di ubin lain tidak dihitung salah.
  if (state.i === 0) return null;
  setTunas({ i: 0, fase: 'diam' });
  return 'salah';
}

/** Perhentian berikutnya tercapai di (x, z)? Malam debut menunggu semua lampu menyala. */
export function sampaiTunas(x, z) {
  const T = LANGKAH_TUNAS[state.at + 1];
  if (!T || (T.lampu ?? 0) > state.lampu || Math.hypot(T.x - x, T.z - z) > T.r) return null;
  setTunas({ at: state.at + 1, teks: T });
  return T;
}
