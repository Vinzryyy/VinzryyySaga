/**
 * Main App Component
 *
 * Architecture:
 * - Path-based routing via react-router-dom (BrowserRouter). Netlify
 *   serves index.html for unknown paths via netlify.toml redirect.
 * - Per-page <Helmet> tags via react-helmet-async (HelmetProvider).
 * - Global providers for theme/gallery/lightbox state.
 * - Lazy-loaded pages for code splitting.
 * - <ScrollManager> handles scroll-to-top on path change and
 *   scroll-to-element on hash change (waits a few RAFs for the lazy
 *   target to mount).
 */

import React, { Suspense, lazy, useEffect, useRef } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { GalleryProvider } from './context';
import { ThemeProvider } from './context';
import { LightboxProvider } from './context/LightboxContext';
import ErrorBoundary from './components/ui/ErrorBoundary';
import LoadingSpinner from './components/ui/LoadingSpinner';
import PageSkeleton from './components/ui/PageSkeleton';
import Navbar from './components/Navbar';
import MobileTownLock from './components/taman/MobileTownLock';
import Footer from './components/layout/Footer';

// Halaman ArmeniacaTown = scene 3D layar penuh: footer situs di bawahnya
// cuma bikin halaman bisa digulir, jadi disembunyikan di sana.
function SiteFooter() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/armeniacaTown') || pathname === '/mini-games/lemari') return null;
  return <Footer />;
}
import PageBlossomTransition from './components/layout/PageBlossomTransition';
import PageEntrance from './components/layout/PageEntrance';
import PetalBurst from './components/ui/PetalBurst';
import BirthdayCelebration from './components/countdown/BirthdayCelebration';
import BirthdayMusic from './components/celebration/BirthdayMusic';
import TownMusic from './components/taman/TownMusic';
import MotionToggle, { useMotionOff } from './components/ui/MotionToggle';
const ArmeChatWidget = lazy(() => import('./components/ArmeChatWidget'));
import useIsBirthdayToday from './hooks/useIsBirthdayToday';
import { useTreeGate } from './hooks/useTreeGate';
import { SITE_CONFIG } from './config/siteConfig';

const HomePage = lazy(() => import('./pages/Home'));
const AdminJadwalPage = lazy(() => import('./pages/AdminJadwal'));
const MiniGameMemoryPage = lazy(() => import('./pages/MiniGameMemory'));
const MiniGamesPage = lazy(() => import('./pages/MiniGames'));
const TebakMomenPage = lazy(() => import('./pages/TebakMomen'));
const LemariPage = lazy(() => import('./pages/Lemari'));
const IramaPage = lazy(() => import('./pages/Irama'));
const TopLaguPage = lazy(() => import('./pages/TopLagu'));
const KapanIniPage = lazy(() => import('./pages/KapanIni'));
const OmikujiPage = lazy(() => import('./pages/Omikuji'));
const MalamLenteraPage = lazy(() => import('./pages/MalamLentera'));
const MomentsPage = lazy(() => import('./pages/Moments'));
const EliNotesPage = lazy(() => import('./pages/EliNotes'));
const LiveRecapsPage = lazy(() => import('./pages/LiveRecaps'));
const Rekap2026Page = lazy(() => import('./pages/Rekap2026'));
const FanStoriesPage = lazy(() => import('./pages/FanStories'));
const AdminStoriesPage = lazy(() => import('./pages/AdminStories'));
const AdminLenteraPage = lazy(() => import('./pages/AdminLentera'));
const AdminHubPage = lazy(() => import('./pages/AdminHub'));
const GalleryPage = lazy(() => import('./pages/Gallery'));
const AboutPage = lazy(() => import('./pages/About'));
const ProfilePage = lazy(() => import('./pages/Profile'));
const HappyHelismaDay26Page = lazy(() => import('./pages/HappyHelismaDay26'));
const SchedulePage = lazy(() => import('./pages/Schedule'));
const WishesPage = lazy(() => import('./pages/Wishes'));
const Page26 = lazy(() => import('./pages/Page26'));
const GaleriKebaikanPage = lazy(() => import('./pages/GaleriKebaikan'));
const HarmoniKebaikanPage = lazy(() => import('./pages/HarmoniKebaikan'));
const VivoPage = lazy(() => import('./pages/Vivo'));
// Taman Kebaikan — fase 1 (Padang Tandus / R0 entrance) dan fase 2
// (Peta Taman / hub denah). Lazy-loaded supaya bundle Three.js + R3F
// (~250KB gzipped) hanya di-fetch saat user buka rute /armeniacaTown/*, nggak
// nambah berat first-paint halaman lain. Sebelumnya bernama "Museum
// Kebaikan" — di-rename ke Taman supaya konsisten sama identitas
// Armeniaca (= Prunus armeniaca, pohon aprikot) dan tone seitansai
// (= perayaan ulang tahun yang tumbuh, bukan monumen perpisahan).
// Route /museum/* di-redirect ke /armeniacaTown/* untuk backward-compat link
// yang udah pernah di-share.
const TamanPage = lazy(() => import('./pages/Taman'));
// The guarded rooms also keep their import in a loader of its own, so the
// route guard can start the download while Firebase connects (useTreeGate).
const loadTamanPeta = () => import('./pages/TamanPeta');
const TamanPetaPage = lazy(loadTamanPeta);
const loadTamanLorongPohon = () => import('./pages/TamanLorongPohon');
const TamanLorongPohonPage = lazy(loadTamanLorongPohon);
// Drought variant r1 — dirender saat count siraman < 4000. Saat hit
// 4000, swap ke canonical restored di atas. Duplikat penuh (bukan
// branching prop) supaya canonical bisa diiterasi tanpa risk drift
// di drought file.
const TamanLorongPohonGersangPage = lazy(() =>
  import('./pages/TamanLorongPohonGersang')
);
const loadTamanKolamKata = () => import('./pages/TamanKolamKata');
const TamanKolamKataPage = lazy(loadTamanKolamKata);
// Drought variant r3 — dirender saat 4000 ≤ count < 6000 (r3 baru
// unlocked tapi belum direstorasi penuh). count ≥ 6000 → canonical.
// Pattern sama dgn r1 gersang.
const TamanKolamKataGersangPage = lazy(() =>
  import('./pages/TamanKolamKataGersang')
);
// r2 (Arsip Ingatan) — petak perpustakaan, indoor scene. Single file
// dengan prop `restored` (beda dari r1/r3 yang split jadi dua file
// gersang/restored). Diff antar state-nya kecil (rak rotation + paper
// count + book availability), gak architectural — single file lebih
// sehat dipelihara.
const loadTamanArsipIngatan = () => import('./pages/TamanArsipIngatan');
const TamanArsipIngatanPage = lazy(loadTamanArsipIngatan);
// r4 (Menara Jam) — clock tower north petak. Single file dengan prop
// `restored` (pola sama r2: diff antar state visual + content kecil,
// gak butuh split file). Stub fase awal — full scene menyusul.
const loadTamanMenaraJam = () => import('./pages/TamanMenaraJam');
const TamanMenaraJamPage = lazy(loadTamanMenaraJam);
// r5 (Panggung Terbuka) — anfiteater SE petak. Single file dengan prop
// `restored`. Hosts donation archive (Sorotan Kebaikan) — reuse data
// dari src/data/galeriKebaikan.js, re-framed jadi "sorotan di panggung"
// dgn dark warm aesthetic taman.
const loadTamanPanggungSorotan = () => import('./pages/TamanPanggungSorotan');
const TamanPanggungSorotanPage = lazy(loadTamanPanggungSorotan);
// r6 (Aula — working name, naming TBD) — virtual replica venue offline
// event seitansai di FX Sudirman. 3-wall pavilion + sticky notes grid
// + side wall sertifikat + center table/bowl/mascot. Display-only
// (sticky notes empty di virtual, content hidup di event fisik).
// NE quadrant landmark [5,0,-5]. Date-gating via SITE_CONFIG.aulaGaleri
// — currently no guard (direct access for preview); add chooser nanti
// saat jadwal resmi confirmed dari JKT48 office.
const TamanAulaPage = lazy(() => import('./pages/TamanAula'));
// Denyut — heartbeat website (presence-driven pulse visual). Standalone
// page, di-lazy supaya Firebase presence module gak ke-bundle ke halaman
// lain.
const DenyutPage = lazy(() => import('./pages/Denyut'));
// ByuMusic — page dedicated utk lagu By-U Putri Helisma. Pre-release
// support phase → auto-reveal player 15 Juni 2026. Standalone page,
// linked dari dropdown navbar Harmoni Kebaikan.
const ByuMusicPage = lazy(() => import('./pages/ByuMusic'));
// Petikan — top-level daily-pluck memory feature. Batch container, hosts
// Pohon Aprikot (batch #1 untuk Seitansai 2026). Lazy supaya GSAP timeline
// + html-to-image chunks (P4/P7) gak masuk first paint pages lain.
const PetikanPage = lazy(() => import('./pages/Petikan'));
const NewsPage = lazy(() => import('./pages/News'));
const PhotostripPage = lazy(() => import('./pages/Photostrip'));
const PhotostripBarengPage = lazy(() => import('./pages/PhotostripBareng'));
const NotFoundPage = lazy(() => import('./pages/NotFound'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <LoadingSpinner size="lg" text="Loading page..." />
  </div>
);

const ScrollManager = ({ lenisRef }) => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const lenis = lenisRef?.current;
    if (!hash) {
      // Instant jump — the blossom curtain covers the transition so the
      // user never sees the position snap. Smooth scroll here would cause
      // the page to drift into position after the curtain reveals it.
      if (lenis) lenis.scrollTo(0, { immediate: true });
      else window.scrollTo({ top: 0 });
      return undefined;
    }
    const id = hash.replace('#', '');
    let attempts = 0;
    let raf;
    const tryScroll = () => {
      const el = id ? document.getElementById(id) : null;
      if (el) {
        if (lenis) lenis.scrollTo(el, { duration: 1.2, offset: -80 });
        else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (++attempts < 20) raf = requestAnimationFrame(tryScroll);
      else {
        if (lenis) lenis.scrollTo(0, { immediate: true });
        else window.scrollTo({ top: 0 });
      }
    };
    raf = requestAnimationFrame(tryScroll);
    return () => raf && cancelAnimationFrame(raf);
  }, [pathname, hash]);

  return null;
};

// Threshold gating berdasarkan tree support count (live dari RTDB
// node tree_support/total, dikelola di Page26 /26):
//   < 2000  : Peta Taman (/armeniacaTown/peta) terkunci. Redirect ke /armeniacaTown
//             (Gerbang) — di sana user belum bisa masuk ke peta.
//   < 4000  : Peta unlocked, tapi r1 (/armeniacaTown/r1) masih versi gersang
//             (ekosistem rusak: pohon mati, gak ada makhluk hidup).
//   >= 4000 : r1 di-replace dengan canonical restored (foliage hijau,
//             owls/rabbits/fireflies, beacon di big tree).
//
// URL override `?restoration=0` / `?restoration=1` memaksa pilih
// gersang / restored — untuk preview tanpa harus nunggu count naik.
// Override hanya berlaku di chooser r1 / r3 (gak nge-unlock map).
const MAP_UNLOCK_THRESHOLD = 2000;
const R1_RESTORATION_THRESHOLD = 4000;
// r2 (Perpustakaan) — pattern sama dengan r3: punya unlock tier sendiri.
// Locked <5000 (redirect ke peta), drought 5000-6999 (perpustakaan buka
// tapi masih runtuh), restored di 7000 (purify). Milestone pacing:
// 4000 r1 restore + r3 unlock, 5000 r2 unlock, 6000 r3 restore, 7000 r2
// restore — tiap 1000 count satu milestone.
const R2_UNLOCK_THRESHOLD = 5000;
const R2_RESTORATION_THRESHOLD = 7000;
const R3_UNLOCK_THRESHOLD = 4000;
const R3_RESTORATION_THRESHOLD = 6000;
// r4 (Menara Jam) early-game tier — unlock pertama setelah peta buka,
// kasih payoff cepat ("kota inget waktu lagi"). Restore @ 5000 sinkron
// dengan r2 unlock, milestone "kota fungsional".
const R4_UNLOCK_THRESHOLD = 3000;
const R4_RESTORATION_THRESHOLD = 5000;
// r5 (Panggung Terbuka) mid-game tier — unlock 4500 (antara r3 unlock
// 4000 dan r4 restore 5000), restore 6500 (antara r3 restore 6000 dan
// r2 restore 7000). Halaman penuh (galeri teater Eli) TBD — sementara
// route ke placeholder.
const R5_UNLOCK_THRESHOLD = 4500;
const R5_RESTORATION_THRESHOLD = 6500;

// Every guard below gets its count from useTreeGate: the count cached on
// the last visit opens a room at once, only the live Firebase count can
// lock one, and with nothing cached the room's page downloads while
// Firebase connects. r1 and r3 fetch their restored page early: the count
// only grows, so that is the page a room ends on, and it brings the
// Three.js chunk the drought page shares.
const TamanR1RouteChooser = () => {
  const { count, status } = useTreeGate(MAP_UNLOCK_THRESHOLD, loadTamanLorongPohon);
  const [searchParams] = useSearchParams();
  // Dev-only override: ?restoration=0|1 paksa pilih variant r1.
  // ?unlock=1 buka r1 walau count belum 2000.
  // Gated import.meta.env.DEV — di production param ini diabaikan
  // total (user gak bisa bypass gating dari URL).
  const override = import.meta.env.DEV
    ? searchParams.get('restoration')
    : null;
  const forceUnlock =
    import.meta.env.DEV && searchParams.get('unlock') === '1';
  // Override bypass loading wait — dev preview tetep instant.
  if (override !== null) {
    const n = parseFloat(override);
    const useRestored = !Number.isNaN(n) && n >= 0.5;
    return useRestored ? <TamanLorongPohonPage /> : <TamanLorongPohonGersangPage />;
  }
  if (forceUnlock) {
    return <TamanLorongPohonGersangPage />;
  }
  // Hold rendering sampai ada count (cache kunjungan lalu atau snapshot
  // pertama). Tanpa ini, user dengan count real 4000+ sempet liat drought
  // variant briefly sebelum canonical ke-render (jelek banget visual).
  if (status === 'waiting') return <PageLoader />;
  // r1 share unlock threshold dgn peta (2000) — user harus lewat gerbang
  // dulu sebelum bisa masuk lorong pohon. Sebelum patch ini, /armeniacaTown/r1
  // bisa diakses langsung walau count = 0 (gating hole).
  if (status === 'locked') {
    return <Navigate to="/armeniacaTown" replace />;
  }
  const useRestored = count >= R1_RESTORATION_THRESHOLD;
  return useRestored ? <TamanLorongPohonPage /> : <TamanLorongPohonGersangPage />;
};

const TamanPetaRouteGuard = () => {
  const { status } = useTreeGate(MAP_UNLOCK_THRESHOLD, loadTamanPeta);
  const [searchParams] = useSearchParams();
  // Dev-only override: ?unlock=1 buka peta walau count belum 2000.
  // ?purified=1 implicit force-unlock — kondisi purified (count >=7000)
  // udah pasti lewat map gate, jadi preview-nya gak perlu lagi
  // pasangin ?unlock=1.
  // Gated import.meta.env.DEV — di production param ini diabaikan,
  // gating real RTDB count yang berlaku.
  const forceUnlock =
    import.meta.env.DEV &&
    (searchParams.get('unlock') === '1' ||
      searchParams.get('purified') === '1');
  if (forceUnlock) return <TamanPetaPage />;
  // Hold redirect decision sampai snapshot live — tanpa ini, user
  // dengan count >=2000 di prod akan sempet ke-redirect ke /armeniacaTown
  // dulu sebelum bounce balik (route flicker). Count dari cache cuma
  // boleh membuka peta, gak pernah me-redirect.
  if (status === 'waiting') return <PageLoader />;
  if (status === 'locked') {
    return <Navigate to="/armeniacaTown" replace />;
  }
  return <TamanPetaPage />;
};

// r3 (Telaga Harapan) gating:
//   count < 4000  → r3 belum unlocked. Redirect ke /armeniacaTown/peta.
//   4000-5999     → render drought variant (TamanKolamKataGersang)
//   count >= 6000 → render canonical (TamanKolamKata)
// Dev override ?restoration=0|1 paksa pilih variant (gak bypass unlock —
// route guard pakai R3_UNLOCK_THRESHOLD, terpisah dari restorasi).
// r2 (Perpustakaan) chooser — punya unlock tier (selaras r3):
//   count < 5000 → redirect ke /armeniacaTown/peta (perpustakaan locked)
//   5000-6999    → drought (perpustakaan buka, rak runtuh, sebagian halaman)
//   count >= 7000 → restored (purify — rak berdiri lagi, kupu-kupu, glow)
// Pakai single file dengan prop `restored` (beda dari r1/r3 yang
// chooser-nya swap component file). Dev override ?restoration=0|1
// paksa pilih variant (bypass unlock). ?unlock=1 buka drought variant
// walau count belum 5000.
const TamanR2RouteChooser = () => {
  const { count, status } = useTreeGate(R2_UNLOCK_THRESHOLD, loadTamanArsipIngatan);
  const [searchParams] = useSearchParams();
  const override = import.meta.env.DEV
    ? searchParams.get('restoration')
    : null;
  const forceUnlock =
    import.meta.env.DEV && searchParams.get('unlock') === '1';

  if (override !== null) {
    const n = parseFloat(override);
    const restored = !Number.isNaN(n) && n >= 0.5;
    return <TamanArsipIngatanPage restored={restored} />;
  }
  if (forceUnlock) {
    return <TamanArsipIngatanPage restored={false} />;
  }
  if (status === 'waiting') return <PageLoader />;
  if (status === 'locked') {
    return <Navigate to="/armeniacaTown/peta" replace />;
  }
  const restored = count >= R2_RESTORATION_THRESHOLD;
  return <TamanArsipIngatanPage restored={restored} />;
};

// r4 (Menara Jam) chooser — pola sama r2 (single file dengan prop
// `restored`). Locked <3000 (redirect ke peta), drought 3000-4999 (menara
// mulai jalan tapi separuh), restored di 5000.
const TamanR4RouteChooser = () => {
  const { count, status } = useTreeGate(R4_UNLOCK_THRESHOLD, loadTamanMenaraJam);
  const [searchParams] = useSearchParams();
  const override = import.meta.env.DEV
    ? searchParams.get('restoration')
    : null;
  const forceUnlock =
    import.meta.env.DEV && searchParams.get('unlock') === '1';

  if (override !== null) {
    const n = parseFloat(override);
    const restored = !Number.isNaN(n) && n >= 0.5;
    return <TamanMenaraJamPage restored={restored} />;
  }
  if (forceUnlock) {
    return <TamanMenaraJamPage restored={false} />;
  }
  if (status === 'waiting') return <PageLoader />;
  if (status === 'locked') {
    return <Navigate to="/armeniacaTown/peta" replace />;
  }
  const restored = count >= R4_RESTORATION_THRESHOLD;
  return <TamanMenaraJamPage restored={restored} />;
};

const TamanR5RouteChooser = () => {
  const { count, status } = useTreeGate(R5_UNLOCK_THRESHOLD, loadTamanPanggungSorotan);
  const [searchParams] = useSearchParams();
  const override = import.meta.env.DEV
    ? searchParams.get('restoration')
    : null;
  const forceUnlock =
    import.meta.env.DEV && searchParams.get('unlock') === '1';

  if (override !== null) {
    const n = parseFloat(override);
    const restored = !Number.isNaN(n) && n >= 0.5;
    return <TamanPanggungSorotanPage restored={restored} />;
  }
  if (forceUnlock) {
    return <TamanPanggungSorotanPage restored={false} />;
  }
  if (status === 'waiting') return <PageLoader />;
  if (status === 'locked') {
    return <Navigate to="/armeniacaTown/peta" replace />;
  }
  const restored = count >= R5_RESTORATION_THRESHOLD;
  return <TamanPanggungSorotanPage restored={restored} />;
};

const TamanR3RouteChooser = () => {
  const { count, status } = useTreeGate(R3_UNLOCK_THRESHOLD, loadTamanKolamKata);
  const [searchParams] = useSearchParams();
  const override = import.meta.env.DEV
    ? searchParams.get('restoration')
    : null;
  const forceUnlock =
    import.meta.env.DEV && searchParams.get('unlock') === '1';

  // Override bypass loading wait + bypass unlock guard.
  if (override !== null) {
    const n = parseFloat(override);
    const useRestored = !Number.isNaN(n) && n >= 0.5;
    return useRestored ? <TamanKolamKataPage /> : <TamanKolamKataGersangPage />;
  }
  if (forceUnlock) {
    // Force-unlock tanpa restoration override → drought version
    return <TamanKolamKataGersangPage />;
  }
  if (status === 'waiting') return <PageLoader />;
  if (status === 'locked') {
    return <Navigate to="/armeniacaTown/peta" replace />;
  }
  if (count < R3_RESTORATION_THRESHOLD) {
    return <TamanKolamKataGersangPage />;
  }
  return <TamanKolamKataPage />;
};

function AppShell() {
  const isBirthdayToday = useIsBirthdayToday(SITE_CONFIG.countdown.targetIso);

  // Lenis smooth scroll — wired into GSAP ticker so ScrollTrigger
  // animations stay in sync. Disabled for prefers-reduced-motion.
  // smoothTouch: false keeps native iOS momentum on touch devices.
  const lenisRef = useRef(null);
  // Re-run when the visitor flips "Jeda animasi" so smooth scroll stops
  // (or comes back) right away.
  const motionOff = useMotionOff();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let gsapTicker;
    let cancelled = false;
    (async () => {
      try {
        const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
          import('lenis'),
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        const lenis = new Lenis({ duration: 1.2, smoothTouch: false });
        lenisRef.current = lenis;
        window.__armeLenis = lenis;
        lenis.on('scroll', ScrollTrigger.update);
        gsapTicker = (time) => lenis.raf(time * 1000);
        gsap.ticker.add(gsapTicker);
        gsap.ticker.lagSmoothing(0);
      } catch { /* native scroll continues */ }
    })();
    return () => {
      cancelled = true;
      if (lenisRef.current) { lenisRef.current.destroy(); lenisRef.current = null; window.__armeLenis = null; }
      if (gsapTicker) {
        import('gsap').then(({ gsap }) => gsap.ticker.remove(gsapTicker));
      }
    };
  }, [motionOff]);

  return (
    <>
      <ScrollManager lenisRef={lenisRef} />
      <PageBlossomTransition />
      <PetalBurst />
      <BirthdayCelebration active={isBirthdayToday} />
      <BirthdayMusic />
      <TownMusic />
      <MobileTownLock />
      <div className="min-h-screen bg-[color:var(--retro-bg-primary)] text-[color:var(--retro-text-primary)] antialiased">
        <Navbar />
        <ErrorBoundary compact>
        <Suspense fallback={<PageSkeleton />}>
          <PageEntrance>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/gallery/:year" element={<GalleryPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/happy-helisma-day-26" element={<HappyHelismaDay26Page />} />
            <Route path="/countdown" element={<Navigate to="/happy-helisma-day-26" replace />} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/admin/jadwal" element={<AdminJadwalPage />} />
            <Route path="/mini-games" element={<MiniGamesPage />} />
            <Route path="/momen" element={<MomentsPage />} />
            <Route path="/momen/:slug" element={<MomentsPage />} />
            <Route path="/eli-notes" element={<EliNotesPage />} />
            <Route path="/eli-notes/:slug" element={<EliNotesPage />} />
            <Route path="/rekap-live" element={<LiveRecapsPage />} />
            <Route path="/rekap-live/:id" element={<LiveRecapsPage />} />
            <Route path="/rekap-live/minggu" element={<LiveRecapsPage />} />
            <Route path="/rekap-live/minggu/:week" element={<LiveRecapsPage />} />
            <Route path="/rekap-2026" element={<Rekap2026Page />} />
            <Route path="/cerita" element={<FanStoriesPage />} />
            <Route path="/admin/cerita" element={<AdminStoriesPage />} />
            <Route path="/admin/lentera" element={<AdminLenteraPage />} />
            <Route path="/admin/:key" element={<AdminHubPage />} />
            <Route path="/mini-games/memory" element={<MiniGameMemoryPage />} />
            <Route path="/mini-games/tebak-momen" element={<TebakMomenPage />} />
            <Route path="/mini-games/lemari" element={<LemariPage />} />
            <Route path="/mini-games/irama" element={<IramaPage />} />
            <Route path="/mini-games/top-lagu" element={<TopLaguPage />} />
            <Route path="/mini-games/kapan-ini" element={<KapanIniPage />} />
            <Route path="/mini-games/omikuji" element={<OmikujiPage />} />
            {/* One address per rank, for shared slips' link previews (PAGES omikuji-*). */}
            <Route path="/mini-games/omikuji/daidaikichi" element={<OmikujiPage />} />
            <Route path="/mini-games/omikuji/daikichi" element={<OmikujiPage />} />
            <Route path="/mini-games/omikuji/kichi" element={<OmikujiPage />} />
            <Route path="/mini-games/omikuji/chukichi" element={<OmikujiPage />} />
            <Route path="/mini-games/omikuji/shokichi" element={<OmikujiPage />} />
            <Route path="/mini-games/omikuji/suekichi" element={<OmikujiPage />} />
            <Route path="/mini-games/omikuji/mibun" element={<OmikujiPage />} />
            {/* Short link printed on the Omikuji story card (Stories drop links, so people type it). */}
            <Route path="/omikuji" element={<Navigate to="/mini-games/omikuji" replace />} />
            <Route path="/malam-lentera" element={<MalamLenteraPage />} />
            <Route path="/wishes" element={<WishesPage />} />
            <Route path="/26" element={<Page26 />} />
            <Route path="/byu-music" element={<ByuMusicPage />} />
            {/* Link lama /titipan & /byu redirect ke /byu-music supaya
                gak 404. */}
            <Route
              path="/titipan"
              element={<Navigate to="/byu-music" replace />}
            />
            <Route
              path="/byu"
              element={<Navigate to="/byu-music" replace />}
            />
            <Route path="/galeri-kebaikan" element={<GaleriKebaikanPage />} />
            <Route path="/harmoni-kebaikan" element={<HarmoniKebaikanPage />} />
            <Route path="/armepack" element={<PetikanPage />} />
            {/* Backward-compat redirect — old /petikan URLs (shared
                links, bookmarks) redirect ke /armepack baru. */}
            <Route
              path="/petikan"
              element={<Navigate to="/armepack" replace />}
            />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/news/:slug" element={<NewsPage />} />
            <Route path="/photostrip" element={<PhotostripPage />} />
            <Route path="/photostrip/bareng" element={<PhotostripBarengPage />} />
            <Route path="/vivo" element={<VivoPage />} />
            <Route path="/denyut" element={<DenyutPage />} />
            <Route path="/armeniacaTown" element={<TamanPage />} />
            <Route path="/armeniacaTown/peta" element={<TamanPetaRouteGuard />} />
            <Route path="/armeniacaTown/r1" element={<TamanR1RouteChooser />} />
            <Route path="/armeniacaTown/r2" element={<TamanR2RouteChooser />} />
            <Route path="/armeniacaTown/r3" element={<TamanR3RouteChooser />} />
            <Route path="/armeniacaTown/r4" element={<TamanR4RouteChooser />} />
            <Route path="/armeniacaTown/r5" element={<TamanR5RouteChooser />} />
            <Route path="/armeniacaTown/r6" element={<TamanAulaPage />} />
            {/* Backward-compat: rute /taman/* dari era sebelum rebrand
                ke /armeniacaTown. Link lama tetep valid. */}
            <Route
              path="/taman"
              element={<Navigate to="/armeniacaTown" replace />}
            />
            <Route
              path="/taman/peta"
              element={<Navigate to="/armeniacaTown/peta" replace />}
            />
            <Route
              path="/taman/r1"
              element={<Navigate to="/armeniacaTown/r1" replace />}
            />
            <Route
              path="/taman/r2"
              element={<Navigate to="/armeniacaTown/r2" replace />}
            />
            <Route
              path="/taman/r3"
              element={<Navigate to="/armeniacaTown/r3" replace />}
            />
            <Route
              path="/taman/r4"
              element={<Navigate to="/armeniacaTown/r4" replace />}
            />
            <Route
              path="/taman/r5"
              element={<Navigate to="/armeniacaTown/r5" replace />}
            />
            <Route
              path="/taman/r6"
              element={<Navigate to="/armeniacaTown/r6" replace />}
            />
            {/* Backward-compat: rute /museum/* dari era sebelum rebrand
                Museum → Taman → ArmeniacaTown */}
            <Route path="/museum" element={<Navigate to="/armeniacaTown" replace />} />
            <Route
              path="/museum/denah"
              element={<Navigate to="/armeniacaTown/peta" replace />}
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </PageEntrance>
        </Suspense>
        </ErrorBoundary>
        <SiteFooter />
      </div>
      <Suspense fallback={null}>
        <ArmeChatWidget />
      </Suspense>
      <MotionToggle />
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <BrowserRouter>
          <ThemeProvider>
            <GalleryProvider>
              <LightboxProvider>
                <AppShell />
              </LightboxProvider>
            </GalleryProvider>
          </ThemeProvider>
        </BrowserRouter>
      </HelmetProvider>
    </ErrorBoundary>
  );
}

export default App;
