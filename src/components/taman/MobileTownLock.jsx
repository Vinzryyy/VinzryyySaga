/**
 * MobileTownLock: di HP, iPad/tablet dan PC, ArmeniacaTown dimainkan
 * seperti game, layar penuh (dan landscape di layar sentuh), tanpa bisa tergeser ke halaman atau
 * tab lain. Keluar hanya lewat tombol jeda → Keluar; Lanjutkan kembali
 * ke kota.
 *
 * - Gerbang "Ketuk untuk mulai" saat pertama masuk kota: layar penuh
 *   butuh gestur pengguna. Setelah itu (pindah antar petak) tetap layar
 *   penuh. iPhone tidak punya API layar penuh/kunci orientasi untuk web:
 *   gerbang dilewati dan HP yang tegak ditutup layar "putar ke landscape".
 * - Layar penuh + screen.orientation.lock('landscape') (Android). Kalau
 *   kunci gagal atau HP tegak, layar "putar ke landscape" menutup kota
 *   dan kota dijeda.
 * - Jeda otomatis saat aplikasi/tab ditinggal (visibilitychange), saat
 *   keluar dari layar penuh (gestur kembali Android), dan saat tombol
 *   kembali ditekan (entri penjaga di riwayat: kembali = jeda, bukan
 *   pindah halaman).
 * - Tautan yang keluar dari kota (atau membuka tab baru) tidak langsung
 *   dibuka: kota dijeda dan menu menawarkan "Buka tautan".
 * - Saat dijeda: semua kanvas R3F berhenti menggambar (frameloop
 *   'never'), musik kota diredam lewat duckFactor.
 * - Navbar situs dan tombol "Jeda animasi" menyingkir selama mode ini
 *   (lib/townLock).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isTouchDevice, isTownLockDevice, isTownPath, setTownLockActive } from '../../lib/townLock';
import { writeDuckFactor } from '../../lib/townAudioBus';

const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
const fsSupported = () => {
  const el = document.documentElement;
  return !!(el.requestFullscreen || el.webkitRequestFullscreen) && document.fullscreenEnabled !== false;
};

async function enterLandscape() {
  const el = document.documentElement;
  try {
    if (!fsElement()) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) await req.call(el, { navigationUI: 'hide' });
    }
  } catch {
    /* ditolak: layar "putar" tetap menjaga landscape */
  }
  try {
    await window.screen?.orientation?.lock?.('landscape');
  } catch {
    /* tidak didukung (iOS) atau ditolak */
  }
}

async function leaveLandscape() {
  try {
    window.screen?.orientation?.unlock?.();
  } catch {
    /* noop */
  }
  try {
    if (fsElement()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) await exit.call(document);
    }
  } catch {
    /* noop */
  }
}

// Daftar kanvas milik R3F (_roots). Komponen ini ikut di semua halaman (App.jsx)
// tapi three.js tidak boleh ikut, jadi R3F baru diambil saat kota dibuka. Selama
// daftar ini belum ada, memang belum ada kanvas yang bisa dihentikan.
let roots = null;

/** Hentikan / lanjutkan semua kanvas R3F yang sedang terpasang. */
const frozen = new Map();
function freezeCanvases(on) {
  if (!roots) return;
  if (on) {
    roots.forEach((root, canvas) => {
      if (frozen.has(canvas)) return;
      const st = root.store?.getState?.();
      if (!st) return;
      frozen.set(canvas, st.frameloop);
      st.setFrameloop('never');
    });
  } else {
    frozen.forEach((loop, canvas) => {
      const st = roots.get(canvas)?.store?.getState?.();
      if (st) {
        st.setFrameloop(loop || 'always');
        st.clock?.getDelta?.();
      }
    });
    frozen.clear();
  }
}

// Halaman terakhir di luar kota: tujuan tombol Keluar.
let lastOutside = '/';
let started = false;

const PauseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
);

const RotateIcon = () => (
  <svg width="56" height="56" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <rect x="20" y="8" width="24" height="44" rx="4" stroke="currentColor" strokeWidth="2.5" />
    <path d="M50 40c4-6 4-14 0-20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M50 20l-1 5 5-1" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const panel = 'w-full max-w-sm rounded-2xl border border-white/15 bg-[#1c1614]/95 px-6 py-6 text-white shadow-2xl';
const serif = { fontFamily: '"Fraunces Variable", serif', fontStyle: 'italic' };

export default function MobileTownLock() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [device, setDevice] = useState(() => isTownLockDevice());
  const [isStarted, setIsStarted] = useState(started);
  const [paused, setPaused] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const [touch, setTouch] = useState(() => isTouchDevice());
  const [pending, setPending] = useState(null);
  const exitingRef = useRef(false);

  const inTown = isTownPath(pathname);
  const enabled = device && inTown;

  useEffect(() => {
    if (!inTown) lastOutside = `${pathname}${search}`;
  }, [inTown, pathname, search]);

  useEffect(() => {
    if (!enabled || roots) return;
    // Gagal dimuat: halaman kotanya butuh berkas yang sama dan melaporkannya sendiri.
    import('@react-three/fiber').then((r3f) => { roots = r3f._roots; }, () => {});
  }, [enabled]);

  useEffect(() => {
    const onResize = () => {
      setDevice(isTownLockDevice());
      setTouch(isTouchDevice());
    };
    const mq = window.matchMedia('(orientation: portrait)');
    const onOrient = () => setPortrait(mq.matches);
    onOrient();
    window.addEventListener('resize', onResize);
    mq.addEventListener('change', onOrient);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onOrient);
    };
  }, []);

  useEffect(() => {
    setTownLockActive(enabled);
    if (!enabled && started) {
      started = false;
      setIsStarted(false);
      setPaused(false);
    }
    return () => setTownLockActive(false);
  }, [enabled]);

  // Tanpa API layar penuh (iPhone): tidak ada gerbang, langsung main.
  useEffect(() => {
    if (enabled && !started && !fsSupported()) {
      started = true;
      setIsStarted(true);
    }
  }, [enabled]);

  const start = useCallback(() => {
    enterLandscape();
    started = true;
    setIsStarted(true);
    setPaused(false);
  }, []);

  const resume = useCallback(() => {
    if (fsSupported()) enterLandscape();
    setPending(null);
    setPaused(false);
  }, []);

  const exit = useCallback(async () => {
    exitingRef.current = true;
    setPaused(false);
    setPending(null);
    started = false;
    setIsStarted(false);
    await leaveLandscape();
    navigate(lastOutside || '/');
    setTimeout(() => {
      exitingRef.current = false;
    }, 600);
  }, [navigate]);

  const openPending = useCallback(async () => {
    const link = pending;
    if (!link) return;
    exitingRef.current = true;
    setPending(null);
    setPaused(false);
    started = false;
    setIsStarted(false);
    await leaveLandscape();
    if (link.external) window.open(link.href, '_blank', 'noopener');
    else navigate(link.path);
    setTimeout(() => {
      exitingRef.current = false;
    }, 600);
  }, [pending, navigate]);

  // Jeda otomatis: tab/aplikasi ditinggal, atau layar penuh dilepas.
  useEffect(() => {
    if (!enabled || !isStarted) return undefined;
    const onVis = () => {
      if (document.hidden) setPaused(true);
    };
    const onFs = () => {
      if (!fsElement() && !exitingRef.current && fsSupported()) setPaused(true);
    };
    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
    };
  }, [enabled, isStarted]);

  // PC: saat dijeda, lepaskan kunci kursor mode jalan supaya menu bisa
  // diklik. Tombol P menjeda / melanjutkan (Esc milik peramban: keluar
  // layar penuh, yang juga menjeda).
  useEffect(() => {
    if (paused && document.pointerLockElement) document.exitPointerLock?.();
  }, [paused]);

  useEffect(() => {
    if (!enabled || !isStarted) return undefined;
    const onKey = (e) => {
      if (e.key !== 'p' && e.key !== 'P') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      setPaused((v) => {
        if (v && fsSupported()) enterLandscape();
        return !v;
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, isStarted]);

  // Tombol kembali = jeda. Tiap halaman kota mendapat entri penjaga
  // (URL dan state router sama) di atasnya; kembali hanya membuang
  // penjaga, lalu penjaga dipasang lagi dan menu jeda dibuka.
  useEffect(() => {
    if (!enabled || !isStarted) return undefined;
    if (!window.history.state?.townGuard) {
      window.history.pushState({ ...(window.history.state || {}), townGuard: true }, '');
    }
    const onPop = () => {
      const st = window.history.state;
      if (exitingRef.current || st?.townGuard || st?.armeChatModal) return;
      if (!isTownPath(window.location.pathname)) return;
      window.history.pushState({ ...(st || {}), townGuard: true }, '');
      setPaused(true);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [enabled, isStarted, pathname]);

  // Tautan keluar kota / tab baru: tahan, tawarkan lewat menu jeda.
  useEffect(() => {
    if (!enabled) return undefined;
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0) return;
      const a = e.target.closest?.('a[href]');
      if (!a) return;
      let url;
      try {
        url = new URL(a.getAttribute('href'), window.location.href);
      } catch {
        return;
      }
      if (!/^https?:$/.test(url.protocol)) return;
      const external = url.origin !== window.location.origin;
      const blank = a.target === '_blank';
      if (!external && !blank && isTownPath(url.pathname)) return;
      e.preventDefault();
      e.stopPropagation();
      setPending({
        href: url.href,
        path: `${url.pathname}${url.search}${url.hash}`,
        external: external || blank,
        label: (a.textContent || '').trim().slice(0, 60) || url.host + url.pathname,
      });
      setPaused(true);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [enabled]);

  const showGate = enabled && !isStarted;
  const showRotate = enabled && isStarted && touch && portrait && !paused;
  const showPause = enabled && isStarted && paused;
  const halted = showGate || showRotate || showPause;

  useEffect(() => {
    if (!halted) return undefined;
    // Kanvas halaman baru mungkin baru terpasang setelah render ini.
    const id = requestAnimationFrame(() => freezeCanvases(true));
    writeDuckFactor(0);
    return () => {
      cancelAnimationFrame(id);
      freezeCanvases(false);
      writeDuckFactor(1);
    };
  }, [halted, pathname]);

  if (!enabled) return null;

  return (
    <>
      {isStarted && !paused && (
        <button
          type="button"
          onClick={() => setPaused(true)}
          aria-label="Jeda"
          className="fixed z-[120] top-2 left-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-black/55 backdrop-blur-sm border border-white/20 text-white/90 flex items-center justify-center active:scale-95 transition"
          style={{ marginTop: 'env(safe-area-inset-top)' }}
        >
          <PauseIcon />
        </button>
      )}

      {showGate && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 backdrop-blur-md px-6" role="dialog" aria-modal="true">
          <button type="button" onClick={start} className={`${panel} text-center`}>
            <div className="mx-auto mb-4 text-amber-200/90 flex justify-center">
              <RotateIcon />
            </div>
            <h2 className="text-2xl mb-2" style={serif}>
              Masuk ArmeniacaTown
            </h2>
            <p className="text-white/65 text-sm leading-relaxed mb-5">
              {touch
                ? 'Kota dibuka layar penuh dan miring (landscape). Untuk keluar, ketuk tombol jeda di atas.'
                : 'Kota dibuka layar penuh. Untuk keluar, klik tombol jeda di atas atau tekan P.'}
            </p>
            <span className="inline-block w-full rounded-full bg-amber-200 text-black text-sm font-medium py-2.5">
              {touch ? 'Ketuk untuk mulai' : 'Klik untuk mulai'}
            </span>
          </button>
        </div>
      )}

      {showRotate && (
        <div className="fixed inset-0 z-[125] flex flex-col items-center justify-center gap-4 bg-[#120e0c] text-white px-8 text-center" role="alert">
          <div className="text-amber-200/90">
            <RotateIcon />
          </div>
          <p className="text-xl" style={serif}>
            Putar HP-mu ke landscape
          </p>
          <p className="text-white/55 text-xs leading-relaxed max-w-xs">
            Kota hanya bisa dijelajahi dalam posisi miring. Kalau layar tidak ikut berputar, matikan kunci rotasi di
            pusat kontrol.
          </p>
          <button
            type="button"
            onClick={() => setPaused(true)}
            className="mt-2 px-5 py-2 rounded-full border border-white/25 text-white/80 text-sm"
          >
            Jeda
          </button>
        </div>
      )}

      {showPause && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/70 backdrop-blur-md px-6" role="dialog" aria-modal="true" aria-labelledby="mlock-title">
          <div className={panel}>
            <p className="text-amber-200/80 text-[10px] uppercase tracking-[0.4em] mb-2">ArmeniacaTown</p>
            <h2 id="mlock-title" className="text-2xl mb-5" style={serif}>
              Dijeda
            </h2>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={resume}
                className="w-full rounded-full bg-amber-200 text-black text-sm font-medium py-2.5 active:scale-[0.98] transition"
              >
                Lanjutkan
              </button>
              {pending && (
                <button
                  type="button"
                  onClick={openPending}
                  className="w-full rounded-full border border-white/25 text-white/90 text-sm py-2.5 px-4 truncate"
                >
                  Buka tautan: {pending.label}
                </button>
              )}
              <button
                type="button"
                onClick={exit}
                className="w-full rounded-full border border-white/25 text-white/80 text-sm py-2.5 active:scale-[0.98] transition"
              >
                Keluar dari kota
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
