/**
 * Malam Lentera (/malam-lentera): the tree's lantern season for JKT48's
 * 15th anniversary. The live lantern count, the fifteen milestones and the
 * moments they open, Arme's line on the anniversary night, and the
 * visitor's own "Aku menyalakan lentera ke-N" card.
 *
 * Lanterns are lit on /26 (EliTree): each watering is a lantern, and the
 * lantern total is the tree's total (lib/malamLentera). This page only
 * reads. The count comes through treeDb, loaded lazily so the page paints
 * from the last count this browser saw; the visitor's lantern numbers come
 * from localStorage. After the end the page stays as a keepsake, frozen at
 * FINAL_COUNT once that's filled in (no Firebase needed then).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { ELI_TIMELINE } from '../data/eliProfile';
import { ARME_LINE, LENTERA_FRAME } from '../data/malamLentera';
import {
  LENTERA,
  MY_LANTERNS_KEY,
  anniversaryLine,
  firstSentence,
  fmtLantern,
  isFrozen,
  isLitUp,
  lanternCardNote,
  lanternTotal,
  lenteraDates,
  lenteraPhase,
  litCount,
  milestoneStates,
  momentYears,
  nextMilestone,
  readMyLanterns,
  withMoments,
} from '../lib/malamLentera';
import { readCachedTreeCount } from '../lib/treeCountCache';
import { canvasToBlob, shareOrDownload } from '../lib/storyCard';
import { lenteraPreviewCount, useLenteraClock } from '../hooks/useLenteraClock';
import {
  FifteenLanterns,
  Lantern,
  LanternDefs,
  LanternIcon,
  Moon,
  SkyStars,
  useLanternIds,
} from '../components/lentera/LenteraArt';
import { drawLanternCard } from '../components/lentera/lenteraCard';
import './malamLentera.css';

const PATH = '/malam-lentera';
const TREE_PATH = '/26';
const DATES = lenteraDates();
const CARD_DATES = anniversaryLine();
const TOTAL_MILESTONES = LENTERA.milestones.length;
const STEP = fmtLantern(LENTERA.step);
const titleOf = (id) => ELI_TIMELINE.find((e) => e.id === id)?.title ?? null;

const btn = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition';

/** The tree's live total: the last count this browser saw, then Firebase. Off once nothing needs it. */
const useLiveTreeCount = (off) => {
  const [live, setLive] = useState(readCachedTreeCount);
  useEffect(() => {
    if (off) return undefined;
    let alive = true;
    let unsubscribe = () => {};
    import('../lib/treeDb')
      .then(({ subscribeToTreeSupports }) => {
        if (alive) unsubscribe = subscribeToTreeSupports(setLive);
      })
      .catch(() => {});
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [off]);
  return live;
};

/* ── hero ──────────────────────────────────────────────────────────── */

const HeroScene = ({ states, litUp }) => {
  const ids = useLanternIds();
  return (
    <svg
      viewBox="0 0 360 300"
      className="ml-scene"
      role="img"
      aria-label={`Angka 15 dari lima belas lentera, ${litCount(states)} sudah menyala`}
    >
      <LanternDefs ids={ids} />
      <SkyStars seed={11} count={64} x0={4} x1={356} y0={6} y1={238} twinkle={litUp ? 0.45 : 0.25} />
      {litUp && <Moon x={42} y={42} r={13} />}
      <g transform="translate(36 2) scale(1.2)">
        <FifteenLanterns states={states} tone="night" litUp={litUp} ids={ids} lanternScale={1.05} threadWidth={1.1} />
      </g>
      {/* Hills and Pohon untuk Eli, where the lanterns are lit. */}
      <g fill="#0A0E22">
        <path d="M0 266 C70 250 130 262 186 258 C246 254 300 262 360 250 L360 300 L0 300 Z" />
        <rect x="177" y="236" width="6" height="26" />
        <circle cx="180" cy="228" r="12" />
        <circle cx="170" cy="235" r="9" />
        <circle cx="190" cy="235" r="9" />
        <circle cx="180" cy="218" r="9" />
      </g>
    </svg>
  );
};

const heroLead = (phase, litUp, total) => {
  if (phase === 'before') {
    return `Mulai ${DATES.starts} sampai ${DATES.lastDay}, setiap siraman di Pohon untuk Eli menyalakan satu lentera. Setiap ${STEP} lentera, satu lentera besar ikut menyala dan membuka satu momen perjalanan Eli, sampai lima belas lentera besar merangkai angka 15.`;
  }
  if (phase === 'ended') {
    return `Malam Lentera sudah usai. ${total == null ? 'Ribuan' : fmtLantern(total)} lentera menyala untuk ${LENTERA_FRAME}. Terima kasih sudah ikut menyalakannya; halaman ini kami simpan sebagai kenangan.`;
  }
  if (litUp) {
    return `Sejak malam ${DATES.lightsUp}, JKT48 genap 15 tahun dan angka 15-nya menyala. Lentera masih bisa dinyalakan sampai ${DATES.lastDay}, malam konser AYO SENYUMLAH.`;
  }
  return `Setiap siraman di Pohon untuk Eli menyalakan satu lentera. Setiap ${STEP} lentera, satu lentera besar menyala dan membuka satu momen perjalanan Eli. Lentera besar ke-15 menunggu malam ${DATES.lightsUp}, ulang tahun ke-15 JKT48.`;
};

const nextLine = (phase, states, next) => {
  if (phase === 'before') return `Lentera pertama menyala ${DATES.starts}`;
  if (next) return `+${fmtLantern(next.remaining)} lagi menuju lentera besar ke-${next.number}`;
  if (states.some((s) => s.waiting)) return `Lentera besar ke-15 sudah siap, menyala di malam ${DATES.lightsUp}`;
  return 'Kelima belas lentera besar sudah menyala';
};

/* ── Arme on the anniversary night ─────────────────────────────────── */

const ArmeLine = () => {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef(null);

  useEffect(
    () => () => {
      const audio = audioRef.current;
      if (audio) audio.pause();
    },
    [],
  );

  // Only ever on a tap: the line is a surprise to hear, not to be startled
  // by. Each play starts a fresh Audio (the MP3 stays in the browser cache),
  // so there is nothing to rewind.
  const toggle = () => {
    const current = audioRef.current;
    if (current) current.pause();
    audioRef.current = null;
    if (playing) {
      setPlaying(false);
      return;
    }
    const audio = new Audio(ARME_LINE.audio);
    audio.addEventListener('ended', () => setPlaying(false));
    audio.addEventListener('error', () => setPlaying(false));
    audioRef.current = audio;
    setPlaying(true);
    Promise.resolve(audio.play()).catch(() => setPlaying(false));
  };

  return (
    <section aria-label="Arme" className="px-5 sm:px-6 md:px-12 lg:px-20 py-10 sm:py-14">
      <figure className="ml-arme max-w-3xl mx-auto">
        <LanternIcon className="ml-arme-icon" />
        <blockquote className="font-header text-2xl sm:text-3xl font-black leading-snug text-[color:var(--retro-text-primary)]">
          “{ARME_LINE.text}”
        </blockquote>
        <figcaption className="mt-2 text-xs font-bold uppercase tracking-[0.25em] text-[color:var(--retro-text-muted)]">
          Arme, warga terakhir ArmeniacaTown
        </figcaption>
        <button
          type="button"
          onClick={toggle}
          aria-pressed={playing}
          className={`${btn} mt-5 bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] hover:opacity-90`}
        >
          <i className={playing ? 'ri-stop-fill' : 'ri-volume-up-line'} aria-hidden="true" />
          {playing ? 'Hentikan' : 'Dengar suara Arme'}
        </button>
      </figure>
    </section>
  );
};

/* ── the fifteen milestones ────────────────────────────────────────── */

const StepLantern = ({ state, number, ids }) => (
  <div className="ml-step-mark" aria-hidden="true">
    <svg viewBox="-17 -17 34 34" width="44" height="44">
      <Lantern state={state} tone="day" ids={ids} scale={1.15} />
    </svg>
    <span>{number}</span>
  </div>
);

const MilestoneList = ({ items }) => {
  const ids = useLanternIds();
  return (
    <>
      {/* One set of gradients for every lantern in the list (not display:none,
          which would blank them in Firefox). */}
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <LanternDefs ids={ids} />
      </svg>
      <ol className="ml-steps">
        {items.map((s) => {
          const e = s.entry;
          const years = e ? momentYears(e.date) : null;
          const yearsText = years ? `tahun ke-${years.jkt48} JKT48 · tahun ke-${years.eli} Eli` : '';
          const state = s.lit ? 'lit' : s.waiting ? 'waiting' : 'dark';
          let status = `Menyala di lentera ke-${fmtLantern(s.at)}`;
          if (s.waiting) status = `Menyala di malam ${DATES.lightsUp}`;
          else if (!s.lit) status = `Di lentera ke-${fmtLantern(s.at)}`;
          return (
            <li key={s.number} className={`ml-step is-${state}`}>
              <StepLantern state={state} number={s.number} ids={ids} />
              <div className="min-w-0">
                <p className="ml-step-kicker">
                  <span className="sr-only">Lentera besar ke-{s.number}: </span>
                  {status}
                </p>
                {s.lit && e ? (
                  <>
                    <h3 className="ml-step-title">{e.title}</h3>
                    <p className="ml-step-meta">
                      {e.period} · {yearsText}
                    </p>
                    <p className="ml-step-body">{firstSentence(e.body)}</p>
                  </>
                ) : (
                  <>
                    <h3 className="ml-step-title is-locked">
                      {s.waiting ? 'Menunggu malam ulang tahun' : `Sebuah momen dari ${e ? e.date.slice(0, 4) : '…'}`}
                    </h3>
                    <p className="ml-step-meta">
                      {yearsText}
                      {s.remaining > 0 ? ` · ${fmtLantern(s.remaining)} lentera lagi` : ''}
                    </p>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
};

/* ── the visitor's card ────────────────────────────────────────────── */

const isIos = () =>
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

const LanternCard = ({ phase }) => {
  const [mine, setMine] = useState(readMyLanterns);
  const [picked, setPicked] = useState(null);
  const [card, setCard] = useState({ status: 'idle', url: null });
  const [saved, setSaved] = useState(false);
  const [ios] = useState(isIos);
  const blobRef = useRef(null);

  // A watering on /26 in another tab shows up here without a reload.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === null || e.key === MY_LANTERNS_KEY) setMine(readMyLanterns());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const selected = picked != null && mine.includes(picked) ? picked : (mine.at(-1) ?? null);
  const note = selected == null ? '' : lanternCardNote(selected, mine.length, titleOf);
  const filename = `malam-lentera-ke-${selected}.jpg`;

  // Drawn as soon as the number is known, so the share tap can use the Blob
  // straight away (mobile browsers refuse navigator.share after an await).
  useEffect(() => {
    if (selected == null) return undefined;
    let alive = true;
    let url = null;
    blobRef.current = null;
    setSaved(false);
    setCard({ status: 'drawing', url: null });
    drawLanternCard({
      number: fmtLantern(selected),
      seed: selected,
      frame: LENTERA_FRAME,
      dates: CARD_DATES,
      note,
      url: pageUrl(PATH),
    })
      .then((canvas) => canvasToBlob(canvas, 'image/jpeg', 0.92))
      .then((blob) => {
        if (!alive) return;
        blobRef.current = blob;
        url = URL.createObjectURL(blob);
        setCard({ status: 'ready', url });
      })
      .catch(() => {
        if (alive) setCard({ status: 'error', url: null });
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [selected, note]);

  const share = () => {
    if (!blobRef.current) return;
    if (shareOrDownload(blobRef.current, filename, 'Malam Lentera') === 'downloaded') setSaved(true);
  };

  if (selected == null) {
    let text = 'Kartumu muncul di sini setelah kamu menyalakan lentera pertamamu di Pohon untuk Eli.';
    if (phase === 'before') text = `Kartu lentera bisa didapat mulai ${DATES.starts}: siram Pohon untuk Eli, lalu kartumu muncul di sini.`;
    if (phase === 'ended') text = 'Perangkat ini tidak menyimpan lentera. Kartu tersimpan di perangkat tempat lenteranya dinyalakan.';
    return (
      <div className="ml-card-empty">
        <p className="text-sm sm:text-base text-[color:var(--retro-text-secondary)] leading-relaxed">{text}</p>
        {phase === 'running' && (
          <Link to={TREE_PATH} className={`${btn} mt-4 bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] hover:opacity-90`}>
            <LanternIcon /> Nyalakan lentera
          </Link>
        )}
      </div>
    );
  }

  const ready = card.status === 'ready';
  return (
    <div className="ml-card">
      <div className="ml-card-preview">
        {ready ? (
          <img src={card.url} alt={`Kartu Malam Lentera: Aku menyalakan lentera ke-${fmtLantern(selected)}`} />
        ) : (
          <p className="ml-card-wait">{card.status === 'error' ? 'Kartu gagal dibuat. Muat ulang halaman, lalu coba lagi.' : 'Menyiapkan kartu…'}</p>
        )}
      </div>
      <div className="min-w-0">
        <p className="font-header text-2xl sm:text-3xl font-black text-[color:var(--retro-text-primary)] leading-tight">
          Aku menyalakan lentera ke-{fmtLantern(selected)}
        </p>
        <p className="mt-2 text-sm text-[color:var(--retro-text-secondary)]">
          {mine.length > 1 ? `Kamu sudah menyalakan ${fmtLantern(mine.length)} lentera.` : 'Lentera pertamamu di Malam Lentera.'}
        </p>
        {mine.length > 1 && (
          <label className="mt-4 block text-xs font-bold uppercase tracking-[0.2em] text-[color:var(--retro-text-muted)]">
            Kartu untuk lentera
            <select
              value={selected}
              onChange={(e) => setPicked(Number(e.target.value))}
              className="mt-1.5 block w-full max-w-xs min-h-[44px] rounded-xl border border-[color:var(--retro-brown-dark)]/20 bg-white/80 px-3 text-base font-semibold normal-case tracking-normal text-[color:var(--retro-text-primary)]"
            >
              {[...mine].reverse().map((n, i) => (
                <option key={n} value={n}>
                  ke-{fmtLantern(n)}
                  {i === 0 ? ' (terbaru)' : ''}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={share}
            disabled={!ready}
            className={`${btn} bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] hover:opacity-90 disabled:opacity-50`}
          >
            <i className="ri-share-forward-line" aria-hidden="true" />
            {saved ? 'Tersimpan' : 'Bagikan kartu'}
          </button>
          {ready && (
            <a
              href={card.url}
              download={filename}
              className={`${btn} border border-[color:var(--retro-brown-dark)]/20 text-[color:var(--retro-text-primary)] hover:border-[color:var(--retro-burgundy)]/50`}
            >
              <i className="ri-download-2-line" aria-hidden="true" />
              Simpan gambar
            </a>
          )}
        </div>
        <p className="mt-3 text-xs text-[color:var(--retro-text-muted)] leading-relaxed">
          {ios ? 'Di iPhone: pilih Bagikan kartu, lalu Simpan Gambar. ' : ''}
          Nomor lenteramu hanya tersimpan di perangkat ini.
        </p>
      </div>
    </div>
  );
};

/* ── page ──────────────────────────────────────────────────────────── */

const SectionHead = ({ id, kicker, title, lead }) => (
  <div className="mb-6 sm:mb-8">
    <p className="text-[10px] font-black uppercase tracking-[0.35em] text-[color:var(--retro-burgundy)] mb-2">{kicker}</p>
    <h2 id={id} className="font-header text-2xl sm:text-4xl font-black tracking-tight text-[color:var(--retro-text-primary)] leading-tight">
      {title}
    </h2>
    {lead && <p className="mt-2 text-sm sm:text-base text-[color:var(--retro-text-secondary)] max-w-2xl leading-relaxed">{lead}</p>}
  </div>
);

const MalamLentera = () => {
  const now = useLenteraClock();
  const [previewCount] = useState(lenteraPreviewCount);
  const phase = lenteraPhase(now);
  const litUp = isLitUp(now);
  const live = useLiveTreeCount(isFrozen(now) || previewCount != null);
  const total = previewCount ?? lanternTotal(live, now);
  const states = useMemo(() => milestoneStates(total, now), [total, now]);
  const items = useMemo(() => withMoments(states, ELI_TIMELINE), [states]);
  const lit = litCount(states);
  const next = nextMilestone(states, total);
  const progress = next ? next.progress : phase === 'before' ? 0 : 1;

  return (
    <main className="relative bg-[color:var(--retro-bg-primary)] min-h-screen overflow-x-hidden">
      <Seo title="Malam Lentera" path={PATH} {...PAGES.malamLentera} />

      <header className={`ml-hero ${litUp ? 'is-lit' : ''}`}>
        <div className="relative max-w-5xl mx-auto px-5 sm:px-6 md:px-12 pt-28 sm:pt-32 md:pt-36 pb-12 sm:pb-16">
          <p className="text-[10px] font-black uppercase tracking-[0.35em] text-[#E8C77A] text-center">
            {DATES.starts} – {DATES.lastDay} 2026
          </p>
          <h1 className="mt-3 font-header text-[2.4rem] sm:text-6xl md:text-7xl font-black tracking-tighter leading-[0.95] text-center">
            Malam Lentera
          </h1>
          <p className="mt-3 font-header italic text-lg sm:text-xl text-center text-[color:var(--retro-cream)]/85">{LENTERA_FRAME}</p>

          <div className="mt-6 sm:mt-8">
            <HeroScene states={states} litUp={litUp} />
          </div>

          <div className="mt-6 sm:mt-8 max-w-md mx-auto text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-cream)]/65">
              {phase === 'before' ? 'Siraman sejauh ini' : 'Lentera menyala'}
            </p>
            <p className="mt-1 font-header text-6xl sm:text-7xl font-black tabular-nums leading-none text-[#FFD27A]">
              {total == null ? '…' : fmtLantern(total)}
            </p>
            <p className="mt-3 text-sm font-bold text-[color:var(--retro-cream)]/85">
              {lit} dari {TOTAL_MILESTONES} lentera besar menyala
            </p>
            <div className="ml-bar mt-3" role="presentation">
              <span style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <p className="mt-2 text-xs font-bold text-[color:var(--retro-cream)]/70">{nextLine(phase, states, next)}</p>
          </div>

          <p className="mt-8 max-w-2xl mx-auto text-center text-sm sm:text-base leading-relaxed text-[color:var(--retro-cream)]/85">
            {heroLead(phase, litUp, total)}
          </p>
          {phase === 'ended' && !isFrozen(now) && (
            <p className="mt-2 text-center text-xs text-[color:var(--retro-cream)]/60">Angka akhirnya sedang kami catat.</p>
          )}

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {phase !== 'ended' && (
              <Link to={TREE_PATH} className={`${btn} bg-[#FFD27A] text-[#1A1B45] hover:bg-[#FFE3A3]`}>
                <LanternIcon /> {phase === 'before' ? 'Lihat Pohon untuk Eli' : 'Nyalakan lentera'}
              </Link>
            )}
            <a href="#kartu" className={`${btn} border border-[color:var(--retro-cream)]/35 text-[color:var(--retro-cream)] hover:border-[color:var(--retro-cream)]`}>
              <i className="ri-image-line" aria-hidden="true" /> Kartu lenteraku
            </a>
          </div>
        </div>
      </header>

      {litUp && <ArmeLine />}

      <section aria-labelledby="ml-tonggak" className="px-5 sm:px-6 md:px-12 lg:px-20 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto">
          <SectionHead
            id="ml-tonggak"
            kicker="Lima belas lentera besar"
            title="Delapan tahun Eli, satu lentera demi satu lentera"
            lead={`Setiap ${STEP} lentera, satu lentera besar menyala dan membuka satu momen perjalanan Eli di JKT48, dari audisi 2018 sampai hari ini.`}
          />
          <MilestoneList items={items} />
          <p className="mt-6 text-sm">
            <Link to="/profile#timeline" className="inline-flex min-h-[44px] items-center font-bold text-[color:var(--retro-burgundy)] underline underline-offset-4">
              Baca perjalanan lengkap Eli
            </Link>
          </p>
        </div>
      </section>

      <section id="kartu" aria-labelledby="ml-kartu" className="scroll-mt-24 px-5 sm:px-6 md:px-12 lg:px-20 py-12 sm:py-16 border-t border-[color:var(--retro-brown-dark)]/10">
        <div className="max-w-5xl mx-auto">
          <SectionHead id="ml-kartu" kicker="Kartu lenteramu" title="Lentera yang kamu nyalakan" />
          <LanternCard phase={phase} />
        </div>
      </section>

      <section aria-labelledby="ml-cara" className="px-5 sm:px-6 md:px-12 lg:px-20 pb-20 pt-4">
        <div className="max-w-3xl mx-auto rounded-2xl border border-[color:var(--retro-brown-dark)]/12 bg-white/50 p-5 sm:p-7">
          <h2 id="ml-cara" className="font-header text-xl font-black text-[color:var(--retro-text-primary)]">
            Cara kerjanya
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-[color:var(--retro-text-secondary)] leading-relaxed list-disc pl-5">
            <li>
              Satu siraman di Pohon untuk Eli adalah satu lentera, dihitung sejak siraman pertama di pohon itu. Setiap pengunjung bisa menyiram 5
              kali sehari (hari WIB).
            </li>
            <li>
              Setiap {STEP} lentera, satu lentera besar menyala. Lentera besar ke-15 menyala di malam {DATES.lightsUp}, ulang tahun ke-15 JKT48.
            </li>
            <li>Malam Lentera berakhir {DATES.lastDay} pukul 23.59 WIB. Setelah itu angkanya berhenti, dan halaman ini tetap ada sebagai kenangan.</li>
            <li>Kartu dan nomor lenteramu hanya tersimpan di perangkatmu.</li>
          </ul>
          <p className="mt-4 text-xs text-[color:var(--retro-text-muted)] leading-relaxed">
            Angka 15 di halaman ini dirangkai dari lima belas lentera dan digambar khusus untuk Armeniaca, bukan logo resmi JKT48.
            Armeniaca adalah arsip penggemar independen.
          </p>
        </div>
      </section>
    </main>
  );
};

export default MalamLentera;
