/**
 * Pohon peneduh dan rumput halus di Pulau Langit Biru dan Pulau Mimpi
 * (Tunas dan Sorot punya sendiri di PulauTunas.jsx). Data letak saja.
 */
import { makeRng } from '../../kit/rng';
import { pohonLangit, pohonMimpi } from '../PetaIsland';
import { ISLANDS, linimasaGroundY, linimasaSdf } from './layout';
import { LANTAI_MIMPI } from './jejakMimpi';
import { TARI_MIMPI, bolehTanam } from './letakTaman';

const POHON = { langit: pohonLangit, mimpi: pohonMimpi };
export const R_HALUS = 7.4;

export function tamanHalus(id, lite) {
  const I = ISLANDS.find((o) => o.id === id);
  const rnd = makeRng(4100 + I.seed);
  const PohonHijau = POHON[id](lite).map(([x, z, y]) => [x, y, z, rnd() * 6.283, 0.78 + rnd() * 0.3]);
  const Rumput = [];
  const jumlah = lite ? 1500 : 7000;
  for (let i = 0; i < jumlah * 5 && Rumput.length < jumlah; i++) {
    const a = rnd() * 6.283;
    const q = Math.sqrt(rnd()) * R_HALUS;
    const x = I.x + Math.cos(a) * q;
    const z = I.z + Math.sin(a) * q;
    // Bergerombol, dengan sela tanah di antaranya.
    const rapat = 0.5 + 0.5 * Math.sin(x * 1.9 + Math.sin(z * 1.3) * 2) * Math.cos(z * 2.1);
    if (rnd() > 0.35 + 0.65 * rapat || linimasaSdf(x, z) > -0.1 || !bolehTanam(x, z, -0.08)) continue;
    if (id === 'mimpi' && (Math.hypot(x - LANTAI_MIMPI.x, z - LANTAI_MIMPI.z) < 1.1 || Math.hypot(x - TARI_MIMPI.x, z - TARI_MIMPI.z) < 0.75)) continue;
    Rumput.push([x, linimasaGroundY(x, z) ?? 0, z, rnd() * 6.283, 0.6 + rnd() * 0.75, 1.0 + rnd() * 0.5]);
  }
  return { PohonHijau, Rumput };
}
