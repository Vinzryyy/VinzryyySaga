/**
 * Gerbang — Fase 1, R0. Pintu masuk wilayah "Kota".
 *
 * Pintu masuk Kota (sebelumnya bernama "Taman Kebaikan"). Dunia di
 * sini terasa kering & terik — sebelum gerbang dibuka, hanya ada
 * padang yang gersang dengan langit sore yang berdebu. Saat user
 * melangkah masuk, panas mereda, suhu turun, dan langit pelan-pelan
 * jadi senja Kota.
 *
 * Revamp Fase 1 (4 Des 2026): scene-nya sekarang di
 * components/taman/gerbang/ dan dibangun dari kit bentuk (balok bulat,
 * tiang lancip, pohon aprikot dari gumpalan) dengan satu matahari +
 * langit + IBL, bayangan lembut, AO, dan tone mapping AgX. Konsepnya:
 * docs/konsep-revamp-town/.
 *
 * Mood shift: kemarau berdebu → senja sore. Drought → spring. Visual
 * axes yang berubah saat transisi:
 *   - Langit, latar & kabut: debu oker (SKY_PALETTE.a) → senja
 *     emas-ungu (SKY_PALETTE.b); matahari muncul dari balik debu
 *   - Gelombang hidup dari kaki gerbang: rumput, bunga, aprikot mekar,
 *     lampu menyala (uGrow di GerbangScene, jalan terus setelah done)
 *   - Vignette darkness: 0.6 → 0.35 (claustrofobia mereda)
 *   - Fog far: 30 → 85 (jarak pandang membuka)
 *   - Bloom intensity: peak sin πt × 1.6 di tengah → settle 0.6
 *     (cahaya menyembur sebagai catharsis, dibarengi kilat jauh)
 *
 * State machine ruangan ini ada 4 stage:
 *   idle         — kamera dolly maju, teks pembuka fade-in, padang
 *                  warm hazy, belum bisa di-click
 *   active       — dolly selesai; "tap untuk masuk" muncul; click di
 *                  mana saja akan mulai transisi
 *   transitioning — tween 3 detik di semua axes di atas
 *   done         — overlay "kehidupan telah kembali" + tombol lanjut
 *                  ke /armeniacaTown/peta (peta taman) atau ulangi/keluar.
 *
 * Catatan teknis: postprocessing pakai controlled props (saturation,
 * darkness sebagai prop biasa), BUKAN ref-based mutation. @react-three/
 * postprocessing v3 forward ref ke Effect instance yang punya circular
 * reference ke EffectComposer parent — ngakibatin crash circular JSON
 * saat Vite HMR / DevTools coba serialize. Tween-nya dijalanin di
 * parent component pakai requestAnimationFrame + setState. Overhead
 * 60 re-render/detik selama 3 detik = bounded, nggak bermasalah.
 *
 * Performance budget: target 60fps desktop, 30fps+ mobile. Mobile sudah
 * tanpa N8AO, rumput lebih sedikit, shadow map 1024, dpr 1.
 */

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { gsap } from 'gsap';
import { Canvas } from '@react-three/fiber';
import { Stats } from '@react-three/drei';
import {
  Bloom,
  EffectComposer,
  HueSaturation,
  N8AO,
  Noise,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import '../components/taman/look/townShaders';
import GerbangScene from '../components/taman/gerbang/GerbangScene';
import { SKY_PALETTE } from '../components/taman/gerbang/layout';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import AmbientAudio from '../components/taman/AmbientAudio';
import RotateRecommendation from '../components/ui/RotateRecommendation';
import { subscribeToTreeSupports } from '../lib/treeDb';
import { countPlay } from '../lib/playCounter';
import { useIsMobile } from '../hooks/useMediaQuery';

// Threshold buka Gerbang = unlock peta /armeniacaTown/peta. Sinkron
// dengan TamanPetaRouteGuard di App.jsx (jangan diubah cuma di satu
// tempat — perlu update dua-duanya kalau threshold geser).
const GATE_UNLOCK_THRESHOLD = 2000;

const useGateUnlock = () => {
  const [searchParams] = useSearchParams();
  const [state, setState] = useState({ count: 0, loaded: false });
  useEffect(() => {
    const unsubscribe = subscribeToTreeSupports((count) => {
      setState({ count, loaded: true });
    });
    return unsubscribe;
  }, []);
  // Dev-only override: ?unlock=1 paksa buka gerbang walau count belum
  // hit 2000. Di production param diabaikan — gating real count yang
  // berlaku, user gak bisa bypass dari URL.
  const force =
    import.meta.env.DEV && searchParams.get('unlock') === '1';
  return {
    unlocked: force || state.count >= GATE_UNLOCK_THRESHOLD,
    count: state.count,
    loaded: state.loaded,
  };
};

const TRANSITION_DURATION = 3.0; // detik

// Palet Gerbang (revamp Fase 1, 4 Des 2026). Latar & kabut di-tween
// dari kemarau berdebu ke senja sore, sama persis dengan horizon langit
// di components/taman/gerbang/layout.js supaya tanah dan langit menyatu.
const BG_DROUGHT = SKY_PALETTE.a.fog;
const BG_EVENING = SKY_PALETTE.b.fog;
const FOG_FAR_DROUGHT = 30;
const FOG_FAR_EVENING = 85;

// Lerp dua warna hex per channel — dipake untuk transisi bg/fog color
// di useEffect tick. Lebih murah dari instansiate THREE.Color tiap frame.
const lerpHex = (a, b, t) => {
  const av = parseInt(a.slice(1), 16);
  const bv = parseInt(b.slice(1), 16);
  const ar = (av >> 16) & 0xff;
  const ag = (av >> 8) & 0xff;
  const ab = av & 0xff;
  const br = (bv >> 16) & 0xff;
  const bg = (bv >> 8) & 0xff;
  const bb = bv & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
};

// Teks pembuka fade-in setelah delay singkat, lalu fade-out saat user
// trigger transisi (stage='transitioning' atau 'done'). Dipisah dari
// Canvas (di HTML overlay) supaya sharp di semua DPR + pakai font
// Fraunces yang udah self-hosted.
const OpeningText = ({ stage, resetTrigger, unlocked }) => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(false);
    const t = setTimeout(() => setVisible(true), 1200);
    return () => clearTimeout(t);
  }, [resetTrigger]);
  // Poetic intro cuma muncul kalau gerbang udah unlocked — saat locked,
  // LockedHint yg lebih informatif udah duduk di tengah-bawah dan dua-
  // duanya kalau dirender stacked overlap visually. Pilih satu sesuai
  // state.
  const shouldShow =
    visible && unlocked && (stage === 'idle' || stage === 'active');
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex items-center justify-center pt-16 sm:pt-20 md:pt-24 transition-opacity duration-[2000ms] ease-out ${
        shouldShow ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="text-center max-w-md px-6">
        <p
          className="text-white/75 text-lg md:text-2xl leading-relaxed tracking-wide"
          style={{
            fontFamily: '"Fraunces Variable", serif',
            fontStyle: 'italic',
          }}
        >
          Sebelum kebaikan, padang ini hanya bayangan.
        </p>
        <p
          className="text-white/50 text-sm md:text-base leading-relaxed tracking-wide mt-4"
          style={{
            fontFamily: '"Fraunces Variable", serif',
            fontStyle: 'italic',
          }}
        >
          Angin masih kering, tapi gerbang menunggu.
        </p>
      </div>
    </div>
  );
};

// Hint "tap untuk masuk" dengan pulse subtle + small tap icon. Muncul
// setelah dolly selesai, hilang saat user click.
// LockedHint — pengganti TapHint saat count siraman < 2000. Kasih
// progress bar siraman + copy "gerbang masih terkunci" supaya user
// ngerti kenapa gak bisa masuk + dorong balik ke /26 buat nyiram lagi.
const LockedHint = ({ visible, count }) => {
  const pct = Math.min(100, (count / GATE_UNLOCK_THRESHOLD) * 100);
  return (
    <div
      className={`pointer-events-none absolute bottom-6 sm:bottom-24 left-1/2 -translate-x-1/2 transition-opacity duration-1000 ${
        visible ? 'opacity-90' : 'opacity-0'
      }`}
    >
      <div className="flex flex-col items-center gap-2 sm:gap-3">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="text-white/65 sm:w-8 sm:h-8"
        >
          <rect
            x="5"
            y="11"
            width="14"
            height="9"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path
            d="M8 11V7a4 4 0 018 0v4"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="12" cy="15.5" r="1" fill="currentColor" />
        </svg>
        <div className="text-white/75 text-[10px] sm:text-sm tracking-[0.2em] sm:tracking-[0.3em] uppercase text-center">
          Gerbang masih terkunci
        </div>
        <div className="text-white/55 text-xs sm:text-xs tracking-wider">
          {count.toLocaleString('id-ID')} / {GATE_UNLOCK_THRESHOLD.toLocaleString('id-ID')} siraman
        </div>
        <div className="w-48 sm:w-56 h-px bg-white/15">
          <div
            className="h-full bg-amber-200/55 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        {/* Quote text di-hide di landscape mobile (ruang vertical tipis).
            Muncul lagi di sm: keatas (tablet+ + portrait HP). */}
        <p
          className="hidden sm:block text-white/45 text-xs mt-1 tracking-wide italic max-w-xs text-center px-4"
          style={{ fontFamily: '"Fraunces Variable", serif' }}
        >
          Setiap siraman di Pohon Kebaikan membuka pintu ini sedikit.
        </p>
        <Link
          to="/26"
          className="pointer-events-auto mt-1 sm:mt-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full border border-white/25 text-white/70 text-xs sm:text-[11px] tracking-wider hover:bg-white/10 transition"
        >
          Siram di /26 →
        </Link>
      </div>
    </div>
  );
};

// OpeningCeremony — overlay teks "Gerbang terbuka..." selama stage
// transitioning (3 detik). Bikin user ngerti yg lagi terjadi visual
// shift = pembukaan ritual, bukan cuma mood transition.
const OpeningCeremony = ({ visible }) => (
  <div
    className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-[1200ms] ${
      visible ? 'opacity-90' : 'opacity-0'
    }`}
  >
    <div className="text-center px-6">
      <p
        className="text-white/95 text-2xl md:text-3xl italic"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          textShadow: '0 0 24px rgba(0,0,0,0.6), 0 0 60px rgba(255,170,80,0.35)',
        }}
      >
        Gerbang terbuka.
      </p>
      <p
        className="text-white/55 text-sm mt-3 tracking-[0.2em] uppercase"
        style={{ fontFamily: '"Fraunces Variable", serif' }}
      >
        Kota menunggu di balik kabut.
      </p>
    </div>
  </div>
);

// ArmeniacaIntroOverlay — first-visit pengantar yang ngejelasin
// konsep ArmeniacaTown ke pengunjung baru. Tanpa ini, locked gerbang
// keliatan kayak bug, bukan mekanika. SessionStorage flag bikin cuma
// muncul sekali per session — return visitor langsung dapet scene
// bersih. Bisa di-recall via InfoButton di pojok.
const ARMENIACA_INTRO_KEY = 'armeniaca-intro-seen';

const ArmeniacaIntroOverlay = ({ visible, onClose }) => (
  <div
    className={`absolute inset-0 z-30 flex items-center justify-center px-4 py-4 sm:py-20 md:py-24 transition-opacity duration-1000 ${
      visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
    }`}
    onClick={onClose}
    role="dialog"
    aria-modal="true"
    aria-labelledby="armeniaca-intro-title"
  >
    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />
    <div
      className="relative w-full max-w-xl max-h-full overflow-y-auto px-5 py-6 sm:px-6 sm:py-8 md:px-10 md:py-12 rounded-md border border-white/15 bg-[#1c1614]/90 shadow-2xl text-center"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="text-white/55 text-[10px] uppercase tracking-[0.3em] mb-3 sm:mb-5">
        Selamat datang
      </div>
      <h2
        id="armeniaca-intro-title"
        className="text-white text-xl sm:text-2xl md:text-3xl mb-4 sm:mb-6 leading-tight"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
        }}
      >
        ArmeniacaTown
      </h2>
      <p
        className="text-white/85 text-[13px] sm:text-sm md:text-base leading-relaxed mb-3 sm:mb-4"
        style={{ fontFamily: '"Fraunces Variable", serif' }}
      >
        Hadiah penggemar untuk Eli JKT48 menjelang ulang tahun ke-26 pada
        15 Juni 2026. Dunia ini tumbuh dari kepedulian — kota mati yang
        hanya bisa hidup kembali oleh ribuan tangan yang menyiram bersama.
      </p>
      <p className="text-white/65 text-xs sm:text-xs md:text-sm leading-relaxed mb-3 sm:mb-4">
        Setiap dukungan di Pohon Kebaikan (
        <span className="text-amber-200/85">/26</span>) tersambung
        langsung ke dunia ini.
        <br className="hidden sm:inline" />
        {' '}Saat{' '}
        <strong className="text-white/90 font-medium">2.000 siraman</strong>{' '}
        terkumpul, gerbang terbuka. Saat{' '}
        <strong className="text-white/90 font-medium">7.000</strong>,
        kota pulih sepenuhnya.
      </p>
      <p
        className="hidden sm:block text-white/55 text-xs md:text-sm leading-relaxed mb-7 italic"
        style={{ fontFamily: '"Fraunces Variable", serif' }}
      >
        Tidak ada yang bisa membukanya sendirian — termasuk kami.
      </p>
      <div className="flex flex-row gap-2 sm:gap-3 justify-center mt-5 sm:mt-0">
        <button
          type="button"
          onClick={onClose}
          className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-white text-black text-xs sm:text-sm font-medium hover:bg-white/90 transition"
        >
          Lanjut
        </button>
        <Link
          to="/26"
          className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full border border-white/25 text-white/80 text-xs sm:text-sm hover:bg-white/10 transition"
        >
          Siram di /26 →
        </Link>
      </div>
    </div>
  </div>
);

// Card pengantar — pill card yg lebih obvious dari icon "i" doang.
// Ngebantu user yg udah dismiss intro overlay tau "oh, masih ada
// cerita di balik dunia ini". Icon scroll/book + text "Cerita dunia ini".
const ArmeniacaInfoButton = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Baca cerita ArmeniacaTown"
    className="pointer-events-auto absolute top-20 md:top-24 left-4 md:left-6 z-20 group flex items-center gap-2 pl-3 pr-4 py-2 rounded-full border border-white/20 bg-black/45 text-white/75 hover:text-white hover:bg-white/15 hover:border-white/30 transition backdrop-blur-sm shadow-lg"
  >
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="text-amber-200/85 group-hover:text-amber-200 transition"
    >
      <path
        d="M4 19V5a2 2 0 012-2h11a1 1 0 011 1v15a1 1 0 01-1 1H6a2 2 0 01-2-2z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8 7h7M8 10h7M8 13h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M4 19a2 2 0 012-2h12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
    <span
      className="text-[11px] tracking-wider uppercase"
      style={{ fontFamily: '"Fraunces Variable", serif', fontStyle: 'italic' }}
    >
      Cerita dunia ini
    </span>
  </button>
);

const TapHint = ({ visible }) => (
  <div
    className={`pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 transition-opacity duration-1000 ${
      visible ? 'opacity-80' : 'opacity-0'
    }`}
  >
    <div className="flex flex-col items-center gap-3 animate-pulse">
      <div className="text-white/70 text-sm tracking-[0.3em] uppercase">
        Tap untuk masuk taman
      </div>
      <div className="w-px h-8 bg-white/40" />
      {/* Tap/cursor icon — minimal stroke svg, biar feel "soft prompt"
          bukan flashy CTA. */}
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-white/60"
      >
        <path
          d="M12 4v6M9 6.5L12 4l3 2.5M5 13c0-3.866 3.134-7 7-7s7 3.134 7 7v4.5c0 1.66-1.34 3-3 3H8c-1.66 0-3-1.34-3-3V13z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      </svg>
    </div>
  </div>
);

// Overlay akhir setelah transisi selesai. Untuk Fase 1 (denah belum
// dibangun), opsi yang ditampilkan: ulangi R0, atau kembali ke beranda.
// Setelah Fase 2 jadi, ganti jadi auto-navigate ke /museum/denah.
const ExitOverlay = ({ visible, onRestart, onNavigatePeta }) => (
  <div
    className={`absolute inset-0 flex items-center justify-center px-4 py-4 sm:py-8 transition-opacity duration-[1500ms] ${
      visible
        ? 'opacity-100 pointer-events-auto'
        : 'opacity-0 pointer-events-none'
    }`}
  >
    <div className="text-center w-full max-w-md max-h-full overflow-y-auto px-5 sm:px-6 backdrop-blur-sm bg-black/30 rounded-2xl py-6 sm:py-10 border border-white/10">
      {/* Small bloom accent — visual echo dari LonelyFlower yg blooming
          di scene. Tiny SVG flower icon dgn soft pulse. */}
      <div className="flex justify-center mb-5">
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          className="text-pink-200/85 animate-pulse"
          fill="currentColor"
        >
          <circle cx="18" cy="9" r="4" />
          <circle cx="27" cy="14" r="4" />
          <circle cx="24" cy="24" r="4" />
          <circle cx="12" cy="24" r="4" />
          <circle cx="9" cy="14" r="4" />
          <circle cx="18" cy="18" r="3.5" fill="#f4d870" />
        </svg>
      </div>
      <p
        className="text-white text-xl md:text-2xl leading-relaxed mb-3"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
        }}
      >
        Kehidupan telah kembali.
      </p>
      <p
        className="text-white/55 text-sm leading-relaxed mb-8 tracking-wide"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
        }}
      >
        Gerbang Kota telah terbuka.
        <br />
        Masuk untuk menjelajahi.
      </p>
      <div className="flex flex-col gap-3 justify-center px-6">
        <button
          type="button"
          onClick={onNavigatePeta}
          className="px-5 py-3 rounded-full bg-white text-black text-sm font-medium hover:bg-white/90 transition"
        >
          Masuk Peta Taman →
        </button>
        <div className="flex gap-3 justify-center">
          <button
            type="button"
            onClick={onRestart}
            className="px-4 py-2 rounded-full border border-white/30 text-white/70 text-xs hover:bg-white/10 transition"
          >
            Ulangi gerbang
          </button>
          <Link
            to="/"
            className="px-4 py-2 rounded-full border border-white/30 text-white/70 text-xs hover:bg-white/10 transition"
          >
            Kembali ke beranda
          </Link>
        </div>
      </div>
    </div>
  </div>
);

const SceneFallback = () => (
  <div className="absolute inset-0 grid place-items-center bg-black text-white/50 text-sm">
    Memuat ruang museum...
  </div>
);

const MuseumPage = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { unlocked, count, loaded: countLoaded } = useGateUnlock();
  // One count a day per visitor for the owner's play stats (playCounter.js).
  useEffect(() => {
    countPlay('town');
  }, []);
  const fadeOverlayRef = useRef(null);
  const [fadingOut, setFadingOut] = useState(false);
  // ?clean=1 — sembunyiin semua text overlay (LockedHint, TapHint,
  // OpeningText, OpeningCeremony, ExitOverlay, AmbientAudio button,
  // bottom label, RotateRecommendation, dev Stats). Khusus buat
  // screenshot poster dgn 3D scene bersih. Hapus param utk balikin.
  const [cleanParams] = useSearchParams();
  const cleanMode = cleanParams.get('clean') === '1';
  // First-visit intro overlay state. sessionStorage flag bikin cuma
  // muncul sekali per browser session — return visitor langsung dapet
  // scene. InfoButton di pojok kiri-atas bisa re-open kapan aja.
  const [introOpen, setIntroOpen] = useState(() => {
    try {
      return sessionStorage.getItem(ARMENIACA_INTRO_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const handleCloseIntro = () => {
    setIntroOpen(false);
    try {
      sessionStorage.setItem(ARMENIACA_INTRO_KEY, '1');
    } catch {
      /* storage blocked — state-only close, oke */
    }
  };
  const handleOpenIntro = () => setIntroOpen(true);
  // Stage state machine — drives transition + UI overlays. Lihat header
  // file untuk semantik tiap stage.
  const [stage, setStage] = useState('idle');
  // Counter yang naik tiap restart — komponen anak yang perlu reset
  // local state-nya (DollyCamera, OpeningText) listen ke ini.
  const [resetTrigger, setResetTrigger] = useState(0);

  // Postprocessing values driven dari state — di-tween via rAF di
  // useEffect saat stage='transitioning'. Bukan ref mutation karena
  // postprocessing v3 ref-forward bikin circular JSON crash di HMR.
  //
  // Saturation tween-nya cuma -0.3 → 0 (drought hazy, bukan grayscale
  // total). Tujuannya kasih sedikit dust-haze feel di idle, lalu
  // saturasi pulih saat transisi.
  const [saturation, setSaturation] = useState(-0.25);
  const [vignette, setVignette] = useState(0.6);
  const [fogFar, setFogFar] = useState(FOG_FAR_DROUGHT);
  // Bloom intensity tween: 0 (idle) → peak 1.5 di tengah transisi (saat
  // warna paling baru bersinar) → settle 0.4 (done). Dipake untuk
  // ngasih efek "cahaya menyembur" saat heat mereda jadi senja.
  const [bloom, setBloom] = useState(0.3);
  // t linear 0..1 transisi, dibaca scene tiap frame (langit, cahaya,
  // papan nama). Ref, bukan state: nggak perlu re-render scene.
  const progressRef = useRef(0);
  // Warna fog & background — di-tween dari drought warm hazy ke twilight
  // cool. Ini yang ngasih dramatic shift "kemarau → senja". Diterusin
  // ke FogTuner yang mutate scene.fog.color & scene.background per frame.
  const [bgColor, setBgColor] = useState(BG_DROUGHT);

  // Tween postprocessing values berdasar stage. Reset instan untuk idle/
  // active, animate selama TRANSITION_DURATION untuk transitioning,
  // hold di nilai akhir untuk done.
  //
  // Bloom kurva-nya beda dari saturation/vignette: bukan linear monoton,
  // tapi "puncak di tengah". Pakai sin(πt) supaya bloom climb tinggi
  // saat warna mulai pulih (dramatic flash), lalu turun ke nilai
  // istirahat saat transisi selesai.
  useEffect(() => {
    if (stage === 'idle' || stage === 'active') {
      progressRef.current = 0;
      setSaturation(-0.25);
      setVignette(0.6);
      setFogFar(FOG_FAR_DROUGHT);
      setBloom(0.3);
      setBgColor(BG_DROUGHT);
      return undefined;
    }
    if (stage === 'done') {
      progressRef.current = 1;
      setSaturation(0);
      setVignette(0.35);
      setFogFar(FOG_FAR_EVENING);
      setBloom(0.6);
      setBgColor(BG_EVENING);
      return undefined;
    }
    if (stage !== 'transitioning') return undefined;

    let raf;
    let start;
    const tick = (now) => {
      if (start === undefined) start = now;
      const elapsed = (now - start) / 1000;
      const t = Math.min(elapsed / TRANSITION_DURATION, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      progressRef.current = t;
      setSaturation(-0.25 + eased * 0.25);
      setVignette(0.6 - eased * 0.25);
      setFogFar(FOG_FAR_DROUGHT + eased * (FOG_FAR_EVENING - FOG_FAR_DROUGHT));
      setBgColor(lerpHex(BG_DROUGHT, BG_EVENING, eased));
      // Bloom puncak di t=0.5, turun ke 0.6 di t=1. Ngasih "flash"
      // saat debu mereda jadi senja.
      const bloomPeak = Math.sin(t * Math.PI) * 1.6;
      const bloomSettle = 0.3 + 0.3 * t;
      setBloom(Math.max(bloomPeak, bloomSettle));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setStage('done');
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage]);

  const handleDollyComplete = () => {
    setStage((s) => (s === 'idle' ? 'active' : s));
  };

  const handleClick = () => {
    // Block transitioning kalau gerbang masih terkunci (count < 2000).
    // LockedHint udah jelasin kenapa, jadi gak silent fail.
    if (!unlocked) return;
    if (stage === 'active') setStage('transitioning');
  };

  const handleRestart = () => {
    setStage('idle');
    setResetTrigger((c) => c + 1);
  };

  const handleNavigatePeta = () => {
    setFadingOut(true);
    const el = fadeOverlayRef.current;
    if (el) {
      gsap.fromTo(
        el,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.5,
          ease: 'power2.in',
          onComplete: () => navigate('/armeniacaTown/peta'),
        },
      );
    } else {
      setTimeout(() => navigate('/armeniacaTown/peta'), 500);
    }
  };

  return (
    <>
      <Seo {...PAGES.town} />
      <div
        className={`relative w-full h-[100dvh] overflow-hidden select-none ${
          unlocked ? 'cursor-pointer' : 'cursor-default'
        }`}
        onClick={handleClick}
        role="button"
        tabIndex={0}
        style={{ backgroundColor: bgColor }}
      >
        <Suspense fallback={<SceneFallback />}>
          {/* Kamera 1,6 m dengan lensa 22 mm (fov vertikal 57°). AA dari
              multisampling composer, jadi antialias kanvas dimatikan. */}
          <Canvas
            camera={{ fov: 57, near: 0.1, far: 400, position: [0, 1.6, 18] }}
            dpr={isMobile ? [1, 1] : [1, 2]}
            gl={{
              antialias: false,
              powerPreference: 'high-performance',
            }}
            shadows="percentage"
          >
            <GerbangScene
              stage={stage}
              progressRef={progressRef}
              fogFar={fogFar}
              fogColor={bgColor}
              resetTrigger={resetTrigger}
              isMobile={isMobile}
              onDollyComplete={handleDollyComplete}
            />
            <EffectComposer multisampling={4}>
              {!isMobile && (
                <N8AO halfRes aoRadius={1.4} distanceFalloff={0.8} intensity={1.8} color="#2b1c12" />
              )}
              <Bloom
                intensity={bloom}
                luminanceThreshold={0.9}
                luminanceSmoothing={0.35}
                mipmapBlur
              />
              <HueSaturation saturation={saturation} />
              <ToneMapping mode={ToneMappingMode.AGX} />
              <Vignette eskil={false} offset={0.25} darkness={vignette} />
              <Noise premultiply opacity={0.22} />
            </EffectComposer>
            {import.meta.env.DEV && !cleanMode && <Stats />}
          </Canvas>
        </Suspense>

        {!cleanMode && (
          <>
            <ArmeniacaIntroOverlay
              visible={introOpen}
              onClose={handleCloseIntro}
            />
            <ArmeniacaInfoButton onClick={handleOpenIntro} />
            <OpeningText
              stage={stage}
              resetTrigger={resetTrigger}
              unlocked={unlocked}
            />
            {/* LockedHint vs TapHint mutually exclusive — LockedHint muncul
                kalau gerbang masih terkunci, TapHint kalau udah unlocked.
                OpeningCeremony muncul selama 3 detik transitioning sebagai
                ritual visual pembukaan. */}
            {/* Locked/Tap hints ditahan sampai countLoaded — tanpa ini,
                refresh page bikin flicker: brief "0 / 2000 siraman"
                sebelum live count masuk. */}
            <LockedHint
              visible={
                countLoaded &&
                !unlocked &&
                (stage === 'idle' || stage === 'active')
              }
              count={count}
            />
            <TapHint visible={countLoaded && unlocked && stage === 'active'} />
            <OpeningCeremony visible={stage === 'transitioning'} />
            <ExitOverlay
              visible={stage === 'done'}
              onRestart={handleRestart}
              onNavigatePeta={handleNavigatePeta}
            />
            {fadingOut && (
              <div
                ref={fadeOverlayRef}
                className="pointer-events-none fixed inset-0 z-[999] bg-black"
                aria-hidden="true"
              />
            )}
            <AmbientAudio position="top-right" />
            {/* Subtle place label di bottom — dev mode tambah stage indicator
                buat debug. Production cuma label "Gerbang" yg minimal. */}
            <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 text-white/30 text-[10px] uppercase tracking-[0.2em]">
              Gerbang
              {import.meta.env.DEV && ` · stage: ${stage}`}
            </div>
            <RotateRecommendation />
          </>
        )}
      </div>
    </>
  );
};

export default MuseumPage;
