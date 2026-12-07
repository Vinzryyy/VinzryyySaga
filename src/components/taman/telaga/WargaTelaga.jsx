/**
 * Warga Telaga Harapan (r3): penjaga telaga di bangku (pagi WIB) atau
 * termosnya yang tertinggal, dan petani aprikot di jalan seberang.
 * Kalimat di kalimatTelaga.js.
 */
import { useCallback, useEffect, useState } from 'react';
import WargaBicara from '../kit/WargaBicara';
import { computeWibTime } from '../r4/utils';
import { BENCH, PETANI, POND_C, groundY } from './layout';
import { penjagaHadir, penjagaTelagaLines, petaniLines, termosLines } from './kalimatTelaga';

const PENJAGA_SPEC = {
  body: 'elder',
  outfit: 'tunic',
  top: '#7d8a6a',
  bottom: '#4f5a48',
  collar: '#e8e0cc',
  obi: '#5a4a32',
  gear: ['caping'],
  skin: '#c8a888',
  hair: '#d8d4cc',
  hairStyle: 'cropped',
  shoes: '#4a3a2a',
};
const PETANI_SPEC = {
  body: 'medium',
  outfit: 'tunic',
  top: '#a8784a',
  bottom: '#5a4a3a',
  obi: '#5a3a2a',
  collar: '#e6d6b4',
  gear: ['caping', 'basket'],
  fruit: '#f0902c',
  skin: '#c8a888',
  hair: '#2a1f1a',
  hairStyle: 'cropped',
  shoes: '#3a2a20',
};

// Titik lokal bangku (depan = +z lokal, menghadap kolam) → dunia.
const onBench = (lx, lz = 0) => {
  const c = Math.cos(BENCH.rot);
  const s = Math.sin(BENCH.rot);
  return [BENCH.x + lx * c + lz * s, BENCH.z - lx * s + lz * c];
};
const SEAT_AT = onBench(-0.3, 0.02);
const TERMOS_AT = onBench(0.6, 0.06);
const POND = [POND_C.x, POND_C.z];
// Dudukan bangku Blender (telaga bench: 0,32 × 1,45).
const SEAT_H = 0.464;

// Dev: ?jam=8 meniru jam WIB.
const wibHour = () => {
  if (import.meta.env.DEV && window.location.search.includes('jam=')) {
    const j = Number(new URLSearchParams(window.location.search).get('jam'));
    if (Number.isInteger(j) && j >= 0 && j < 24) return j;
  }
  return computeWibTime().hours;
};

export default function WargaTelaga({ pads }) {
  const [hadir, setHadir] = useState(() => penjagaHadir(wibHour()));
  useEffect(() => {
    const id = setInterval(() => setHadir(penjagaHadir(wibHour())), 60000);
    return () => clearInterval(id);
  }, []);
  const penjaga = useCallback(() => penjagaTelagaLines(pads), [pads]);
  return (
    <>
      {hadir ? (
        <WargaBicara
          name="Penjaga telaga"
          spec={PENJAGA_SPEC}
          at={SEAT_AT}
          face={POND}
          base={groundY(...SEAT_AT)}
          height={1.55}
          idle="sit"
          seat={SEAT_H}
          bubble={0}
          lines={penjaga}
        />
      ) : (
        <WargaBicara
          name="Termos"
          at={TERMOS_AT}
          face={POND}
          base={groundY(...TERMOS_AT) + SEAT_H}
          height={0.4}
          radius={0.22}
          bubble={0}
          lines={termosLines}
        />
      )}
      <WargaBicara
        name="Petani aprikot"
        spec={PETANI_SPEC}
        at={[PETANI.x, PETANI.z]}
        face={POND}
        base={groundY(PETANI.x, PETANI.z)}
        height={1.62}
        idle="behind"
        bubble={0}
        lines={petaniLines}
      />
    </>
  );
}
