/**
 * Omikuji Lembayung — /mini-games/omikuji (short link /omikuji; each rank
 * also has its own address, e.g. /mini-games/omikuji/daikichi, so a shared
 * slip's link preview shows the rank).
 *
 * A once-a-day paper slip from Arme, the way a shrine omikuji works: shake
 * the box (hold the button, or move the box itself), a numbered stick comes
 * out, the drawer with that number holds your slip. The slip has a rank
 * (末吉 up to 大大吉), one line from Arme, three fan-life lines, a pantun
 * kilat, a unit song Eli performed, one thing Eli told about herself in a
 * live (the fact is printed with the live's date), an hour she often starts
 * her lives, and that drawer's photo of Eli. Then tie it on the cord or keep
 * it in the Buku Omikuji, where every number found can be opened again.
 * Nothing to win: no buah, no prizes.
 *
 * The scene is components/omikuji/OmikujiStage.jsx (a still picture, then
 * 3D). The page never depends on it: every step also works without.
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
import OmikujiStage, { isCalm } from '../components/omikuji/OmikujiStage';
import OmikujiBook from '../components/omikuji/OmikujiBook';
import DrawerPhoto, { DrawerPicture } from '../components/omikuji/DrawerPhoto';
import EliSpot from '../components/omikuji/EliSpot';
import PrintSpots from '../components/omikuji/PrintSpots';
import { MiniSlip, Slip } from '../components/omikuji/Slip';
import { TIER_COLOURS } from '../components/omikuji/tierColours';
import { play, startSea } from '../components/omikuji/sounds';
import { askMotion, canShakePhone, watchShake } from '../components/omikuji/phoneShake';
import { ResultShare, StreakNote } from '../components/minigames/ResultShare';
import { PAGES, pageUrl } from '../lib/pageMeta';
import { markDayDone } from '../lib/arcadeStreak';
import { countPlay } from '../lib/playCounter';
import { readSoundOn, subscribeSound, writeSoundOn } from '../lib/gameSfx';
import { getJakartaDate } from '../lib/petikanStorage';
import { OMIKUJI_LAUNCH, OMIKUJI_PATH } from '../data/omikuji';
import { photoOf } from '../data/omikujiPhotos';
import {
  bookEntries, bookStats, composeSlip, dayIndex, dayNumber, drawFor, editionFor, hasRibbon, isFirstOfYear, isLive, msToNextSlip,
  parseFriend, recordAction, recordOpened, shareLine, shareUrl, tierBySlug, todayState, visitorId, yesterdaySlip,
} from '../lib/omikuji';
import { drawOmikujiCard } from '../lib/omikujiCard';
import './omikuji.css';

const GAME_META = PAGES.omikuji || {
  path: OMIKUJI_PATH,
  title: 'Omikuji Lembayung · Mini Games',
  description: 'Omikuji Lembayung: satu kertas semangat sehari dari Arme.',
};

const HOLD_MS = 1200; // one long press fills the button in this time
const TAPS = 5; // so do this many clicks or taps
/** What to call one press, on this device. */
const pressWord = () => (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ? 'Klik' : 'Ketuk');
const GAME_URL = pageUrl(OMIKUJI_PATH);
const CARD_URL = pageUrl('/omikuji');

const longDate = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const wibDay = (d) => new Date(`${d}T12:00:00+07:00`);
const launchLabel = longDate.format(wibDay(OMIKUJI_LAUNCH));
const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });
const leftText = (ms) => {
  const m = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(m / 60);
  return h ? `${h} jam ${m % 60} menit` : `${m} menit`;
};
const toTop = () => {
  if (window.__armeLenis) window.__armeLenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
};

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

/** Room for the photo beside the slip; otherwise it lies on the slip itself (omikuji.css has the same width). */
const BESIDE = '(min-width: 900px)';
const useMedia = (query) => {
  const [yes, setYes] = useState(() => Boolean(window.matchMedia?.(query).matches));
  useEffect(() => {
    const m = window.matchMedia?.(query);
    const change = () => setYes(m.matches);
    m?.addEventListener?.('change', change);
    return () => m?.removeEventListener?.('change', change);
  }, [query]);
  return yes;
};

const HUNG = 3; // photos on the cord
/** The drawers opened last, newest first. */
const lastDrawers = () => bookEntries().filter((e) => e.date && photoOf(e.no)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, HUNG).map((e) => e.no);
const forCord = (no) => ({ no, ...photoOf(no) });

/** Sound + vibration, the same switch as the other games (lib/gameSfx). */
const SoundSwitch = () => {
  const [on, setOn] = useState(readSoundOn);
  useEffect(() => subscribeSound(setOn), []);
  return (
    <button type="button" className="omk-sound" onClick={() => writeSoundOn(!on)} aria-pressed={on} aria-label={on ? 'Matikan suara dan getar' : 'Nyalakan suara dan getar'}>
      <i className={on ? 'ri-volume-up-line' : 'ri-volume-mute-line'} aria-hidden="true" />
    </button>
  );
};

const Title = ({ children, sub, number = false }) => (
  <header className={`omk-title${number ? ' is-number' : ''}`}>
    <h1>{children}</h1>
    {sub && <p>{sub}</p>}
  </header>
);

const friendLine = (friend, today) =>
  `Temanmu dapat nomor ${friend.no}${friend.date === today ? '' : ` tanggal ${shortDate.format(wibDay(friend.date))}`}. Tarik kertasmu, lalu bandingkan.`;

const Compare = ({ friend, mine }) => {
  const verdict =
    friend.no === mine.no ? 'Nomor kembar! Langka banget.' : friend.tier.id === mine.tier.id ? `Sama-sama ${mine.tier.kanji}. Kompak.` : 'Kertasnya beda, semangatnya sama.';
  return (
    <section className="omk-compare" aria-label="Kertasmu dan kertas temanmu">
      <MiniSlip label="Temanmu" no={friend.no} tier={friend.tier} arme={friend.slip.arme} />
      <MiniSlip label="Kamu" no={mine.no} tier={mine.tier} arme={mine.slip.arme} />
      <p>Kata Arme: {verdict}</p>
    </section>
  );
};

/** The box itself: dragging moves it, and how far it travels fills the button. A click counts like one on the button. */
const BoxHandle = ({ stage, onStart, onEnd }) => {
  const down = useRef(null);
  const at = (e) => {
    const r = e.currentTarget.closest('.omk-track').querySelector('.omk-stage').getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const end = (e) => {
    const d = down.current;
    if (!d) return;
    down.current = null;
    onEnd(e.type === 'pointerup' && !d.moved);
  };
  return (
    <div
      className="omk-grab"
      aria-hidden="true"
      onPointerDown={(e) => {
        if (!stage.current?.live || !onStart()) return;
        down.current = { x: e.clientX, y: e.clientY, moved: false };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch { /* the pointer is already gone */ }
        stage.current.grab(...at(e));
      }}
      onPointerMove={(e) => {
        const d = down.current;
        if (!d) return;
        d.moved ||= Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6;
        stage.current?.drag(...at(e));
      }}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
};

// ── Today's draw ─────────────────────────────────────────────────────

const Day = ({ today, clock, friend }) => {
  const id = useMemo(() => visitorId(), []);
  const result = useMemo(() => drawFor(id, today), [id, today]);
  const { tier, edition } = result;
  const ribbon = useMemo(() => hasRibbon(today), [today]);
  const firstOfYear = useMemo(() => isFirstOfYear(today), [today]);

  const [init] = useState(() => todayState(clock()));
  const [saved, setSaved] = useState(init);
  // ready → stick → drawer → open → away → left; a visitor who comes back starts at open or left
  const [phase, setPhase] = useState(!init.opened ? 'ready' : init.action ? 'left' : 'open');
  const [named, setNamed] = useState(false); // the number is out
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState('');
  const [unfold, setUnfold] = useState(false);
  const [folding, setFolding] = useState(false);
  const [stats, setStats] = useState(bookStats);
  const [found] = useState(() => bookEntries().map((e) => ({ no: e.no, colour: TIER_COLOURS[e.tier.id] })));
  const [streak, setStreak] = useState(null);
  const [keys, setKeys] = useState(false); // moving through the page with the keyboard
  const [phone, setPhone] = useState('off'); // shaking the phone itself: off | asking | on | none
  const [dressed, setDressed] = useState(false); // Eli on the table wears what the visitor chose at Lemari Eli
  const beside = useMedia(BESIDE);
  const [cord, setCord] = useState(null); // how the 3D table hangs its cord, once it is there
  const [hung, setHung] = useState(lastDrawers);
  const [photos] = useState(() => hung.map(forCord));
  const now = useNow(30000);

  const stage = useRef(null);
  const root = useRef(null);
  const fill = useRef(null);
  const next = useRef(null);
  const slip = useRef(null);
  const hold = useRef({ on: false, from: 0, t0: 0, prev: 0, raf: 0 });
  const power = useRef(0); // how full the shake is, 0 to 1
  const base = useRef(0); // … and how full it was when the box was picked up
  const poured = useRef(0); // when the stick started to come out
  const busy = useRef(false);
  const alive = useRef(true);
  const sea = useRef(null);

  useEffect(() => {
    alive.current = true;
    const h = hold.current;
    return () => {
      alive.current = false;
      cancelAnimationFrame(h.raf);
      sea.current?.();
      sea.current = null;
    };
  }, []);

  useEffect(() => {
    const typed = (e) => setKeys(e.type === 'keydown');
    window.addEventListener('keydown', typed);
    window.addEventListener('pointerdown', typed);
    return () => {
      window.removeEventListener('keydown', typed);
      window.removeEventListener('pointerdown', typed);
    };
  }, []);

  /** The sea starts with the first touch, never by itself. */
  const wake = () => {
    sea.current ??= startSea();
  };
  // Clicks, a long press, moving the box and the phone's sensor all add to it; letting go never empties it.
  const progress = (p) => {
    power.current = p;
    fill.current?.style.setProperty('--p', p.toFixed(3));
  };
  const more = () => `${pressWord()} ${Math.max(1, Math.ceil((1 - power.current) * TAPS - 0.02))} kali lagi`;

  // ── Shaking ──
  const finish = async () => {
    if (busy.current) return;
    busy.current = true;
    poured.current = performance.now();
    hold.current.on = false;
    cancelAnimationFrame(hold.current.raf);
    progress(1);
    setHolding(false);
    setPhone((v) => (v === 'on' ? 'off' : v));
    setHint('');
    setPhase('stick');
    const seen = await stage.current?.pour();
    if (!alive.current) return;
    if (!seen) {
      play('stick');
      stage.current?.settle('rest');
    }
    setNamed(true);
    await sleep(isCalm() ? 700 : 620);
    const there = await stage.current?.toDrawer();
    if (!alive.current) return;
    if (!there) {
      stage.current?.settle('drawer');
      await sleep(500);
    }
    if (!alive.current) return;
    setPhase('drawer');
    busy.current = false;
  };

  /** A press is worth a fifth at least, and more the longer it lasts. */
  const settlePress = (from) => {
    progress(Math.min(1, Math.max(power.current, from + 1 / TAPS)));
    if (power.current > 0.99) finish();
    else setHint(more());
  };

  const letGo = (message) => {
    const h = hold.current;
    if (!h.on) return;
    h.on = false;
    cancelAnimationFrame(h.raf);
    setHolding(false);
    stage.current?.release();
    if (message) setHint(message);
    else settlePress(h.from);
  };

  /** One click on the box, or a press without a pointer (a screen reader, voice control). */
  const tap = () => {
    if (phase !== 'ready' || busy.current || hold.current.on) return;
    wake();
    kick();
    settlePress(power.current);
  };

  /** The box hops at once, so a click is felt. */
  const kick = () => {
    if (stage.current?.live) stage.current.tap(power.current);
    else play('knock', 0.5 + power.current * 0.4);
  };

  const tick = (t) => {
    const h = hold.current;
    if (!h.on) return;
    // The tab was hidden mid-hold: start over. A short hitch only stops the clock.
    const gap = t - h.prev;
    if (gap > 2000 || document.hidden) {
      letGo('Tertunda sebentar. Lanjutkan, ya.');
      return;
    }
    if (gap > 120) h.t0 += gap - 16;
    h.prev = t;
    // the first fifth comes fast, then the button fills with time
    const held = t - h.t0;
    const p = Math.min(1, h.from + Math.max(held / HOLD_MS, Math.min(1, held / 120) / TAPS));
    progress(p);
    if (held > 240) {
      stage.current?.hold(p);
      if (!h.told) setHint('Terus tahan…');
      h.told = true;
    }
    if (!stage.current?.live && t - h.knock > 150) {
      play('knock', 0.5 + p * 0.4);
      h.knock = t;
    }
    if (p >= 1) {
      finish();
      return;
    }
    h.raf = requestAnimationFrame(tick);
  };

  const startHold = (e) => {
    const h = hold.current;
    if (phase !== 'ready' || h.on || busy.current) return;
    if (e?.cancelable) e.preventDefault();
    wake();
    h.on = true;
    h.from = power.current;
    h.t0 = performance.now();
    h.prev = h.t0;
    h.knock = h.t0;
    h.told = false;
    setHolding(true);
    kick();
    h.raf = requestAnimationFrame(tick);
  };

  const effort = (p) => {
    if (busy.current) return;
    progress(Math.min(1, base.current + p));
    if (power.current >= 1) finish();
  };

  // The phone's own motion sensor, only after the visitor asks for it.
  useEffect(() => {
    if (phone !== 'on') return undefined;
    let sum = power.current;
    return watchShake({
      onMove: (ax, ay, dt) => {
        if (busy.current) return;
        const force = Math.hypot(ax, ay);
        stage.current?.jolt(ax, ay);
        sum = Math.max(0, sum + (force > 5 ? force * dt * 0.115 : -dt * 0.25));
        if (!stage.current?.live && force > 9 && Math.random() < 0.2) play('knock', Math.min(1, force / 24));
        progress(Math.min(1, sum));
        if (sum >= 1) finish();
      },
      onSilent: () => {
        setPhone('none');
        setHint('Sensor HP-nya tidak menjawab. Ketuk tombolnya saja, ya.');
      },
    });
    // finish only uses refs and setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);
  const askPhone = async () => {
    wake();
    if (phone === 'on') {
      setPhone('off');
      setHint(power.current > 0 ? more() : '');
      return;
    }
    setPhone('asking');
    const ok = await askMotion();
    if (!alive.current) return;
    setPhone(ok ? 'on' : 'none');
    setHint(ok ? '' : 'Tidak apa-apa, ketuk tombolnya saja.');
  };

  // Nobody touched anything yet: the box hops once in a while.
  useEffect(() => {
    if (phase !== 'ready' || holding) return undefined;
    const t = setInterval(() => stage.current?.nudge(), 6500);
    return () => clearInterval(t);
  }, [phase, holding]);

  useEffect(() => {
    if (phase === 'drawer') next.current?.focus({ preventScroll: true });
  }, [phase]);

  // ── Open, tie, keep ──
  const takeSlip = async () => {
    if (busy.current || phase !== 'drawer') return;
    busy.current = true;
    wake();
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
    stage.current?.markFound([{ no: result.no, colour: TIER_COLOURS[tier.id] }]);
    const seen = await stage.current?.takePaper();
    if (!alive.current) return;
    if (!seen) play('paper');
    play('phrase', tier.id);
    setUnfold(true);
    setPhase('open');
    stage.current?.mood(tier.sticker);
    stage.current?.cheer(tier.rare ? 'rare' : tier.low ? 'low' : 'good', 9);
    await sleep(650);
    if (!alive.current) return;
    slip.current?.focus({ preventScroll: true });
    stage.current?.sleep(true);
    busy.current = false;
  };

  const act = async (action) => {
    if (busy.current || !recordAction(result.date, action)) return;
    busy.current = true;
    countPlay(action === 'tied' ? 'omikuji_ikat' : 'omikuji_simpan');
    setFolding(true);
    play('paper');
    await sleep(isCalm() ? 60 : 360);
    if (!alive.current) return;
    setFolding(false);
    setUnfold(false);
    setPhase('away');
    toTop();
    stage.current?.sleep(false);
    const seen = await stage.current?.[action === 'tied' ? 'tie' : 'keep']();
    if (!alive.current) return;
    if (!seen) {
      play(action === 'tied' ? 'tie' : 'close');
      stage.current?.settle('rest');
    }
    setSaved(todayState(clock()));
    setStats(bookStats());
    setPhase('left');
    busy.current = false;
    stage.current?.hang(forCord(result.no));
    setHung((list) => (list.includes(result.no) ? list : [result.no, ...list].slice(0, HUNG)));
  };

  const readAgain = async () => {
    if (busy.current) return;
    busy.current = true;
    setPhase('away');
    toTop();
    stage.current?.revisit();
    await sleep(isCalm() || !stage.current?.live ? 0 : 760);
    if (!alive.current) return;
    play('paper');
    setUnfold(true);
    setPhase('open');
    await sleep(650);
    if (alive.current) stage.current?.sleep(true);
    busy.current = false;
  };
  const foldAgain = async () => {
    if (busy.current) return;
    busy.current = true;
    setFolding(true);
    play('paper');
    await sleep(isCalm() ? 60 : 360);
    if (!alive.current) return;
    setFolding(false);
    setUnfold(false);
    setPhase('left');
    toTop();
    stage.current?.sleep(false);
    await stage.current?.home();
    busy.current = false;
  };

  let line = 'Satu kertas setiap hari, dari Arme.';
  if (phase === 'left') line = `Kertas berikutnya ${leftText(msToNextSlip(new Date(now)))} lagi.`;
  else if (friend) line = friendLine(friend, today);
  else if (phase === 'ready' && firstOfYear) line = 'Kertas pertamamu di 2027!';
  else if (phase === 'ready' && ribbon) line = 'Pita lembayung titipan kemarin sudah Arme pasang.';
  else if (phase === 'ready' && edition) line = edition.greeting;

  let after = 'Tersimpan di Buku Omikuji.';
  if (saved.action === 'tied') {
    // Only a tied 末吉 earns the ribbon, and only after a 末吉 is the next slip never 末吉 (lib/omikuji).
    if (tier.id === 'sue') after = 'Sudah diikat. Besok Arme titip pita lembayung, dan kertasmu bukan 末吉 lagi.';
    else if (tier.low) after = 'Sudah diikat. Arme jagain di tali, ya.';
    else after = 'Terikat di tali, biar semangatnya awet di sini.';
  }

  const share = (
    <ResultShare
      text={shareLine(result, shareUrl(result, GAME_URL))}
      drawCard={() => drawOmikujiCard(result, CARD_URL, { first: firstOfYear })}
      cardKey={`${result.date}-${result.no}`}
      filename={`omikuji-lembayung-${result.no}.jpg`}
      title="Omikuji Lembayung"
      onShare={() => countPlay('omikuji_share')}
      dark
    />
  );
  const choices = [['tied', 'Ikat di tali'], ['kept', 'Simpan ke Buku']];
  const atDrawer = phase === 'drawer' || (phase === 'stick' && named);

  return (
    <>
      <div ref={root} className={`omk-track is-${phase}${keys ? ' by-keys' : ''}`} onPointerDown={() => {
        // a click while something plays hurries it, except the last of the shaking clicks
        if (phase === 'away' || (phase === 'stick' && performance.now() - poured.current > 900)) stage.current?.hurry();
      }}>
        <OmikujiStage ref={stage} no={result.no} ribbon={ribbon} tied={stats.tied} found={found} photos={photos} hour={edition?.hour} at={init.opened && !init.action ? 'open' : 'rest'} onEffort={effort} onDressed={() => setDressed(true)} onLive={setCord} />
        <div className="omk-front">
          {phase !== 'open' && phase !== 'away' && (
            <>
              {atDrawer ? (
                <Title key="number" number>Kertas nomor {result.no}</Title>
              ) : (
                <Title key="game" sub={line}>Omikuji Lembayung</Title>
              )}
              <SoundSwitch />
            </>
          )}

          {(phase === 'ready' || phase === 'left') && cord && <PrintSpots stage={stage} list={hung} shape={cord} line={line} />}
          {(phase === 'ready' || phase === 'left') && <EliSpot stage={stage} dressed={dressed} stay={phase === 'left'} />}
          {(phase === 'stick' || phase === 'drawer') && <div className="omk-ahead" aria-hidden="true"><DrawerPicture no={result.no} /></div>}

          {phase === 'ready' && (
            <>
              <BoxHandle
                stage={stage}
                onStart={() => {
                  if (busy.current || hold.current.on) return false;
                  wake();
                  base.current = power.current;
                  return true;
                }}
                onEnd={(clicked) => {
                  stage.current?.release();
                  if (busy.current) return;
                  if (clicked) tap();
                  else setHint(more());
                }}
              />
              <div className="omk-dock">
                <button
                  type="button"
                  ref={fill}
                  className={`omk-pill omk-hold${holding ? ' is-pressing' : ''}`}
                  aria-describedby="omk-status"
                  onPointerDown={(e) => {
                    try {
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                    } catch {
                      /* the pointer is already gone; pointerup still ends the hold */
                    }
                    startHold(e);
                  }}
                  onPointerUp={() => letGo()}
                  onPointerCancel={() => letGo()}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => {
                    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold(e);
                  }}
                  onKeyUp={(e) => {
                    if (e.key !== ' ' && e.key !== 'Enter') return;
                    e.preventDefault();
                    letGo();
                  }}
                  onClick={(e) => e.detail === 0 && tap()}
                >
                  <span>Kocok kotaknya</span>
                </button>
                <p className="omk-hint" id="omk-status" aria-live="polite">{phone === 'on' ? 'Sensornya menyala. Kocok HP-mu!' : hint || `${pressWord()} ${TAPS} kali, atau tahan tombolnya`}</p>
                {canShakePhone() && phone !== 'none' && (
                  <button type="button" className="omk-link" onClick={askPhone} aria-pressed={phone === 'on'}>
                    {phone === 'on' ? 'Matikan sensor' : 'Kocok pakai HP'}
                  </button>
                )}
              </div>
            </>
          )}

          <p className="sr-only" aria-live="polite">{named && phase === 'stick' ? `Keluar tongkat nomor ${result.no}.` : ''}</p>

          {phase === 'drawer' && (
            <>
              <button type="button" className="omk-drawer" tabIndex={-1} aria-hidden="true" onClick={takeSlip} />
              <div className="omk-dock">
                <button ref={next} type="button" className="omk-pill" onClick={takeSlip}>Ambil kertasnya</button>
              </div>
            </>
          )}

          {phase === 'open' && (
            <div className="omk-reading">
              <Slip
                ref={slip}
                r={result}
                ribbon={ribbon}
                firstOfYear={firstOfYear}
                unfold={unfold && !isCalm()}
                leaving={folding && !isCalm()}
                photo={beside ? null : <DrawerPhoto no={result.no} />}
              />
              {beside && <DrawerPhoto no={result.no} fresh={unfold && !isCalm()} />}
              <div className="omk-side">
                {!saved.action && (
                  <p className="omk-advice">{tier.low ? 'Ikat saja di tali, biar Arme yang jaga.' : tier.rare ? 'Wah, kertas langka!' : 'Simpan yang ini, ya.'}</p>
                )}
                <div className="omk-choices">
                  {!saved.action ? (
                    <>
                      {/* A low rank suggests tying it on the cord first, like at a shrine. */}
                      {(tier.low ? choices : [choices[1], choices[0]]).map(([key, label], i) => (
                        <button key={key} type="button" className={`omk-pill${i ? ' is-second' : ''}`} onClick={() => act(key)} disabled={folding}>{label}</button>
                      ))}
                    </>
                  ) : (
                    <button type="button" className="omk-pill is-second" onClick={foldAgain}>Lipat lagi</button>
                  )}
                </div>
                {friend && <Compare friend={friend} mine={result} />}
                <div className="omk-share">{share}</div>
                {streak && <StreakNote streak={streak} dark />}
              </div>
            </div>
          )}

          {phase === 'left' && (
            <div className="omk-dock">
              <button type="button" className="omk-pill" onClick={readAgain}>Lihat kertasnya lagi</button>
              <p className="omk-hint">{after}</p>
              <div className="omk-share">{share}</div>
            </div>
          )}
        </div>
      </div>

      <div className="omk-below">
        {friend && phase === 'left' && <Compare friend={friend} mine={result} />}
        <OmikujiBook stats={stats} id={id} />
      </div>
    </>
  );
};

// ── Before the launch ────────────────────────────────────────────────

const Locked = ({ today }) => {
  const days = Math.max(1, -dayIndex(today));
  const sample = useMemo(() => ({ ...composeSlip(4, 'contoh', OMIKUJI_LAUNCH), day: dayNumber(OMIKUJI_LAUNCH), edition: editionFor('2026-01-01') }), []);
  return (
    <>
      <div className="omk-track is-locked">
        <OmikujiStage />
        <div className="omk-front">
          <Title sub={`${days === 1 ? 'Besok' : `${days} hari lagi`} kotaknya dibuka. Arme masih menulis kertasnya.`}>Omikuji Lembayung</Title>
          <SoundSwitch />
        </div>
      </div>
      <div className="omk-below">
        <section className="omk-locked">
          <h2>Dibuka {launchLabel}, 00.00 WIB</h2>
          <p>
            Setiap hari satu kertas dari Arme. Kocok kotaknya, buka laci dengan nomormu, lalu temukan lagu unit dan satu fakta Eli dari live-nya.
            Ikat di tali atau simpan di Buku Omikuji.
          </p>
          <p>Ini contoh kertasnya.</p>
          <Slip r={sample} />
        </section>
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
      {isLive(today) ? <Day key={today} today={today} clock={clock} friend={friend} /> : <Locked today={today} />}
      <footer className="omk-foot">
        <p className="omk-next">
          Lanjut main <Link to="/mini-games/lemari">Lemari Eli</Link>, <Link to="/mini-games/kapan-ini">Kapan Ini?</Link>,{' '}
          <Link to="/mini-games/tebak-momen">Tebak Momen</Link>, atau{' '}
          <Link to="/mini-games">game lainnya</Link>.
        </p>
        <p>
          Ini cuma buat seru-seruan, bukan ramalan. Arme nggak bisa lihat masa depan; yang bikin harimu baik tetap usaha dan doamu.
        </p>
        <p>
          Karya penggemar, bukan resmi JKT48. Benda di tiap kertas diambil dari hal yang Eli ceritakan sendiri di live, lengkap dengan tanggal
          live-nya; kalimat lainnya kata Arme. Gambar Eli di meja berasal dari Lemari Eli, dan fotonya dari arsip Armeniaca.
        </p>
      </footer>
    </div>
  );
};

export default Omikuji;
