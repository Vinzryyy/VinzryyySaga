/**
 * Yang bisa dimainkan dan disentuh di Pulau Sorot, Langit Biru, Mimpi, dan
 * Terminal Senja, di luar ceritanya. Modul murni; digambar TamanMain.jsx.
 */
import { lakukanMalam } from './malamKota';
import { LANTAI_MIMPI, BABAK_MIMPI, getMimpi, lewatMimpi, pusatUbinMimpi } from './jejakMimpi';
import { diTeras } from './jejakSenja';
import { TANTANGAN, bulat, catat, kataHasil, polaAcak, setPapan, tingkatOf } from './tantangan';

// ------------------------------------------------------------ letak

export const ARENA_SOROT = { x: -20.0, z: 31.2, r: 1.05 };
export const KOTAK_STICK = { x: -18.95, z: 26.86, r: 0.5 };
export const MEJA_LAMPU = { x: -18.2, z: 32.3, r: -1.0 };
export const WARNA_LAMPU = ['#ffe9c0', '#ff8fb4', '#8ec5ff', '#b6f08a', '#c9a0ff'];

export const KINCIR = [[-30.25, 14.5], [-30.75, 16.25], [-33.25, 17], [-33, 18.75], [-31.25, 21.5], [-28.25, 22.25], [-27, 22.75], [-24.5, 20.5]];
export const PAPAN_KINCIR = { x: -28.95, z: 15.55, r: 2.6 };
export const LAYANG = { x: -28.75, z: 12.75 };
export const MEJA_TEH = { x: -25.25, z: 20.9, r: -0.6 };

export const BEDENG = { x: -33.6, z: -0.95 };
export const AIR_SENJA = (() => {
  const [x, z] = diTeras(1.5, 0.72);
  const [bx, bz] = diTeras(2.08, 0.72);
  return { x, z, bx, bz };
})();
/** Tempat kelopak jatuh di teras: [maju, geser] di bingkai teras. */
export const JATUH = [[-0.5, -1.0], [0.35, -1.25], [-1.25, -0.5], [-0.35, 0.95], [0.55, 1.2], [-1.15, 0.6], [1.1, -1.0], [1.05, 0.95]].map((p) => diTeras(...p));
export const MULAI_KELOPAK = (() => {
  const [x, z] = diTeras(-1.35, -0.75);
  return { x, z };
})();

// ------------------------------------------------------------ keadaan

let state = { main: null, stick: false, warna: 0, layang: false, teh: 0, siram: 0, perahu: 0 };
const listeners = new Set();
export const getMain = () => state;
export function subscribeMain(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setMain(next) {
  state = { ...state, ...next };
  for (const fn of listeners) fn();
}
export const SIRAM_PENUH = 4;
export const PERAHU_MAKS = 6;

const panjangLari = (() => {
  let n = 0;
  let p = [PAPAN_KINCIR.x, PAPAN_KINCIR.z];
  for (const q of KINCIR) {
    n += Math.hypot(q[0] - p[0], q[1] - p[1]);
    p = q;
  }
  return n;
})();
export const SOROT = { lama: 24, laju: [0.5, 0.8, 1.15], jari: [0.5, 0.45, 0.4] };
export const LARI = { batas: [0.82, 1.35, 1.75].map((v) => Math.ceil(panjangLari / v)) };
export const UBIN = { ketuk: [640, 480, 350], cukup: [6, 7, 8], awal: 2 };
export const KELOPAK = { banyak: 12, jatuh: [3.6, 2.7, 2.1], jari: 0.42 };

/** Mulai satu tantangan; `at` = performance.now() saat hitungannya dimulai. */
export function mulai(id, now = performance.now(), rnd = Math.random) {
  const t = tingkatOf(id);
  const M = { id, t, at: now + 3200, skor: 0 };
  if (id === 'sorot') Object.assign(M, { dalam: 0, fase: rnd() * 100 });
  if (id === 'kincir') Object.assign(M, { at: now, ke: 0 });
  if (id === 'ubin') Object.assign(M, { pola: polaAcak(UBIN.awal, 4, rnd), babak: 'lihat', ke: 0 });
  if (id === 'kelopak') Object.assign(M, { urut: polaAcak(KELOPAK.banyak, JATUH.length, rnd), ke: -1, kena: false });
  setMain({ main: M });
  return M;
}
export function berhenti() {
  setMain({ main: null });
  setPapan(null);
}
const lapor = (M, teks, sisa) => setPapan({ id: M.id, tingkat: M.t, teks, sisa: sisa === null ? null : bulat(Math.min(1, Math.max(0, sisa))) });
/** Tutup permainan: kembaliannya [judul, teks] untuk kabar. */
function tutup(M, judul, mutu, nilai) {
  const h = catat(M.id, M.t, mutu, nilai);
  berhenti();
  return { apa: 'selesai', kabar: [judul, kataHasil(M.id, h, M.t)], naik: h.naik };
}

/** Pusat lampu sorot pada detik u: dua gelombang yang tidak pernah berulang persis. */
export function lampuDi(M, u) {
  const v = SOROT.laju[M.t];
  const a = M.fase + u * v * 1.15;
  const R = ARENA_SOROT.r;
  return [ARENA_SOROT.x + R * 0.95 * Math.sin(a), ARENA_SOROT.z + R * 0.78 * Math.sin(a * 0.73 + 1.3)];
}

/** Satu langkah permainan untuk pemain di (x, z). Kembalian: { apa, ... } atau null. */
export function langkahMain(x, z, dt, now = performance.now()) {
  const M = state.main;
  if (!M) return null;
  const u = (now - M.at) / 1000;
  if (M.id === 'sorot') {
    if (u < 0) return lapor(M, 'Masuk ke lingkaran cahaya', 1), null;
    const [a, b] = lampuDi(M, u);
    const kena = Math.hypot(x - a, z - b) < SOROT.jari[M.t];
    if (kena) M.dalam += dt;
    M.jalan = (M.jalan ?? 0) + dt;
    const n = Math.round((100 * M.dalam) / Math.max(M.jalan, 0.01));
    lapor(M, `${n}% di dalam cahaya`, 1 - u / SOROT.lama);
    if (u >= SOROT.lama) return tutup(M, `${n}% di dalam cahaya`, n / 100, n);
    const ganti = kena !== M.kena;
    M.kena = kena;
    return ganti ? { apa: kena ? 'masuk' : 'keluar' } : null;
  }
  if (M.id === 'kincir') {
    const batas = LARI.batas[M.t];
    const [a, b] = KINCIR[M.ke];
    lapor(M, `${M.ke} dari ${KINCIR.length} kincir`, 1 - u / batas);
    if (Math.hypot(x - a, z - b) < 0.55) {
      M.ke += 1;
      if (M.ke === KINCIR.length) {
        const n = Math.round(u * 10) / 10;
        return { ...tutup(M, `${String(n).replace('.', ',')} detik`, 1, n), ke: M.ke - 1 };
      }
      return { apa: 'kincir', ke: M.ke - 1 };
    }
    if (u >= batas) return tutup(M, `${M.ke} dari ${KINCIR.length} kincir`, (M.ke / KINCIR.length) * 0.75, null);
    return null;
  }
  if (M.id === 'kelopak') {
    if (u < 0) return lapor(M, 'Berdiri di lingkaran yang menyala', 1), null;
    const lama = KELOPAK.jatuh[M.t];
    const ke = Math.floor(u / lama);
    if (ke >= KELOPAK.banyak) return tutup(M, `${M.skor} dari ${KELOPAK.banyak} kelopak`, M.skor / KELOPAK.banyak, M.skor);
    lapor(M, `${M.skor} dari ${KELOPAK.banyak} kelopak`, 1 - u / (lama * KELOPAK.banyak));
    if (ke !== M.ke) {
      M.ke = ke;
      M.kena = false;
      return { apa: 'jatuh', ke };
    }
    const [a, b] = JATUH[M.urut[ke]];
    // Ditangkap di sepertiga akhir jatuhnya, setinggi tangan.
    if (!M.kena && u / lama - ke > 0.66 && Math.hypot(x - a, z - b) < KELOPAK.jari) {
      M.kena = true;
      M.skor += 1;
      return { apa: 'tangkap', skor: M.skor };
    }
    return null;
  }
  // Ingat urutan: dilihat dulu, lalu diinjak. Ubinnya diurus injakUbin().
  if (M.babak === 'lihat') {
    if (u < 0) return lapor(M, 'Perhatikan urutannya', null), null;
    const k = Math.floor((u * 1000) / UBIN.ketuk[M.t]);
    if (k >= M.pola.length) {
      Object.assign(M, { babak: 'injak', ke: 0, contoh: -1, pad: undefined, diam: now });
      return { apa: 'giliran' };
    }
    lapor(M, `Perhatikan: ${M.pola.length} langkah`, null);
    if (k === M.contoh) return null;
    M.contoh = k;
    return { apa: 'contoh', pad: M.pola[k] };
  }
  lapor(M, `Giliranmu: ${M.ke} dari ${M.pola.length}`, 1 - (now - M.diam) / 9000);
  return now - M.diam > 9000 ? salahUbin(M) : null;
}
function salahUbin(M) {
  const n = M.pola.length - 1;
  const ingat = n < UBIN.awal ? 0 : n;
  return tutup(M, ingat ? `${ingat} langkah diingat` : 'Urutannya tertukar', Math.min(1, (0.8 * ingat) / UBIN.cukup[M.t]), ingat);
}
/** Ubin yang diinjak dekat tengahnya; melangkah serong tidak menyentuh ubin sebelahnya. */
export const ubinTengah = (x, z) => {
  for (let i = 0; i < 4; i++) {
    const [a, b] = pusatUbinMimpi(i);
    if (Math.hypot(x - a, z - b) < 0.21) return i;
  }
  return null;
};
/** Pemain menginjak ubin p (null = di antara ubin). */
export function injakUbin(p, now = performance.now(), rnd = Math.random) {
  const M = state.main;
  if (M?.id !== 'ubin' || M.babak !== 'injak') return null;
  // Sebelum langkah pertama yang benar, pemain boleh melewati ubin lain untuk mencapainya.
  const awal = M.ke === 0;
  if (p === null) {
    M.pad ??= null;
    return null;
  }
  if (p === M.pad) return null;
  M.pad = p;
  if (p !== M.pola[M.ke]) return awal ? null : { ...salahUbin(M), pad: p, benar: M.pola[M.ke] };
  M.ke += 1;
  M.diam = now;
  if (M.ke < M.pola.length) return { apa: 'benar', pad: p };
  const [q] = polaAcak(1, 3, rnd); // satu dari tiga ubin selain yang terakhir
  const akhir = M.pola.at(-1);
  M.pola = [...M.pola, q >= akhir ? q + 1 : q];
  Object.assign(M, { babak: 'lihat', at: now + 1100, contoh: -1 });
  return { apa: 'panjang', pad: p, n: M.pola.length - 1 };
}

// ------------------------------------------------------------ ajakan

/** Cerita Mimpi sedang memakai lantainya. */
const lantaiDipakai = () => {
  const q = getMimpi();
  return !q.usai && lewatMimpi('latihan', q) && q.babak < BABAK_MIMPI;
};
const bebas = () => !state.main;
const spot = (id, label, x, z, radius, ada = bebas) => ({
  id: `main-${id}`, x, z, radius, lini: true, dulu: 1,
  get label() { return typeof label === 'function' ? label() : label; },
  get mati() { return !ada(); },
});
const ajakMain = (id, kata) => () => `${kata} (${TANTANGAN[id].tingkat[tingkatOf(id)]})`;
const henti = (id, x, z, r) => spot(`henti-${id}`, 'Berhenti bermain', x, z, r, () => state.main?.id === id);
export const MAIN_LANDMARKS = [
  spot('sorot', ajakMain('sorot', 'Kejar lampu sorot'), ARENA_SOROT.x, ARENA_SOROT.z, 0.75),
  henti('sorot', ARENA_SOROT.x, ARENA_SOROT.z, 2.2),
  spot('stick', () => (state.stick ? 'Kembalikan lightstick' : 'Pinjam lightstick'), KOTAK_STICK.x, KOTAK_STICK.z, 0.7),
  spot('lampu', 'Ganti warna lampu', MEJA_LAMPU.x, MEJA_LAMPU.z, 0.75),
  spot('kincir', ajakMain('kincir', 'Lari kincir'), PAPAN_KINCIR.x, PAPAN_KINCIR.z, 0.8),
  spot('layang', () => (state.layang ? 'Turunkan layang-layang' : 'Terbangkan layang-layang'), LAYANG.x, LAYANG.z, 0.8),
  spot('teh', () => (state.teh ? 'Minum tehnya' : 'Tuang teh'), MEJA_TEH.x, MEJA_TEH.z, 0.75),
  spot('ubin', ajakMain('ubin', 'Ingat urutan ubin'), LANTAI_MIMPI.x, LANTAI_MIMPI.z, 0.8, () => bebas() && !lantaiDipakai()),
  henti('ubin', LANTAI_MIMPI.x, LANTAI_MIMPI.z, 0.01),
  spot('siram', () => (state.siram >= SIRAM_PENUH ? 'Petik satu bunga' : 'Siram bunga'), BEDENG.x, BEDENG.z, 0.95),
  spot('kelopak', ajakMain('kelopak', 'Tangkap kelopak'), MULAI_KELOPAK.x, MULAI_KELOPAK.z, 0.6),
  spot('perahu', 'Lepas perahu kertas', AIR_SENJA.x, AIR_SENJA.z, 0.55),
];

const PEMBUKA = {
  sorot: ['Kejar lampu sorot', 'Tetap berdiri di dalam lingkaran cahaya yang berjalan.'],
  kincir: ['Lari kincir', 'Lewati delapan kincir, ikuti yang bercahaya.'],
  ubin: ['Ingat urutan', 'Perhatikan ubin yang menyala, lalu injak dengan urutan yang sama.'],
  kelopak: ['Tangkap kelopak', 'Berdiri di lingkaran yang menyala sebelum kelopaknya sampai.'],
};
const SEDUH = ['Teh melati, masih panas', 'Uapnya wangi. Tunggu sebentar.'];
/** Jalankan ajakan `main-…`; kembaliannya [judul, teks] atau null. */
export function lakukanMain(id) {
  const apa = id.slice('main-'.length);
  if (apa === 'malam') return lakukanMalam();
  if (apa.startsWith('henti-')) {
    berhenti();
    return ['Istirahat dulu', 'Bisa diulang kapan saja.'];
  }
  if (PEMBUKA[apa]) {
    mulai(apa);
    return PEMBUKA[apa];
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('arme:main', { detail: apa }));
  if (apa === 'stick') {
    setMain({ stick: !state.stick });
    return state.stick ? ['Lightstick di tanganmu', 'Warnanya mengikuti lampu panggung.'] : ['Lightstick dikembalikan', 'Terima kasih, masih menyala.'];
  }
  if (apa === 'lampu') setMain({ warna: (state.warna + 1) % WARNA_LAMPU.length });
  if (apa === 'layang') setMain({ layang: !state.layang });
  if (apa === 'teh') {
    const penuh = state.teh;
    setMain({ teh: penuh ? 0 : 1 });
    return penuh ? ['Hangat sampai ke tangan', 'Anginnya jadi terasa lebih pelan.'] : SEDUH;
  }
  if (apa === 'siram') {
    if (state.siram >= SIRAM_PENUH) {
      setMain({ siram: 0 });
      return ['Satu tangkai untukmu', 'Bedengnya bisa disiram lagi dari awal.'];
    }
    setMain({ siram: state.siram + 1 });
    return state.siram === SIRAM_PENUH ? ['Semuanya mekar', 'Yang tadi cuma tunas, sekarang setinggi lutut.'] : null;
  }
  if (apa === 'perahu') {
    setMain({ perahu: state.perahu + 1 });
    return state.perahu === 1 ? ['Perahunya berangkat', 'Anginnya ke arah matahari terbenam.'] : null;
  }
  return null;
}
