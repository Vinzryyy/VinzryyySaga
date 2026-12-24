/**
 * OmikujiInvite — the home page's one daily invitation: "Ambil Omikuji hari
 * ini". Before today's slip is opened it invites; afterwards it shows that
 * slip's rank and Arme's line, so it never asks for something already done.
 * During a dated edition (data/omikuji EDITIONS) it says so.
 *
 * Home loads this lazily: lib/omikuji brings the slip texts and the
 * Petikan pool with it. Home.jsx holds its place meanwhile.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OmikujiBox from '../omikuji/OmikujiBox';
import { SLIPS } from '../../data/omikuji';
import { editionFor, tierOfNo, todayState } from '../../lib/omikuji';

/** Today's state, read again when the visitor comes back to the tab (new WIB day, slip opened elsewhere). */
const useOmikujiToday = () => {
  const [state, setState] = useState(() => todayState());
  useEffect(() => {
    const refresh = () => setState(todayState());
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return state;
};

const OmikujiInvite = () => {
  const { date, live, no } = useOmikujiToday();
  if (!live) return null;
  const edition = editionFor(date);
  const tier = no ? tierOfNo(no) : null;
  const arme = tier && SLIPS.find((s) => s.no === no)?.arme;

  return (
    <section aria-labelledby="omikuji-invite-title" className="px-5 sm:px-6 md:px-12 lg:px-20 pt-8">
      <Link
        to="/mini-games/omikuji"
        className="group max-w-7xl mx-auto flex items-center gap-4 sm:gap-7 rounded-3xl bg-gradient-to-br from-[#24152f] via-[#5e2a4c] to-[#a8503f] px-5 py-5 sm:px-8 sm:py-6 min-h-[13.5rem] sm:min-h-[11rem] text-[#fdf6e3] transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[color:var(--retro-burgundy)]"
      >
        <OmikujiBox className="h-32 sm:h-40 -my-2 sm:-my-4 -ml-1 w-auto shrink-0 drop-shadow-lg motion-safe:transition-transform motion-safe:group-hover:-rotate-6" />
        <div className="min-w-0 flex-1 flex flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-8">
          <div>
            <p className="text-[11px] font-bold text-[#f0c869]">
              Omikuji Lembayung{edition && `, ${edition.name}`}
            </p>
            <h2 id="omikuji-invite-title" className="mt-1 font-header text-xl sm:text-3xl font-black tracking-tight leading-tight">
              {tier ? <>Kertasmu hari ini: <span lang="ja" className="whitespace-nowrap">{tier.kanji}</span></> : 'Ambil Omikuji hari ini'}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#fdf6e3]/85">
              {tier ? <>Kata Arme: “{arme}”</> : edition ? edition.greeting : 'Buka lacimu: ada kertas dari Arme dan foto Eli.'}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#fdf6e3] px-5 py-2.5 text-xs font-bold text-[#7c2d34]">
            {tier ? 'Lihat kertasmu' : 'Ambil kertas'}
            <i className="ri-arrow-right-line motion-safe:transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </section>
  );
};

export default OmikujiInvite;
