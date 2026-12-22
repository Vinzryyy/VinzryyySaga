/**
 * The Malam Lentera notice on Pohon untuk Eli (/26) while the event runs:
 * what a watering does now, how far the fifteen lanterns have come, the
 * visitor's latest lantern, and the way to /malam-lentera.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { LENTERA_FRAME } from '../../data/malamLentera';
import { LENTERA, fmtLantern, lenteraDates, litCount } from '../../lib/malamLentera';
import { LanternIcon } from './LenteraArt';

const DATES = lenteraDates();

const LenteraTreeBanner = ({ states, litUp, myLatest }) => {
  const lit = litCount(states);
  return (
    <div className="mt-6 max-w-md rounded-2xl bg-[#141A3A] p-4 sm:p-5 text-[color:var(--retro-cream)] shadow-[0_18px_40px_-24px_rgba(11,16,48,0.9)]">
      <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.24em] text-[#E8C77A]">
        <LanternIcon className="text-base shrink-0" />
        Malam Lentera · {LENTERA_FRAME}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-[color:var(--retro-cream)]/85">
        {litUp
          ? `Angka 15-nya sudah menyala: JKT48 genap 15 tahun. Sampai ${DATES.lastDay}, setiap siraman masih menyalakan satu lentera.`
          : `Sampai ${DATES.lastDay}, setiap siraman menyalakan satu lentera. Setiap ${fmtLantern(LENTERA.step)} lentera, satu lentera besar menyala dan membuka satu momen perjalanan Eli.`}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex gap-[3px]" aria-hidden="true">
          {states.map((s) => (
            <span
              key={s.number}
              className={`h-1.5 w-1.5 rounded-full ${
                s.lit ? 'bg-[#FFD27A] shadow-[0_0_6px_#FFC861]' : s.waiting ? 'ring-1 ring-[#E2A54A]' : 'bg-white/20'
              }`}
            />
          ))}
        </span>
        <span className="text-xs font-bold text-[color:var(--retro-cream)]/80">
          {lit} dari {states.length} lentera besar menyala
        </span>
      </div>
      {myLatest != null && (
        <p className="mt-2 text-xs text-[color:var(--retro-cream)]/70">Lentera terakhirmu: ke-{fmtLantern(myLatest)}</p>
      )}
      <Link
        to="/malam-lentera"
        className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#FFD27A] hover:text-[#FFE3A3]"
      >
        {myLatest != null ? 'Lihat lentera & kartumu' : 'Lihat kelima belas lenteranya'}
        <i className="ri-arrow-right-line" aria-hidden="true" />
      </Link>
    </div>
  );
};

export default LenteraTreeBanner;
