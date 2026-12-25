/**
 * OmikujiInvite — the home page's one daily invitation: "Ambil Omikuji hari
 * ini". Before today's slip is opened it invites; afterwards it shows that
 * slip's rank and Arme's line, so it never asks for something already done.
 * During a dated edition (data/omikuji EDITIONS) it says so. Around New Year
 * the paper for 2027 comes first, until this visitor has opened it.
 *
 * Home loads this lazily: lib/omikuji brings the slip texts and the
 * Petikan pool with it. Home.jsx holds its place meanwhile.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OmikujiBox from '../omikuji/OmikujiBox';
import { SLIPS } from '../../data/omikuji';
import { editionFor, tierOfNo, todayState } from '../../lib/omikuji';
import { YEAR, YEAR_PATH } from '../../data/omikujiTahun';
import { yearInvites } from '../../lib/omikujiTahun';
import sprig from '../../assets/omikuji/ranting-mekar.webp';

/** Today's state, read again when the visitor comes back to the tab (new WIB day, slip opened elsewhere). */
const useOmikujiToday = () => {
  const read = () => ({ ...todayState(), year: yearInvites() });
  const [state, setState] = useState(read);
  useEffect(() => {
    const refresh = () => setState(read());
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
  const { date, live, no, year } = useOmikujiToday();
  if (!live) return null;
  const edition = editionFor(date);
  const tier = no ? tierOfNo(no) : null;
  const arme = tier && SLIPS.find((s) => s.no === no)?.arme;
  let words = {
    label: `Omikuji Lembayung${edition ? `, ${edition.name}` : ''}`,
    title: 'Ambil Omikuji hari ini',
    text: edition ? edition.greeting : 'Buka lacimu: ada kertas dari Arme dan foto Eli.',
    cta: 'Ambil kertas',
  };
  if (tier) {
    words = {
      ...words,
      title: <>Kertasmu hari ini: <span lang="ja" className="whitespace-nowrap">{tier.kanji}</span></>,
      text: `Kata Arme: “${arme}”`,
      cta: 'Lihat kertasmu',
    };
  }
  if (year) {
    words = {
      label: 'Omikuji Lembayung',
      title: `Cek keberuntunganmu di ${YEAR}`,
      text: 'Kocok kotaknya, lalu lihat bulan terbaikmu dan satu foto Eli.',
      cta: 'Cek sekarang',
    };
  }

  return (
    <section aria-labelledby="omikuji-invite-title" className="px-5 sm:px-6 md:px-12 lg:px-20 pt-8">
      <Link
        to={year ? YEAR_PATH : '/mini-games/omikuji'}
        className="group max-w-7xl mx-auto flex items-center gap-4 sm:gap-7 rounded-3xl bg-gradient-to-br from-[#24152f] via-[#5e2a4c] to-[#a8503f] px-5 py-5 sm:px-8 sm:py-6 min-h-[13.5rem] sm:min-h-[11rem] text-[#fdf6e3] transition-shadow hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[color:var(--retro-burgundy)]"
      >
        {year ? (
          // its paper, with the branch standing up (the picture lies on its side)
          <span className="relative h-36 w-[4.75rem] sm:h-44 sm:w-[5.75rem] -my-1 sm:-my-4 shrink-0 rotate-[-5deg] rounded-[2px] bg-[#f6ecd3] shadow-lg motion-safe:transition-transform motion-safe:group-hover:-rotate-[10deg]" aria-hidden="true">
            <span className="absolute inset-1 border-2 border-[#a82f20]" />
            <img src={sprig} alt="" width="480" height="240" decoding="async" className="absolute left-1/2 top-1/2 w-[8.1rem] sm:w-[9.9rem] max-w-none -translate-x-1/2 -translate-y-1/2 -rotate-90" />
          </span>
        ) : (
          <OmikujiBox className="h-32 sm:h-40 -my-2 sm:-my-4 -ml-1 w-auto shrink-0 drop-shadow-lg motion-safe:transition-transform motion-safe:group-hover:-rotate-6" />
        )}
        <div className="min-w-0 flex-1 flex flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-8">
          <div>
            <p className="text-[11px] font-bold text-[#f0c869]">{words.label}</p>
            <h2 id="omikuji-invite-title" className="mt-1 font-header text-xl sm:text-3xl font-black tracking-tight leading-tight">
              {words.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#fdf6e3]/85">{words.text}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#fdf6e3] px-5 py-2.5 text-xs font-bold text-[#7c2d34]">
            {words.cta}
            <i className="ri-arrow-right-line motion-safe:transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </section>
  );
};

export default OmikujiInvite;
