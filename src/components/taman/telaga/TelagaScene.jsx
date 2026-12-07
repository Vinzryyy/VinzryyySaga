/**
 * Scene Telaga Harapan (revamp kit). Menggantikan scene orbit lama di
 * pages/TamanKolamKata.jsx; halaman Gersang tetap memakai versinya sendiri.
 *
 * Dulu: kamera mengorbit dari udara di atas sungai persegi panjang
 * dengan puluhan properti taman, pohon gumpalan, air biru rata.
 * Sekarang: berdiri di ujung dermaga kayu saat matahari sore rendah,
 * kolam berbentuk bebas yang memantulkan langit, dedalu dan jembatan
 * merah; teratai harapan mekar di depan, lentera kertas hanyut pelan.
 * Seluruh tepi bisa dijelajahi lewat jalan setapak.
 */
import WargaTelaga from './WargaTelaga';
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import SkyDome from '../kit/SkyDome';
import EyeLevelControls from '../kit/EyeLevelControls';
import { WIND_TIME } from '../lorong/materials';
import TelagaWater, { NO_REFLECT_LAYER } from './Water';
import TelagaGround from './Ground';
import TelagaTrees, { buildTelagaTrees, disposeTelagaTrees } from './Trees';
import TelagaProps from './Props';
import TelagaLife from './Life';
import { DecorLotus, WishLotus } from './Lotus';
import { MAX_WISHES } from './wishes';
import { EYE, INTRO_FROM, STAND, SUN_DIR, buildObstacles, constrainWalk, lotusAnchors, standY } from './layout';

/** Langit jam emas (tetap): biru lembut di atas, persik di horizon. */
export const TELAGA_SKY = {
  a: { top: '#6d8dc2', mid: '#f1c29a', sun: '#ffbe73', fog: '#f0c7a0' },
  b: { top: '#6d8dc2', mid: '#f1c29a', sun: '#ffbe73', fog: '#f0c7a0' },
};
const FOG = { color: '#f0c7a0', near: 30, far: 220 };
const SKY_MIX = { current: 1 };
const SUN_TARGET = new THREE.Vector3(0, 0, -6);
const ss = THREE.MathUtils.smoothstep;

const INTRO = {
  from: INTRO_FROM,
  duration: 9,
  pose(u, out) {
    const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    out.x = THREE.MathUtils.lerp(INTRO_FROM.x, STAND.x, e);
    out.z = THREE.MathUtils.lerp(INTRO_FROM.z, STAND.z, e);
    out.yaw = THREE.MathUtils.lerp(INTRO_FROM.yaw, STAND.yaw, e) + Math.sin(u * Math.PI) * 0.04;
    out.pitch = THREE.MathUtils.lerp(INTRO_FROM.pitch, STAND.pitch, ss(u, 0.45, 1));
  },
};

function SunLight() {
  const target = useMemo(() => new THREE.Object3D(), []);
  const pos = useMemo(() => SUN_TARGET.clone().addScaledVector(SUN_DIR, 70), []);
  return (
    <>
      <primitive object={target} position={SUN_TARGET.toArray()} />
      <directionalLight position={pos.toArray()} target={target} color="#ffc68e" intensity={2.6} />
    </>
  );
}

function WindClock() {
  useFrame((_, dt) => {
    WIND_TIME.value += Math.min(dt, 0.1);
  });
  return null;
}

/** Kamera utama juga melihat lapisan yang tidak ikut dipantulkan air. */
function CameraLayers() {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.layers.enable(NO_REFLECT_LAYER);
  }, [camera]);
  return null;
}

export default function TelagaScene({
  pads,
  hoveredPadId,
  isMobile,
  hideLabels,
  introActive,
  viewMode,
  paused,
  joystickRef,
  lookRef,
  onIntroComplete,
  onPadHover,
  onPadOut,
  onPadClick,
}) {
  const trees = useMemo(() => buildTelagaTrees(isMobile), [isMobile]);
  useEffect(() => () => disposeTelagaTrees(trees), [trees]);
  const obstacles = useMemo(() => buildObstacles(), []);
  // Posisi tetap untuk 11 harapan: hiasan tidak berpindah saat data live masuk.
  const allAnchors = useMemo(() => lotusAnchors(MAX_WISHES), []);
  const anchors = useMemo(() => allAnchors.slice(0, pads.length), [allAnchors, pads.length]);
  return (
    <>
      <color attach="background" args={[FOG.color]} />
      <fog attach="fog" args={[FOG.color, FOG.near, FOG.far]} />
      <hemisphereLight args={['#a9bddb', '#6b5a3a', 0.35]} />
      <SunLight />
      <WindClock />
      <CameraLayers />
      <SkyDome palette={TELAGA_SKY} sunDir={SUN_DIR} mixRef={SKY_MIX} envIntensity={[0.55, 0.55]} />

      <TelagaGround isMobile={isMobile} />
      <TelagaWater planar={!isMobile} palette={TELAGA_SKY.b} />
      <TelagaTrees data={trees} />
      <TelagaProps />
      <DecorLotus anchors={allAnchors} />
      {pads.map((pad, i) => (
        <WishLotus
          key={pad.id}
          pad={pad}
          anchor={anchors[i]}
          hovered={hoveredPadId === pad.id}
          hideLabel={hideLabels || introActive}
          onHover={onPadHover}
          onOut={onPadOut}
          onClick={onPadClick}
        />
      ))}
      <TelagaLife isMobile={isMobile} anchors={anchors} />
      <WargaTelaga pads={pads} />

      <EyeLevelControls
        viewMode={viewMode}
        introActive={introActive}
        paused={paused}
        joystickRef={joystickRef}
        lookRef={lookRef}
        obstacles={obstacles}
        heightAt={standY}
        eye={EYE}
        stand={STAND}
        intro={INTRO}
        constrain={constrainWalk}
        pitchMin={-0.95}
        pitchMax={1.1}
        devName="telaga"
        onIntroComplete={onIntroComplete}
      />
    </>
  );
}
