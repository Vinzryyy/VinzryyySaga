/**
 * Pencari jalan kaki untuk angin penuntun: jarak langkah dari tempat pemain ke
 * semua sel yang bisa diinjak, lalu rutenya ditarik mundur dari tujuan.
 * Modul murni; `bisa(x, z)` memberi tahu apakah satu titik bisa diinjak.
 */
export const SEL = 0.2;
const SETENGAH = 40;
const N = Math.round((SETENGAH * 2) / SEL);
const LANGKAH = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];
const titik = (k) => [((k % N) + 0.5) * SEL - SETENGAH, (Math.floor(k / N) + 0.5) * SEL - SETENGAH];

/** Peta sel yang bisa diinjak. Dibuat sekali per peta tabrakan. */
export function petaInjak(bisa) {
  const ok = new Uint8Array(N * N);
  for (let k = 0; k < N * N; k++) {
    const [x, z] = titik(k);
    ok[k] = bisa(x, z) ? 1 : 0;
  }
  return ok;
}

function selDekat(x, z, maxR, cocok) {
  const ci = Math.floor((x + SETENGAH) / SEL);
  const cj = Math.floor((z + SETENGAH) / SEL);
  const R = Math.ceil(maxR / SEL);
  let best = -1;
  let bd = maxR;
  for (let j = Math.max(0, cj - R); j <= Math.min(N - 1, cj + R); j++) {
    for (let i = Math.max(0, ci - R); i <= Math.min(N - 1, ci + R); i++) {
      const k = j * N + i;
      if (!cocok(k)) continue;
      const [a, b] = titik(k);
      const d = Math.hypot(a - x, b - z);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
  }
  return best;
}

/** Jarak langkah dari (x, z): { jarak, asal }, atau null bila pemain di luar jalan. */
export function sebar(ok, x, z) {
  const mulai = selDekat(x, z, 1.2, (k) => ok[k] === 1);
  if (mulai < 0) return null;
  const jarak = new Float32Array(N * N).fill(Infinity);
  const asal = new Int32Array(N * N).fill(-1);
  jarak[mulai] = 0;
  // Ember per jarak (Dial): cukup untuk bobot 1 dan akar 2, tanpa heap.
  const ember = [[mulai]];
  for (let b = 0; b < ember.length; b++) {
    const isi = ember[b];
    if (!isi) continue;
    for (let h = 0; h < isi.length; h++) {
      const k = isi[h];
      const d = jarak[k];
      if (Math.floor(d) !== b) continue;
      const i = k % N;
      const j = (k - i) / N;
      for (const [di, dj, w] of LANGKAH) {
        const u = i + di;
        const v = j + dj;
        if (u < 0 || v < 0 || u >= N || v >= N) continue;
        const n = v * N + u;
        // Tidak memotong sudut rintangan.
        if (!ok[n] || (di && dj && (!ok[j * N + u] || !ok[v * N + i]))) continue;
        if (d + w < jarak[n] - 1e-4) {
          jarak[n] = d + w;
          asal[n] = k;
          (ember[Math.floor(d + w)] ??= []).push(n);
        }
      }
    }
  }
  return { jarak, asal };
}

/** Jarak jalan (unit) ke titik terjangkau terdekat dari (x, z); Infinity bila tak ada. */
export function jarakKe(S, x, z, maxR) {
  const k = selDekat(x, z, maxR, (q) => S.jarak[q] < Infinity);
  return k < 0 ? Infinity : S.jarak[k] * SEL;
}

/** Titik-titik rute dari pemain ke (x, z), sudah dihaluskan; [] bila tak terjangkau. */
export function rute(S, x, z, maxR) {
  let k = selDekat(x, z, maxR, (q) => S.jarak[q] < Infinity);
  const out = [];
  for (; k >= 0; k = S.asal[k]) out.push(titik(k));
  out.reverse();
  for (let ulang = 0; ulang < 6; ulang++) {
    for (let i = 1; i < out.length - 1; i++) {
      out[i] = [(out[i - 1][0] + 2 * out[i][0] + out[i + 1][0]) / 4, (out[i - 1][1] + 2 * out[i][1] + out[i + 1][1]) / 4];
    }
  }
  return out;
}
