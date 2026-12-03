/**
 * Top 10 Lagu Eli — /mini-games/top-lagu, edisi 2026.
 *
 * The sorter layer of idea #4 ("Request Hour Eli") in reports/Ide mini game
 * baru: pick one of two unit songs Eli performed in theater until your own
 * Top 10 is known, then share it as a 9:16 poster. Songs only, never
 * members; titles only, no audio and no lyrics. Every fact on a song is
 * counted from the theater show log.
 *
 * Logic (pool, bracket, facts, poster layout) lives in lib/songSorter.js;
 * this file is the UI, the poster canvas and the share buttons. Progress is
 * just the answers so far, kept in this browser so a sort can be resumed.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { countPlay } from '../lib/playCounter';
import { sfx } from '../lib/gameSfx';
import { hashSeed } from '../lib/memoryGame';
import { claimGameBuah } from '../lib/gameRewards';
import { canvasToBlob, shareOrDownload } from '../lib/storyCard';
import { formatDateId } from '../lib/rekap';
import {
  EDITION,
  POSTER_H,
  POSTER_SANS,
  POSTER_SERIF,
  POSTER_W,
  SHOW_LOG_URL,
  TOP_LAGU_PATH,
  buildSongPool,
  loadProgress,
  poolKey,
  posterLayout,
  rankingEntries,
  saveProgress,
  shareText,
  songYears,
  sorterState,
  worstCase,
} from '../lib/songSorter';
import { BuahNote, ResultShare } from '../components/minigames/ResultShare';
import { Celebration, SoundToggle, scrollToEl } from '../components/minigames/shared';
import '../components/minigames/memory.css'; // the confetti
import './topLagu.css';

const PAGE_URL = pageUrl(TOP_LAGU_PATH);
const POSTER_FILE = `top-10-lagu-eli-${EDITION}.png`;
const NONE = []; // one empty list, so effects keyed on the result don't rerun on every pick

const btn = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-black uppercase tracking-wider transition-colors disabled:opacity-50';
const primary = `${btn} bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] hover:bg-[color:var(--retro-burgundy-light)]`;
const secondary = `${btn} border border-[color:var(--retro-burgundy)]/30 text-[color:var(--retro-burgundy)] hover:bg-[color:var(--retro-burgundy)]/5`;
const quiet = 'inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-sm font-bold text-[color:var(--retro-text-secondary)] hover:text-[color:var(--retro-burgundy)] disabled:opacity-40';

/** ['A'] → 'A', ['A', 'B'] → 'A dan B', more → 'A, B, dan 2 lagu lain'. */
const joinTitles = (titles) => {
  if (titles.length <= 1) return titles.join('');
  if (titles.length === 2) return `${titles[0]} dan ${titles[1]}`;
  return `${titles[0]}, ${titles[1]}, dan ${titles.length - 2} lagu lain`;
};

// ── Poster ───────────────────────────────────────────────────────────

const roundBox = (ctx, { x, y, w, h, r }) => {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
};

/** Paint posterLayout()'s shapes; each one restores the canvas state after itself. */
const paintPoster = (ctx, ops) => {
  for (const op of ops) {
    ctx.save();
    ctx.globalAlpha = op.alpha ?? 1;
    if (op.type === 'bg') {
      const g = ctx.createLinearGradient(0, 0, 0, POSTER_H);
      g.addColorStop(0, op.from);
      g.addColorStop(1, op.to);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, POSTER_W, POSTER_H);
    } else if (op.type === 'panel') {
      roundBox(ctx, op);
      ctx.fillStyle = op.color;
      ctx.fill();
    } else if (op.type === 'frame') {
      roundBox(ctx, op);
      ctx.strokeStyle = op.color;
      ctx.lineWidth = op.width;
      ctx.stroke();
    } else if (op.type === 'line') {
      ctx.beginPath();
      ctx.moveTo(op.x1, op.y1);
      ctx.lineTo(op.x2, op.y2);
      ctx.strokeStyle = op.color;
      ctx.lineWidth = op.width;
      ctx.stroke();
    } else if (op.type === 'text') {
      ctx.font = op.font;
      ctx.fillStyle = op.color;
      ctx.textAlign = op.align;
      ctx.textBaseline = 'alphabetic';
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${op.spacing}px`;
      ctx.fillText(op.text, op.x, op.y);
    }
    ctx.restore();
  }
};

/** The poster as a PNG Blob, drawn before any tap so sharing needs no await. */
const drawPoster = async (spec) => {
  try {
    await Promise.all([document.fonts?.load(`900 120px ${POSTER_SERIF}`), document.fonts?.load(`800 40px ${POSTER_SANS}`)]);
  } catch {
    /* fall back to the system fonts */
  }
  const canvas = document.createElement('canvas');
  canvas.width = POSTER_W;
  canvas.height = POSTER_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d unavailable');
  const measure = (text, font) => {
    ctx.font = font;
    return ctx.measureText(text).width;
  };
  paintPoster(ctx, posterLayout(spec, measure).ops);
  return canvasToBlob(canvas);
};

// ── Pieces ───────────────────────────────────────────────────────────

const Shell = ({ children }) => (
  <div className="min-h-screen bg-[color:var(--retro-bg-primary)] px-4 pb-20 pt-24 sm:px-6 sm:pt-28">
    <Seo {...PAGES.topLagu} />
    <div className="mx-auto max-w-3xl">
      <Link to="/mini-games" className="inline-flex min-h-[44px] items-center gap-1 text-xs font-black uppercase tracking-[0.2em] text-[color:var(--retro-burgundy)]">
        <i className="ri-arrow-left-line" aria-hidden="true" /> Mini games
      </Link>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="font-header text-3xl font-black tracking-tight text-[color:var(--retro-text-primary)] sm:text-5xl">Top 10 Lagu Eli</h1>
        <span className="rounded-full bg-[color:var(--retro-burgundy)] px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em] text-[color:var(--retro-cream)]">edisi {EDITION}</span>
      </div>
      {children}
    </div>
  </div>
);

const Intro = ({ songs, asOf, onStart }) => {
  const alphabetical = useMemo(() => [...songs].sort((a, b) => a.title.localeCompare(b.title)), [songs]);
  const facts = [
    ['ri-music-2-line', `${songs.length} lagu unit`, 'semua yang tercatat di show log'],
    ['ri-arrow-left-right-line', `paling banyak ${worstCase(songs.length)} pilihan`, 'sering lebih sedikit'],
    ['ri-save-line', 'bisa dilanjut nanti', 'tersimpan di browser ini'],
  ];
  return (
    <>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[color:var(--retro-text-secondary)] sm:text-base">
        Dari {songs.length} lagu unit yang pernah Eli bawakan di teater, mana yang paling dekat di hatimu? Pilih satu dari dua lagu sampai Top 10-mu
        terbentuk, lalu bagikan posternya.
      </p>
      <div className="mt-6 rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-white p-5 sm:p-7">
        <ul className="grid gap-4 sm:grid-cols-3">
          {facts.map(([icon, title, sub]) => (
            <li key={icon} className="flex items-start gap-3">
              <i className={`${icon} mt-0.5 text-lg text-[color:var(--retro-burgundy)]`} aria-hidden="true" />
              <span>
                <b className="block text-sm text-[color:var(--retro-text-primary)]">{title}</b>
                <span className="text-xs text-[color:var(--retro-text-muted)]">{sub}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" className={primary} onClick={onStart}>
            Mulai memilih
          </button>
          <SoundToggle />
        </div>
        <p className="mt-5 text-xs leading-relaxed text-[color:var(--retro-text-muted)]">
          Tombol &ldquo;Dua-duanya suka&rdquo; menaruh dua lagu di peringkat yang sama. Fakta tiap lagu dihitung dari show log teater Armeniaca
          {asOf ? `, data hingga ${formatDateId(asOf)}` : ''}.
        </p>
      </div>
      <details className="mt-4 rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-white/60 px-5">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-bold text-[color:var(--retro-text-primary)]">Lihat {songs.length} lagunya</summary>
        <ul className="grid gap-x-6 gap-y-2 pb-5 pt-1 sm:grid-cols-2">
          {alphabetical.map((s) => (
            <li key={s.id} className="text-sm leading-snug text-[color:var(--retro-text-primary)]">
              <b>{s.title}</b>
              <span className="text-xs text-[color:var(--retro-text-muted)]"> · {[s.setlist, songYears(s)].filter(Boolean).join(' · ')}</span>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
};

const SongCard = ({ song, group, byId, onPick }) => {
  const others = group.slice(1).map((id) => byId.get(id)?.title).filter(Boolean);
  return (
    <button
      type="button"
      onClick={onPick}
      className="tl-in group flex min-h-[124px] w-full flex-col rounded-2xl border border-[color:var(--retro-brown-dark)]/15 bg-white p-4 text-left shadow-sm transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-[color:var(--retro-burgundy)]/50 hover:shadow-md active:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--retro-gold)] sm:min-h-[200px] sm:p-5"
    >
      <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[color:var(--retro-text-muted)]">
        {[song.setlist, songYears(song)].filter(Boolean).join(' · ')}
      </span>
      <span className="mt-2 font-header text-2xl font-black leading-tight text-[color:var(--retro-text-primary)] sm:text-3xl">{song.title}</span>
      {others.length > 0 && <span className="mt-1 text-xs font-bold text-[color:var(--retro-burgundy)]">seri dengan {joinTitles(others)}</span>}
      <span className="mt-auto flex items-end justify-between gap-2 pt-3">
        {song.editionCount > 0 ? (
          <span className="rounded-full bg-[color:var(--retro-gold)]/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#7a5a14]">dibawakan di {EDITION}</span>
        ) : (
          <span />
        )}
        <span className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider text-[color:var(--retro-burgundy)] sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">
          Pilih <i className="ri-arrow-right-line" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
};

const Sorter = ({ state, byId, onPick, onUndo, onRestart }) => {
  const [confirm, setConfirm] = useState(false);
  const [a, b] = state.pending;
  const [groupA, groupB] = state.pendingGroups;
  const pct = Math.round(state.progress * 100);
  return (
    <section aria-labelledby="tl-question" className="mt-6">
      <div className="flex items-baseline justify-between gap-3 text-xs font-black text-[color:var(--retro-text-muted)]">
        <span>Pilihan ke-{state.answered + 1}</span>
        <span>paling banyak {state.left} lagi</span>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-[color:var(--retro-brown-dark)]/10"
        role="progressbar"
        aria-label="Progres menuju Top 10"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <span className="block h-full rounded-full bg-[color:var(--retro-burgundy)] motion-safe:transition-[width] motion-safe:duration-300" style={{ width: `${pct}%` }} />
      </div>

      <h2 id="tl-question" className="mt-6 font-header text-xl font-black text-[color:var(--retro-text-primary)] sm:text-2xl">
        Mana yang lebih kamu suka?
      </h2>
      <p className="sr-only" aria-live="polite">
        {byId.get(a)?.title} atau {byId.get(b)?.title}
      </p>
      {/* Keyed by the question, so each new pair settles in (topLagu.css). */}
      <div key={`${state.answered}:${a}:${b}`} className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-stretch sm:gap-3">
        <SongCard song={byId.get(a)} group={groupA} byId={byId} onPick={() => onPick('a')} />
        <span aria-hidden="true" className="self-center justify-self-center text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
          atau
        </span>
        <SongCard song={byId.get(b)} group={groupB} byId={byId} onPick={() => onPick('b')} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onPick('t')} className={`${secondary} flex-1 sm:flex-none`}>
          <i className="ri-heart-3-line" aria-hidden="true" /> Dua-duanya suka
        </button>
        <button type="button" onClick={onUndo} disabled={state.answered === 0} className={quiet}>
          <i className="ri-arrow-go-back-line" aria-hidden="true" /> Batal
        </button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--retro-brown-dark)]/10 pt-4">
        <p className="hidden text-xs text-[color:var(--retro-text-muted)] sm:block">Keyboard: ← → pilih · T dua-duanya · Backspace batal</p>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {confirm ? (
            <>
              <span className="text-xs font-bold text-[color:var(--retro-text-secondary)]">Pilihanmu akan hilang.</span>
              <button type="button" className={quiet} onClick={onRestart}>
                Ya, ulang
              </button>
              <button type="button" className={quiet} onClick={() => setConfirm(false)}>
                Tidak
              </button>
            </>
          ) : (
            <button type="button" className={quiet} onClick={() => setConfirm(true)}>
              <i className="ri-restart-line" aria-hidden="true" /> Mulai dari awal
            </button>
          )}
          <SoundToggle />
        </div>
      </div>
      <p className="mt-2 text-xs text-[color:var(--retro-text-muted)]">Pilihanmu tersimpan otomatis di browser ini, jadi bisa dilanjut nanti.</p>
    </section>
  );
};

const Chips = ({ e, dark }) =>
  e.tied || e.inEdition ? (
    <span className="mt-1.5 flex flex-wrap gap-1.5">
      {e.tied && (
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${dark ? 'bg-white/15' : 'bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)]'}`}>seri</span>
      )}
      {e.inEdition && (
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${dark ? 'bg-white/15 text-[color:var(--retro-gold-light)]' : 'bg-[color:var(--retro-gold)]/15 text-[#7a5a14]'}`}>
          dibawakan di {EDITION}
        </span>
      )}
    </span>
  ) : null;

const ResultRow = ({ e, first }) =>
  first ? (
    <li className="flex items-center gap-4 rounded-2xl bg-[color:var(--retro-burgundy)] p-5 text-[color:var(--retro-cream)] shadow-sm">
      <span className="font-header text-6xl font-black leading-none text-[color:var(--retro-gold-light)]">{e.rank}</span>
      <span className="min-w-0">
        <span className="block text-[10px] font-black uppercase tracking-[0.25em] text-[color:var(--retro-gold-light)]">
          <i className="ri-vip-crown-2-line mr-1" aria-hidden="true" />
          Nomor satumu
        </span>
        <span className="mt-1 block font-header text-2xl font-black leading-tight sm:text-3xl">{e.title}</span>
        <span className="mt-1 block text-sm text-[color:var(--retro-cream)]/85">{e.fact}</span>
        <Chips e={e} dark />
      </span>
    </li>
  ) : (
    <li className="flex items-center gap-4 rounded-xl border border-[color:var(--retro-brown-dark)]/10 bg-white px-4 py-3">
      <span className="w-8 shrink-0 text-right font-header text-2xl font-black text-[color:var(--retro-burgundy)]">{e.rank}</span>
      <span className="min-w-0">
        <span className="block font-header text-lg font-black leading-snug text-[color:var(--retro-text-primary)]">{e.title}</span>
        <span className="block text-xs text-[color:var(--retro-text-secondary)]">{e.fact}</span>
        <Chips e={e} />
      </span>
    </li>
  );

const Result = ({ entries, cutTitles, poster, posterSaved, onPoster, text, claim, fresh, onAgain, onUndo, asOf }) => (
  <section aria-labelledby="tl-result" className="relative mt-6">
    {fresh && <Celebration />}
    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]">Top 10-mu · edisi {EDITION}</p>
    <h2 id="tl-result" className="mt-1 font-header text-3xl font-black leading-tight text-[color:var(--retro-text-primary)] sm:text-4xl">
      Ini lagu-lagu Eli versimu.
    </h2>
    <BuahNote claim={claim} />

    <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1fr)_260px] md:items-start">
      <div>
        <ol className="space-y-2">
          {entries.map((e, i) => (
            <ResultRow key={e.id} e={e} first={i === 0} />
          ))}
        </ol>
        {cutTitles.length > 0 && (
          <p className="mt-3 text-xs leading-relaxed text-[color:var(--retro-text-muted)]">
            Posisi {entries[entries.length - 1].rank} juga seri dengan {joinTitles(cutTitles)}. Yang tampil dipilih dari yang lebih sering Eli bawakan.
          </p>
        )}
      </div>

      <aside className="md:sticky md:top-28">
        <div className="mx-auto aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-xl bg-[color:var(--retro-burgundy)] shadow-lg">
          {poster?.href ? (
            <img src={poster.href} alt="Poster Top 10 Lagu Eli versimu, ukuran story" className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center p-6 text-center text-sm text-[color:var(--retro-cream)]/85" role="status">
              {poster?.error ? 'Poster gagal dibuat. Coba muat ulang halaman.' : 'Menyiapkan poster…'}
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={onPoster} disabled={!poster?.blob} className={primary}>
            <i className="ri-image-line" aria-hidden="true" />
            {posterSaved ? 'Tersimpan' : poster?.blob ? 'Poster' : 'Menyiapkan…'}
          </button>
          <ResultShare text={text} />
        </div>
        <p className="mt-2 text-center text-xs leading-relaxed text-[color:var(--retro-text-muted)]">
          Poster 1080×1920, pas untuk story. Di HP bisa juga tekan lama gambarnya untuk menyimpan.
        </p>
      </aside>
    </div>

    <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[color:var(--retro-brown-dark)]/10 pt-5">
      <button type="button" onClick={onAgain} className={secondary}>
        <i className="ri-restart-line" aria-hidden="true" /> Ulang lagi
      </button>
      <button type="button" onClick={onUndo} className={quiet}>
        <i className="ri-arrow-go-back-line" aria-hidden="true" /> Ubah pilihan terakhir
      </button>
      <Link to="/rekap-2026" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[color:var(--retro-burgundy)] underline sm:ml-auto">
        <i className="ri-calendar-2-line" aria-hidden="true" /> Rekap 2026 Eli
      </Link>
    </div>
    <p className="mt-3 text-xs text-[color:var(--retro-text-muted)]">
      Fakta dari show log teater Armeniaca{asOf ? `, data hingga ${formatDateId(asOf)}` : ''}. Karya penggemar, bukan resmi JKT48.
    </p>
  </section>
);

// ── Page ─────────────────────────────────────────────────────────────

const TopLagu = () => {
  const [log, setLog] = useState(null);
  const [logError, setLogError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [run, setRun] = useState(null); // { seed, picks } once a sort has started
  const [restored, setRestored] = useState(false);
  const [finish, setFinish] = useState(null); // { claim } when a Top 10 was finished on this visit
  const [poster, setPoster] = useState(null); // { blob, href } | { error: true }
  const [posterSaved, setPosterSaved] = useState(false);
  const countedRef = useRef(false);
  const lockRef = useRef(0);
  const areaRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setLogError(false);
    fetch(SHOW_LOG_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((doc) => {
        if (!cancelled) setLog(doc);
      })
      .catch(() => {
        if (!cancelled) setLogError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const songs = useMemo(() => (log ? buildSongPool(log) : []), [log]);
  const byId = useMemo(() => new Map(songs.map((s) => [s.id, s])), [songs]);
  const ids = useMemo(() => songs.map((s) => s.id), [songs]);
  const pool = useMemo(() => poolKey(ids), [ids]);
  // Inside a tie, the song Eli performed more often is listed first.
  const tiebreak = useCallback(
    (x, y) => (byId.get(y)?.count || 0) - (byId.get(x)?.count || 0) || String(byId.get(x)?.title).localeCompare(String(byId.get(y)?.title)),
    [byId],
  );

  // Resume a sort saved for this same pool of songs.
  useEffect(() => {
    if (!log) return;
    const saved = ids.length ? loadProgress(pool) : null;
    if (saved) {
      const s = sorterState(ids, saved.seed, saved.picks);
      setRun({ seed: saved.seed, picks: saved.picks.slice(0, s.answered) });
    }
    setRestored(true);
  }, [log, ids, pool]);

  const state = useMemo(() => (run && ids.length ? sorterState(ids, run.seed, run.picks, { tiebreak }) : null), [ids, run, tiebreak]);
  const entries = useMemo(() => (state?.done ? rankingEntries(state, byId) : NONE), [state, byId]);
  const cutTitles = useMemo(() => (state?.done ? state.cut.map((id) => byId.get(id)?.title || id) : NONE), [state, byId]);
  const text = useMemo(() => shareText(entries, PAGE_URL), [entries]);
  const asOf = log?.asOfDate || null;

  // Draw the poster as soon as the Top 10 shows, so the tap can share it at once.
  useEffect(() => {
    if (!entries.length) {
      setPoster(null);
      return undefined;
    }
    let alive = true;
    setPoster(null);
    setPosterSaved(false);
    drawPoster({ entries, url: PAGE_URL, asOf, poolSize: ids.length })
      .then((blob) => {
        if (alive) setPoster({ blob, href: URL.createObjectURL(blob) });
      })
      .catch(() => {
        if (alive) setPoster({ error: true });
      });
    return () => {
      alive = false;
    };
  }, [entries, asOf, ids.length]);
  useEffect(
    () => () => {
      if (poster?.href) URL.revokeObjectURL(poster.href);
    },
    [poster],
  );

  const save = (picks, top = null) => {
    setRun({ seed: run.seed, picks });
    saveProgress({ pool, seed: run.seed, picks, top });
  };

  const start = () => {
    const seed = hashSeed(`top-lagu:${Date.now()}:${Math.random()}`);
    setFinish(null);
    setRun({ seed, picks: '' });
    saveProgress({ pool, seed, picks: '' });
    requestAnimationFrame(() => scrollToEl(areaRef.current, -88));
  };

  const pick = (answer) => {
    if (!state?.pending) return;
    // A quick double tap must not answer the next pair too.
    const now = Date.now();
    if (now < lockRef.current) return;
    lockRef.current = now + 180;
    if (!countedRef.current) {
      countedRef.current = true;
      countPlay('sorter');
    }
    const picks = run.picks.slice(0, state.answered) + answer;
    const next = sorterState(ids, run.seed, picks, { tiebreak });
    if (next.done) {
      save(picks, byId.get(next.ranking[0]?.id)?.title);
      setFinish({ claim: claimGameBuah('sorter', 1) });
      sfx('win');
      requestAnimationFrame(() => scrollToEl(areaRef.current, -88));
    } else {
      save(picks);
      sfx(answer === 't' ? 'match' : 'flip');
    }
  };

  const undo = () => {
    if (!state || state.answered === 0) return;
    sfx('swap');
    setFinish(null);
    save(run.picks.slice(0, state.answered - 1));
  };

  // Keyboard: ← → pick, T tie, Backspace undo (only while a question waits).
  useEffect(() => {
    if (!state?.pending) return undefined;
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      const key = e.key;
      if (key === 'ArrowLeft') pick('a');
      else if (key === 'ArrowRight') pick('b');
      else if (key === 't' || key === 'T') pick('t');
      else if (key === 'Backspace') undo();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const sharePoster = () => {
    if (!poster?.blob) return;
    if (shareOrDownload(poster.blob, POSTER_FILE, 'Top 10 Lagu Eli') === 'downloaded') setPosterSaved(true);
  };

  if (!log) {
    return (
      <Shell>
        {logError ? (
          <div className="mt-6 rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-white p-6">
            <p className="font-bold text-[color:var(--retro-text-primary)]">
              <i className="ri-error-warning-line mr-1.5 text-[color:var(--retro-burgundy)]" aria-hidden="true" />
              Daftar lagu belum bisa dimuat.
            </p>
            <button type="button" className={`${secondary} mt-4`} onClick={() => setAttempt((x) => x + 1)}>
              Coba lagi
            </button>
          </div>
        ) : (
          <p className="mt-6 text-sm text-[color:var(--retro-text-secondary)]" role="status">
            <i className="ri-loader-4-line mr-2 inline-block animate-spin" aria-hidden="true" />
            Membuka show log…
          </p>
        )}
      </Shell>
    );
  }

  if (songs.length < 2) {
    return (
      <Shell>
        <p className="mt-6 text-sm text-[color:var(--retro-text-secondary)]">Show log belum memuat cukup lagu unit untuk dipilih.</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <div ref={areaRef}>
        {!restored ? null : !state ? (
          <Intro songs={songs} asOf={asOf} onStart={start} />
        ) : state.done ? (
          <Result
            entries={entries}
            cutTitles={cutTitles}
            poster={poster}
            posterSaved={posterSaved}
            onPoster={sharePoster}
            text={text}
            claim={finish?.claim}
            fresh={Boolean(finish)}
            onAgain={start}
            onUndo={undo}
            asOf={asOf}
          />
        ) : (
          <Sorter key={run.seed} state={state} byId={byId} onPick={pick} onUndo={undo} onRestart={start} />
        )}
      </div>
    </Shell>
  );
};

export default TopLagu;
