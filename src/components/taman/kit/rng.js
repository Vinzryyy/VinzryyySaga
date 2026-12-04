// Angka acak ber-seed dan noise murah untuk kit bentuk. Semua bentuk
// kit dibangun dari seed, jadi tiap salinan beda tapi tetap sama di
// setiap kunjungan (nggak ada Math.random di geometri).

export function makeRng(seed = 1) {
  let s = Math.floor(Math.abs(seed)) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Gelombang 3D halus, rentang kira-kira -1..1. Cukup untuk relief tanah
// dan benjolan tajuk; bukan noise "benar", tapi murah dan deterministik.
export const wave3 = (x, y, z) =>
  Math.sin(x * 1.7 + y * 3.1) * Math.cos(y * 1.3 + z * 2.3) * Math.sin(z * 1.9 + x * 0.7);

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export const lerp = (a, b, t) => a + (b - a) * t;

export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
