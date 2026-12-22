/**
 * RoadToShow — the stages Eli has behind her: a track from her first theater
 * show to the latest, a mark at every 100th, and Arme walking at the end.
 * There is no target on it: Eli announced her graduation on 3 Dec 2026
 * (until then this was "Menuju 500 Show").
 *
 * The count is live (hooks/useTheaterTotal), so it grows after each show.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { useTheaterTotal } from '../../hooks/useTheaterTotal';

const ARME = '/Arme/ELI_1_a.webp';
const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const yearOf = (m) => m.date.slice(0, 4);

const RoadToShow = ({ events }) => {
  const { total, lastShow, milestones } = useTheaterTotal(events);
  if (!total) return null;

  return (
    <section
      aria-labelledby="road-to-show-title"
      className="mt-6 rounded-3xl border border-[color:var(--retro-burgundy)]/15 bg-gradient-to-br from-[#fdf6ee] to-white p-5 sm:p-6 md:p-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] inline-flex items-center gap-2">
            <i className="ri-mic-line text-sm" aria-hidden="true" /> Perjalanan panggung Eli
          </p>
          <h3 id="road-to-show-title" className="mt-2 font-header text-2xl sm:text-3xl font-black tracking-tighter leading-none text-[color:var(--retro-text-primary)]">
            <span className="tabular-nums">{total}</span> panggung sejak debut
          </h3>
        </div>
        {lastShow && (
          <p className="text-xs text-[color:var(--retro-text-muted)] sm:text-right">
            Terakhir: {lastShow.set_list || lastShow.title}, {dateFmt.format(new Date(lastShow.date))}
          </p>
        )}
      </div>

      {/* Track: Arme stands at the latest show. (The image has ~13% transparent
          space under her feet and more beside her; the negative margins set her
          on the bar, at its end.) */}
      <div className="relative mt-20 sm:mt-24">
        <img
          src={ARME}
          alt=""
          width="96"
          height="96"
          loading="lazy"
          className="absolute bottom-full -right-4 sm:-right-5 -mb-[8px] sm:-mb-[10px] h-20 w-20 sm:h-24 sm:w-24 object-contain drop-shadow-md motion-safe:animate-[arme-walk_1.6s_ease-in-out_infinite]"
        />
        <div
          role="img"
          aria-label={`${total} show teater Eli sejak debut 2018. ${milestones.map((m) => `Show ke-${m.no} tahun ${yearOf(m)}`).join(', ')}.`}
        >
          <div className="relative h-3 rounded-full bg-gradient-to-r from-[color:var(--retro-gold)] to-[color:var(--retro-burgundy)]">
            {milestones.map((m) => (
              <span
                key={m.no}
                className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
                style={{ left: `${m.pct}%` }}
              />
            ))}
          </div>
          <div className="relative mt-2 h-8 text-[10px] leading-tight tabular-nums text-[color:var(--retro-text-muted)]">
            <span className="absolute left-0">
              <b className="block text-[color:var(--retro-burgundy)]">Debut</b>2018
            </span>
            {milestones.map((m) => (
              <span key={m.no} className="absolute -translate-x-1/2 text-center" style={{ left: `${m.pct}%` }}>
                <b className="block text-[color:var(--retro-burgundy)]">{m.no}</b>
                {yearOf(m)}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[color:var(--retro-text-muted)]">
        <span>Angkanya bertambah sendiri setiap kali Eli tampil di teater.</span>
        <Link to="/schedule" className="font-bold text-[color:var(--retro-burgundy)] hover:underline">
          Lihat jadwal show →
        </Link>
      </p>
    </section>
  );
};

export default RoadToShow;
