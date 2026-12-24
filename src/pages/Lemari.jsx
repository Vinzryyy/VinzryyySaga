/**
 * Lemari Eli — /mini-games/lemari. Dress Eli up layer by layer, wear a
 * Set Panggung in one tap, save the look as a card or share it as a link.
 *
 * Each Set Panggung carries the story of where Eli wore it, so the game
 * leads back to real moments (docs/prinsip-armeniaca.md). Rules live in
 * lib/lemari.js, wardrobe data in data/lemari.js, art in
 * public/minigames/lemari (docs/lemari-eli.md).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import SetCutscene, { readCutscenePref, readSongPref, shouldPlayCutscene, startCutsceneSong, writeCutscenePref, writeSongPref } from '../components/lemari/SetCutscene';
import BendaKenangan from '../components/lemari/BendaKenangan';
import GarisWaktu from '../components/lemari/GarisWaktu';
import { CardBoard, CardPreview, TEMPLATES, UKURAN } from '../components/lemari/Kartu';
import { LaciMuka, MukaKecil, PilihWarna } from '../components/lemari/PilihKartu';
import { LaciStiker, PeganganStiker, Stiker } from '../components/lemari/Stiker';
import { KOTAK, bacaKartu, tulisKartu, wajahBooth } from '../lib/lemariKartu';
import { kartuJadiBlob } from '../lib/lemariGambar';
import { STIKER_MAX, tambahStiker } from '../lib/lemariStiker';
import Stage from '../components/lemari/Stage';
import Suasana from '../components/lemari/Suasana';
import Wajah from '../components/lemari/Wajah';
import AjakOmikuji from '../components/lemari/AjakOmikuji';
import { useKunciFokus } from '../hooks/useKunciFokus';
import { countPlay } from '../lib/playCounter';
import { claimGameBuah } from '../lib/gameRewards';
import { SETELAN } from '../data/lemariSetelan';
import { KELOMPOK, LACI, kelompokDari, laciDari, slotLaci } from '../lib/lemariKelompok';
import { BASE_LAYERS, CANVAS_ASPECT, LEMARI_ITEMS, LEMARI_SETS, SIDES, SIDE_SLOTS, SLOTS, fullSrc, miniSrc, thumbSrc, wideSrc } from '../data/lemari';
import {
  NAME_MAX,
  applySet,
  cleanName,
  clearSlot,
  colourFile,
  coloursOf,
  decodeOutfit,
  lengkapi,
  describeOutfit,
  encodeOutfit,
  isLatestItem,
  matchSet,
  openingOutfit,
  pushHistory,
  readSaved,
  sameLook,
  setSide,
  setTint,
  sideOf,
  slotItems,
  startingOutfit,
  tintOf,
  todayJakarta,
  toggleItem,
  wearOuter,
  wornEntries,
  writeSaved,
} from '../lib/lemari';
import {
  GAYA_MAX,
  KUNCI,
  TEMA,
  acakGaya,
  bacaAcak,
  bacaRak,
  bacaTantanganSelesai,
  bacaDekat,
  bacaSudahColek,
  tulisSudahColek,
  bacaUkuran,
  bacaWajah,
  hapusGaya,
  ideTantangan,
  tambahGaya,
  tantanganHari,
  tulisAcak,
  tulisRak,
  tulisTantanganSelesai,
  tulisDekat,
  tulisUkuran,
  tulisWajah,
} from '../lib/lemariGaya';
import { EKSPRESI, EKSPRESI_SET, JEDA_ELUS, bagianWajah, goyangLagu, wajahColek, wajahNyanyi } from '../data/lemariWajah';
import { KENANGAN } from '../data/lemariKenangan';
import { bacaKenangan, gayaHari, kenanganBerikut, kenanganDi, muatShow, tanggalHari, tulisKenangan } from '../lib/lemariKenangan';
import { readSoundOn, writeSoundOn } from '../lib/gameSfx';
import { bunyi, putarSuasana } from '../lib/lemariSfx';
import { btnGhost, btnPrimary } from '../components/minigames/shared';
import { useMotionOff } from '../components/ui/MotionToggle';
import { isMotionOff, setMotionOff } from '../lib/motionPref';

const PATH = '/mini-games/lemari';
const SITE = 'armeniaca.online';
const SANS = "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', system-ui, sans-serif";
const itemById = new Map(LEMARI_ITEMS.map((i) => [i.id, i]));

/** Setelan siap pakai, sudah dibuka jadi gaya. */
const SETELAN_GAYA = SETELAN.map((s) => ({ ...s, outfit: decodeOutfit(s.gaya) }));

/** Laci tanpa tab: dibuka oleh tombol Acak. */
const ACAK = { key: 'acak', label: 'Acak', icon: 'ri-shuffle-line' };
/** Laci yang isinya bukan satu slot baju. */
const KHUSUS = new Set(['sets', 'kenangan', 'harian', 'gayaku', 'wajah', 'acak', 'setelan']);
const COMING = SLOTS.filter((s) => !LEMARI_ITEMS.some((i) => i.slot === s.key)).map((s) => s.label);

const initialOutfit = (params) => {
  if (params.get('o')) return lengkapi(decodeOutfit(params.get('o'))).outfit;
  return lengkapi(openingOutfit(readSaved()?.outfit)).outfit;
};

/** Round glass buttons in the dressing room's header. */
const ICON_LOOK =
  'relative before:absolute before:-inset-x-[3px] before:-inset-y-[5px] before:content-[\'\'] h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/30 text-[#f6ece2] backdrop-blur transition-colors hover:border-[#e3bd6a]/60 hover:text-[#f0cf83] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/15 disabled:hover:text-[#f6ece2]';
const ICON_BTN = `inline-flex ${ICON_LOOK}`;
/** Only from 640px up (phones get these in the card sheet). */
const ICON_BTN_SM = `hidden sm:inline-flex ${ICON_LOOK}`;
/**
 * A velvet drape at the screen's edge, gathered by a gold rope. Drawn
 * stretched to the room's height; the rope and tassel keep their shape.
 */
const Drape = ({ side }) => {
  const id = `drape-${side}`;
  return (
    <div className={`absolute inset-y-0 w-[11vw] min-w-[38px] max-w-[170px] ${side === 'left' ? 'left-0' : 'right-0 -scale-x-100'}`}>
      <svg viewBox="0 0 100 1000" preserveAspectRatio="none" className="h-full w-full drop-shadow-[8px_0_18px_rgba(0,0,0,0.55)]">
        <defs>
          <linearGradient id={`${id}-fold`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="19" y2="0" spreadMethod="repeat">
            <stop offset="0" stopColor="#3e0910" />
            <stop offset="0.42" stopColor="#a32a36" />
            <stop offset="0.6" stopColor="#7c1924" />
            <stop offset="1" stopColor="#3e0910" />
          </linearGradient>
          <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#000" stopOpacity="0.35" />
            <stop offset="0.55" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.55" />
            <stop offset="0.18" stopColor="#000" stopOpacity="0" />
            <stop offset="0.85" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path d="M0 0 H100 C94 280 74 500 50 636 C66 760 90 900 98 1000 H0 Z" fill={`url(#${id}-fold)`} />
        <path d="M0 0 H100 C94 280 74 500 50 636 C66 760 90 900 98 1000 H0 Z" fill={`url(#${id}-shade)`} />
        <path d="M0 0 H100 C94 280 74 500 50 636 C66 760 90 900 98 1000 H0 Z" fill={`url(#${id}-top)`} />
      </svg>
      {/* Tali emas + rumbai. */}
      <div className="absolute left-0 top-[61.5%] h-3.5 w-[62%] -translate-y-1/2 rounded-full bg-gradient-to-b from-[#f6dc9a] via-[#c9a24a] to-[#6e4f18] shadow-[0_3px_8px_rgba(0,0,0,0.5)]" />
      <div className="absolute left-[54%] top-[61.5%] flex -translate-x-1/2 flex-col items-center">
        <span className="h-4 w-4 rounded-full bg-gradient-to-b from-[#f6dc9a] to-[#a8802c] shadow" />
        <span className="-mt-0.5 h-9 w-3 rounded-b-md bg-[repeating-linear-gradient(90deg,#e8c56c_0_2px,#9c7424_2px_3px)] shadow-[0_4px_8px_rgba(0,0,0,0.45)]" />
      </div>
    </div>
  );
};

/** A narrow (portrait) background's edges fade into the room. */
const NARROW_MASK = {
  maskImage: 'linear-gradient(to right, transparent 0%, #000 13%, #000 87%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 8%, #000 90%, transparent 100%)',
  WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 13%, #000 87%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 8%, #000 90%, transparent 100%)',
  maskComposite: 'intersect',
  WebkitMaskComposite: 'source-in',
};
/** Item tiles in the drawer: worn = gold ring. */
const TILE_ON = 'bg-[#e3bd6a]/15 ring-2 ring-[#e3bd6a] shadow-[0_6px_22px_rgba(227,189,106,0.28)]';
const TILE_OFF = 'bg-white/[0.06] ring-1 ring-white/10 hover:bg-white/10 hover:ring-white/25';
/** "Aksesori Kepala" → "Kepala", "Set Panggung" → "Set": fits under an icon. */
/** A burst of gold four-point stars around the figure after a change. */
const SPARK_CLIP = 'polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%)';
const Sparkles = ({ seed }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 motion-reduce:hidden">
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + seed * 0.7;
      const r = 70 + ((i * 47 + seed * 13) % 90);
      const size = 11 + ((i * 29 + seed) % 15);
      return (
        <span
          key={i}
          className="absolute opacity-0 animate-[lm-spark_900ms_cubic-bezier(.2,.8,.2,1)_forwards]"
          style={{
            left: '50%',
            top: `${38 + ((i * 17) % 30)}%`,
            width: size,
            height: size,
            clipPath: SPARK_CLIP,
            filter: 'drop-shadow(0 0 6px rgba(255, 221, 150, 0.95))',
            background: i % 3 ? '#f6dc9a' : '#fffaf0',
            '--dx': `${Math.cos(a) * r}px`,
            '--dy': `${Math.sin(a) * r * 0.9}px`,
            animationDelay: `${(i % 5) * 35}ms`,
          }}
        />
      );
    })}
  </div>
);

/**
 * Eli yang bergerak sesuai ekspresinya (kelas lm-gerak di index.css). Gambarnya
 * satu lembar, jadi dipotong di garis pinggang dan leher: bagian di atasnya
 * condong dan mengangguk dengan poros di garis itu, sehingga sambungannya
 * tidak pernah bergeser.
 */
const PINGGANG = (600 / 1754) * 100;
const LEHER = (345 / 1754) * 100;
const Figur = ({ outfit, skip, gerak, wajah, diam }) => {
  if (diam) return <Stage outfit={outfit} className="h-full w-full" skip={skip} wajah={wajah} />;
  return (
    <div data-gerak={gerak} className="lm-gerak relative h-full w-full">
      <div className="absolute inset-0" style={{ clipPath: `inset(${PINGGANG - 0.05}% -20% -5% -20%)` }}>
        <Stage outfit={outfit} className="h-full w-full" skip={skip} />
      </div>
      <div className="lm-torso absolute inset-0" style={{ transformOrigin: `47% ${PINGGANG}%` }}>
        <div className="absolute inset-0" style={{ clipPath: `inset(${LEHER - 0.05}% -20% ${100 - PINGGANG - 0.05}% -20%)` }}>
          <Stage outfit={outfit} className="h-full w-full" skip={skip} />
        </div>
        <div className="lm-kepala absolute inset-0" style={{ clipPath: `inset(-10% -20% ${100 - LEHER - 0.05}% -20%)`, transformOrigin: `47% ${LEHER}%` }}>
          <Stage outfit={outfit} className="h-full w-full" skip={skip} wajah={wajah} />
        </div>
      </div>
    </div>
  );
};

/** The preview playing now, so starting another one stops it. */
let playingPreview = null;

/**
 * A 30-second preview of the song's official release: Apple's own file,
 * loaded only when tapped, with a link to the song on Apple Music.
 */
const SongPreview = ({ listen, onLagu }) => {
  const audioRef = useRef(null);
  const [state, setState] = useState('idle'); // idle | loading | playing | paused | error
  const [progress, setProgress] = useState(0);

  // Stop when the costume changes or the story closes.
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
      onLagu(null);
    };
  }, [onLagu]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (playingPreview && playingPreview !== audio) playingPreview.pause();
    playingPreview = audio;
    setState('loading');
    try {
      await audio.play();
    } catch {
      setState('error');
    }
  };

  const playing = state === 'playing';
  return (
    <div data-pemutar className="mt-3 flex items-center gap-3 rounded-xl border border-[#d4a574]/40 bg-white/70 p-2 pr-3">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Jeda cuplikan' : `Putar cuplikan ${listen.title}`}
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[color:var(--retro-burgundy)] text-lg text-[color:var(--retro-cream)] transition-transform active:scale-95"
      >
        <i className={playing ? 'ri-pause-fill' : state === 'loading' ? 'ri-loader-4-line animate-spin' : 'ri-play-fill'} aria-hidden="true" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-[#3a2818]">{listen.title}</p>
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#d4a574]/30" aria-hidden="true">
          <div className="h-full rounded-full bg-[color:var(--retro-burgundy)] transition-[width] duration-200" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <p className="mt-1 text-[10px] leading-snug text-[#3a2818]/65">
          {state === 'error' ? 'Cuplikan tidak bisa diputar. ' : `Cuplikan 30 detik · ${listen.by || 'rekaman resmi JKT48'} (${listen.album}, ${listen.year}) · `}
          <a href={listen.link} target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-dotted underline-offset-2 hover:text-[color:var(--retro-burgundy)]">
            Apple Music
          </a>
        </p>
      </div>
      <audio
        ref={audioRef}
        src={listen.preview}
        preload="none"
        onPlaying={() => {
          setState('playing');
          onLagu('main');
        }}
        onPause={(e) => {
          setState((s) => (s === 'error' ? s : 'paused'));
          if (!e.currentTarget.ended) onLagu(null);
        }}
        onEnded={() => {
          setState('idle');
          setProgress(0);
          onLagu('usai');
        }}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 30))}
        onError={() => setState('error')}
      />
    </div>
  );
};

const YT = 'https://www.youtube-nocookie.com';
/** Pemutar YouTube yang terbuka sekarang: hanya satu, di panggung atau di cerita kostum. */
let tutupPemutar = null;
const bukaPemutar = (tutup) => {
  playingPreview?.pause();
  if (tutupPemutar !== tutup) tutupPemutar?.();
  tutupPemutar = tutup;
};

/** Video YouTube-nya, langsung diputar begitu terpasang. */
const PemutarYouTube = ({ listen, onLagu }) => {
  const frameRef = useRef(null);
  // Pemutar YouTube mengabari statusnya lewat postMessage (enablejsapi), tanpa skrip tambahan.
  useEffect(() => {
    const dengar = (e) => {
      if (e.origin !== YT || e.source !== frameRef.current?.contentWindow) return;
      let info;
      try {
        info = JSON.parse(e.data).info;
      } catch {
        return;
      }
      const st = info?.playerState;
      if (st === 1) onLagu('main');
      else if (st === 0) onLagu('usai');
      else if (st === 2) onLagu(null);
    };
    window.addEventListener('message', dengar);
    return () => {
      window.removeEventListener('message', dengar);
      onLagu(null);
    };
  }, [onLagu]);
  const src = `${YT}/embed/${listen.youtube}?enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}&autoplay=1&rel=0&modestbranding=1&playsinline=1&start=${listen.start || 0}${listen.end ? `&end=${listen.end}` : ''}`;
  return (
    <div className="aspect-video overflow-hidden rounded-lg bg-black">
      <iframe
        ref={frameRef}
        onLoad={() => frameRef.current?.contentWindow?.postMessage('{"event":"listening"}', YT)}
        src={src}
        title={`${listen.title} (YouTube)`}
        className="h-full w-full"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
};

/**
 * Tombol "Lagu" di panggung: cuplikan resmi lagu kostum yang dipakai, tanpa
 * membuka ceritanya. Lagu yang hanya ada di YouTube diputar di layar kecil di
 * panggung (videonya harus kelihatan, aturan YouTube).
 */
const TombolLagu = ({ listen, onLagu }) => {
  const audioRef = useRef(null);
  const [state, setState] = useState('idle'); // idle | loading | playing | error
  const [video, setVideo] = useState(false);
  const tutupVideo = useCallback(() => setVideo(false), []);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    return () => {
      if (!audio.paused) onLagu(null);
      audio.pause();
    };
  }, [onLagu]);
  const main = video || state === 'playing' || state === 'loading';
  const tekan = async () => {
    const audio = audioRef.current;
    if (!audio) {
      if (!video) bukaPemutar(tutupVideo);
      setVideo(!video);
      return;
    }
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (playingPreview && playingPreview !== audio) playingPreview.pause();
    playingPreview = audio;
    setState('loading');
    try {
      await audio.play();
    } catch (e) {
      setState(e?.name === 'AbortError' ? 'idle' : 'error');
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={tekan}
        aria-label={video ? `Tutup cuplikan ${listen.title}` : main ? `Jeda cuplikan ${listen.title}` : `Putar cuplikan ${listen.title}`}
        title={state === 'error' ? 'Cuplikan tidak bisa diputar, coba lagi' : listen.title}
        className={`absolute left-12 top-[6.75rem] z-20 flex w-10 flex-col items-center rounded-full border py-1.5 text-white/90 transition-colors sm:left-[calc(min(11vw,170px)+0.5rem)] sm:top-16 ${main ? 'border-[#e3bd6a] bg-[#7c2d34]' : 'border-white/15 bg-black/45'}`}
      >
        <i className={`${state === 'loading' ? 'ri-loader-4-line animate-spin' : video ? 'ri-close-line' : main ? 'ri-pause-fill' : state === 'error' ? 'ri-error-warning-line' : 'ri-music-2-line'} text-xl leading-6`} aria-hidden="true" />
        <span className="text-[9px] font-bold leading-3">Lagu</span>
      </button>
      {video && (
        <div data-pemutar className="absolute bottom-3 left-1/2 z-30 w-[min(17rem,80%)] -translate-x-1/2 rounded-xl border border-[#e3bd6a]/60 bg-[#2b1016]/90 p-1.5 shadow-xl sm:bottom-auto sm:left-[calc(min(11vw,170px)+3.5rem)] sm:top-16 sm:translate-x-0">
          <PemutarYouTube listen={listen} onLagu={onLagu} />
          <p className="truncate px-1 pt-1 text-[10px] text-white/85">
            {listen.title} · unggahan penggemar ({listen.channel})
          </p>
        </div>
      )}
      {listen.preview && (
        <audio
          ref={audioRef}
          data-lagu-panggung
          src={listen.preview}
          preload="none"
          onPlaying={() => {
            setState('playing');
            onLagu('main');
          }}
          onPause={(e) => {
            setState('idle');
            if (!e.currentTarget.ended) onLagu(null);
          }}
          onEnded={() => {
            setState('idle');
            onLagu('usai');
          }}
          onError={() => setState('error')}
        />
      )}
    </>
  );
};

/**
 * A fan upload of the song on YouTube (songs with no official release):
 * the youtube-nocookie player opens on tap, from the start to `end`.
 */
const VideoClip = ({ listen, onLagu }) => {
  const [open, setOpen] = useState(false);
  const tutup = useCallback(() => setOpen(false), []);
  const watch = `https://www.youtube.com/watch?v=${listen.youtube}`;
  return (
    <div data-pemutar className="mt-3 rounded-xl border border-[#d4a574]/40 bg-white/70 p-2">
      <div className="flex items-center gap-3 pr-1">
        <button
          type="button"
          onClick={() => {
            if (!open) bukaPemutar(tutup);
            setOpen(!open);
          }}
          aria-expanded={open}
          aria-label={open ? 'Tutup cuplikan' : `Putar cuplikan ${listen.title}`}
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[color:var(--retro-burgundy)] text-lg text-[color:var(--retro-cream)] transition-transform active:scale-95"
        >
          <i className={open ? 'ri-close-line' : 'ri-play-fill'} aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-[#3a2818]">{listen.title}</p>
          <p className="mt-1 text-[10px] leading-snug text-[#3a2818]/65">
            Cuplikan versi JKT48 · unggahan penggemar ({listen.channel}) ·{' '}
            <a href={watch} target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-dotted underline-offset-2 hover:text-[color:var(--retro-burgundy)]">
              YouTube
            </a>
          </p>
        </div>
      </div>
      {open && (
        <div className="mt-2">
          <PemutarYouTube listen={listen} onLagu={onLagu} />
        </div>
      )}
    </div>
  );
};

/** "Cerita kostum": what the song tells, and when Eli wore the costume. */
const CostumeStory = ({ set, id, onLagu, className = '' }) => (
  <aside id={id} className={`rounded-2xl border border-[#d4a574]/30 bg-[#fdf6ee] p-4 ${className}`}>
    <p className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.3em] text-[#9a5b4a]">
      <i className="ri-history-line text-sm" aria-hidden="true" /> Cerita kostum · {set.name}
    </p>
    {set.about && (
      <p className="mt-2 flex gap-1.5 text-sm italic leading-relaxed text-[#6b4a35]">
        <i className="ri-music-2-line mt-0.5 not-italic" aria-hidden="true" />
        <span>
          <span className="sr-only">Tentang lagunya: </span>
          {set.about}
        </span>
      </p>
    )}
    {set.listen && (set.listen.youtube ? <VideoClip key={set.id} listen={set.listen} onLagu={onLagu} /> : <SongPreview key={set.id} listen={set.listen} onLagu={onLagu} />)}
    {set.moment ? (
      <p className="mt-3 text-sm leading-relaxed text-[#3a2818]">
        {set.moment.text}{' '}
        {set.moment.to && (
          <Link to={set.moment.to} className="font-bold text-[color:var(--retro-burgundy)] hover:underline">Lihat momennya →</Link>
        )}
      </p>
    ) : (
      <p className="mt-2 text-sm leading-relaxed text-[#3a2818]/80">Cerita kapan Eli memakai kostum ini sedang kami kumpulkan.</p>
    )}
  </aside>
);

/**
 * Cara Eli bereaksi, menurut apa yang berubah: berputar untuk gaun atau
 * satu set, melompat kecil untuk sepatu, bergoyang untuk atasan, bawahan,
 * dan luaran, mengangguk untuk aksesori.
 */
const REAKSI = {
  putar: { ms: 760, bingkai: [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.06)', filter: 'brightness(1.25)', offset: 0.28 }, { transform: 'scaleX(1.03)', offset: 0.62 }, { transform: 'scaleX(1)' }] },
  lompat: { ms: 680, bingkai: [{ transform: 'none' }, { transform: 'scaleY(0.975)', offset: 0.16 }, { transform: 'translateY(-3.2%) scaleY(1.012)', offset: 0.42 }, { transform: 'scaleY(0.982)', offset: 0.72 }, { transform: 'none' }] },
  goyang: { ms: 760, bingkai: [{ transform: 'none', filter: 'brightness(1.15)' }, { transform: 'rotate(-1.5deg)', offset: 0.28 }, { transform: 'rotate(1.2deg)', offset: 0.62 }, { transform: 'none', filter: 'brightness(1)' }] },
  angguk: { ms: 520, bingkai: [{ transform: 'none' }, { transform: 'scaleY(0.986)', offset: 0.35 }, { transform: 'scaleY(1.004)', offset: 0.7 }, { transform: 'none' }] },
};
/** Dicolek: kepala dan badan terdorong sedikit ke arah `arah` (−1 kiri, 0 ke belakang, 1 kanan), lalu memantul. */
const colekan = (arah) => ({
  ms: 480,
  bingkai: arah
    ? [{ transform: 'none' }, { transform: `rotate(${arah * 1.7}deg)`, offset: 0.25 }, { transform: `rotate(${arah * -0.7}deg)`, offset: 0.6 }, { transform: 'none' }]
    : [{ transform: 'none' }, { transform: 'scale(0.982)', offset: 0.25 }, { transform: 'scale(1.008)', offset: 0.6 }, { transform: 'none' }],
});
/** Letak tombol wajah di kanvas, dalam persen: dari bawah mata sampai dagu. */
const WAJAH = { x: 40, y: 13.8, w: 14, h: 6.2 };
/** Bagian Eli yang bisa disentuh: kepala, wajah, dan kedua tangan; `onSentuh(bagian, x, y)`. */
const ZonaColek = ({ onSentuh }) => {
  const wajah = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    // Lewat papan ketik tidak ada titiknya: hidung.
    const x = e.detail && r.width ? (e.clientX - r.left) / r.width : 0.5;
    onSentuh(bagianWajah(x), WAJAH.x + x * WAJAH.w, WAJAH.y + WAJAH.h * 0.4);
  };
  return [
    { nama: 'Elus kepala Eli', letak: { x: 38, y: 5.5, w: 18, h: 8.2 }, onClick: () => onSentuh('kepala', 47, 8) },
    { nama: 'Colek wajah Eli', letak: WAJAH, onClick: wajah },
    { nama: 'Tos tangan kanan Eli', letak: { x: 27, y: 45.5, w: 10, h: 8.5 }, onClick: () => onSentuh('tangan', 32, 48) },
    { nama: 'Tos tangan kiri Eli', letak: { x: 57, y: 45.5, w: 10, h: 8.5 }, onClick: () => onSentuh('tangan', 62, 48) },
  ].map(({ nama, letak, onClick }) => (
    <button
      key={nama}
      type="button"
      onClick={onClick}
      aria-label={nama}
      className="pointer-events-auto absolute touch-manipulation rounded-[45%] outline-none focus-visible:ring-2 focus-visible:ring-[#e3bd6a]"
      style={{ left: `${letak.x}%`, top: `${letak.y}%`, width: `${letak.w}%`, height: `${letak.h}%`, WebkitTapHighlightColor: 'transparent' }}
    />
  ));
};
/**
 * Tiga stiker kecil yang meloncat dari tempat yang dicolek; jenisnya menurut bagian.
 * Untuk wajah mulainya di luar pipi, supaya ekspresinya tetap terlihat.
 */
const LONCAT = {
  kepala: ['hati'],
  pipi: ['hati', 'bunga', 'hati'],
  hidung: ['bintang', 'kilau', 'bintang'],
  tangan: ['kilau', 'hati', 'bintang'],
};
const EfekColek = ({ bagian, x, y, n }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 motion-reduce:hidden">
    {LONCAT[bagian].map((jenis, i) => {
      const arah = bagian === 'pipi' ? (x < 47 ? -1 : 1) : bagian === 'hidung' ? (i % 2 ? 1 : -1) : i - 1;
      const kiri = bagian === 'pipi' || bagian === 'hidung' ? 47 + arah * 11 : x;
      const dx = bagian === 'pipi' || bagian === 'hidung' ? arah * (70 + i * 80) : arah * 170;
      return (
        <span key={i} className="absolute w-[6%] opacity-0 animate-[lm-colek_950ms_cubic-bezier(.2,.8,.3,1)_forwards]" style={{ left: `${kiri}%`, top: `${bagian === 'kepala' ? 3 : y}%`, animationDelay: `${i * 80}ms`, '--dx': `${dx + ((n * 37) % 30)}%`, '--dy': `${-150 - ((i + n) % 3) * 80}%`, '--dr': `${arah * 24}deg` }}>
          <Stiker jenis={jenis} className="block w-full" />
        </span>
      );
    })}
  </div>
);
const reaksiUntuk = (a, b) => {
  const beda = (...slots) => slots.some((s) => a[s] !== b[s]);
  if (beda('dress')) return 'putar';
  if (beda('shoes', 'legs')) return beda('top', 'bottom') ? 'putar' : 'lompat';
  if (beda('top', 'bottom', 'outer')) return 'goyang';
  if (beda('accHead', 'accNeck', 'accHand')) return 'angguk';
  return null;
};

/** Ukuran kartu item: lebih besar di layar lebar yang cukup tinggi. */
const LEBAR_ITEM = 'w-[5.75rem] sm:w-[6.25rem] lg:w-[7.25rem] [@media(min-width:1024px)_and_(max-height:760px)]:w-[6.25rem]';
const LEBAR_SET = 'w-[6.25rem] sm:w-[6.75rem] lg:w-[8.25rem] [@media(min-width:1024px)_and_(max-height:760px)]:w-[6.75rem]';
const NAMA_ITEM = 'mt-1 line-clamp-2 min-h-[2.1rem] px-0.5 text-center text-[10.5px] font-bold leading-[1.05rem] lg:text-xs lg:leading-[1.05rem]';

/** Satu item di laci. */
const KartuItem = ({ item, outfit, fresh, onPick }) => {
  const worn = outfit[item.slot] === item.id;
  return (
    <button
      type="button"
      aria-pressed={worn}
      aria-label={item.name}
      title={item.name}
      onClick={() => onPick(item)}
      className={`group relative flex ${LEBAR_ITEM} flex-col rounded-2xl p-1.5 transition-all hover:-translate-y-0.5 ${worn ? TILE_ON : TILE_OFF}`}
    >
      <span className="relative block aspect-square overflow-hidden rounded-xl bg-gradient-to-b from-[#f6e7d2] to-[#e2c9a8]">
        <img
          src={thumbSrc(worn ? colourFile(item, outfit.tints?.[item.slot]) : item.file)}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-105"
        />
        {worn && <i className="ri-check-line absolute left-1 top-1 rounded-full bg-[#e3bd6a] px-1 text-xs text-[#2a1416]" aria-hidden="true" />}
        {(fresh || item.draft) && (
          <span className="absolute bottom-1 right-1 flex gap-0.5">
            {fresh && <span className="rounded-full bg-[#f3c969] px-1.5 py-0.5 text-[8.5px] font-black uppercase tracking-[0.1em] text-[#3a2818] shadow-sm">Baru</span>}
            {item.draft && <span className="rounded-full bg-white/90 px-1 text-[8.5px] font-bold text-[#6b4a35]">draft</span>}
          </span>
        )}
      </span>
      <span className={`${NAMA_ITEM} ${worn ? 'text-[#f0cf83]' : 'text-white/80'}`}>{item.name}</span>
    </button>
  );
};

/** Bunyi untuk perubahan gaya: menurut reaksi Eli, atau latarnya saja. */
const BUNYI = { putar: 'putar', lompat: 'sepatu', goyang: 'kain', angguk: 'aksesori' };
/** Lagu atau video sedang diputar: suasana mengalah. */
const adaLagu = () => Boolean((playingPreview && !playingPreview.paused) || document.querySelector('iframe[src*="youtube"], [data-lemari-cutscene]'));

const JUDUL_LEMBAR = { card: 'Simpan kartu', info: 'Cerita kostum', benda: 'Kenangan', album: 'Album kenangan' };
const SIMBOL = 'Bendanya simbol yang digambar Armeniaca. Tanggal dan teman panggungnya dari catatan show.';

/** Satu benda kenangan yang dibuka. */
const KartuBenda = ({ k, show, sisa, onLanjut, onAlbum }) => (
  <div className="rounded-2xl bg-[#fdf6ee] p-5 text-[#3a2818] sm:flex sm:items-center sm:gap-6">
    <div className="mx-auto w-32 flex-shrink-0 rounded-full bg-[radial-gradient(closest-side,#ffe9b8,transparent)] p-2 sm:w-44">
      <BendaKenangan id={k.id} className="w-full" />
    </div>
    <div className="mt-3 sm:mt-0">
      {show && <p className="text-xs font-bold text-[#9a5b4a]">{tanggalHari(show.date)} · Show ke-{show.no}</p>}
      <p className="mt-1 font-header text-2xl font-black leading-tight">{k.nama}</p>
      <p className="mt-2 text-[15px] leading-relaxed">{k.cerita}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} onClick={sisa ? onLanjut : onAlbum}>{sisa ? 'Kenangan berikutnya' : 'Buka album'}</button>
      </div>
      <p className="mt-3 text-[11px] leading-snug text-[#6b4a35]/80">{SIMBOL}</p>
    </div>
  </div>
);

/** Kenangan per kostum, urut dari kostum yang paling dulu dipakai Eli. */
const ALBUM = [...new Set([...KENANGAN].sort((a, b) => a.show - b.show).map((k) => k.set))].map((id) => ({
  set: LEMARI_SETS.find((s) => s.id === id),
  isi: KENANGAN.filter((k) => k.set === id),
}));

/** Semua kenangan, per kostum: yang belum dibuka masih bayangan. Di bawahnya, catatan pemain sendiri. */
const AlbumKenangan = ({ shows, ingatan, onPilih }) => {
  const catatan = shows.filter((s) => ingatan.catatan[s.no]);
  return (
    <>
      {ALBUM.map(({ set, isi }) => {
        const terbuka = isi.filter((k) => ingatan.dibuka.includes(k.id)).length;
        const lengkap = terbuka === isi.length;
        return (
          <section key={set.id} className="mb-4">
            <h3 className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-bold text-[#f6ece2]">
              {set.name}
              <span className={`flex-shrink-0 text-xs ${lengkap ? 'text-[#f0cf83]' : 'text-white/60'}`}>{lengkap ? <><i className="ri-sparkling-2-line" aria-hidden="true" /> Lengkap</> : `${terbuka} dari ${isi.length}`}</span>
            </h3>
            <ul className="grid grid-cols-3 gap-2 sm:gap-3">
              {isi.map((k) => {
                const buka = ingatan.dibuka.includes(k.id);
                const show = shows.find((s) => s.no === k.show);
                return (
                  <li key={k.id}>
                    <button type="button" onClick={() => onPilih(k)} aria-label={buka ? `${k.nama}, buka lagi` : `Kenangan ${show?.date.slice(0, 4)} yang belum dibuka, pergi ke harinya`} className={`flex h-full w-full flex-col items-center rounded-2xl p-2 text-center transition-transform hover:-translate-y-0.5 ${buka ? 'bg-[#fdf6ee] text-[#3a2818]' : 'bg-white/[0.06] text-white/70'}`}>
                      <BendaKenangan id={k.id} className={`w-16 sm:w-20 ${buka ? '' : 'opacity-30 brightness-0 invert'}`} />
                      <span className="mt-1 text-xs font-bold leading-tight">{buka ? k.nama : 'Belum dibuka'}</span>
                      <span className="mt-0.5 text-[11px] opacity-75">{show?.date.slice(0, 4)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {catatan.length > 0 && (
        <div className="mt-4 border-t border-white/10 pt-3">
          <p className="text-xs font-bold text-[#e3bd6a]">Kenanganmu</p>
          <ul className="mt-1.5 space-y-2">
            {catatan.map((s) => (
              <li key={s.no} className="text-sm leading-snug">
                <span className="text-[11px] text-white/60">{tanggalHari(s.date)}</span>
                <br />
                {ingatan.catatan[s.no]}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 text-[11px] leading-snug text-white/60">{SIMBOL} Semuanya tersimpan di browser ini saja.</p>
    </>
  );
};

const Lemari = () => {
  const [params, setParams] = useSearchParams();
  // `pilihan` = gaya pemain; di tab Kenangan panggung menampilkan gaya show yang dipilih, tanpa mengubahnya.
  const [pilihan, setOutfit] = useState(() => initialOutfit(params));
  const [name, setName] = useState(() => readSaved()?.name || '');
  const [template, setTemplate] = useState(() => (TEMPLATES.some((t) => t.id === readSaved()?.template) ? readSaved().template : 'photobooth'));
  const [history, setHistory] = useState([]);
  // "Baru" items: counted once per visit, in Jakarta's calendar.
  const [today] = useState(todayJakarta);
  const [tab, setTab] = useState(() => (/^\d+$/.test(params.get('show') || '') ? 'kenangan' : LACI[0].key));
  const kenangan = tab === 'kenangan';
  const kelompok = kelompokDari(tab);
  // Dress dan Kostum: dua laci, satu slot.
  const slotTab = slotLaci(tab);
  // Laci terakhir di tiap kelompok, supaya bolak-balik kelompok tidak mengulang dari awal.
  const laciTerakhir = useRef({});
  useEffect(() => {
    if (kelompok) laciTerakhir.current[kelompok.id] = tab;
  }, [kelompok, tab]);
  const [shows, setShows] = useState(null); // null = belum dimuat, [] = gagal
  const [hariIdx, setHariIdx] = useState(0);
  const [ingatan, setIngatan] = useState(bacaKenangan); // { dibuka, catatan }
  const [bendaId, setBendaId] = useState(null);
  const hari = (kenangan && shows?.[hariIdx]) || null;
  const outfit = useMemo(() => (hari ? gayaHari(hari) : pilihan), [hari, pilihan]);
  /** Apakah yang dipakai Eli tersimpan di laci ini? */
  const dipakaiDi = (key) => {
    const item = !KHUSUS.has(key) && itemById.get(outfit[slotLaci(key)]);
    return Boolean(item) && laciDari(item) === key;
  };
  const benda = hari ? kenanganDi(hari.no) : null;
  const [status, setStatus] = useState('idle'); // card: idle | capturing | done | error
  const [adaKartu, setAdaKartu] = useState(false); // sudah ada kartu tersimpan di kunjungan ini
  const [copied, setCopied] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true); // wide screens: the story card beside the stage
  const [sheet, setSheet] = useState(null); // 'card' | 'info' (phones) | null
  // Rak gaya, pilihan Acak, tantangan hari ini, dan pesan singkat.
  const [rak, setRak] = useState(bacaRak);
  const [acak, setAcak] = useState(bacaAcak);
  const tantangan = useMemo(() => tantanganHari(today), [today]);
  const ide = useMemo(() => ideTantangan(tantangan), [tantangan]);
  const [ikut, setIkut] = useState(false);
  const [selesaiHari, setSelesaiHari] = useState(bacaTantanganSelesai);
  const [pesan, setPesan] = useState(null); // { teks, aksi?: { label, fn } }
  const [kilas, setKilas] = useState(null); // ekspresi sesaat
  const [suara, setSuara] = useState(readSoundOn);
  const [sparkTick, setSparkTick] = useState(0); // bumps on every change: sparkle + "pop"
  const [dekat, setDekat] = useState(bacaDekat); // kartu setengah badan
  const [ukuran, setUkuran] = useState(bacaUkuran);
  const [stiker, setStiker] = useState([]);
  const [stikerPilih, setStikerPilih] = useState(null);
  const [kartu, setKartu] = useState(bacaKartu); // warna, kotak, muka
  const ubahKartu = (baru) => {
    const v = { ...kartu, ...baru };
    setKartu(v);
    tulisKartu(v);
  };
  const [laciKartu, setLaciKartu] = useState('bentuk');
  const cardRef = useRef(null);
  const tabRefs = useRef([]);
  const figureRef = useRef(null);
  const lembarRef = useRef(null);
  const stageAreaRef = useRef(null);
  // The figure's frame: as tall as the stage, unless the stage is too narrow.
  // The wide background is drawn at the same height and centre, so its floor
  // meets the feet.
  const [frame, setFrame] = useState(null); // { w, h }
  useEffect(() => {
    const el = stageAreaRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      const h = Math.min(el.clientHeight, el.clientWidth / CANVAS_ASPECT);
      setFrame({ w: Math.round(h * CANVAS_ASPECT), h: Math.round(h) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useKunciFokus(lembarRef, sheet);
  // Esc closes the open sheet.
  useEffect(() => {
    if (!sheet) return undefined;
    const onKey = (e) => e.key === 'Escape' && setSheet(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet]);

  // Eli bereaksi sesaat setelah gayanya berubah, sambil tersenyum sipit.
  const reaksiRef = useRef(null);
  const kilasRef = useRef(null);
  useEffect(() => {
    if (!sparkTick || !REAKSI[reaksiRef.current] || isMotionOff()) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const { bingkai, ms } = REAKSI[reaksiRef.current];
    figureRef.current?.animate?.(bingkai, { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)' });
    if (kilasRef.current) setKilas(kilasRef.current);
    const id = setTimeout(() => setKilas(null), 1500);
    return () => clearTimeout(id);
  }, [sparkTick]);

  // Pesan singkat hilang sendiri.
  useEffect(() => {
    if (!pesan) return undefined;
    const id = setTimeout(() => setPesan(null), pesan.aksi ? 6500 : 3200);
    return () => clearTimeout(id);
  }, [pesan]);

  const match = useMemo(() => matchSet(outfit), [outfit]);
  // Ekspresi: pilihan pemain, atau mengikuti lagunya; show ke-300 dan ke-400 selalu ceria.
  const [wajahPilihan, setWajahPilihan] = useState(bacaWajah);
  const ekspresi = wajahPilihan || ([300, 400].includes(hari?.no) ? 'ceria' : match && EKSPRESI_SET[match.set.id]) || (hari ? 'semangat' : 'senyum');
  const pilihWajah = (id) => {
    setWajahPilihan(id);
    tulisWajah(id);
    setKilas(null);
    bunyi('aksesori');
  };
  // Cuplikan lagu: Eli bergoyang selama diputar, lalu memberi salam saat usai.
  const [lagu, setLagu] = useState(null); // null | 'main' | 'salam' | 'senyum'
  const onLagu = useCallback((st) => {
    if (st !== 'usai') setLagu(st);
    else setLagu(isMotionOff() || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? null : 'salam');
  }, []);
  useEffect(() => {
    if (lagu !== 'salam' && lagu !== 'senyum') return undefined;
    const id = setTimeout(() => setLagu(lagu === 'salam' ? 'senyum' : null), lagu === 'salam' ? 2600 : 2200);
    return () => clearTimeout(id);
  }, [lagu]);
  // Menyentuh Eli: elus kepala, colek pipi atau hidung, tos tangan. `ke` = berapa kali berturut-turut di bagian itu.
  const [colek, setColek] = useState(null); // { bagian, ke, x, y, n }
  useEffect(() => {
    if (!colek) return undefined;
    const id = setTimeout(() => setColek(null), JEDA_ELUS);
    return () => clearTimeout(id);
  }, [colek]);
  const sentuh = (bagian, x, y) => {
    const ke = colek?.bagian === bagian ? colek.ke + 1 : 1;
    setColek({ bagian, ke, x, y, n: (colek?.n || 0) + 1 });
    if (bagian === 'kepala') bunyi('elus', { ke, ngambek: wajahColek(bagian, ke) === 'ngambek' });
    else bunyi(bagian === 'tangan' ? 'tos' : 'colek', { ke, hidung: bagian === 'hidung' });
    if (bagian !== 'kepala' && !isMotionOff() && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const { bingkai, ms } = bagian === 'tangan' ? REAKSI.lompat : colekan(bagian === 'hidung' ? 0 : x < 47 ? 1 : -1);
      figureRef.current?.animate?.(bingkai, { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)' });
    }
    if (!bacaSudahColek()) tulisSudahColek();
  };
  // Ajakan sekali per kunjungan, sampai pemain pernah mencoba.
  useEffect(() => {
    if (bacaSudahColek()) return undefined;
    const id = setTimeout(() => !bacaSudahColek() && setPesan((p) => p || { teks: 'Coba colek pipi Eli' }), 6000);
    return () => clearTimeout(id);
  }, []);
  const alt = useMemo(() => describeOutfit(outfit), [outfit]);
  const wornDraft = wornEntries(outfit).some(([, id]) => itemById.get(id)?.draft);
  const setLabel = match ? `${match.set.name}${match.modified ? ' (modifikasi)' : ''}` : null;
  const encoded = encodeOutfit(pilihan);
  const bgFile = itemById.get(outfit.bg)?.file;
  const wideBg = Boolean(itemById.get(outfit.bg)?.wide);

  // Remember the look and keep the address shareable.
  useEffect(() => {
    writeSaved(pilihan, name, template);
  }, [pilihan, name, template]);

  // Cutscene "Masuk Panggung" saat memakai Set Panggung (bisa dimatikan).
  const [cutscene, setCutscene] = useState(null); // { set, outfit }
  const [cutscenePref, setCutscenePref] = useState(readCutscenePref);
  const [songPref, setSongPref] = useState(readSongPref);
  const wearSet = (set) => {
    const next = applySet(outfit, set);
    const already = sameLook(next, outfit);
    change(() => next);
    if (!already && shouldPlayCutscene(cutscenePref)) {
      // Lagu dimulai di sini, di dalam klik, supaya browser mengizinkannya.
      let audio = null;
      if (songPref) {
        playingPreview?.pause();
        audio = startCutsceneSong(set);
      }
      setCutscene({ set, outfit: next, audio });
    }
  };
  const endCutscene = useCallback(() => setCutscene(null), []);

  /** Every change goes through here so it can be undone. */
  const change = (fn) => {
    const { outfit: next, diisi } = lengkapi(fn(pilihan));
    // Dari garis waktu, mengubah gaya berarti kembali ke lemari.
    if (kenangan) setTab('sets');
    if (sameLook(next, pilihan)) {
      if (diisi.length) setPesan({ teks: `${diisi.join(' + ')} tetap dipakai` });
      return;
    }
    if (diisi.length) setPesan({ teks: `Ditambah: ${diisi.join(' + ')}` });
    countPlay('lemari');
    setHistory((h) => pushHistory(h, pilihan));
    reaksiRef.current = reaksiUntuk(outfit, next);
    if (reaksiRef.current || outfit.bg !== next.bg) bunyi(BUNYI[reaksiRef.current] || 'latar');
    kilasRef.current = 'ceria';
    if (!reaksiRef.current) setKilas(null);
    setOutfit(next);
    setSparkTick((t) => t + 1);
  };
  /** Ketuk item di laci. Luaran melepas baju yang tidak muat di bawahnya dan menggantinya dengan yang sederhana. */
  const pilihItem = (item) => {
    if (item.slot !== 'outer' || outfit.outer === item.id) {
      const lepas = item.noOuter && outfit.outer && outfit[item.slot] !== item.id;
      if (lepas) setPesan({ teks: `${itemById.get(outfit.outer).name} dilepas, tidak muat` });
      const baru = toggleItem(outfit, item);
      if (item.noHead && outfit.accHead && !baru.accHead) setPesan({ teks: `${itemById.get(outfit.accHead).name} dilepas, tidak muat di tudung` });
      else if (item.slot === 'accHead' && baru.top !== outfit.top) setPesan({ teks: `Baju diganti: ${itemById.get(baru.top).name}` });
      change(() => baru);
      return;
    }
    const { outfit: next, swapped } = wearOuter(outfit, item);
    change(() => next);
    if (swapped.length) setPesan({ teks: `Baju diganti: ${swapped.join(' + ')}` });
  };
  const acakkan = (pilihan = acak) => {
    // Beberapa tarikan, supaya hasilnya tidak pernah sama dengan yang sedang dipakai.
    let next = outfit;
    for (let i = 0; i < 6 && sameLook(next, outfit); i++) next = acakGaya({ outfit, ...pilihan });
    change(() => next);
  };
  const ubahAcak = (baru) => {
    setAcak(baru);
    tulisAcak(baru);
  };

  // Kenangan: catatan show dimuat saat tabnya dibuka; ?show=300 langsung ke show itu.
  const muatKenangan = useCallback(() => {
    setShows(null);
    muatShow().then(
      (list) => {
        const minta = Number(params.get('show')) || KENANGAN[0].show;
        setHariIdx(Math.max(0, list.findIndex((s) => s.no === minta)));
        setShows(list);
      },
      () => setShows([]),
    );
  }, [params]);
  useEffect(() => {
    if (kenangan && !shows) muatKenangan();
  }, [kenangan]); // eslint-disable-line react-hooks/exhaustive-deps
  // Kostum semua set disiapkan, supaya bajunya tidak kosong saat garis waktu digeser.
  useEffect(() => {
    if (!kenangan) return undefined;
    const gambar = LEMARI_SETS.flatMap((s) => s.items).map((id) => {
      const img = new Image();
      img.src = fullSrc(itemById.get(id).file);
      return img;
    });
    return () => gambar.splice(0);
  }, [kenangan]);
  const keHari = (i) => {
    const s = shows[i];
    if (!s || i === hariIdx) return;
    const ganti = reaksiUntuk(outfit, gayaHari(s));
    setHariIdx(i);
    bunyi('detik', { di: i / Math.max(1, shows.length - 1) });
    // Menemukan benda yang belum dibuka: kaget senang.
    const k = kenanganDi(s.no);
    kilasRef.current = k && !ingatan.dibuka.includes(k.id) ? 'kaget' : null;
    if (ganti || kilasRef.current) {
      reaksiRef.current = ganti || 'lompat';
      setSparkTick((t) => t + 1);
    }
  };
  const ubahIngatan = (next) => {
    setIngatan(next);
    tulisKenangan(next);
  };
  const cariKenangan = () => {
    const k = kenanganBerikut(shows, hariIdx, ingatan.dibuka);
    if (!k) setSheet('album');
    else if (k.show === hari.no) bukaBenda(k);
    else keHari(shows.findIndex((s) => s.no === k.show));
  };
  const bukaBenda = (k) => {
    if (!ingatan.dibuka.includes(k.id)) ubahIngatan({ ...ingatan, dibuka: [...ingatan.dibuka, k.id] });
    setBendaId(k.id);
    setSheet('benda');
    bunyi('kenangan', { ke: KENANGAN.indexOf(k) });
  };
  const catat = (teks) => {
    const catatan = { ...ingatan.catatan, [hari.no]: teks };
    if (!teks.trim()) delete catatan[hari.no];
    ubahIngatan({ ...ingatan, catatan });
  };

  const simpanRak = (next) => {
    setRak(next);
    return tulisRak(next);
  };
  const tersimpan = rak.some((g) => sameLook(g, outfit));
  const simpanGaya = () => {
    if (tersimpan) {
      setPesan({ teks: 'Gaya ini sudah ada di Gayaku.' });
      return;
    }
    if (rak.length >= GAYA_MAX) {
      setPesan({ teks: 'Rak penuh. Hapus satu dulu di Gayaku.' });
      return;
    }
    const awet = simpanRak(tambahGaya(rak, outfit));
    bunyi('simpan');
    setPesan({ teks: awet ? 'Disimpan di Gayaku.' : 'Tersimpan, tapi hanya untuk kunjungan ini.' });
  };
  const buangGaya = (g) => {
    const lama = rak;
    simpanRak(hapusGaya(rak, g));
    setPesan({ teks: 'Gaya dihapus dari rak.', aksi: { label: 'Batalkan', fn: () => simpanRak(lama) } });
  };

  const undo = useCallback(() => {
    if (kenangan) return;
    setHistory((h) => {
      if (!h.length) return h;
      setOutfit(h.at(-1));
      return h.slice(0, -1);
    });
  }, [kenangan]);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA)$/.test(e.target?.tagName)) {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo]);
  useEffect(() => {
    // Garis waktu digeser cepat: alamat ditulis setelah berhenti (browser membatasi jumlahnya).
    if (kenangan && !hari) return undefined;
    const next = hari ? { show: String(hari.no) } : { o: encoded };
    const id = setTimeout(() => {
      const [k, v] = Object.entries(next)[0];
      if (params.get(k) !== v) setParams(next, { replace: true });
    }, hari ? 350 : 0);
    return () => clearTimeout(id);
  }, [encoded, hari, kenangan]); // eslint-disable-line react-hooks/exhaustive-deps

  const onTabKey = (e, idx) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step || !kelompok) return;
    e.preventDefault();
    const { laci } = kelompok;
    const next = (idx + step + laci.length) % laci.length;
    setTab(laci[next].key);
    tabRefs.current[next]?.focus();
  };

  const shareUrl = `https://${SITE}${PATH}?${hari ? `show=${hari.no}` : `o=${encoded}`}`;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const saveCard = useCallback(async () => {
    if (!cardRef.current) return;
    setStatus('capturing');
    const filename = `lemari-eli-${template}${ukuran === 'story' ? '-story' : ''}-${today}.png`;
    try {
      const blob = await kartuJadiBlob(cardRef.current, { pixelRatio: 2, backgroundColor: '#fdf6ee' });
      // A look saved as a card pays the day's arcade buah (lib/gameRewards.js).
      claimGameBuah('lemari', 1);
      bunyi('kamera');
      if (ikut) {
        setSelesaiHari(today);
        tulisTantanganSelesai(today);
      }
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Lemari Eli' });
          setStatus('done');
          setAdaKartu(true);
          setTimeout(() => setStatus('idle'), 2000);
          return;
        } catch (e) {
          if (e?.name === 'AbortError') {
            setStatus('idle');
            return;
          }
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus('done');
      setAdaKartu(true);
      setTimeout(() => setStatus('idle'), 2000);
    } catch (e) {
      console.error('[Lemari] card failed:', e);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  }, [template, ukuran, ikut, today]);

  // Judul dan kalimat kartu: Set Panggung, lalu tantangan yang diikuti.
  const judulKartu = hari ? `Show ke-${hari.no}` : ikut && !(match && !match.modified) ? tantangan.judul : setLabel;
  const catatanHari = hari ? ingatan.catatan[hari.no] || '' : '';
  const kalimatKartu = hari ? catatanHari.trim() || `${match?.set.name || hari.unitSong || 'Theater'}, di setlist ${hari.setlist}.` : ikut ? `Tantangan hari ini: ${tantangan.ajakan}` : match?.set.about;

  const cardLabel = { idle: 'Simpan kartu', capturing: 'Menyiapkan…', done: 'Tersimpan ✓', error: 'Gagal, coba lagi' }[status];

  // The card: live preview, shape, "Didandani oleh" and save. Beside the
  // stage on wide screens, after the wardrobe on phones.
  const ukuranKini = UKURAN.find((u) => u.id === ukuran);
  const tempel = (jenis) => {
    const next = tambahStiker(stiker, jenis);
    setStiker(next);
    setStikerPilih(next.at(-1).id);
    bunyi('stiker');
  };
  const [captionSiap, setCaptionSiap] = useState(false);
  const salinCaption = async () => {
    const gaya = judulKartu ? `Gayanya: ${judulKartu}. ` : '';
    try {
      await navigator.clipboard.writeText(`Aku habis mendandani Eli di Lemari Eli 🎀🐻 ${gaya}Sekarang giliranmu 👉 ${shareUrl}\n\n(game buatan penggemar) #LemariEli`);
      setCaptionSiap(true);
      setTimeout(() => setCaptionSiap(false), 1800);
    } catch {
      setPesan({ teks: 'Caption belum bisa disalin' });
    }
  };
  const booth = template === 'photobooth';
  const isiKartu = { template, ukuran, outfit, ekspresi, dekat, setLabel: judulKartu, about: kalimatKartu, tanggal: hari ? tanggalHari(hari.date) : undefined, name: cleanName(name), stiker, ...kartu };
  const cardSection = (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <div className="flex w-full max-w-[280px] flex-shrink-0 flex-col items-center gap-3">
        <CardPreview {...isiKartu} besar>
          {(skala) => <PeganganStiker stiker={stiker} skala={skala} pilih={stikerPilih} onPilih={setStikerPilih} onUbah={setStiker} />}
        </CardPreview>
      </div>
      <div className="w-full min-w-0 flex-1">
        <div role="group" aria-label="Hias kartu" className="mb-3 flex rounded-full bg-[color:var(--retro-brown-dark)]/10 p-1">
          {[['bentuk', 'Bentuk', 'ri-layout-4-line'], ['muka', 'Muka', 'ri-emotion-laugh-line'], ['stiker', 'Stiker', 'ri-bear-smile-line']].map(([id, label, icon]) => (
            <button key={id} type="button" aria-pressed={laciKartu === id} onClick={() => setLaciKartu(id)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-colors ${laciKartu === id ? 'bg-white text-[color:var(--retro-burgundy)] shadow-sm' : 'text-[color:var(--retro-text-primary)]'}`}>
              <i className={`${icon} text-base`} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
        {laciKartu === 'stiker' && <LaciStiker stiker={stiker} pilih={stikerPilih} penuh={stiker.length >= STIKER_MAX} onTambah={tempel} onUbah={setStiker} />}
        {laciKartu === 'muka' && <LaciMuka muka={booth ? wajahBooth(ekspresi, kartu.muka, kartu.kotak) : null} ekspresi={ekspresi} onMuka={(muka) => ubahKartu({ muka })} onEkspresi={pilihWajah} />}
        {laciKartu === 'bentuk' && (
          <>
            <div role="radiogroup" aria-label="Bentuk kartu" className="mt-1.5 flex flex-wrap gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={template === t.id}
                  onClick={() => setTemplate(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    template === t.id ? 'border-[color:var(--retro-burgundy)] bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]' : 'border-[color:var(--retro-brown-dark)]/12 bg-white/70 text-[color:var(--retro-text-primary)] hover:border-[color:var(--retro-burgundy)]/40'
                  }`}
                >
                  <i className={`${t.icon} text-sm`} aria-hidden="true" /> {t.label}
                </button>
              ))}
            </div>
            {booth && (
              <div role="radiogroup" aria-label="Isi photobooth" className="mt-2 flex flex-wrap gap-2">
                {KOTAK.map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={kartu.kotak === n} onClick={() => ubahKartu({ kotak: n })} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${kartu.kotak === n ? 'border-[color:var(--retro-burgundy)] bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]' : 'border-[color:var(--retro-brown-dark)]/12 bg-white/70 text-[color:var(--retro-text-primary)] hover:border-[color:var(--retro-burgundy)]/40'}`}>
                    <i className={`${{ 3: 'ri-user-line', 4: 'ri-layout-grid-line', 9: 'ri-grid-line' }[n]} text-sm`} aria-hidden="true" /> {n === 3 ? 'Baju + 3 muka' : `${n} muka`}
                  </button>
                ))}
              </div>
            )}
            {(booth || template === 'imut') && <PilihWarna warna={kartu.warna} onPilih={(warna) => ubahKartu({ warna })} />}
            <div role="radiogroup" aria-label="Ukuran kartu" className="mt-2 flex flex-wrap gap-2">
              {UKURAN.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  role="radio"
                  aria-checked={ukuran === u.id}
                  onClick={() => {
                    setUkuran(u.id);
                    tulisUkuran(u.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    ukuran === u.id ? 'border-[color:var(--retro-burgundy)] bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]' : 'border-[color:var(--retro-brown-dark)]/12 bg-white/70 text-[color:var(--retro-text-primary)] hover:border-[color:var(--retro-burgundy)]/40'
                  }`}
                >
                  <i className={`${u.icon} text-sm`} aria-hidden="true" /> {u.label}
                </button>
              ))}
            </div>
            {/* Photobooth selalu setengah badan. */}
            {template !== 'photobooth' && (
              <div role="radiogroup" aria-label="Bingkai kartu" className="mt-2 flex flex-wrap gap-2">
                {[[false, 'Seluruh badan', 'ri-user-line'], [true, 'Setengah badan', 'ri-zoom-in-line']].map(([v, label, icon]) => (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={dekat === v}
                    onClick={() => {
                      setDekat(v);
                      tulisDekat(v);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                      dekat === v ? 'border-[color:var(--retro-burgundy)] bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]' : 'border-[color:var(--retro-brown-dark)]/12 bg-white/70 text-[color:var(--retro-text-primary)] hover:border-[color:var(--retro-burgundy)]/40'
                    }`}
                  >
                    <i className={`${icon} text-sm`} aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="flex-1 min-w-[180px] text-[10px] font-black uppercase tracking-[0.2em] text-[color:var(--retro-text-muted)]">
            Didandani oleh (opsional)
            <input
              type="text"
              value={name}
              maxLength={NAME_MAX}
              onChange={(e) => setName(e.target.value.slice(0, NAME_MAX))}
              onBlur={() => setName((n) => cleanName(n))}
              placeholder="Nama atau akun X"
              className="mt-1 block w-full rounded-xl border border-[color:var(--retro-brown-dark)]/15 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-[color:var(--retro-text-primary)] focus:border-[color:var(--retro-burgundy)] focus:outline-none"
            />
          </label>
          <button type="button" className={btnPrimary} onClick={saveCard} disabled={status === 'capturing'}>
            <i className={status === 'capturing' ? 'ri-loader-4-line animate-spin' : 'ri-image-add-line'} aria-hidden="true" /> {cardLabel}
          </button>
          <button type="button" className={btnGhost} onClick={salinCaption}>
            <i className={captionSiap ? 'ri-check-line' : 'ri-file-copy-line'} aria-hidden="true" /> {captionSiap ? 'Caption tersalin' : 'Salin caption'}
          </button>
        </div>
        <p className="mt-2 text-[11px] text-[color:var(--retro-text-muted)]">Kartu 1080×{2 * ukuranKini.tinggi}, {ukuranKini.untuk}.</p>
        {adaKartu && <AjakOmikuji sama={!hari} />}
      </div>
    </div>
  );

  const motionOff = useMotionOff();
  const infoBody = (
    <>
      {match ? (
        <CostumeStory set={match.set} onLagu={onLagu} />
      ) : hari ? (
        <p className="rounded-2xl border border-[#d4a574]/30 bg-[#fdf6ee] p-4 text-sm leading-relaxed text-[#6b4a35]">
          <b>{hari.unitSong || hari.setlist}.</b> {hari.unitSong ? 'Kostum lagu ini belum ada di lemari' : 'Lagu unit Eli di show ini belum tercatat'}, jadi Eli memakai baju latihan.
        </p>
      ) : (
        <p className="rounded-2xl border border-[#d4a574]/30 bg-[#fdf6ee] p-4 text-sm leading-relaxed text-[#6b4a35]">
          <i className="ri-sparkling-2-line text-[color:var(--retro-burgundy)]" aria-hidden="true" /> Pakai satu <b>Set Panggung</b> untuk membaca cerita kostumnya: lagu apa, dan kapan Eli memakainya.
        </p>
      )}
      {dipakaiDi(tab) && itemById.get(outfit[slotTab]).note && (
        <p className="mt-3 flex gap-1.5 rounded-2xl bg-black/30 p-3 text-xs leading-relaxed text-white/80">
          <i className={`${tab === 'bg' ? 'ri-map-pin-2-line' : 'ri-sparkling-line'} mt-0.5 text-[#e3bd6a]`} aria-hidden="true" />
          <span>
            <b className="text-white">{itemById.get(outfit[slotTab]).name}.</b> {itemById.get(outfit[slotTab]).note}
          </span>
        </p>
      )}
      {wornDraft && <p className="mt-3 text-[11px] text-white/55">Sebagian gambar masih draft; versi rapi dari ilustrator menyusul.</p>}
      {COMING.length > 0 && <p className="mt-2 text-[11px] text-white/55">Segera hadir: {COMING.join(', ')}.</p>}
    </>
  );
  // Di ponsel, lembar cerita mengecil selama lagu diputar supaya Eli terlihat bergoyang.
  // Selama cuplikan diputar Eli bernyanyi, berselang dengan ekspresi lagunya (kecuali pemain memilih muka sendiri).
  const [bernyanyi, setBernyanyi] = useState(false);
  const ikutNyanyi = lagu === 'main' && Boolean(match) && !wajahPilihan && !motionOff;
  useEffect(() => {
    if (!ikutNyanyi) return undefined;
    setBernyanyi(true);
    const id = setInterval(() => setBernyanyi((b) => !b), 1900);
    return () => {
      clearInterval(id);
      setBernyanyi(false);
    };
  }, [ikutNyanyi]);
  const intip = sheet === 'info' && Boolean(lagu);
  useEffect(() => {
    if (intip) lembarRef.current?.querySelector('[data-pemutar]')?.scrollIntoView({ block: 'center' });
  }, [intip]);
  const activeTab = tab === 'acak' ? ACAK : LACI.find((t) => t.key === tab);
  // Suasana lagunya berlaku di tempat lagu itu dan di panggung teater.
  const suasana = ([match?.set.bg, 'bg-teater'].includes(outfit.bg) && match?.set.suasana) || itemById.get(outfit.bg)?.suasana || null;
  // Bunyi suasana; berhenti bersama "Jeda animasi", seperti gambarnya.
  const tampil = colek ? wajahColek(colek.bagian, colek.ke) : lagu === 'salam' ? 'tenang' : lagu === 'senyum' ? 'ceria' : ikutNyanyi && bernyanyi ? wajahNyanyi(match.set.id) : !motionOff && kilas && !(kilas === 'ceria' && ekspresi !== 'senyum') ? kilas : ekspresi;
  const gerak = colek ? tampil : lagu === 'salam' ? 'salam' : lagu === 'main' && match ? goyangLagu(match.set.id) : tampil;
  const suasanaBunyi = motionOff ? null : suasana;
  useEffect(() => (suasanaBunyi ? putarSuasana(suasanaBunyi, adaLagu) : undefined), [suasanaBunyi]);
  const ubahSuara = () => {
    writeSoundOn(!suara);
    setSuara(!suara);
    if (!suara) bunyi('aksesori');
  };
  const tombolSuara = (kelas) => (
    <button type="button" className={kelas} onClick={ubahSuara} aria-pressed={suara} aria-label={suara ? 'Matikan suara' : 'Nyalakan suara'} title={suara ? 'Matikan suara' : 'Nyalakan suara'}>
      <i className={`${suara ? 'ri-volume-up-line' : 'ri-volume-mute-line'} text-lg`} aria-hidden="true" />
    </button>
  );
  const tabColours = dipakaiDi(tab) ? coloursOf(itemById.get(outfit[slotTab])) : [];

  return (
    <div className="relative flex h-[100dvh] w-full select-none flex-col overflow-hidden supports-[overflow:clip]:overflow-clip bg-[#170c0e] text-[#f6ece2]" style={{ fontFamily: SANS }}>
      <Seo {...PAGES.lemari} />

      {/* RUANGAN — latar kostum diperbesar dan dikaburkan, digelapkan ke tepi,
          dengan tirai beludru di kedua sisi. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {bgFile && !wideBg && <img src={fullSrc(bgFile)} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl transition-opacity duration-500" />}
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 70% 75% at 50% 42%, rgba(23,12,14,0) 0%, rgba(23,12,14,0.55) 55%, rgba(14,6,8,0.96) 100%)' }} />
        <div className="absolute inset-x-0 top-0 h-[4.75rem] sm:h-16" style={{ background: 'repeating-radial-gradient(circle at 50% -60%, #5a0f17 0 14px, #86202b 14px 24px)', boxShadow: '0 8px 24px rgba(0,0,0,0.55)', borderBottom: '2px solid rgba(201,162,74,0.7)' }} />
      </div>

      {/* HEADER */}
      <header className="relative z-30 flex h-[4.75rem] flex-shrink-0 items-center gap-1.5 px-2.5 pt-4 sm:h-16 sm:gap-2 sm:px-5 sm:pt-0">
        <Link to="/mini-games" aria-label="Kembali ke Mini games" title="Mini games" className={ICON_BTN}>
          <i className="ri-arrow-left-s-line text-xl" aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <h1 className="flex items-center gap-1.5 whitespace-nowrap font-header text-lg font-black leading-none tracking-tight text-[#fbeee0] sm:text-2xl">
            Lemari Eli
            <span className="hidden rounded-full bg-[#e3bd6a]/20 px-1.5 py-0.5 font-sans text-[9px] sm:inline font-black uppercase tracking-[0.2em] text-[#e3bd6a]">Beta</span>
          </h1>
          <p className="mt-1 truncate text-[11px] text-white/65 sm:text-xs">
            {hari ? (
              <>
                <i className="ri-history-line text-[#e3bd6a]" aria-hidden="true" /> Show ke-{hari.no}
              </>
            ) : setLabel && !(ikut && match?.modified) ? (
              <>
                <i className="ri-sparkling-2-line text-[#e3bd6a]" aria-hidden="true" /> {setLabel}
              </>
            ) : (
              ikut ? `Tantangan: ${tantangan.judul}` : 'Gaya pilihanmu'
            )}
          </p>
        </div>
        <div className="ml-auto flex flex-shrink-0 items-center gap-1 sm:gap-1.5">
          <button type="button" className={ICON_BTN} onClick={() => { acakkan(); setTab('acak'); }} aria-label="Acak" title="Acak">
            <i className="ri-shuffle-line text-lg" aria-hidden="true" />
          </button>
          <button type="button" className={ICON_BTN} onClick={undo} disabled={!history.length || kenangan} aria-label="Urungkan" title="Urungkan (Ctrl/⌘ Z)" aria-keyshortcuts="Control+Z Meta+Z">
            <i className="ri-arrow-go-back-line text-lg" aria-hidden="true" />
          </button>
          <button type="button" className={`${ICON_BTN_SM} ${tersimpan ? 'text-[#f29aa8]' : ''}`} onClick={simpanGaya} aria-label={tersimpan ? 'Gaya ini sudah di Gayaku' : 'Simpan ke Gayaku'} title={tersimpan ? 'Sudah di Gayaku' : 'Simpan ke Gayaku'}>
            <i className={`${tersimpan ? 'ri-heart-3-fill' : 'ri-heart-3-line'} text-lg`} aria-hidden="true" />
          </button>
          <button type="button" className={ICON_BTN_SM} onClick={() => change(() => startingOutfit())} aria-label="Reset" title="Reset">
            <i className="ri-refresh-line text-lg" aria-hidden="true" />
          </button>
          <button type="button" className={ICON_BTN_SM} onClick={copyLink} aria-label={copied ? 'Link tersalin' : 'Salin link'} title={copied ? 'Link tersalin' : 'Salin link'}>
            <i className={`${copied ? 'ri-check-line text-[#e3bd6a]' : 'ri-link'} text-lg`} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${ICON_BTN} ${panelOpen ? 'lg:border-[#e3bd6a]/60 lg:text-[#e3bd6a]' : ''}`}
            onClick={() => (window.matchMedia?.('(min-width: 1024px)').matches ? setPanelOpen((o) => !o) : setSheet('info'))}
            aria-label="Cerita kostum"
            title="Cerita kostum"
          >
            <i className="ri-history-line text-lg" aria-hidden="true" />
          </button>
          {tombolSuara(ICON_BTN_SM)}
          <button type="button" className={ICON_BTN} onClick={() => setMotionOff(!motionOff)} aria-pressed={motionOff} aria-label={motionOff ? 'Putar animasi' : 'Jeda animasi'} title={motionOff ? 'Putar animasi' : 'Jeda animasi'}>
            <i className={`${motionOff ? 'ri-play-circle-line' : 'ri-pause-circle-line'} text-lg`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setSheet('card')}
            className="relative before:absolute before:-inset-x-0.5 before:-inset-y-1 before:content-[''] ml-0.5 inline-flex h-9 flex-shrink-0 items-center gap-1.5 rounded-full sm:h-10 bg-gradient-to-b from-[#f0cf83] to-[#c8952a] px-3 text-xs font-black text-[#2a1416] shadow-[0_4px_18px_rgba(227,189,106,0.35)] transition-transform hover:-translate-y-px active:scale-95 sm:px-4"
            aria-label="Simpan kartu"
          >
            <i className="ri-image-add-line text-base" aria-hidden="true" />
            <span className="hidden sm:inline">Simpan kartu</span>
          </button>
        </div>
      </header>

      {/* PANGGUNG */}
      <main ref={stageAreaRef} className="relative z-10 min-h-0 flex-1">
        {/* Latar lebar: setinggi bingkai figur, di tengah yang sama. */}
        {wideBg && frame && (
          <>
            <img
              src={wideSrc(bgFile)}
              fetchPriority="high"
              alt=""
              aria-hidden="true"
              draggable="false"
              className="pointer-events-none absolute bottom-0 left-1/2 max-w-none -translate-x-1/2 select-none"
              style={{ height: frame.h, width: 'auto' }}
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse 75% 85% at 50% 55%, rgba(14,6,8,0) 55%, rgba(14,6,8,0.75) 100%)' }} />
          </>
        )}
        {/* Lampu sorot + lingkar cahaya di lantai. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'conic-gradient(from 180deg at 50% -12%, transparent 0deg 158deg, rgba(255,236,196,0.16) 170deg, rgba(255,244,220,0.24) 180deg, rgba(255,236,196,0.16) 190deg, transparent 202deg 360deg)' }}
        />
        {suasana && !motionOff && <Suasana key={`b-${suasana}`} jenis={suasana} />}
        {/* Lampu panggung meredup selama salam penutup. */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-700 ${lagu === 'salam' && !motionOff ? 'opacity-60' : 'opacity-0'}`} />
        <div className="absolute inset-0 flex items-end justify-center">
          <div
            role="img"
            aria-label={alt}
            className="relative h-full max-w-full"
            style={{
              aspectRatio: CANVAS_ASPECT,
              ...(frame ? { width: frame.w, height: frame.h } : null),
              ...(wideBg ? null : NARROW_MASK),
            }}
          >
            {!wideBg && bgFile && <img src={fullSrc(bgFile)} alt="" draggable="false" className="absolute inset-0 h-full w-full select-none object-contain" />}
            <div ref={figureRef} className="relative h-full w-full" style={{ transformOrigin: '47% 94%' }}>
            <div className={`h-full w-full ${motionOff ? '' : 'origin-[47%_94%] motion-safe:animate-[lm-napas_4.4s_ease-in-out_infinite]'}`}>
              <Figur outfit={outfit} skip={bgFile} gerak={gerak} diam={motionOff} wajah={<Wajah ekspresi={tampil} diam={motionOff} />} />
            </div>
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center">
          <div className="relative h-full max-w-full" style={{ aspectRatio: CANVAS_ASPECT, ...(frame ? { width: frame.w, height: frame.h } : null) }}>
            <ZonaColek onSentuh={sentuh} />
            {colek && !motionOff && <EfekColek key={colek.n} {...colek} />}
          </div>
        </div>
        {/* Benda kenangan di samping kaki Eli. */}
        {benda && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center">
            <div className="relative h-full max-w-full" style={{ aspectRatio: CANVAS_ASPECT, ...(frame ? { width: frame.w, height: frame.h } : null) }}>
              <button
                key={benda.id}
                type="button"
                onClick={() => bukaBenda(benda)}
                aria-label={`Buka kenangan: ${benda.nama}`}
                title={benda.nama}
                className="pointer-events-auto absolute w-[17%] min-w-[3.25rem] -translate-x-1/2 -translate-y-[78%] transition-transform hover:scale-110 active:scale-95 motion-safe:animate-[lemari-in_400ms_ease-out]"
                style={{ left: `${benda.letak[0]}%`, top: `${benda.letak[1]}%` }}
              >
                <span aria-hidden="true" className={`absolute -inset-[35%] rounded-full ${motionOff ? '' : 'motion-safe:animate-pulse'}`} style={{ background: 'radial-gradient(closest-side, rgba(255,226,150,0.55), transparent)' }} />
                <BendaKenangan id={benda.id} className="relative w-full drop-shadow-[0_6px_6px_rgba(0,0,0,0.45)]" />
              </button>
            </div>
          </div>
        )}
        {!wideBg && <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[1%] left-1/2 h-[9%] w-[min(52vh,80vw)] -translate-x-1/2 rounded-[50%]"
          style={{ background: 'radial-gradient(closest-side, rgba(255,232,190,0.28), transparent)' }}
        />}
        {suasana && !motionOff && <Suasana key={`d-${suasana}`} jenis={suasana} depan />}
        {!motionOff && !suasana && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 motion-reduce:hidden">
            {Array.from({ length: 12 }, (_, i) => (
              <span
                key={i}
                className="absolute h-1 w-1 rounded-full bg-amber-100/70 animate-[lc-mote_4.2s_ease-in-out_infinite]"
                style={{ left: `${43 + ((i * 37) % 15)}%`, top: `${14 + ((i * 53) % 70)}%`, animationDelay: `${(i * 0.37) % 3.6}s` }}
              />
            ))}
          </div>
        )}
        {sparkTick > 0 && !motionOff && <Sparkles key={sparkTick} seed={sparkTick} />}

        {/* Cerita kostum (layar lebar): kartu program di sisi kanan panggung. */}
        {panelOpen && (
          <aside aria-label="Cerita kostum" className="absolute top-2 hidden max-h-[calc(100%-1rem)] w-[340px] overflow-y-auto rounded-3xl border border-white/10 bg-[#1c1012]/75 p-3 shadow-2xl backdrop-blur-md [scrollbar-width:thin] lg:right-[calc(min(11vw,170px)+0.5rem)] lg:block">
            {infoBody}
          </aside>
        )}
        {/* Tombol suara di ponsel: header sudah penuh. */}
        {tombolSuara('absolute left-12 top-2 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/90 sm:hidden')}
        {/* Jalan pintas ke muka-muka Eli. */}
        <button
          type="button"
          onClick={() => setTab('wajah')}
          aria-label="Ganti muka Eli"
          className={`absolute left-12 top-14 z-20 flex w-10 flex-col items-center rounded-full border py-1.5 text-white/90 transition-colors sm:left-[calc(min(11vw,170px)+0.5rem)] sm:top-3 ${tab === 'wajah' ? 'border-[#e3bd6a] bg-[#7c2d34]' : 'border-white/15 bg-black/45'}`}
        >
          <i className="ri-emotion-laugh-line text-xl leading-6" aria-hidden="true" />
          <span className="text-[9px] font-bold leading-3">Muka</span>
        </button>
        {match?.set.listen && (
          <TombolLagu
            key={match.set.id}
            listen={match.set.listen}
            onLagu={onLagu}
          />
        )}
        {/* Pesan singkat (rak, luaran). */}
        <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-0.5 z-20 flex justify-center px-3 lg:bottom-1">
          {pesan && (
            <p className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-[#e3bd6a]/40 bg-[#1c1012]/90 px-3.5 py-0.5 text-[11.5px] leading-snug text-[#f6ece2] shadow-2xl backdrop-blur motion-safe:animate-[lc-fade_200ms_ease-out]">
              <span>{pesan.teks}</span>
              {pesan.aksi && (
                <button
                  type="button"
                  className="flex-shrink-0 rounded-full px-2 py-0.5 font-black text-[#f0cf83] hover:bg-white/10"
                  onClick={() => {
                    pesan.aksi.fn();
                    setPesan(null);
                  }}
                >
                  {pesan.aksi.label}
                </button>
              )}
            </p>
          )}
        </div>
      </main>

      {/* Tirai depan di tepi layar (di atas latar, di bawah laci dan header). */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 top-[4.75rem] z-[15] sm:top-16">
        <Drape side="left" />
        <Drape side="right" />
      </div>

      {/* LACI — kategori (di layar lebar jadi rel di kiri panggung) + barisan item. */}
      <section className="relative z-20 flex-shrink-0 border-t border-[#e3bd6a]/20 bg-gradient-to-t from-[#100709] via-[#1a0d10]/95 to-[#1d0f12]/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        {/* Kelompok: satu baris di ponsel, rel di kiri panggung di layar lebar. */}
        <div role="group" aria-label="Kelompok" className="grid grid-cols-4 gap-1.5 px-3 pt-2.5 sm:px-5 lg:absolute lg:bottom-[calc(100%+0.75rem)] lg:left-[max(1rem,calc(min(11vw,170px)-2rem))] lg:grid-cols-1 lg:gap-1 lg:rounded-3xl lg:border lg:border-white/10 lg:bg-[#1c1012]/75 lg:p-1.5 lg:shadow-2xl lg:backdrop-blur-md">
          {KELOMPOK.map((k) => {
            const on = kelompok?.id === k.id;
            return (
              <button
                key={k.id}
                type="button"
                aria-pressed={on}
                onClick={() => !on && setTab(laciTerakhir.current[k.id] || k.laci[0].key)}
                className={`flex h-11 items-center justify-center gap-1.5 rounded-2xl text-xs font-bold transition-all lg:h-16 lg:w-[4.75rem] lg:flex-col lg:gap-1 ${
                  on ? 'bg-gradient-to-b from-[#f0cf83] to-[#c8952a] text-[#2a1416] shadow-[0_4px_16px_rgba(227,189,106,0.35)]' : 'bg-white/5 text-white/75 hover:bg-white/10 hover:text-white lg:bg-transparent'
                }`}
              >
                <i className={`${k.icon} text-lg leading-none lg:text-xl lg:leading-none`} aria-hidden="true" />
                <span className="leading-none">{k.label}</span>
              </button>
            );
          })}
        </div>

        <div className="lg:flex lg:items-center">
          {/* Laci di kelompok ini; titik emas = sedang dipakai. */}
          {kelompok && (
            <div role="tablist" aria-label={kelompok.label} className="flex min-h-9 flex-shrink-0 items-center gap-0.5 overflow-x-auto px-2 pt-2 sm:gap-1.5 sm:px-5 lg:pr-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {kelompok.laci.map((t, idx) => {
                const on = tab === t.key;
                const dipakai = t.key !== 'bg' && dipakaiDi(t.key);
                return (
                  <button
                    key={t.key}
                    ref={(el) => (tabRefs.current[idx] = el)}
                    type="button"
                    role="tab"
                    id={`lemari-tab-${t.key}`}
                    aria-selected={on}
                    aria-controls="lemari-panel"
                    tabIndex={on ? 0 : -1}
                    onClick={() => setTab(t.key)}
                    onKeyDown={(e) => onTabKey(e, idx)}
                    className={`relative before:absolute before:inset-x-0 before:-top-2 before:bottom-0 before:content-[''] h-8 flex-shrink-0 whitespace-nowrap rounded-full px-2 text-[11px] font-bold transition-colors sm:px-3.5 sm:text-xs ${
                      on ? 'bg-[#e3bd6a]/20 text-[#f6d98f] ring-1 ring-inset ring-[#e3bd6a]/60' : 'text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {t.label}
                    {dipakai && (
                      <>
                        <span aria-hidden="true" className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-[#e3bd6a]" />
                        <span className="sr-only">, dipakai</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          {/* Baris konteks: tangan, warna, cutscene. */}
          <div className="flex min-h-9 min-w-0 flex-1 items-center gap-x-4 gap-y-1.5 overflow-x-auto px-3 pt-1 sm:px-5 lg:min-h-11 lg:pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {!kelompok && <p className="flex-shrink-0 text-xs font-black uppercase tracking-[0.2em] text-[#e3bd6a]">{ACAK.label}</p>}
            {tab === 'acak' && (
              <div role="group" aria-label="Yang tetap dipakai saat mengacak" className="flex flex-shrink-0 items-center gap-1.5 text-[11px] text-white/70">
                <span>Tetap:</span>
                {KUNCI.map((k) => {
                  const on = acak.kunci.includes(k.id);
                  return (
                    <button
                      key={k.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => ubahAcak({ ...acak, kunci: on ? acak.kunci.filter((x) => x !== k.id) : [...acak.kunci, k.id] })}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-bold transition-colors ${on ? 'border-[#e3bd6a] bg-[#e3bd6a] text-[#2a1416]' : 'border-white/20 text-white/80 hover:border-white/45'}`}
                    >
                      <i className={on ? 'ri-lock-line' : 'ri-lock-unlock-line'} aria-hidden="true" /> {k.label}
                    </button>
                  );
                })}
              </div>
            )}
            {hari && <p className="flex-shrink-0 text-[11px] text-white/65">Show ke-{hari.no} dari {shows.length}<span className="max-sm:hidden"> yang tercatat sampai {tanggalHari(shows.at(-1).date).replace(/^\S+ /, '')}</span></p>}
            {tab === 'wajah' && <p className="flex-shrink-0 text-[11px] text-white/65">Ikut tercetak di kartu · coba elus kepala, colek pipi, atau tos dengan Eli</p>}
            {tab === 'setelan' && <p className="flex-shrink-0 text-[11px] text-white/65">{SETELAN.length} padanan siap pakai. Boleh diubah lagi.</p>}
            {tab === 'gayaku' && <p className="flex-shrink-0 text-[11px] text-white/65">{rak.length} dari {GAYA_MAX} · tersimpan di browser ini</p>}
            {tab === 'harian' && <p className="flex-shrink-0 text-[11px] text-white/65">{selesaiHari === today ? 'Sudah jadi kartu hari ini. Boleh bikin versi lain.' : 'Satu ajakan baru setiap hari, tanpa nilai.'}</p>}
            {tab === 'sets' && (
              <label className="-mt-1 inline-flex h-9 flex-shrink-0 cursor-pointer items-center gap-2 pt-1 text-[11px] text-white/70">
                <input
                  type="checkbox"
                  role="switch"
                  checked={cutscenePref}
                  onChange={(e) => {
                    setCutscenePref(e.target.checked);
                    writeCutscenePref(e.target.checked);
                  }}
                  className="peer sr-only"
                />
                <span aria-hidden="true" className="relative h-4 w-7 rounded-full bg-white/20 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-3 after:w-3 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-[#c8952a] peer-checked:after:translate-x-3 peer-focus-visible:ring-2 peer-focus-visible:ring-[#e3bd6a]" />
                <span>
                  <i className="ri-film-line" aria-hidden="true" /> Cutscene <b className="hidden text-white/90 sm:inline">Masuk Panggung</b>
                </span>
              </label>
            )}
            {tab === 'sets' && cutscenePref && (
              <label className="-mt-1 inline-flex h-9 flex-shrink-0 cursor-pointer items-center gap-2 pt-1 text-[11px] text-white/70" title="Cuplikan resmi lagu set diputar saat tirai menutup (set yang lagunya hanya ada di YouTube tetap tanpa lagu)">
                <input
                  type="checkbox"
                  role="switch"
                  checked={songPref}
                  onChange={(e) => {
                    setSongPref(e.target.checked);
                    writeSongPref(e.target.checked);
                  }}
                  className="peer sr-only"
                />
                <span aria-hidden="true" className="relative h-4 w-7 rounded-full bg-white/20 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-3 after:w-3 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-[#c8952a] peer-checked:after:translate-x-3 peer-focus-visible:ring-2 peer-focus-visible:ring-[#e3bd6a]" />
                <span>
                  <i className="ri-music-2-line" aria-hidden="true" /> <span className="sm:hidden">Lagu</span><span className="hidden sm:inline">dengan lagu</span>
                </span>
              </label>
            )}
            {SIDE_SLOTS.includes(tab) && (
              <div
                role="radiogroup"
                aria-label="Pakai di tangan kiri atau kanan, dilihat dari layar"
                title={outfit[tab] ? 'Tangan, dilihat dari layar' : 'Pilih aksesori dulu'}
                className={`inline-flex flex-shrink-0 rounded-full border border-white/15 bg-black/25 p-0.5 ${outfit[tab] ? '' : 'opacity-40'}`}
              >
                {SIDES.map((sd) => {
                  const on = sideOf(outfit, tab) === sd.id;
                  return (
                    <button
                      key={sd.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={!outfit[tab]}
                      onClick={() => change((o) => setSide(o, tab, sd.id))}
                      className={`inline-flex items-center gap-0.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors disabled:cursor-not-allowed ${on ? 'bg-[#e3bd6a] text-[#2a1416]' : 'text-white/75 enabled:hover:text-white'}`}
                    >
                      {sd.id === 'kiri' && <i className={`${sd.icon} text-sm`} aria-hidden="true" />}
                      {sd.label}
                      {sd.id !== 'kiri' && <i className={`${sd.icon} text-sm`} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
            {tabColours.length > 0 && (
              <div role="radiogroup" aria-label={`Warna ${itemById.get(outfit[slotTab]).name}`} className="flex flex-shrink-0 items-center gap-1.5">
                <i className="ri-palette-line text-sm text-white/60" aria-hidden="true" />
                {tabColours.map((t) => {
                  const on = tintOf(outfit, slotTab).id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={t.label}
                      title={t.label}
                      onClick={() => change((o) => setTint(o, slotTab, t.id))}
                      className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${on ? 'border-[#e3bd6a] ring-2 ring-[#e3bd6a]/40' : 'border-white/25'}`}
                      style={{ background: t.swatch }}
                    />
                  );
                })}
              </div>
            )}
          </div>

        </div>
        <div id="lemari-panel" role="tabpanel" {...(tab === 'acak' ? { 'aria-label': 'Acak' } : { 'aria-labelledby': `lemari-tab-${tab}` })}>
          {/* Barisan item: ikon besar, nama dua baris. */}
          {kenangan && (
            <div className="h-[10.75rem] sm:h-[11.25rem] lg:h-[12.5rem] [@media(min-width:1024px)_and_(max-height:760px)]:h-[11.25rem]">
              {hari ? (
                <GarisWaktu
                  shows={shows}
                  idx={hariIdx}
                  onIdx={keHari}
                  dibuka={ingatan.dibuka}
                  catatan={catatanHari}
                  onCatatan={catat}
                  onBerikut={cariKenangan}
                  onAlbum={() => setSheet('album')}
                  onPakai={() => change(() => outfit)}
                />
              ) : (
                <p className="flex h-full items-center justify-center gap-3 px-5 text-center text-sm text-white/70">
                  {shows ? (
                    <>
                      Catatan show tidak bisa dimuat.
                      <button type="button" onClick={muatKenangan} className="rounded-full border border-white/25 px-3 py-1 font-bold text-white hover:border-white/50">Coba lagi</button>
                    </>
                  ) : 'Membuka catatan show…'}
                </p>
              )}
            </div>
          )}
          {!kenangan && <ul
            onWheel={(e) => {
              // Mouse wheel scrolls the drawer sideways.
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY;
            }}
            className="flex h-[10.75rem] snap-x scroll-px-3 items-start gap-2.5 overflow-x-auto px-3 pb-3 pt-2 sm:h-[11.25rem] sm:scroll-px-5 sm:px-5 lg:h-[12.5rem] lg:gap-3 lg:[justify-content:safe_center] [@media(min-width:1024px)_and_(max-height:760px)]:h-[11.25rem] [scrollbar-width:thin] [scrollbar-color:rgba(227,189,106,0.35)_transparent]"
          >
            {tab === 'sets'
              ? LEMARI_SETS.map((set) => {
                  const active = match?.set.id === set.id && !match.modified;
                  const [main, ...rest] = set.items;
                  return (
                    <li key={set.id} className="flex-shrink-0 snap-start">
                      <button
                        type="button"
                        aria-pressed={active}
                        aria-label={`${set.name}: ${set.items.map((id) => itemById.get(id)?.name).join(', ')}`}
                        title={set.name}
                        onClick={() => wearSet(set)}
                        className={`group flex ${LEBAR_SET} flex-col rounded-2xl p-1.5 text-left transition-all hover:-translate-y-0.5 ${active ? TILE_ON : TILE_OFF}`}
                      >
                        <span className="relative block aspect-square overflow-hidden rounded-xl bg-gradient-to-b from-[#f6e7d2] to-[#e2c9a8]">
                          <img src={thumbSrc(itemById.get(main)?.file)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-105" />
                          <span className="absolute bottom-1 right-1 flex gap-0.5">
                            {rest.map((id) => (
                              <img key={id} src={thumbSrc(itemById.get(id)?.file)} alt="" loading="lazy" className="h-6 w-6 rounded-md bg-white/85 object-contain p-0.5 shadow" />
                            ))}
                          </span>
                          {active && <i className="ri-check-line absolute left-1 top-1 rounded-full bg-[#e3bd6a] px-1 text-xs text-[#2a1416]" aria-hidden="true" />}
                        </span>
                        <span className="mt-1.5 line-clamp-2 px-0.5 font-header text-[12.5px] lg:text-sm font-black leading-tight text-[#fbeee0]">{set.name}</span>
                      </button>
                    </li>
                  );
                })
              : tab === 'setelan' ? SETELAN_GAYA.map(({ id, name: nama, outfit: g }) => {
                const on = sameLook(g, outfit);
                return (
                  <li key={id} className="flex-shrink-0 snap-start">
                    <button type="button" aria-pressed={on} aria-label={`Pakai setelan ${nama}: ${describeOutfit(g).replace(/^Eli memakai /, '')}`} title={nama} onClick={() => change(() => g)} className={`block w-[5.6rem] rounded-2xl p-1.5 text-left transition-all hover:-translate-y-0.5 lg:w-[7rem] [@media(min-width:1024px)_and_(max-height:760px)]:w-[5.6rem] ${on ? TILE_ON : TILE_OFF}`}>
                      <Stage outfit={g} src={miniSrc} animate={false} className="overflow-hidden rounded-xl" />
                      <span className="mt-1 line-clamp-2 px-0.5 font-header text-[11px] font-black leading-tight text-[#fbeee0] lg:text-xs">{nama}</span>
                    </button>
                  </li>
                );
              })
              : tab === 'harian' ? (
                <>
                  <li className="flex-shrink-0 snap-start">
                    <div className="flex h-[8.6rem] w-[17rem] flex-col justify-between rounded-2xl bg-gradient-to-br from-[#7c2d34] to-[#4d1820] p-3 ring-1 ring-[#e3bd6a]/50 lg:h-[10.2rem] lg:w-[21rem] [@media(min-width:1024px)_and_(max-height:760px)]:h-[8.6rem]">
                      <div>
                        <p className="font-header text-lg font-black leading-tight text-[#fbeee0] lg:text-xl">{tantangan.judul}</p>
                        <p className="mt-1 text-xs leading-snug text-white/85 lg:text-[13px]">{tantangan.ajakan}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (ikut) setSheet('card');
                          else {
                            setIkut(true);
                            setPesan({ teks: 'Dandani Eli, lalu jadikan kartu.' });
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 self-start rounded-full bg-gradient-to-b from-[#f0cf83] to-[#c8952a] px-4 py-1.5 text-xs font-black text-[#2a1416] active:scale-95"
                      >
                        <i className={ikut ? 'ri-image-add-line' : 'ri-sparkling-2-line'} aria-hidden="true" /> {ikut ? 'Jadikan kartu' : 'Ikut tantangan'}
                      </button>
                    </div>
                  </li>
                  {ide.map((item) => (
                    <li key={item.id} className="flex-shrink-0 snap-start">
                      <KartuItem item={item} outfit={outfit} onPick={pilihItem} />
                    </li>
                  ))}
                </>
              )
              : tab === 'gayaku' ? (
                <>
                  <li className="flex-shrink-0 snap-start">
                    <button type="button" onClick={simpanGaya} disabled={tersimpan} className={`flex ${LEBAR_ITEM} flex-col rounded-2xl p-1.5 transition-all enabled:hover:-translate-y-0.5 ${tersimpan ? TILE_ON : TILE_OFF}`}>
                      <span className="flex aspect-square w-full items-center justify-center rounded-xl border border-dashed border-[#e3bd6a]/60 text-[#e3bd6a]">
                        <i className={`${tersimpan ? 'ri-heart-3-fill' : 'ri-heart-add-line'} text-2xl`} aria-hidden="true" />
                      </span>
                      <span className={`${NAMA_ITEM} text-white/85`}>{tersimpan ? 'Sudah tersimpan' : 'Simpan gaya ini'}</span>
                    </button>
                  </li>
                  {rak.map((g) => {
                    const on = sameLook(g, outfit);
                    const m = matchSet(g);
                    const nama = m && !m.modified ? m.set.name : describeOutfit(g).replace(/^Eli memakai /, '');
                    return (
                      <li key={encodeOutfit(g)} className="relative flex-shrink-0 snap-start">
                        <button type="button" aria-pressed={on} aria-label={`Pakai gaya: ${nama}`} title={nama} onClick={() => change(() => g)} className={`block w-[5.6rem] rounded-2xl p-1.5 transition-all hover:-translate-y-0.5 lg:w-[7rem] [@media(min-width:1024px)_and_(max-height:760px)]:w-[5.6rem] ${on ? TILE_ON : TILE_OFF}`}>
                          <Stage outfit={g} src={miniSrc} animate={false} className="overflow-hidden rounded-xl" />
                        </button>
                        <button type="button" onClick={() => buangGaya(g)} aria-label={`Hapus gaya: ${nama}`} title="Hapus" className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white/85 ring-1 ring-white/20 hover:bg-[#7c2d34]">
                          <i className="ri-close-line text-sm" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                  {!rak.length && <li className="max-w-[15rem] self-center text-xs leading-relaxed text-white/65">Suka satu padanan? Simpan di sini, lalu pakai lagi kapan saja dengan sekali ketuk.</li>}
                </>
              )
              : tab === 'wajah' ? [{ id: null, label: 'Ikuti lagu' }, ...EKSPRESI].map((e) => {
                const on = wajahPilihan === e.id;
                return (
                  <li key={e.id || 'lagu'} className="flex-shrink-0 snap-start">
                    <button type="button" aria-pressed={on} onClick={() => pilihWajah(e.id)} className={`flex ${LEBAR_ITEM} flex-col rounded-2xl p-1.5 transition-all hover:-translate-y-0.5 ${on ? TILE_ON : TILE_OFF}`}>
                      <span className="relative block">
                        <MukaKecil ekspresi={e.id || (match && EKSPRESI_SET[match.set.id]) || 'senyum'} className="rounded-xl bg-gradient-to-b from-[#f6e7d2] to-[#e2c9a8]" />
                        {!e.id && <i className="ri-music-2-line absolute bottom-1 right-1 rounded-full bg-[#7c2d34] px-1 text-xs text-white" aria-hidden="true" />}
                      </span>
                      <span className={`${NAMA_ITEM} ${on ? 'text-[#f0cf83]' : 'text-white/80'}`}>{e.label}</span>
                    </button>
                  </li>
                );
              })
              : tab === 'acak' ? TEMA.map((t) => {
                const on = acak.tema === t.id;
                return (
                  <li key={t.id} className="flex-shrink-0 snap-start">
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        const baru = { ...acak, tema: t.id };
                        ubahAcak(baru);
                        acakkan(baru);
                      }}
                      className={`flex h-[8.6rem] w-[7.5rem] flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-center transition-all hover:-translate-y-0.5 lg:h-[10.2rem] lg:w-[10rem] [@media(min-width:1024px)_and_(max-height:760px)]:h-[8.6rem] ${on ? TILE_ON : TILE_OFF}`}
                    >
                      <i className={`${t.icon} text-3xl ${on ? 'text-[#f0cf83]' : 'text-white/80'}`} aria-hidden="true" />
                      <span className="font-header text-base font-black text-[#fbeee0]">{t.label}</span>
                      <span className="text-[10.5px] leading-snug text-white/70 lg:text-xs">{t.kata}</span>
                    </button>
                  </li>
                );
              })
              : (
                <>
                  {tab !== 'bg' && (
                    <li className="flex-shrink-0 snap-start">
                      <button
                        type="button"
                        aria-pressed={!outfit[slotTab]}
                        aria-label={`Tanpa ${activeTab?.panjang || activeTab?.label || ''}`.trim()}
                        onClick={() => change((o) => clearSlot(o, slotTab))}
                        className={`flex ${LEBAR_ITEM} flex-col rounded-2xl p-1.5 transition-all hover:-translate-y-0.5 ${!outfit[slotTab] ? TILE_ON : TILE_OFF}`}
                      >
                        <span className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-white/25 text-white/55">
                          <i className="ri-close-circle-line text-2xl" aria-hidden="true" />
                        </span>
                        <span className="mt-1 min-h-[2.1rem] truncate text-center text-[10.5px] font-bold leading-[1.05rem] text-white/70 lg:text-xs lg:leading-[1.05rem]">Tanpa</span>
                      </button>
                    </li>
                  )}
                  {slotItems(slotTab, today).filter((i) => laciDari(i) === tab).map((item) => (
                    <li key={item.id} className="flex-shrink-0 snap-start">
                      <KartuItem item={item} outfit={outfit} fresh={isLatestItem(item, today)} onPick={pilihItem} />
                    </li>
                  ))}
                </>
              )}
          </ul>}
        </div>
      </section>

      {/* LEMBAR: kartu (semua layar) dan cerita kostum (ponsel). */}
      {sheet && (
        <div
          className={`absolute inset-0 z-40 flex items-end justify-center transition-colors sm:items-center motion-safe:animate-[lc-fade_200ms_ease-out] ${intip ? '' : 'bg-black/60 backdrop-blur-[2px]'}`}
          onClick={() => setSheet(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={JUDUL_LEMBAR[sheet]}
            onClick={(e) => e.stopPropagation()}
            ref={lembarRef}
            className={`${intip ? 'max-h-[34dvh]' : 'max-h-[88dvh]'} w-full overflow-y-auto rounded-t-3xl p-4 shadow-2xl sm:max-w-2xl sm:rounded-3xl sm:p-5 ${sheet === 'card' ? 'bg-[color:var(--retro-bg-primary)] text-[color:var(--retro-text-primary)]' : 'bg-[#1c1012] text-[#f6ece2]'}`}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className={`text-[10px] font-black uppercase tracking-[0.28em] ${sheet === 'card' ? 'text-[color:var(--retro-burgundy)]' : 'text-[#e3bd6a]'}`}>
                {JUDUL_LEMBAR[sheet]}
              </p>
              <button type="button" onClick={() => setSheet(null)} aria-label="Tutup" className="-my-1.5 -mr-1.5 flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/10">
                <i className="ri-close-line text-lg" aria-hidden="true" />
              </button>
            </div>
            {sheet === 'card' ? (
              <>
                {cardSection}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[color:var(--retro-brown-dark)]/10 pt-4 sm:hidden">
                  <button type="button" className={btnGhost} onClick={copyLink}>
                    <i className={copied ? 'ri-check-line' : 'ri-link'} aria-hidden="true" /> {copied ? 'Link tersalin' : 'Salin link'}
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => {
                      change(() => startingOutfit());
                      setSheet(null);
                    }}
                  >
                    <i className="ri-refresh-line" aria-hidden="true" /> Reset gaya
                  </button>
                </div>
              </>
            ) : sheet === 'benda' ? (
              <KartuBenda
                k={KENANGAN.find((x) => x.id === bendaId)}
                show={shows?.find((s) => s.no === KENANGAN.find((x) => x.id === bendaId)?.show)}
                sisa={KENANGAN.length - ingatan.dibuka.length}
                onLanjut={() => {
                  setSheet(null);
                  cariKenangan();
                }}
                onAlbum={() => setSheet('album')}
              />
            ) : sheet === 'album' ? (
              <AlbumKenangan
                shows={shows || []}
                ingatan={ingatan}
                onPilih={(k) => {
                  keHari(shows.findIndex((s) => s.no === k.show));
                  if (ingatan.dibuka.includes(k.id)) {
                    setBendaId(k.id);
                    setSheet('benda');
                  } else setSheet(null);
                }}
              />
            ) : (
              infoBody
            )}
          </div>
        </div>
      )}

      {/* Off-screen card for "Simpan kartu" (capture the inner board, not the moved holder). */}
      <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
        <div ref={cardRef}>
          <CardBoard {...isiKartu} />
        </div>
      </div>

      {cutscene && (
        <SetCutscene
          key={cutscene.set.id + cutscene.outfit.bg}
          set={cutscene.set}
          audio={cutscene.audio}
          bgSrc={itemById.get(cutscene.outfit.bg)?.file ? fullSrc(itemById.get(cutscene.outfit.bg).file) : null}
          wideBgSrc={itemById.get(cutscene.outfit.bg)?.wide ? wideSrc(itemById.get(cutscene.outfit.bg).file) : null}
          stage={<Stage outfit={cutscene.outfit} animate={false} className="h-full" wajah={<Wajah ekspresi={wajahPilihan || EKSPRESI_SET[cutscene.set.id]} diam />} skip={itemById.get(cutscene.outfit.bg)?.wide ? itemById.get(cutscene.outfit.bg).file : null} />}
          onDone={endCutscene}
        />
      )}
    </div>
  );
};

export default Lemari;
