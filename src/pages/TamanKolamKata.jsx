/**
 * Taman Kebaikan — Petak R3: Telaga Harapan.
 *
 * Tiap teratai mekar di telaga = 1 harapan dari fans (sumber:
 * SITE_CONFIG.wishes.seeds + kiriman live Firebase lewat
 * subscribeToWishes). Harapan terbaru jadi teratai besar "Wish utama"
 * tepat di depan dermaga; sisanya mekar di sekelilingnya.
 *
 * Revamp kit (Des 2026): pengunjung berjalan dari jalan setapak ke ujung
 * dermaga dan berdiri setinggi mata saat matahari sore rendah, bukan
 * lagi kamera orbit dari udara di atas sungai persegi. Air memantulkan
 * langit, dedalu dan jembatan merah; lentera kertas hanyut dari bawah
 * jembatan; seluruh tepi bisa dijelajahi (WASD, joystick di ponsel).
 * Scene ada di components/taman/telaga/.
 *
 * Arahkan kursor ke teratai = bunga terangkat dan berpendar; klik =
 * kartu harapan (nama Fraunces italic + handle + pesan + tanggal).
 */

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stats } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import AmbientAudio from '../components/taman/AmbientAudio';
import TownPageFade from '../components/taman/TownPageFade';
import PetakQuickNav from '../components/taman/PetakQuickNav';
import useRoomScrollLock from '../components/taman/useRoomScrollLock';
import RotateRecommendation from '../components/ui/RotateRecommendation';
import { useIsTouchDevice } from '../components/taman/r3/utils';
import { MobileFPVControls } from '../components/taman/r1/ui';
import { SITE_CONFIG } from '../config/siteConfig';
import { subscribeToWishes } from '../lib/wishesDb';
import '../components/taman/look/townShaders';
import RacikDulu from '../components/taman/kit/RacikDulu';
import RoomShadows from '../components/taman/kit/RoomShadows';
import TelagaScene from '../components/taman/telaga/TelagaScene';
import { DOCK, EYE, STAND } from '../components/taman/telaga/layout';
import { TELAGA_INTRO_STORAGE_KEY, buildPads, buildWishList } from '../components/taman/telaga/wishes';
import { SceneFallback, TelagaFooter, TelagaHeader, TelagaIntroTitle, WishOverlay } from '../components/taman/telaga/ui';

const SEEDS = SITE_CONFIG.wishes?.seeds || [];

const TamanKolamKataPage = () => {
  const isMobile = useIsTouchDevice();
  // Roda dipakai untuk zoom: halaman tidak ikut tergulir ke footer situs.
  const rootRef = useRef(null);
  useRoomScrollLock(rootRef);
  const [hoveredPadId, setHoveredPadId] = useState(null);
  const [selectedPad, setSelectedPad] = useState(null);
  const [firebaseWishes, setFirebaseWishes] = useState([]);
  // 'fpv' = mode jalan ponsel (joystick); desktop selalu bisa WASD.
  const [viewMode, setViewMode] = useState('look');
  const joystickRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0 });
  // Pembuka kunjungan pertama, diingat lewat localStorage.
  const [introActive, setIntroActive] = useState(() => {
    try {
      return localStorage.getItem(TELAGA_INTRO_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const handleIntroComplete = useCallback(() => {
    setIntroActive(false);
    try {
      localStorage.setItem(TELAGA_INTRO_STORAGE_KEY, '1');
    } catch {
      /* storage diblokir */
    }
  }, []);

  // Kiriman live dari Firebase. Bila Firebase belum dikonfigurasi,
  // callback dipanggil dengan [] dan cukup memakai seeds.
  useEffect(() => {
    const unsub = subscribeToWishes((live) => {
      setFirebaseWishes(live);
    });
    return unsub;
  }, []);

  const pads = useMemo(() => buildPads(buildWishList(firebaseWishes, SEEDS)), [firebaseWishes]);

  useEffect(() => {
    document.body.style.cursor = hoveredPadId ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredPadId]);

  const handlePadHover = useCallback((id) => setHoveredPadId(id), []);
  const handlePadOut = useCallback((id) => setHoveredPadId((c) => (c === id ? null : c)), []);
  const handlePadClick = useCallback((pad) => {
    setSelectedPad(pad);
    setHoveredPadId(null);
  }, []);
  const handleClose = useCallback(() => setSelectedPad(null), []);
  const toggleWalk = () => {
    setViewMode((m) => {
      const next = m === 'fpv' ? 'look' : 'fpv';
      if (next === 'fpv') {
        joystickRef.current.x = 0;
        joystickRef.current.y = 0;
        lookRef.current.yaw = 0;
        lookRef.current.pitch = 0;
      }
      return next;
    });
  };

  return (
    <>
      <Seo {...PAGES.townR3} />
      <div ref={rootRef} className="relative w-full h-[100dvh] bg-[#2a1f18] overflow-hidden select-none">
        <Suspense fallback={<SceneFallback />}>
          <Canvas
            camera={{ fov: 57, near: 0.05, far: 420, position: [STAND.x, DOCK.deckY + EYE, STAND.z] }}
            dpr={isMobile ? [1, 1.5] : [1, 2]}
            gl={{
              antialias: false,
              powerPreference: 'high-performance',
            }}
            shadows={isMobile ? false : 'percentage'}
          >
            <RacikDulu teks="Memuat telaga harapan..." kelas="bg-[#2a1f18]" />
            {/* Bayangan matahari sore (desktop), kamera bayangan dipaskan otomatis. */}
            {!isMobile && <RoomShadows intensity={0.62} minCasterSize={0.12} />}
            <TelagaScene
              pads={pads}
              hoveredPadId={hoveredPadId}
              isMobile={isMobile}
              hideLabels={Boolean(selectedPad)}
              introActive={introActive}
              viewMode={viewMode}
              paused={selectedPad !== null}
              joystickRef={joystickRef}
              lookRef={lookRef}
              onIntroComplete={handleIntroComplete}
              onPadHover={handlePadHover}
              onPadOut={handlePadOut}
              onPadClick={handlePadClick}
            />
            <EffectComposer multisampling={4}>
              {/* AO kontak supaya dermaga, batu, pohon dan teratai menapak. */}
              {!isMobile && <N8AO halfRes aoRadius={1.0} distanceFalloff={1} intensity={1.4} color="#1d140c" />}
              {/* Bloom cuma untuk yang benar-benar terang: matahari, kilau air, lentera. */}
              <Bloom intensity={0.45} luminanceThreshold={0.9} luminanceSmoothing={0.25} mipmapBlur />
              <ToneMapping mode={ToneMappingMode.AGX} />
              <Vignette eskil={false} offset={0.32} darkness={0.42} />
              <Noise premultiply opacity={0.12} />
            </EffectComposer>
            {import.meta.env.DEV && <Stats />}
          </Canvas>
        </Suspense>

        <TelagaHeader />
        <TelagaIntroTitle visible={introActive} />
        {!(isMobile && viewMode === 'fpv') && (
          <TelagaFooter hoveredPadId={hoveredPadId} totalPads={pads.length} isMobile={isMobile} />
        )}
        {/* Ponsel: tombol jalan-jalan menyalakan joystick (WASD di desktop). */}
        {isMobile && !introActive && (
          <button
            type="button"
            onClick={toggleWalk}
            className="pointer-events-auto absolute right-4 z-30 px-3 py-2 rounded-full border border-white/25 bg-black/30 backdrop-blur-sm text-white/85 text-[10px] uppercase tracking-[0.2em] hover:bg-white/10 hover:border-white/40 transition"
            style={{ bottom: 'max(5rem, calc(env(safe-area-inset-bottom, 0px) + 4.25rem))' }}
          >
            {viewMode === 'fpv' ? 'Selesai jalan' : 'Jalan-jalan'}
          </button>
        )}
        {viewMode === 'fpv' && isMobile && <MobileFPVControls joystickRef={joystickRef} lookRef={lookRef} raised />}
        <WishOverlay pad={selectedPad} onClose={handleClose} />
        <AmbientAudio position="top-right" />
        <RotateRecommendation />
        <TownPageFade />
        <PetakQuickNav currentId="r3" />
        {/* Lewati pembuka: langsung berdiri di ujung dermaga. */}
        {introActive && (
          <button
            type="button"
            onClick={handleIntroComplete}
            className={`pointer-events-auto absolute ${isMobile ? 'right-4' : 'right-20'} z-30 px-4 py-2 rounded-full border border-white/30 bg-black/35 backdrop-blur-sm text-white/85 text-[11px] uppercase tracking-[0.2em] hover:bg-white/15 transition`}
            style={{
              // Di kiri tombol Arme (desktop); ponsel di atas Arme dan PetakQuickNav.
              bottom: isMobile ? 'max(5rem, calc(env(safe-area-inset-bottom, 0px) + 4.25rem))' : 'max(1.5rem, env(safe-area-inset-bottom, 1.5rem))',
            }}
            aria-label="Lewati intro animation"
          >
            Lewati intro
          </button>
        )}
      </div>
    </>
  );
};

export default TamanKolamKataPage;
