/**
 * Taman Kebaikan — Petak R1: Konstelasi Perjalanan (Lorong Pohon).
 *
 * Milestone karier Eli (ELI_TIMELINE di src/data/eliProfile.js) menjadi
 * bintang di langit malam, dikelompokkan ke 7 rasi per era (ERA_DEFS):
 * Trainee → Theater → Senbatsu → New Era → Mature → Variety → JKT48
 * Fight. Bintang satu era dihubungkan garis tipis.
 *
 * Revamp kit (Des 2026): pengunjung berdiri setinggi mata di jalan
 * setapak, bukan lagi kamera orbit dari udara. Masuk lewat terowongan
 * pohon berlentera, keluar ke padang terbuka di bawah langit (rasi,
 * bulan, Bima Sakti ikut kamera jadi terasa jauh), lalu terowongan kedua
 * menuju monumen dan pohon tua tempat pulang ke Peta. Scene ada di
 * components/taman/lorong/; UI DOM (kartu milestone, panduan era,
 * header/footer, joystick ponsel) tetap dari components/taman/r1/ui.
 */

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import AmbientAudio from '../components/taman/AmbientAudio';
import TownPageFade from '../components/taman/TownPageFade';
import PetakQuickNav from '../components/taman/PetakQuickNav';
import useRoomScrollLock from '../components/taman/useRoomScrollLock';
import RotateRecommendation from '../components/ui/RotateRecommendation';
import { useIsTouchDevice } from '../components/taman/r3/utils';
import { ELI_TIMELINE } from '../data/eliProfile';

import { playChimeTone } from '../components/taman/r1/utils';
import { ERA_LOOKUP, starColorForMilestone } from '../components/taman/r1/era';
import {
  SceneFallback,
  LorongHeader,
  IntroTitle,
  MobileFPVControls,
  EraGuide,
  LorongFooter,
  MilestoneOverlay,
  MonumentMomentOverlay,
  ClockSync,
  INTRO_STORAGE_KEY,
} from '../components/taman/r1/ui';
import {
  isPerfEnabled,
  PerfSampler,
  PerfHUD,
} from '../components/taman/r1/perf';
import '../components/taman/look/townShaders';
import RacikDulu from '../components/taman/kit/RacikDulu';
import RoomShadows from '../components/taman/kit/RoomShadows';
import LorongScene from '../components/taman/lorong/LorongScene';
import { STAND } from '../components/taman/lorong/layout';

const TamanLorongPohonPage = () => {
  const navigate = useNavigate();
  const isMobile = useIsTouchDevice();
  // Perf profiling — enable via ?perf=1 URL param. Stats panel +
  // FPS HUD + console warning saat sustained slow. Eval sekali on
  // mount, gak react ke URL change.
  const perfEnabled = useMemo(() => isPerfEnabled(), []);
  const perfFpsRef = useRef(0);
  // Roda dipakai untuk zoom: halaman tidak ikut tergulir ke footer situs.
  const rootRef = useRef(null);
  useRoomScrollLock(rootRef);
  const [hoveredTreeId, setHoveredTreeId] = useState(null);
  const [selectedTree, setSelectedTree] = useState(null);
  // Signature events:
  //   - 'recent' = click tree[0] (era recent) → lentera sync flicker +
  //     distant figure glow amber (past acknowledges present)
  //   - 'old' = click tree[last] (era debut) → highlight stars sync
  //     pulse + owls eye blink + distant figure halo (present
  //     acknowledges past)
  const [signatureEvent, setSignatureEvent] = useState(null);
  const clockRef = useRef(0);
  // View mode: 'orbit' = elevated 3/4 default, 'fpv' = first-person walk.
  // Mobile sembunyi-in toggle (PointerLockControls nggak support touch).
  const [viewMode, setViewMode] = useState('orbit');
  // Transitioning flag — set true saat toggle, controls dihapus, camera
  // lerp via CameraSync, set false setelah ~1.2s (transition done).
  const [transitioning, setTransitioning] = useState(false);
  // Mobile FPV refs — joystick (left thumb movement) + look (right
  // swipe rotation). Updated dari MobileFPVControls (DOM), read di
  // MobileFPVMovement (Canvas). Reset saat exit FPV.
  const joystickRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0 });
  // Interaction state untuk prop ke bench/swing/chime:
  //   - benchActive (state) — show Html overlay 5s saat bench clicked
  //   - swingActiveRef / chimeActiveRef — clock time of last click,
  //     dibaca by useFrame untuk decay-based animation boost. Pakai
  //     ref biar gak trigger rerender setiap click.
  const [benchActive, setBenchActive] = useState(false);
  const swingActiveRef = useRef(-Infinity);
  const chimeActiveRef = useRef(-Infinity);
  const handleBenchClick = () => {
    setBenchActive(true);
    setTimeout(() => setBenchActive(false), 5500);
  };
  const handleSwingClick = () => {
    swingActiveRef.current = clockRef.current;
  };
  const handleChimeClick = () => {
    chimeActiveRef.current = clockRef.current;
    // Tinkle 2–3 notes pentatonic, slight stagger.
    // A5, B5, C6, D6, E6 — gentle bell range.
    const notes = [880, 988, 1047, 1175, 1319];
    const count = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      const f = notes[Math.floor(Math.random() * notes.length)];
      setTimeout(() => playChimeTone(f, 0.14), i * 90 + Math.random() * 60);
    }
  };
  // Cinematic intro: camera lerp dari overhead ke default selama
  // ~3.5s di first visit. Skip kalau user udah lihat (localStorage
  // 'taman-r1-intro-seen' di-set saat IntroTitle removal).
  const [introActive, setIntroActive] = useState(() => {
    try {
      return localStorage.getItem(INTRO_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const handleIntroComplete = () => setIntroActive(false);

  // Big Tree Return Portal — player FPV jalan ke ujung lorong (z=-37),
  // hit pohon besar → balik ke /armeniacaTown/peta. Guarded oleh triggeredRef
  // di komponen-nya supaya fire sekali aja.
  const handleReturnTrigger = () => {
    navigate('/armeniacaTown/peta');
  };

  // Era spotlight: user click chip di EraGuide → bintang era itu
  // pulse 4 detik supaya gampang identifikasi di langit. Skip kalau
  // era yang sama lagi spotlight.
  const [spotlightEra, setSpotlightEra] = useState(null);
  // Hover preview — chip hover di EraGuide → softer pulse di stars
  // (lebih gentle dari click spotlight). Cleared on mouse leave.
  const [hoveredEra, setHoveredEra] = useState(null);
  const spotlightTimerRef = useRef(null);
  const handleEraSpotlight = (eraId) => {
    if (spotlightEra === eraId) return; // toggle-off behavior
    setSpotlightEra(eraId);
    if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    spotlightTimerRef.current = setTimeout(() => {
      setSpotlightEra(null);
      spotlightTimerRef.current = null;
    }, 4000);
  };
  useEffect(() => {
    return () => {
      if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    };
  }, []);

  // Monument moment: triggered via click di orbit OR proximity di FPV.
  // Skip kalau monument moment udah aktif (jangan re-trigger overlap).
  const handleMonumentTrigger = () => {
    if (signatureEvent?.type === 'monument') return;
    setSignatureEvent({ type: 'monument', time: clockRef.current });
    setTimeout(() => setSignatureEvent(null), 5500);
    // Deep slow bell — A4 (lebih rendah dari chime tube notes A5-E6).
    // Bawa tone "earned" ending, bukan playful tinkle.
    playChimeTone(440, 0.22);
    setTimeout(() => playChimeTone(659, 0.16), 380); // E5 layered, harmonic 5th
  };
  const toggleViewMode = () => {
    setTransitioning(true);
    setViewMode((m) => {
      const next = m === 'orbit' ? 'fpv' : 'orbit';
      // Reset mobile inputs saat masuk fpv
      if (next === 'fpv') {
        joystickRef.current.x = 0;
        joystickRef.current.y = 0;
        lookRef.current.yaw = 0;
        lookRef.current.pitch = 0;
      }
      return next;
    });
    setTimeout(() => setTransitioning(false), 1200);
  };

  // ELI_TIMELINE → bintang milestone. Arah tiap bintang di langit
  // dihitung scene (lorong/layout.js milestoneDir, dari pengelompokan
  // era ERA_DEFS). Variabel masih bernama `trees` (warisan versi pohon).
  const trees = useMemo(() => {
    const total = ELI_TIMELINE.length;
    return ELI_TIMELINE.map((entry, idx) => {
      const year = entry.date ? entry.date.slice(0, 4) : entry.period;
      const color = starColorForMilestone(entry.id);
      const eraInfo = ERA_LOOKUP.get(entry.id);
      const eraId = eraInfo?.eraDef.id ?? null;
      // Anchor flags untuk signature events (recent/old) — first &
      // last star in array trigger cross-scene effects via
      // signatureEvent state.
      const isRecentAnchor = idx === 0;
      const isOldAnchor = idx === total - 1;
      return {
        ...entry,
        year,
        color,
        eraId,
        isRecentAnchor,
        isOldAnchor,
      };
    });
  }, []);

  useEffect(() => {
    document.body.style.cursor = hoveredTreeId ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredTreeId]);

  const handleTreeHover = (id) => setHoveredTreeId(id);
  const handleTreeOut = (id) =>
    setHoveredTreeId((c) => (c === id ? null : c));
  const handleTreeClick = (tree) => {
    setSelectedTree(tree);
    setHoveredTreeId(null);
    if (trees.length === 0) return;
    if (tree.id === trees[0].id) {
      // Recent era: lentera sync + figure glow
      setSignatureEvent({ type: 'recent', time: clockRef.current });
      setTimeout(() => setSignatureEvent(null), 3500);
    } else if (tree.id === trees[trees.length - 1].id) {
      // Oldest era: stars sync + owl blink + figure halo
      setSignatureEvent({ type: 'old', time: clockRef.current });
      setTimeout(() => setSignatureEvent(null), 4000);
    }
  };
  const handleClose = () => setSelectedTree(null);
  // Prev/next/jump pagination dari modal — gak trigger signature event
  // (signature event tied to tree click di scene, bukan modal nav).
  const handlePrev = (jumpIdx) => {
    if (!selectedTree) return;
    const i = trees.findIndex((t) => t.id === selectedTree.id);
    const target = typeof jumpIdx === 'number' ? jumpIdx : i - 1;
    if (target < 0 || target >= trees.length) return;
    setSelectedTree(trees[target]);
  };
  const handleNext = (jumpIdx) => {
    if (!selectedTree) return;
    const i = trees.findIndex((t) => t.id === selectedTree.id);
    const target = typeof jumpIdx === 'number' ? jumpIdx : i + 1;
    if (target < 0 || target >= trees.length) return;
    setSelectedTree(trees[target]);
  };

  return (
    <>
      <Seo {...PAGES.townR1} />
      <div ref={rootRef} className="relative w-full h-[100dvh] bg-[#1c1f2a] overflow-hidden select-none">
        <Suspense fallback={<SceneFallback />}>
          <Canvas
            camera={{ fov: 57, near: 0.05, far: 420, position: [STAND.x, 1.6, STAND.z] }}
            dpr={isMobile ? [1, 1.5] : [1, 2]}
            gl={{
              antialias: false,
              powerPreference: 'high-performance',
            }}
            shadows={isMobile ? false : 'percentage'}
          >
            <RacikDulu teks="Menyusun konstelasi..." kelas="bg-[linear-gradient(180deg,#0a0d18_0%,#1f2335_40%,#2a1f2a_70%,#3a2820_100%)]" />
            <ClockSync clockRef={clockRef} />
            {/* Bayangan bulan lembut (desktop), kamera bayangan dipaskan otomatis. */}
            {!isMobile && <RoomShadows intensity={0.55} minCasterSize={0.12} />}
            {perfEnabled && <PerfSampler statsRef={perfFpsRef} />}
            <LorongScene
              stars={trees}
              hoveredId={hoveredTreeId}
              selectedId={selectedTree?.id ?? null}
              spotlightEra={spotlightEra}
              hoveredEra={hoveredEra}
              isMobile={isMobile}
              signatureEvent={signatureEvent}
              viewMode={viewMode}
              transitioning={transitioning}
              introActive={introActive}
              joystickRef={joystickRef}
              lookRef={lookRef}
              swingActiveRef={swingActiveRef}
              chimeActiveRef={chimeActiveRef}
              benchActive={benchActive}
              onStarHover={handleTreeHover}
              onStarOut={handleTreeOut}
              onStarClick={handleTreeClick}
              onBenchClick={handleBenchClick}
              onSwingClick={handleSwingClick}
              onChimeClick={handleChimeClick}
              onMonumentTrigger={handleMonumentTrigger}
              onIntroComplete={handleIntroComplete}
              onReturnTrigger={handleReturnTrigger}
            />
            <EffectComposer multisampling={4}>
              {/* AO kontak supaya batang, bangku dan batu menapak tanah. */}
              {!isMobile && <N8AO halfRes aoRadius={1.1} distanceFalloff={1} intensity={1.5} color="#05060c" />}
              {/* Bloom cuma untuk yang benar-benar terang: lentera, bintang, bulan, kunang-kunang. */}
              <Bloom intensity={0.6} luminanceThreshold={0.8} luminanceSmoothing={0.3} mipmapBlur />
              <ToneMapping mode={ToneMappingMode.AGX} />
              <Vignette eskil={false} offset={0.3} darkness={0.55} />
              <Noise premultiply opacity={0.16} />
            </EffectComposer>
            {(import.meta.env.DEV || perfEnabled) && <Stats />}
          </Canvas>
        </Suspense>

        <IntroTitle
          isMobile={isMobile}
          tip={
            isMobile
              ? 'Ketuk bintang · Seret untuk melihat · Tatap langit untuk berjalan'
              : 'Klik bintang · Seret untuk melihat · WASD untuk berjalan'
          }
        />
        {/* TutorialHint dropped — tip di-merge ke IntroTitle card bottom
            supaya onboarding cuma 1 surface di first visit, bukan 2 */}
        <EraGuide
          trees={trees}
          isMobile={isMobile}
          onSpotlight={handleEraSpotlight}
          spotlightEra={spotlightEra}
          onHoverEra={setHoveredEra}
          hoveredEra={hoveredEra}
        />
        <LorongHeader />
        {/* Di ponsel saat Tatap langit, joystick membawa petunjuknya sendiri. */}
        {!(isMobile && viewMode === 'fpv') && (
          <LorongFooter
            hoveredTreeId={hoveredTreeId}
            isMobile={isMobile}
            lifted
            idleHint={
              isMobile
                ? `Ketuk salah satu bintang · ${trees.length} perjalanan di langit`
                : `Pilih bintang dari ${trees.length} perjalanan · seret untuk melihat · WASD untuk berjalan`
            }
          />
        )}
        {/* Tombol Tatap langit. Desktop: di kiri tombol Arme (kanan bawah).
            Ponsel: sebaris dengan chip Era, di atas tombol Arme dan
            PetakQuickNav. Safe-area inset untuk home indicator iPhone. */}
        <button
          type="button"
          onClick={toggleViewMode}
          disabled={transitioning || introActive}
          className={`pointer-events-auto absolute ${isMobile ? 'right-4' : 'right-20'} z-30 px-3 py-2 sm:px-4 rounded-full border border-white/25 bg-black/30 backdrop-blur-sm text-white/85 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] hover:bg-white/10 hover:border-white/40 transition disabled:opacity-50 disabled:cursor-not-allowed`}
          style={{
            bottom: isMobile
              ? 'max(5rem, calc(env(safe-area-inset-bottom, 0px) + 4.25rem))'
              : 'max(1.5rem, env(safe-area-inset-bottom, 1.5rem))',
          }}
        >
          {viewMode === 'orbit' ? 'Tatap langit' : isMobile ? 'Lihat jalan' : 'Keluar tatap langit'}
        </button>
        {/* Petunjuk Tatap langit (desktop): muncul sebentar lalu memudar. */}
        {viewMode === 'fpv' && !isMobile && !transitioning && (
          <div
            className="pointer-events-none absolute bottom-28 left-1/2 -translate-x-1/2 text-white/70 text-[11px] uppercase tracking-[0.25em] text-center"
            style={{ animation: 'lorongHintFade 5200ms ease-out forwards' }}
          >
            <div className="mb-1">Seret untuk melihat sekeliling</div>
            <div className="text-white/45">WASD untuk berjalan · Shift lebih cepat · roda untuk mendekat</div>
            <style>{`
              @keyframes lorongHintFade {
                0% { opacity: 0; }
                10% { opacity: 1; }
                75% { opacity: 1; }
                100% { opacity: 0; }
              }
            `}</style>
          </div>
        )}
        {/* Mobile FPV joystick overlay */}
        {viewMode === 'fpv' && isMobile && !transitioning && (
          <MobileFPVControls joystickRef={joystickRef} lookRef={lookRef} raised />
        )}
        <MilestoneOverlay
          tree={selectedTree}
          trees={trees}
          onClose={handleClose}
          onPrev={handlePrev}
          onNext={handleNext}
        />
        <MonumentMomentOverlay
          active={signatureEvent?.type === 'monument'}
        />
        <AmbientAudio position="top-right" />
        <RotateRecommendation />
        <TownPageFade />
        <PetakQuickNav currentId="r1" />
        {perfEnabled && <PerfHUD statsRef={perfFpsRef} />}
      </div>
    </>
  );
};

export default TamanLorongPohonPage;
