/**
 * Satu tokoh cerita yang berdiri atau duduk di tempatnya (petugas stasiun,
 * nenek di rumahnya): bernapas, sesekali bergerak kecil, menoleh ke pengunjung
 * yang dekat, dan melambai saat didatangi. Sosok dari kit/figureKit.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { createFigure, disposeFigure, figureMaterial } from '../kit/figureKit';
import { poseBreath, poseElder, poseHandsBehind, poseLook, poseNod, poseReset, poseTalk, poseWave } from '../kit/figureMotion';
import { gayaCocok, pilihGaya, poseDuduk, poseObrol } from '../kit/figureDuduk';

const _v = new THREE.Vector3();
const HIT = new THREE.CylinderGeometry(1, 1, 1, 10);
const TAK_TAMPAK = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const dekati = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));

export default function Tokoh({ spec, at, yaw = 0, skala = 1, duduk = null, bicara = false, onSapa, onHover, data, dekat = 1.6, tangan, tatap = null, obrol = false, biji = 2.1 }) {
  const material = useMemo(() => figureMaterial(), []);
  const fig = useMemo(() => createFigure(spec, material), [spec, material]);
  useEffect(() => () => disposeFigure(fig), [fig]);
  useEffect(() => () => material.dispose(), [material]);
  const g = useRef(null);
  const st = useRef({ look: 0, pitch: 0, wave: 0, waveT: 99, talk: 0, sapa: -99, gaya: { gaya: null, sisi: 1, ganti: 0 } });
  const tinggi = (fig.m.headY + fig.m.hs) * (duduk === null ? 1 : 0.78);

  useFrame(({ camera, clock }, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.05);
    const tenang = isMotionOff();
    const t = tenang ? 2 : clock.elapsedTime;
    _v.copy(camera.position);
    g.current.worldToLocal(_v);
    const jauh = Math.hypot(_v.x, _v.z) * skala;
    if (jauh < dekat && !bicara && !tenang && clock.elapsedTime - s.sapa > 40) {
      s.sapa = clock.elapsedTime;
      s.waveT = 0;
    }
    s.waveT += dt;
    s.wave = dekati(s.wave, s.waveT < 1.6 ? 1 : 0, 6, dt);
    s.talk = dekati(s.talk, bicara ? 1 : 0, 5, dt);
    const lihat = bicara || jauh < dekat * 1.6;
    // Diam: pandangannya mengembara pelan.
    const kelana = 0.42 * Math.sin(t * 0.23) + 0.2 * Math.sin(t * 0.61 + 1);
    // `tatap`: titik dunia yang dipandang (yang sedang berbicara di meja).
    if (tatap && !bicara) {
      _v.copy(tatap.current);
      g.current.worldToLocal(_v);
    }
    const pandang = lihat || tatap;
    s.look = dekati(s.look, pandang ? THREE.MathUtils.clamp(Math.atan2(_v.x, _v.z), -1.1, 1.1) + (tatap ? 0.12 * Math.sin(t * 0.4 + biji) : 0) : kelana, 3.2, dt);
    s.pitch = dekati(s.pitch, pandang ? THREE.MathUtils.clamp((fig.m.headY - _v.y) / Math.max(0.4, tatap && !bicara ? Math.hypot(_v.x, _v.z) : jauh / skala), -0.35, 0.3) : 0.04, 3.2, dt);
    poseReset(fig);
    if (duduk !== null) {
      pilihGaya(s.gaya, gayaCocok(fig.s, true), t, Math.random);
      poseDuduk(fig, 1, { gaya: s.gaya.gaya, sisi: s.gaya.sisi, seatH: duduk / skala, t, seed: biji, tanganR: 1 - s.wave });
    } else if (tangan) tangan(fig, t, 1 - s.wave);
    else poseHandsBehind(fig, 1 - Math.max(s.wave, s.talk));
    if (spec.body === 'elder') poseElder(fig, duduk === null ? 1 : 0.4);
    poseBreath(fig, t, biji, 1, duduk === null);
    if (s.talk > 0.02 && !tenang) {
      if (duduk === null) poseTalk(fig, t, s.talk * (1 - s.wave));
      else if (obrol) poseObrol(fig, t, biji, s.talk, 0);
      else poseNod(fig, t % 2.6, s.talk * 0.7);
    }
    if (obrol && !tenang && s.talk < 0.98) poseObrol(fig, t, biji, 0, 1 - s.talk);
    if (s.wave > 0.01) poseWave(fig, s.waveT, s.wave);
    poseLook(fig, s.look, s.pitch, 1);
  });

  return (
    <group ref={g} position={at} rotation={[0, yaw, 0]} scale={skala}>
      <primitive object={fig.mesh} />
      <mesh
        geometry={HIT}
        material={TAK_TAMPAK}
        position={[0, tinggi / 2, 0]}
        scale={[0.17, tinggi, 0.17]}
        userData={{ noShadow: true, noCast: true, noBatch: true, ...data }}
        onClick={(e) => {
          e.stopPropagation();
          onSapa?.();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover?.(true);
        }}
        onPointerOut={() => onHover?.(false)}
      />
    </group>
  );
}
