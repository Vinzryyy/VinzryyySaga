/** Tempat cerita Tas Pos di kota: ajakan mode jalan dan tujuan angin. */
import { linimasaActive, STATIONS, stationToWorld } from '../peta/linimasa/layout';
import { townHour } from '../peta/dayClock';
import { HOMES } from '../peta/wargaRoute';
import { KAMPUNG, PENJUAL, POHON_TAMAN } from '../peta/town/tataLetak';
import { PETIK } from './naskah';
import { TITIPAN, getTitipan } from '../peta/walk/titipan';
import { KEJUTAN, getJelajah } from '../peta/walk/jelajah';
import { catatMasuk, diLuar, letak } from './hadir';
import { MEJA } from './mejaPanjang';
import { adeganWarga, bukaAdegan, getTas, nenekDiRumah, petikAprikot, sampaikah, semuaSampai, suratBerikut } from './tasPos';

const KOTA = STATIONS.find((s) => s.id === 'kota');
/** Petugas di peron, tasnya di bangku sebelahnya; menghadap rel. */
export const PETUGAS_DI = { ...stationToWorld(KOTA, -0.38, -0.06), yaw: KOTA.rotY };
export const TAS_DI = { ...stationToWorld(KOTA, -0.74, -0.19), yaw: KOTA.rotY };
const DEPAN_PETUGAS = stationToWorld(KOTA, -0.42, 0.22);

const pintu = (h) => ({ x: HOMES[h].at[0], z: HOMES[h].at[1] });
const NENEK = pintu('H6');
const PENYAPU = pintu('H3');
const SEBELAH = pintu('H1');
const DAPUR = pintu('H7');
const PENIMBA = pintu('H4');
const BENGKEL = pintu('H5');
const LONCENG = KEJUTAN.find((k) => k.id === 'lonceng');
export const RUTE_NENEK = '/armeniacaTown/rumah-nenek';
export const RUTE_TETANGGA = '/armeniacaTown/rumah-tetangga';
export const RUTE_DAPUR = '/armeniacaTown/dapur-selai';
export const RUTE_BENGKEL = '/armeniacaTown/bengkel-lentera';
const bolehKeBengkel = () => getTas().lentera === 'dibawa' || sampaikah('lentera');
const bolehKeDapur = () => getTas().selai === 'dibawa' || sampaikah('selai');
/** Pohon taman yang sudah berbuah. */
export const POHON_BUAH = POHON_TAMAN.flatMap((p, i) => (p.buah ? [{ i, x: p.pos[0], z: p.pos[2] }] : []));
const bolehKeSebelah = () => getTas().lem !== null || sampaikah('sebelah');

/** Rumah Nenek terbuka sesudah ia memintanya, dan seterusnya. */
const bolehMasuk = () => getTas().kacamata !== null || sampaikah('bangku');
const malam = () => nenekDiRumah(townHour());

export const CERITA_LANDMARKS = [
  {
    id: 'cerita-petugas',
    get label() {
      return getTas().mulai ? 'Sapa petugas stasiun' : 'Sapa petugas yang mencari seseorang';
    },
    ...DEPAN_PETUGAS,
    radius: 0.75,
    // Menang dari ajakan stasiun yang lingkarannya lebih besar.
    dulu: 1,
    lini: true,
  },
  {
    id: 'cerita-pintu-daun',
    label: 'Ketuk pintu',
    ...PENYAPU,
    radius: 0.85,
    dulu: 1,
    get mati() {
      return !getTas().mulai || sampaikah('daun') || diLuar('kampung-sapu');
    },
  },
  {
    id: 'cerita-nenek',
    get label() {
      return bolehMasuk() ? 'Masuk ke Rumah Nenek' : 'Ketuk pintu';
    },
    ...NENEK,
    radius: 0.85,
    dulu: 1,
    get mati() {
      return !bolehMasuk() && (!getTas().mulai || diLuar('kota-bangku'));
    },
  },
  {
    id: 'cerita-tetangga',
    get label() {
      return bolehKeSebelah() ? 'Masuk ke Rumah Dua Tetangga' : 'Ketuk pintu';
    },
    ...SEBELAH,
    radius: 0.85,
    dulu: 1,
    get mati() {
      return !bolehKeSebelah() && (!getTas().mulai || diLuar('kampung-obrol-a'));
    },
  },
  {
    id: 'cerita-dapur',
    get label() {
      return bolehKeDapur() ? 'Masuk ke Dapur Selai' : 'Ketuk pintu';
    },
    ...DAPUR,
    radius: 0.85,
    dulu: 1,
    get mati() {
      return !bolehKeDapur() && (!getTas().mulai || diLuar('jual-selai'));
    },
  },
  {
    id: 'cerita-bengkel',
    get label() {
      return bolehKeBengkel() ? 'Masuk ke Bengkel Lentera' : 'Ketuk pintu';
    },
    ...BENGKEL,
    radius: 0.85,
    dulu: 1,
    get mati() {
      return !getTas().mulai;
    },
  },
  {
    id: 'cerita-pintu-sumur',
    label: 'Ketuk pintu',
    ...PENIMBA,
    radius: 0.85,
    dulu: 1,
    get mati() {
      return !getTas().mulai || sampaikah('sumur') || diLuar('kota-sumur');
    },
  },
  {
    id: 'cerita-meja',
    label: 'Datang ke meja panjang',
    x: MEJA.x,
    z: MEJA.z,
    radius: 1.45,
    dulu: 1,
    get mati() {
      return !semuaSampai() || getTas().tamat;
    },
  },
  {
    id: 'cerita-lonceng',
    label: 'Dengarkan loncengnya',
    x: LONCENG.x,
    z: LONCENG.z,
    radius: 1.6,
    dulu: 1,
    get mati() {
      return getTas().lonceng === null && !sampaikah('sumur');
    },
  },
  ...POHON_BUAH.map(({ i, x, z }) => ({
    id: `cerita-petik-${i}`,
    label: 'Petik aprikot yang matang',
    x,
    z,
    radius: 1.1,
    dulu: 1,
    get mati() {
      return getTas().selai !== 'dicari' || getTas().petik.includes(i);
    },
  })),
];

/** Yang sudah pernah menemukan loncengnya tidak disuruh kembali ke pantai. */
const adeganSumur = () => {
  const a = adeganWarga('kota-sumur');
  return a === 'sumur' && getJelajah().ketemu.has('lonceng') ? 'sumurSudah' : a;
};

export const adeganPetugas = () => (getTas().tamat ? 'petugasTamat' : getTas().mulai ? 'petugas' : 'pembuka');

/** Ajakan ditekan. Mengembalikan rute ruangan (teks) atau kabar ([judul, teks]). */
export function lakukanCerita(id) {
  if (id === 'cerita-petugas') bukaAdegan(adeganPetugas(), 'petugas');
  else if (id === 'cerita-meja') bukaAdegan('penutup');
  else if (id === 'cerita-pintu-daun') bukaAdegan('daun');
  else if (id === 'cerita-nenek') {
    if (bolehMasuk()) return RUTE_NENEK;
    bukaAdegan(adeganWarga('kota-bangku', true));
  } else if (id === 'cerita-tetangga') {
    if (bolehKeSebelah()) {
      catatMasuk('tetangga', !diLuar('kampung-obrol-a'));
      return RUTE_TETANGGA;
    }
    bukaAdegan('sobek');
  } else if (id === 'cerita-dapur') {
    if (bolehKeDapur()) {
      catatMasuk('dapur', !diLuar('jual-selai'));
      return RUTE_DAPUR;
    }
    bukaAdegan(adeganWarga('jual-selai'));
  } else if (id === 'cerita-bengkel') {
    if (bolehKeBengkel()) {
      catatMasuk('bengkel', !diLuar('pembuat-lentera'));
      return RUTE_BENGKEL;
    }
    bukaAdegan('ketuk');
  } else if (id === 'cerita-pintu-sumur') bukaAdegan(adeganSumur());
  else if (id === 'cerita-lonceng') bukaAdegan('lonceng');
  else if (id.startsWith('cerita-petik-')) {
    const n = petikAprikot(Number(id.slice(13)));
    if (n) return ['Aprikot', PETIK[n - 1]];
  }
  return null;
}

/** Warga disapa: true bila adegan cerita yang menjawab. Titipan yang dibawa didahulukan. */
export function sapaCerita(id) {
  const titip = getTitipan();
  if (TITIPAN.some((t) => t.ke === id && titip[t.id] === 'dibawa')) return false;
  const a = id === 'kota-sumur' ? adeganSumur() : adeganWarga(id);
  return a ? bukaAdegan(a, id) : false;
}

let diundang = false;
/** Tujuan angin untuk cerita, atau null. Undangan ke stasiun hanya sekali per kunjungan. */
export function tujuanCerita() {
  const T = (judul, r, p) => ({ id: 'cerita', jenis: 'titipan', judul, nama: 'Tas pos', r, x: p.x, z: p.z });
  if (!getTas().mulai) {
    if (diundang || !linimasaActive()) return null;
    diundang = true;
    return T('Ada yang memanggil dari stasiun', 1, DEPAN_PETUGAS);
  }
  if (semuaSampai() && !getTas().tamat) return T('Ada meja panjang di halaman kampung', 1.4, MEJA);
  const S = suratBerikut();
  if (!S) return null;
  const judul = 'Angin ikut membaca amplopnya';
  if (S.id === 'daun') return T(judul, 1.3, diLuar('kampung-sapu') ? KAMPUNG : PENYAPU);
  if (S.id === 'selai') {
    const { selai, petik } = getTas();
    if (selai === 'dibawa') return T('Menuju dapur selai', 1, DAPUR);
    if (selai === 'dicari') return T('Aprikot yang matang di taman timur', 1.1, POHON_BUAH.find((p) => !petik.includes(p.i)));
    return T(judul, 1.2, diLuar('jual-selai') ? { x: Math.sign(PENJUAL[2].meja[0]) * 1.15, z: PENJUAL[2].meja[1] } : DAPUR);
  }
  if (S.id === 'kosong') return T('Masih ada satu amplop di tas', 1, BENGKEL);
  if (S.id === 'lentera') return T(getTas().lentera ? 'Pintunya sudah terbuka' : judul, 1, BENGKEL);
  if (S.id === 'sumur') {
    const { lonceng } = getTas();
    // Anginnya hanya menunjuk pantainya; loncengnya ditemukan sendiri.
    if (lonceng === 'dicari') return T('Pantai timur laut', 2.2, LONCENG);
    return T(lonceng ? 'Kembali ke penimba sumur' : judul, 1.2, letak('kota-sumur') ?? PENIMBA);
  }
  if (S.id === 'sebelah') {
    if (getTas().lem === 'dicari') return T('Mencari lem di laci', 1, SEBELAH);
    return T(judul, 1.3, diLuar('kampung-obrol-a') ? KAMPUNG : SEBELAH);
  }
  if (getTas().kacamata === 'dicari') return T('Mencari kacamata Nenek', 1, NENEK);
  return malam() || !diLuar('kota-bangku') ? T(judul, 1, NENEK) : T(judul, 1.4, { x: 1.65, z: 8.04 });
}
