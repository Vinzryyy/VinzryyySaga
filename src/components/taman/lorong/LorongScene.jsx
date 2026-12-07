/**
 * Scene Lorong Pohon (revamp kit). Menggantikan LorongScene r1 di
 * pages/TamanLorongPohon.jsx; halaman Gersang tetap memakai r1.
 *
 * Dulu: kamera orbit 5–14 m dari titik di udara, kubah langit berjari-jari
 * 11 m (bintang, nebula dan bulan tampak seperti cakram besar), tajuk
 * pohon gumpalan, kabut berupa sprite bulat.
 * Sekarang: berdiri setinggi mata di jalan setapak; langit, bulan dan
 * rasi ikut kamera jadi terasa jauh tak terhingga; terowongan pohon
 * berdaun lebat dengan lentera kertas; padang terbuka di tengah; pohon
 * tua di ujung tempat pulang.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Bats } from '../r1/landmarks';
import { FallingLeaves, FlyingLeavesGust } from '../r1/atmosphere';
import LorongSky, { FollowCamera, SKY_COLORS } from './sky';
import SkyConstellations from './constellation';
import LorongTrees, { buildLorongTrees, disposeLorongTrees } from './Trees';
import LorongGround from './Ground';
import LorongLanterns from './Lanterns';
import LorongProps from './Props';
import LorongAtmosphere from './Atmosphere';
import LorongControls from './LorongControls';
import { BakedPropsProvider } from '../kit/BakedProps';
import { WIND_TIME } from './materials';
import WargaLorong from './WargaLorong.jsx';
import { ANAK, ARCH_A, ARCH_B, ARCH_HALF, BENCH, BIG_TREE, GARDEN_TREES, MONUMENT, MOON_DIR, PENDONGENG, STONE_LANTERNS, SWING } from './layout';

export const LORONG_FOG = { color: SKY_COLORS.fog, near: 10, far: 72 };
const MOON_TARGET = new THREE.Vector3(0, 0, -16);

/** Lingkaran penghalang untuk berjalan (x, z, r). */
function buildObstacles() {
  const o = [];
  for (const z of [...ARCH_A, ...ARCH_B]) {
    o.push({ x: -ARCH_HALF, z, r: 0.42 }, { x: ARCH_HALF, z, r: 0.42 });
  }
  for (const t of GARDEN_TREES) o.push({ x: t.x, z: t.z, r: 0.28 * (t.h / 5) + 0.14 });
  for (const l of STONE_LANTERNS) o.push({ x: l.x, z: l.z, r: 0.3 });
  const bx = Math.cos(BENCH.rot);
  const bz = -Math.sin(BENCH.rot);
  for (const k of [-0.5, 0, 0.5]) o.push({ x: BENCH.x + bx * k, z: BENCH.z + bz * k, r: 0.36 });
  o.push({ x: MONUMENT.x - 0.42, z: MONUMENT.z, r: 0.48 }, { x: MONUMENT.x + 0.42, z: MONUMENT.z, r: 0.48 });
  o.push({ x: BIG_TREE.x, z: BIG_TREE.z, r: 1.5 });
  o.push({ x: SWING.pivot[0], z: SWING.pivot[2], r: 0.3 });
  o.push({ x: PENDONGENG.x, z: PENDONGENG.z, r: 0.32 }, { x: ANAK.x, z: ANAK.z, r: 0.26 });
  return o;
}

/** Cahaya bulan: dingin, rendah di depan-kiri (dari arah pohon tua), memberi tepi terang. */
function MoonLight() {
  const target = useMemo(() => new THREE.Object3D(), []);
  const pos = useMemo(() => MOON_TARGET.clone().addScaledVector(MOON_DIR, 80), []);
  return (
    <>
      <primitive object={target} position={MOON_TARGET.toArray()} />
      <directionalLight position={pos.toArray()} target={target} color="#aebdff" intensity={1.05} />
    </>
  );
}

function WindClock() {
  useFrame((_, dt) => {
    WIND_TIME.value += Math.min(dt, 0.1);
  });
  return null;
}

export default function LorongScene({
  stars,
  hoveredId,
  selectedId,
  spotlightEra,
  hoveredEra,
  isMobile,
  signatureEvent,
  viewMode,
  transitioning,
  introActive,
  joystickRef,
  lookRef,
  swingActiveRef,
  chimeActiveRef,
  benchActive,
  onStarHover,
  onStarOut,
  onStarClick,
  onBenchClick,
  onSwingClick,
  onChimeClick,
  onMonumentTrigger,
  onIntroComplete,
  onReturnTrigger,
}) {
  const trees = useMemo(() => buildLorongTrees(isMobile), [isMobile]);
  useEffect(() => () => disposeLorongTrees(trees), [trees]);
  const obstacles = useMemo(() => buildObstacles(), []);
  return (
    <>
      <color attach="background" args={[LORONG_FOG.color]} />
      <fog attach="fog" args={[LORONG_FOG.color, LORONG_FOG.near, LORONG_FOG.far]} />
      <hemisphereLight args={['#6675b0', '#232619', 0.9]} />
      <MoonLight />
      <WindClock />

      <LorongSky signatureEvent={signatureEvent} isMobile={isMobile} />
      <FollowCamera>
        <SkyConstellations
          stars={stars}
          occluders={trees.occluders}
          hoveredId={hoveredId}
          selectedId={selectedId}
          spotlightEra={spotlightEra}
          hoveredEra={hoveredEra}
          signatureEvent={signatureEvent}
          onHover={onStarHover}
          onOut={onStarOut}
          onClick={onStarClick}
        />
      </FollowCamera>

      <LorongGround isMobile={isMobile} />
      <LorongTrees data={trees} />
      {/* Bangku, ayunan, lonceng, monumen dan lentera batu dari Blender (lorong_props.py). */}
      <BakedPropsProvider name="lorong-props">
      <LorongLanterns isMobile={isMobile} signatureEvent={signatureEvent} tunnelHang={trees.tunnelHang} bigTreeHang={trees.bigTreeHang} />
      <LorongProps
        perches={trees.perches}
        signatureEvent={signatureEvent}
        swingActiveRef={swingActiveRef}
        chimeActiveRef={chimeActiveRef}
        benchActive={benchActive}
        walkEnabled={!introActive}
        onBenchClick={onBenchClick}
        onSwingClick={onSwingClick}
        onChimeClick={onChimeClick}
        onMonumentTrigger={onMonumentTrigger}
        onReturnTrigger={onReturnTrigger}
      />
      </BakedPropsProvider>
      <WargaLorong />
      <LorongAtmosphere isMobile={isMobile} fog={LORONG_FOG} />
      {/* key: FallingLeaves memakai ulang buffer-nya; jumlah daun berubah saat
          ponsel diputar (mode ponsel ↔ desktop), jadi pasang ulang. */}
      <FallingLeaves key={isMobile ? 'm' : 'd'} count={isMobile ? 22 : 40} />
      <FlyingLeavesGust isMobile={isMobile} />
      {!isMobile && <Bats />}

      <LorongControls
        viewMode={viewMode}
        transitioning={transitioning}
        introActive={introActive}
        paused={selectedId !== null}
        joystickRef={joystickRef}
        lookRef={lookRef}
        obstacles={obstacles}
        onIntroComplete={onIntroComplete}
      />
    </>
  );
}
