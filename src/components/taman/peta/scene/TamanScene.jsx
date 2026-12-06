/**
 * Peta — Isi Canvas Peta: lapisan kota, latar, landmark, kamera dan efek.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { HiddenInteractables } from '../HiddenDiscoveries';
import WanderingCat from '../WanderingCat';
import { formatRelativeVisit } from '../constants';
import { useWibHour } from '../hooks';
import StaticBatch from '../../kit/StaticBatch';
import { PETA_SKY, PETA_SUN_LIGHT_POS } from '../PetaIsland';
import { PetaWalkContext } from '../walk/context';
import WalkLighting from '../walk/WalkLighting';
import { CompassTracker, FlyInCamera, FovTuner, ORBIT_TARGET } from './camera';
import { HoverHalo, petakStatusLabel, PetakTooltip } from './PetakTooltip';
import { CenterTree } from '../landmarks/CenterTree';
import { PetaGerbang } from '../landmarks/PetaGerbang';
import { PetaLorongMasuk } from '../landmarks/PetaLorongMasuk';
import { PetaTelaga } from '../landmarks/PetaTelaga';
import { PetaArsip } from '../landmarks/PetaArsip';
import { PetaMenara } from '../landmarks/PetaMenara';
import { PetaPanggung } from '../landmarks/PetaPanggung';
import { PetaAirMancur } from '../landmarks/PetaAirMancur';
import { PetaTownLayer } from '../town/TownLayer';
import { PetaBackdropLayer } from '../backdrop/BackdropLayer';

// Pengendali mode jalan dimuat terpisah saat pertama dipakai (WalkStartButton
// mulai mengambilnya begitu tombolnya disorot).
const PetaWalkController = lazy(() => import('../walk/PetaWalk'));

// Landmark di-memo; handler dari halaman stabil (useStableHandlers), jadi
// hover satu landmark hanya merender ulang landmark itu.
const MemoCenterTree = React.memo(CenterTree);
const MemoPetaGerbang = React.memo(PetaGerbang);
const MemoPetaLorongMasuk = React.memo(PetaLorongMasuk);
const MemoPetaTelaga = React.memo(PetaTelaga);
const MemoPetaArsip = React.memo(PetaArsip);
const MemoPetaMenara = React.memo(PetaMenara);
const MemoPetaPanggung = React.memo(PetaPanggung);
const MemoPetaAirMancur = React.memo(PetaAirMancur);
const MemoHiddenInteractables = React.memo(HiddenInteractables);

export const TamanScene = ({
  hoveredPetakId,
  hoveredCenter,
  hoveredGerbang,
  hoveredLorong,
  hoveredTelaga,
  hoveredArsip,
  hoveredMenara,
  hoveredPanggung,
  hoveredAirMancur,
  previewedPetak,
  flyInActive,
  isMobile = false,
  restorationLevel = 0,
  modalOpen = false,
  telagaState = 'locked',
  arsipState = 'drought',
  menaraState = 'locked',
  panggungState = 'locked',
  airMancurTier = 0,
  armeniacaCount = 0,
  armeniacaLoaded = false,
  purified = false,
  purifyProgress = 0,
  postLegacyProgress = 0,
  compassRotateRef,
  resetCameraRef,
  onFlyInComplete,
  onPetakHover,
  onPetakOut,
  onPetakClick,
  onCenterHover,
  onCenterOut,
  onCenterClick,
  onGerbangHover,
  onGerbangOut,
  onGerbangClick,
  omikujiDrawn = false,
  onOmikujiClick,
  onLorongHover,
  onLorongOut,
  onLorongClick,
  onTelagaHover,
  onTelagaOut,
  onTelagaClick,
  onArsipHover,
  onArsipOut,
  onArsipClick,
  onMenaraHover,
  onMenaraOut,
  onMenaraClick,
  onPanggungHover,
  onPanggungOut,
  onPanggungClick,
  onAirMancurHover,
  onAirMancurOut,
  onAirMancurClick,
  discovered,
  onDiscover,
  petakVisits = {},
  walkPhase = 'off',
  walkPaused = false,
  walkBus,
  walkResume = null,
  walkSceneKey,
  onWalkEntered,
  onWalkExited,
  onWalkPrompt,
  onWalkActivate,
  onWalkExitRequest,
  onWalkLock,
  onWalkLockFail,
  onWalkReady,
}) => {
  const controlsRef = useRef();
  const idleTimerRef = useRef();
  const [autoRotate, setAutoRotate] = useState(false);
  const walking = walkPhase !== 'off';

  // Expose OrbitControls.reset() to parent via resetCameraRef so the
  // HTML reset button (outside Canvas) can snap camera back.
  useEffect(() => {
    if (!resetCameraRef) return undefined;
    resetCameraRef.current = () => { controlsRef.current?.reset(); };
    return () => { resetCameraRef.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Pause auto-rotate kalau user lagi hover petak — kerasa weird kalau
  // kamera bergerak sambil user fokus baca label.
  const userIsHovering =
    Boolean(hoveredPetakId) ||
    hoveredCenter ||
    hoveredGerbang ||
    hoveredLorong ||
    hoveredTelaga ||
    hoveredArsip ||
    hoveredMenara ||
    hoveredPanggung ||
    hoveredAirMancur;

  // Idle auto-rotate: setelah 6 detik user gak interact, kamera pelan
  // berputar. Resume manual control begitu user drag/zoom/touch atau
  // hover petak.
  useEffect(() => {
    if (flyInActive) return undefined;
    const controls = controlsRef.current;
    if (!controls) return undefined;
    const armIdle = () => {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => setAutoRotate(true), 6000);
    };
    const onStart = () => {
      setAutoRotate(false);
      clearTimeout(idleTimerRef.current);
    };
    const onEnd = () => {
      armIdle();
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    armIdle();
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      clearTimeout(idleTimerRef.current);
    };
  }, [flyInActive]);

  // Saat user mulai hover petak/center, matikan auto-rotate immediate.
  useEffect(() => {
    if (userIsHovering && autoRotate) setAutoRotate(false);
  }, [userIsHovering, autoRotate]);

  // Purified = full city restoration (count >= fullRestore / 7000) atau
  // ?purified=1 dev override. Computed di page level + passed via prop —
  // override consistency antara scene visuals + AmbientAudio swell.
  // Trigger lighting/particle/landmark swap ke "kota hidup lagi" state.
  // Wounds (CityRuins, DeadTrees) tetap visible — luka kota gak dihapus,
  // tapi atmosfer + life-layer berubah (less dust, more fireflies +
  // petals, dawn palette).

  // Atmosphere palette — 4-stop key-frame story arc transition.
  // Range mapUnlock 2000 → legacy 10000:
  //   0.0     (count 2000) — drought, cold rose-plum desolation
  //   0.3125  (count 4500) — dawn break, warm amber hopeful
  //   0.625   (count 7000) — meadow purified, golden hour cozy
  //   1.0     (count 10000) — legacy, permanent golden hour glow +
  //                            saturasi warm vibrant (kota ikonik)
  const atmosphere = useMemo(() => {
    // 6 stops — di-extend dari 4 stops biar lerp warna gak ada
    // segment yang stretched >2500 count. Sebelumnya 0→0.3125 (count
    // 2000→4500) dan 0.625→1.0 (count 7000→10000) tiap satu 2500-3000
    // count = 1 segment, terasa stagnan. Sekarang tiap segment max
    // 1500 count.
    const stops = [
      {
        at: 0.0, // count 2000 — drought tone (kota baru kebuka)
        fogColor: '#5a3540',
        fogNear: 18,
        fogFar: 52,
        bgColor: '#1a1018',
        ambientColor: '#c0a090',
        ambientIntensity: 0.28,
        keyColor: '#f4b078',
        keyIntensity: 1.5,
        fillColor: '#b8907a',
        fillIntensity: 0.45,
      },
      {
        at: 0.125, // count 3000 — first warmth (r4 Menara Jam unlock)
        fogColor: '#643f4a',
        fogNear: 19,
        fogFar: 53,
        bgColor: '#1e131c',
        ambientColor: '#c8a896',
        ambientIntensity: 0.3,
        keyColor: '#f5b682',
        keyIntensity: 1.55,
        fillColor: '#bc9682',
        fillIntensity: 0.47,
      },
      {
        at: 0.3125, // count 4500 — dawn break (r5 Panggung unlock)
        fogColor: '#6f4a55',
        fogNear: 20,
        fogFar: 55,
        bgColor: '#221721',
        ambientColor: '#d0b09c',
        ambientIntensity: 0.32,
        keyColor: '#f6c08a',
        keyIntensity: 1.6,
        fillColor: '#c0a088',
        fillIntensity: 0.5,
      },
      {
        at: 0.625, // count 7000 — meadow purified (full town restored)
        fogColor: '#7a5868',
        fogNear: 22,
        fogFar: 58,
        bgColor: '#2a1d28',
        ambientColor: '#e0c0a8',
        ambientIntensity: 0.32,
        keyColor: '#f8c898',
        keyIntensity: 1.55,
        fillColor: '#c8a890',
        fillIntensity: 0.48,
      },
      {
        at: 0.8, // count 8400 — festival era (gold tone mulai dominan)
        fogColor: '#896a60',
        fogNear: 24,
        fogFar: 61,
        bgColor: '#322318',
        ambientColor: '#ecccaa',
        ambientIntensity: 0.36,
        keyColor: '#fcd09a',
        keyIntensity: 1.62,
        fillColor: '#d8b090',
        fillIntensity: 0.53,
      },
      {
        at: 1.0, // count 10000 — legacy permanent golden hour
        fogColor: '#9a7858',
        fogNear: 26,
        fogFar: 65,
        bgColor: '#3a2a18',
        ambientColor: '#f4d8a8',
        ambientIntensity: 0.4,
        keyColor: '#ffd8a0',
        keyIntensity: 1.7,
        fillColor: '#e8b890',
        fillIntensity: 0.58,
      },
    ];
    const t = Math.max(0, Math.min(1, purifyProgress));
    // Find active segment between stops[i] and stops[i+1]
    let i = 0;
    while (i < stops.length - 2 && stops[i + 1].at < t) i += 1;
    const a = stops[i];
    const b = stops[i + 1];
    const span = b.at - a.at;
    const segT = span > 0 ? (t - a.at) / span : 0;
    const lerp01 = (av, bv) => av + (bv - av) * segT;
    const lerpColor = (ac, bc) =>
      new THREE.Color(ac).lerp(new THREE.Color(bc), segT).getStyle();
    const base = {
      fogColor: lerpColor(a.fogColor, b.fogColor),
      fogNear: lerp01(a.fogNear, b.fogNear),
      fogFar: lerp01(a.fogFar, b.fogFar),
      bgColor: lerpColor(a.bgColor, b.bgColor),
      ambientColor: lerpColor(a.ambientColor, b.ambientColor),
      ambientIntensity: lerp01(a.ambientIntensity, b.ambientIntensity),
      keyColor: lerpColor(a.keyColor, b.keyColor),
      keyIntensity: lerp01(a.keyIntensity, b.keyIntensity),
      fillColor: lerpColor(a.fillColor, b.fillColor),
      fillIntensity: lerp01(a.fillIntensity, b.fillIntensity),
    };
    const blendColor = (ac, bc, amt) =>
      new THREE.Color(ac).lerp(new THREE.Color(bc), amt).getStyle();
    // Post-legacy drift (count 10000→20000) — applied di atas base
    // atmosphere. Sky/fog lebih dalam warm, light intensity ramping
    // halus. Saturasi makin pekat tapi gak sampai "burn" — eternal
    // golden-hour feel.
    if (postLegacyProgress > 0) {
      const p = postLegacyProgress;
      base.ambientIntensity += p * 0.08;
      base.keyIntensity += p * 0.1;
      base.fillIntensity += p * 0.06;
      base.bgColor = blendColor(base.bgColor, '#4a3520', p * 0.4);
      base.fogColor = blendColor(base.fogColor, '#b09070', p * 0.3);
      base.fogFar += p * 8; // sky lebih lega di legacy phase
    }
    // Seasonal tint — overlay subtle berdasarkan bulan kalender. Fade
    // in proporsional ke purifyProgress (drought belum kerasa musim).
    // 4 fase: mekar (Mar-Mei), terang (Jun-Agu), senja (Sep-Nov),
    // sunyi (Des-Feb). Strength max 18% blend ke fog/ambient — subtle
    // mood shift, bukan dominant.
    const seasonStrength = purifyProgress * 0.6; // soft, scales w/ kota maturity
    if (seasonStrength > 0) {
      const month = new Date().getMonth();
      let tintColor;
      let tintAmt;
      if (month >= 2 && month <= 4) {
        // Mekar — peach pink overlay
        tintColor = '#f4b8a8';
        tintAmt = 0.15;
      } else if (month >= 5 && month <= 7) {
        // Terang — golden yellow vibrant
        tintColor = '#fcd890';
        tintAmt = 0.18;
      } else if (month >= 8 && month <= 10) {
        // Senja — amber rust deeper
        tintColor = '#d89870';
        tintAmt = 0.16;
      } else {
        // Sunyi — cool gold-blue
        tintColor = '#b0c0c8';
        tintAmt = 0.12;
      }
      const s = seasonStrength;
      base.fogColor = blendColor(base.fogColor, tintColor, tintAmt * s);
      base.bgColor = blendColor(base.bgColor, tintColor, tintAmt * 0.5 * s);
      base.ambientColor = blendColor(base.ambientColor, tintColor, tintAmt * 0.4 * s);
    }
    return base;
  }, [purifyProgress, postLegacyProgress]);

  // Time-of-day overlay — nightness (0=noon, 1=midnight) via cosine
  // (smooth, no phase boundaries). Applied as multiplier di atas
  // baseAtmosphere supaya purify progression tetep dominant; time
  // cycle cuma "moonlight tint" subtle. Effect:
  //   - bg blend toward deep purple-navy
  //   - ambient/key/fill intensity diturunin proporsional ke nightness
  // Visit jam 11 malam jelas lebih gelap dari jam 10 pagi.
  const wibHour = useWibHour();
  const timeOfDayAtmosphere = useMemo(() => {
    const nightness =
      (1 - Math.cos(((wibHour - 12) * Math.PI) / 12)) / 2;
    const NIGHT_BG = '#0a0712';
    const ambientMult = 1 - nightness * 0.45;
    const keyMult = 1 - nightness * 0.42;
    const fillMult = 1 - nightness * 0.3;
    const blendedBg = new THREE.Color(atmosphere.bgColor)
      .lerp(new THREE.Color(NIGHT_BG), nightness * 0.78)
      .getStyle();
    return {
      ...atmosphere,
      nightness,
      bgColor: blendedBg,
      ambientIntensity: atmosphere.ambientIntensity * ambientMult,
      keyIntensity: atmosphere.keyIntensity * keyMult,
      fillIntensity: atmosphere.fillIntensity * fillMult,
    };
  }, [atmosphere, wibHour]);

  // Revamp (pulau diorama jam emas): keadaan pulih = yang dilihat semua
  // pengunjung sekarang. Langit, kabut dan cahaya ikut jam WIB: jam emas
  // sepanjang siang-sore, meredup ke malam ±19.00–21.00.
  const islandMode = purified;
  const goldenT = Math.min(
    1,
    Math.max(0, (timeOfDayAtmosphere.nightness - 0.42) / (0.88 - 0.42)),
  );
  const golden = 1 - goldenT * goldenT * (3 - 2 * goldenT);
  const sceneAtmo = useMemo(() => {
    if (!islandMode) return timeOfDayAtmosphere;
    const n = 1 - golden;
    const mixHex = (a, b) =>
      new THREE.Color(a).lerp(new THREE.Color(b), n).getStyle();
    return {
      ...timeOfDayAtmosphere,
      fogColor: mixHex(PETA_SKY.b.fog, PETA_SKY.a.fog),
      fogNear: 34,
      fogFar: 125,
      // Langit kini juga menyumbang cahaya (IBL SkyDome): ambient datar
      // dikurangi supaya bentuk tetap terbaca.
      ambientColor: mixHex('#f2d8b8', '#7a84ae'),
      ambientIntensity: timeOfDayAtmosphere.ambientIntensity * 0.5,
      keyColor: mixHex('#ffd29c', '#a8b4e2'),
      keyIntensity: timeOfDayAtmosphere.keyIntensity * (1.0 - 0.4 * n),
      fillColor: mixHex('#a3b5dc', '#4a5580'),
      fillIntensity: timeOfDayAtmosphere.fillIntensity * 0.65,
    };
  }, [islandMode, golden, timeOfDayAtmosphere]);
  // Jarak kabut mode orbit; mode jalan kaki mendekatkannya lalu
  // mengembalikannya saat kamera naik lagi.
  const orbitFog = useMemo(
    () => ({ near: sceneAtmo.fogNear, far: sceneAtmo.fogFar }),
    [sceneAtmo.fogNear, sceneAtmo.fogFar],
  );
  return (
    <PetaWalkContext.Provider value={walking}>
      {/* Atmosphere — fog/bg/ambient/key/fill di-lerp continuous
          drought→purified via purifyProgress, lalu time-of-day WIB
          overlay (nightness multiplier) di atasnya. */}
      <fog
        attach="fog"
        args={[sceneAtmo.fogColor, sceneAtmo.fogNear, sceneAtmo.fogFar]}
      />
      <color attach="background" args={[sceneAtmo.bgColor]} />
      <ambientLight
        intensity={sceneAtmo.ambientIntensity}
        color={sceneAtmo.ambientColor}
      />
      {/* Pulau: matahari jam emas dari barat (±32°), bayangan jatuh ke
          timur; isi dari arah berlawanan berwarna langit. */}
      <directionalLight
        position={islandMode ? PETA_SUN_LIGHT_POS : [8, 12, 6]}
        intensity={sceneAtmo.keyIntensity}
        color={sceneAtmo.keyColor}
      />
      <directionalLight
        position={islandMode ? [9, 6, -4] : [-6, 8, -4]}
        intensity={sceneAtmo.fillIntensity}
        color={sceneAtmo.fillColor}
      />
      {/* Mode jalan: sisi benda yang membelakangi matahari tidak hitam. */}
      <WalkLighting
        active={walkPhase === 'enter' || walkPhase === 'on'}
        golden={islandMode ? golden : 1}
      />
      {/* Fondasi performa: semua isi kota digabung otomatis jadi sedikit
          draw call (lihat kit/StaticBatch.jsx). Lampu, fog, kamera di luar. */}
      <StaticBatch>
      <PetaTownLayer
        islandMode={islandMode}
        golden={golden}
        isMobile={isMobile}
        purified={purified}
        purifyProgress={purifyProgress}
        armeniacaCount={armeniacaCount}
        armeniacaLoaded={armeniacaLoaded}
        omikujiDrawn={omikujiDrawn}
        onOmikujiClick={onOmikujiClick}
      />
      {/* Hover halo overlays — expanding ring saat petak hovered.
          Generic additive layer, gak ngubah internal petak component. */}
      <HoverHalo pos={[0, 0.02, 0]} visible={hoveredCenter} color="#a8d088" />
      <HoverHalo pos={[0, 0.02, 8]} visible={hoveredGerbang} color="#f4c478" />
      <HoverHalo pos={[0, 0.02, 4]} visible={hoveredLorong} color="#e8b878" />
      <HoverHalo pos={[-7, 0.02, -1]} visible={hoveredTelaga} color="#8ac8e0" />
      <HoverHalo pos={[7, 0.02, -1]} visible={hoveredArsip} color="#c8a060" />
      <HoverHalo pos={[0, 0.02, -8]} visible={hoveredMenara} color="#e8a868" />
      <CompassTracker targetRef={compassRotateRef} />
      <PetaBackdropLayer
        modalOpen={modalOpen}
        islandMode={islandMode}
        golden={golden}
        isMobile={isMobile}
        purified={purified}
        armeniacaCount={armeniacaCount}
        onOmikujiClick={onOmikujiClick}
      />
      <MemoCenterTree
        hovered={hoveredCenter}
        visited={previewedPetak.has('pohon')}
        isMobile={isMobile}
        purified={purified}
        purifyProgress={purifyProgress}
        modalOpen={modalOpen}
        onPointerOver={onCenterHover}
        onPointerOut={onCenterOut}
        onClick={onCenterClick}
      />
      <MemoPetaGerbang
        hovered={hoveredGerbang}
        visited={previewedPetak.has('gerbang')}
        isMobile={isMobile}
        modalOpen={modalOpen}
        onPointerOver={onGerbangHover}
        onPointerOut={onGerbangOut}
        onClick={onGerbangClick}
      />
      <MemoPetaLorongMasuk
        hovered={hoveredLorong}
        visited={previewedPetak.has('lorong')}
        isMobile={isMobile}
        modalOpen={modalOpen}
        onPointerOver={onLorongHover}
        onPointerOut={onLorongOut}
        onClick={onLorongClick}
      />
      <MemoPetaTelaga
        hovered={hoveredTelaga}
        visited={previewedPetak.has('telaga')}
        isMobile={isMobile}
        petakState={telagaState}
        modalOpen={modalOpen}
        armeniacaCount={armeniacaCount}
        onPointerOver={onTelagaHover}
        onPointerOut={onTelagaOut}
        onClick={onTelagaClick}
      />
      <MemoPetaArsip
        hovered={hoveredArsip}
        visited={previewedPetak.has('arsip')}
        isMobile={isMobile}
        petakState={arsipState}
        golden={golden}
        modalOpen={modalOpen}
        armeniacaCount={armeniacaCount}
        onPointerOver={onArsipHover}
        onPointerOut={onArsipOut}
        onClick={onArsipClick}
      />
      <MemoPetaMenara
        hovered={hoveredMenara}
        visited={previewedPetak.has('menara')}
        isMobile={isMobile}
        petakState={menaraState}
        golden={golden}
        modalOpen={modalOpen}
        armeniacaCount={armeniacaCount}
        onPointerOver={onMenaraHover}
        onPointerOut={onMenaraOut}
        onClick={onMenaraClick}
      />
      <MemoPetaPanggung
        golden={golden}
        hovered={hoveredPanggung}
        visited={previewedPetak.has('panggung')}
        isMobile={isMobile}
        petakState={panggungState}
        modalOpen={modalOpen}
        armeniacaCount={armeniacaCount}
        onPointerOver={onPanggungHover}
        onPointerOut={onPanggungOut}
        onClick={onPanggungClick}
      />
      <MemoPetaAirMancur
        hovered={hoveredAirMancur}
        tier={airMancurTier}
        isMobile={isMobile}
        modalOpen={modalOpen}
        onPointerOver={onAirMancurHover}
        onPointerOut={onAirMancurOut}
        onClick={onAirMancurClick}
      />
      <MemoHiddenInteractables
        armeniacaCount={armeniacaCount}
        armeniacaLoaded={armeniacaLoaded}
        discovered={discovered}
        onDiscover={onDiscover}
      />
      {/* TanTan, kucing Eli — muncul setelah user discover cat-bowl
          (story: "dia keluar sembunyiannya"). Wander zone NE peta. */}
      {discovered.has('cat-bowl') && <WanderingCat />}
      {/* Petak hover tooltips — 8 petak, hanya satu visible per waktu.
          Gated by !flyInActive && !modalOpen supaya gak nampil saat
          intro fly-in atau modal preview ke-buka. Position y di atas
          struktur masing-masing petak (rough kira-kira). */}
      {!flyInActive && !modalOpen && !walking && (
        <>
          {hoveredCenter && (
            <PetakTooltip
              name="Pohon Kebaikan"
              status="pusat ingatan"
              lastVisit={formatRelativeVisit(petakVisits.pohon)}
              pos={[0, 3.0, 0]}
            />
          )}
          {hoveredGerbang && (
            <PetakTooltip
              name="Gerbang"
              status="batas pertama kota"
              lastVisit={formatRelativeVisit(petakVisits.gerbang)}
              pos={[0, 2.6, 8]}
            />
          )}
          {hoveredLorong && (
            <PetakTooltip
              name="Lorong Masuk"
              status="pintu menuju kota"
              lastVisit={formatRelativeVisit(petakVisits.lorong)}
              pos={[0, 1.6, 4.5]}
            />
          )}
          {hoveredTelaga && (
            <PetakTooltip
              name="Telaga Harapan"
              status={petakStatusLabel(telagaState)}
              lastVisit={formatRelativeVisit(petakVisits.telaga)}
              pos={[-7, 2.2, -1]}
            />
          )}
          {hoveredArsip && (
            <PetakTooltip
              name="Perpustakaan"
              status={petakStatusLabel(arsipState)}
              lastVisit={formatRelativeVisit(petakVisits.arsip)}
              pos={[7, 3.0, -1]}
            />
          )}
          {hoveredMenara && (
            <PetakTooltip
              name="Menara Jam"
              status={petakStatusLabel(menaraState)}
              lastVisit={formatRelativeVisit(petakVisits.menara)}
              pos={[0, 4.5, -8]}
            />
          )}
          {hoveredPanggung && (
            <PetakTooltip
              name="Panggung Terbuka"
              status={petakStatusLabel(panggungState)}
              lastVisit={formatRelativeVisit(petakVisits.panggung)}
              pos={[5, 2.5, 5]}
            />
          )}
          {hoveredAirMancur && (
            <PetakTooltip
              name="Air Mancur"
              status={
                airMancurTier === 0
                  ? 'belum muncul'
                  : `tahap ${airMancurTier}/6`
              }
              lastVisit={formatRelativeVisit(petakVisits.airmancur)}
              pos={[-3, 1.5, 3.5]}
            />
          )}
        </>
      )}
      </StaticBatch>
      {flyInActive && <FlyInCamera onComplete={onFlyInComplete} />}
      <FovTuner disabled={walking} />
      {walking && (
        <Suspense fallback={null}>
        <PetaWalkController
          phase={walkPhase}
          paused={walkPaused}
          isMobile={isMobile}
          bus={walkBus}
          resume={walkResume}
          sceneKey={walkSceneKey}
          orbitFog={orbitFog}
          onEntered={onWalkEntered}
          onExited={onWalkExited}
          onPrompt={onWalkPrompt}
          onActivate={onWalkActivate}
          onRequestExit={onWalkExitRequest}
          onLockChange={onWalkLock}
          onLockFail={onWalkLockFail}
          onReady={onWalkReady}
        />
        </Suspense>
      )}
      {/*
        OrbitControls dirender selalu, tapi enabled=false saat fly-in.
        Constraint: rotate horizontal bebas, vertical dikunci di range
        atas (45°–72° dari atas), zoom limited 8–18 unit, no pan.
        Tujuan: user bisa muter denah untuk lihat sisi belakang
        ruangan, tapi nggak bisa ngerusak isometrik mood.
      */}
      <OrbitControls
        ref={controlsRef}
        enabled={!flyInActive && !walking}
        target={ORBIT_TARGET}
        enableZoom
        minDistance={10}
        maxDistance={20}
        enablePan={false}
        minPolarAngle={Math.PI / 4.5}
        maxPolarAngle={Math.PI / 2.5}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.5}
        // Mobile-only rotate gate: kalau user lagi hovered petak, drag
        // gesture (terutama jitter natural di touch) bisa keangkat sama
        // OrbitControls dan curi tap event. Disabling rotate sementara
        // bikin tap confirm (atau modal open) reliable. Desktop tetep
        // bisa rotate karena hover != commitment di mouse.
        enableRotate={!flyInActive && !(isMobile && userIsHovering)}
        autoRotate={autoRotate && !flyInActive && !userIsHovering && !walking}
        autoRotateSpeed={0.35}
      />
    </PetaWalkContext.Provider>
  );
};
