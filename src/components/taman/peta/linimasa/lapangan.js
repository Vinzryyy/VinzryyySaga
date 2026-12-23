/**
 * Lapangan di depan Gedung Sate: jalan melingkar satu arah, kendaraan yang
 * berhenti untuk pejalan kaki, dan permainan enam bulatan sate. Modul murni.
 */
import { LAPANGAN, titikLingkar } from './bandung';

/** Panjang busur per radian (lingkarannya hampir bulat). */
const BUSUR = (LAPANGAN.a + LAPANGAN.b) / 2;
const PUTAR = Math.PI * 2;
const maju = (dari, ke) => (((ke - dari) % PUTAR) + PUTAR) % PUTAR;

/** Penyeberangan di ujung Jalan Braga dan di depan Gedung Sate. */
export const ZEBRA = [Math.PI, 0];
/** Angkot ngetem sebentar di halte tiap putaran. */
export const HALTE = 0.95;
const NGETEM = 5;

export const buatLalin = () => [
  { id: 'angkot', a: 0.6, v: 0, laju: 0.72, r: 0.78, ngetem: 0, lewat: false, tunggu: 0, klakson: false },
  { id: 'motor-0', a: 2.5, v: 0, laju: 0.98, r: 0.34, tunggu: 0 },
  { id: 'motor-1', a: 4.4, v: 0, laju: 0.86, r: 0.34, tunggu: 0 },
];

/** Majukan semua kendaraan sejauh dt detik; orang = [x, z] lokal pengunjung, atau null. */
export function majuLalin(K, dt, orang) {
  for (const k of K) {
    let target = k.laju * (k.dipanggil ? 1.5 : 1);
    let olehOrang = false;
    for (const o of K) {
      if (o === k) continue;
      const jarak = maju(k.a, o.a) * BUSUR - k.r - o.r;
      if (jarak < 0.9) target = Math.min(target, Math.max(0, (jarak - 0.22) * 1.4));
    }
    if (orang) {
      const ux = (orang[0] - LAPANGAN.x) / LAPANGAN.a;
      const uz = (orang[1] - LAPANGAN.z) / LAPANGAN.b;
      const sisi = Math.abs(Math.hypot(ux, uz) - 1) * BUSUR;
      const depan = maju(k.a, Math.atan2(uz, ux)) * BUSUR - k.r;
      // Orang di aspal (yang menunggu di trotoar halte tidak dihitung), atau berdiri di mulut penyeberangan.
      if (sisi < LAPANGAN.half + 0.08 && depan > -0.15 && depan < 1.5) {
        target = Math.min(target, Math.max(0, (depan - 0.35) * 0.9));
        olehOrang = true;
      }
      for (const z of ZEBRA) {
        const [zx, zz] = titikLingkar(z);
        const ke = maju(k.a, z) * BUSUR - k.r;
        if (Math.hypot(orang[0] - zx, orang[1] - zz) < 0.95 && ke > 0 && ke < 1.4) {
          target = Math.min(target, Math.max(0, (ke - 0.25) * 0.9));
          olehOrang = true;
        }
      }
    }
    if (k.id === 'angkot' && (k.kiri || k.dipesan)) target = 0;
    else if (k.id === 'angkot' && !k.naik) {
      const ke = maju(k.a, HALTE) * BUSUR;
      if (k.ngetem > 0) {
        k.ngetem -= dt;
        target = 0;
      } else if (!k.lewat && ke < 0.7) {
        target = Math.min(target, Math.max(0.05, ke));
        if (ke < 0.06) {
          k.ngetem = k.dipanggil ? NGETEM * 3 : NGETEM;
          k.dipanggil = false;
          k.lewat = true;
        }
      } else if (ke > 1 && ke < 6) k.lewat = false;
    }
    const v = target < k.v ? Math.max(target, k.v - 2.6 * dt) : Math.min(target, k.v + 0.7 * dt);
    k.v = v;
    k.a = (k.a + (v * dt) / BUSUR) % PUTAR;
    k.tunggu = olehOrang && v < 0.03 ? k.tunggu + dt : 0;
  }
  return K;
}

/** Letak dan arah di jalan melingkar: moncong model menghadap +x. */
export function letakLalin(a) {
  const [x, z] = titikLingkar(a);
  return { x, z, yaw: Math.atan2(-Math.cos(a) * LAPANGAN.b, -Math.sin(a) * LAPANGAN.a) };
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
