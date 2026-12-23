/**
 * Bab II di Pulau Sorot: dari seratus pertunjukan, lampu yang sempat padam,
 * sampai menyala lagi. Tanggal dan kejadiannya dari data/eliProfile.js dan
 * konser.js; kalimatnya suara Armeniaca, tidak ada kutipan karangan.
 *
 * Seratus lampu di tanjakan menyala mengikuti langkah pengunjung. Sesudah
 * panggungnya gelap, tiga menara dinyalakan dengan mendatanginya.
 */
import { STATIONS, STATION_SPEC, linimasaGroundY, stationToWorld } from './layout';
import { PERON } from './jadwalKereta';
import { BUKIT, LORONG, MENARA, TANJAKAN, diBukit, diPanggung, titikTanjakan } from './sorotTata';

const S = STATIONS.find((s) => s.id === 'sorot');
const BELAKANG = Math.min(...S.feet.map((f) => f[2]));
const st = (x, z) => Object.values(stationToWorld(S, x, z));
const titik = ([x, z]) => ({ x, z });
const PIT = diPanggung(0, 1.95);
/** `butuh`: syarat selain jarak, dibaca sampaiSorot(). */
export const LANGKAH_SOROT = [
  { id: 'tiba', ...titik(st(0, 0.02)), r: 1.0, judul: '21 Juli 2019', teks: 'Diumumkan naik ke Team KIII. Jejak kecil itu kini memakai sepatu panggung.' },
  { id: 'tanjakan', ...titik(TANJAKAN[0]), r: 0.6, via: [st(0, BELAKANG - 0.2)], judul: 'Pertunjukan demi pertunjukan', teks: 'Satu lampu untuk satu pertunjukan. Naiklah pelan-pelan.' },
  { id: 'seratus', x: BUKIT.x, z: BUKIT.z, r: 0.55, via: TANJAKAN.slice(1, -1), judul: '15 Desember 2019', teks: 'Lampu keseratus. Genap seratus kali naik ke panggung.', butuh: (s) => s.lampu >= 100 },
  { id: 'rapsodi', ...titik(diBukit(0.92)), r: 0.6, via: [], judul: '22 Januari 2020', teks: 'Untuk pertama kali terpilih menjadi senbatsu, lewat lagu Rapsodi.', butuh: (s) => !s.teks },
  { id: 'sepi', ...titik(PIT), r: 0.55, via: [diBukit(2.45)], teks: 'Lalu lampunya padam. Kursinya kosong, dan panggungnya menunggu.', butuh: (s) => !s.teks },
  { id: 'satu', ...titik(PIT), r: 0.7, via: null, judul: '13 Maret 2021', teks: 'Tiga tim melebur jadi satu. Tiga puluh tiga orang memulai lagi bersama.', butuh: (s) => s.menara.every(Boolean) },
  { id: 'jauh', ...titik(diBukit(1.92)), r: 0.45, via: [], judul: '4 September 2021', teks: 'Konser tanpa penonton di gedungnya. Yang menonton dari jauh tetap datang, satu cahaya di tiap kursi.', butuh: (s) => !s.teks },
  { id: 'duaratus', x: BUKIT.x, z: BUKIT.z, r: 0.6, via: [diBukit(0.8)], judul: '20 November 2021', teks: 'Pertunjukan ke-200. Kali ini seluruh bukit ikut menyala.', butuh: (s) => !s.teks },
  { id: 'lanjut', ...titik(st(PERON.x - 0.12, PERON.z)), r: 0.75, via: [...TANJAKAN.slice(0, -1).reverse(), st(0, BELAKANG - 0.2), st(0, -0.4)], teks: 'Lampunya sudah menyala lagi, dan relnya masih panjang. Berikutnya Pulau Langit Biru.', butuh: (s) => !s.teks },
];
const DI = Object.fromEntries(LANGKAH_SOROT.map((l, i) => [l.id, i]));

/** Tinggi telapak: tanah, atau anak tangga di lorong undakan. */
const dasar = (x, z) => {
  const [ax, az] = diBukit(1);
  const ux = ax - BUKIT.x;
  const uz = az - BUKIT.z;
  const maju = (x - BUKIT.x) * ux + (z - BUKIT.z) * uz;
  const sisi = Math.abs((x - BUKIT.x) * uz - (z - BUKIT.z) * ux);
  const y = Math.max(0, linimasaGroundY(x, z) ?? 0);
  if (Math.hypot(x - BUKIT.x, z - BUKIT.z) < 0.74) return y + 0.035;
  return maju > 0 && maju < 2.45 && sisi < LORONG ? y + 0.05 : y;
};
/** Telapak [x, y, z, arah, perhentian tujuan]. */
export const telapakSorot = () => {
  const out = [];
  for (let k = 1; k < LANGKAH_SOROT.length; k++) {
    if (!LANGKAH_SOROT[k].via) continue;
    const a = LANGKAH_SOROT[k - 1];
    const pts = [[a.x, a.z], ...LANGKAH_SOROT[k].via, [LANGKAH_SOROT[k].x, LANGKAH_SOROT[k].z]];
    let sisa = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dz = pts[i + 1][1] - pts[i][1];
      const l = Math.hypot(dx, dz);
      if (l < 1e-6) continue;
      let d = sisa;
      for (; d < l; d += 0.2) {
        const s = out.length % 2 ? 0.06 : -0.06;
        const x = pts[i][0] + (dx * d - dz * s) / l;
        const z = pts[i][1] + (dz * d + dx * s) / l;
        out.push([x, dasar(x, z) + 0.042, z, Math.atan2(dx, dz), k]);
      }
      sisa = d - l;
    }
  }
  return out;
};

const AWAL = { at: -1, teks: null, lampu: 0, menara: [false, false, false], usai: false, padam: false };
let state = AWAL;
const listeners = new Set();
export const getSorot = () => state;
export function subscribeSorot(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setSorot(next) {
  state = { ...state, ...next };
  for (const fn of listeners) fn();
}
export const resetSorot = () => setSorot(AWAL);

/** 'biasa' | 'terang' | 'sepi' | 'satu' | 'jauh' | 'penuh' */
export function faseSorot(s = state) {
  if (s.usai || s.at < DI.rapsodi) return 'biasa';
  if (s.at >= DI.duaratus) return 'penuh';
  return { [DI.rapsodi]: 'terang', [DI.sepi]: 'sepi', [DI.satu]: 'satu', [DI.jauh]: 'jauh' }[s.at];
}
/** Penonton hanya ada saat tidak sepi. */
export const adaPenonton = (s = state) => ['biasa', 'terang', 'penuh'].includes(faseSorot(s));
export const malamSorot = (s = state) => faseSorot(s) !== 'biasa';

/** Lampu tanjakan menyala sampai kemajuan u (0..1); tidak pernah padam lagi. */
export function nyalakanJalan(u) {
  if (state.at !== DI.tanjakan) return 0;
  const n = Math.round(Math.min(1, u) * 100);
  // Harus dilalui berurutan: melompat ke puncak dari sisi lain tidak dihitung.
  if (n <= state.lampu || n > state.lampu + 25) return 0;
  const beda = n - state.lampu;
  setSorot({ lampu: n });
  return beda;
}
/** Menara i didatangi saat panggung gelap: jumlah yang sudah menyala, atau 0. */
export function nyalakanMenara(x, z) {
  if (faseSorot() !== 'sepi') return 0;
  const i = MENARA.findIndex((m, k) => !state.menara[k] && Math.hypot(m.x - x, m.z - z) < 1.15);
  if (i < 0) return 0;
  const menara = state.menara.map((v, k) => v || k === i);
  setSorot({ menara });
  return menara.filter(Boolean).length;
}
/** Tujuan yang ditunjuk cahaya pemandu dari (x, z). */
export function tujuanSorot(x, z, s = state) {
  if (faseSorot(s) === 'sepi' && !s.menara.every(Boolean)) {
    const sisa = MENARA.filter((_, k) => !s.menara[k]);
    return sisa.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  }
  // Di tanjakan, cahayanya berjalan sedikit di depan lampu yang sudah menyala.
  if (s.at === DI.tanjakan && s.lampu < 100) return titikTanjakan((Math.floor(s.lampu / 10) * 10 + 20) / 100);
  return LANGKAH_SOROT[s.at + 1] ?? null;
}

export function sampaiSorot(x, z) {
  const T = LANGKAH_SOROT[state.at + 1];
  if (!T || Math.hypot(T.x - x, T.z - z) > T.r || (T.butuh && !T.butuh(state))) return null;
  setSorot({ at: state.at + 1, teks: T });
  return T;
}
