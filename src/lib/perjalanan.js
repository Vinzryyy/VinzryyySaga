/**
 * Perjalanan Eli di 2026: dari kota ke kota menurut urutan tanggal tampilnya,
 * dengan jaraknya. Fungsi murni, dipakai Wrapped dan Rekap 2026.
 *
 * Jaraknya garis lurus antarkota, dari satu acara ke acara berikutnya. Ini
 * bukan catatan perjalanan Eli yang sebenarnya, dan halamannya juga menulis
 * begitu.
 */

import { ACARA_2026, KOTA_2026, LEWAT, RUMAH } from '../data/perjalanan2026.js';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const JUMLAH = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
const rad = (d) => (d * Math.PI) / 180;

/** Jarak garis lurus di permukaan bumi, dalam km. Titik: [bujur, lintang]. */
export const jarakKm = ([b1, l1], [b2, l2]) => {
  const a = Math.sin(rad(l2 - l1) / 2) ** 2 + Math.cos(rad(l1)) * Math.cos(rad(l2)) * Math.sin(rad(b2 - b1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
};

/** '26 April', '19 dan 20 Desember', '5 sampai 8 Juli', atau '29 Juni sampai 2 Juli'. */
export const rentang = (dari, sampai = dari) => {
  const [m, d] = dari.slice(5).split('-').map(Number);
  const [n, e] = sampai.slice(5).split('-').map(Number);
  if (dari === sampai) return `${d} ${BULAN[m - 1]}`;
  if (m !== n) return `${d} ${BULAN[m - 1]} sampai ${e} ${BULAN[n - 1]}`;
  return `${d} ${e - d === 1 ? 'dan' : 'sampai'} ${e} ${BULAN[m - 1]}`;
};

/** ['a', 'b', 'c'] → 'a, b, dan c' */
export const rangkai = (L) => (L.length < 3 ? L.join(' dan ') : `${L.slice(0, -1).join(', ')}, dan ${L.at(-1)}`);

const kotaShow = ({ note }) => Object.keys(KOTA_2026).find((k) => KOTA_2026[k].nama === note) ?? RUMAH;

/** Yang terjadi di satu persinggahan, urut tanggal: 'tiga show teater dan meet and greet'. */
export const isiSinggah = ({ kota, tampil }) => {
  if (kota === RUMAH) return tampil[0].show ? 'kembali ke teater' : tampil[0].nama;
  const n = tampil.filter((x) => x.show).length;
  const L = [];
  for (const x of tampil) {
    const t = x.show ? `${n < 10 ? JUMLAH[n] : n} show teater` : x.nama;
    if (!L.includes(t)) L.push(t);
  }
  return rangkai(L);
};

/**
 * shows, specials: isi log show (logTerkini di lib/wrapped2026.js), hanya yang
 * sudah lewat.
 * → {
 *   singgah: persinggahan berurutan [{ kota, dari, sampai, tampil }],
 *   ruas: perpindahan kota [{ dari, ke, km, singgah }],
 *   km: jumlahnya, terjauh: ruas yang paling panjang,
 *   kota: tiap kota sekali, urut kedatangan
 *         [{ id, nama, letak, km dari Jakarta, show, acara, singgah }],
 *   undangan: jumlah acara off air dan TV
 * }
 */
export const susunPerjalanan = ({ shows = [], specials = [] }, tahun = '2026') => {
  const tampil = [
    ...shows.map((s) => ({ tgl: s.date, kota: kotaShow(s), show: true, nama: s.setlist })),
    ...specials.map((s) => ({ tgl: s.date, kota: kotaShow(s), show: true, nama: s.title })),
    ...ACARA_2026,
  ]
    .filter((x) => x.tgl?.startsWith(tahun))
    .sort((a, b) => a.tgl.localeCompare(b.tgl));

  const singgah = [];
  for (const x of tampil) {
    const s = singgah.at(-1);
    if (s?.kota === x.kota) {
      s.sampai = x.tgl;
      s.tampil.push(x);
    } else {
      singgah.push({ kota: x.kota, dari: x.tgl, sampai: x.tgl, tampil: [x] });
    }
  }
  const ruas = singgah.slice(1).map((s, i) => ({
    dari: singgah[i].kota,
    ke: s.kota,
    km: Math.round(jarakKm(KOTA_2026[singgah[i].kota].letak, KOTA_2026[s.kota].letak)),
    singgah: s,
  }));
  const kota = [...new Set(singgah.map((s) => s.kota))].map((id) => ({
    id,
    ...KOTA_2026[id],
    km: Math.round(jarakKm(KOTA_2026[RUMAH].letak, KOTA_2026[id].letak)),
    show: tampil.filter((x) => x.kota === id && x.show).length,
    acara: tampil.filter((x) => x.kota === id && !x.show),
    singgah: singgah.filter((s) => s.kota === id),
  }));
  return {
    singgah,
    ruas,
    km: ruas.reduce((a, r) => a + r.km, 0),
    terjauh: ruas.reduce((a, r) => (r.km > (a?.km ?? 0) ? r : a), null),
    kota,
    undangan: ACARA_2026.filter((x) => x.undangan).length,
  };
};

const besar = (t = '') => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * Persinggahannya untuk ditulis sebagai daftar.
 * → [{ kota, nama, dari, tanggal, km dari persinggahan sebelumnya, show,
 *      acara: [{ tanggal ('' kalau singgahnya cuma sehari), nama, tempat, jenis: 'TV' | 'Off air' | '' }] }]
 */
export const daftarSinggah = ({ singgah, ruas }) =>
  singgah.map(({ kota, dari, sampai, tampil }, i) => ({
    kota,
    nama: KOTA_2026[kota].nama,
    dari,
    tanggal: rentang(dari, sampai),
    km: ruas[i - 1]?.km ?? 0,
    show: tampil.filter((x) => x.show).length,
    acara: tampil
      .filter((x) => !x.show)
      .map((x) => ({
        tanggal: dari === sampai ? '' : `${Number(x.tgl.slice(8))} ${BULAN[Number(x.tgl.slice(5, 7)) - 1].slice(0, 3)}`,
        nama: besar(x.nama),
        tempat: besar(x.tempat),
        jenis: x.undangan ? (x.tv ? 'TV' : 'Off air') : '',
      })),
  }));

/** Lengkung halus lewat titik-titiknya (Catmull-Rom), n titik per ruas. */
const lengkung = (T, n) => {
  const L = [];
  for (let i = 0; i < T.length - 1; i++) {
    const [a, b, c, d] = [T[Math.max(0, i - 1)], T[i], T[i + 1], T[Math.min(T.length - 1, i + 2)]];
    for (let j = 0; j < n; j++) {
      const f = j / n;
      L.push([0, 1].map((k) => b[k] + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + f * (3 * (b[k] - c[k]) + d[k] - a[k])))));
    }
  }
  L.push(T.at(-1));
  return L;
};

/**
 * Garis sebuah ruas di peta, dari kota ke kota: n + 1 titik [bujur, lintang]
 * yang jaraknya sama. laut: false kalau garisnya melompati daratan.
 */
export const garisRuas = (dari, ke, n = 60) => {
  const a = KOTA_2026[dari].letak;
  const b = KOTA_2026[ke].letak;
  const lewat = LEWAT[`${dari}-${ke}`];
  // lompatannya melengkung ke kanan, jadi pergi dan pulangnya tidak bertumpuk
  const tengah = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.16, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.16];
  const L = lengkung([a, ...(lewat ?? [tengah]), b], 40);
  const jauh = [0];
  for (let i = 1; i < L.length; i++) jauh.push(jauh[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const titik = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = (i / n) * jauh.at(-1);
    while (k < L.length - 2 && jauh[k + 1] < s) k++;
    const f = (s - jauh[k]) / (jauh[k + 1] - jauh[k]);
    titik.push([0, 1].map((j) => L[k][j] + (L[k + 1][j] - L[k][j]) * f));
  }
  return { titik, panjang: jauh.at(-1), laut: !!lewat };
};
