/** Papan skor kecil selama tantangan pulau (linimasa/tantangan.js) berjalan. */
import React, { useSyncExternalStore } from 'react';
import { TANTANGAN, getPapan, rekorOf, subscribePapan } from '../linimasa/tantangan';

export default function PapanSkor({ isMobile }) {
  const P = useSyncExternalStore(subscribePapan, getPapan);
  if (!P) return null;
  const T = TANTANGAN[P.id];
  const rekor = rekorOf(P.id, P.tingkat);
  return (
    <div className={`pointer-events-none absolute right-4 z-20 rounded-2xl bg-[#1c1614]/75 px-4 py-2.5 text-[#fff6e8] shadow-lg backdrop-blur-sm ${isMobile ? 'top-[104px] w-[150px]' : 'top-[88px] w-[210px] md:right-6'}`}>
      <p className={`font-header leading-tight ${isMobile ? 'text-sm' : 'text-base'}`}>{T.nama}</p>
      <p className="text-[11px] text-white/75">
        {T.tingkat[P.tingkat]}
        {rekor !== null && `, rekor ${String(rekor).replace('.', ',')} ${T.satuan}`}
      </p>
      <p className={`mt-1 tabular-nums ${isMobile ? 'text-xs' : 'text-sm'}`}>{P.teks}</p>
      {P.sisa !== null && (
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-[#ffd48a]" style={{ width: `${P.sisa * 100}%` }} />
        </div>
      )}
    </div>
  );
}
