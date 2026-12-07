/**
 * ArmeniacaTown — Petak R4: Menara Jam (page shell).
 *
 * Outdoor 3D scene dgn TWIN yagura (Japanese castle watchtower) + Honden
 * (shrine main hall) di tengah. Tema match peta yang Japanese garden
 * (tsukubai, jizo, torii, koi, omikuji, bamboo). Tiap yagura: ishigaki
 * sloped masonry base → wood+plaster shikkui shaft → mid eaves irimoya
 * roof → clock chamber (2 shoji dial stacked front+back: Countdown
 * Seitansai atas, Orloj calendar wheel bawah) + kōshi-mado lattice
 * window (sisi) → top irimoya roof → sōrin finial (9 rings + hōju jewel).
 * Honden: wooden raised hall di stone base, kara-hafu cusped gable
 * doorway, kōshi lattice walls, curved irimoya roof + chigi forked
 * finials + katsuogi cylindrical ridge logs. Bonshō bell, shumoku
 * striker rod (replaces gothic bell + pendulum). Spec di memory note
 * project_armeniacaTown_r4_menarajam.md.
 *
 * Halaman ini sengaja tipis — orchestrator aja. Logic + 3D + HTML
 * overlays di-split ke src/components/taman/r4/:
 *
 *   - constants.js   — TOWER (yagura) + HALL (honden) dimensi
 *   - utils.js       — hooks + helpers (WIB time, schedule fetch,
 *                      almanak derivation, bell audio, anniversary match)
 *   - ClockTower.jsx — yagura: ishigaki base, shaft, mid eaves, clock
 *                      chamber w/ CountdownDial + OrlojCalendarDial
 *                      (front+back) + KoshiMado lattice (sisi), top
 *                      irimoya roof, sōrin finial, bonshō bell, shumoku.
 *                      + AnniversaryGlow.
 *   - Buildings.jsx  — Honden (shrine hall) + TwinTowerComplex composite
 *   - Environment.jsx — SkyBackdrop, SceneLights, Plaza karesansui
 *   - Overlays.jsx   — Header (w/ BellToggle), TimePill, AlmanakCard,
 *                      CountdownChip
 *
 * State: prop `restored` dari TamanR4RouteChooser di App.jsx.
 *   locked (count < 3000) ditangani di chooser (redirect ke peta).
 *   drought (3000-4999) → muted dial palette, no bell, no almanak panel
 *   restored (≥ 5000)   → full glow + bell + almanak + anniversary glow
 *
 * Revamp kit (Des 2026), keadaan pulih saja: pengunjung berdiri di sandō
 * setinggi mata saat senja di depan menara Blender yang sama dengan di
 * Peta, bukan lagi kamera orbit. Halaman kerikil yang digaru, torii,
 * lentera batu, tsukubai, aprikot berbunga, bambu; seluruh halaman bisa
 * dijelajahi (WASD, joystick di ponsel). Dial depan kiri = hitung mundur
 * ulang tahun Eli, depan kanan = kalender Eli (klik = kartu penjelasan);
 * lonceng bisa diklik. Scene ada di components/taman/menara/.
 * Keadaan kering tetap memakai scene lama di bawah (TamanMenaraJamLama).
 */

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stats } from '@react-three/drei';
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
import { useIsMobile } from '../components/taman/r4/utils';
import {
  SkyBackdrop,
  SceneLights,
  Plaza,
} from '../components/taman/r4/Environment';
import { TwinTowerComplex } from '../components/taman/r4/Buildings';
import { R4LifeElements } from '../components/taman/r4/LifeElements';
import MenaraLandscape from '../components/taman/r4/Landscape';
import {
  Header,
  TimePill,
  AlmanakCard,
  CountdownChip,
} from '../components/taman/r4/Overlays';
import '../components/taman/look/townShaders';
import '../components/taman/kit/register';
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

const Scene = ({ restored, isMobile }) => (
  <>
    <SkyBackdrop restored={restored} />
    <SceneLights restored={restored} />
    <Plaza restored={restored} />
    {/* Revamp: langit senja + padang & bukit di sekeliling plaza (pulih). */}
    {restored && <MenaraLandscape isMobile={isMobile} />}
    <TwinTowerComplex restored={restored} />
    <R4LifeElements restored={restored} isMobile={isMobile} />
    {/* Camera + controls — twin tower + balai composition lebih lebar
        di X. Target Y di mid-dial menara (~6.8). minDistance dinaikin
        biar full composition kebingkai, bukan cuma satu menara. */}
    <OrbitControls
      target={[0, 6.0, 0]}
      enablePan={false}
      enableZoom
      minDistance={9}
      maxDistance={isMobile ? 24 : 20}
      minPolarAngle={Math.PI / 4}
      maxPolarAngle={Math.PI / 2.05}
      enableDamping
    />
  </>
);

const SceneFallback = () => (
  <div className="absolute inset-0 grid place-items-center bg-black text-white/50 text-sm">
    Memuat menara jam...
  </div>
);

// Keadaan kering (3.000–4.999): scene orbit lama, tidak diubah revamp.
const TamanMenaraJamLama = ({ restored = false }) => {
  const isMobile = useIsMobile();
  return (
    <>
      <Seo
        {...PAGES.townR4}
        title={`${PAGES.townR4.title}${restored ? ' (Pulih)' : ''}`}
      />
      <RotateRecommendation />
      <TownPageFade />
      <MenaraJamMusic />
      <div className="relative w-full h-[100dvh] bg-[#1a1018] overflow-hidden select-none">
        <Suspense fallback={<SceneFallback />}>
          <Canvas
            camera={{ fov: 44, position: [7, 4.5, 13] }}
            dpr={isMobile ? [1, 1] : [1, 2]}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
            }}
            shadows={isMobile ? false : 'percentage'}
            onCreated={({ gl }) => {
              gl.toneMappingExposure = 1.4;
            }}
          >
            {/* Revamp: bayangan lembut otomatis (desktop). */}
            {!isMobile && <RoomShadows intensity={0.65} />}
            <Scene restored={restored} isMobile={isMobile} />
            {!isMobile && (
              <EffectComposer multisampling={4}>
                {/* Revamp: AO kontak supaya benda menapak. */}
                <N8AO halfRes aoRadius={1.2} distanceFalloff={1} intensity={1.6} color="#1e1218" />
                <Bloom
                  intensity={0.5}
                  luminanceThreshold={0.78}
                  luminanceSmoothing={0.4}
                  mipmapBlur
                />
                <Vignette eskil={false} offset={0.3} darkness={0.75} />
                <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
              </EffectComposer>
            )}
            {import.meta.env.DEV && <Stats />}
          </Canvas>
        </Suspense>
        <Header restored={restored} />
        {restored ? <AlmanakCard /> : <CountdownChip />}
        <TimePill restored={restored} />
        <PetakQuickNav currentId="r4" />
      </div>
    </>
  );
};

// Keadaan pulih: ruangan revamp kit.
const TamanMenaraJamPulih = () => {
  const isMobile = useIsMobile();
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
            dpr={isMobile ? [1, 1] : [1, 2]}
            gl={{
              antialias: false,
              powerPreference: 'high-performance',
            }}
            shadows={isMobile ? false : 'percentage'}
          >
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
              restored
              compact={isMobile}
              positionClass={isMobile ? 'top-[7.5rem]' : 'top-[9.5rem] !left-auto right-6 !translate-x-0'}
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

const TamanMenaraJamPage = ({ restored = false }) =>
  restored ? <TamanMenaraJamPulih /> : <TamanMenaraJamLama restored={false} />;

export default TamanMenaraJamPage;
