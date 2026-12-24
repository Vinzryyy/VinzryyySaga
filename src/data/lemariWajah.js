/**
 * Ekspresi Eli di lemari. Digambar lewat kode di atas base_body oleh
 * components/lemari/Wajah.jsx; berkas ilustratornya tidak diubah.
 * Potongan: mata, alis, mulut, pipi, tanda (yang tidak disebut = gambar aslinya).
 */
export const EKSPRESI = [
  { id: 'senyum', label: 'Senyum' },
  // Muka idol.
  { id: 'panggung', label: 'Senyum panggung', mata: 'gemerlap', mulut: 'gigi', pipi: 'glitter' },
  { id: 'kedip', label: 'Kedip idol', mata: 'kedip', mulut: 'gigi', pipi: 'hangat', tanda: 'kerlip' },
  { id: 'cium', label: 'Cium jauh', mata: 'kedip', mulut: 'cium', pipi: 'merona', tanda: 'cium' },
  { id: 'aegyo', label: 'Aegyo', mata: 'besar', alis: 'sedih', mulut: 'manyun', pipi: 'merona' },
  { id: 'center', label: 'Tatapan center', mata: 'tajam', alis: 'sebelah', mulut: 'tipis' },
  { id: 'gingsul', label: 'Gingsul', mata: 'senyum', mulut: 'gingsul', pipi: 'hangat' },
  { id: 'nyanyi', label: 'Nyanyi', mata: 'tutup', alis: 'sedih', mulut: 'nyanyi', pipi: 'hangat', tanda: 'nada' },
  { id: 'haru', label: 'Haru bahagia', mata: 'haru', alis: 'sedih', mulut: 'gigi', pipi: 'merona' },
  { id: 'pipi-hati', label: 'Pipi hati', mata: 'senyum', mulut: 'manis', pipi: 'hati' },
  // Sedang tampil.
  { id: 'nyanyi-ceria', label: 'Nyanyi ceria', mata: 'gemerlap', alis: 'naik', mulut: 'nyanyi', pipi: 'hangat', tanda: 'nada' },
  { id: 'nada-tinggi', label: 'Nada tinggi', mata: 'rapat', alis: 'sedih', mulut: 'tinggi', pipi: 'merona', tanda: 'nada' },
  { id: 'sapa', label: 'Sapa penonton', mata: 'senyum', alis: 'naik', mulut: 'ngakak', pipi: 'glitter' },
  { id: 'fokus', label: 'Fokus dance', mata: 'tajam', alis: 'tegas', mulut: 'tipis', pipi: 'peluh' },
  { id: 'encore', label: 'Habis encore', mata: 'gemerlap', alis: 'sedih', mulut: 'gigi', pipi: 'peluh' },
  // Centil.
  { id: 'centil', label: 'Centil', mata: 'genit', mulut: 'miring', pipi: 'merona' },
  { id: 'gemas', label: 'Kedip gemas', mata: 'gemas', mulut: 'lidah', pipi: 'hati' },
  { id: 'muah', label: 'Muah', mata: 'senyum', mulut: 'cium', pipi: 'merona', tanda: 'hati' },
  { id: 'manja', label: 'Manja', mata: 'genit', alis: 'sedih', mulut: 'manyun', pipi: 'merona' },
  { id: 'sok-imut', label: 'Sok imut', mata: 'besar', alis: 'naik', mulut: 'kucing', pipi: 'hati', tanda: 'kilau' },
  // Tsundere: judes dulu, lalu diam-diam luluh.
  { id: 'tsundere', label: 'Tsundere', mata: 'buang', alis: 'tegas', mulut: 'hmph', pipi: 'merona', tanda: 'kesal' },
  { id: 'luluh', label: 'Tsundere luluh', mata: 'buang', alis: 'sedih', mulut: 'tahan', pipi: 'padam', tanda: 'hati-kecil' },
  { id: 'naksir', label: 'Naksir', mata: 'naksir', alis: 'naik', mulut: 'gigi', pipi: 'merona' },
  { id: 'ceria', label: 'Ceria', mata: 'senyum', mulut: 'tawa', pipi: 'hangat' },
  { id: 'sendu', label: 'Sendu', mata: 'sayu', alis: 'sedih', mulut: 'murung' },
  { id: 'malu', label: 'Malu-malu', alis: 'sedih', mulut: 'kecil', pipi: 'merona' },
  { id: 'jahil', label: 'Jahil', mata: 'kerling', mulut: 'miring' },
  { id: 'kaget', label: 'Kaget senang', mata: 'binar', alis: 'naik', mulut: 'bulat', pipi: 'hangat' },
  { id: 'tenang', label: 'Tenang', mata: 'tutup' },
  { id: 'semangat', label: 'Semangat', alis: 'tegas', mulut: 'tawa' },
  { id: 'terharu', label: 'Terharu', mata: 'basah', alis: 'sedih', mulut: 'gemetar', pipi: 'merona' },
  { id: 'jatuh-hati', label: 'Jatuh hati', mata: 'hati', mulut: 'tawa', pipi: 'merona', tanda: 'hati' },
  { id: 'melet', label: 'Melet', mata: 'kerling', mulut: 'lidah', pipi: 'hangat' },
  { id: 'ngambek', label: 'Ngambek', alis: 'tegas', mulut: 'cemberut', pipi: 'merona' },
  { id: 'bingung', label: 'Bingung', alis: 'sebelah', mulut: 'datar', tanda: 'tanya' },
  { id: 'gugup', label: 'Gugup', alis: 'sedih', mulut: 'gelombang', tanda: 'keringat' },
  { id: 'mengantuk', label: 'Mengantuk', mata: 'sayu', mulut: 'menguap', tanda: 'zzz' },
  { id: 'juling', label: 'Juling', mata: 'juling', alis: 'naik', mulut: 'lidah', pipi: 'hangat' },
  { id: 'ngakak', label: 'Ngakak', mata: 'pejam', mulut: 'ngakak', pipi: 'hangat' },
  { id: 'mewek', label: 'Mewek', mata: 'banjir', alis: 'sedih', mulut: 'mewek', pipi: 'merona' },
  { id: 'gembung', label: 'Pipi gembung', mata: 'lirik', alis: 'tegas', mulut: 'kuncup', pipi: 'gembung', tanda: 'asap' },
  { id: 'kucing', label: 'Mode kucing', mata: 'senyum', mulut: 'kucing', pipi: 'kumis' },
  { id: 'lapar', label: 'Lapar', mata: 'binar', alis: 'naik', mulut: 'nyam', pipi: 'hangat', tanda: 'onigiri' },
  { id: 'terpukau', label: 'Terpukau', mata: 'bintang', alis: 'naik', mulut: 'tawa', pipi: 'hangat', tanda: 'kilau' },
  { id: 'bengong', label: 'Bengong', mata: 'titik', mulut: 'segitiga', tanda: 'titik3' },
  { id: 'curiga', label: 'Curiga', mata: 'curiga', alis: 'sebelah', mulut: 'datar' },
  { id: 'pusing', label: 'Pusing', mata: 'spiral', alis: 'sedih', mulut: 'gelombang' },
];

/** Ekspresi bawaan untuk lagu tiap Set Panggung, menurut kalimat `about`-nya. */
export const EKSPRESI_SET = {
  'ntmu-isshou': 'ceria',
  'ame-no-pianist': 'sendu',
  kinjirareta: 'senyum', // gaya pembuka lemari: Eli menyambut dengan senyum
  manatsu: 'sendu',
  'manazashi-sayonara': 'sendu',
  rkj: 'jahil',
  'sahabat-atau-cinta': 'malu',
  'usotsuki-na-dachou': 'jahil',
  wimbledon: 'malu',
  // Batch kedua: menurut judul dan kostumnya.
  himawari: 'panggung',
  'junjou-shugi': 'kedip',
  'blue-rose': 'center',
  'onna-no-ko': 'curiga',
  kareha: 'sendu',
  'ai-no-iro': 'malu',
};

/** Wajah Eli saat kepalanya dielus, menurut berapa kali berturut-turut. */
const ELUSAN = ['malu', 'ceria', 'kucing', 'jatuh-hati', 'ngambek', 'ngambek', 'ngambek', 'pusing'];
/** Jeda (ms) sampai hitungan elusan mulai dari awal lagi. */
export const JEDA_ELUS = 2600;
export const wajahElus = (ke) => ELUSAN[Math.min(Math.max(ke, 1), ELUSAN.length) - 1];

/** Wajah Eli saat dicolek, menurut bagiannya dan berapa kali berturut-turut; yang terakhir terus dipakai. */
const COLEKAN = {
  kepala: ELUSAN,
  pipi: ['kaget', 'malu', 'melet', 'gembung', 'gembung', 'ngakak', 'jatuh-hati'],
  hidung: ['juling', 'bengong', 'juling', 'curiga', 'ngambek', 'pusing'],
  tangan: ['ceria', 'semangat', 'kedip', 'cium', 'terpukau'],
};
export const wajahColek = (bagian, ke) => {
  const urut = COLEKAN[bagian] || COLEKAN.pipi;
  return urut[Math.min(Math.max(ke, 1), urut.length) - 1];
};
/** Bagian wajah di titik `x` (0 = tepi kiri tombol, 1 = kanan). */
export const bagianWajah = (x) => (x > 0.36 && x < 0.64 ? 'hidung' : 'pipi');

/** Wajah Eli saat menyanyikan cuplikan lagu; bergantian dengan ekspresi lagunya. */
export const wajahNyanyi = (setId) => (goyangLagu(setId) === 'lagu-lembut' ? 'nyanyi' : 'nyanyi-ceria');

/** Cara Eli bergoyang saat cuplikan lagu diputar, menurut ekspresi lagunya. */
const GOYANG = { ceria: 'riang', panggung: 'riang', kedip: 'riang', jahil: 'riang', malu: 'manis' };
export const goyangLagu = (setId) => `lagu-${GOYANG[EKSPRESI_SET[setId]] || 'lembut'}`;
