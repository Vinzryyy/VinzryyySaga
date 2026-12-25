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
// cuma bikin halaman bisa digulir, jadi disembunyikan di sana. Wrapped juga
// menutup satu layar penuh.
function SiteFooter() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/armeniacaTown') || ['/mini-games/lemari', '/mini-games/hp-gyaru', '/wrapped-2026'].includes(pathname)) return null;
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
import { SITE_CONFIG } from './config/siteConfig';

const HomePage = lazy(() => import('./pages/Home'));
const AdminJadwalPage = lazy(() => import('./pages/AdminJadwal'));
const MiniGameMemoryPage = lazy(() => import('./pages/MiniGameMemory'));
const MiniGamesPage = lazy(() => import('./pages/MiniGames'));
const TebakMomenPage = lazy(() => import('./pages/TebakMomen'));
const LemariPage = lazy(() => import('./pages/Lemari'));
const HpGyaruPage = lazy(() => import('./pages/HpGyaru'));
const IramaPage = lazy(() => import('./pages/Irama'));
const TopLaguPage = lazy(() => import('./pages/TopLagu'));
const KapanIniPage = lazy(() => import('./pages/KapanIni'));
const OmikujiPage = lazy(() => import('./pages/Omikuji'));
const Omikuji2027Page = lazy(() => import('./pages/Omikuji2027'));
const MalamLenteraPage = lazy(() => import('./pages/MalamLentera'));
const MomentsPage = lazy(() => import('./pages/Moments'));
const EliNotesPage = lazy(() => import('./pages/EliNotes'));
const LiveRecapsPage = lazy(() => import('./pages/LiveRecaps'));
const Rekap2026Page = lazy(() => import('./pages/Rekap2026'));
const Wrapped2026Page = lazy(() => import('./pages/Wrapped2026'));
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
// The town's rooms. They used to open one by one, and be shown ruined, by
// the watering count; it passed the last threshold (7.000) long ago and only
// grows, so every room is open and restored. The dry versions are in git
// history (before 22 Dec 2026).
const TamanPetaPage = lazy(() => import('./pages/TamanPeta'));
const TamanLorongPohonPage = lazy(() => import('./pages/TamanLorongPohon')); // r1
const TamanArsipIngatanPage = lazy(() => import('./pages/TamanArsipIngatan')); // r2, perpustakaan
const TamanKolamKataPage = lazy(() => import('./pages/TamanKolamKata')); // r3
const TamanMenaraJamPage = lazy(() => import('./pages/TamanMenaraJam')); // r4
const TamanSanggarPage = lazy(() => import('./pages/TamanSanggar')); // dalam Sanggar Tari, Pulau Bandung
const TamanRumahNenekPage = lazy(() => import('./pages/TamanRumahNenek')); // Rumah Nenek, cerita Tas Pos
const TamanRumahTetanggaPage = lazy(() => import('./pages/TamanRumahTetangga')); // Rumah Dua Tetangga, cerita Tas Pos
const TamanDapurSelaiPage = lazy(() => import('./pages/TamanDapurSelai')); // Dapur Selai, cerita Tas Pos
const TamanBengkelLenteraPage = lazy(() => import('./pages/TamanBengkelLentera')); // Bengkel Lentera, cerita Tas Pos
const TamanTeaterPage = lazy(() => import('./pages/TamanTeater')); // dalam Gedung Teater, Pulau Tunas
// r5 — anfiteater, arsip donasi (Sorotan Kebaikan, data/galeriKebaikan.js).
const TamanPanggungSorotanPage = lazy(() => import('./pages/TamanPanggungSorotan'));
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
            <Route path="/wrapped-2026" element={<Wrapped2026Page />} />
            <Route path="/cerita" element={<FanStoriesPage />} />
            <Route path="/admin/cerita" element={<AdminStoriesPage />} />
            <Route path="/admin/lentera" element={<AdminLenteraPage />} />
            <Route path="/admin/:key" element={<AdminHubPage />} />
            <Route path="/mini-games/memory" element={<MiniGameMemoryPage />} />
            <Route path="/mini-games/tebak-momen" element={<TebakMomenPage />} />
            <Route path="/mini-games/lemari" element={<LemariPage />} />
            <Route path="/mini-games/hp-gyaru" element={<HpGyaruPage />} />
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
            {/* One paper for the whole year, and the short link on its story card. */}
            <Route path="/mini-games/omikuji/2027" element={<Omikuji2027Page />} />
            <Route path="/2027" element={<Navigate to="/mini-games/omikuji/2027" replace />} />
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
            {/* The way into the town fetches three.js. With a Suspense of its own the
                curtain and the town's gate answer the press at once; without it the
                old page would just stand there until that download is in. */}
            <Route path="/armeniacaTown" element={<Suspense fallback={<PageSkeleton />}><TamanPage /></Suspense>} />
            <Route path="/armeniacaTown/peta" element={<TamanPetaPage />} />
            <Route path="/armeniacaTown/r1" element={<TamanLorongPohonPage />} />
            <Route path="/armeniacaTown/r2" element={<TamanArsipIngatanPage />} />
            <Route path="/armeniacaTown/r3" element={<TamanKolamKataPage />} />
            <Route path="/armeniacaTown/r4" element={<TamanMenaraJamPage />} />
            <Route path="/armeniacaTown/sanggar" element={<TamanSanggarPage />} />
            <Route path="/armeniacaTown/rumah-nenek" element={<TamanRumahNenekPage />} />
            <Route path="/armeniacaTown/rumah-tetangga" element={<TamanRumahTetanggaPage />} />
            <Route path="/armeniacaTown/dapur-selai" element={<TamanDapurSelaiPage />} />
            <Route path="/armeniacaTown/bengkel-lentera" element={<TamanBengkelLenteraPage />} />
            <Route path="/armeniacaTown/teater" element={<TamanTeaterPage />} />
            <Route path="/armeniacaTown/r5" element={<TamanPanggungSorotanPage />} />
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
