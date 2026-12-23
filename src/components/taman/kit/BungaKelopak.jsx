/** Bunga lima kelopak (SVG): kelopak yang belum ketemu tinggal garisnya. */
import React from 'react';
import { RUANG_KELOPAK } from './kelopakRuang';

const BULAT = 'M50 46C36 38 33 17 44 9l6 6 6-6c11 8 8 29-6 37Z';
const RUNCING = 'M50 46C36 36 38 18 50 5c12 13 14 31 0 41Z';

export default function BungaKelopak({ ruang, ada, garis = '#fff', className = '' }) {
  const R = RUANG_KELOPAK[ruang];
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      {R.isi.map((k, i) => (
        <path
          key={k.id}
          d={R.runcing ? RUNCING : BULAT}
          transform={`rotate(${i * 72} 50 50)`}
          fill={ada.has(`${ruang}:${k.id}`) ? R.warna : 'transparent'}
          stroke={garis}
          strokeOpacity={ada.has(`${ruang}:${k.id}`) ? 0.9 : 0.6}
          strokeWidth="2.5"
          style={{ transition: 'fill 600ms ease-out' }}
        />
      ))}
      <circle cx="50" cy="50" r="6.5" fill="#fff0c0" />
    </svg>
  );
}
