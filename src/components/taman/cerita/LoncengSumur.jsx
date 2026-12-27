/** Satu lonceng angin kecil di palang sumur; berdenting pelan bila ada yang dekat. */
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { SUMUR } from '../peta/town/tataLetak';
import { denting } from './bunyiRumah';

const DIAM = { walkIgnore: true, noBatch: true };
const noRay = { raycast: () => null, userData: DIAM };
// Di sisi palang yang bebas dari tali timba.
const DI = new THREE.Vector3(-0.24, 1.38, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), SUMUR.rot).add(new THREE.Vector3(...SUMUR.pos)).toArray();
const TIANG = new THREE.CylinderGeometry(1, 1, 1, 8);

export default function LoncengSumur() {
  const g = useRef(null);
  const kertas = useRef(null);
  const st = useRef({ tunggu: 1.5, amp: 0 });
  useFrame(({ camera, clock }, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.05);
    const diam = isMotionOff();
    const jauh = Math.hypot(camera.position.x - DI[0], camera.position.z - DI[2]);
    if (jauh < 5 && !diam) {
      s.tunggu -= dt;
      if (s.tunggu < 0) {
        s.tunggu = 5 + Math.random() * 7;
        s.amp = 1;
        denting(1 + Math.floor(Math.random() * 3), 0.5 * (1 - jauh / 6));
      }
    }
    s.amp = Math.max(diam ? 0 : 0.14, s.amp - dt * 0.3);
    g.current.rotation.z = 0.3 * s.amp * Math.sin(clock.elapsedTime * 3.3);
    kertas.current.rotation.z = -0.35 * s.amp * Math.sin(clock.elapsedTime * 3.3 - 0.7);
  });
  return (
    <group position={DI} rotation={[0, SUMUR.rot, 0]}>
      <group ref={g}>
        <mesh geometry={TIANG} position={[0, -0.05, 0]} scale={[0.003, 0.1, 0.003]} {...noRay}>
          <meshStandardMaterial color="#d9c08c" />
        </mesh>
        <mesh position={[0, -0.14, 0]} castShadow {...noRay}>
          <sphereGeometry args={[0.05, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.68]} />
          <meshStandardMaterial color="#8fd0de" roughness={0.15} emissive="#3f8fa4" emissiveIntensity={0.25} side={THREE.DoubleSide} />
        </mesh>
        <group ref={kertas} position={[0, -0.15, 0]}>
          <mesh geometry={TIANG} position={[0, -0.045, 0]} scale={[0.0025, 0.09, 0.0025]} {...noRay}>
            <meshStandardMaterial color="#d9c08c" />
          </mesh>
          <mesh position={[0, -0.145, 0]} castShadow {...noRay}>
            <boxGeometry args={[0.042, 0.115, 0.003]} />
            <meshStandardMaterial color="#fdf6e6" roughness={0.9} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
