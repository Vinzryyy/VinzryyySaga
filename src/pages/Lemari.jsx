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
import { countPlay } from '../lib/playCounter';
import { claimGameBuah } from '../lib/gameRewards';
import { CANVAS_ASPECT, LEMARI_ITEMS, LEMARI_SETS, SIDES, SIDE_SLOTS, SLOTS, fullSrc, thumbSrc, wideSrc } from '../data/lemari';
import {
  NAME_MAX,
  applySet,
  cleanName,
  clearSlot,
  colourFile,
  coloursOf,
  decodeOutfit,
  describeOutfit,
  encodeOutfit,
  isNewItem,
  layersFor,
  matchSet,
  openingOutfit,
  pushHistory,
  randomOutfit,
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
  wornEntries,
  writeSaved,
} from '../lib/lemari';
import { btnGhost, btnPrimary } from '../components/minigames/shared';
import { useMotionOff } from '../components/ui/MotionToggle';
import { isMotionOff, setMotionOff } from '../lib/motionPref';

const PATH = '/mini-games/lemari';
const SITE = 'armeniaca.online';
const SERIF = "'Fraunces Variable', 'Fraunces', Georgia, serif";
const SANS = "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', system-ui, sans-serif";
/** The song's one-line story on the card: italic, two lines at most. */
const ABOUT_STYLE = { marginTop: 5, fontStyle: 'italic', lineHeight: 1.3, opacity: 0.85, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };
const dayFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const itemById = new Map(LEMARI_ITEMS.map((i) => [i.id, i]));

// Tabs: Set Panggung first, then only the slots that have items.
const TABS = [
  ...(LEMARI_SETS.length ? [{ key: 'sets', label: 'Set Panggung', icon: 'ri-sparkling-2-line' }] : []),
  ...SLOTS.filter((s) => LEMARI_ITEMS.some((i) => i.slot === s.key)),
];
const COMING = SLOTS.filter((s) => !LEMARI_ITEMS.some((i) => i.slot === s.key)).map((s) => s.label);

const initialOutfit = (params) => {
  if (params.get('o')) return decodeOutfit(params.get('o'));
  return openingOutfit(readSaved()?.outfit);
};

/** Round glass buttons in the dressing room's header. */
const ICON_LOOK =
  'h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/30 text-[#f6ece2] backdrop-blur transition-colors hover:border-[#e3bd6a]/60 hover:text-[#f0cf83] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/15 disabled:hover:text-[#f6ece2]';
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
const shortLabel = (label) => label.replace(/^Aksesori\s+/, '').replace(/^Set Panggung$/, 'Set');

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
 * The stacked figure. `animate` fades a layer in when it changes; `skip`
 * leaves one layer out (the background, when the room draws it wide).
 */
const Stage = ({ outfit, className = '', animate = true, skip = null }) => (
  <div className={`relative ${className}`} style={{ aspectRatio: CANVAS_ASPECT }}>
    {layersFor(outfit).filter((l) => l.file !== skip).map(({ file, filter }) => (
      <img
        key={file}
        src={fullSrc(file)}
        alt=""
        draggable="false"
        style={filter ? { filter } : undefined}
        className={`absolute inset-0 h-full w-full select-none object-contain transition-[filter] duration-300 ${animate ? 'motion-safe:animate-[lemari-in_220ms_ease-out]' : ''}`}
      />
    ))}
  </div>
);

/** Card templates for "Simpan kartu". */
const TEMPLATES = [
  { id: 'klasik', label: 'Klasik', icon: 'ri-layout-4-line' },
  { id: 'polaroid', label: 'Polaroid', icon: 'ri-camera-3-line' },
  { id: 'tiket', label: 'Tiket Teater', icon: 'ri-ticket-2-line' },
];

/** The figure with its background blurred behind, for the cards. */
const CardStage = ({ outfit, radius = 22, border = '1px solid rgba(124,45,52,0.15)' }) => {
  const bgFile = itemById.get(outfit.bg)?.file;
  return (
    <div style={{ position: 'relative', flex: 1, minHeight: 0, borderRadius: radius, overflow: 'hidden', border, display: 'flex', justifyContent: 'center', background: '#efe2cf' }}>
      {bgFile && <img src={fullSrc(bgFile)} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8, filter: 'blur(24px)', transform: 'scale(1.1)' }} />}
      <Stage outfit={outfit} animate={false} className="h-full" />
    </div>
  );
};

/** Off-screen 540×675 board, captured at 2× (1080×1350, IG portrait). */
const CardBoard = ({ template, outfit, setLabel, about, name }) => {
  const title = setLabel || 'Gaya pilihanku';
  const today = dayFmt.format(new Date());

  if (template === 'polaroid') {
    return (
      <div style={{ width: 540, height: 675, background: '#e9dcc8', fontFamily: SANS, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 440, height: 600, background: '#fffdf8', padding: '22px 22px 0', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', boxShadow: '0 18px 40px rgba(58,40,24,0.25)', transform: 'rotate(-2deg)' }}>
          <CardStage outfit={outfit} radius={2} border="none" />
          <div style={{ minHeight: 118, padding: '8px 0', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', color: '#3a2818' }}>
            <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 30, lineHeight: 1.05 }}>{title}</div>
            {about && <div style={{ ...ABOUT_STYLE, maxWidth: 370, fontSize: 11.5 }}>{about}</div>}
            <div style={{ marginTop: 6, fontSize: 12, opacity: 0.7 }}>{name ? `oleh ${name} · ` : ''}{today}</div>
            <div style={{ marginTop: 6, fontSize: 9, fontWeight: 800, letterSpacing: '0.25em', color: '#7c2d34' }}>LEMARI ELI · {SITE.toUpperCase()}</div>
          </div>
        </div>
      </div>
    );
  }

  if (template === 'tiket') {
    return (
      <div style={{ width: 540, height: 675, background: '#2a1416', fontFamily: SANS, color: '#f4ece4', padding: 26, boxSizing: 'border-box', display: 'flex' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#7c2d34', borderRadius: 18, overflow: 'hidden', border: '2px solid #c8952a' }}>
          <div style={{ padding: '16px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px dashed rgba(227,189,106,0.6)' }}>
            <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.3em', color: '#e3bd6a' }}>TIKET PANGGUNG · ADMIT ONE</span>
            <span style={{ fontFamily: SERIF, fontSize: 18 }}>Armeniaca<span style={{ color: '#e3bd6a' }}>.</span></span>
          </div>
          <div style={{ flex: 1, minHeight: 0, padding: '16px 22px 0', display: 'flex' }}>
            <CardStage outfit={outfit} radius={12} border="1px solid rgba(227,189,106,0.5)" />
          </div>
          <div style={{ padding: '14px 22px 18px', display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'end' }}>
            <div>
              <div style={{ fontSize: 9, fontWeight: 900, letterSpacing: '0.3em', color: '#e3bd6a' }}>PERTUNJUKAN</div>
              <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 28, lineHeight: 1.05 }}>{title}</div>
              {about && <div style={{ ...ABOUT_STYLE, fontSize: 11.5 }}>{about}</div>}
              <div style={{ marginTop: 6, fontSize: 12, opacity: 0.8 }}>Bintang tamu: Eli{name ? ` · Penata gaya: ${name}` : ''}</div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 11, opacity: 0.85 }}>
              <div style={{ fontSize: 9, fontWeight: 900, letterSpacing: '0.3em', color: '#e3bd6a' }}>TANGGAL</div>
              {today}
            </div>
          </div>
          <div style={{ padding: '8px 22px', background: 'rgba(0,0,0,0.18)', fontSize: 9, opacity: 0.75, textAlign: 'right' }}>{SITE}/mini-games/lemari</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: 540, height: 675, background: '#fdf6ee', color: '#3a2818', fontFamily: SANS, padding: '32px 36px 26px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 10, fontWeight: 900, letterSpacing: '0.3em', color: '#7c2d34' }}>
        <span>LEMARI ELI</span>
        <span style={{ fontFamily: SERIF, fontSize: 18, letterSpacing: 0, color: '#3a2818' }}>Armeniaca<span style={{ color: '#7c2d34' }}>.</span></span>
      </div>
      <div style={{ marginTop: 14, flex: 1, minHeight: 0, display: 'flex' }}>
        <CardStage outfit={outfit} />
      </div>
      <div style={{ marginTop: 14 }}>
        <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 26, lineHeight: 1.05, letterSpacing: '-0.02em' }}>{title}</div>
        {about && <div style={{ ...ABOUT_STYLE, fontSize: 12 }}>{about}</div>}
        <div style={{ marginTop: 6, fontSize: 12, opacity: 0.75 }}>
          {name ? <>Didandani oleh <b>{name}</b> · </> : null}{today}
        </div>
      </div>
      <div style={{ marginTop: 8, fontSize: 10, fontWeight: 700, opacity: 0.6, textAlign: 'right' }}>{SITE}/mini-games/lemari</div>
    </div>
  );
};

/** A small live copy of the card, so its shape is seen before saving. */
const PREVIEW_SCALE = 0.3;
const CardPreview = (props) => (
  <div aria-hidden="true" className="relative flex-shrink-0 overflow-hidden rounded-lg shadow-md ring-1 ring-black/5" style={{ width: 540 * PREVIEW_SCALE, height: 675 * PREVIEW_SCALE }}>
    <div style={{ width: 540, height: 675, transform: `scale(${PREVIEW_SCALE})`, transformOrigin: 'top left' }}>
      <CardBoard {...props} />
    </div>
  </div>
);

/** The preview playing now, so starting another one stops it. */
let playingPreview = null;

/**
 * A 30-second preview of the song's official release: Apple's own file,
 * loaded only when tapped, with a link to the song on Apple Music.
 */
const SongPreview = ({ listen }) => {
  const audioRef = useRef(null);
  const [state, setState] = useState('idle'); // idle | loading | playing | paused | error
  const [progress, setProgress] = useState(0);

  // Stop when the costume changes or the story closes.
  useEffect(() => {
    const audio = audioRef.current;
    return () => audio?.pause();
  }, []);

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
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#d4a574]/40 bg-white/70 p-2 pr-3">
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
        onPlaying={() => setState('playing')}
        onPause={() => setState((s) => (s === 'error' ? s : 'paused'))}
        onEnded={() => {
          setState('idle');
          setProgress(0);
        }}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 30))}
        onError={() => setState('error')}
      />
    </div>
  );
};

/**
 * A fan upload of the song on YouTube (songs with no official release):
 * the youtube-nocookie player opens on tap, from the start to `end`.
 */
const VideoClip = ({ listen }) => {
  const [open, setOpen] = useState(false);
  const watch = `https://www.youtube.com/watch?v=${listen.youtube}`;
  const src = `https://www.youtube-nocookie.com/embed/${listen.youtube}?autoplay=1&rel=0&modestbranding=1&playsinline=1&start=${listen.start || 0}${listen.end ? `&end=${listen.end}` : ''}`;
  return (
    <div className="mt-3 rounded-xl border border-[#d4a574]/40 bg-white/70 p-2">
      <div className="flex items-center gap-3 pr-1">
        <button
          type="button"
          onClick={() => {
            playingPreview?.pause();
            setOpen((o) => !o);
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
        <div className="mt-2 aspect-video overflow-hidden rounded-lg bg-black">
          <iframe
            src={src}
            title={`${listen.title} (YouTube)`}
            className="h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      )}
    </div>
  );
};

/** "Cerita kostum": what the song tells, and when Eli wore the costume. */
const CostumeStory = ({ set, id, className = '' }) => (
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
    {set.listen && (set.listen.youtube ? <VideoClip key={set.id} listen={set.listen} /> : <SongPreview key={set.id} listen={set.listen} />)}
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

const Lemari = () => {
  const [params, setParams] = useSearchParams();
  const [outfit, setOutfit] = useState(() => initialOutfit(params));
  const [name, setName] = useState(() => readSaved()?.name || '');
  const [template, setTemplate] = useState(() => (TEMPLATES.some((t) => t.id === readSaved()?.template) ? readSaved().template : 'klasik'));
  const [history, setHistory] = useState([]);
  // "Baru" items: counted once per visit, in Jakarta's calendar.
  const [today] = useState(todayJakarta);
  const [tab, setTab] = useState(TABS[0]?.key);
  const [status, setStatus] = useState('idle'); // card: idle | capturing | done | error
  const [copied, setCopied] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true); // wide screens: the story card beside the stage
  const [sheet, setSheet] = useState(null); // 'card' | 'info' (phones) | null
  const [sparkTick, setSparkTick] = useState(0); // bumps on every change: sparkle + "pop"
  const cardRef = useRef(null);
  const tabRefs = useRef([]);
  const figureRef = useRef(null);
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

  // Esc closes the open sheet.
  useEffect(() => {
    if (!sheet) return undefined;
    const onKey = (e) => e.key === 'Escape' && setSheet(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet]);

  // The figure brightens and settles for a moment after each change.
  useEffect(() => {
    if (!sparkTick || isMotionOff() || !figureRef.current?.animate) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    figureRef.current.animate(
      [
        { transform: 'scale(1.02)', filter: 'brightness(1.22)' },
        { transform: 'scale(1)', filter: 'brightness(1)' },
      ],
      { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
  }, [sparkTick]);

  const match = useMemo(() => matchSet(outfit), [outfit]);
  const alt = useMemo(() => describeOutfit(outfit), [outfit]);
  const wornDraft = wornEntries(outfit).some(([, id]) => itemById.get(id)?.draft);
  const setLabel = match ? `${match.set.name}${match.modified ? ' (modifikasi)' : ''}` : null;
  const encoded = encodeOutfit(outfit);
  const bgFile = itemById.get(outfit.bg)?.file;
  const wideBg = Boolean(itemById.get(outfit.bg)?.wide);

  // Remember the look and keep the address shareable.
  useEffect(() => {
    writeSaved(outfit, name, template);
  }, [outfit, name, template]);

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
    const next = fn(outfit);
    if (sameLook(next, outfit)) return;
    countPlay('lemari');
    setHistory((h) => pushHistory(h, outfit));
    setOutfit(next);
    setSparkTick((t) => t + 1);
  };
  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      setOutfit(h.at(-1));
      return h.slice(0, -1);
    });
  }, []);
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
    if (params.get('o') !== encoded) setParams({ o: encoded }, { replace: true });
  }, [encoded]); // eslint-disable-line react-hooks/exhaustive-deps

  const onTabKey = (e, idx) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (idx + step + TABS.length) % TABS.length;
    setTab(TABS[next].key);
    tabRefs.current[next]?.focus();
  };

  const shareUrl = `https://${SITE}${PATH}?o=${encoded}`;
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
    const filename = `lemari-eli-${template}-${new Date().toISOString().slice(0, 10)}.png`;
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      await Promise.all([...cardRef.current.querySelectorAll('img')].map((img) => (img.complete ? null : img.decode().catch(() => null))));
      const { toBlob } = await import('html-to-image');
      const blob = await toBlob(cardRef.current, { pixelRatio: 2, cacheBust: true, backgroundColor: '#fdf6ee' });
      if (!blob) throw new Error('empty image');
      // A look saved as a card pays the day's arcade buah (lib/gameRewards.js).
      claimGameBuah('lemari', 1);
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Lemari Eli', text: `Gaya Eli pilihanku · ${shareUrl}` });
          setStatus('done');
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
      setTimeout(() => setStatus('idle'), 2000);
    } catch (e) {
      console.error('[Lemari] card failed:', e);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  }, [shareUrl, template]);

  const cardLabel = { idle: 'Simpan kartu', capturing: 'Menyiapkan…', done: 'Tersimpan ✓', error: 'Gagal, coba lagi' }[status];

  // The card: live preview, shape, "Didandani oleh" and save. Beside the
  // stage on wide screens, after the wardrobe on phones.
  const cardSection = (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <CardPreview template={template} outfit={outfit} setLabel={setLabel} about={match?.set.about} name={cleanName(name)} />
      <div className="w-full min-w-0 flex-1">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[color:var(--retro-text-muted)]">Bentuk kartu</p>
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
        </div>
        <p className="mt-2 text-[11px] text-[color:var(--retro-text-muted)]">Kartu 1080×1350, siap dibagikan ke X atau Instagram.</p>
      </div>
    </div>
  );

  const motionOff = useMotionOff();
  const infoBody = (
    <>
      {match ? (
        <CostumeStory set={match.set} />
      ) : (
        <p className="rounded-2xl border border-[#d4a574]/30 bg-[#fdf6ee] p-4 text-sm leading-relaxed text-[#6b4a35]">
          <i className="ri-sparkling-2-line text-[color:var(--retro-burgundy)]" aria-hidden="true" /> Pakai satu <b>Set Panggung</b> untuk membaca cerita kostumnya: lagu apa, dan kapan Eli memakainya.
        </p>
      )}
      {tab !== 'sets' && itemById.get(outfit[tab])?.note && (
        <p className="mt-3 flex gap-1.5 rounded-2xl bg-black/30 p-3 text-xs leading-relaxed text-white/80">
          <i className={`${tab === 'bg' ? 'ri-map-pin-2-line' : 'ri-sparkling-line'} mt-0.5 text-[#e3bd6a]`} aria-hidden="true" />
          <span>
            <b className="text-white">{itemById.get(outfit[tab]).name}.</b> {itemById.get(outfit[tab]).note}
          </span>
        </p>
      )}
      {wornDraft && <p className="mt-3 text-[11px] text-white/55">Sebagian gambar masih draft; versi rapi dari ilustrator menyusul.</p>}
      {COMING.length > 0 && <p className="mt-2 text-[11px] text-white/55">Segera hadir: {COMING.join(', ')}.</p>}
    </>
  );
  const activeTab = TABS.find((t) => t.key === tab);
  const tabColours = tab !== 'sets' ? coloursOf(itemById.get(outfit[tab])) : [];

  return (
    <div className="relative flex h-[100dvh] w-full select-none flex-col overflow-hidden bg-[#170c0e] text-[#f6ece2]" style={{ fontFamily: SANS }}>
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
            {setLabel ? (
              <>
                <i className="ri-sparkling-2-line text-[#e3bd6a]" aria-hidden="true" /> {setLabel}
              </>
            ) : (
              'Gaya pilihanmu'
            )}
          </p>
        </div>
        <div className="ml-auto flex flex-shrink-0 items-center gap-1 sm:gap-1.5">
          <button type="button" className={ICON_BTN} onClick={() => change(() => randomOutfit())} aria-label="Acak" title="Acak">
            <i className="ri-shuffle-line text-lg" aria-hidden="true" />
          </button>
          <button type="button" className={ICON_BTN} onClick={undo} disabled={!history.length} aria-label="Urungkan" title="Urungkan (Ctrl/⌘ Z)" aria-keyshortcuts="Control+Z Meta+Z">
            <i className="ri-arrow-go-back-line text-lg" aria-hidden="true" />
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
          <button type="button" className={ICON_BTN} onClick={() => setMotionOff(!motionOff)} aria-pressed={motionOff} aria-label={motionOff ? 'Putar animasi' : 'Jeda animasi'} title={motionOff ? 'Putar animasi' : 'Jeda animasi'}>
            <i className={`${motionOff ? 'ri-play-circle-line' : 'ri-pause-circle-line'} text-lg`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setSheet('card')}
            className="ml-0.5 inline-flex h-9 flex-shrink-0 items-center gap-1.5 rounded-full sm:h-10 bg-gradient-to-b from-[#f0cf83] to-[#c8952a] px-3 text-xs font-black text-[#2a1416] shadow-[0_4px_18px_rgba(227,189,106,0.35)] transition-transform hover:-translate-y-px active:scale-95 sm:px-4"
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
        <div className="absolute inset-0 flex items-end justify-center">
          <div
            ref={figureRef}
            role="img"
            aria-label={alt}
            className="relative h-full max-w-full"
            style={{
              aspectRatio: CANVAS_ASPECT,
              ...(frame ? { width: frame.w, height: frame.h } : null),
              ...(wideBg ? null : NARROW_MASK),
            }}
          >
            <Stage outfit={outfit} className="h-full w-full" skip={wideBg ? bgFile : null} />
          </div>
        </div>
        {!wideBg && <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[1%] left-1/2 h-[9%] w-[min(52vh,80vw)] -translate-x-1/2 rounded-[50%]"
          style={{ background: 'radial-gradient(closest-side, rgba(255,232,190,0.28), transparent)' }}
        />}
        {!motionOff && (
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
      </main>

      {/* Tirai depan di tepi layar (di atas latar, di bawah laci dan header). */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 top-[4.75rem] z-[15] sm:top-16">
        <Drape side="left" />
        <Drape side="right" />
      </div>

      {/* LACI — kategori (di layar lebar jadi rel di kiri panggung) + barisan item. */}
      <section className="relative z-20 flex-shrink-0 border-t border-[#e3bd6a]/20 bg-gradient-to-t from-[#100709] via-[#1a0d10]/95 to-[#1d0f12]/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div
          role="tablist"
          aria-label="Lemari"
          aria-orientation="horizontal"
          className="flex gap-1.5 overflow-x-auto px-3 pt-2.5 sm:px-5 lg:absolute lg:bottom-[calc(100%+0.75rem)] lg:max-h-[calc(100dvh-4rem-100%-1.5rem)] lg:flex-col lg:gap-1 lg:overflow-y-auto lg:rounded-3xl lg:border lg:border-white/10 lg:bg-[#1c1012]/75 lg:p-1.5 lg:shadow-2xl lg:backdrop-blur-md lg:left-[max(1rem,calc(min(11vw,170px)-2rem))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((t, idx) => {
            const on = tab === t.key;
            return (
              <button
                key={t.key}
                ref={(el) => (tabRefs.current[idx] = el)}
                type="button"
                role="tab"
                id={`lemari-tab-${t.key}`}
                aria-selected={on}
                aria-controls="lemari-panel"
                aria-label={t.label}
                title={t.label}
                tabIndex={on ? 0 : -1}
                onClick={() => setTab(t.key)}
                onKeyDown={(e) => onTabKey(e, idx)}
                className={`flex h-14 w-[3.9rem] flex-shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-bold transition-all lg:h-12 ${
                  on ? 'bg-gradient-to-b from-[#f0cf83] to-[#c8952a] text-[#2a1416] shadow-[0_4px_16px_rgba(227,189,106,0.35)]' : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <i className={`${t.icon} text-xl leading-none`} aria-hidden="true" />
                <span className="leading-none">{shortLabel(t.label)}</span>
              </button>
            );
          })}
        </div>

        <div id="lemari-panel" role="tabpanel" aria-labelledby={`lemari-tab-${tab}`}>
          {/* Baris konteks: nama laci, tangan, warna, cutscene. */}
          <div className="flex min-h-11 items-center gap-x-4 gap-y-1.5 overflow-x-auto px-3 pt-2 sm:px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <p className="flex-shrink-0 text-[10px] font-black uppercase tracking-[0.28em] text-[#e3bd6a]">{activeTab?.label}</p>
            {tab === 'sets' && (
              <label className="inline-flex flex-shrink-0 cursor-pointer items-center gap-2 text-[11px] text-white/70">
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
              <label className="inline-flex flex-shrink-0 cursor-pointer items-center gap-2 text-[11px] text-white/70" title="Cuplikan resmi lagu set diputar saat tirai menutup (set yang lagunya hanya ada di YouTube tetap tanpa lagu)">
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
              <div role="radiogroup" aria-label={`Warna ${itemById.get(outfit[tab]).name}`} className="flex flex-shrink-0 items-center gap-1.5">
                <i className="ri-palette-line text-sm text-white/60" aria-hidden="true" />
                {tabColours.map((t) => {
                  const on = tintOf(outfit, tab).id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={t.label}
                      title={t.label}
                      onClick={() => change((o) => setTint(o, tab, t.id))}
                      className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${on ? 'border-[#e3bd6a] ring-2 ring-[#e3bd6a]/40' : 'border-white/25'}`}
                      style={{ background: t.swatch }}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Barisan item: ikon besar, nama satu baris. */}
          <ul
            onWheel={(e) => {
              // Mouse wheel scrolls the drawer sideways.
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY;
            }}
            className="flex h-[9.75rem] snap-x scroll-px-3 items-start gap-2.5 overflow-x-auto px-3 pb-3 pt-2 sm:h-[10.5rem] sm:scroll-px-5 sm:px-5 lg:gap-3 [scrollbar-width:thin] [scrollbar-color:rgba(227,189,106,0.35)_transparent]"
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
                        className={`group flex w-[6.25rem] flex-col rounded-2xl p-1.5 text-left transition-all hover:-translate-y-0.5 sm:w-[6.75rem] ${active ? TILE_ON : TILE_OFF}`}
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
                        <span className="mt-1.5 line-clamp-2 px-0.5 font-header text-[12.5px] font-black leading-tight text-[#fbeee0]">{set.name}</span>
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
                        aria-pressed={!outfit[tab]}
                        aria-label={`Tanpa ${activeTab?.label || ''}`.trim()}
                        onClick={() => change((o) => clearSlot(o, tab))}
                        className={`flex w-[5.25rem] flex-col rounded-2xl p-1.5 transition-all hover:-translate-y-0.5 sm:w-24 ${!outfit[tab] ? TILE_ON : TILE_OFF}`}
                      >
                        <span className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-white/25 text-white/55">
                          <i className="ri-close-circle-line text-2xl" aria-hidden="true" />
                        </span>
                        <span className="mt-1 truncate text-center text-[10.5px] font-bold text-white/70">Tanpa</span>
                      </button>
                    </li>
                  )}
                  {slotItems(tab, today).map((item) => {
                    const worn = outfit[item.slot] === item.id;
                    const fresh = isNewItem(item, today);
                    return (
                      <li key={item.id} className="flex-shrink-0 snap-start">
                        <button
                          type="button"
                          aria-pressed={worn}
                          aria-label={item.name}
                          title={item.name}
                          onClick={() => change((o) => toggleItem(o, item))}
                          className={`group relative flex w-[5.25rem] flex-col rounded-2xl p-1.5 transition-all hover:-translate-y-0.5 sm:w-24 ${worn ? TILE_ON : TILE_OFF}`}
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
                              <span className="absolute right-1 top-1 flex gap-0.5">
                                {fresh && <span className="rounded-full bg-[#f3c969] px-1.5 py-0.5 text-[8.5px] font-black uppercase tracking-[0.1em] text-[#3a2818] shadow-sm">Baru</span>}
                                {item.draft && <span className="rounded-full bg-white/90 px-1 text-[8.5px] font-bold text-[#6b4a35]">draft</span>}
                              </span>
                            )}
                          </span>
                          <span className={`mt-1 truncate px-0.5 text-center text-[10.5px] font-bold ${worn ? 'text-[#f0cf83]' : 'text-white/75'}`}>{item.name}</span>
                        </button>
                      </li>
                    );
                  })}
                </>
              )}
          </ul>
        </div>
      </section>

      {/* LEMBAR: kartu (semua layar) dan cerita kostum (ponsel). */}
      {sheet && (
        <div
          className="absolute inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center motion-safe:animate-[lc-fade_200ms_ease-out]"
          onClick={() => setSheet(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={sheet === 'card' ? 'Simpan kartu' : 'Cerita kostum'}
            onClick={(e) => e.stopPropagation()}
            className={`max-h-[88dvh] w-full overflow-y-auto rounded-t-3xl p-4 shadow-2xl sm:max-w-2xl sm:rounded-3xl sm:p-5 ${sheet === 'card' ? 'bg-[color:var(--retro-bg-primary)] text-[color:var(--retro-text-primary)]' : 'bg-[#1c1012] text-[#f6ece2]'}`}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className={`text-[10px] font-black uppercase tracking-[0.28em] ${sheet === 'card' ? 'text-[color:var(--retro-burgundy)]' : 'text-[#e3bd6a]'}`}>
                {sheet === 'card' ? 'Simpan kartu' : 'Cerita kostum'}
              </p>
              <button type="button" autoFocus onClick={() => setSheet(null)} aria-label="Tutup" className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/10">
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
            ) : (
              infoBody
            )}
          </div>
        </div>
      )}

      {/* Off-screen card for "Simpan kartu" (capture the inner board, not the moved holder). */}
      <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
        <div ref={cardRef}>
          <CardBoard template={template} outfit={outfit} setLabel={setLabel} about={match?.set.about} name={cleanName(name)} />
        </div>
      </div>

      {cutscene && (
        <SetCutscene
          key={cutscene.set.id + cutscene.outfit.bg}
          set={cutscene.set}
          audio={cutscene.audio}
          bgSrc={itemById.get(cutscene.outfit.bg)?.file ? fullSrc(itemById.get(cutscene.outfit.bg).file) : null}
          wideBgSrc={itemById.get(cutscene.outfit.bg)?.wide ? wideSrc(itemById.get(cutscene.outfit.bg).file) : null}
          stage={<Stage outfit={cutscene.outfit} animate={false} className="h-full" skip={itemById.get(cutscene.outfit.bg)?.wide ? itemById.get(cutscene.outfit.bg).file : null} />}
          onDone={endCutscene}
        />
      )}
    </div>
  );
};

export default Lemari;
