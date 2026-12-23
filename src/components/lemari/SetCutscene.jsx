/**
 * Cutscene "Masuk Panggung" — diputar saat pemain memakai satu Set Panggung
 * di Lemari Eli. Layar menggelap dan masuk pita sinema, tirai merah menutup
 * dengan kartu judul (nama set + kalimat `about`), kostum baru dimuat di
 * balik tirai, lalu tirai membuka: lampu sorot turun dan Eli tampil dengan
 * kostumnya.
 *
 * Gambar Eli = lapisan yang sama dengan panggung halaman (prop `stage`);
 * tidak ada gambar baru. Lagu: kalau set punya cuplikan resmi (Apple) dan
 * pemain menyalakan "dengan lagu", cuplikannya mulai saat tirai menutup dan
 * memudar saat cutscene selesai. Audio dibuat di handler klik halaman
 * (prop `audio`), supaya browser mengizinkannya. Bisa dilewati: klik di mana saja, Esc, atau tombol Lewati.
 * Halaman tidak memutarnya saat "Jeda animasi"/reduced motion aktif
 * (lihat `shouldPlayCutscene`).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const KEY = 'armeniaca.lemariCutscene';

/** Pilihan pemain (default menyala). */
export const readCutscenePref = () => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
};
export const writeCutscenePref = (on) => {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* diblokir */
  }
};
const SONG_KEY = 'armeniaca.lemariCutsceneSong';
/** Lagu saat cutscene (default menyala). */
export const readSongPref = () => {
  try {
    return localStorage.getItem(SONG_KEY) !== 'off';
  } catch {
    return true;
  }
};
export const writeSongPref = (on) => {
  try {
    localStorage.setItem(SONG_KEY, on ? 'on' : 'off');
  } catch {
    /* diblokir */
  }
};

/**
 * Mulai cuplikan resmi set (dipanggil langsung di handler klik). Null kalau
 * set tidak punya cuplikan Apple (mis. unggahan YouTube) atau gagal.
 */
export const startCutsceneSong = (set) => {
  const src = set?.listen?.preview;
  if (!src || typeof Audio === 'undefined') return null;
  try {
    const audio = new Audio(src);
    audio.volume = 0;
    audio.play().catch(() => {});
    return audio;
  } catch {
    return null;
  }
};

/**
 * Naik/turunkan volume perlahan; `then` setelah selesai. Fade baru pada
 * audio yang sama membatalkan fade sebelumnya (jadi "turun lalu pause"
 * batal kalau lagu dinaikkan lagi).
 */
const fades = new WeakMap();
function fadeTo(audio, target, ms, then) {
  if (!audio) return;
  clearInterval(fades.get(audio));
  const from = audio.volume;
  const t0 = Date.now();
  const id = setInterval(() => {
    const k = Math.min(1, (Date.now() - t0) / ms);
    try {
      audio.volume = from + (target - from) * k;
    } catch {
      /* iOS: volume hanya-baca */
    }
    if (k >= 1) {
      clearInterval(id);
      fades.delete(audio);
      then?.();
    }
  }, 30);
  fades.set(audio, id);
}

/** Diputar hanya bila pemain mau dan gerak tidak dikurangi. */
export const shouldPlayCutscene = (pref = readCutscenePref()) => {
  if (!pref) return false;
  try {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return true;
  }
};

// Waktu (ms). Tirai menunggu gambar siap, paling lama LOAD_MAX.
const T = { close: 650, title: 1500, open: 1100, hold: 1300, out: 450 };
const LOAD_MAX = 2500;

/** Tunggu semua <img> di dalam `root` selesai didekode (dibatasi waktunya). */
function waitImages(root) {
  const imgs = root ? [...root.querySelectorAll('img')] : [];
  const all = Promise.all(imgs.map((im) => (im.decode ? im.decode().catch(() => {}) : Promise.resolve())));
  return Promise.race([all, new Promise((r) => setTimeout(r, LOAD_MAX))]);
}

/**
 * set: { name, about }. stage: elemen figur (kostum baru). bgSrc: latar;
 * wideBgSrc: versi lebarnya, kalau ada (stage lalu tanpa lapisan latar).
 * onDone dipanggil sekali, saat selesai atau dilewati.
 */
export default function SetCutscene({ set, stage, bgSrc, wideBgSrc = null, audio = null, onDone }) {
  // phase: closing → title → opening → hold → out
  const [phase, setPhase] = useState('closing');
  const figure = useRef(null);
  const done = useRef(false);
  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    let alive = true;
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(() => alive && fn(), ms));
    at(T.close, () => setPhase('title'));
    // Tirai baru membuka setelah kartu judul tampil DAN gambar siap.
    const titled = new Promise((r) => setTimeout(r, T.close + T.title));
    Promise.all([titled, waitImages(figure.current)]).then(() => {
      if (!alive) return;
      setPhase('opening');
      at(T.open, () => setPhase('hold'));
      at(T.open + T.hold, () => setPhase('out'));
      at(T.open + T.hold + T.out, finish);
    });
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, [finish]);

  // Lagu: naik saat tirai menutup, turun saat cutscene keluar/dilewati.
  useEffect(() => {
    if (!audio) return undefined;
    fadeTo(audio, 0.85, 900);
    return () => fadeTo(audio, 0, 1100, () => audio.pause());
  }, [audio]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish]);

  const curtainsClosed = phase === 'closing' || phase === 'title';
  const revealed = phase === 'hold' || phase === 'out' || phase === 'opening';
  // Portal ke <body>: kontainer halaman punya transform, jadi `fixed` di
  // dalamnya tidak menutup layar (dan navbar situs ada di atasnya).
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Masuk panggung: ${set.name}`}
      onClick={finish}
      data-lemari-cutscene
      className={`fixed inset-0 z-[2147483000] cursor-pointer select-none overflow-hidden bg-[#0d0807] transition-opacity duration-[450ms] ${phase === 'out' ? 'opacity-0' : 'opacity-100'} animate-[lc-fade_350ms_ease-out]`}
    >
      {/* Panggung: latar + figur, gelap sampai tirai membuka. */}
      <div className="absolute inset-0 flex items-end justify-center pb-[7svh]">
        {/* Latar lebar: setinggi figur dan sejajar bawahnya, jadi lantainya pas di kaki. */}
        {wideBgSrc && (
          <img
            src={wideBgSrc}
            alt=""
            className={`absolute bottom-[7svh] left-1/2 h-[80svh] max-w-none -translate-x-1/2 transition-[filter] duration-[1600ms] ease-out ${revealed ? 'brightness-[0.7]' : 'brightness-[0.15]'}`}
          />
        )}
        {bgSrc && !wideBgSrc && (
          <img
            src={bgSrc}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover transition-[filter,transform] duration-[1600ms] ease-out ${revealed ? 'brightness-[0.55] scale-100' : 'brightness-[0.15] scale-110'}`}
          />
        )}
        {/* Lampu sorot dari atas + lingkar cahaya di lantai. */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-full transition-opacity duration-700 ${revealed ? 'opacity-100' : 'opacity-0'}`}
          style={{ background: 'conic-gradient(from 180deg at 50% -8%, transparent 0deg 160deg, rgba(255,236,196,0.30) 172deg, rgba(255,244,220,0.42) 180deg, rgba(255,236,196,0.30) 188deg, transparent 200deg 360deg)' }}
        />
        <div
          className={`pointer-events-none absolute bottom-[9svh] left-1/2 h-[8%] w-[min(46vh,70vw)] -translate-x-1/2 rounded-[50%] transition-opacity duration-700 ${revealed ? 'opacity-100' : 'opacity-0'}`}
          style={{ background: 'radial-gradient(closest-side, rgba(255,240,205,0.55), transparent)' }}
        />
        <div
          ref={figure}
          className={`relative h-[80svh] transition-[transform,filter,opacity] duration-[1400ms] ease-out ${revealed ? 'scale-100 brightness-100 opacity-100' : 'scale-[1.07] brightness-[0.25] opacity-0'}`}
        >
          {stage}
        </div>
        {/* Debu cahaya di dalam sorot. */}
        {revealed && (
          <div className="pointer-events-none absolute inset-0">
            {Array.from({ length: 14 }, (_, i) => (
              <span
                key={i}
                className="absolute h-1 w-1 rounded-full bg-amber-100/80 animate-[lc-mote_3.2s_ease-in-out_infinite]"
                style={{ left: `${44 + ((i * 37) % 13)}%`, top: `${18 + ((i * 53) % 60)}%`, animationDelay: `${(i * 0.23) % 2.4}s` }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Tirai merah dua sisi. */}
      {['left', 'right'].map((side) => (
        <div
          key={side}
          aria-hidden="true"
          className={`absolute inset-y-0 w-1/2 transition-transform duration-[900ms] ease-[cubic-bezier(.7,0,.3,1)] ${side === 'left' ? 'left-0 origin-left' : 'right-0 origin-right'} ${
            curtainsClosed ? 'translate-x-0' : side === 'left' ? '-translate-x-[96%]' : 'translate-x-[96%]'
          } ${side === 'left' ? 'animate-[lc-curtain-left_650ms_cubic-bezier(.7,0,.3,1)]' : 'animate-[lc-curtain-right_650ms_cubic-bezier(.7,0,.3,1)]'}`}
          style={{
            background:
              'repeating-linear-gradient(90deg, #5c0f17 0px, #8e1b26 22px, #b3303a 34px, #8e1b26 48px, #5c0f17 70px), linear-gradient(#000 0, transparent 30%)',
            backgroundBlendMode: 'multiply',
            boxShadow: side === 'left' ? 'inset -24px 0 40px rgba(0,0,0,0.55)' : 'inset 24px 0 40px rgba(0,0,0,0.55)',
          }}
        />
      ))}
      {/* Lambrekin di atas tirai. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[11svh]"
        style={{ background: 'repeating-radial-gradient(circle at 50% -40%, #6d121b 0 18px, #9b2330 18px 30px)', boxShadow: '0 10px 26px rgba(0,0,0,0.6)', borderBottom: '3px solid #c9a24a' }}
      />

      {/* Kartu judul di atas tirai tertutup. */}
      <div
        className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center transition-opacity duration-500 ${phase === 'title' ? 'opacity-100' : 'opacity-0'}`}
      >
        <p className="text-[11px] font-black uppercase tracking-[0.5em] text-amber-200/80">Set Panggung</p>
        <span className="my-3 h-px w-24 bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />
        <h2 className="font-header text-4xl font-black tracking-tight text-[#fbeee0] drop-shadow-[0_4px_18px_rgba(0,0,0,0.6)] sm:text-6xl">{set.name}</h2>
        {set.about && <p className="mt-4 max-w-md text-sm italic leading-relaxed text-[#f3dccb]/85 sm:text-base">{set.about}</p>}
      </div>

      {/* Pita sinema. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[7svh] bg-black animate-[lc-bar-top_450ms_ease-out]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[7svh] bg-black animate-[lc-bar-bottom_450ms_ease-out]">
        <div className="flex h-full items-center justify-between px-5 text-[10px] uppercase tracking-[0.3em] text-white/45">
          <span className="min-w-0 truncate">
            {phase === 'hold' || phase === 'out' ? set.name : 'Masuk panggung…'}
            {audio && set.listen && (
              <span className="normal-case tracking-normal">
                {' '}
                · <i className="ri-music-2-line" aria-hidden="true" /> {set.listen.title}, cuplikan resmi ·{' '}
                <a
                  href={set.listen.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="pointer-events-auto underline decoration-dotted underline-offset-2 hover:text-white"
                >
                  Apple Music
                </a>
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              finish();
            }}
            className="pointer-events-auto rounded-full border border-white/20 px-3 py-1 text-white/70 hover:bg-white/10"
          >
            Lewati
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
