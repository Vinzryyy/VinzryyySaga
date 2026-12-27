/**
 * Lalu lintas Pulau Bandung dan mainan Gedung Sate. Kendaraan mengelilingi
 * pulau lewat Jalan Lingkar (lingkar.js), berhenti untuk pejalan kaki, dan
 * angkotnya ngetem di tiap halte; lalu permainan enam bulatan sate. Modul murni.
 */
import { HALTE, JALAN_HALF, JALUR, PANJANG, ZEBRA, dekatJalur, letakRaya, maju } from './lingkar';

const NGETEM = 4;
const TIKUNG = 0.62; // makin kecil makin pelan di tikungan
const BUNDARAN = 0.62;

const angkot = (id, f) => ({ id, jenis: 'angkot', s: PANJANG * f, v: 0, laju: 1.75, r: 0.78, ngetem: 0, lewat: null, tunggu: 0, klakson: false });
const motor = (id, f, laju) => ({ id, jenis: 'motor', s: PANJANG * f, v: 0, laju, r: 0.34, tunggu: 0 });
/** Tiga angkot berjarak sepertiga pulau, dan tiga motor di antaranya. */
export const buatLalin = () => [angkot('angkot-0', 0.96), angkot('angkot-1', 0.3), angkot('angkot-2', 0.63), motor('motor-0', 0.12, 1.95), motor('motor-1', 0.47, 1.8), motor('motor-2', 0.8, 1.9)];

/** Laju yang pantas di jarak s: pelan di tikungan, dan sudah melambat sebelumnya. */
const PELAN = (() => {
  const v = JALUR.map((p) => Math.max(BUNDARAN, Math.min(9, TIKUNG / Math.sqrt(Math.abs(p.k) + 1e-3))));
  const n = v.length;
  const ds = PANJANG / n;
  for (let i = 2 * n - 1; i >= 0; i--) v[i % n] = Math.min(v[i % n], Math.sqrt(v[(i + 1) % n] ** 2 + 2 * 0.8 * ds));
  return v;
})();
export const lajuDi = (s) => PELAN[Math.floor((maju(0, s) / PANJANG) * PELAN.length) % PELAN.length];
/** Halte berikutnya dari jarak s: { h, ke }. */
export function halteDepan(s) {
  let out = null;
  for (const h of HALTE) {
    if (h.tutup) continue;
    const ke = maju(s, h.s);
    if (!out || ke < out.ke) out = { h, ke };
  }
  return out;
}

/** Majukan semua kendaraan sejauh dt detik; orang = [x, z] lokal pengunjung, atau null. */
export function majuLalin(K, dt, orang) {
  const dekat = orang ? dekatJalur(orang[0], orang[1]) : null;
  const diAspal = dekat && dekat.d < JALAN_HALF + 0.08;
  const zebra = orang ? ZEBRA.filter((z) => { const p = letakRaya(z); return Math.hypot(orang[0] - p.x, orang[1] - p.z) < 0.95; }) : [];
  for (const k of K) {
    let target = Math.min(k.laju, lajuDi(k.s)) * (k.dipanggil ? 1.5 : 1);
    let olehOrang = false;
    const batas = (jarak) => Math.sqrt(2 * 1.6 * Math.max(0, jarak));
    for (const o of K) {
      if (o === k) continue;
      const jarak = maju(k.s, o.s) - k.r - o.r;
      if (jarak < 6) target = Math.min(target, Math.max(0, Math.min((jarak - 0.3) * 1.4, o.v + batas(jarak - 0.4))));
    }
    if (diAspal) {
      const ke = maju(k.s, JALUR[dekat.i].s);
      const depan = (ke > PANJANG / 2 ? ke - PANJANG : ke) - k.r;
      if (depan > -0.15 && depan < 2.6) {
        target = Math.min(target, batas(depan - 0.4));
        olehOrang = true;
      }
    }
    for (const z of zebra) {
      const ke = maju(k.s, z) - k.r;
      if (ke > 0 && ke < 2.6) {
        target = Math.min(target, batas(ke - 0.3));
        olehOrang = true;
      }
    }
    if (k.kiri || k.dipesan) target = 0;
    else if (k.jenis === 'angkot' && !k.naik) {
      const { h, ke } = halteDepan(k.s - 0.05);
      if (k.ngetem > 0) {
        k.ngetem -= dt;
        target = 0;
      } else if (k.lewat !== h.id && ke < 3) {
        target = Math.min(target, Math.max(0.06, batas(ke - 0.05) * 0.8));
        if (ke < 0.1) {
          const jemput = k.dipanggil === h.id;
          k.ngetem = jemput ? NGETEM * 4 : NGETEM;
          if (jemput) k.dipanggil = null;
          k.lewat = h.id;
        }
      } else if (k.lewat && k.lewat !== h.id) k.lewat = null;
    }
    const v = target < k.v ? Math.max(target, k.v - 3 * dt) : Math.min(target, k.v + 0.9 * dt);
    k.v = v;
    k.s = (k.s + v * dt) % PANJANG;
    k.tunggu = olehOrang && v < 0.03 ? k.tunggu + dt : 0;
  }
  return K;
}

// ------------------------------------------------------------ enam bulatan sate

export const BULATAN = 6;
/** Nada pentatonis naik, satu tiap bulatan. */
export const NADA_SATE = [523.25, 587.33, 698.46, 783.99, 880, 1046.5];
/** Air mancur menari setelah semuanya menyala: [detik, Hz], karangan sendiri. */
export const LAGU_SATE = [[0, 523.25], [0.4, 698.46], [0.8, 783.99], [1.2, 880], [1.8, 783.99], [2.2, 698.46], [2.8, 587.33], [3.2, 698.46], [3.6, 523.25], [4.4, 698.46], [4.8, 880], [5.2, 1046.5], [5.8, 880], [6.2, 783.99], [6.8, 698.46]];
export const LAMA_PESTA = 18;

/** Sentuhan berikutnya: { n, pesta } atau null bila sedang berpesta. */
export function sentuhBulatan(n, sedangPesta) {
  if (sedangPesta) return null;
  const baru = Math.min(BULATAN, n + 1);
  return { n: baru, pesta: baru === BULATAN };
}
