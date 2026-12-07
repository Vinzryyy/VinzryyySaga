/**
 * Warga Menara Jam (r4 pulih): mantan penjaga menara di depan yagura
 * berlonceng, dan pemilik payung yang duduk di bangku hanya sore hari
 * (WIB). Di luar jam itu, payung yang tertinggal bisa diklik. Kalimat di
 * kalimatMenara.js.
 */
import { useCallback, useEffect, useState } from 'react';
import WargaBicara from '../kit/WargaBicara';
import { computeWibTime, wibTodayIso } from '../r4/utils';
import { BENCH, PENJAGA, standY } from './layout';
import { payungHadir, payungLines, payungSendiriLines, penjagaLines } from './kalimatMenara';

const PENJAGA_SPEC = {
  body: 'elder',
  outfit: 'robe',
  top: '#5a4a3a',
  accent: '#e8dcc8',
  obi: '#2e2620',
  collar: '#f2ece0',
  skin: '#d8b89a',
  hair: '#d8d0c8',
  hairStyle: 'cropped',
  feet: 'geta',
  socks: '#f5f1e8',
};
const PEMILIK_PAYUNG = {
  body: 'medium',
  outfit: 'robe',
  top: '#c86a5a',
  pattern: 'flowers',
  accent: '#f4e2c4',
  obi: '#3a4a6a',
  collar: '#f2ece0',
  skin: '#e8c8a8',
  hair: '#2a1f1a',
  hairStyle: 'bun',
  hairPin: '#f4d870',
  feet: 'geta',
  socks: '#f5f1e8',
};

const PENJAGA_AT = [PENJAGA.x, PENJAGA.z];
// Titik di bangku (lokal: kiri dudukan; payung di x 0,9) → dunia.
const onBench = (lx, lz = 0) => {
  const c = Math.cos(BENCH.yaw);
  const s = Math.sin(BENCH.yaw);
  return [BENCH.x + lx * c + lz * s, BENCH.z - lx * s + lz * c];
};
const SEAT_AT = onBench(-0.35, 0.04);
// Ia menonton dial hitung mundur di yagura kiri.
const TOWER_DIAL_X = -2.2;
const UMBRELLA_AT = onBench(0.9, 0.12);
// Arah pandang bangku (lokal +z) = ke menara.
const benchFace = (at) => [at[0] + Math.sin(BENCH.yaw) * 5, at[1] + Math.cos(BENCH.yaw) * 5];

// Dev: ?jam=16 meniru jam WIB untuk mengecek jadwal warga.
const wibHour = () => {
  if (import.meta.env.DEV) {
    const j = Number(new URLSearchParams(window.location.search).get('jam'));
    if (Number.isInteger(j) && j >= 0 && j < 24 && window.location.search.includes('jam=')) return j;
  }
  return computeWibTime().hours;
};

export default function WargaMenara() {
  const [hadir, setHadir] = useState(() => payungHadir(wibHour()));
  useEffect(() => {
    const id = setInterval(() => setHadir(payungHadir(wibHour())), 60000);
    return () => clearInterval(id);
  }, []);
  const penjaga = useCallback(() => penjagaLines(wibTodayIso()), []);
  const payung = useCallback(() => payungLines(wibTodayIso()), []);
  return (
    <>
      <WargaBicara
        name="Mantan penjaga menara"
        spec={PENJAGA_SPEC}
        at={PENJAGA_AT}
        face={[0, 14]}
        base={standY(...PENJAGA_AT)}
        height={1.58}
        idle="behind"
        bubble={0}
        lines={penjaga}
      />
      {hadir ? (
        <WargaBicara
          name="Pemilik payung"
          spec={PEMILIK_PAYUNG}
          at={SEAT_AT}
          face={[TOWER_DIAL_X, 0]}
          base={standY(...SEAT_AT)}
          height={1.55}
          idle="sit"
          seat={0.46}
          bubble={0}
          lines={payung}
        />
      ) : (
        <WargaBicara
          name="Payung kertas"
          at={UMBRELLA_AT}
          face={benchFace(UMBRELLA_AT)}
          base={standY(...UMBRELLA_AT) + 0.3}
          height={0.9}
          radius={0.3}
          bubble={0}
          lines={payungSendiriLines}
        />
      )}
    </>
  );
}
