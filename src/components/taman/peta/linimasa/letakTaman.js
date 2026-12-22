/**
 * Taman di empat pulau bab, mengikuti rasa ceritanya: Tunas (pohon muda),
 * Sorot (lightstick menghadap panggung), Langit Biru (pohon ungu), Mimpi
 * (bunga dan selendang yang sama dengan Pulau Bandung). Data letak saja;
 * gambarnya di TamanPulau.jsx, modelnya dari pulau-bandung-alam.
 */
import { makeRng } from '../../kit/rng';
import {
  ISLANDS,
  LANDMARKS,
  LINIMASA,
  LINIMASA_LANDMARKS,
  STATIONS,
  STATION_SPEC,
  SUN,
  TERRACE,
  hillY,
  linimasaSdf,
  railDist,
  stationToWorld,
  stationUnder,
} from './layout';
import { PAPAN_NAMA } from './namaStasiun';

const on = (id) => (o) => o.island === id;
const front = (o, d) => ({ x: o.x + Math.sin(o.rotY) * d, z: o.z + Math.cos(o.rotY) * d });

// ------------------------------------------------------------ selendang Mimpi

/** Selendang kedua: di padang terbuka Pulau Mimpi, terlihat dari kereta di Terminal Senja. */
export const TARI_MIMPI = (() => {
  const S = STATIONS.find((s) => s.id === 'senja');
  const marks = [...LINIMASA.moments, ...LANDMARKS, ...PAPAN_NAMA];
  let best = null;
  for (let lx = -4; lx <= 4; lx += 0.1) {
    for (let lz = -6; lz <= -1.6; lz += 0.1) {
      const { x, z } = stationToWorld(S, lx, lz);
      if (linimasaSdf(x, z) > -1 || railDist(x, z) < 1.9 || stationUnder(x, z, 1)) continue;
      if (Math.hypot(x - TERRACE.x, z - TERRACE.z) < TERRACE.r + 0.95) continue;
      if (marks.some((m) => Math.hypot(m.x - x, m.z - z) < 1.3)) continue;
      const r = Math.abs(lx) + Math.abs(lz) * 0.5; // sedekat mungkin dengan jendela
      if (!best || r < best.r) best = { x, z, r };
    }
  }
  return best;
})();

// ------------------------------------------------------------ jalan setapak

const BLOCK = [
  ...LINIMASA.moments.map((m) => [m.x, m.z, 0.42]),
  ...PAPAN_NAMA.map((p) => [p.x, p.z, 0.42]),
  ...LANDMARKS.map((l) => [l.x, l.z, l.r * 0.85]),
  ...(TARI_MIMPI ? [[TARI_MIMPI.x, TARI_MIMPI.z, 1]] : []),
];

function clear(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08);
  for (let i = 0; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n;
    const z = a.z + ((b.z - a.z) * i) / n;
    if (linimasaSdf(x, z) > -0.35 || railDist(x, z) < 0.95 || stationUnder(x, z)) return false;
    if (BLOCK.some(([bx, bz, r]) => Math.hypot(bx - x, bz - z) < r)) return false;
  }
  return true;
}

/** Ruas jalan [ax, az, bx, bz] dari tangga stasiun ke tiap tempat di sisi yang sama. */
export const SETAPAK = ISLANDS.flatMap((I) => {
  const nodes = STATIONS.filter(on(I.id)).map((S) => {
    const back = Math.min(...S.feet.map((f) => f[2]));
    return stationToWorld(S, STATION_SPEC[S.id].exit ?? 0, back - 0.12);
  });
  const goal = [
    ...LINIMASA.moments.filter(on(I.id)).map((m) => front(m, 0.55)),
    ...PAPAN_NAMA.filter(on(I.id)).map((p) => front(p, 0.55)),
    ...LANDMARKS.filter(on(I.id)).map((l) => front(l, l.r * 0.95)),
  ].filter((p) => Number.isFinite(p.x));
  const out = [];
  for (;;) {
    let best = null;
    for (const g of goal) {
      for (const n of nodes) {
        const d = Math.hypot(g.x - n.x, g.z - n.z);
        if ((!best || d < best.d) && clear(n, g)) best = { d, g, n };
      }
    }
    if (!best) return out;
    out.push([best.n.x, best.n.z, best.g.x, best.g.z]);
    nodes.push(best.g);
    goal.splice(goal.indexOf(best.g), 1);
  }
});

export function setapakDist(x, z) {
  let best = Infinity;
  for (const [ax, az, bx, bz] of SETAPAK) {
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

// ------------------------------------------------------------ tanaman

const AVOID = [
  ...LINIMASA.moments.map((m) => [m.x, m.z, 0.4]),
  ...PAPAN_NAMA.map((p) => [p.x, p.z, 0.4]),
  ...LANDMARKS.map((l) => [l.x, l.z, l.r]),
  ...LINIMASA_LANDMARKS.filter((l) => l.id.startsWith('kisah') || l.id === 'lentera-harapan').map((l) => [l.x, l.z, 0.5]),
  [TERRACE.x, TERRACE.z, TERRACE.r],
];

/** Boleh ditanami? `pad` = jarak bebas dari tepi benda yang sudah ada. */
export function bolehTanam(x, z, pad) {
  if (linimasaSdf(x, z) > -0.28 || railDist(x, z) < 0.92 + pad || stationUnder(x, z, 0.1 + pad)) return false;
  if (setapakDist(x, z) < 0.3 + pad * 0.6) return false;
  // Ruang baca di depan papan tetap kosong.
  for (const P of [...LINIMASA.moments, ...PAPAN_NAMA]) {
    const f = front(P, 0.6);
    if (Number.isFinite(f.x) && Math.hypot(f.x - x, f.z - z) < 0.45 + pad) return false;
  }
  return !AVOID.some(([ax, az, r]) => Math.hypot(ax - x, az - z) < r + pad);
}

const ALL = ['BungaR', 'BungaY', 'BungaW', 'BungaV'];
export const TEMA = {
  tunas: { pohon: [['PinusA', 0.42, 7], ['PohonMerah', 0.5, 2]], bunga: ['BungaW', 'BungaY', 'BungaW'], semak: 16, kelopak: ['#fff6e0', '#ffe08a'] },
  sorot: { pohon: [['PohonMerah', 0.85, 3], ['PinusB', 0.85, 3]], bunga: ['BungaR', 'BungaY'], semak: 18, kelopak: ['#ff9ec0', '#ffd27a'] },
  langit: { pohon: [['PohonUngu', 0.95, 6], ['PinusB', 0.8, 2]], bunga: ['BungaV', 'BungaW', 'BungaV'], semak: 16, kelopak: ['#b07ae0', '#e2c4ff'] },
  mimpi: { pohon: [['PohonMerah', 1, 5], ['PohonUngu', 0.9, 2]], bunga: ALL, semak: 24, kelopak: ['#db4d73', '#6b2ea8'] },
};

/** { NamaModel: [[x, y, z, rotY, skala], ...] } di koordinat dunia. */
export function tamanPulau(id, lite = false) {
  const I = ISLANDS.find((o) => o.id === id);
  const T = TEMA[id];
  const rnd = makeRng(900 + I.seed * 37);
  const out = {};
  const add = (n, x, z, s, dy = -0.01) => (out[n] ??= []).push([x, hillY(x, z) + dy, z, rnd() * 6.283, s]);
  const pick = () => {
    const a = rnd() * 6.283;
    const r = Math.sqrt(rnd()) * I.r * 1.15;
    return [I.x + Math.cos(a) * r, I.z + Math.sin(a) * r];
  };
  const seen = [];

  // Pohon: di pinggir pulau, tidak menutup senja dari teras.
  for (const [n, s, count] of T.pohon) {
    for (let k = 0, tries = 0; k < count && tries < 3000; tries++) {
      const [x, z] = pick();
      const size = s * (0.85 + rnd() * 0.3);
      if (linimasaSdf(x, z) < -2.1 || linimasaSdf(x, z) > -0.45 || !bolehTanam(x, z, 0.35 + size * 0.55)) continue;
      if (seen.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.9 + size * 0.5)) continue;
      if (TARI_MIMPI && Math.hypot(TARI_MIMPI.x - x, TARI_MIMPI.z - z) < 2.2) continue;
      const tx = x - TERRACE.x;
      const tz = z - TERRACE.z;
      if (id === 'mimpi' && (tx * SUN.x + tz * SUN.z) / Math.hypot(tx, tz) > 0.35) continue;
      seen.push([x, z]);
      add(n, x, z, size, -0.03);
      k++;
      // Bunga di kaki pohon.
      for (let i = 0; i < (lite ? 3 : 7); i++) {
        const a = rnd() * 6.283;
        const bx = x + Math.cos(a) * (0.3 + rnd() * 0.3);
        const bz = z + Math.sin(a) * (0.3 + rnd() * 0.3);
        if (bolehTanam(bx, bz, 0.05)) add(T.bunga[i % T.bunga.length], bx, bz, 0.85 + rnd() * 0.3);
      }
    }
  }
  const scatter = (count, pad, fn) => {
    for (let k = 0, tries = 0; k < count && tries < count * 30; tries++) {
      const [x, z] = pick();
      if (!bolehTanam(x, z, pad) || (id === 'mimpi' && Math.hypot(TARI_MIMPI.x - x, TARI_MIMPI.z - z) < 1.7)) continue;
      fn(x, z, k++);
    }
  };
  scatter(T.semak, 0.25, (x, z, k) => add(k % 3 ? 'Semak' : 'BatuA', x, z, 0.6 + rnd() * 0.5, -0.03));
  // Bunga bergerombol, bukan tersebar rata.
  scatter(lite ? 9 : 20, 0.15, (x, z, k) => {
    for (let i = 0; i < (lite ? 4 : 9); i++) {
      const a = rnd() * 6.283;
      const r = 0.42 * Math.sqrt(rnd());
      const bx = x + Math.cos(a) * r;
      const bz = z + Math.sin(a) * r;
      if (bolehTanam(bx, bz, 0.03)) add(T.bunga[k % T.bunga.length], bx, bz, 0.8 + rnd() * 0.35);
    }
  });
  // Pinggir jalan setapak.
  for (const [ax, az, bx, bz] of SETAPAK) {
    if (Math.hypot(ax - I.x, az - I.z) > I.r * 1.2) continue;
    const l = Math.hypot(bx - ax, bz - az);
    for (let d = 0.2; d < l; d += lite ? 0.5 : 0.24) {
      for (const side of [-1, 1]) {
        const o = side * (0.36 + rnd() * 0.08);
        const x = ax + ((bx - ax) * d) / l - ((bz - az) / l) * o;
        const z = az + ((bz - az) * d) / l + ((bx - ax) / l) * o;
        if (rnd() < 0.8 && bolehTanam(x, z, 0)) add(T.bunga[Math.floor(rnd() * T.bunga.length)], x, z, 0.65 + rnd() * 0.25);
      }
    }
  }
  // Lingkaran bunga panggung tari Bandung, di sekeliling selendang Mimpi.
  if (id === 'mimpi') {
    ALL.forEach((n, q) => {
      const N = lite ? 16 : 26 + q * 4;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 6.283;
        const x = TARI_MIMPI.x + Math.cos(a) * (0.78 + q * 0.13);
        const z = TARI_MIMPI.z + Math.sin(a) * (0.78 + q * 0.13);
        if (bolehTanam(x, z, 0)) add(n, x, z, 0.9 + rnd() * 0.25);
      }
    });
  }
  return out;
}

// ------------------------------------------------------------ lightstick Sorot

/** Barisan [x, y, z, arah ke panggung, fase, warna 0..1] di depan panggung. */
export function lightstickSorot(lite = false) {
  const S = LANDMARKS.find((l) => l.id === 'panggung');
  const rnd = makeRng(4848);
  const out = [];
  for (let row = 0; row < 5; row++) {
    const r = S.r + 0.4 + row * 0.26;
    const step = (lite ? 0.34 : 0.2) / r;
    for (let a = -1.25 + (row % 2) * step * 0.5; a <= 1.25; a += step) {
      const x = S.x + Math.sin(S.rotY + a) * r + (rnd() - 0.5) * 0.05;
      const z = S.z + Math.cos(S.rotY + a) * r + (rnd() - 0.5) * 0.05;
      if (Math.abs(a) * r < 0.36 || !bolehTanam(x, z, 0)) continue; // lorong tengah
      out.push([x, hillY(x, z), z, S.rotY + a, rnd() * 6.283, rnd()]);
    }
  }
  return out;
}
