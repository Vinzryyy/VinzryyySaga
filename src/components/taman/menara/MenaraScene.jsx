/**
 * Scene Menara Jam (revamp kit, keadaan pulih). Menggantikan scene orbit
 * lama di pages/TamanMenaraJam.jsx; keadaan kering (3.000–4.999) tetap
 * memakai versi lama di components/taman/r4/.
 *
 * Dulu: kamera mengorbit dua menara prosedural di plaza kecil.
 * Sekarang: berdiri di sandō setinggi mata saat senja, di depan menara
 * Blender yang sama dengan di Peta; halaman kerikil yang digaru, lentera
 * batu menyala, aprikot berbunga, bambu, burung layang-layang di langit.
 * Seluruh halaman bisa dijelajahi (WASD, joystick di ponsel).
 */
import React, { Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import SkyDome from '../kit/SkyDome';
import EyeLevelControls from '../kit/EyeLevelControls';
import { WIND_TIME } from '../lorong/materials';
import { MenaraJamBoundary } from '../peta/MenaraJamModel';
import { TwinTowerComplex } from '../r4/Buildings';
import TowerComplex from './TowerComplex';
import MenaraGround from './Ground';
import MenaraProps from './Props';
import MenaraTrees, { buildMenaraTrees, disposeMenaraTrees } from './Trees';
import MenaraLife from './Life';
import WargaMenara from './WargaMenara.jsx';
import { EYE, INTRO_FROM, STAND, SUN_DIR, buildObstacles, constrainWalk, standY } from './layout';

/** Langit senja (tetap): biru keunguan di atas, persik-mawar di horizon. */
export const MENARA_SKY = {
  a: { top: '#56649f', mid: '#eab39b', sun: '#ffb168', fog: '#dca796' },
  b: { top: '#56649f', mid: '#eab39b', sun: '#ffb168', fog: '#dca796' },
};
const FOG = { color: '#dca796', near: 30, far: 210 };
const SKY_MIX = { current: 1 };
const SUN_TARGET = new THREE.Vector3(0, 0, 2);
const ss = THREE.MathUtils.smoothstep;

const INTRO = {
  from: INTRO_FROM,
  duration: 9.5,
  pose(u, out) {
    const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    out.x = THREE.MathUtils.lerp(INTRO_FROM.x, STAND.x, e);
    out.z = THREE.MathUtils.lerp(INTRO_FROM.z, STAND.z, e);
    out.yaw = THREE.MathUtils.lerp(INTRO_FROM.yaw, STAND.yaw, e) + Math.sin(u * Math.PI) * 0.03;
    // Menengadah perlahan ke menara setelah melewati torii.
    out.pitch = THREE.MathUtils.lerp(INTRO_FROM.pitch, STAND.pitch, ss(u, 0.35, 1));
  },
};

function SunLight() {
  const target = useMemo(() => new THREE.Object3D(), []);
  const pos = useMemo(() => SUN_TARGET.clone().addScaledVector(SUN_DIR, 80), []);
  return (
    <>
      <primitive object={target} position={SUN_TARGET.toArray()} />
      <directionalLight position={pos.toArray()} target={target} color="#ffb877" intensity={2.9} />
    </>
  );
}

function WindClock() {
  useFrame((_, dt) => {
    WIND_TIME.value += Math.min(dt, 0.1);
  });
  return null;
}

export default function MenaraScene({
  isMobile,
  introActive,
  viewMode,
  paused,
  joystickRef,
  lookRef,
  hovered,
  onIntroComplete,
  onHover,
  onOut,
  onSelect,
}) {
  const trees = useMemo(() => buildMenaraTrees(isMobile), [isMobile]);
  useEffect(() => () => disposeMenaraTrees(trees), [trees]);
  const obstacles = useMemo(() => buildObstacles(), []);
  return (
    <>
      <color attach="background" args={[FOG.color]} />
      <fog attach="fog" args={[FOG.color, FOG.near, FOG.far]} />
      <hemisphereLight args={['#a3acd8', '#5e4b3c', 0.3]} />
      <SunLight />
      <WindClock />
      <SkyDome palette={MENARA_SKY} sunDir={SUN_DIR} mixRef={SKY_MIX} envIntensity={[0.45, 0.45]} />

      <MenaraGround isMobile={isMobile} />
      <MenaraTrees data={trees} />
      <MenaraProps />
      {/* Model Blender gagal dimuat → menara versi lama, supaya ruangan tetap utuh. */}
      <MenaraJamBoundary fallback={<TwinTowerComplex restored />}>
        <Suspense fallback={null}>
          {/* night 0,72: senja, jendela honden dan dial kertas sudah menyala. */}
          <TowerComplex night={0.72} hovered={hovered} onHover={onHover} onOut={onOut} onSelect={onSelect} />
        </Suspense>
      </MenaraJamBoundary>
      <MenaraLife isMobile={isMobile} />
      <WargaMenara />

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
        pitchMin={-0.8}
        pitchMax={1.15}
        devName="menara"
        onIntroComplete={onIntroComplete}
      />
    </>
  );
}
