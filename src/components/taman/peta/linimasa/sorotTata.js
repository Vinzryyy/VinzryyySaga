/**
 * Tata Pulau Sorot: panggung konser luar ruang di lapangan timur, bukit yang
 * menjadi tribun alam, jalan seratus lampu, dan tiga menara lampu. Modul murni,
 * koordinat dunia; hanya bergantung pada layout.js.
 */
import { ISLAND_BY_ID, LANDMARKS, hillY } from './layout';

const I = ISLAND_BY_ID.sorot;
export const BUKIT = I.hill;
export const PANGGUNG = LANDMARKS.find((l) => l.id === 'panggung');
/** Titik di bingkai lokal panggung (+z = ke arah penonton) → dunia. */
export const diPanggung = (lx, lz) => [PANGGUNG.x + Math.cos(PANGGUNG.rotY) * lx + Math.sin(PANGGUNG.rotY) * lz, PANGGUNG.z - Math.sin(PANGGUNG.rotY) * lx + Math.cos(PANGGUNG.rotY) * lz];
/** Arah bukit → panggung (putaran undakan). */
export const HADAP = PANGGUNG.rotY + Math.PI;
/** Titik di bukit: jarak d dari puncak, sudut a dari arah panggung. */
export const diBukit = (d, a = 0) => [BUKIT.x + Math.sin(HADAP + a) * d, BUKIT.z + Math.cos(HADAP + a) * d];

// Ukuran panggung, sama dengan scripts/blender/pulau_sorot.py.
export const LANTAI_Y = 0.38;
export const LAYAR = { w: 1.62, h: 0.86, y: 1.1, z: -0.5 };
export const SAYAP = { w: 0.27, h: 0.86, x: 1.0, y: 1.1, z: -0.46 };
/** Lampu gerak [x, y, z] di rangka atap: depan lalu belakang. */
export const LAMPU_GERAK = [0.56, -0.42].flatMap((z) => Array.from({ length: 7 }, (_, i) => [-1.02 + 0.34 * i, 1.93, z]));
export const BOHLAM = 33;

/** Undakan: jarak tiap baris dari puncak dan setengah bukaannya (radian). */
export const BARIS = [1.05, 1.4, 1.75, 2.1];
export const BUKA = 0.95;
export const LORONG = 0.2; // setengah lebar tangga tengah
/** Kursi [x, y, z, arah ke panggung]. */
export const KURSI = BARIS.flatMap((d) => {
  const out = [];
  const step = 0.21 / d;
  for (let a = LORONG / d + step * 0.6; a < BUKA - step * 0.4; a += step) for (const s of [-1, 1]) {
    const [x, z] = diBukit(d, a * s);
    out.push([x, hillY(x, z) + 0.075, z, HADAP + a * s]);
  }
  return out;
});

/** Jalan setapak menaiki bukit dari sisi stasiun; seratus lampu di kedua tepinya. */
export const TANJAKAN = [[-21.0, 27.08], [-20.88, 27.85], [-20.98, 28.7], [-20.7, 29.55], [-20.0, 30.05], [-19.3, 29.95], [-19.12, 29.35], [BUKIT.x, BUKIT.z]];
export const ruas = (pts) => pts.slice(1).map((b, i) => [...pts[i], ...b]);
const panjang = ([ax, az, bx, bz]) => Math.hypot(bx - ax, bz - az);
export const PANJANG_TANJAKAN = ruas(TANJAKAN).reduce((n, r) => n + panjang(r), 0);
export const LAMPU_JALAN = (() => {
  const out = [];
  const R = ruas(TANJAKAN);
  const L = PANJANG_TANJAKAN - 0.55; // puncaknya lapang
  for (let k = 0; k < 50; k++) {
    let d = ((k + 0.5) / 50) * L;
    let r = R[0];
    for (r of R) {
      if (d <= panjang(r)) break;
      d -= panjang(r);
    }
    const l = panjang(r);
    const dx = (r[2] - r[0]) / l;
    const dz = (r[3] - r[1]) / l;
    for (const s of [-1, 1]) {
      const x = r[0] + dx * d - dz * 0.25 * s;
      const z = r[1] + dz * d + dx * 0.25 * s;
      out.push([x, hillY(x, z), z]);
    }
  }
  return out;
})();
/** Titik di tanjakan pada kemajuan u (0..1); 1 = puncak. */
export function titikTanjakan(u) {
  let d = Math.min(1, u) * PANJANG_TANJAKAN;
  for (const r of ruas(TANJAKAN)) {
    const l = panjang(r);
    if (d <= l) return { x: r[0] + ((r[2] - r[0]) * d) / l, z: r[1] + ((r[3] - r[1]) * d) / l };
    d -= l;
  }
  return { x: BUKIT.x, z: BUKIT.z };
}
/** Kemajuan 0..1 di tanjakan untuk (x, z), atau null kalau jauh dari jalannya. */
export function majuTanjakan(x, z) {
  let best = null;
  let s = 0;
  for (const r of ruas(TANJAKAN)) {
    const l = panjang(r);
    const t = Math.min(1, Math.max(0, ((x - r[0]) * (r[2] - r[0]) + (z - r[1]) * (r[3] - r[1])) / (l * l)));
    const d = Math.hypot(x - r[0] - (r[2] - r[0]) * t, z - r[1] - (r[3] - r[1]) * t);
    if (!best || d < best.d) best = { d, u: (s + l * t) / (PANJANG_TANJAKAN - 0.5) };
    s += l;
  }
  return best.d < 0.55 ? Math.min(1, best.u) : null;
}
/** Seratus lampu kedua di bibir undakan, dua puluh lima tiap baris. */
export const LAMPU_BIBIR = BARIS.flatMap((d) => Array.from({ length: 25 }, (_, i) => {
  const [s, u] = i < 13 ? [-1, (i + 0.5) / 13] : [1, (i - 12.5) / 12];
  const a = s * (LORONG / d + 0.03 + u * (BUKA - LORONG / d - 0.06));
  const [x, z] = diBukit(d + 0.135, a);
  const [bx, bz] = diBukit(d, a);
  return [x, hillY(bx, bz) + 0.03, z];
}));

const taruh = ([x, z], r = 0) => ({ x, z, r });
const kePanggung = ([x, z]) => Math.atan2(PANGGUNG.x - x, PANGGUNG.z - z);
const M = [diPanggung(-1.62, 1.95), diPanggung(1.78, 1.5), [-18.25, 31.15]];
/** Tiga menara lampu; sakelarnya di kaki menara. */
export const MENARA = M.map((p, i) => ({ ...taruh(p, kePanggung(p)), warna: ['#ff6f9f', '#5fb4ff', '#ffc24a'][i] }));
export const GAPURA = taruh([-21.05, 26.95], 0.5);
export const GERAI = taruh([-17.6, 27.15], 0.6);

const LAPANG = [
  [...diPanggung(0, 1.5), 1.15],
  [...diPanggung(-0.9, 1.6), 0.9],
  [...diPanggung(0.9, 1.6), 0.9],
  [...diBukit(2.6), 0.6],
];
/** Lapangan penonton yang rumputnya terinjak. */
export const diLapang = (x, z, pad = 0) => LAPANG.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + pad);
export const diUndakan = (x, z, pad = 0) => {
  const dx = x - BUKIT.x;
  const dz = z - BUKIT.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.72 + pad) return true;
  const a = Math.atan2(Math.sin(Math.atan2(dx, dz) - HADAP), Math.cos(Math.atan2(dx, dz) - HADAP));
  return d < 2.3 + pad && Math.abs(a) * d < BUKA * d + pad;
};
export const tanjakanDist = (x, z) => Math.min(...ruas(TANJAKAN).map((r) => {
  const l = panjang(r);
  const t = Math.min(1, Math.max(0, ((x - r[0]) * (r[2] - r[0]) + (z - r[1]) * (r[3] - r[1])) / (l * l)));
  return Math.hypot(x - r[0] - (r[2] - r[0]) * t, z - r[1] - (r[3] - r[1]) * t);
}));
/** Benda panggung yang tidak boleh ditumbuhi. */
export const dekatPanggung = (x, z, pad = 0) => {
  if (Math.hypot(x - I.x, z - I.z) > 9) return false;
  return diLapang(x, z, pad) || diUndakan(x, z, pad) || tanjakanDist(x, z) < 0.36 + pad || Math.hypot(PANGGUNG.x - x, PANGGUNG.z - z) < 1.75 + pad || [...MENARA, GAPURA, GERAI].some((o) => Math.hypot(o.x - x, o.z - z) < 0.6 + pad);
};
