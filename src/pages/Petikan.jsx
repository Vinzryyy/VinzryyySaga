/**
 * Petikan — top-level batch container untuk daily-pluck memory feature.
 *
 * P1 skeleton: page shell + status indicator + countdown to next pluck.
 * Mechanic implementation di P2 (pluck logic + RNG + tier roll), visuals
 * di P3 (pohon SVG) dan P4 (kartu flip).
 *
 * Tonal goal: retro paper-archive (cream/sepia/burgundy + Fraunces),
 * NOT trading-card glossy. Differentiation dari FouReality eksplisit.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import KartuBrewek from '../components/petikan/KartuBrewek';
import LegendaReveal from '../components/petikan/LegendaReveal';
import BukuPetikan from '../components/petikan/BukuPetikan';
import ShareCardImage from '../components/petikan/ShareCardImage';
import BrewekMusic from '../components/petikan/BrewekMusic';
import KuisHelisma from '../components/petikan/KuisHelisma';
import { playSelectSfx } from '../components/petikan/PluckTimeline';
import { readEnabled, readVolume } from '../lib/townAudioBus';
import { countPlay } from '../lib/playCounter';
import { markDayDone } from '../lib/arcadeStreak';
import { eventNotices, grantEventCardsOnPluck } from '../lib/petikanEvents';
import EventCard from '../components/petikan/EventCard';
import {
  applyPlucks,
  canPluckToday,
  getJakartaDate,
  getBuah,
  grantDailyLoginBonusIfNew,
  grantFirstVisitBonusIfNew,
  loadState,
  msUntilNextJakartaMidnight,
  PITY_THRESHOLD,
  saveState,
  spendBuah,
} from '../lib/petikanStorage';
import { BATCH_ID, CARDS_PER_PLUCK, pickCards, POHON_APRIKOT_POOL, TIER_CONFIG } from '../data/pohonAprikot';
import { pickProse } from '../data/petikanProse';

// Dev re-arm timer — di dev mode (?dev=1), kartu di-clear automatic
// setelah window ini biar dev bisa pluck ulang tanpa reload. Fixed
// duration karena auto-advance udah dihapus (user manual nav).
const DEV_REARM_MS = 25000;

// Background wallpaper — chibi Arme PNGs random scattered, B&W (grayscale),
// opacity 50%. Random count (18-26) + positions di-compute via useMemo
// (stable selama session, reshuffle pas refresh). Absolute positioning
// scroll dengan page — bukan fixed wallpaper.
const BG_SRCS = [
  '/EmoteLabs/Background/Arme_2026-05-27-14-38-57.png',
  '/EmoteLabs/Background/Arme_2026-05-27-14-39-06.png',
  '/EmoteLabs/Background/Arme_2026-05-27-14-39-09.png',
  '/EmoteLabs/Background/Arme_2026-05-27-14-39-27.png',
  '/EmoteLabs/Background/Arme_2026-05-27-14-39-30.png',
];

// Decorative scatter behind the page, picked once per page load (Math.random
// stays out of render: react-hooks/purity).
const makeBgScatter = () => {
  const TARGET = 40;
  const MAX_ATTEMPTS = 2000;
  const MIN_VERT_VH = 20; // jarak vertikal min antar item (vh)
  const MIN_HORIZ_PCT = 14; // jarak horizontal min antar item (%)
  const accepted = [];
  let attempts = 0;
  while (accepted.length < TARGET && attempts < MAX_ATTEMPTS) {
    attempts += 1;
    const candidate = {
      top: Math.random() * 380, // 0-380vh
      left: Math.random() * 88, // 0-88% (avoid right edge)
    };
    const tooClose = accepted.some(
      (p) =>
        Math.abs(p.top - candidate.top) < MIN_VERT_VH &&
        Math.abs(p.left - candidate.left) < MIN_HORIZ_PCT,
    );
    if (!tooClose) accepted.push(candidate);
  }
  return accepted.map((p, i) => ({
    key: i,
    src: BG_SRCS[Math.floor(Math.random() * BG_SRCS.length)],
    top: p.top,
    left: p.left,
    rotate: (Math.random() - 0.5) * 24, // ±12°
    opacity: 0.15 + Math.random() * 0.2, // 0.15-0.35
  }));
};
const BG_SCATTER = makeBgScatter();

const BackgroundWallpaper = React.memo(() => {
  // Sparse doodle scatter — ~40 PNGs di-place secara asymmetric dengan
  // min-distance enforcement (Poisson-disk style lite). Stable per-mount.
  // Warna (no grayscale) supaya chibi Arme tetep terbaca, opacity rendah
  // (0.15-0.35) supaya gak compete dengan content.
  const items = BG_SCATTER;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    >
      {items.map((p) => (
        <img
          key={p.key}
          src={p.src}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute select-none"
          style={{
            top: `${p.top}vh`,
            left: `${p.left}%`,
            width: 'clamp(60px, 8vw, 100px)',
            opacity: p.opacity,
            transform: `rotate(${p.rotate}deg)`,
            // Slight purple tint — sepia bikin warm base, hue-rotate
            // 220° shift ke ungu-lavender. Saturate diturunin biar
            // gak too vivid (background harusnya muted).
            filter: 'sepia(0.5) hue-rotate(220deg) saturate(0.85)',
          }}
        />
      ))}
    </div>
  );
});
BackgroundWallpaper.displayName = 'BackgroundWallpaper';

const formatCountdown = (ms) => {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
};

const Petikan = () => {
  const [state, setState] = useState(() => loadState());
  const [now, setNow] = useState(() => new Date());
  // An event card won by this pluck (lib/petikanEvents.js), shown once.
  const [eventWon, setEventWon] = useState(null);
  // pluckedCards = array of N kartu (CARDS_PER_PLUCK=3) yang baru di-petik
  // di session ini. Ephemeral — reset di reload (intentional, biar moment
  // "petik" terasa langsung). Full koleksi historis di-render di Buku
  // Petikan (P7). Empty array sebelum first pluck di session ini.
  // Bonus state — kalau granted, show banner sekali. firstVisit grants
  // 30 buah sekali per device; dailyLogin grants 5 buah per WIB day.
  // Bisa kebagian dua-duanya di first visit (35 total).
  const [firstVisitGrant, setFirstVisitGrant] = useState(0);
  const [dailyLoginGrant, setDailyLoginGrant] = useState(0);
  const [pluckedCards, setPluckedCards] = useState([]);
  // revealIndex = posisi kartu mana yang lagi di-display di slot center.
  // -1 = belum ada pluck. 0..2 = kartu 1, 2, 3. Auto-advance via timer
  // setelah TIER_HOLD_MS, kecuali kartu terakhir (stay visible).
  const [revealIndex, setRevealIndex] = useState(-1);
  // Pack udah robek di batch ini? True setelah kartu 1 dipindah ke
  // kartu 2+. Dipakai supaya kartu setelahnya (atau swipe-back ke
  // kartu 1) instant swap — pack rip animation cuma jalan SEKALI di
  // first reveal.
  const [hasRippedThisBatch, setHasRippedThisBatch] = useState(false);
  // Semua kartu di batch ini udah pernah ditampilkan? Track max
  // revealIndex yang pernah ke-reach. Setelah hit length-1 (kartu
  // terakhir), thumbnail recap + share button stay visible meskipun
  // user swipe-back ke kartu sebelumnya — preview semua tetap accessible.
  const [allCardsRevealed, setAllCardsRevealed] = useState(false);
  // Ref untuk cancel pending auto-advance timer saat manual gesture.
  const transitionTimerRef = useRef(null);
  // Pointer/touch start untuk swipe vs tap detection.
  const pointerStartRef = useRef(null);
  const [emptyPool, setEmptyPool] = useState(false);
  // Buah counter — earned via siraman di /26, dipakai untuk extra
  // pluck setelah free daily habis. Refresh on focus biar pickup
  // perubahan dari /26 visit.
  const [buah, setBuah] = useState(() => getBuah());
  const [searchParams] = useSearchParams();

  // Dev-only bypass: ?dev=1 → daily-lock di-disable, pluck unlimited
  // untuk testing. Gated import.meta.env.DEV — di production param ini
  // diabaikan total.
  const devBypass =
    import.meta.env.DEV && searchParams.get('dev') === '1';

  // Screenshot-mode buttons: backup → fill all 51 cards → screenshot →
  // restore. Backup stored at __armepack_backup key. Only visible saat
  // devBypass active. State refresh via loadState() — no page reload needed.
  const BACKUP_KEY = '__armepack_backup';
  const STATE_KEYS = ['aprikot_buku', 'aprikot_legenda', 'aprikot_pity'];
  const hasBackup =
    devBypass && typeof window !== 'undefined' && !!localStorage.getItem(BACKUP_KEY);

  const handleFillCollection = useCallback(() => {
    const todayWib = getJakartaDate(new Date());
    const backup = {};
    for (const k of STATE_KEYS) backup[k] = localStorage.getItem(k);
    localStorage.setItem(BACKUP_KEY, JSON.stringify(backup));
    const buku = {};
    const legendaIds = [];
    for (const card of POHON_APRIKOT_POOL) {
      buku[card.id] = { count: 1, firstPluckedAt: todayWib };
      if (card.tier === 'legenda') legendaIds.push(card.id);
    }
    localStorage.setItem('aprikot_buku', JSON.stringify(buku));
    localStorage.setItem('aprikot_legenda', JSON.stringify(legendaIds));
    localStorage.setItem('aprikot_pity', JSON.stringify({ langka: 0, legenda: 0 }));
    setState(loadState());
  }, []);

  const handleRestoreBackup = useCallback(() => {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) return;
    const backup = JSON.parse(raw);
    for (const [k, v] of Object.entries(backup)) {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    }
    localStorage.removeItem(BACKUP_KEY);
    setState(loadState());
  }, []);

  // Tick every second untuk countdown ke midnight WIB.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Bonus grants — first-visit (30 sekali per device) + daily login
  // (5 per WIB day). Both ke-trigger mount; sekali fire per condition.
  useEffect(() => {
    const today = getJakartaDate();
    const fv = grantFirstVisitBonusIfNew();
    const dl = grantDailyLoginBonusIfNew(today);
    if (fv > 0 || dl > 0) {
      setBuah(getBuah());
      if (fv > 0) setFirstVisitGrant(fv);
      if (dl > 0) setDailyLoginGrant(dl);
    }
  }, []);

  // Refresh buah saat user balik ke tab (mis. baru tap support di /26
  // lalu navigasi balik ke /petikan).
  useEffect(() => {
    const refresh = () => setBuah(getBuah());
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    // Binder rewards / trading duplicates add buah without leaving the page.
    window.addEventListener('aprikot:buah', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('aprikot:buah', refresh);
    };
  }, []);

  // Free daily check — pure mechanic, gak include dev bypass atau buah.
  // Dipakai handlePluck untuk tau pakai free dulu atau spend buah.
  const hasFreeDaily = useMemo(
    () => canPluckToday(state, now),
    [state, now]
  );
  // canPluck = ada free daily, atau punya buah, atau dev bypass.
  const canPluck = devBypass || hasFreeDaily || buah > 0;
  const countdownMs = useMemo(() => msUntilNextJakartaMidnight(now), [now]);

  // Reload state ketika jendela midnight WIB lewat (countdown jadi 0).
  // Cheap polling — interval di atas udah jalan, ini cuma cek transisi.
  useEffect(() => {
    if (countdownMs <= 1000 && !canPluck) {
      setState(loadState());
      setBuah(getBuah());
      setPluckedCards([]);
      setRevealIndex(-1);
      setHasRippedThisBatch(false);
      setAllCardsRevealed(false);
      setEmptyPool(false);
    }
  }, [countdownMs, canPluck]);

  // Track milestone: semua kartu di batch udah pernah ditampilkan.
  // Sticky — sekali true, stay true sampai handlePluck batch baru.
  useEffect(() => {
    if (
      pluckedCards.length > 0 &&
      revealIndex === pluckedCards.length - 1 &&
      !allCardsRevealed
    ) {
      setAllCardsRevealed(true);
    }
  }, [revealIndex, pluckedCards.length, allCardsRevealed]);

  // (auto-advance dihapus 2026-05-27 per user request — manual nav only).
  // User control kapan lanjut: tap kartu / swipe-left → next, swipe-right
  // → previous, atau tap thumbnail. Lihat jumpTo + pointer handler.

  // Helper untuk fire Select SFX dengan respect bus enabled + volume.
  // Multiplier 0.9 untuk action besar (pack tap), 0.7 untuk action kecil
  // (thumbnail jump). Disabled flag gate sebelum play biar mute global
  // matiin SFX juga. Declared sebelum jumpTo + handlePluck supaya gak
  // ke-TDZ (const hoisting block-scoped).
  //
  // SFX_VOLUME_MULTIPLIER mirror BREWEK_MUSIC pattern — cap output ke
  // 50% × bus volume supaya gak overshadow music / dialog. Slider 100% =
  // 0.5 SFX gain, slider 50% = 0.25, dst.
  const fireSelectSfx = useCallback((multiplier = 0.9) => {
    if (!readEnabled()) return;
    const baseVol = readVolume();
    if (baseVol <= 0) return;
    const SFX_VOLUME_MULTIPLIER = 0.5;
    playSelectSfx(multiplier * baseVol * SFX_VOLUME_MULTIPLIER);
  }, []);

  // Reset reveal state ke pre-pluck — pack jadi sealed lagi, user tap
  // sendiri buat buka. Dipakai saat user click "Pack Baru" setelah
  // selesai reveal triad. Beda dari handlePluck: gak langsung pluck,
  // cuma reset visual state ke idle.
  const resetToSealedPack = useCallback(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    fireSelectSfx(0.7);
    setPluckedCards([]);
    setRevealIndex(-1);
    setHasRippedThisBatch(false);
    setAllCardsRevealed(false);
  }, [fireSelectSfx]);

  // Manual jump (tap, swipe, atau thumbnail click) — cancel pending
  // auto-advance, instant swap ke target index. No exit anim, no
  // entrance anim (KartuBrewek static mode saat skipPack=true).
  // Fire SFX dengan multiplier sedikit lebih lirih (0.7) — action
  // kecil dibanding pack tap awal.
  const jumpTo = useCallback(
    (targetIndex) => {
      if (pluckedCards.length === 0) return;
      if (targetIndex === revealIndex) return;
      if (targetIndex < 0 || targetIndex >= pluckedCards.length) return;
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
      fireSelectSfx(0.7);
      setRevealIndex(targetIndex);
      setHasRippedThisBatch(true);
    },
    [pluckedCards.length, revealIndex, fireSelectSfx]
  );

  const handlePluck = useCallback(() => {
    if (!canPluck) return;
    fireSelectSfx(1.0);
    const today = getJakartaDate(now);
    const cards = pickCards(state, today, CARDS_PER_PLUCK);
    if (cards.length === 0) {
      // Pool fully empty — surface graceful empty-state, don't burn
      // the daily pluck token (state intact).
      setEmptyPool(true);
      return;
    }
    countPlay('armepack');
    // Any pluck uses up the free daily first, which finishes "Hari ini"'s
    // pluck item: that counts for the arcade streak.
    if (!devBypass) markDayDone();
    if (!devBypass) {
      const won = grantEventCardsOnPluck(getJakartaDate(now));
      if (won.length) setEventWon(won[0]);
    }
    // Pick prose per card — frozen at pluck time (random pick now, not
    // deferred render) supaya entry stays stable even kalau prose library
    // di-update di future deploy. Tiap kartu dapet prose-nya sendiri.
    const cardsWithProse = cards.map((c) => ({ ...c, prose: pickProse(c.tier) }));
    const nextState = applyPlucks(state, cardsWithProse, now);
    // Free daily first (set lastPluck via applyPlucks), else spend buah.
    // Cost model: 1 event = 1 free daily ATAU 1 buah, terlepas dari
    // berapa kartu yang ke-pull dalam event itu.
    // Dev bypass: skip both — preserve lastPluck & buah for testing.
    if (devBypass) {
      saveState({ ...nextState, lastPluck: state.lastPluck });
      setState({ ...nextState, lastPluck: state.lastPluck });
    } else if (hasFreeDaily) {
      saveState(nextState);
      setState(nextState);
    } else {
      // Free habis, pakai buah. spendBuah is atomic — guaranteed by
      // canPluck guard (buah > 0).
      spendBuah(1);
      // Preserve lastPluck (jangan reset daily lock — buah pluck adalah
      // EKSTRA, bukan reset).
      saveState({ ...nextState, lastPluck: state.lastPluck });
      setState({ ...nextState, lastPluck: state.lastPluck });
      setBuah(getBuah());
    }
    setPluckedCards(cardsWithProse);
    setRevealIndex(0);
    setHasRippedThisBatch(false);
    setAllCardsRevealed(false);
  }, [canPluck, state, now, devBypass, hasFreeDaily]);

  // Pointer/touch gesture detection — tap = next, swipe-left = next,
  // swipe-right = previous. Vertical move di-ignore (kemungkinan scroll).
  const handlePointerDown = useCallback((e) => {
    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      t: Date.now(),
    };
  }, []);

  const handlePointerUp = useCallback(
    (e) => {
      if (!pointerStartRef.current) return;
      if (pluckedCards.length === 0 || revealIndex < 0) {
        pointerStartRef.current = null;
        return;
      }
      const start = pointerStartRef.current;
      pointerStartRef.current = null;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const dt = Date.now() - start.t;
      const SWIPE_PX = 40;
      const TAP_MAX_PX = 12;
      const TAP_MAX_MS = 350;
      // Vertical dominant → likely scroll, jangan handle
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 30) return;
      // Tap (kecil + cepat) atau swipe-left = next
      if (Math.abs(dx) < TAP_MAX_PX && dt < TAP_MAX_MS) {
        jumpTo(revealIndex + 1);
      } else if (dx < -SWIPE_PX) {
        jumpTo(revealIndex + 1);
      } else if (dx > SWIPE_PX) {
        jumpTo(revealIndex - 1);
      }
    },
    [pluckedCards.length, revealIndex, jumpTo]
  );

  const handlePointerCancel = useCallback(() => {
    pointerStartRef.current = null;
  }, []);

  // Re-arm pluck after each reveal in dev mode so user bisa pluck lagi
  // tanpa reload. Clear setelah window cukup buat sequential reveal +
  // reading time (sum hold per kartu di triad).
  useEffect(() => {
    if (!devBypass || pluckedCards.length === 0) return undefined;
    const t = setTimeout(() => {
      setPluckedCards([]);
      setRevealIndex(-1);
      setHasRippedThisBatch(false);
      setAllCardsRevealed(false);
    }, DEV_REARM_MS);
    return () => clearTimeout(t);
  }, [devBypass, pluckedCards]);

  return (
    <>
      <Seo {...PAGES.armepack} />

      {/* Background track BREWEK.mp3 — mount sekali per /petikan visit,
          unmount saat user navigate keluar. Loop continuous, respect
          townAudioBus enabled + volume. */}
      <BrewekMusic />

      <main className="min-h-screen bg-[color:var(--retro-bg-primary)] text-[color:var(--retro-text-primary)] pt-28 pb-20 px-6 relative overflow-hidden">
        {/* Background wallpaper — chibi Arme PNGs scattered random,
            grayscale (black & white), opacity 50%. Absolute positioned
            (scroll dengan page, gak fixed). Random count + positions
            di-compute once per mount via useMemo. */}
        <BackgroundWallpaper />

        <div className="max-w-2xl mx-auto text-center relative" style={{ zIndex: 10 }}>
          {/* Event cards (P5): the win, then what's open or coming. */}
          {eventWon && (
            <div className="mb-6 rounded-2xl border border-[#c8952a]/50 bg-white/85 p-5 shadow-sm flex flex-col items-center gap-3" role="status">
              <p className="text-[10px] uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]">Kartu edisi event!</p>
              <EventCard card={eventWon} size="lg" />
              <p className="text-sm text-[color:var(--retro-text-secondary)] max-w-sm">{eventWon.caption}</p>
              <p className="text-xs text-[color:var(--retro-text-muted)]">Tersimpan di Binder, bagian Edisi event.</p>
              <button type="button" onClick={() => setEventWon(null)} className="min-h-[44px] px-5 rounded-full text-sm font-bold border border-[color:var(--retro-brown-dark)]/20">Tutup</button>
            </div>
          )}
          {!eventWon && eventNotices(getJakartaDate(now)).map(({ card, phase, days }) => (
            <p key={card.id} className="mb-4 inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-full bg-[#c8952a]/12 border border-[#c8952a]/40 text-sm text-[color:var(--retro-brown-dark)]">
              <i className="ri-sparkling-2-line text-[color:var(--retro-burgundy)]" aria-hidden="true" />
              {phase === 'open'
                ? <span><b>Edisi {card.title}:</b> petik sekali hari ini untuk membawa pulang kartu edisi khusus.</span>
                : <span>Kartu edisi <b>{card.title}</b> jatuh pada 17–19 Desember{days > 0 ? `, ${days} hari lagi` : ''}.</span>}
            </p>
          ))}

          {/* Bonus banner — show kalau ada grant (first-visit 30 sekali
              per device + daily login 5 per WIB day). Single banner
              dengan total + breakdown supaya gak crowded. */}
          {(firstVisitGrant > 0 || dailyLoginGrant > 0) && (
            <div className="mb-6 inline-flex items-center gap-3 px-5 py-3 rounded-full bg-[color:var(--retro-gold,#daaf5c)]/15 border border-[color:var(--retro-gold,#daaf5c)]/40 shadow-sm">
              <span className="text-lg">🍑</span>
              <span
                className="text-sm text-[color:var(--retro-brown-dark)]"
                style={{ fontFamily: '"Fraunces Variable", serif' }}
              >
                {firstVisitGrant > 0 && dailyLoginGrant > 0 ? (
                  <>
                    Selamat datang! +{firstVisitGrant} bonus pendatang baru,
                    +{dailyLoginGrant} login harian.
                  </>
                ) : firstVisitGrant > 0 ? (
                  <>Selamat datang! +{firstVisitGrant} buah masuk dompet.</>
                ) : (
                  <>Login harian — +{dailyLoginGrant} 🍑 buah hari ini.</>
                )}
              </span>
              <button
                type="button"
                onClick={() => {
                  setFirstVisitGrant(0);
                  setDailyLoginGrant(0);
                }}
                className="text-[color:var(--retro-brown-dark)]/55 hover:text-[color:var(--retro-burgundy)] text-base leading-none"
                aria-label="Tutup banner bonus"
              >
                ×
              </button>
            </div>
          )}

          {/* Dev mode banner — visible saat ?dev=1, gated DEV build */}
          {devBypass && (
            <div className="mb-6 flex flex-col items-center gap-2">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[color:var(--retro-burgundy)]/15 border border-[color:var(--retro-burgundy)]/30">
                <i className="ri-flask-line text-[color:var(--retro-burgundy)] text-sm" />
                <span className="text-[10px] uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]">
                  Dev mode — pluck unlimited
                </span>
              </div>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFillCollection}
                  disabled={hasBackup}
                  className="px-3 py-1.5 rounded-md bg-[color:var(--retro-burgundy)] text-white text-[10px] uppercase tracking-[0.2em] font-semibold hover:opacity-90 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Fill collection (screenshot)
                </button>
                <button
                  type="button"
                  onClick={handleRestoreBackup}
                  disabled={!hasBackup}
                  className="px-3 py-1.5 rounded-md border border-[color:var(--retro-burgundy)] text-[color:var(--retro-burgundy)] text-[10px] uppercase tracking-[0.2em] font-semibold hover:bg-[color:var(--retro-burgundy)]/8 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Restore
                </button>
              </div>
            </div>
          )}

          {/* Eyebrow — batch identifier */}
          <p className="text-[10px] uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] mb-6">
            Batch I · {BATCH_ID}
          </p>

          {/* Title */}
          <h1
            className="text-4xl sm:text-5xl md:text-6xl text-[color:var(--retro-text-primary)] mb-4"
            style={{
              fontFamily: '"Fraunces Variable", serif',
              fontWeight: 600,
              letterSpacing: '-0.01em',
            }}
          >
            The Life of
            <br />
            Armeniaca
          </h1>

          {/* Tagline italic */}
          <p
            className="text-lg sm:text-xl text-[color:var(--retro-brown-dark)]/80 italic mb-12"
            style={{ fontFamily: '"Fraunces Variable", serif' }}
          >
            Sehari-hari Arme mengidolakan Helisma. Tiga keping per pack.
          </p>

          {/* Spine divider */}
          <div className="flex items-center justify-center gap-3 mb-8">
            <span className="w-12 h-px bg-[color:var(--retro-burgundy)]/30" />
            <i className="ri-leaf-line text-[color:var(--retro-burgundy)] text-lg" />
            <span className="w-12 h-px bg-[color:var(--retro-burgundy)]/30" />
          </div>

          {/* Token counter + quick-action button side-by-side.
              Counter: total pack tersedia + breakdown source.
              Button context-aware:
                - reveal mid-triad: "Kartu Berikutnya" → jumpTo
                - all revealed + canPluck: "Pack Baru" → resetToSealedPack
                  (BUKAN handlePluck — pack jadi sealed, user tap sendiri)
                - pre-pluck: no button (pack sendiri obvious tap target) */}
          {(() => {
            const freeAvailable = hasFreeDaily ? 1 : 0;
            const totalTokens = freeAvailable + buah;
            const hasActivePluck = pluckedCards.length > 0;
            const atLastCard =
              hasActivePluck && revealIndex >= pluckedCards.length - 1;
            const showNextBtn = hasActivePluck && !atLastCard;
            const showNewPackBtn = canPluck && atLastCard;
            return (
              <div className="mb-8 inline-flex items-center gap-5 flex-wrap justify-center">
                {/* Counter column */}
                <div className="flex flex-col items-center gap-1">
                  <div className="flex items-baseline gap-3">
                    <span
                      className="text-5xl tabular-nums text-[color:var(--retro-burgundy)]"
                      style={{
                        fontFamily: '"Fraunces Variable", serif',
                        fontWeight: 600,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {totalTokens}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.35em] text-[color:var(--retro-brown-dark)]/70 text-left">
                      pack
                      <br />
                      tersedia
                    </span>
                  </div>
                  {totalTokens > 0 ? (
                    <p className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--retro-brown-dark)]/55 mt-1">
                      {freeAvailable > 0 && '1 free hari ini'}
                      {freeAvailable > 0 && buah > 0 && ' · '}
                      {buah > 0 && (
                        <>
                          <span className="text-xs">🍑</span> {buah} buah
                        </>
                      )}
                    </p>
                  ) : (
                    <p className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--retro-brown-dark)]/55 mt-1">
                      Tunggu midnight WIB · atau{' '}
                      <a
                        href="/26"
                        className="underline text-[color:var(--retro-burgundy)] hover:opacity-80"
                      >
                        petik buah
                      </a>
                    </p>
                  )}
                  <p className="text-[10px] tracking-[0.12em] text-[color:var(--retro-brown-dark)]/55 mt-1">
                    Peluang {['legenda', 'langka', 'matang', 'muda'].map((t) => `${TIER_CONFIG[t].label} ${TIER_CONFIG[t].weight}%`).join(' · ')}
                    {' · '}A dijamin dalam {Math.max(1, PITY_THRESHOLD.langka - (state.pity?.langka || 0))} petikan, S dalam {Math.max(1, PITY_THRESHOLD.legenda - (state.pity?.legenda || 0))}
                  </p>
                </div>

                {/* Action button — beside counter (flex-row gap-5).
                    Click = reset/next nav, gak langsung pluck. */}
                {showNextBtn && (
                  <button
                    type="button"
                    onClick={() => jumpTo(revealIndex + 1)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[color:var(--retro-burgundy)] text-white text-[11px] uppercase tracking-[0.25em] font-semibold shadow-md hover:opacity-90 active:scale-95 transition-all"
                  >
                    <span>Kartu Berikutnya</span>
                    <i className="ri-arrow-right-line text-base" />
                  </button>
                )}
                {showNewPackBtn && (
                  <button
                    type="button"
                    onClick={resetToSealedPack}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border-2 border-[color:var(--retro-burgundy)] text-[color:var(--retro-burgundy)] text-[11px] uppercase tracking-[0.25em] font-semibold hover:bg-[color:var(--retro-burgundy)]/8 active:scale-95 transition-all"
                  >
                    <i className="ri-refresh-line text-base" />
                    <span>Pack Baru</span>
                  </button>
                )}
              </div>
            );
          })()}

          {/* KartuBrewek — single pack, sequential reveal triad.
              Pre-pluck: 1 KartuBack sealed pack dengan breathing animation,
              tap untuk buka. Pack rip terjadi sekali (kartu 1). Kartu 2 & 3
              emerge di slot yang sama tanpa pack rip ulang (skipPack=true).

              Auto-advance via TIER_HOLD_MS — kartu langka/legenda dapat
              hold lebih lama. Kartu terakhir stay visible permanent.

              Legenda tier dapat extra cinematic: LegendaReveal aurora
              overlay + chime audio. Trigger saat current displayed card
              tier === legenda (bukan saat batch ada legenda — supaya
              aurora muncul di moment yang tepat). */}
          {/* LegendaReveal aurora — fire HANYA saat first reveal kartu 1
              yang kebetulan legenda (hasRippedThisBatch=false + tier=legenda).
              Static swap ke kartu legenda di posisi 2/3 atau swipe-back =
              gak trigger aurora ulang. */}
          {revealIndex === 0 &&
            !hasRippedThisBatch &&
            pluckedCards[0]?.tier === 'legenda' && <LegendaReveal />}
          <div
            className="mb-8 relative z-10"
            onPointerDown={
              pluckedCards.length > 0 ? handlePointerDown : undefined
            }
            onPointerUp={
              pluckedCards.length > 0 ? handlePointerUp : undefined
            }
            onPointerCancel={
              pluckedCards.length > 0 ? handlePointerCancel : undefined
            }
            style={{ touchAction: 'pan-y' /* allow vertical scroll, capture horizontal */ }}
          >
            <KartuBrewek
              canPluck={canPluck && pluckedCards.length === 0}
              pluckedCard={
                revealIndex >= 0 ? pluckedCards[revealIndex] : null
              }
              onPluck={handlePluck}
              skipPack={hasRippedThisBatch}
            />
          </div>

          {/* Triad progress dots — "● ○ ○" → "● ● ○" → "● ● ●".
              Hanya visible saat sequential reveal lagi jalan. Jadi
              cue visual: ada berapa kartu lagi yang menanti. */}
          {pluckedCards.length > 1 && revealIndex >= 0 && (
            <div className="flex justify-center gap-2 mb-3">
              {pluckedCards.map((_, i) => (
                <span
                  key={i}
                  className="block w-2 h-2 rounded-full transition-colors duration-300"
                  style={{
                    backgroundColor:
                      i <= revealIndex
                        ? 'var(--retro-burgundy)'
                        : 'rgba(124, 45, 18, 0.2)',
                  }}
                  aria-label={`Kartu ${i + 1} dari ${pluckedCards.length}`}
                />
              ))}
            </div>
          )}

          {/* Hint manual navigation — kasih tau user tap/swipe untuk
              lanjut ke kartu berikutnya. Hide di kartu terakhir + saat
              isExiting. Style halus biar gak ganggu fokus baca kartu. */}
          {pluckedCards.length > 1 &&
            revealIndex >= 0 &&
            revealIndex < pluckedCards.length - 1 && (
              <p
                className="text-[10px] uppercase tracking-[0.3em] text-[color:var(--retro-brown-dark)]/45 text-center mb-6 italic"
                style={{ fontFamily: '"Fraunces Variable", serif' }}
                aria-live="polite"
              >
                Tap atau geser → untuk lanjut
              </p>
            )}

          {/* Triad recap — 3 thumbnail kartu, tap untuk browse. Visible
              sekali semua kartu di batch udah pernah ditampilkan
              (allCardsRevealed). Stay visible walaupun user swipe-back
              ke kartu sebelumnya — preview semua tetap accessible.
              Highlight thumbnail kartu yang lagi displayed di slot atas. */}
          {pluckedCards.length > 0 && allCardsRevealed && (
            <div className="mb-8 flex justify-center gap-2 flex-wrap">
              {pluckedCards.map((c, i) => (
                <button
                  key={c.id + '-' + i}
                  type="button"
                  onClick={() => jumpTo(i)}
                  disabled={i === revealIndex}
                  className={`relative overflow-hidden rounded-md border transition-all cursor-pointer disabled:cursor-default ${
                    i === revealIndex
                      ? 'border-[color:var(--retro-burgundy)] shadow-md scale-105'
                      : 'border-[color:var(--retro-brown-dark)]/20 hover:border-[color:var(--retro-burgundy)]/60 hover:shadow-sm'
                  }`}
                  style={{ width: '64px', height: '90px' }}
                  aria-label={`Lihat kartu ${i + 1}: ${c.title} (tier ${c.tier})`}
                >
                  {c.image && (
                    <img
                      src={c.image}
                      alt=""
                      className="w-full h-full object-cover"
                      aria-hidden="true"
                    />
                  )}
                  <span className="absolute bottom-0 left-0 right-0 bg-black/55 text-white text-[10px] uppercase tracking-wider py-0.5 text-center">
                    {c.tier}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Status card — countdown + CTA, simplified karena token
              counter di atas udah handle "berapa pack available". Card
              sini fokus: tunggu midnight WIB atau cara dapet buah. */}
          <div className="bg-white/70 backdrop-blur-sm border border-[color:var(--retro-brown-dark)]/10 rounded-2xl p-6 shadow-[0_8px_32px_rgba(61,52,43,0.08)]">
            {canPluck ? (
              <>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] mb-3">
                  Siap buka
                </p>
                <p
                  className="text-lg sm:text-xl text-[color:var(--retro-brown-dark)] leading-relaxed"
                  style={{ fontFamily: '"Fraunces Variable", serif' }}
                >
                  Tap pack — buka satu kali, dapat {CARDS_PER_PLUCK} kartu.
                </p>
                {emptyPool && (
                  <p className="text-xs text-[color:var(--retro-burgundy)]/80 mt-3">
                    Pohon belum berbuah untuk pool ini. Coba lagi nanti.
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] mb-3">
                  Pohon istirahat
                </p>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[color:var(--retro-brown-dark)]/60 mb-1">
                  Pohon kembali dalam
                </p>
                <p
                  className="text-3xl text-[color:var(--retro-burgundy)] tabular-nums"
                  style={{ fontFamily: '"Fraunces Variable", serif', fontWeight: 600 }}
                >
                  {formatCountdown(countdownMs)}
                </p>
                <p className="text-xs text-[color:var(--retro-brown-dark)]/60 mt-4">
                  Atau tap dukungan di{' '}
                  <a
                    href="/26"
                    className="underline text-[color:var(--retro-burgundy)] hover:opacity-80"
                  >
                    Pohon Kebaikan
                  </a>{' '}
                  → dapat 🍑 buah untuk extra petik.
                </p>
              </>
            )}
          </div>

          {/* Share button — capture off-screen clone via html-to-image
              → Web Share API mobile, download fallback desktop. Render
              sekali semua kartu udah pernah ditampilkan (allCardsRevealed).
              Default share the rarest card di batch (legenda > langka >
              matang > muda) — highlight paling spesial dari 3 kartu. */}
          {pluckedCards.length > 0 &&
            allCardsRevealed &&
            (() => {
              const TIER_RANK = { legenda: 4, langka: 3, matang: 2, muda: 1 };
              const shareCard = [...pluckedCards].sort(
                (a, b) => (TIER_RANK[b.tier] || 0) - (TIER_RANK[a.tier] || 0)
              )[0];
              return (
                <div className="mt-6 flex justify-center">
                  <ShareCardImage card={shareCard} />
                </div>
              );
            })()}

          {/* Kuis Helisma — 5 soal/hari, 3 buah/correct. Render setelah
              pack area supaya gak ganggu primary affordance (buka pack)
              tapi cukup visible untuk earn extra buah. */}
          <div className="mt-10 text-left">
            <KuisHelisma onBuahChange={() => setBuah(getBuah())} />
          </div>

          {/* Buku Petikan — koleksi historis lintas hari. Render setelah
              tree + reveal supaya focus utama tetep di pohon hari ini. */}
          <BukuPetikan state={state} onStateChange={setState} />

          {/* Footer credit */}
          <p className="text-[10px] uppercase tracking-[0.3em] text-[color:var(--retro-brown-dark)]/50 mt-16">
            Armeniaca · arsip independen
          </p>
        </div>
      </main>
    </>
  );
};

export default Petikan;
