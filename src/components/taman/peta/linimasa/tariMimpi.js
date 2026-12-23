/** Letak selendang kedua. Terpisah dari letakTaman.js karena daftarWargaPulau.js juga memakainya. */
import { LANDMARKS, LINIMASA, STATIONS, TERRACE, linimasaSdf, railDist, stationToWorld, stationUnder } from './layout';
import { PAPAN_NAMA } from './namaStasiun';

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
