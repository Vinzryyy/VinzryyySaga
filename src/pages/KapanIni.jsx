/**
 * Kapan Ini? — /mini-games/kapan-ini.
 *
 * One archive photo a day, the same for everyone, shown first as a coarse
 * mosaic of the whole frame (never a crop of the face or body). Guess the
 * month and year in six tries: every miss says earlier or later, "dekat"
 * within three months, and makes the mosaic a little clearer. Then an
 * optional bonus (which event?) and the full photo with its credit, event
 * and a way into the gallery, so the game ends in the moment itself, like
 * Pasangkan Momen's result (docs/prinsip-armeniaca.md).
 *
 * Two modes: "Harian" (saved so a reload resumes, shareable, part of
 * "Hari ini", the arcade streak and buah) and "Latihan" (random past
 * puzzles; nothing saved, stats untouched). Logic: lib/kapanIni.js.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { loadPool } from '../components/minigames/shared';
import { BuahNote, ResultShare, StreakNote } from '../components/minigames/ResultShare';
import { STORY_H, STORY_W, canvasToBlob, shareOrDownload, wrapLines } from '../lib/storyCard';
import { markDayDone } from '../lib/arcadeStreak';
import { claimGameBuah } from '../lib/gameRewards';
import { countPlay } from '../lib/playCounter';
import { readSoundOn, sfx, subscribeSound, writeSoundOn } from '../lib/gameSfx';
import { slugify } from '../lib/moments';
import { dayKeyWIB } from '../utils/calendar';
import {
  KAPAN_EPOCH,
  KAPAN_PATH,
  MAX_GUESSES,
  MONTHS_SHORT,
  MOSAIC_CELLS,
  bonusOptions,
  buildSchedule,
  feasibleRange,
  finishKapanDay,
  judgeGuess,
  kapanDay,
  kapanShareText,
  kapanStats,
  monthLabel,
  monthRange,
  monthYear,
  mosaicColors,
  mosaicGrid,
  msToNextPuzzle,
  puzzleNumber,
  roundOf,
  saveKapanDay,
} from '../lib/kapanIni';
import './kapanIni.css';

// Until PAGES has its entry (lib/pageMeta.js), the page still names itself.
const META = PAGES.kapanIni || {
  path: KAPAN_PATH,
  title: 'Kapan Ini? · Mini Games',
  description: 'Kapan Ini?: satu foto arsip Eli JKT48 setiap hari, mula-mula berupa mozaik. Tebak bulan dan tahunnya dalam enam kesempatan.',
};

const EM = (f) => `/EmoteLabs/${encodeURI(f)}`;
const EMOTE = {
  start: EM('Arme_Noted 1_2026-05-27-07-50-32.webp'),
  far: EM('Arme_Question_2026-05-27-07-50-37.webp'),
  near: EM('Arme_Surprise_2026-05-27-07-52-23.webp'),
  win: EM('Arme_Score (10 Point)_2026-05-27-07-50-54.webp'),
  lose: EM('Arme_Pat_2026-05-27-07-50-33.webp'),
  star: EM('Arme_Alert Star_2026-05-27-07-47-57.webp'),
  oops: EM('Arme_Nervous 1_2026-05-27-07-50-27.webp'),
};

const dayFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fmt = (f, iso) => f.format(new Date(`${iso}T00:00:00Z`));

/** The full-size photo behind the pool's 400 px thumbnail. */
const fullSrc = (photo) => photo.webp.replace('/thumbs/', '/');
/** The photo's Album Momen page: the same slug rule as lib/moments.js (date + raw event name). */
const momentPath = (photo) => `/momen/${photo.date}-${slugify(photo.event) || 'momen'}`;

const btnPrimary =
  'inline-flex min-h-[48px] w-full items-center justify-center rounded-full px-6 text-sm font-black uppercase tracking-wider bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] hover:bg-[color:var(--retro-burgundy-light)] disabled:opacity-45';
const btnCream = 'inline-flex min-h-[44px] items-center rounded-full px-5 text-sm font-black uppercase tracking-wider bg-[color:var(--retro-cream)] text-[color:var(--retro-burgundy)]';
const btnOutlineDark =
  'inline-flex min-h-[44px] items-center rounded-full px-5 text-sm font-bold border border-[color:var(--retro-cream)]/40 text-[color:var(--retro-cream)] hover:border-[color:var(--retro-cream)] disabled:opacity-50';
const eyebrow = 'text-[10px] font-black uppercase tracking-[0.3em]';

// ── Today ────────────────────────────────────────────────────────────

const wibToday = () => dayKeyWIB(new Date());
const noonOf = (day) => new Date(`${day}T12:00:00+07:00`);

/**
 * Today's WIB date, rechecked every minute so a tab left open past midnight
 * moves on to the new puzzle. In dev (`npm run dev`) ?hari=YYYY-MM-DD plays
 * as that day, to check the page before #1 or any later puzzle; production
 * ignores it. clock() is "now" for the streak and buah.
 */
const useToday = () => {
  const [params] = useSearchParams();
  const asked = params.get('hari') || '';
  const override = import.meta.env.DEV && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : null;
  const [real, setReal] = useState(wibToday);
  useEffect(() => {
    const t = setInterval(() => setReal(wibToday()), 60000);
    return () => clearInterval(t);
  }, []);
  const clock = useCallback(() => (override ? noonOf(override) : new Date()), [override]);
  return { today: override || real, clock };
};

/** A random past puzzle for Latihan (never today's), avoiding `skip` when there's a choice. */
const randomPast = (schedule, skip) => {
  const past = schedule.slice(0, -1).filter((e) => e.photo);
  const pool = past.length > 1 ? past.filter((e) => e.number !== skip) : past;
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
};

// ── The mosaic ───────────────────────────────────────────────────────

/** Long side the thumbnail is read at: plenty for 40 cells, cheap to average. */
const READ_PX = 480;
const mosaics = new Map();

/**
 * The photo's mosaic at every stage: { w, h, grids: [{ cols, rows, colors }] }.
 * Read once per photo from the pool's thumbnail (same origin, so the canvas
 * may read its pixels). The thumbnail itself never goes on screen.
 */
const loadMosaic = (src) => {
  if (!mosaics.has(src)) {
    const job = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        try {
          const k = Math.min(1, READ_PX / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * k));
          const h = Math.max(1, Math.round(img.naturalHeight * k));
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, w, h);
          const { data } = ctx.getImageData(0, 0, w, h);
          const grids = MOSAIC_CELLS.map((cells) => {
            const g = mosaicGrid(w, h, cells);
            return { ...g, colors: mosaicColors(data, w, h, g.cols, g.rows) };
          });
          resolve({ w, h, grids });
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error(`image ${src}`));
      img.src = src;
    });
    mosaics.set(src, job);
    job.catch(() => mosaics.delete(src)); // a failed load may be retried
  }
  return mosaics.get(src);
};

/** Paint a grid of cells into x, y, w, h, each edge on a whole pixel so the blocks stay crisp. */
const drawCells = (ctx, grid, x, y, w, h) => {
  const { cols, rows, colors } = grid;
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(y + (r * h) / rows);
    const y1 = Math.round(y + ((r + 1) * h) / rows);
    for (let c = 0; c < cols; c++) {
      const x0 = Math.round(x + (c * w) / cols);
      const x1 = Math.round(x + ((c + 1) * w) / cols);
      const k = (r * cols + c) * 3;
      ctx.fillStyle = `rgb(${colors[k]},${colors[k + 1]},${colors[k + 2]})`;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
  }
};

/**
 * The puzzle's picture: the mosaic at `stage`, or the full photo fading in
 * over it once `reveal` is on. The canvas is drawn at the screen's own pixel
 * density, so the blocks are sharp on any phone.
 */
const Mosaic = ({ photo, stage, reveal, alt }) => {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const [mosaic, setMosaic] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let alive = true;
    setMosaic(null);
    setFailed(false);
    loadMosaic(photo.webp).then(
      (m) => alive && setMosaic(m),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [photo.webp, attempt]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const measure = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = mosaic && box.w && box.h ? Math.min(box.w / mosaic.w, box.h / mosaic.h) : 0;
  const dw = mosaic ? Math.floor(mosaic.w * fit) : 0;
  const dh = mosaic ? Math.floor(mosaic.h * fit) : 0;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !mosaic || !dw || !dh) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(dw * dpr);
    cv.height = Math.round(dh * dpr);
    const ctx = cv.getContext('2d');
    if (ctx) drawCells(ctx, mosaic.grids[stage], 0, 0, cv.width, cv.height);
  }, [mosaic, stage, dw, dh]);

  return (
    <div ref={boxRef} className="kapan-stage relative flex items-center justify-center">
      {failed ? (
        <div className="text-center">
          <p className="text-sm font-bold text-[color:var(--retro-text-primary)]">Fotonya gagal dimuat.</p>
          <button type="button" onClick={() => setAttempt((a) => a + 1)} className="mt-2 min-h-[44px] px-4 text-sm font-bold underline text-[color:var(--retro-burgundy)]">
            Coba lagi
          </button>
        </div>
      ) : !mosaic || !dw ? (
        <p role="status" className="text-sm font-bold text-[color:var(--retro-text-secondary)]">
          <i className="ri-loader-4-line mr-2 inline-block animate-spin" aria-hidden="true" />
          Menyiapkan mozaik…
        </p>
      ) : (
        <div className="relative overflow-hidden rounded-xl bg-[color:var(--retro-bg-dark)] shadow-[0_12px_30px_-14px_rgba(61,52,43,0.55)]" style={{ width: dw, height: dh }}>
          <canvas key={stage} ref={canvasRef} className="kapan-mosaic absolute inset-0 h-full w-full" role="img" aria-label={`Mozaik foto, tahap ${stage + 1} dari ${MOSAIC_CELLS.length}`} />
          {reveal && (
            <img
              src={fullSrc(photo)}
              alt={alt}
              decoding="async"
              onLoad={() => setShown(true)}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${shown ? 'opacity-100' : 'opacity-0'}`}
            />
          )}
        </div>
      )}
    </div>
  );
};

// ── Pieces ───────────────────────────────────────────────────────────

const tileTone = (j) =>
  j.correct
    ? 'bg-[#2f5d3f] border-[#2f5d3f] text-white'
    : j.near
      ? 'bg-[color:var(--retro-gold-light)] border-[color:var(--retro-gold)] text-[color:var(--retro-text-primary)]'
      : 'bg-white border-[color:var(--retro-brown-dark)]/15 text-[color:var(--retro-burgundy)]';
const tileIcon = (j) =>
  j.correct ? 'ri-check-line' : j.later ? (j.near ? 'ri-arrow-right-s-line' : 'ri-arrow-right-double-line') : j.near ? 'ri-arrow-left-s-line' : 'ri-arrow-left-double-line';
const tileSays = (j) => (j.correct ? 'tepat' : `${j.later ? 'fotonya lebih lambat' : 'fotonya lebih awal'}${j.near ? ', dekat' : ''}`);

/** Six slots, one per try: the month guessed and which way the photo lies. */
const Tiles = ({ judged }) => (
  <ol className="mt-4 grid grid-cols-6 gap-1.5" aria-label="Tebakanmu">
    {Array.from({ length: MAX_GUESSES }, (_, i) => {
      const j = judged[i];
      if (!j) return <li key={i} className="min-h-[60px] rounded-xl border border-dashed border-[color:var(--retro-brown-dark)]/20" aria-hidden="true" />;
      const { year, month } = monthYear(j.guess);
      return (
        <li key={i} className={`flex min-h-[60px] flex-col items-center justify-center rounded-xl border ${tileTone(j)}`}>
          <i className={`${tileIcon(j)} text-lg leading-none`} aria-hidden="true" />
          <span className="mt-0.5 text-[11px] font-black leading-tight" aria-hidden="true">{MONTHS_SHORT[month]}</span>
          <span className="text-[10px] font-bold leading-tight opacity-80" aria-hidden="true">{year}</span>
          <span className="sr-only">{`${monthLabel(j.guess, true)}: ${tileSays(j)}`}</span>
        </li>
      );
    })}
  </ol>
);

/** Year chips and a month grid. Months the hints rule out are dimmed, months already tried are off. */
const Picker = ({ range, feasible, judged, onGuess }) => {
  const first = monthYear(range.min).year;
  const last = monthYear(range.max).year;
  const years = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const midYear = monthYear(Math.floor((feasible.min + feasible.max) / 2)).year;
  const [year, setYear] = useState(midYear);
  const [month, setMonth] = useState(null);
  const tried = new Set(judged.map((j) => j.guess));
  const possible = (mi) => mi >= feasible.min && mi <= feasible.max;

  // After every answer: clear the month, and leave a year the hints rule out.
  useEffect(() => {
    setMonth(null);
    setYear((y) => (y * 12 + 11 < feasible.min || y * 12 > feasible.max ? midYear : y));
  }, [judged.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const chosen = month == null ? null : year * 12 + month;
  const submit = (e) => {
    e.preventDefault();
    if (chosen != null) onGuess(chosen);
  };

  return (
    <form onSubmit={submit} className="mt-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Tahun">
        {years.map((y) => {
          const open = y * 12 + 11 >= feasible.min && y * 12 <= feasible.max;
          return (
            <button
              key={y}
              type="button"
              aria-pressed={year === y}
              onClick={() => {
                sfx('flip');
                setYear(y);
                setMonth(null);
              }}
              className={`min-h-[44px] min-w-[64px] flex-1 rounded-full border px-3 text-sm font-black tabular-nums transition-colors ${
                year === y
                  ? 'bg-[color:var(--retro-burgundy)] border-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]'
                  : `bg-white border-[color:var(--retro-brown-dark)]/15 text-[color:var(--retro-text-primary)] ${open ? '' : 'opacity-40'}`
              }`}
            >
              {y}
            </button>
          );
        })}
      </div>
      <div className="mt-2 grid grid-cols-6 gap-1.5" role="group" aria-label={`Bulan di ${year}`}>
        {MONTHS_SHORT.map((label, m) => {
          const mi = year * 12 + m;
          const outside = mi < range.min || mi > range.max;
          const used = tried.has(mi);
          const picked = month === m;
          return (
            <button
              key={label}
              type="button"
              disabled={outside || used}
              aria-pressed={picked}
              title={outside ? 'Belum ada foto di bulan ini' : used ? 'Sudah ditebak' : undefined}
              onClick={() => {
                sfx('flip');
                setMonth(m);
              }}
              className={`min-h-[44px] rounded-lg border text-sm font-bold transition-colors ${
                picked
                  ? 'bg-[color:var(--retro-burgundy)] border-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]'
                  : outside
                    ? 'border-transparent text-[color:var(--retro-text-light)]/40'
                    : used
                      ? 'bg-[color:var(--retro-cream-dark)] border-transparent text-[color:var(--retro-text-light)] line-through'
                      : `bg-white border-[color:var(--retro-brown-dark)]/15 text-[color:var(--retro-text-primary)] hover:border-[color:var(--retro-burgundy)]/50 ${possible(mi) ? '' : 'opacity-40'}`
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <button type="submit" disabled={chosen == null} className={`${btnPrimary} mt-3`}>
        {chosen == null ? 'Pilih bulan dulu' : `Tebak ${monthLabel(chosen)}`}
      </button>
    </form>
  );
};

/** How to play, folded away. */
const HowTo = () => (
  <details className="mt-3 rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-white/70 px-4">
    <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-bold text-[color:var(--retro-text-secondary)]">
      <i className="ri-question-line" aria-hidden="true" /> Cara main
    </summary>
    <ul className="space-y-1.5 pb-4 text-sm leading-relaxed text-[color:var(--retro-text-secondary)]">
      <li>Satu foto arsip Eli setiap hari, sama untuk semua orang. Berganti tengah malam WIB.</li>
      <li>Tebak bulan dan tahun fotonya. Ada {MAX_GUESSES} kesempatan, dan tiap tebakan yang meleset membuat mozaiknya makin jelas.</li>
      <li>
        <i className="ri-arrow-left-double-line" aria-hidden="true" /> jauh lebih awal · <i className="ri-arrow-left-s-line" aria-hidden="true" /> sedikit lebih awal ·{' '}
        <i className="ri-arrow-right-s-line" aria-hidden="true" /> sedikit lebih lambat · <i className="ri-arrow-right-double-line" aria-hidden="true" /> jauh lebih lambat. Kotak kuning
        artinya dekat: selisihnya tiga bulan atau kurang.
      </li>
      <li>Setelah itu ada bonus ⭐: tebak nama acaranya.</li>
    </ul>
  </details>
);

/** Sound + vibration, the same switch as the other games (lib/gameSfx), sized for a thumb. */
const SoundSwitch = () => {
  const [on, setOn] = useState(readSoundOn);
  useEffect(() => subscribeSound(setOn), []);
  return (
    <button
      type="button"
      onClick={() => writeSoundOn(!on)}
      aria-pressed={on}
      aria-label={on ? 'Matikan suara dan getar' : 'Nyalakan suara dan getar'}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[color:var(--retro-brown-dark)]/20 text-[color:var(--retro-text-secondary)] hover:border-[color:var(--retro-burgundy)]/40"
    >
      <i className={on ? 'ri-volume-up-line' : 'ri-volume-mute-line'} aria-hidden="true" />
    </button>
  );
};

const Shell = ({ children, mode, onMode, showTabs }) => (
  <div className="min-h-screen bg-[color:var(--retro-bg-primary)] px-4 pb-20 pt-24 sm:px-6 sm:pt-28">
    <Seo {...META} />
    <div className="mx-auto max-w-xl">
      <Link to="/mini-games" className="inline-flex min-h-[44px] items-center gap-1 text-xs font-black uppercase tracking-[0.2em] text-[color:var(--retro-burgundy)]">
        <i className="ri-arrow-left-line" aria-hidden="true" /> Mini games
      </Link>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-header text-3xl font-black tracking-tight text-[color:var(--retro-text-primary)] sm:text-5xl">Kapan Ini?</h1>
        <SoundSwitch />
      </div>
      {showTabs && (
        <div className="mt-3 inline-flex rounded-full border border-[color:var(--retro-brown-dark)]/15 bg-white p-1" role="tablist" aria-label="Mode">
          {[
            ['harian', 'Harian'],
            ['latihan', 'Latihan'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => onMode(id)}
              className={`min-h-[44px] rounded-full px-5 text-xs font-black uppercase tracking-wider transition-colors ${
                mode === id ? 'bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]' : 'text-[color:var(--retro-text-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <HowTo />
      {children}
    </div>
  </div>
);

const Note = ({ title, children }) => (
  <div className="mt-6 rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-white p-6">
    {title && <p className="font-header text-xl font-black text-[color:var(--retro-text-primary)]">{title}</p>}
    <div className="mt-2 text-sm leading-relaxed text-[color:var(--retro-text-secondary)]">{children}</div>
  </div>
);

// ── One round ────────────────────────────────────────────────────────

const verdict = (round) => {
  if (!round.solved) return 'Tidak apa-apa. Sekarang kamu tahu momennya.';
  if (round.score === 1) return 'Sekali tebak! Ingatanmu soal Eli tajam sekali.';
  if (round.score <= 3) return 'Cepat! Momen ini jelas membekas.';
  if (round.score < MAX_GUESSES) return 'Ketemu! Pelan-pelan, tapi pasti.';
  return 'Nyaris! Ketemu di kesempatan terakhir.';
};

/**
 * The round itself, for either mode: mosaic, tries, picker, bonus and the
 * revealed photo. The mode keeps the guesses and passes the result block
 * as children({ round }).
 */
const Puzzle = ({ entry, items, range, guesses, bonus, onGuess, onBonus, label, children }) => {
  const photo = entry.photo;
  const answer = photo.mi;
  const round = useMemo(() => roundOf(guesses, answer), [guesses, answer]);
  const feasible = useMemo(() => {
    const f = feasibleRange(round.judged, range);
    return f.min <= f.max ? f : range;
  }, [round.judged, range]);
  const quiz = useMemo(() => bonusOptions(items, entry), [items, entry]);
  const phase = !round.over ? 'play' : quiz.options.length >= 2 && !bonus ? 'bonus' : 'done';
  // The bonus question gets the sharpest mosaic: a fair look at the event.
  const stage = phase === 'play' ? round.stage : MOSAIC_CELLS.length - 1;
  const last = round.judged[round.judged.length - 1];
  const when = monthLabel(answer, true);
  const left = MAX_GUESSES - round.judged.length;

  const guess = (mi) => {
    if (round.over) return;
    const j = judgeGuess(mi, answer);
    if (j.correct) sfx('win');
    else if (round.judged.length + 1 >= MAX_GUESSES) sfx('fail');
    else sfx(j.near ? 'swap' : 'miss');
    onGuess(mi);
  };
  const pickBonus = (name) => {
    const right = name === quiz.answer;
    sfx(right ? 'joker' : 'miss');
    onBonus(right ? 'right' : 'wrong');
  };

  let emote = EMOTE.start;
  let message = 'Fotonya diambil bulan apa? Mulai dari tebakan yang paling masuk akal.';
  if (phase === 'play' && last) {
    const guessed = monthLabel(last.guess);
    const way = last.later ? 'lebih lambat' : 'lebih awal';
    emote = last.near ? EMOTE.near : EMOTE.far;
    message = last.near ? `Dekat! Fotonya sedikit ${way} dari ${guessed}, selisihnya paling jauh tiga bulan.` : `Bukan ${guessed}. Fotonya ${way}.`;
  } else if (phase === 'bonus') {
    emote = round.solved ? EMOTE.win : EMOTE.lose;
    message = round.solved ? `Tepat, ${when}! Satu pertanyaan lagi untuk bintang bonus.` : `Belum ketemu. Fotonya dari ${when}. Masih ada bonusnya.`;
  } else if (phase === 'done') {
    if (bonus === 'right') {
      emote = EMOTE.star;
      message = `Bintang bonus! Fotonya dari ${when}, di ${photo.name}.`;
    } else if (bonus === 'wrong') {
      emote = EMOTE.oops;
      message = `Bonusnya meleset. Fotonya dari ${when}, di ${photo.name}.`;
    } else {
      emote = round.solved ? EMOTE.win : EMOTE.lose;
      message = round.solved ? `Tepat, ${when}!` : `Fotonya dari ${when}.`;
    }
  }

  return (
    <>
      <p className="mt-4 text-xs font-black text-[color:var(--retro-text-muted)]">{label}</p>
      <figure className="mt-2">
        <Mosaic photo={photo} stage={stage} reveal={phase === 'done'} alt={`Eli di ${photo.name}, ${fmt(dateFmt, photo.date)}`} />
        {phase === 'done' ? (
          <figcaption className="mt-3 rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-white p-4">
            <p className={`${eyebrow} text-[color:var(--retro-burgundy)]`}>{fmt(dateFmt, photo.date)}</p>
            <p className="mt-1 font-header text-xl font-black leading-snug text-[color:var(--retro-text-primary)]">{photo.name}</p>
            <p className="mt-2 text-xs text-[color:var(--retro-text-muted)]">
              Foto:{' '}
              <a href="https://x.com/armeniaca15" target="_blank" rel="noopener noreferrer" className="font-bold text-[color:var(--retro-text-secondary)] underline underline-offset-2">
                @armeniaca15
              </a>
              . Watermark dan sumber dipertahankan.
            </p>
            <div className="mt-2 flex flex-wrap gap-x-5">
              <Link to={momentPath(photo)} className="inline-flex min-h-[44px] items-center gap-1 text-sm font-bold text-[color:var(--retro-burgundy)] hover:underline">
                Album momennya <i className="ri-arrow-right-line" aria-hidden="true" />
              </Link>
              <Link to={`/gallery/${photo.date.slice(0, 4)}`} className="inline-flex min-h-[44px] items-center gap-1 text-sm font-bold text-[color:var(--retro-burgundy)] hover:underline">
                Memoria {photo.date.slice(0, 4)} <i className="ri-arrow-right-line" aria-hidden="true" />
              </Link>
            </div>
          </figcaption>
        ) : (
          <figcaption className="mt-1 text-center text-[11px] text-[color:var(--retro-text-muted)]">Foto arsip @armeniaca15, utuh satu bingkai</figcaption>
        )}
      </figure>

      <Tiles judged={round.judged} />

      <div className="mt-3 flex min-h-[56px] items-center gap-3" aria-live="polite">
        <img src={emote} alt="" className="h-14 w-14 shrink-0 object-contain" />
        <div>
          <p className="text-sm font-bold leading-snug text-[color:var(--retro-text-primary)]">{message}</p>
          {phase === 'play' && last && (
            <p className="mt-0.5 text-xs text-[color:var(--retro-text-muted)]">
              {feasible.min === feasible.max ? `Tinggal satu kemungkinan: ${monthLabel(feasible.min)}` : `Masih mungkin: ${monthLabel(feasible.min)} – ${monthLabel(feasible.max)}`} · sisa {left} tebakan
            </p>
          )}
        </div>
      </div>

      {phase === 'play' && <Picker range={range} feasible={feasible} judged={round.judged} onGuess={guess} />}

      {phase === 'bonus' && (
        <section className="mt-4 rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-white p-5" aria-labelledby="kapan-bonus">
          <p className={`${eyebrow} text-[color:var(--retro-gold)]`}>Bonus ⭐</p>
          <h2 id="kapan-bonus" className="mt-1 font-header text-2xl font-black text-[color:var(--retro-text-primary)]">
            Momen ini dari acara apa?
          </h2>
          <ul className="mt-4 grid gap-2">
            {quiz.options.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => pickBonus(name)}
                  className="min-h-[48px] w-full rounded-xl border border-[color:var(--retro-brown-dark)]/15 bg-white px-4 py-3 text-left text-sm font-bold text-[color:var(--retro-text-primary)] transition-colors hover:border-[color:var(--retro-burgundy)]/50"
                >
                  {name}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onBonus('skip')} className="mt-2 min-h-[44px] text-sm font-bold text-[color:var(--retro-text-secondary)] underline">
            Lewati bonus
          </button>
        </section>
      )}

      {phase === 'done' && children({ round })}
    </>
  );
};

// ── Story card ───────────────────────────────────────────────────────
// Drawn here rather than with storyCard.drawStoryCard because the mosaic is
// the picture: the stage the player solved it from (or the last one), so a
// story shows how little they needed to see. Never the answer or the event.

const INK = { burgundy: '#7C2D34', burgundyDeep: '#5E1F26', cream: '#FDF6E3', gold: '#DFAE42', ink: '#3D342B', green: '#2F5D3F' };
const SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/** 'c' right; 'e'/'l' + 'n'/'f': earlier/later, near/far. */
const markCode = (j) => (j.correct ? 'c' : `${j.later ? 'l' : 'e'}${j.near ? 'n' : 'f'}`);

/** A check, or a chevron (doubled when far) pointing the way the photo lies. */
const drawGlyph = (ctx, code, cx, cy, s) => {
  ctx.lineWidth = s * 0.32;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (code === 'c') {
    ctx.moveTo(cx - s, cy);
    ctx.lineTo(cx - s * 0.3, cy + s * 0.7);
    ctx.lineTo(cx + s, cy - s * 0.75);
  } else {
    const dir = code[0] === 'l' ? 1 : -1;
    for (const o of code[1] === 'f' ? [-s * 0.45, s * 0.45] : [0]) {
      ctx.moveTo(cx + o - dir * s * 0.4, cy - s * 0.8);
      ctx.lineTo(cx + o + dir * s * 0.4, cy);
      ctx.lineTo(cx + o - dir * s * 0.4, cy + s * 0.8);
    }
  }
  ctx.stroke();
};

const drawStar = (ctx, cx, cy, r) => {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
};

const drawKapanCard = async ({ grid, w, h, number, sub, marks, solved, bonus, url }) => {
  try {
    await Promise.all([document.fonts?.load(`900 120px ${SERIF}`), document.fonts?.load(`800 44px ${SANS}`)]);
  } catch {
    /* fall back to the system fonts */
  }
  const canvas = document.createElement('canvas');
  canvas.width = STORY_W;
  canvas.height = STORY_H;
  const ctx = canvas.getContext('2d');
  const mid = STORY_W / 2;

  const bg = ctx.createLinearGradient(0, 0, 0, STORY_H);
  bg.addColorStop(0, INK.burgundy);
  bg.addColorStop(1, INK.burgundyDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY_W, STORY_H);
  ctx.strokeStyle = INK.gold;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  roundRect(ctx, 48, 48, STORY_W - 96, STORY_H - 96, 36);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.fillStyle = INK.gold;
  ctx.font = `800 38px ${SANS}`;
  ctx.letterSpacing = '10px';
  ctx.fillText('ARCADE ARMENIACA', mid, 230);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = INK.cream;
  ctx.font = `900 104px ${SERIF}`;
  ctx.fillText(`Kapan Ini? #${number}`, mid, 350);
  ctx.globalAlpha = 0.85;
  ctx.font = `700 44px ${SANS}`;
  ctx.fillText(sub, mid, 420);
  ctx.globalAlpha = 1;

  // The mosaic, whole frame, on a cream mount.
  const panel = { x: 100, y: 470, w: STORY_W - 200, h: 720 };
  ctx.fillStyle = INK.cream;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 40);
  ctx.fill();
  const k = Math.min((panel.w - 72) / w, (panel.h - 72) / h);
  const mw = Math.round(w * k);
  const mh = Math.round(h * k);
  const mx = Math.round(panel.x + (panel.w - mw) / 2);
  const my = Math.round(panel.y + (panel.h - mh) / 2);
  drawCells(ctx, grid, mx, my, mw, mh);

  ctx.fillStyle = INK.cream;
  ctx.globalAlpha = 0.85;
  ctx.font = `600 40px ${SANS}`;
  const caption = solved ? (marks.length === 1 ? 'Tertebak dari mozaik ini, sekali tebak!' : `Tertebak dari mozaik ini, di tebakan ke-${marks.length}`) : 'Mozaik ini belum tertebak. Kamu bisa?';
  wrapLines(ctx, caption, STORY_W - 220)
    .slice(0, 2)
    .forEach((line, i) => ctx.fillText(line, mid, 1262 + i * 52));
  ctx.globalAlpha = 1;

  // Score, with the bonus star beside it.
  ctx.font = `900 190px ${SERIF}`;
  const score = `${solved ? marks.length : 'X'}/${MAX_GUESSES}`;
  const tw = ctx.measureText(score).width;
  const r = bonus ? 54 : 0;
  const gap = bonus ? 34 : 0;
  const sx = mid - (tw + gap + r * 2) / 2;
  ctx.textAlign = 'left';
  ctx.fillText(score, sx, 1450);
  ctx.textAlign = 'center';
  if (bonus) {
    ctx.fillStyle = INK.gold;
    drawStar(ctx, sx + tw + gap + r, 1450 - 70, r);
  }

  // One square per try, like the share line.
  const size = 92;
  const space = 18;
  const x0 = mid - (MAX_GUESSES * size + (MAX_GUESSES - 1) * space) / 2;
  for (let i = 0; i < MAX_GUESSES; i++) {
    const x = x0 + i * (size + space);
    const y = 1490;
    const code = marks[i];
    roundRect(ctx, x, y, size, size, 18);
    if (!code) {
      ctx.strokeStyle = 'rgba(253, 246, 227, 0.35)';
      ctx.lineWidth = 3;
      ctx.stroke();
      continue;
    }
    const near = code[1] === 'n';
    ctx.fillStyle = code === 'c' ? INK.green : near ? INK.gold : 'rgba(253, 246, 227, 0.16)';
    ctx.fill();
    ctx.strokeStyle = near ? INK.burgundyDeep : INK.cream;
    drawGlyph(ctx, code, x + size / 2, y + size / 2, 22);
  }

  ctx.fillStyle = INK.cream;
  ctx.font = `800 46px ${SANS}`;
  ctx.fillText(url.replace(/^https?:\/\//, ''), mid, STORY_H - 230);
  ctx.globalAlpha = 0.7;
  ctx.font = `600 32px ${SANS}`;
  ctx.fillText('Karya penggemar · bukan resmi JKT48', mid, STORY_H - 170);
  ctx.globalAlpha = 1;
  return canvas;
};

/**
 * The story card as a ready Blob: drawn as soon as the result shows, so the
 * tap can share it at once (mobile browsers refuse navigator.share after an
 * await, the reason Photostrip and storyCard keep a Blob ready too).
 */
const useKapanCard = (spec) => {
  const [ready, setReady] = useState(false);
  const blobRef = useRef(null);
  const key = spec ? JSON.stringify(spec) : '';
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    const s = JSON.parse(key);
    blobRef.current = null;
    setReady(false);
    loadMosaic(s.src)
      .then((m) => drawKapanCard({ ...s, grid: m.grids[s.stage], w: m.w, h: m.h }))
      .then((canvas) => canvasToBlob(canvas))
      .then((blob) => {
        if (!alive) return;
        blobRef.current = blob;
        setReady(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [key]);
  return { ready, blobRef };
};

/** Milliseconds to the next puzzle, refreshed every 30 s. */
const useCountdown = () => {
  const [left, setLeft] = useState(() => msToNextPuzzle());
  useEffect(() => {
    const t = setInterval(() => setLeft(msToNextPuzzle()), 30000);
    return () => clearInterval(t);
  }, []);
  return left;
};

const fmtLeft = (ms) => {
  const mins = Math.ceil(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h) return m ? `${h} jam ${m} menit` : `${h} jam`;
  return m > 1 ? `${m} menit` : 'semenit';
};

// ── Harian ───────────────────────────────────────────────────────────

const DailyResult = ({ entry, round, bonus, after, clock, canPractice, onPractice }) => {
  const url = pageUrl(META.path);
  const stats = kapanStats(clock());
  const left = useCountdown();
  const [saved, setSaved] = useState(false);
  const card = useKapanCard({
    src: entry.photo.webp,
    stage: Math.min(round.judged.length - 1, MOSAIC_CELLS.length - 1),
    number: entry.number,
    sub: `Harian · ${fmt(shortFmt, entry.date)}`,
    marks: round.judged.map(markCode),
    solved: round.solved,
    bonus: bonus === 'right',
    url,
  });
  const most = Math.max(1, ...stats.dist);

  // No await before shareOrDownload: the tap must still be "now" for navigator.share.
  const shareCard = () => {
    if (!card.blobRef.current) return;
    if (shareOrDownload(card.blobRef.current, `kapan-ini-${entry.number}.png`, 'Kapan Ini?') === 'downloaded') setSaved(true);
  };

  return (
    <section className="mt-5 rounded-2xl bg-[color:var(--retro-burgundy)] p-6 text-[color:var(--retro-cream)] sm:p-8" aria-labelledby="kapan-result">
      <p className={`${eyebrow} text-[color:var(--retro-gold-light)]`}>Harian #{entry.number} · {fmt(shortFmt, entry.date)}</p>
      <h2 id="kapan-result" className="mt-2 flex items-center gap-3 font-header text-5xl font-black">
        {round.solved ? round.score : 'X'}/{MAX_GUESSES}
        {bonus === 'right' && (
          <span className="text-3xl text-[color:var(--retro-gold-light)]" aria-label="dengan bintang bonus">
            ★
          </span>
        )}
      </h2>
      <p className="mt-2 text-sm text-[color:var(--retro-cream)]/85">{verdict(round)}</p>
      <BuahNote claim={after?.claim} dark />
      <StreakNote streak={after?.streak} dark />
      <div className="mt-5 flex flex-wrap gap-3">
        <ResultShare dark text={kapanShareText({ number: entry.number, judged: round.judged, solved: round.solved, bonus, url })} />
        <button type="button" onClick={shareCard} disabled={!card.ready} className={btnOutlineDark}>
          <i className="ri-image-line mr-1.5" aria-hidden="true" />
          {saved ? 'Tersimpan' : card.ready ? 'Kartu Story' : 'Menyiapkan…'}
        </button>
      </div>

      <div className="mt-6 border-t border-[color:var(--retro-cream)]/20 pt-5">
        <dl className="grid grid-cols-4 gap-2 text-center">
          {[
            ['Main', stats.played],
            ['% menang', stats.winPct],
            ['Menang beruntun', stats.streak],
            ['Rekor beruntun', stats.best],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse">
              <dt className="text-[10px] font-black uppercase leading-tight tracking-[0.12em] text-[color:var(--retro-cream)]/70">{k}</dt>
              <dd className="font-header text-2xl font-black tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <p className={`${eyebrow} mt-5 text-[color:var(--retro-gold-light)]`}>Sebaran tebakan</p>
        <ol className="mt-2 grid gap-1">
          {stats.dist.map((n, i) => {
            const mine = round.solved && round.score === i + 1;
            return (
              <li key={i} className="flex items-center gap-2 text-xs font-bold">
                <span className="w-3 tabular-nums">{i + 1}</span>
                <span
                  className={`flex h-5 items-center justify-end rounded px-1.5 tabular-nums ${mine ? 'bg-[color:var(--retro-gold-light)] text-[color:var(--retro-text-primary)]' : 'bg-[color:var(--retro-cream)]/20'}`}
                  style={{ width: `${Math.max(8, (n / most) * 100)}%` }}
                >
                  {n}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="mt-5 text-xs text-[color:var(--retro-cream)]/75">
        <i className="ri-time-line mr-1" aria-hidden="true" />
        Foto berikutnya dalam {fmtLeft(left)}.
      </p>
      {canPractice && (
        <button type="button" onClick={onPractice} className={`${btnCream} mt-4`}>
          Main latihan
        </button>
      )}
    </section>
  );
};

const Harian = ({ entry, items, range, clock, canPractice, onPractice }) => {
  const [day, setDay] = useState(() => kapanDay(entry));
  const [after, setAfter] = useState(null); // { streak, claim }, right after finishing
  const finished = useRef(day.done);
  const answer = entry.photo.mi;

  const finish = (d) => {
    if (finished.current) return;
    finished.current = true;
    const r = roundOf(d.guesses, answer);
    finishKapanDay(d, { solved: r.solved, guesses: r.judged.length });
    const now = clock();
    setAfter({ streak: markDayDone(now), claim: r.solved ? claimGameBuah('kapan', r.judged.length <= 3 ? 2 : 1, now) : null });
    setDay((cur) => ({ ...cur, done: true, solved: r.solved }));
  };

  // The last guess was saved but the tab closed before it was counted: count it now.
  useEffect(() => {
    if (!finished.current && roundOf(day.guesses, answer).over) finish(day);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const guess = (mi) => {
    if (day.done) return;
    if (!day.guesses.length) countPlay('kapan');
    const next = { ...day, guesses: [...day.guesses, mi] };
    saveKapanDay(next);
    setDay(next);
    if (roundOf(next.guesses, answer).over) finish(next);
  };

  const answerBonus = (value) => {
    const next = { ...day, bonus: value };
    saveKapanDay(next);
    setDay(next);
  };

  return (
    <Puzzle
      entry={entry}
      items={items}
      range={range}
      guesses={day.guesses}
      bonus={day.bonus}
      onGuess={guess}
      onBonus={answerBonus}
      label={`Harian #${entry.number} · ${fmt(dayFmt, entry.date)} · sama untuk semua orang`}
    >
      {({ round }) => <DailyResult entry={entry} round={round} bonus={day.bonus} after={after} clock={clock} canPractice={canPractice} onPractice={onPractice} />}
    </Puzzle>
  );
};

// ── Latihan ──────────────────────────────────────────────────────────

const Latihan = ({ entry, items, range, onAnother, onDaily }) => {
  const [guesses, setGuesses] = useState([]);
  const [bonus, setBonus] = useState(null);

  if (!entry) {
    return (
      <Note title="Latihan buka besok.">
        Latihan memakai teka-teki hari-hari sebelumnya, jadi baru bisa dimainkan setelah ada teka-teki kemarin. Untuk sekarang, coba foto hari ini dulu.
        <button type="button" onClick={onDaily} className={`${btnPrimary} mt-4`}>
          Ke teka-teki harian
        </button>
      </Note>
    );
  }

  return (
    <Puzzle
      entry={entry}
      items={items}
      range={range}
      guesses={guesses}
      bonus={bonus}
      onGuess={(mi) => {
        if (!guesses.length) countPlay('kapan');
        setGuesses((g) => [...g, mi]);
      }}
      onBonus={setBonus}
      label={`Latihan · teka-teki #${entry.number} (${fmt(shortFmt, entry.date)}) · tidak disimpan`}
    >
      {({ round }) => (
        <section className="mt-5 rounded-2xl bg-[color:var(--retro-burgundy)] p-6 text-[color:var(--retro-cream)] sm:p-8" aria-labelledby="kapan-practice">
          <p className={`${eyebrow} text-[color:var(--retro-gold-light)]`}>Latihan · teka-teki #{entry.number}</p>
          <h2 id="kapan-practice" className="mt-2 font-header text-4xl font-black">
            {round.solved ? round.score : 'X'}/{MAX_GUESSES}
            {bonus === 'right' && <span className="ml-2 text-2xl text-[color:var(--retro-gold-light)]">★</span>}
          </h2>
          <p className="mt-2 text-sm text-[color:var(--retro-cream)]/85">{verdict(round)} Hasil latihan tidak masuk statistik.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={onAnother} className={btnCream}>
              Main lagi
            </button>
            <button type="button" onClick={onDaily} className={btnOutlineDark}>
              Teka-teki harian
            </button>
          </div>
        </section>
      )}
    </Puzzle>
  );
};

// ── Page ─────────────────────────────────────────────────────────────

const KapanIni = () => {
  const { today, clock } = useToday();
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState('harian');
  const [practice, setPractice] = useState(null);

  const load = useCallback(() => {
    setFailed(false);
    loadPool().then(setItems, () => setFailed(true));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const number = puzzleNumber(today);
  const schedule = useMemo(() => (items ? buildSchedule(items, today) : []), [items, today]);
  const range = useMemo(() => (items ? monthRange(items) : null), [items]);
  const entry = schedule.length ? schedule[schedule.length - 1] : null;
  const canPractice = schedule.length > 1;

  const openPractice = () => {
    setMode('latihan');
    if (!practice) setPractice(randomPast(schedule));
  };
  const onMode = (m) => (m === 'latihan' ? openPractice() : setMode('harian'));

  let body;
  if (number < 1) {
    body = (
      <Note title={number === 0 ? 'Teka-teki pertama terbuka besok.' : 'Teka-teki pertama segera terbuka.'}>
        Kapan Ini? #1 terbuka {fmt(dayFmt, KAPAN_EPOCH)}, pukul 00.00 WIB. Setiap hari ada satu foto arsip Eli, mula-mula berupa mozaik kasar, dan kamu menebak bulan dan tahunnya.{' '}
        <Link to="/mini-games/memory" className="font-bold text-[color:var(--retro-burgundy)] underline">
          Sambil menunggu, main Pasangkan Momen
        </Link>
        .
      </Note>
    );
  } else if (failed) {
    body = (
      <Note title="Arsip foto gagal dimuat.">
        Periksa koneksimu, lalu coba lagi.
        <button type="button" onClick={load} className={`${btnPrimary} mt-4`}>
          Coba lagi
        </button>
      </Note>
    );
  } else if (!items) {
    body = (
      <p role="status" className="mt-6 text-sm font-bold text-[color:var(--retro-text-secondary)]">
        <i className="ri-loader-4-line mr-2 inline-block animate-spin" aria-hidden="true" />
        Memuat arsip…
      </p>
    );
  } else if (!range || !entry?.photo) {
    body = <Note title="Belum ada foto.">Arsip belum punya foto bertanggal untuk teka-teki ini.</Note>;
  } else if (mode === 'harian') {
    body = <Harian key={entry.date} entry={entry} items={items} range={range} clock={clock} canPractice={canPractice} onPractice={openPractice} />;
  } else {
    body = (
      <Latihan
        key={practice ? practice.number : 'none'}
        entry={practice}
        items={items}
        range={range}
        onAnother={() => setPractice(randomPast(schedule, practice?.number))}
        onDaily={() => setMode('harian')}
      />
    );
  }

  return (
    <Shell mode={mode} onMode={onMode} showTabs={number >= 1 && Boolean(entry?.photo)}>
      {body}
    </Shell>
  );
};

export default KapanIni;
