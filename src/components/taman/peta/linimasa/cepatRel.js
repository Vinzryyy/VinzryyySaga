/**
 * Kereta cepat Bandung ↔ Pulau Tunas: jalan darat kedua ke Bab I, supaya
 * tidak harus menyeberangi jembatan bambu. Relnya layang di atas laut, memutar
 * di belakang gunung. Modul murni: letak rel, kedua peron, dan batas
 * berdiri. Jadwal dan tumpangannya di cepat.js, gambarnya di KeretaCepat.jsx.
 */
import { BANDUNG, bandungToWorld } from './bandung';
import { PERON_CEPAT } from './selatan';

// ------------------------------------------------------------ peron

export const LANTAI_PERON = 0.5;
/** Ukuran peron di bingkainya: lx sejajar rel, lz menjauhi rel. */
export const PERON = { half: 3, z0: 0.56, z1: 1.9, tangga: 0.6 };
const CB = Math.cos(BANDUNG.rotY);
const SB = Math.sin(BANDUNG.rotY);
/**
 * (x, z) pusat di sumbu rel; (ux, uz) arah ke ujung rel; sisi = letak peron
 * (+1: kanan arah itu). tx = letak tangga, turun sejauh `run` sampai `dasar`.
 */
export const PERON_DI = {
  bandung: { id: 'bandung', nama: 'Bandung', ...bandungToWorld(PERON_CEPAT.x, PERON_CEPAT.z), ux: CB, uz: -SB, sisi: 1, tx: 2, run: 1.2, dasar: 0 },
  tunas: { id: 'tunas', nama: 'Pulau Tunas', x: 3.6, z: 35.2, ux: 0, uz: -1, sisi: -1, tx: 1.35, run: 1.85, dasar: 0.05 },
};
/** Titik (lx, lz) di bingkai peron S ke dunia. */
export const diPeronKe = (S, lx, lz) => ({ x: S.x + S.ux * lx - S.uz * lz * S.sisi, z: S.z + S.uz * lx + S.ux * lz * S.sisi });
function kePeron(S, x, z) {
  const dx = x - S.x;
  const dz = z - S.z;
  return [dx * S.ux + dz * S.uz, (-dx * S.uz + dz * S.ux) * S.sisi];
}

// ------------------------------------------------------------ rel

const CTRL = [
  diPeronKe(PERON_DI.bandung, 3.9, 0),
  diPeronKe(PERON_DI.bandung, 0, 0),
  diPeronKe(PERON_DI.bandung, -4.6, 0),
  bandungToWorld(-1.4, 18.1),
  { x: 14.9, z: 46.3 },
  { x: 10.0, z: 44.4 },
  { x: 5.7, z: 41.6 },
  { x: 3.8, z: 38.6 },
  { x: 3.6, z: 35.2 },
  { x: 3.6, z: 31.3 },
];
/** Titik rel berjarak ±0,2 dari ujung Bandung (s = 0) ke ujung Tunas. */
export const REL_CEPAT = (() => {
  const raw = [];
  const f = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < CTRL.length - 1; i++) {
    const [a, b, c, d] = [CTRL[Math.max(0, i - 1)], CTRL[i], CTRL[i + 1], CTRL[Math.min(CTRL.length - 1, i + 2)]];
    const n = Math.max(2, Math.ceil(Math.hypot(c.x - b.x, c.z - b.z) / 0.2));
    for (let k = 0; k < n; k++) raw.push({ x: f(a.x, b.x, c.x, d.x, k / n), z: f(a.z, b.z, c.z, d.z, k / n) });
  }
  raw.push(CTRL.at(-1));
  let s = 0;
  return raw.map((p, i) => {
    if (i) s += Math.hypot(p.x - raw[i - 1].x, p.z - raw[i - 1].z);
    return { x: p.x, z: p.z, s };
  });
})();
export const PANJANG_CEPAT = REL_CEPAT.at(-1).s;
/** Tempat dan arah (dx, dz satuan, ke Tunas) di rel pada jarak s. */
export function cepatAt(s) {
  const t = Math.min(PANJANG_CEPAT - 1e-4, Math.max(0, s));
  let lo = 0;
  let hi = REL_CEPAT.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (REL_CEPAT[m].s <= t) lo = m;
    else hi = m;
  }
  const [a, b] = [REL_CEPAT[lo], REL_CEPAT[hi]];
  const f = (t - a.s) / (b.s - a.s);
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l };
}
export function jarakRelCepat(x, z) {
  let d = Infinity;
  for (const p of REL_CEPAT) d = Math.min(d, Math.hypot(p.x - x, p.z - z));
  return d;
}
/** Titik berhenti: tengah rangkaian di tengah peron. */
export const HENTI = { bandung: 3.9, tunas: PANJANG_CEPAT - 3.9 };

// ------------------------------------------------------------ berjalan

let siap = false;
export const cepatReady = () => siap;
export const setCepatReady = (on) => {
  siap = !!on;
};
const dekatPeron = (S, x, z) => Math.abs(x - S.x) < 5 && Math.abs(z - S.z) < 5;

/** Tinggi lantai peron dan tangganya, atau null. */
export function cepatY(x, z) {
  if (!siap) return null;
  for (const S of [PERON_DI.bandung, PERON_DI.tunas]) {
    if (!dekatPeron(S, x, z)) continue;
    const [lx, lz] = kePeron(S, x, z);
    if (Math.abs(lx) <= PERON.half && lz >= PERON.z0 && lz <= PERON.z1) return LANTAI_PERON;
    if (Math.abs(lx - S.tx) <= PERON.tangga && lz > PERON.z1 && lz <= PERON.z1 + S.run) return LANTAI_PERON + (S.dasar - LANTAI_PERON) * ((lz - PERON.z1) / S.run);
  }
  return null;
}
/** true: di peron atau tangganya; false: di rel atau menabrak sisi peron; null: bukan urusan kereta cepat. */
export function cepatPijak(x, z) {
  if (!siap) return null;
  for (const S of [PERON_DI.bandung, PERON_DI.tunas]) {
    if (!dekatPeron(S, x, z)) continue;
    const [lx, lz] = kePeron(S, x, z);
    const ditangga = Math.abs(lx - S.tx) < PERON.tangga - 0.12;
    if (Math.abs(lx) < PERON.half - 0.12 && lz > PERON.z0 + 0.1 && lz < PERON.z1 - (ditangga ? -0.01 : 0.12)) return true;
    if (ditangga && lz >= PERON.z1 && lz <= PERON.z1 + S.run) return true;
    if (Math.abs(lx) < 4.3 && lz > -0.8 && lz < PERON.z1 + 0.12) return false;
    if (Math.abs(lx - S.tx) < PERON.tangga + 0.12 && lz >= PERON.z1 && lz < PERON.z1 + S.run - 0.2) return false;
    return null;
  }
  return null;
}
