/**
 * Tebak Momen — /mini-games/tebak-momen.
 *
 * "Eli said this in a live: on which day?" Five questions from Eli Notes
 * quotes. After each answer the note's story is shown, so the game is a
 * way back into the moment, not just a score (docs/prinsip-armeniaca.md).
 * Opens once Eli Notes has enough quoted notes (QUIZ_MIN_NOTES).
 *
 * Two modes: "Harian" (the same five for everyone each WIB day, saved,
 * shareable, part of "Hari ini" and the arcade streak; lib/tebakHarian.js)
 * and "Latihan" (a fresh random set as often as you like, nothing saved).
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { useEliNotes } from '../hooks/useEliNotes';
import { MOODS, PLATFORMS, QUIZ_MIN_NOTES, buildQuiz, fmtMinute, quizPool } from '../lib/eliNotes';
import { countPlay } from '../lib/playCounter';
import { saveTebakProgress, saveTebakResult, tebakScore, tebakShareText, tebakStats, tebakToday } from '../lib/tebakHarian';
import { markDayDone } from '../lib/arcadeStreak';
import { claimGameBuah } from '../lib/gameRewards';
import { BuahNote, ResultShare, StreakNote } from '../components/minigames/ResultShare';

const ROUNDS = 5;
const dateFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const prettyDate = (iso) => dateFmt.format(new Date(`${iso}T00:00:00Z`));
const shortFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortDate = (iso) => shortFmt.format(new Date(`${iso}T00:00:00Z`));
const EMOTE_WIN = `/EmoteLabs/${encodeURI('Arme_Score (10 Point)_2026-05-27-07-50-54.webp')}`;
const EMOTE_PLAY = `/EmoteLabs/${encodeURI('Arme_Lightstick 2_2026-05-27-07-49-14.webp')}`;

const verdict = (score, total) =>
  score === total ? 'Ingatanmu soal live Eli tajam sekali.' : score >= total / 2 ? 'Lumayan! Beberapa momen memang gampang terlewat.' : 'Tidak apa-apa, sekarang kamu tahu cerita di balik momen-momen itu.';

const Shell = ({ children, mode, setMode, showTabs }) => (
  <div className="min-h-screen bg-[color:var(--retro-bg-primary)] pb-20 pt-24 sm:pt-28 px-4 sm:px-6">
    <Seo {...PAGES.tebakMomen} />
    <div className="max-w-2xl mx-auto">
      <Link to="/mini-games" className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-[0.2em] text-[color:var(--retro-burgundy)]">
        <i className="ri-arrow-left-line" /> Mini games
      </Link>
      <h1 className="mt-3 font-header text-3xl sm:text-5xl font-black tracking-tight text-[color:var(--retro-text-primary)]">Tebak Momen</h1>
      {showTabs && (
        <div className="mt-4 inline-flex rounded-full border border-[color:var(--retro-brown-dark)]/15 bg-white p-1" role="tablist" aria-label="Mode">
          {[['harian', 'Harian'], ['latihan', 'Latihan']].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`min-h-[40px] px-5 rounded-full text-xs font-black uppercase tracking-wider transition-colors ${
                mode === id ? 'bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]' : 'text-[color:var(--retro-text-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {children}
    </div>
  </div>
);

const btn = 'min-h-[44px] px-6 py-2.5 rounded-full text-sm font-black uppercase tracking-wider bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] hover:bg-[color:var(--retro-burgundy-light)]';

/** One question with its options and, once answered, the story behind it. */
const Question = ({ q, index, total, score, picked, onPick, onNext, caption }) => {
  const answered = picked !== null;
  return (
    <>
      <p className="mt-4 text-sm text-[color:var(--retro-text-secondary)]">{caption}</p>
      <p className="mt-2 text-xs font-black text-[color:var(--retro-text-muted)]">Soal {index + 1} dari {total} · skor {score}</p>
      <blockquote
        className="mt-2 rounded-2xl bg-white border border-[color:var(--retro-brown-dark)]/10 p-6 font-header text-2xl sm:text-3xl italic leading-snug text-[color:var(--retro-text-primary)]"
        style={{ borderTop: `4px solid ${MOODS[q.note.mood]?.tone || 'var(--retro-burgundy)'}` }}
      >
        “{q.note.quote}”
      </blockquote>

      <ul className="mt-4 grid gap-2">
        {q.options.map((d) => {
          const state = !answered ? 'idle' : d === q.answer ? 'right' : d === picked ? 'wrong' : 'idle';
          return (
            <li key={d}>
              <button
                type="button"
                onClick={() => onPick(d)}
                disabled={answered}
                className={`w-full min-h-[48px] text-left rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
                  state === 'right' ? 'bg-[#2f5d3f] border-[#2f5d3f] text-white'
                    : state === 'wrong' ? 'bg-[color:var(--retro-burgundy)] border-[color:var(--retro-burgundy)] text-white'
                      : 'bg-white border-[color:var(--retro-brown-dark)]/15 text-[color:var(--retro-text-primary)] hover:border-[color:var(--retro-burgundy)]/50'
                }`}
              >
                {prettyDate(d)}
                {state === 'right' && <i className="ri-check-line ml-2" />}
                {state === 'wrong' && <i className="ri-close-line ml-2" />}
              </button>
            </li>
          );
        })}
      </ul>

      {answered && (
        <div className="mt-5 rounded-2xl bg-white border border-[color:var(--retro-brown-dark)]/10 p-5" aria-live="polite">
          <p className="text-xs font-black text-[color:var(--retro-text-muted)]">
            {picked === q.answer ? 'Benar!' : 'Hampir.'} {PLATFORMS[q.note.platform]} · {prettyDate(q.note.date)} · menit {fmtMinute(q.note.at)}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[color:var(--retro-text-primary)]">{q.note.story}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className={btn} onClick={onNext}>
              {index + 1 < total ? 'Soal berikutnya' : 'Lihat skor'}
            </button>
            <Link to={`/eli-notes/${q.note.id}`} className="text-sm font-bold underline text-[color:var(--retro-burgundy)]">Buka catatannya</Link>
          </div>
        </div>
      )}
    </>
  );
};

const Marks = ({ marks }) => (
  <p className="mt-3 flex gap-1.5" aria-label={`${tebakScore(marks)} dari ${marks.length} benar`}>
    {[...marks].map((c, i) => (
      <span
        key={i}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm ${c === '1' ? 'bg-[#2f5d3f]' : 'bg-[color:var(--retro-cream)]/25'}`}
        aria-hidden="true"
      >
        <i className={c === '1' ? 'ri-check-line' : 'ri-close-line'} />
      </span>
    ))}
  </p>
);

// ── Harian ───────────────────────────────────────────────────────────

const Harian = ({ notes, onPractice }) => {
  const [daily, setDaily] = useState(() => tebakToday(notes));
  const [round, setRound] = useState(() => daily.marks.length);
  const [picked, setPicked] = useState(null);
  const [after, setAfter] = useState(null);
  const url = pageUrl(PAGES.tebakMomen.path);

  // Past midnight WIB with the tab open: start the new day's set.
  useEffect(() => {
    const t = setInterval(() => {
      const next = tebakToday(notes);
      if (next.today !== daily.today) {
        setDaily(next);
        setRound(next.marks.length);
        setPicked(null);
        setAfter(null);
      }
    }, 60000);
    return () => clearInterval(t);
  }, [notes, daily.today]);

  const { today, quiz, marks, result } = daily;

  const finish = (all) => {
    saveTebakResult(today, all);
    const s = tebakScore(all);
    setAfter({ streak: markDayDone(), claim: claimGameBuah('tebak', s === quiz.length ? 2 : 1) });
    setDaily((d) => ({ ...d, result: all }));
  };

  // Every question answered but the tab closed before "Lihat skor": finish now.
  useEffect(() => {
    if (!result && quiz.length && marks.length >= quiz.length) finish(marks);
  }, [result, quiz.length, marks]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!quiz.length) {
    return (
      <div className="mt-6 rounded-2xl bg-white border border-[color:var(--retro-brown-dark)]/10 p-6">
        <p className="text-sm text-[color:var(--retro-text-secondary)]">Soal harian belum bisa disusun dari catatan yang ada. Coba mode Latihan dulu.</p>
        <button type="button" className={`${btn} mt-4`} onClick={onPractice}>Main Latihan</button>
      </div>
    );
  }

  if (result) {
    const score = tebakScore(result);
    const stats = tebakStats();
    return (
      <div className="mt-6 rounded-2xl bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] p-6 sm:p-8">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-gold-light)]">Harian · {shortDate(today)}</p>
        <p className="mt-2 font-header text-5xl font-black">{score} / {result.length}</p>
        <Marks marks={result} />
        <p className="mt-3 text-sm text-[color:var(--retro-cream)]/85">{verdict(score, result.length)}</p>
        <BuahNote claim={after?.claim} dark />
        <StreakNote streak={after?.streak} dark />
        <div className="mt-5 flex flex-wrap gap-3">
          <ResultShare
            dark
            text={tebakShareText({ wibDate: today, marks: result, url })}
            story={{ title: 'Tebak Momen', sub: `Harian · ${shortDate(today)}`, big: `${score}/${result.length}`, marks: [...result].map((c) => c === '1'), emote: score === result.length ? EMOTE_WIN : EMOTE_PLAY, url }}
            filename={`tebak-momen-${today}.png`}
            title="Tebak Momen"
          />
          <button type="button" onClick={onPractice} className="inline-flex min-h-[44px] items-center px-5 py-2 rounded-full text-sm font-black uppercase tracking-wider bg-[color:var(--retro-cream)] text-[color:var(--retro-burgundy)]">
            Main latihan
          </button>
        </div>
        <p className="mt-5 text-xs text-[color:var(--retro-cream)]/70">
          Soal harian baru setiap tengah malam WIB. Sudah main {stats.played} hari{stats.perfect ? ` · ${stats.perfect} kali sempurna` : ''}.
        </p>
      </div>
    );
  }

  const q = quiz[round];
  if (!q) return null; // finishing (see the effect above)
  const score = tebakScore(marks.slice(0, round + (picked !== null ? 1 : 0)));

  const pick = (d) => {
    if (picked !== null) return;
    countPlay('tebak');
    const next = marks + (d === q.answer ? '1' : '0');
    saveTebakProgress(today, quiz, next);
    setDaily((s) => ({ ...s, marks: next }));
    setPicked(d);
  };

  const next = () => {
    if (round + 1 < quiz.length) {
      setRound(round + 1);
      setPicked(null);
      return;
    }
    finish(marks);
  };

  return (
    <Question
      q={q}
      index={round}
      total={quiz.length}
      score={score}
      picked={picked}
      onPick={pick}
      onNext={next}
      caption={`Soal harian ${shortDate(today)}, sama untuk semua orang. Eli bilang ini di live hari apa?`}
    />
  );
};

// ── Latihan ──────────────────────────────────────────────────────────

const Latihan = ({ notes, onDaily }) => {
  const [seed, setSeed] = useState(0);
  // A new random set each time "Main lagi" bumps the seed.
  const quiz = useMemo(() => buildQuiz(notes, ROUNDS), [notes, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);

  if (round >= quiz.length) {
    return (
      <div className="mt-6 rounded-2xl bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] p-6 sm:p-8">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-gold-light)]">Latihan selesai</p>
        <p className="mt-2 font-header text-4xl font-black">{score} / {quiz.length}</p>
        <p className="mt-2 text-sm text-[color:var(--retro-cream)]/85">{verdict(score, quiz.length)}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className="min-h-[44px] px-6 py-2.5 rounded-full text-sm font-black uppercase tracking-wider bg-[color:var(--retro-cream)] text-[color:var(--retro-burgundy)]" onClick={() => { setSeed((x) => x + 1); setRound(0); setPicked(null); setScore(0); }}>
            Main lagi
          </button>
          <button type="button" onClick={onDaily} className="min-h-[44px] px-6 py-2.5 rounded-full text-sm font-black uppercase tracking-wider border border-[color:var(--retro-cream)]/40">Soal harian</button>
          <Link to="/eli-notes" className="inline-flex min-h-[44px] items-center px-6 py-2.5 rounded-full text-sm font-black uppercase tracking-wider border border-[color:var(--retro-cream)]/40">Baca Eli Notes</Link>
        </div>
      </div>
    );
  }

  const q = quiz[round];
  return (
    <Question
      q={q}
      index={round}
      total={quiz.length}
      score={score}
      picked={picked}
      onPick={(d) => {
        if (picked !== null) return;
        countPlay('tebak');
        setPicked(d);
        if (d === q.answer) setScore((x) => x + 1);
      }}
      onNext={() => { setRound((r) => r + 1); setPicked(null); }}
      caption="Latihan: soal acak, tidak disimpan. Eli bilang ini di live hari apa?"
    />
  );
};

// ── Page ─────────────────────────────────────────────────────────────

const TebakMomen = () => {
  const { notes, loading } = useEliNotes();
  const pool = useMemo(() => quizPool(notes), [notes]);
  const [mode, setMode] = useState('harian');

  if (loading) return <Shell><p className="mt-6 text-sm text-[color:var(--retro-text-secondary)]">Memuat…</p></Shell>;

  if (!pool.ready) {
    return (
      <Shell>
        <div className="mt-6 rounded-2xl bg-white border border-[color:var(--retro-brown-dark)]/10 p-6">
          <p className="font-header text-xl font-black text-[color:var(--retro-text-primary)]">Sebentar lagi.</p>
          <p className="mt-2 text-sm leading-relaxed text-[color:var(--retro-text-secondary)]">
            Tebak Momen dibuat dari kutipan di Eli Notes, dan butuh minimal {QUIZ_MIN_NOTES} catatan dari beberapa live yang berbeda.
            Sekarang baru ada {pool.quoted.length}. Sambil menunggu, baca{' '}
            <Link to="/eli-notes" className="font-bold underline text-[color:var(--retro-burgundy)]">Eli Notes</Link>.
          </p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell mode={mode} setMode={setMode} showTabs>
      {mode === 'harian'
        ? <Harian key="harian" notes={notes} onPractice={() => setMode('latihan')} />
        : <Latihan key="latihan" notes={notes} onDaily={() => setMode('harian')} />}
    </Shell>
  );
};

export default TebakMomen;
