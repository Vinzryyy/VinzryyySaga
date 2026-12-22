/**
 * Omikuji Lembayung — /mini-games/omikuji (short link /omikuji; each rank
 * also has its own address, e.g. /mini-games/omikuji/daikichi, so a shared
 * slip's link preview shows the rank).
 *
 * A once-a-day paper slip from Arme, the way a shrine omikuji works: hold
 * the button to shake the box, a numbered stick comes out, tap the folded
 * slip to open it. The slip has a rank (末吉 up to 大大吉), one line from
 * Arme, three fan-life lines, a pantun kilat, and three chips: a unit song
 * Eli performed, one thing Eli told about herself in a live (the fact is
 * printed with the live's date) and an hour she often starts her lives.
 * Then tie it on the rope or keep it in the Buku Omikuji, where every
 * number found can be opened again. Nothing to win: no buah, no prizes.
 *
 * A shared link carries only the date and the slip number (?dari=), so a
 * friend sees that slip next to their own ("Tarik bareng").
 *
 * Copy and data: data/omikuji.js. Draw and storage: lib/omikuji.js. Story
 * card: lib/omikujiCard.js. Research: reports/Omikuji Lembayung keren dan
 * viral.md. In dev, ?hari=YYYY-MM-DD plays as that day (like Kapan Ini?).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import OmikujiBox from '../components/omikuji/OmikujiBox';
import { ResultShare, StreakNote } from '../components/minigames/ResultShare';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { markDayDone } from '../lib/arcadeStreak';
import { countPlay } from '../lib/playCounter';
import { readSoundOn, sfx, subscribeSound, writeSoundOn } from '../lib/gameSfx';
import { getJakartaDate } from '../lib/petikanStorage';
import { ITEMS, ITEM_SPECIAL, LADDER, LINE_LABELS, LIVE_HOURS_TOTAL, OMIKUJI_LAUNCH, OMIKUJI_PATH, SLIPS, TIERS } from '../data/omikuji';
import {
  badgeStatus, bookEntries, bookStats, composeSlip, dayIndex, dayNumber, drawFor, editionFor, hasRibbon, isFirstOfYear,
  isLive, kanjiNumber, msToNextSlip, parseFriend, recordAction, recordOpened, shareLine, shareUrl, tierBySlug, todayState,
  visitorId, yesterdaySlip,
} from '../lib/omikuji';
import { drawOmikujiCard } from '../lib/omikujiCard';
import './omikuji.css';

const GAME_META = PAGES.omikuji || {
  path: OMIKUJI_PATH,
  title: 'Omikuji Lembayung · Mini Games',
  description: 'Omikuji Lembayung: satu kertas semangat sehari dari Arme.',
};

const HOLD_MS = 1200;
const RING = 540.35; // 2π × 86, the ring's circumference
const GAME_URL = pageUrl(OMIKUJI_PATH);
const CARD_URL = pageUrl('/omikuji');
const LINE_KEYS = ['tiket', 'nonton', 'oshi'];
const ACTIONS = [
  ['tied', 'Ikat di tali', 'ri-links-line'],
  ['kept', 'Simpan ke Buku', 'ri-book-2-line'],
];
const FACTS = Object.fromEntries([...ITEMS, ...Object.values(ITEM_SPECIAL)].map((f) => [f.id, f]));
const NUMBERS = Array.from({ length: 100 }, (_, i) => i + 1);
const ARME_BY_NO = Object.fromEntries(SLIPS.map((s) => [s.no, s.arme]));

const longDate = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const wibDay = (d) => new Date(`${d}T12:00:00+07:00`);
const launchLabel = longDate.format(wibDay(OMIKUJI_LAUNCH));

const prefersReducedMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const vibrate = (pattern) => {
  if (!readSoundOn()) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
};
const hourText = (h) => (h.late ? 'lewat tengah malam' : `${h.h}.00-an`);
const leftText = (ms) => {
  const m = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(m / 60);
  return h ? `${h} jam ${m % 60} menit` : `${m} menit`;
};
/** A slip from any day, with that day's number and edition (for the book and the sample). */
const slipOn = (no, id, date) => ({ ...composeSlip(no, id, date), day: dayNumber(date), edition: editionFor(date) });

/**
 * Today's WIB date, rechecked every minute so a tab left open past midnight
 * gets the new slip. In dev, ?hari=YYYY-MM-DD plays as that day; production
 * ignores it. clock() is "now" for the streak.
 */
const useToday = () => {
  const [params] = useSearchParams();
  const asked = params.get('hari') || '';
  const override = import.meta.env.DEV && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : null;
  const [real, setReal] = useState(() => getJakartaDate(new Date()));
  useEffect(() => {
    const t = setInterval(() => setReal(getJakartaDate(new Date())), 60000);
    return () => clearInterval(t);
  }, []);
  const clock = useCallback(() => (override ? wibDay(override) : new Date()), [override]);
  return { today: override || real, clock };
};

const useNow = (ms) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
};

/** Sound + vibration, the same switch as the other games (lib/gameSfx). */
const SoundSwitch = () => {
  const [on, setOn] = useState(readSoundOn);
  useEffect(() => subscribeSound(setOn), []);
  return (
    <button
      type="button"
      className="omk-icon-btn"
      onClick={() => writeSoundOn(!on)}
      aria-pressed={on}
      aria-label={on ? 'Matikan suara dan getar' : 'Nyalakan suara dan getar'}
    >
      <i className={on ? 'ri-volume-up-line' : 'ri-volume-mute-line'} aria-hidden="true" />
    </button>
  );
};

// ── The rope, the ladder, the slip ───────────────────────────────────

const Rope = ({ tied, justTied }) => {
  const total = 4 + Math.min(tied, 7);
  return (
    <div className="omk-rope-wrap" aria-hidden={tied ? undefined : 'true'}>
      <div className="omk-rope" />
      <div className="omk-knots">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`omk-knot${i >= 4 ? ' is-mine' : ''}${justTied && i === total - 1 ? ' is-new' : ''}`}
            style={{ animationDelay: `${(i * 0.37) % 2}s` }}
          />
        ))}
      </div>
      {tied > 0 && <span className="omk-rope-label">{tied} kertasmu terikat di sini</span>}
    </div>
  );
};

const Ladder = ({ tier }) => (
  <div className="omk-ladder" aria-hidden="true">
    <div className="omk-steps">
      {LADDER.map((id) => (
        <span key={id} className={`omk-step${id === tier.id ? ' is-on' : ''}`} lang="ja">
          {TIERS[id].kanji}
        </span>
      ))}
    </div>
    {tier.offLadder && <small>di luar tangga</small>}
  </div>
);

const Slip = ({ r, ribbon = false, unfold = false, leaving = null, firstOfYear = false, ref }) => {
  const [cakep, setCakep] = useState(false);
  const mermaid = r.slip.special === 'mermaid';
  const { edition } = r;
  const cls = ['omk-slip', mermaid && 'is-mermaid', unfold && 'is-unfold', leaving && `is-leaving-${leaving}`].filter(Boolean).join(' ');
  return (
    <article ref={ref} tabIndex={-1} className={cls} aria-label={`Kertas omikuji nomor ${r.no}: ${r.tier.kanji}, ${r.tier.name}`}>
      {ribbon && <span className="omk-ribbon" aria-hidden="true" />}
      <div className="omk-band omk-band-head">
        <div className="omk-slip-head">
          <div>
            <div className="omk-no">
              Kertas <b lang="ja">第{kanjiNumber(r.no)}番</b> · No. {r.no} dari 100
            </div>
            <div className="omk-tier-kanji" lang="ja">{r.tier.kanji}</div>
            <div className="omk-tier-name">
              {r.tier.name}
              {r.tier.rare && <span className="omk-tag">langka</span>}
              {mermaid && <span className="omk-tag is-mermaid">Edisi Putri Duyung</span>}
            </div>
            <div className="omk-tier-read">{r.tier.read}</div>
            {ribbon && <div className="omk-note-line is-ribbon">Pita lembayung titipan Arme dari kemarin</div>}
            {firstOfYear && <div className="omk-note-line">Kertas pertamamu di 2027 ✨</div>}
          </div>
          <Ladder tier={r.tier} />
        </div>
        {edition && (
          <div className="omk-edition">
            <span className={`omk-stamp${edition.stamp.length > 2 ? ' is-long' : ''}`} aria-hidden="true">
              <b>{edition.stamp}</b>
              <small>{edition.stampSub}</small>
            </span>
            <span>{edition.note}</span>
          </div>
        )}
      </div>
      <div className="omk-band">
        <img className="omk-sticker" src={`/omikuji/arme/${r.tier.sticker}.webp`} alt="" width="76" height="76" />
        <p className="omk-main">
          <em>Kata Arme</em>
          {r.slip.arme}
        </p>
        <dl className="omk-lines">
          {LINE_KEYS.map((k, i) => (
            <div key={k} className="omk-line">
              <dt>{LINE_LABELS[k]}</dt>
              <dd>{r.lines[i]}</dd>
            </div>
          ))}
        </dl>
        <div className="omk-pantun">
          <span className="omk-pantun-label">Pantun kilat</span>
          <p>{r.pantun[0]}</p>
          {cakep ? (
            <p>{r.pantun[1]}</p>
          ) : (
            <button
              type="button"
              className="omk-cakep"
              onClick={() => {
                setCakep(true);
                sfx('flip');
              }}
            >
              Cakep!
            </button>
          )}
        </div>
      </div>
      <div className="omk-band">
        <div className="omk-lucky">
          <ul className="omk-chips">
            <li>
              <span>Lagu</span>
              <div>
                {r.song.title}
                {r.song.rare && <b className="omk-tag">langka</b>}
              </div>
            </li>
            <li>
              <span>Benda</span>
              <div>
                {r.item.name}
                <small className="omk-fact">{r.item.src}</small>
              </div>
            </li>
            <li>
              <span>Jam live Eli</span>
              <div>
                <span className="omk-nowrap">{hourText(r.hour)}</span>{' '}
                <small className="omk-fact is-inline">
                  · {r.hour.n} dari {LIVE_HOURS_TOTAL} live
                </small>
              </div>
            </li>
          </ul>
        </div>
        <details className="omk-srcs">
          <summary>Dari mana datanya?</summary>
          <p>
            {r.song.title} {r.song.rare ? 'baru' : 'sudah'} {r.song.count} kali dibawakan Eli menurut log show Armeniaca
            {r.song.rare ? ', makanya langka.' : '.'}
          </p>
          <p>
            Eli {r.hour.n} kali memulai live IDN {r.hour.late ? 'lewat tengah malam' : `sekitar pukul ${r.hour.h}.00`}, dari {LIVE_HOURS_TOTAL} live IDN
            yang tercatat jamnya. Ini catatan, bukan jadwal.
          </p>
          <p>Benda di tiap kertas diambil dari hal yang Eli ceritakan sendiri di live, dicek ke rekamannya.</p>
        </details>
        <p className="omk-note">Kata Arme, bukan kata Eli · bukan ramalan · karya penggemar</p>
      </div>
    </article>
  );
};

// ── Tarik bareng ─────────────────────────────────────────────────────

const MiniSlip = ({ label, no, tier, arme }) => (
  <div className="omk-mini">
    <span className="omk-mini-label">{label}</span>
    <span className="omk-mini-kanji" lang="ja">{tier.kanji}</span>
    <span className="omk-mini-name">
      {tier.name} · <span className="omk-nowrap">No. {no}</span>
    </span>
    <span className="omk-mini-arme">{arme}</span>
  </div>
);

const FriendBanner = ({ friend, today }) => (
  <div className="omk-friend">
    <p className="omk-today-eyebrow">Tarik bareng</p>
    <p>
      Temanmu dapat <b className="omk-nowrap">No. {friend.no}</b> · <b lang="ja">{friend.tier.kanji}</b> {friend.tier.name}
      {friend.date === today ? ' hari ini' : ` (${shortDate.format(wibDay(friend.date))})`}. Tarik kertasmu, lalu bandingkan.
    </p>
  </div>
);

const Compare = ({ friend, mine }) => {
  const verdict =
    friend.no === mine.no ? 'Nomor kembar! Langka banget.' : friend.tier.id === mine.tier.id ? `Sama-sama ${mine.tier.kanji}. Kompak.` : 'Kertasnya beda, semangatnya sama.';
  return (
    <section className="omk-compare" aria-label="Kertasmu dan kertas temanmu">
      <div className="omk-compare-cards">
        <MiniSlip label="Temanmu" no={friend.no} tier={friend.tier} arme={friend.slip.arme} />
        <MiniSlip label="Kamu" no={mine.no} tier={mine.tier} arme={mine.slip.arme} />
      </div>
      <p className="omk-compare-verdict">Kata Arme: {verdict}</p>
    </section>
  );
};

// ── Buku Omikuji ─────────────────────────────────────────────────────

const Book = ({ stats, id }) => {
  // Re-read whenever the stats change (a slip opened, tied or kept).
  const entries = useMemo(() => (stats ? bookEntries() : []), [stats]);
  const badges = useMemo(() => badgeStatus(entries.map((e) => e.no)), [entries]);
  const byNo = useMemo(() => Object.fromEntries(entries.map((e) => [e.no, e])), [entries]);
  const [openNo, setOpenNo] = useState(null);
  const open = openNo ? byNo[openNo] : null;
  return (
    <section className="omk-book" aria-label="Buku Omikuji">
      <div className="omk-book-row">
        <span>Buku Omikuji</span>
        <div className="omk-meter" aria-hidden="true">
          <span style={{ width: `${stats.book}%` }} />
        </div>
        <span>
          <b>{stats.book}</b>/100 nomor
        </span>
      </div>
      {stats.book === 0 ? (
        <p className="omk-facts-empty">Tiap kertas membawa satu fakta Eli dari live-nya. Nomor yang kamu dapat terkumpul di sini.</p>
      ) : (
        <details className="omk-book-open">
          <summary>Buka buku · {stats.facts} fakta Eli terkumpul</summary>
          <div className="omk-grid" role="list" aria-label="Nomor kertas 1 sampai 100">
            {NUMBERS.map((no) => {
              const e = byNo[no];
              return e ? (
                <button
                  key={no}
                  type="button"
                  role="listitem"
                  className={`omk-cell is-${e.tier.id}${openNo === no ? ' is-open' : ''}`}
                  aria-label={`Nomor ${no}, ${e.tier.kanji} ${e.tier.name}`}
                  aria-pressed={openNo === no}
                  onClick={() => setOpenNo(openNo === no ? null : no)}
                >
                  {no}
                </button>
              ) : (
                <span key={no} role="listitem" className="omk-cell" aria-label={`Nomor ${no}, belum ditemukan`}>
                  {no}
                </span>
              );
            })}
          </div>
          {open && (
            <div className="omk-entry">
              {open.date ? (
                <>
                  <p className="omk-entry-date">Kertasmu tanggal {shortDate.format(wibDay(open.date))}</p>
                  <Slip r={slipOn(open.no, id, open.date)} />
                </>
              ) : (
                <MiniSlip label="Dari bukumu" no={open.no} tier={open.tier} arme={ARME_BY_NO[open.no]} />
              )}
            </div>
          )}
          <div className="omk-badges">
            {badges.map((b) => (
              <div key={b.id} className={`omk-badge${b.got ? ' is-got' : ''}`}>
                <b>
                  {b.got ? '✦ ' : '? '}
                  {b.name}
                </b>
                <small>{b.got ? b.desc : 'Belum ditemukan'}</small>
              </div>
            ))}
          </div>
          <ul className="omk-facts">
            {stats.factIds.map((fid) => FACTS[fid]).filter(Boolean).map((f) => (
              <li key={f.id}>
                <b>{f.name}</b>
                <span>{f.src}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
};

// ── Today's draw ─────────────────────────────────────────────────────

const Day = ({ today, clock, friend }) => {
  const id = useMemo(() => visitorId(), []);
  const result = useMemo(() => drawFor(id, today), [id, today]);
  const { tier } = result;
  const [reduce] = useState(prefersReducedMotion);
  const ribbon = useMemo(() => hasRibbon(today), [today]);
  const firstOfYear = useMemo(() => isFirstOfYear(today), [today]);

  const [init] = useState(() => todayState(clock()));
  const [saved, setSaved] = useState(init);
  const [phase, setPhase] = useState(!init.opened ? 'ready' : init.action ? 'left' : 'open');
  const [holding, setHolding] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [stickOut, setStickOut] = useState(init.opened);
  const [unfold, setUnfold] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const [status, setStatus] = useState('Satu kertas untuk hari ini.');
  const [stats, setStats] = useState(bookStats);
  const [streak, setStreak] = useState(null);
  const [justTied, setJustTied] = useState(false);
  const now = useNow(30000);

  const ringRef = useRef(null);
  const boxRef = useRef(null);
  const foldedRef = useRef(null);
  const slipRef = useRef(null);
  const topRef = useRef(null);
  const hold = useRef({ on: false, t0: 0, prev: 0, last: 0, raf: 0 });
  const timers = useRef([]);

  const later = useCallback((fn, ms) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => {
    const h = hold.current;
    const list = timers.current;
    return () => {
      list.forEach(clearTimeout);
      cancelAnimationFrame(h.raf);
    };
  }, []);

  const scrollTo = useCallback((el, block) => el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block }), [reduce]);

  useEffect(() => {
    if (phase !== 'folded') return;
    foldedRef.current?.focus({ preventScroll: true });
    scrollTo(foldedRef.current, 'center');
  }, [phase, scrollTo]);

  // ── Hold to shake ──
  const setRing = (p) => {
    if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING * (1 - p));
  };

  const finish = () => {
    hold.current.on = false;
    setHolding(false);
    setPhase('stick');
    later(() => setStickOut(true), reduce ? 0 : 250);
    sfx('clack');
    later(() => sfx('clack'), 90);
    vibrate([30, 40, 30]);
    setStatus(`Keluar tongkat nomor ${result.no}.`);
    later(() => setPhase('folded'), reduce ? 300 : 1100);
  };

  const cancelHold = (message = 'Tahan sedikit lebih lama, sampai lingkarannya penuh.') => {
    const h = hold.current;
    if (!h.on) return;
    h.on = false;
    cancelAnimationFrame(h.raf);
    setHolding(false);
    setRing(0);
    setStatus(message);
    // Released too early: Arme says so too, and the button wiggles, so a
    // tap-and-go visitor sees why nothing came out.
    setNudge(true);
    later(() => setNudge(false), 2600);
  };

  const tick = (t) => {
    const h = hold.current;
    if (!h.on) return;
    // A long gap means the tab was hidden mid-hold: start over.
    if (t - h.prev > 250) {
      cancelHold('Tertunda sebentar. Tahan lagi, ya.');
      return;
    }
    h.prev = t;
    const p = Math.min(1, (t - h.t0) / HOLD_MS);
    setRing(p);
    boxRef.current?.style.setProperty('--amp', String(2 + p * 6));
    if (t - h.last > 120 - p * 50) {
      sfx('clack');
      h.last = t;
    }
    if (p >= 1) {
      finish();
      return;
    }
    h.raf = requestAnimationFrame(tick);
  };

  const startHold = (e) => {
    const h = hold.current;
    if (phase !== 'ready' || h.on) return;
    if (e?.cancelable) e.preventDefault();
    h.on = true;
    h.t0 = performance.now();
    h.prev = h.t0;
    h.last = 0;
    setNudge(false);
    setHolding(true);
    setStatus('Terus tahan…');
    h.raf = requestAnimationFrame(tick);
  };

  // ── Open, tie, keep ──
  const openSlip = () => {
    const yesterday = yesterdaySlip(today);
    recordOpened(result);
    countPlay('omikuji');
    if (tier.id === 'sue') countPlay('omikuji_sue');
    if (tier.id === 'dai') countPlay('omikuji_daikichi');
    if (yesterday?.tier === 'sue') countPlay('omikuji_kembali_sue');
    if (yesterday?.tier === 'dai') countPlay('omikuji_kembali_daikichi');
    setStreak(markDayDone(clock()));
    setStats(bookStats());
    setSaved(todayState(clock()));
    sfx('bell');
    setUnfold(true);
    setPhase('open');
    setStatus('');
    later(() => {
      slipRef.current?.focus({ preventScroll: true });
      scrollTo(slipRef.current, 'start');
    }, 150);
  };

  const act = (action) => {
    if (!recordAction(result.date, action)) return;
    countPlay(action === 'tied' ? 'omikuji_ikat' : 'omikuji_simpan');
    setLeaving(action);
    sfx(action === 'tied' ? 'clack' : 'flip');
    later(() => {
      setLeaving(null);
      setUnfold(false);
      setPhase('left');
      setSaved(todayState(clock()));
      setStats(bookStats());
      if (action === 'tied') {
        setJustTied(true);
        scrollTo(topRef.current, 'start');
      }
    }, reduce ? 300 : 700);
  };

  const reopen = () => {
    setPhase('open');
    later(() => scrollTo(slipRef.current, 'start'), 50);
  };

  const opened = phase === 'open' || phase === 'left';
  const side = opened ? tier.sticker : 'lightstick';
  const { edition } = result;

  let bubble = 'Tahan tombolnya, Arme kocokkan kotaknya.';
  if (phase === 'ready' && nudge) bubble = 'Tahan sampai lingkarannya penuh, ya!';
  else if (phase === 'ready' && firstOfYear) bubble = 'Kertas pertamamu di 2027! Tahan tombolnya.';
  else if (phase === 'ready' && ribbon) bubble = 'Pita lembayung titipan kemarin sudah Arme pasang. Tahan tombolnya!';
  else if (phase === 'ready' && edition) bubble = edition.greeting;
  else if (phase === 'stick' || phase === 'folded') bubble = `Nomor ${result.no}! Ini kertasmu.`;
  else if (phase === 'open' && saved.action) bubble = 'Ini kertasmu hari ini.';
  else if (phase === 'open') bubble = tier.low ? 'Ikat saja di tali, biar Arme yang jaga.' : tier.rare ? 'Wah, kertas langka!' : 'Simpan yang ini, ya.';
  else if (phase === 'left' && saved.action === 'tied') {
    // Only a tied 末吉 earns the ribbon, and only after a 末吉 is the next slip never 末吉 (lib/omikuji).
    if (tier.id === 'sue') bubble = 'Sudah diikat. Besok Arme titip pita lembayung, dan kertasmu bukan 末吉 lagi.';
    else if (tier.low) bubble = 'Sudah diikat. Arme jagain di tali, ya.';
    else bubble = 'Diikat juga boleh, biar semangatnya awet di sini.';
  } else if (phase === 'left') bubble = 'Tersimpan di Buku Omikuji.';

  const share = (
    <ResultShare
      text={shareLine(result, shareUrl(result, GAME_URL))}
      drawCard={() => drawOmikujiCard(result, CARD_URL)}
      cardKey={`${result.date}-${result.no}`}
      filename={`omikuji-lembayung-${result.no}.png`}
      title="Omikuji Lembayung"
      onShare={() => countPlay('omikuji_share')}
      dark
    />
  );

  return (
    <>
      <div ref={topRef} className="omk-rope-anchor">
        <Rope tied={stats.tied} justTied={justTied} />
      </div>

      {friend && !opened && <FriendBanner friend={friend} today={today} />}

      <section className="omk-stage" aria-label="Kotak omikuji">
        <div className="omk-bubble" aria-live="polite">{bubble}</div>
        <div className="omk-box-holder">
          <div className={`omk-stick${stickOut ? ' is-out' : ''}`} aria-hidden="true">
            <span lang="ja">{kanjiNumber(result.no)}番</span>
          </div>
          <div ref={boxRef} className={`omk-box${holding && !reduce ? ' is-shaking' : ''}${phase !== 'ready' && !reduce ? ' is-tilt' : ''}`}>
            <OmikujiBox />
          </div>
        </div>
        <img className="omk-side" src={`/omikuji/arme/${side}.webp`} alt="" width="92" height="92" />
      </section>

      {phase === 'ready' && (
        <div className="omk-hold-row">
          <button
            type="button"
            className={`omk-hold${holding ? ' is-pressing' : ''}${nudge && !reduce ? ' is-nudge' : ''}`}
            aria-describedby="omk-status"
            onPointerDown={(e) => {
              try {
                e.currentTarget.setPointerCapture?.(e.pointerId);
              } catch {
                /* the pointer is already gone; pointerup still ends the hold */
              }
              startHold(e);
            }}
            onPointerUp={() => cancelHold()}
            onPointerCancel={() => cancelHold()}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold(e);
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') cancelHold();
            }}
          >
            <svg className="omk-ring" viewBox="0 0 186 186" aria-hidden="true">
              <circle className="omk-ring-track" cx="93" cy="93" r="86" />
              <circle ref={ringRef} className="omk-ring-bar" cx="93" cy="93" r="86" strokeDasharray={RING} strokeDashoffset={RING} />
            </svg>
            <span className="omk-hold-label">
              <span>Tahan untuk mengocok</span>
              <small>sekitar satu detik</small>
            </span>
          </button>
        </div>
      )}
      {(phase === 'ready' || phase === 'stick') && (
        <p className={`omk-status${nudge ? ' is-nudge' : ''}`} id="omk-status" aria-live="polite">
          {status}
        </p>
      )}

      {phase === 'folded' && (
        <>
          <button ref={foldedRef} type="button" className="omk-folded" onClick={openSlip} aria-label={`Buka kertas omikuji nomor ${result.no}`} />
          <p className="omk-folded-hint">Ketuk kertasnya untuk membuka.</p>
        </>
      )}

      {phase === 'open' && (
        <>
          <Slip ref={slipRef} r={result} ribbon={ribbon} firstOfYear={firstOfYear} unfold={unfold && !reduce} leaving={reduce ? null : leaving} />
          {friend && <Compare friend={friend} mine={result} />}
          <div className="omk-actions">
            {!saved.action ? (
              // A low rank suggests tying it on the rope first, like at a shrine.
              (tier.low ? ACTIONS : [ACTIONS[1], ACTIONS[0]]).map(([key, label, icon], i) => (
                <button key={key} type="button" className={`omk-btn${i === 0 ? ' is-primary' : ''}`} onClick={() => act(key)} disabled={Boolean(leaving)}>
                  <i className={icon} aria-hidden="true" /> {label}
                </button>
              ))
            ) : (
              <button type="button" className="omk-btn" onClick={() => setPhase('left')}>
                <i className="ri-arrow-up-line" aria-hidden="true" /> Lipat lagi
              </button>
            )}
            {share}
          </div>
          {streak && <StreakNote streak={streak} dark />}
        </>
      )}

      {phase === 'left' && (
        <section className="omk-today" aria-label="Kertasmu hari ini">
          <p className="omk-today-eyebrow">Kertasmu hari ini · #{result.day}</p>
          <p className="omk-today-title">
            <span lang="ja">{tier.kanji}</span> {tier.name}
            <small className="omk-nowrap"> · No. {result.no}</small>
          </p>
          <p className="omk-today-line">Kata Arme: {result.slip.arme}</p>
          <p className="omk-today-next">
            {saved.action === 'tied' ? 'Terikat di tali omikuji.' : 'Tersimpan di Buku Omikuji.'} Kertas berikutnya dalam{' '}
            <b>{leftText(msToNextSlip(new Date(now)))}</b>, setelah tengah malam WIB.
          </p>
          {friend && <Compare friend={friend} mine={result} />}
          <div className="omk-actions">
            <button type="button" className="omk-btn is-primary" onClick={reopen}>
              <i className="ri-file-paper-2-line" aria-hidden="true" /> Lihat kertasnya lagi
            </button>
            {share}
          </div>
          <p className="omk-next">
            Lanjut main: <Link to="/mini-games/kapan-ini">Kapan Ini?</Link> · <Link to="/mini-games/tebak-momen">Tebak Momen</Link> ·{' '}
            <Link to="/mini-games">semua game</Link>
          </p>
        </section>
      )}

      <Book stats={stats} id={id} />
    </>
  );
};

// ── Before the launch ────────────────────────────────────────────────

const Locked = ({ today }) => {
  const days = Math.max(1, -dayIndex(today));
  const sample = useMemo(() => ({ ...slipOn(4, 'contoh', OMIKUJI_LAUNCH), edition: null }), []);
  return (
    <>
      <section className="omk-stage is-locked" aria-label="Kotak omikuji">
        <div className="omk-bubble">Kotaknya dibuka sebentar lagi. Arme masih menulis kertasnya.</div>
        <div className="omk-box-holder">
          <div className="omk-box">
            <OmikujiBox />
          </div>
        </div>
        <img className="omk-side" src="/omikuji/arme/question.webp" alt="" width="92" height="92" />
      </section>
      <div className="omk-today">
        <p className="omk-today-eyebrow">{days === 1 ? 'Besok dibuka' : `${days} hari lagi`}</p>
        <p className="omk-today-title">Dibuka {launchLabel}, 00.00 WIB</p>
        <p className="omk-today-line">
          Setiap hari satu kertas dari Arme. Tahan tombol untuk mengocok kotaknya, buka kertasmu, lalu temukan lagu unit dan satu fakta Eli dari
          live-nya. Ikat di tali atau simpan di Buku Omikuji.
        </p>
        <p className="omk-today-next">
          Sementara itu: <Link to="/mini-games/kapan-ini">Kapan Ini?</Link> · <Link to="/malam-lentera">Malam Lentera</Link>
        </p>
      </div>
      <div className="omk-sample">
        <span className="omk-sample-tag">Contoh kertas</span>
        <Slip r={sample} />
      </div>
    </>
  );
};

// ── Page ─────────────────────────────────────────────────────────────

const Omikuji = () => {
  const { today, clock } = useToday();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const rank = tierBySlug(pathname.replace(/\/+$/, '').split('/').pop());
  const meta = (rank && PAGES[`omikuji-${rank.slug}`]) || GAME_META;
  const friend = useMemo(() => parseFriend(params.get('dari')), [params]);
  return (
    <div className="omk">
      <Seo {...meta} />
      <div className="omk-wrap">
        <div className="omk-top">
          <Link to="/mini-games" className="omk-back">
            <i className="ri-arrow-left-line" aria-hidden="true" /> Mini games
          </Link>
          <SoundSwitch />
        </div>

        <header className="omk-head">
          <h1>
            Omikuji <span>Lembayung</span>
          </h1>
          <p>Kertas semangat harian dari Arme. Satu kertas sehari, berganti tengah malam WIB.</p>
        </header>

        {isLive(today) ? <Day key={today} today={today} clock={clock} friend={friend} /> : <Locked today={today} />}

        <footer className="omk-foot">
          <p className="omk-disclaimer">
            Ini cuma buat seru-seruan, bukan ramalan. Arme nggak bisa lihat masa depan; yang bikin harimu baik tetap usaha dan doamu.
          </p>
          <p>
            Karya penggemar, bukan resmi JKT48. Benda di tiap kertas diambil dari hal yang Eli ceritakan sendiri di live, lengkap dengan tanggal
            live-nya; kalimat lainnya kata Arme.
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Omikuji;
