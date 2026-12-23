/**
 * Tata letak pasar dan kampung di pulau utama. Satu sumber untuk bangunan
 * (street.jsx, houses.jsx, JapaneseFestivalDecor.jsx), jalan tanah
 * (PetaPaths.jsx), pintu dan titik kios warga (wargaRoute.js), dan tempat
 * yang harus bebas dari semak dan bunga acak.
 *
 * Modul murni tanpa three.js, supaya bisa diuji di Node. Sesudah mengubah
 * angka di sini, bakar ulang peta jalan warga (wargaNavBake.js).
 */
const PI = Math.PI;
const bulat = (v) => +v.toFixed(3);

// ------------------------------------------------------------ sudut air (barat)

/** Jalan utama barat: dari ujung jalan jembatan merah, lewat torii, ke Pohon. */
export const JALAN_BARAT = { dari: [-11.3, 3.55], ke: [-1.7, 1.18] };
const ARAH_BARAT = Math.atan2(JALAN_BARAT.ke[0] - JALAN_BARAT.dari[0], JALAN_BARAT.ke[1] - JALAN_BARAT.dari[1]);
/** Bangunan di sisi selatan jalan itu, muka (+z lokal) ke jalan. */
const MUKA_JALAN = bulat(ARAH_BARAT + PI / 2 - 2 * PI);
/** Titik di jalan barat pada x tertentu, digeser `sisi` ke selatan. */
const diJalanBarat = (x, sisi = 0) => {
  const [ax, az] = JALAN_BARAT.dari;
  const [bx, bz] = JALAN_BARAT.ke;
  return [x, 0, bulat(az + ((bz - az) * (x - ax)) / (bx - ax) + sisi)];
};
/** Torii melangkahi jalan; di selatannya omikuji lalu sumur, berjajar. */
export const TORII = { pos: diJalanBarat(-4.95), rot: bulat(ARAH_BARAT) };
export const OMIKUJI = { pos: diJalanBarat(-5.75, 1.15), rot: MUKA_JALAN };
export const SUMUR = { pos: diJalanBarat(-7.2, 1.35), rot: MUKA_JALAN };
/** Tempat cuci tangan di sisi utara jalan, sesudah torii. */
export const TSUKUBAI = { pos: [-4.5, 0, 0.62], rot: 0.3 };
/** Empat batu pijakan: diputar supaya mengikuti jalan. */
export const PIJAKAN = { pusat: [-3.74, 0, 1.86], pos: diJalanBarat(-3.35), rot: 0.46 };

// ------------------------------------------------------------ kampung kecil

/** Halaman bersama di timur laut, dengan satu pohon di tengahnya. */
export const KAMPUNG = { x: 8, z: -7, halaman: 1.85, r: 2.75 };

/** Rumah melingkari halaman, pintu (+z lokal) menghadap pohonnya. */
const keliling = (derajat, variant, r = KAMPUNG.r) => {
  const a = (derajat * PI) / 180;
  return {
    pos: [bulat(KAMPUNG.x + Math.cos(a) * r), 0, bulat(KAMPUNG.z + Math.sin(a) * r)],
    rot: bulat(Math.atan2(-Math.cos(a), -Math.sin(a))),
    variant,
  };
};
/**
 * Rumah H0–H7 (urutannya dipakai jam lampu dan penghuni). Celah di barat
 * daya = jalan ke Pohon; celah di utara = jalan setapak ke bukit. H4 dan H5
 * berdampingan di barat, menghadap jalan jembatan merah.
 */
export const RUMAH = [
  keliling(88, 0),
  keliling(46, 1),
  keliling(4, 2),
  keliling(-38, 3),
  { pos: [-9.15, 0, 4.85], rot: MUKA_JALAN, variant: 0 },
  { pos: [-10.95, 0, 5.3], rot: MUKA_JALAN, variant: 2 },
  keliling(-80, 1),
  keliling(205, 3),
];

/** Isi kampung (KotaHidup.jsx). */
export const BANGKU_KAMPUNG = { r: 0.46, h: 0.32 };
export const JEMURAN = { pos: [6.35, 0, -9.35], rot: 0.32, lebar: 1.15 };
export const KEBUN = { pos: [4.62, 0, -6.55], rot: 0.12, w: 1.3, d: 0.85 };
export const GAPURA = { pos: [6.42, 0, -5.68], rot: Math.atan2(5.5, -4.7) };
/** Petak bunga berpagar di sela rumah: sudut dari pusat halaman. */
export const PAGAR_BUNGA = [67, 25, -17, -59].map((derajat) => {
  const a = (derajat * PI) / 180;
  return { pos: [bulat(KAMPUNG.x + Math.cos(a) * 2.5), 0, bulat(KAMPUNG.z + Math.sin(a) * 2.5)], rot: bulat(Math.atan2(-Math.cos(a), -Math.sin(a))) };
});

// ------------------------------------------------------------ taman timur

/** Kebun aprikot dan tempat piknik, di antara Panggung dan Jalan Tur. */
export const TAMAN = { x: 11.5, z: 4.85 };
export const TIKAR = { pos: [11.5, 0, 4.95], rot: 0.18, w: 1.35, d: 1.0 };
export const POHON_TAMAN = [[12.95, 3.4], [13, 5], [12.1, 6.25], [10.6, 6.6], [9.7, 5.5], [11.5, 3.1], [10, 2.9]].map(([x, z], i) => ({
  pos: [x, 0, z],
  h: 1.55 + (i % 3) * 0.14,
  seed: 20 + i * 2,
  // Tiga pohon sedang berbunga, empat sudah berbuah.
  ...([1, 3, 5].includes(i) ? { mekar: true } : { buah: true }),
}));
export const PETI_TAMAN = [
  { pos: [12.45, 0, 4.0], rot: 0.4, fill: 'oranges' },
  { pos: [12.85, 0, 4.2], rot: -0.3, fill: 'oranges' },
];

/** Taman jam matahari di balik Menara Jam, menghadap laut utara. */
export const TAMAN_JAM = { x: -1.7, z: -12.95, r: 0.95 };
/** Petak bunga di timur dan barat; utara jalan masuk, selatan bangku. */
export const PETAK_JAM = [-26, 26, 154, 206].map((derajat) => {
  const a = (derajat * PI) / 180;
  return { pos: [bulat(TAMAN_JAM.x + Math.cos(a) * 1.22), 0, bulat(TAMAN_JAM.z + Math.sin(a) * 1.22)], rot: bulat(Math.atan2(Math.cos(a), Math.sin(a))) };
});
export const BANGKU_JAM = { pos: [TAMAN_JAM.x, 0, bulat(TAMAN_JAM.z + 1.3)], rot: PI };
export const POHON_JAM = [[-3.75, -13.4, 1.8, true], [0.55, -13.75, 1.65, true], [-4.0, -11.7, 1.9, false]].map(([x, z, h, mekar], i) => ({
  pos: [x, 0, z],
  h,
  seed: 41 + i * 2,
  ...(mekar ? { mekar: true } : { buah: true }),
}));

// Pintu tiap gaya rumah di ruang lokalnya: [depan pintu, ambang, ke dalam],
// diukur dari rumah lama (jarak bebas di peta jalan sudah dihitung).
const PINTU = [
  { at: [-0.2, 0.713], in: [-0.199, 0.441], ke: [-0.197, -0.04], lift: 0.1, liftFrom: 0.14, liftTo: 0.05 },
  { at: [-0.002, 1.061], in: [-0.004, 0.389], ke: [-0.003, -0.09], lift: 0.124, liftFrom: 0.4, liftTo: 0.27 },
  { at: [-0.219, 0.757], in: [-0.217, 0.444], ke: [-0.216, -0.038], lift: 0.12, liftFrom: 0.14, liftTo: 0.05 },
  { at: [-0.002, 0.643], in: [0.003, 0.367], ke: [-0.002, -0.112], lift: 0.08, liftFrom: 0.14, liftTo: 0.05 },
];
/** Titik lokal (x, z) sebuah rumah di dunia. */
const keDunia = ({ pos, rot }, [x, z]) => {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return [bulat(pos[0] + x * c + z * s), bulat(pos[2] - x * s + z * c)];
};
/** Tempat pulang warga (lihat HOMES di wargaRoute.js). */
export const PINTU_RUMAH = Object.fromEntries(
  RUMAH.map((h, i) => {
    const { at, in: masuk, ke, ...anak } = PINTU[h.variant];
    return [`H${i}`, { ...anak, at: keDunia(h, at), in: keDunia(h, masuk), face: keDunia(h, ke) }];
  }),
);

// ------------------------------------------------------------ jalan pasar

/** Dua deret kios di kiri dan kanan jalan Gerbang, semua menghadap jalan. */
export const PASAR = { x: 1.95, z: [5, 6.2, 7.35], jalan: 1.15 };
const kiri = (k) => ({ pos: [-PASAR.x, 0, PASAR.z[k]], rot: PI / 2 });
const kanan = (k) => ({ pos: [PASAR.x, 0, PASAR.z[k]], rot: -PI / 2 });
export const KIOS = [
  { ...kiri(0), color: '#a83838' },
  { ...kanan(0), color: '#7a3838' },
  { ...kiri(2), color: '#a85828' },
];
/** Gerobak yatai di tengah tiap deret. */
export const YATAI = [
  { ...kiri(1), kind: 0 },
  { ...kanan(1), kind: 1 },
];
/** Peti dagangan menutup deret kanan, di dekat Gerbang. */
export const PETI_PASAR = [
  { kind: 'stack', pos: [2.0, 0, 7.28], rot: -PI / 2, appearAt: 5500, tone: 'natural' },
  { kind: 'crate', pos: [2.0, 0, 7.95], rot: 0.08, appearAt: 6000, tone: 'natural', fill: 'greens' },
];

// Tempat berdiri pembeli: tiga per kios, di tepi jalan menghadap dagangan.
// Berjarak 0,42 (lengan tidak bersentuhan), bergeser 0,17 ke utara supaya yang paling selatan tidak mepet kaki Gerbang.
const berdiri = (K) => [-0.17, -0.59, 0.25].map((d) => {
  const sisi = Math.sign(K.pos[0]);
  return [[sisi * PASAR.jalan, bulat(K.pos[2] + d)], [K.pos[0], bulat(K.pos[2] + d * 0.4)]];
});
export const TITIK_KIOS = Object.fromEntries(
  [['a', KIOS[0]], ['b', KIOS[1]], ['c', KIOS[2]]].flatMap(([h, K]) => berdiri(K).map((t, i) => [`${h}${i + 1}`, t])),
);

/** Persediaan dagangan disimpan di belakang kios, bukan di padang. */
export const GUDANG_PASAR = [
  { kind: 'crate', pos: [-3.35, 0, 6.05], rot: 0.08, appearAt: 5000, tone: 'natural', fill: 'oranges' },
  { kind: 'stack', pos: [-3.4, 0, 6.9], rot: PI / 2, appearAt: 5500, tone: 'natural' },
  { kind: 'stack', pos: [2.85, 0, 7.55], rot: -PI / 2, appearAt: 7000, tone: 'natural' },
];

/** Kelima lapak dari utara ke selatan, kiri lalu kanan (urutan CICIPAN di acara.js). */
export const LAPAK = [KIOS[0], YATAI[0], KIOS[2], KIOS[1], YATAI[1]];
/** Tempat penjual berdiri: di belakang lapaknya, dua titik berdekatan. */
export const PENJUAL = LAPAK.map((L) => {
  const sisi = Math.sign(L.pos[0]);
  const x = bulat(L.pos[0] + sisi * (L.kind === undefined ? 0.68 : 0.8));
  // Yatai: berdiri di sisi yang bebas dari gagang tariknya.
  // Lapak pertama: bergeser dari lempeng batu di rumput, supaya kakinya tidak tenggelam.
  const [a, b] = L === KIOS[0] ? [0.14, 0.27] : L.kind === undefined ? [-0.14, 0.16] : [-sisi * 0.18, -sisi * 0.34];
  return { titik: [[x, bulat(L.pos[2] + a)], [x, bulat(L.pos[2] + b)]], jalan: [0, L.pos[2]], meja: [L.pos[0], L.pos[2]] };
});

/** Papan pengumuman di luar Gerbang, menyambut yang datang dari stasiun. */
export const PAPAN_ACARA = { pos: [1.05, 0, 9.75], rot: -0.35 };

/** Papan arah di mulut pasar; paviliun lonceng pindah ke dekat Menara Jam. */
export const PAPAN_ARAH = { pos: [1.45, 0, 3.75], rot: 0.4 };
export const LONCENG = { pos: [-3.45, 0, -6.5], rot: 0.5 };

// ------------------------------------------------------------ jalan tanah

/** Jalan tambahan, format sama dengan ROUTES di PetaPaths.jsx. */
export const JALAN_BARU = [
  // Jalan Tur → tikar piknik → pelataran Panggung.
  { from: [14.1, 5.2], to: [12.2, 4.6], bend: 0.05, w: [0.8, 0.75] },
  { from: [10.7, 4.75], to: [7.2, 5.0], bend: 0.12, w: [0.75, 0.8] },
  // Jembatan merah → torii → Pohon.
  { from: JALAN_BARAT.dari, to: JALAN_BARAT.ke, bend: 0, w: [1.0, 0.9] },
  // Pohon → kampung, menyusuri batu pijakan yang sudah ada.
  { from: [1.4, -1.4], to: [6.9, -6.1], bend: -0.25, w: [0.95, 0.85] },
  // Halaman kampung → jalan setapak bukit (tanah.js JALUR 'bukit').
  { from: [7.75, -8.1], to: [7.35, -10.9], bend: 0.04, w: [0.8, 0.8] },
  // Jalan pasar: badan jalan melebar di antara dua deret kios.
  { from: [0, 3.9], to: [0, 8.6], bend: 0.02, w: [2.5, 2.5] },
  // Jalan Tur → taman jam matahari.
  { from: [-1.55, -14.95], to: [-1.7, -13.6], bend: 0.03, w: [0.8, 0.75] },
];
/** Halaman tanah: { x, z, r }. */
export const HALAMAN = [{ x: KAMPUNG.x, z: KAMPUNG.z, r: KAMPUNG.halaman }, TAMAN_JAM];

// ------------------------------------------------------------ tempat bebas

/** (x, z) mengenai rumah, kios, atau halaman (+ pad): jangan ditanami. */
export function terpakai(x, z, pad = 0.2) {
  if (Math.hypot(x - TAMAN.x, z - TAMAN.z) < 1.1 + pad || Math.hypot(x - KEBUN.pos[0], z - KEBUN.pos[2]) < 0.8 + pad) return true;
  if (Math.hypot(x - JEMURAN.pos[0], z - JEMURAN.pos[2]) < 0.65 + pad) return true;
  if (RUMAH.some((h) => Math.hypot(x - h.pos[0], z - h.pos[2]) < 0.85 + pad)) return true;
  if ([OMIKUJI, SUMUR, TSUKUBAI].some((b) => Math.hypot(x - b.pos[0], z - b.pos[2]) < 0.7 + pad)) return true;
  if (x > -11.3 && x < -1.7 && Math.abs(z - diJalanBarat(x)[2]) < 0.55 + pad) return true;
  if (Math.hypot(x - LONCENG.pos[0], z - LONCENG.pos[2]) < 0.75 + pad) return true;
  if (Math.hypot(x - KAMPUNG.x, z - KAMPUNG.z) < KAMPUNG.halaman + pad) return true;
  return Math.abs(x) < PASAR.x + 0.6 + pad && z > PASAR.z[0] - 0.7 - pad && z < 8 + pad;
}
