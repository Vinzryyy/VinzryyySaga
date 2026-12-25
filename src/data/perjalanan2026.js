/**
 * Ke mana saja Eli tampil di 2026, di luar show teaternya. Dipakai Wrapped
 * (/wrapped-2026) dan Rekap (/rekap-2026) lewat lib/perjalanan.js, jadi kota,
 * jarak, dan jumlahnya selalu sama di dua halaman itu.
 *
 * Show teater tidak ditulis di sini: semuanya dibaca dari eli-show-log.json,
 * yang mencatat kotanya di `note` kalau tidak di Jakarta.
 */

/** Tempat show teater yang tidak diberi catatan kota. */
export const RUMAH = 'jakarta';

/** letak: [bujur, lintang] tempat acaranya, atau tengah kotanya kalau acaranya di beberapa tempat. */
export const KOTA_2026 = {
  jakarta: { nama: 'Jakarta', letak: [106.804, -6.2246] }, // fX Sudirman, teater JKT48
  belitung: { nama: 'Belitung', letak: [107.627, -2.741] }, // Pantai Tanjung Pendam
  tangerang: { nama: 'Tangerang', letak: [106.6366, -6.3003] }, // ICE BSD
  surabaya: { nama: 'Surabaya', letak: [112.7521, -7.2575] },
  yogyakarta: { nama: 'Yogyakarta', letak: [110.3695, -7.7956] },
  manado: { nama: 'Manado', letak: [124.8489, 1.4822] },
  bekasi: { nama: 'Bekasi', letak: [107.001, -6.2255] }, // Summarecon Mall Bekasi
  bali: { nama: 'Bali', letak: [115.095, -8.629] }, // Nuanu Creative City, Tabanan
};

/**
 * Acara di luar show teater, urut tanggal. nama ditulis seperti di tengah
 * kalimat. undangan: acara off air dan TV, bukan acara JKT48 sendiri di
 * teaternya; tv: yang di TV. Dari line-up yang diumumkan JKT48 dan penyelenggaranya, arsip
 * foto Armeniaca, dan berita, dicek 24 Desember 2026. Acara kecil bisa saja
 * belum tercatat.
 */
export const ACARA_2026 = [
  { tgl: '2026-01-10', kota: 'jakarta', nama: 'Konser Raya Indosiar 31', tempat: 'Studio 6 Emtek City', undangan: true, tv: true },
  { tgl: '2026-03-07', kota: 'jakarta', nama: 'Psychology Project Team Dream', tempat: 'Jakarta Pusat' },
  { tgl: '2026-04-26', kota: 'belitung', nama: 'Spectaphoria', tempat: 'Pantai Tanjung Pendam', undangan: true },
  { tgl: '2026-05-23', kota: 'tangerang', nama: 'meet and greet Love Dream Passion', tempat: 'ICE BSD' },
  { tgl: '2026-06-07', kota: 'jakarta', nama: 'O’Live Milk CFD', tempat: 'Sudirman', undangan: true },
  { tgl: '2026-06-13', kota: 'jakarta', nama: 'Request Hour', tempat: 'Tennis Indoor Senayan' },
  { tgl: '2026-06-25', kota: 'jakarta', nama: 'Jakarta Fair', tempat: 'JIExpo Kemayoran', undangan: true },
  { tgl: '2026-06-26', kota: 'jakarta', nama: 'Pesta Cinta Elfa’s Singers', tempat: 'The Kasablanka Hall', undangan: true },
  { tgl: '2026-07-02', kota: 'surabaya', nama: 'meet and greet' },
  { tgl: '2026-07-05', kota: 'yogyakarta', nama: 'meet and greet', tempat: 'Sleman City Hall' },
  { tgl: '2026-08-15', kota: 'jakarta', nama: 'BTV Semesta Berpesta', tempat: 'Plaza Parkir Timur Senayan', undangan: true },
  { tgl: '2026-08-23', kota: 'jakarta', nama: 'HUT RCTI 37', tempat: 'Studio RCTI+', undangan: true, tv: true },
  { tgl: '2026-09-12', kota: 'jakarta', nama: 'TEAM ON!', tempat: 'teater JKT48' },
  { tgl: '2026-09-27', kota: 'jakarta', nama: 'Vidio Sports Festival', tempat: 'Plaza Parkir Timur Senayan', undangan: true },
  { tgl: '2026-10-09', kota: 'jakarta', nama: 'HUT GTV Amazing 24', tempat: 'Studio RCTI+', undangan: true, tv: true },
  { tgl: '2026-10-21', kota: 'jakarta', nama: 'HUT MNCTV 35', tempat: 'Studio RCTI+', undangan: true, tv: true },
  { tgl: '2026-10-24', kota: 'tangerang', nama: 'meet and greet JKT48 dan AKB48', tempat: 'ICE BSD' },
  { tgl: '2026-11-05', kota: 'jakarta', nama: 'YouTube Music Night', undangan: true },
  { tgl: '2026-11-14', kota: 'manado', nama: 'mini tour Ayo Senyumlah', tempat: 'Megamall Manado', undangan: true },
  { tgl: '2026-11-20', kota: 'jakarta', nama: 'SCTV Awards', tempat: 'Studio 6 Emtek City', undangan: true, tv: true },
  { tgl: '2026-11-27', kota: 'bekasi', nama: 'Moshi Moshi Fest', tempat: 'Summarecon Mall Bekasi', undangan: true },
  { tgl: '2026-11-28', kota: 'bali', nama: 'Healix The Fest', tempat: 'Nuanu Creative City', undangan: true },
  { tgl: '2026-12-19', kota: 'surabaya', nama: 'konser 15 tahun JKT48', tempat: 'Graha UNESA' },
  { tgl: '2026-12-20', kota: 'surabaya', nama: 'meet and greet', tempat: 'Tunjungan Plaza 3' },
];

/** Sampai tanggal berapa daftar acara di atas dicek. */
export const ACARA_SAMPAI = '2026-12-23';

/**
 * Titik-titik di laut yang dilewati garis rutenya di peta, supaya duyungnya
 * tidak berenang di atas pulau: 'dari-ke': [[bujur, lintang], ...]. Hanya untuk
 * menggambar; jaraknya selalu garis lurus. Rute yang tidak ada di sini
 * menyeberangi daratan dengan satu lompatan.
 */
export const LEWAT = {
  'jakarta-belitung': [[106.98, -5.72], [107.45, -4.5], [107.4, -3.35]],
  'belitung-jakarta': [[107.28, -2.95], [106.98, -3.9], [106.62, -5.2], [106.68, -5.86]],
  'jakarta-surabaya': [[107.02, -5.72], [108.6, -5.78], [110.6, -5.95], [112.0, -6.45], [112.66, -6.72], [112.69, -7.12]],
  'surabaya-jakarta': [[112.69, -7.12], [112.6, -6.6], [111.6, -6.1], [110.2, -5.6], [108.4, -5.45], [106.95, -5.6]],
  'jakarta-manado': [[107.05, -5.7], [109.2, -5.45], [112.6, -5.05], [115.9, -4.75], [117.55, -3.4], [118.35, -1.4], [119.38, 0.5], [120.45, 1.8], [122.6, 1.75], [124.3, 1.75]],
  'manado-jakarta': [[124.35, 2.15], [122.4, 2.5], [120.4, 2.3], [119.27, 1.12], [118.4, -0.5], [117.6, -1.9], [117.0, -3.4], [115.6, -4.4], [112.4, -4.45], [109.0, -4.9], [106.9, -5.6]],
  'bekasi-bali': [[107.1, -5.78], [108.8, -6.15], [110.6, -6.15], [112.2, -6.62], [114.3, -6.75], [114.72, -7.5], [114.47, -7.98], [114.44, -8.3], [114.55, -8.52], [114.8, -8.72]],
  'bali-jakarta': [[114.84, -8.63], [114.62, -8.5], [114.44, -8.3], [114.45, -8.02], [114.6, -7.4], [114.0, -6.45], [112.0, -6.2], [109.4, -5.98], [106.98, -5.66]],
};
