/**
 * Scene Gerbang (revamp Fase 1). Menggantikan R0Scene lama di Taman.jsx.
 *
 * Alur cerita tetap sama (idle → active → transitioning → done):
 * padang kering berdebu dengan pohon gundul dan lampu padam, lalu saat
 * gerbang dibuka, kilat menyambar, gelombang hidup memancar dari kaki
 * gerbang (rumput, bunga, mekarnya aprikot, lampu menyala), dan langit
 * berdebu berganti senja sore yang jernih.
 *
 * progressRef = t linear 0..1 transisi dari halaman (tanpa re-render).
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { createGrowthUniforms } from '../kit/grow';
import { easeInOut, lerp } from '../kit/rng';
import SkyDome from '../kit/SkyDome';
import ApricotGrove, { buildApricotGrove } from '../kit/ApricotGrove';
import { StoneLantern, StreetLamp } from '../kit/Lanterns';
import Gate from './Gate';
import { FarTrees, Flowers, Footprints, Grass, Ground, Hills, PathStones, Rocks } from './Terrain';
import { BrokenFence, LonelyFlowers, SignPost, Urn, WagonWheel } from './Props';
import { Butterflies, PerchedCrow, Stars, Vulture } from './Creatures';
import { Dust, DustDevil, FallingPetals, Lightning, Tumbleweed } from './Atmosphere';
import {
  GROW_DELAY,
  GROW_MAX,
  GROW_SPEED,
  LAMP,
  LANTERN,
  LONELY_FLOWERS,
  SIGN,
  SKY_PALETTE,
  SUN_DIR,
  TREE_DEFS,
  URN,
  WHEEL,
  terrainHeight,
} from './layout';

const SUN_A = new THREE.Color('#ffe0b8');
const SUN_B = new THREE.Color('#ffbd7f');
const HEMI_SKY_A = new THREE.Color('#e6c9a2');
const HEMI_SKY_B = new THREE.Color('#c7bde0');
const HEMI_GROUND_A = new THREE.Color('#6b4a30');
const HEMI_GROUND_B = new THREE.Color('#5a4632');

// Kemarau: matahari tertutup debu, cahaya rata dan bayangan pudar.
// Senja: matahari rendah yang jernih, bayangan panjang dan tegas.
function SceneLights({ mixRef, isMobile }) {
  const sun = useRef();
  const hemi = useRef();
  useLayoutEffect(() => {
    const s = sun.current;
    if (!s) return;
    const cam = s.shadow.camera;
    cam.left = -24;
    cam.right = 24;
    cam.top = 13;
    cam.bottom = -13;
    cam.near = 1;
    cam.far = 140;
    cam.updateProjectionMatrix();
    const size = isMobile ? 1024 : 2048;
    s.shadow.mapSize.set(size, size);
    s.shadow.bias = -0.0004;
    s.shadow.normalBias = 0.035;
    if (s.shadow.map) {
      s.shadow.map.dispose();
      s.shadow.map = null;
    }
  }, [isMobile]);
  useFrame(() => {
    const k = mixRef.current;
    if (sun.current) {
      sun.current.intensity = lerp(1.7, 3.9, k);
      sun.current.color.lerpColors(SUN_A, SUN_B, k);
      sun.current.shadow.intensity = lerp(0.5, 0.9, k);
    }
    if (hemi.current) {
      hemi.current.intensity = lerp(0.7, 0.32, k);
      hemi.current.color.lerpColors(HEMI_SKY_A, HEMI_SKY_B, k);
      hemi.current.groundColor.lerpColors(HEMI_GROUND_A, HEMI_GROUND_B, k);
    }
  });
  const sunPos = useMemo(() => SUN_DIR.clone().multiplyScalar(70).toArray(), []);
  return (
    <>
      <hemisphereLight ref={hemi} args={['#e6c9a2', '#6b4a30', 0.7]} />
      <directionalLight ref={sun} position={sunPos} intensity={1.7} color="#ffe0b8" castShadow />
    </>
  );
}

// Kamera berjalan pelan menuju gerbang (ease-out), setinggi mata 1,6 m.
// Menjelang akhir, goyangan kecil seperti kamera dipegang tangan.
// Layar potret (HP tegak): lensa sedikit lebih lebar dan berhenti lebih
// jauh, supaya kedua tiang gerbang tetap masuk bingkai.
function DollyCamera({ startZ = 18, endZ: endZLandscape = 6, duration = 12, resetTrigger = 0, onDollyComplete }) {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const portrait = Math.max(0, Math.min(1, 1 - aspect));
  const endZ = endZLandscape + portrait * 6;
  const elapsed = useRef(0);
  const done = useRef(false);
  useEffect(() => {
    camera.fov = 57 + portrait * 40;
    camera.updateProjectionMatrix();
  }, [camera, portrait]);
  useEffect(() => {
    elapsed.current = 0;
    done.current = false;
    camera.position.set(0, 1.6, startZ);
    camera.lookAt(0, 2, 0);
  }, [resetTrigger, camera, startZ]);
  useFrame((state, delta) => {
    elapsed.current = Math.min(elapsed.current + delta, duration);
    const t = elapsed.current / duration;
    const eased = 1 - Math.pow(1 - t, 3);
    const time = state.clock.elapsedTime;
    const drift = Math.min(1, Math.max(0, (t - 0.55) / 0.45));
    camera.position.set(
      Math.sin(time * 0.11) * 0.35 * drift,
      1.6 + Math.sin(time * 0.23) * 0.02,
      startZ + (endZ - startZ) * eased,
    );
    camera.lookAt(0, 2, 0);
    if (t >= 1 && !done.current) {
      done.current = true;
      onDollyComplete?.();
    }
  });
  return null;
}

// Warna & jarak kabut di-tween di halaman; di sini cuma diterapkan
// tiap frame tanpa membuat ulang objek fog.
function FogTuner({ targetFar, targetColor }) {
  const scene = useThree((s) => s.scene);
  useFrame(() => {
    if (scene.fog) {
      scene.fog.far = targetFar;
      if (targetColor) scene.fog.color.set(targetColor);
    }
  });
  return null;
}

export default function GerbangScene({
  stage,
  progressRef,
  fogFar,
  fogColor,
  resetTrigger,
  isMobile,
  onDollyComplete,
}) {
  const uniforms = useMemo(() => createGrowthUniforms(), []);
  const mixRef = useRef(0);
  const flashRef = useRef(0);
  const growStart = useRef(null);

  const trees = useMemo(
    () =>
      TREE_DEFS.filter((t) => !isMobile || !t.desktopOnly).map((t) => ({
        ...t,
        y: terrainHeight(t.x, t.z) - 0.05,
      })),
    [isMobile],
  );
  const grove = useMemo(() => buildApricotGrove(trees), [trees]);
  useEffect(() => () => grove.woodGeometry.dispose(), [grove]);
  const crowPos = useMemo(() => {
    const p = grove.perches[0];
    return [p.x, p.y + 0.14, p.z];
  }, [grove]);
  const petalSources = useMemo(() => [...grove.itemsA, ...grove.itemsB].filter((_, i) => i % 2 === 0), [grove]);
  const butterflyHomes = useMemo(
    () => LONELY_FLOWERS.slice(0, isMobile ? 0 : 2).map((f) => ({ pos: [f.x, terrainHeight(f.x, f.z), f.z], color: f.color })),
    [isMobile],
  );

  // Jam gelombang hidup: jalan sejak gerbang dibuka, reset saat ulangi.
  useFrame((state, delta) => {
    uniforms.uTime.value += delta;
    if (stage === 'transitioning' || stage === 'done') {
      if (growStart.current === null) growStart.current = state.clock.elapsedTime;
      const t = state.clock.elapsedTime - growStart.current - GROW_DELAY;
      uniforms.uGrow.value = Math.min(GROW_MAX, Math.max(0, t) * GROW_SPEED);
    } else {
      growStart.current = null;
      uniforms.uGrow.value = 0;
    }
    uniforms.uWind.value = 1;
    mixRef.current = easeInOut(Math.min(1, Math.max(0, progressRef.current)));
    uniforms.uGlow.value = lerp(0.08, 0.32, mixRef.current);
  });

  return (
    <>
      <fog attach="fog" args={[SKY_PALETTE.a.fog, 8, 30]} />
      <SkyDome palette={SKY_PALETTE} sunDir={SUN_DIR} mixRef={mixRef} flashRef={flashRef} envIntensity={[0.45, 0.5]} />
      <SceneLights mixRef={mixRef} isMobile={isMobile} />

      <Ground uniforms={uniforms} isMobile={isMobile} />
      <PathStones />
      <Footprints />
      <Grass uniforms={uniforms} isMobile={isMobile} />
      <Flowers uniforms={uniforms} isMobile={isMobile} />
      <Rocks isMobile={isMobile} />
      <Hills />
      <FarTrees uniforms={uniforms} isMobile={isMobile} />

      <Gate y={terrainHeight(0, 0)} progressRef={progressRef} />
      <ApricotGrove grove={grove} uniforms={uniforms} />
      <StreetLamp
        position={[LAMP.x, terrainHeight(LAMP.x, LAMP.z), LAMP.z]}
        rotationY={LAMP.rot}
        uniforms={uniforms}
        litAt={Math.hypot(LAMP.x, LAMP.z)}
      />
      <StoneLantern
        position={[LANTERN.x, terrainHeight(LANTERN.x, LANTERN.z), LANTERN.z]}
        rotationY={LANTERN.rot}
        uniforms={uniforms}
        litAt={Math.hypot(LANTERN.x, LANTERN.z) + 0.6}
      />
      <SignPost {...SIGN} />
      <WagonWheel {...WHEEL} />
      <Urn {...URN} />
      <BrokenFence />
      <LonelyFlowers flowers={LONELY_FLOWERS} uniforms={uniforms} />

      <PerchedCrow pos={crowPos} stage={stage} />
      {!isMobile && <Vulture stage={stage} />}
      <Butterflies stage={stage} homes={butterflyHomes} />
      <Stars stage={stage} />
      <Dust count={isMobile ? 110 : 260} stage={stage} />
      {!isMobile && <DustDevil pos={[-11, 0, 3.5]} stage={stage} />}
      {!isMobile && <Tumbleweed stage={stage} />}
      <Lightning stage={stage} flashRef={flashRef} />
      <FallingPetals sources={petalSources} count={isMobile ? 60 : 160} stage={stage} />

      <DollyCamera resetTrigger={resetTrigger} onDollyComplete={onDollyComplete} />
      <FogTuner targetFar={fogFar} targetColor={fogColor} />
    </>
  );
}
