/**
 * Resolusi menyesuaikan kemampuan perangkat. Kalau gambar tersendat,
 * kerapatan piksel turun satu tingkat; kalau lama lancar, naik lagi. Tingkat
 * yang terbukti berat dicoba sekali lagi setelah lama lancar (mungkin tadi cuma
 * sedang memuat), lalu tidak lagi. Di bawah tingkat terendah ada mode ringan:
 * benda kecil di kejauhan dilewati lebih awal (untuk HP berspek rendah).
 *
 * Sekaligus menyalakan hematMatriks (benda diam tidak dihitung ulang) dan
 * jarakPandang (`pandang` > 0: benda sekecil itu di layar tidak digambar).
 *
 * Pasang di dalam <Canvas dpr={dpr}> dengan dpr dan onDpr = [state, setState].
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { nyalakanHematMatriks } from './hematMatriks';
import { aturJarakPandang, pasangJarakPandang } from './jarakPandang';

const TINGKAT = [1, 1.25, 1.5, 2];
/** Tingkat paling bawah: resolusi terendah + jarak pandang benda kecil dipendekkan. */
export const RINGAN = 0;
const PANDANG_RINGAN = 0.02;

/** Tingkat yang tersedia sampai batas layar perangkat. */
export const tingkatDpr = (maks) => {
  const batas = Math.max(1, Math.min(maks, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1));
  return [...TINGKAT.filter((t) => t < batas - 0.01), batas];
};

/**
 * Penilai murni: diberi lama tiap frame (detik), mengembalikan tingkat baru
 * atau null. Dinilai per jendela 1,5 detik; satu hentakan (muat model, pindah
 * tab) tidak dihitung karena yang dipakai adalah nilai tengah.
 */
export function buatPenilai(tingkat, awal) {
  let i = Math.max(0, tingkat.indexOf(awal));
  let batas = tingkat.length - 1;
  let lama = [];
  let jumlah = 0;
  let berat = 0;
  let ringan = 0;
  let kesempatan = 1;
  return (dt) => {
    if (dt > 0.5) return null;
    lama.push(dt);
    jumlah += dt;
    if (jumlah < 1.5) return null;
    const fps = 1 / lama.sort((a, b) => a - b)[lama.length >> 1];
    lama = [];
    jumlah = 0;
    berat = fps < 50 ? berat + 1 : 0;
    ringan = fps > 56 ? ringan + 1 : 0;
    if (ringan >= 14 && i === batas && batas < tingkat.length - 1 && kesempatan > 0) {
      kesempatan -= 1;
      batas = tingkat.length - 1;
    }
    if (berat >= 2 && i > 0) {
      batas = i - 1;
      i -= 1;
    } else if (ringan >= 6 && i < batas) i += 1;
    else return null;
    berat = 0;
    ringan = 0;
    return tingkat[i];
  };
}

export default function LajuGambar({ maks, dpr, onDpr, mulai = 14, pandang = 0 }) {
  const st = useRef({ t: 0, nilai: null, ringan: false });
  useLayoutEffect(nyalakanHematMatriks, []);
  useLayoutEffect(pasangJarakPandang, []);
  useEffect(() => {
    st.current = { t: 0, nilai: null, ringan: false };
  }, [maks]);
  useFrame(({ camera }, dt) => {
    const s = st.current;
    aturJarakPandang(camera, s.ringan && pandang ? PANDANG_RINGAN : pandang, s.ringan ? 2 : 3);
    // Detik-detik pertama dipakai memuat model dan merakit kota.
    if (s.t < mulai) {
      s.t += Math.min(dt, 0.25);
      return;
    }
    s.nilai ??= buatPenilai([RINGAN, ...tingkatDpr(maks)], dpr);
    const baru = s.nilai(dt);
    if (baru === null) return;
    s.ringan = baru === RINGAN;
    if (!s.ringan) onDpr(baru);
  });
  return null;
}
