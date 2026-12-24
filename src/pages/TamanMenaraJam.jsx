/**
 * ArmeniacaTown — Petak R4: Menara Jam (page shell).
 *
 * Revamp kit (Des 2026): pengunjung berdiri di sandō
 * setinggi mata saat senja di depan menara Blender yang sama dengan di
 * Peta, bukan lagi kamera orbit. Halaman kerikil yang digaru, torii,
 * lentera batu, tsukubai, aprikot berbunga, bambu; seluruh halaman bisa
 * dijelajahi (WASD, joystick di ponsel). Dial depan kiri = hitung mundur
 * ulang tahun Eli, depan kanan = kalender Eli (klik = kartu penjelasan);
 * lonceng bisa diklik. Scene ada di components/taman/menara/.
 * Jam, almanak dan lonceng dari components/taman/r4/ (Overlays, utils);
 * menara kode di sana (Buildings, ClockTower) = cadangan kalau GLB gagal.
 */

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stats } from '@react-three/drei';
import {
  Bloom,
  EffectComposer,
  N8AO,
  Noise,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import RotateRecommendation from '../components/ui/RotateRecommendation';
import TownPageFade from '../components/taman/TownPageFade';
import PetakQuickNav from '../components/taman/PetakQuickNav';
import MenaraJamMusic from '../components/taman/r4/MenaraJamMusic';
import { useIsTouchDevice } from '../components/taman/r4/utils';
import {
  TimePill,
  AlmanakCard,
} from '../components/taman/r4/Overlays';
import '../components/taman/look/townShaders';
import '../components/taman/kit/register';
import RacikDulu from '../components/taman/kit/RacikDulu';
import RoomShadows from '../components/taman/kit/RoomShadows';
import AmbientAudio from '../components/taman/AmbientAudio';
import useRoomScrollLock from '../components/taman/useRoomScrollLock';
import { MobileFPVControls } from '../components/taman/r1/ui';
import MenaraScene from '../components/taman/menara/MenaraScene';
import { EYE, STAND, standY } from '../components/taman/menara/layout';
import {
  DialCard,
  MENARA_INTRO_STORAGE_KEY,
  MenaraFooter,
  MenaraHeader,
  MenaraIntroTitle,
  SceneFallback as MenaraFallback,
} from '../components/taman/menara/ui';

const TamanMenaraJamPage = () => {
  const isMobile = useIsTouchDevice();
  // Roda dipakai untuk melihat sekeliling: halaman tidak ikut tergulir.
  const rootRef = useRef(null);
  useRoomScrollLock(rootRef);
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  // 'fpv' = mode jalan ponsel (joystick); desktop selalu bisa WASD.
  const [viewMode, setViewMode] = useState('look');
  const joystickRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0 });
  // Pembuka kunjungan pertama, diingat lewat localStorage.
  const [introActive, setIntroActive] = useState(() => {
    try {
      return localStorage.getItem(MENARA_INTRO_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const handleIntroComplete = useCallback(() => {
    setIntroActive(false);
    try {
      localStorage.setItem(MENARA_INTRO_STORAGE_KEY, '1');
    } catch {
      /* storage diblokir */
    }
  }, []);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  const handleHover = useCallback((id) => setHovered(id), []);
  const handleOut = useCallback((id) => setHovered((c) => (c === id ? null : c)), []);
  // Lonceng langsung berbunyi di scene; dial depan membuka kartu.
  const handleSelect = useCallback((id) => {
    if (id === 'bell') return;
    setSelected(id);
    setHovered(null);
  }, []);
  const handleClose = useCallback(() => setSelected(null), []);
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
  const walking = isMobile && viewMode === 'fpv';

  return (
    <>
      <Seo {...PAGES.townR4} title={`${PAGES.townR4.title} (Pulih)`} />
      <MenaraJamMusic />
      <div ref={rootRef} className="relative w-full h-[100dvh] bg-[#2a1c1c] overflow-hidden select-none">
        <Suspense fallback={<MenaraFallback />}>
          <Canvas
            camera={{ fov: 57, near: 0.05, far: 420, position: [STAND.x, standY(STAND.x, STAND.z) + EYE, STAND.z] }}
            dpr={isMobile ? [1, 1.5] : [1, 2]}
            gl={{
              antialias: false,
              powerPreference: 'high-performance',
            }}
            shadows={isMobile ? false : 'percentage'}
          >
            <RacikDulu teks="Memuat menara jam..." kelas="bg-[#2a1c1c]" />
            {/* Bayangan matahari senja (desktop), kamera bayangan dipaskan otomatis. */}
            {!isMobile && <RoomShadows intensity={0.62} minCasterSize={0.12} />}
            <MenaraScene
              isMobile={isMobile}
              introActive={introActive}
              viewMode={viewMode}
              paused={selected !== null}
              joystickRef={joystickRef}
              lookRef={lookRef}
              hovered={hovered}
              onIntroComplete={handleIntroComplete}
              onHover={handleHover}
              onOut={handleOut}
              onSelect={handleSelect}
            />
            <EffectComposer multisampling={4}>
              {/* AO kontak supaya menara, lentera, batu dan pohon menapak. */}
              {!isMobile && <N8AO halfRes aoRadius={1.0} distanceFalloff={1} intensity={1.4} color="#1e1214" />}
              {/* Bloom cuma untuk yang benar-benar terang: matahari, lentera, dial. */}
              <Bloom intensity={0.45} luminanceThreshold={0.9} luminanceSmoothing={0.25} mipmapBlur />
              <ToneMapping mode={ToneMappingMode.AGX} />
              <Vignette eskil={false} offset={0.32} darkness={0.42} />
              <Noise premultiply opacity={0.12} />
            </EffectComposer>
            {import.meta.env.DEV && <Stats />}
          </Canvas>
        </Suspense>

        <MenaraHeader />
        <MenaraIntroTitle visible={introActive} />
        {!introActive && !walking && (
          <>
            {/* Jam WIB di bawah header kanan, almanak tepat di bawahnya: sisi kiri
                bawah dibiarkan kosong karena di sana bangku + payung (warga). */}
            <TimePill
              compact={isMobile}
              positionClass={isMobile ? 'top-[7.5rem] landscape:top-[9.25rem]' : 'top-[9.5rem] !left-auto right-6 !translate-x-0'}
            />
            {!isMobile && <AlmanakCard positionClass="top-[15rem] right-6" />}
          </>
        )}
        {!walking && <MenaraFooter hovered={hovered} isMobile={isMobile} />}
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
        {walking && <MobileFPVControls joystickRef={joystickRef} lookRef={lookRef} raised />}
        <DialCard id={selected} onClose={handleClose} />
        <AmbientAudio position="top-right" />
        <RotateRecommendation />
        <TownPageFade />
        <PetakQuickNav currentId="r4" />
        {/* Lewati pembuka: langsung berdiri di sandō. */}
        {introActive && (
          <button
            type="button"
            onClick={handleIntroComplete}
            className={`pointer-events-auto absolute ${isMobile ? 'right-4' : 'right-20'} z-30 px-4 py-2 rounded-full border border-white/30 bg-black/35 backdrop-blur-sm text-white/85 text-[11px] uppercase tracking-[0.2em] hover:bg-white/15 transition`}
            style={{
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

export default TamanMenaraJamPage;
