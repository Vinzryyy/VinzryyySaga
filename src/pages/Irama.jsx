/**
 * Irama Eli — /mini-games/irama (docs/irama-eli.md).
 *
 * A rhythm game on the unit songs Eli performed in theater: apricot
 * blossoms fall in four lanes and are tapped on the beat, while Eli stands
 * on stage in that song's costume (Lemari Eli's commissioned art). The
 * song is Apple's 30-second preview of the official release, fetched when
 * the round starts; the notes are made from that audio as it loads
 * (lib/irama.js), so no song file or chart lives in this repo. After the
 * round comes the costume's story: games are a way back to the moment
 * (docs/prinsip-armeniaca.md). Best scores stay in this browser.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import { countPlay } from '../lib/playCounter';
import { claimGameBuah } from '../lib/gameRewards';
import { BuahNote } from '../components/minigames/ResultShare';
import { IRAMA_SONGS, songById } from '../data/irama';
import { LEMARI_ITEMS, thumbSrc } from '../data/lemari';
import {
  BEST_KEY,
  DIFFICULTIES,
  JUDGEMENTS,
  JUDGEMENT_ORDER,
  OFFSET_LIMIT,
  OPTIONS_KEY,
  SPEED_MAX,
  SPEED_MIN,
  cleanOptions,
  difficultyById,
  makeChart,
  openBest,
  readStored,
  recordBest,
  sealBest,
  writeStored,
} from '../lib/irama';
import IramaPlay from '../components/minigames/irama/IramaPlay';
import CostumeFigure, { lemariLinkFor } from '../components/minigames/irama/CostumeFigure';
import { audioContext, audioSupported, loadSong, releaseAudio, unlockAudio } from '../components/minigames/irama/audio';

const fmt = (n) => n.toLocaleString('id-ID');
const pct = (acc) => `${(acc * 100).toFixed(1).replace('.', ',')}%`;
const btn = 'inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-black uppercase tracking-wider transition-colors';
const primary = `${btn} bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] hover:bg-[color:var(--retro-burgundy-light)] disabled:opacity-50`;
const secondary = `${btn} border border-[color:var(--retro-burgundy)]/30 text-[color:var(--retro-burgundy)] hover:bg-[color:var(--retro-burgundy)]/5`;

const dressThumb = (set) => {
  const dress = LEMARI_ITEMS.find((i) => set.items.includes(i.id) && i.slot === 'dress');
  return dress ? thumbSrc(dress.file) : null;
};

/** `inert` while the stage covers the page: nothing behind it can be focused, tapped or reached with Tab. */
const Shell = ({ inert = false, children }) => (
  <div className="min-h-screen bg-[color:var(--retro-bg-primary)] px-4 pb-20 pt-24 sm:px-6 sm:pt-28">
    <Seo {...PAGES.irama} />
    <div className="mx-auto max-w-3xl" inert={inert}>
      <Link to="/mini-games" className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-[0.2em] text-[color:var(--retro-burgundy)]">
        <i className="ri-arrow-left-line" aria-hidden="true" /> Mini games
      </Link>
      {children}
    </div>
  </div>
);

const Credit = ({ song }) => (
  <>
    Cuplikan 30 detik · {song.by || 'rekaman resmi JKT48'} ({song.album}, {song.year}) ·{' '}
    <a href={song.link} target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-dotted underline-offset-2 hover:text-[color:var(--retro-burgundy)]">
      Apple Music
    </a>
  </>
);

const BestChips = ({ best }) => {
  const done = DIFFICULTIES.filter((d) => typeof best?.[d.id]?.grade === 'string');
  if (!done.length) return <span className="text-[11px] text-[color:var(--retro-text-muted)]">Belum dimainkan</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {done.map((d) => (
        <span key={d.id} className="rounded-full bg-[#f3e3cf] px-2 py-0.5 text-[10px] font-bold text-[#6b4a35]">
          {d.name} · {best[d.id].grade}
          {best[d.id].ap ? ' ✦' : best[d.id].fc ? ' ✓' : ''}
        </span>
      ))}
    </span>
  );
};

function SongPicker({ songId, setSongId, options, setOptions, best, onPlay, error }) {
  const [showSettings, setShowSettings] = useState(false);
  const song = songById(songId) || IRAMA_SONGS[0];
  return (
    <>
      <h1 className="mt-3 font-header text-3xl font-black tracking-tight text-[color:var(--retro-text-primary)] sm:text-5xl">Irama Eli</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[color:var(--retro-text-secondary)] sm:text-base">
        Ketuk irama unit song yang pernah Eli bawakan di teater, sementara Eli berdiri di panggung dengan kostum lagunya. Tiap lagu
        adalah cuplikan 30 detik dari rilisan resminya, dan bunga-bunga yang jatuh mengikuti nyanyiannya: tiap suku kata jadi bunga, nada panjang jadi pita.
      </p>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="Pilih lagu">
        {IRAMA_SONGS.map((s) => {
          const on = s.id === song.id;
          const thumb = dressThumb(s.set);
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSongId(s.id)}
                aria-pressed={on}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                  on ? 'border-[color:var(--retro-burgundy)] bg-white shadow-md' : 'border-[#d4a574]/40 bg-white/60 hover:bg-white'
                }`}
              >
                <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#fdf6ee]">
                  {thumb ? <img src={thumb} alt="" loading="lazy" className="h-full w-full object-contain" /> : <i className="ri-music-2-line text-2xl text-[#9a5b4a]" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-header text-lg font-black leading-tight text-[color:var(--retro-text-primary)]">{s.name}</span>
                  <span className="block truncate text-xs text-[color:var(--retro-text-secondary)]">
                    {s.title}
                    {s.by ? ` · ${s.by}` : ''}
                  </span>
                  <span className="mt-1.5 block">
                    <BestChips best={best[s.id]} />
                  </span>
                </span>
                {on && <i className="ri-checkbox-circle-fill text-xl text-[color:var(--retro-burgundy)]" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="sticky bottom-16 z-10 mt-6 rounded-2xl sm:bottom-3 border border-[#d4a574]/40 bg-[#fdf6ee]/95 p-4 shadow-lg backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-full bg-[#f3e3cf] p-1" role="radiogroup" aria-label="Tingkat">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={options.difficulty === d.id}
                onClick={() => setOptions({ ...options, difficulty: d.id })}
                className={`rounded-full px-3.5 py-1.5 text-xs font-black uppercase tracking-wider transition-colors ${
                  options.difficulty === d.id ? 'bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]' : 'text-[#6b4a35] hover:bg-white/70'
                }`}
              >
                {d.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            aria-expanded={showSettings}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#6b4a35] underline decoration-dotted underline-offset-2"
          >
            <i className="ri-settings-3-line" aria-hidden="true" /> Pengaturan
          </button>
          <button type="button" onClick={onPlay} className={`${primary} ml-auto`}>
            <i className="ri-play-fill" aria-hidden="true" /> Main
          </button>
        </div>
        <p className="mt-2 truncate text-xs text-[color:var(--retro-text-secondary)]">
          <b>{song.name}</b> · {difficultyById(options.difficulty).name}
        </p>
        {error && <p className="mt-2 text-sm font-bold text-[color:var(--retro-burgundy)]" role="alert">{error}</p>}
        {showSettings && (
          <div className="mt-4 grid gap-4 border-t border-[#d4a574]/30 pt-4 sm:grid-cols-2">
            <label className="block text-xs font-bold text-[#6b4a35]">
              Kecepatan bunga: {options.speed}
              <input
                type="range"
                min={SPEED_MIN}
                max={SPEED_MAX}
                step={1}
                value={options.speed}
                onChange={(e) => setOptions({ ...options, speed: Number(e.target.value) })}
                className="mt-2 w-full accent-[color:var(--retro-burgundy)]"
              />
              <span className="mt-1 block font-normal text-[color:var(--retro-text-muted)]">Makin besar, bunga jatuh makin cepat dan jaraknya makin renggang.</span>
            </label>
            <label className="block text-xs font-bold text-[#6b4a35]">
              Geser waktu: {options.offset > 0 ? '+' : ''}
              {options.offset} ms
              <input
                type="range"
                min={-OFFSET_LIMIT}
                max={OFFSET_LIMIT}
                step={5}
                value={options.offset}
                onChange={(e) => setOptions({ ...options, offset: Number(e.target.value) })}
                className="mt-2 w-full accent-[color:var(--retro-burgundy)]"
              />
              <span className="mt-1 block font-normal text-[color:var(--retro-text-muted)]">
                Kalau suara terdengar telat dari bunga (sering terjadi dengan earphone Bluetooth), geser ke plus. Hasil tiap ronde juga memberi saran.
              </span>
            </label>
          </div>
        )}
      </div>

      <section className="mt-8 grid gap-4 text-sm leading-relaxed text-[color:var(--retro-text-secondary)] sm:grid-cols-2">
        <div className="rounded-2xl border border-[#d4a574]/30 bg-white/60 p-4">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#9a5b4a]">Cara main</p>
          <p className="mt-2">
            Ketuk jalurnya saat bunga sampai di garis emas, atau tekan <b>D F J K</b> di keyboard. Pita panjang ditahan sampai ujungnya.
            Ronde selalu selesai sampai akhir lagu, tidak ada kalah.
          </p>
        </div>
        <div className="rounded-2xl border border-[#d4a574]/30 bg-white/60 p-4">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#9a5b4a]">Lagunya</p>
          <p className="mt-2">
            Diputar langsung dari Apple Music saat ronde dimulai; Armeniaca tidak menyimpan file lagu. <Credit song={song} />.
            Ilustrasi kostum: komisi Armeniaca.
          </p>
        </div>
      </section>
    </>
  );
}

function Result({ song, difficulty, result, record, options, onApplyOffset, onRetry, onPick, claim }) {
  const c = result.counts;
  // The shift the hint would apply, within the slider's range: no hint when it would change nothing.
  const nextOffset = cleanOptions({ ...options, offset: options.offset + result.lateBy }).offset;
  return (
    <>
      <p className="mt-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#9a5b4a]">
        Irama Eli · {difficulty.name}
      </p>
      <h1 className="mt-1 font-header text-3xl font-black tracking-tight text-[color:var(--retro-text-primary)] sm:text-4xl">{song.name}</h1>

      <div className="mt-5 grid gap-5 rounded-3xl border border-[#d4a574]/40 bg-white p-5 shadow-sm sm:grid-cols-[180px_1fr] sm:p-6">
        <div className="relative mx-auto w-40 sm:w-full">
          <CostumeFigure set={song.set} className="w-full" />
          <span className="absolute -right-1 top-2 flex h-16 w-16 items-center justify-center rounded-full bg-[color:var(--retro-burgundy)] font-header text-4xl font-black italic text-[color:var(--retro-cream)] shadow-lg ring-4 ring-white">
            {result.grade}
          </span>
        </div>
        <div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="font-header text-4xl font-black text-[color:var(--retro-text-primary)]">{fmt(result.score)}</p>
            <p className="text-sm font-bold text-[color:var(--retro-text-secondary)]">{pct(result.acc)}</p>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {record.isNew && <span className="rounded-full bg-[#f3c969] px-3 py-1 text-xs font-black text-[#3a2818]">Rekor baru!</span>}
            {result.ap ? (
              <span className="rounded-full bg-[color:var(--retro-burgundy)] px-3 py-1 text-xs font-black text-[color:var(--retro-cream)]">✦ Semua sempurna</span>
            ) : result.fc ? (
              <span className="rounded-full bg-[color:var(--retro-burgundy)] px-3 py-1 text-xs font-black text-[color:var(--retro-cream)]">✓ Kombo penuh</span>
            ) : null}
            <span className="rounded-full bg-[#f3e3cf] px-3 py-1 text-xs font-bold text-[#6b4a35]">
              Kombo terpanjang {result.maxCombo}
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
            {JUDGEMENT_ORDER.map((k) => (
              <div key={k} className="rounded-xl bg-[#fdf6ee] px-1 py-2">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#9a5b4a]">{JUDGEMENTS[k].label}</dt>
                <dd className="font-header text-xl font-black text-[color:var(--retro-text-primary)]">{c[k]}</dd>
              </div>
            ))}
          </dl>
          {result.lateBy !== 0 && nextOffset !== options.offset && (
            <p className="mt-4 rounded-xl bg-[#fdf6ee] p-3 text-xs leading-relaxed text-[#6b4a35]">
              Ketukanmu rata-rata {Math.abs(result.lateBy)} ms {result.lateBy > 0 ? 'setelah' : 'sebelum'} bunga sampai di garis.
              {' '}Kalau terasa begitu terus, geser waktunya.{' '}
              <button type="button" onClick={() => onApplyOffset(nextOffset)} className="font-bold text-[color:var(--retro-burgundy)] underline decoration-dotted underline-offset-2">
                Pakai {nextOffset > 0 ? '+' : ''}
                {nextOffset} ms
              </button>
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={onRetry} className={primary}>
              <i className="ri-restart-line" aria-hidden="true" /> Main lagi
            </button>
            <button type="button" onClick={onPick} className={secondary}>
              Pilih lagu lain
            </button>
          </div>
        </div>
      </div>
      <BuahNote claim={claim} />

      <aside className="mt-5 rounded-3xl border border-[#d4a574]/30 bg-[#fdf6ee] p-5 sm:p-6">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.3em] text-[#9a5b4a]">
          <i className="ri-history-line text-sm" aria-hidden="true" /> Cerita lagu · {song.name}
        </p>
        {song.set.about && <p className="mt-2 text-sm italic leading-relaxed text-[#6b4a35]">{song.set.about}</p>}
        {song.set.moment && <p className="mt-3 text-sm leading-relaxed text-[#3a2818]">{song.set.moment.text}</p>}
        <p className="mt-3 text-[11px] leading-snug text-[#3a2818]/65">
          {song.title} · <Credit song={song} />
        </p>
        <Link
          to={lemariLinkFor(song.set)}
          className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[color:var(--retro-burgundy)] hover:underline"
        >
          Dandani Eli dengan kostum ini di Lemari Eli →
        </Link>
      </aside>
    </>
  );
}

const Irama = () => {
  const [options, setOptionsState] = useState(() => cleanOptions(readStored(OPTIONS_KEY, null)));
  const [best, setBest] = useState(() => openBest(readStored(BEST_KEY, null)));
  const [songId, setSongId] = useState(IRAMA_SONGS[0]?.id);
  const [phase, setPhase] = useState('pick'); // pick | loading | play | result
  const [run, setRun] = useState(null); // { song, difficulty, loaded, chart, key }
  const [outcome, setOutcome] = useState(null); // { result, record }
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null); // the song being loaded
  const startRef = useRef(0); // which start is current: a cancelled one stops when its song arrives

  const setOptions = (next) => {
    const clean = cleanOptions(next);
    setOptionsState(clean);
    writeStored(OPTIONS_KEY, clean);
  };

  const supported = useMemo(() => audioSupported(), []);

  useEffect(() => {
    if (phase === 'pick' || phase === 'result') window.scrollTo({ top: 0 });
    // Between rounds the sound is given back: the silent switch, the CPU (audio.js).
    if (phase === 'pick' || phase === 'result') releaseAudio();
  }, [phase]);
  useEffect(() => () => releaseAudio(), []);

  const start = async (song = songById(songId), difficulty = difficultyById(options.difficulty)) => {
    if (!song) return;
    setError('');
    let unlocked;
    try {
      unlocked = unlockAudio(); // inside the tap, so the sound may start
    } catch {
      setError('Browser ini belum bisa memutar suara untuk game ini.');
      return;
    }
    // The button keeps no focus behind the stage, where Space or Enter would press it again.
    document.activeElement?.blur?.();
    const id = ++startRef.current;
    countPlay('irama');
    setPending(song);
    setPhase('loading');
    try {
      const loaded = await loadSong(song);
      if (id !== startRef.current) return;
      const chart = makeChart(loaded.analysis, loaded.beat, difficulty.id, song.id);
      if (!chart.notes.length) throw Object.assign(new Error('empty'), { reason: 'empty' });
      await unlocked.ready;
      if (id !== startRef.current) return;
      setRun({ ctx: unlocked.ctx, song, difficulty, loaded, chart, key: Date.now() });
      setPhase('play');
    } catch (err) {
      if (id !== startRef.current) return;
      setError(
        err.reason === 'decode'
          ? 'Browser ini belum bisa memutar cuplikan lagu ini. Coba Chrome atau Safari terbaru.'
          : err.reason === 'empty'
            ? 'Belum bisa menyusun bunga dari lagu ini. Coba lagu lain.'
            : 'Cuplikan lagu tidak bisa dimuat. Cek koneksi, lalu coba lagi.',
      );
      setPhase('pick');
    }
  };

  // "Batal" on the loading screen: back to the songs; the song still loading is ignored when it arrives.
  const cancel = () => {
    startRef.current += 1;
    setPhase('pick');
  };

  const finish = (result) => {
    const record = recordBest(best, run.song.id, run.difficulty.id, result);
    setBest(record.best);
    writeStored(BEST_KEY, sealBest(record.best));
    // Grade B or better pays the day's arcade buah (lib/gameRewards.js).
    const claim = ['S', 'A', 'B'].includes(result.grade) ? claimGameBuah('irama', 2) : null;
    setOutcome({ result, record, claim });
    setPhase('result');
  };

  if (!supported) {
    return (
      <Shell>
        <h1 className="mt-3 font-header text-3xl font-black tracking-tight text-[color:var(--retro-text-primary)] sm:text-5xl">Irama Eli</h1>
        <p className="mt-4 text-sm text-[color:var(--retro-text-secondary)]">Browser ini belum bisa memutar suara untuk game ini. Coba Chrome atau Safari terbaru.</p>
      </Shell>
    );
  }

  return (
    <Shell inert={phase === 'loading' || phase === 'play'}>
      {phase === 'result' && run && outcome ? (
        <Result
          song={run.song}
          difficulty={run.difficulty}
          result={outcome.result}
          record={outcome.record}
          options={options}
          onApplyOffset={(offset) => {
            setOptions({ ...options, offset });
            setOutcome({ ...outcome, result: { ...outcome.result, lateBy: 0 } });
          }}
          onRetry={() => start(run.song, run.difficulty)}
          onPick={() => setPhase('pick')}
          claim={outcome.claim}
        />
      ) : (
        <SongPicker
          songId={songId}
          setSongId={setSongId}
          options={options}
          setOptions={setOptions}
          best={best}
          error={error}
          onPlay={() => start()}
        />
      )}

      {phase === 'loading' &&
        createPortal(
          <div data-no-petals="" className="fixed inset-0 z-[2147483605] flex items-center justify-center bg-[#1a0e10]/90 p-6 text-center text-[color:var(--retro-cream)]">
            <div>
              <div role="status">
                <i className="ri-loader-4-line animate-spin text-3xl text-[#f3c969]" aria-hidden="true" />
                <p className="mt-3 font-header text-xl font-black">Menyiapkan panggung…</p>
                <p className="mt-1 text-xs text-[color:var(--retro-cream)]/60">Memuat cuplikan dari Apple Music dan menyusun bunga dari nyanyiannya.</p>
                {pending && (
                  <p className="mt-3 text-[11px] text-[color:var(--retro-cream)]/50">
                    {pending.title} · {pending.by || 'JKT48'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={cancel}
                className="mt-6 rounded-full bg-white/10 px-5 py-2 text-xs font-black uppercase tracking-wider text-[color:var(--retro-cream)] transition-colors hover:bg-white/20"
              >
                Batal
              </button>
            </div>
          </div>,
          document.body,
        )}

      {phase === 'play' && run && (
        <IramaPlay
          key={run.key}
          ctx={run.ctx || audioContext()}
          song={run.song}
          difficulty={run.difficulty}
          loaded={run.loaded}
          chart={run.chart}
          options={options}
          onFinish={finish}
          onRestart={() => setRun({ ...run, key: Date.now() })}
          onQuit={() => setPhase('pick')}
        />
      )}
    </Shell>
  );
};

export default Irama;
