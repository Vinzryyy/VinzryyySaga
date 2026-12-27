/** Bagian yang sama di setiap ruangan cerita: benda yang bisa disentuh dan cara berjalannya. */
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import EyeLevelControls from '../kit/EyeLevelControls';
import { terdekat } from './langkahRuang';

const TAK_TAMPAK = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const KOTAK = new THREE.BoxGeometry(1, 1, 1);

/** Memberi tahu halaman benda mana yang ada di depan mata. */
function Pengamat({ daftar, onDekat }) {
  const lalu = useRef(null);
  const jeda = useRef(0);
  useFrame(({ camera }, dt) => {
    jeda.current -= dt;
    if (jeda.current > 0) return;
    jeda.current = 0.12;
    const b = terdekat(camera.position.x, camera.position.z, camera.rotation.y, daftar);
    if ((b?.id ?? null) !== lalu.current) {
      lalu.current = b?.id ?? null;
      onDekat(lalu.current);
    }
  });
  return null;
}

/** benda: punya kotak sentuh; daftar: benda, tokoh, dan pintu yang bisa didekati. */
export default function KerangkaRuang({ benda, daftar, eye, stand, langkah, devName, paused, viewMode, joystickRef, lookRef, onDekat, onLihat, onHover }) {
  return (
    <>
      {benda.map((b) => (
        <mesh
          key={b.id}
          geometry={KOTAK}
          material={TAK_TAMPAK}
          position={[b.x, b.y, b.z]}
          scale={b.hit}
          onClick={(e) => {
            // Seretan untuk menoleh bukan sentuhan.
            if (e.delta > 6 || e.distance > 3) return;
            e.stopPropagation();
            onLihat(b.id, e.point);
          }}
          onPointerOver={(e) => {
            if (e.distance > 3) return;
            onHover(true);
          }}
          onPointerOut={() => onHover(false)}
        />
      ))}
      <Pengamat daftar={daftar} onDekat={onDekat} />
      <EyeLevelControls viewMode={viewMode} joystickRef={joystickRef} lookRef={lookRef} heightAt={() => 0} eye={eye} stand={stand} constrain={langkah} paused={paused} pitchMin={-0.95} pitchMax={0.8} fovBase={62} devName={devName} />
    </>
  );
}
