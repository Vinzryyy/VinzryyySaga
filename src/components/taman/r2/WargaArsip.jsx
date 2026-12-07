/**
 * Warga Arsip Ingatan (r2): penjaga buku di dekat meja baca, dan (saat
 * pulih) seorang pembaca yang menumpang duduk di kursi sayap. Kalimat di
 * kalimatArsip.js.
 */
import { useCallback } from 'react';
import WargaBicara from '../kit/WargaBicara';
import { pembacaLines, penjagaBukuLines } from './kalimatArsip';

const PENJAGA_BUKU = {
  body: 'tall',
  outfit: 'robe',
  top: '#6a5a8a',
  pattern: 'dots',
  accent: '#8e80ad',
  obi: '#e8d8b0',
  collar: '#f4ecd8',
  gear: ['book', 'glasses'],
  book: '#7a3b3b',
  skin: '#e8c8a8',
  hair: '#3a2a1e',
  hairStyle: 'bun',
  hairPin: '#d9a03a',
  feet: 'geta',
  socks: '#f5f1e8',
};
const PEMBACA = {
  body: 'medium',
  outfit: 'shirt',
  top: '#c8b48a',
  bottom: '#4a3e36',
  gear: ['book', 'scarf'],
  book: '#3a5a4a',
  scarf: '#9a3a3a',
  skin: '#d8b89a',
  hair: '#4a3020',
  hairStyle: 'short',
  shoes: '#3a2a20',
};
// Kursi sayap: [6, 0, -6,5], putar -0,7, skala 0,78 → dudukan ±0,41 m.
const KURSI = { x: 6, z: -6.5, rot: -0.7 };
const KURSI_FACE = [KURSI.x + Math.sin(KURSI.rot) * 4, KURSI.z + Math.cos(KURSI.rot) * 4];

export default function WargaArsip({ books, readIds, restored }) {
  const penjaga = useCallback(() => penjagaBukuLines({ books, readIds, restored }), [books, readIds, restored]);
  const pembaca = useCallback(() => pembacaLines(), []);
  return (
    <>
      <WargaBicara
        name="Penjaga buku"
        spec={PENJAGA_BUKU}
        at={[2.3, 1.9]}
        face={[0, 0]}
        height={1.66}
        idle="read"
        bubble={0}
        lines={penjaga}
      />
      {restored && (
        <WargaBicara
          name="Pembaca"
          spec={PEMBACA}
          at={[KURSI.x, KURSI.z]}
          face={KURSI_FACE}
          height={1.4}
          idle="sitread"
          seat={0.41}
          bubble={0}
          lines={pembaca}
        />
      )}
    </>
  );
}
