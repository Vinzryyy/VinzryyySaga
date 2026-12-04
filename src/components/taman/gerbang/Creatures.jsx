/**
 * Makhluk dan langit malam di Gerbang, dipindah dari Taman.jsx lama
 * dengan perilaku yang sama: gagak hinggap di dahan tertinggi pohon
 * utama lalu terbang saat gerbang dibuka, burung bangkai berputar di
 * langit kemarau, kupu-kupu muncul setelah hidup kembali, dan bintang
 * pertama di puncak langit senja.
 */
import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const INK = '#0a0805';

export function PerchedCrow({ pos, stage = 'idle' }) {
  const groupRef = useRef();
  const wingsRef = useRef();
  const headRef = useRef();
  const liftStartRef = useRef(null);
  const isFlying = stage === 'transitioning' || stage === 'done';
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (wingsRef.current) {
      if (isFlying) {
        wingsRef.current.rotation.z = Math.sin(t * 12) * 0.8;
      } else {
        const twitch = Math.max(0, Math.sin(t * 0.6)) * Math.sin(t * 5);
        wingsRef.current.rotation.z = twitch * 0.2;
      }
    }
    if (headRef.current && !isFlying) headRef.current.rotation.y = Math.sin(t * 0.4) * 0.3;
    if (!groupRef.current) return;
    if (isFlying) {
      if (liftStartRef.current === null) liftStartRef.current = t;
      const e = t - liftStartRef.current;
      groupRef.current.position.set(pos[0] - e * 1.4, pos[1] + e * 1.2, pos[2] - e * 0.6);
      groupRef.current.rotation.y = e * 0.3;
      groupRef.current.visible = e < 14;
    } else {
      liftStartRef.current = null;
      groupRef.current.position.set(pos[0], pos[1], pos[2]);
      groupRef.current.rotation.y = 0;
      groupRef.current.visible = true;
    }
  });
  return (
    <group ref={groupRef} position={pos}>
      <mesh scale={[1.25, 0.85, 0.85]}>
        <sphereGeometry args={[0.12, 12, 8]} />
        <meshBasicMaterial color={INK} fog={false} />
      </mesh>
      <mesh position={[-0.14, -0.02, 0]} rotation={[0, 0, -0.3]} scale={[1, 0.25, 0.55]}>
        <sphereGeometry args={[0.1, 8, 6]} />
        <meshBasicMaterial color={INK} fog={false} />
      </mesh>
      <group ref={wingsRef}>
        {[0.07, -0.07].map((zz) => (
          <mesh key={zz} position={[-0.01, 0.03, zz]} rotation={[0, 0, 0.12]} scale={[1, 0.28, 0.5]}>
            <sphereGeometry args={[0.11, 10, 6]} />
            <meshBasicMaterial color={INK} fog={false} />
          </mesh>
        ))}
      </group>
      <group ref={headRef} position={[0.12, 0.08, 0]}>
        <mesh>
          <sphereGeometry args={[0.06, 10, 8]} />
          <meshBasicMaterial color={INK} fog={false} />
        </mesh>
        <mesh position={[0.065, -0.005, 0]} rotation={[0, 0, -Math.PI / 2 - 0.2]}>
          <coneGeometry args={[0.022, 0.08, 6]} />
          <meshBasicMaterial color="#3a2818" fog={false} />
        </mesh>
      </group>
      {!isFlying &&
        [0.04, -0.04].map((zz) => (
          <mesh key={zz} position={[0, -0.12, zz]}>
            <cylinderGeometry args={[0.008, 0.008, 0.12, 4]} />
            <meshBasicMaterial color={INK} fog={false} />
          </mesh>
        ))}
    </group>
  );
}

// Burung bangkai: siluet jauh berputar pelan di langit kemarau, pergi
// begitu kehidupan kembali.
export function Vulture({ stage }) {
  const ref = useRef();
  const wingL = useRef();
  const wingR = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.visible = stage !== 'done';
    ref.current.position.set(Math.cos(t * 0.12) * 14, 8 + Math.sin(t * 0.25) * 0.5, Math.sin(t * 0.12) * 14 - 6);
    ref.current.rotation.y = -t * 0.12 + Math.PI / 2;
    const flap = Math.sin(t * 2.4) * 0.18;
    if (wingL.current) wingL.current.rotation.z = 0.25 + flap;
    if (wingR.current) wingR.current.rotation.z = -0.25 - flap;
  });
  return (
    <group ref={ref}>
      <mesh scale={[0.5, 0.35, 1.4]}>
        <sphereGeometry args={[0.12, 10, 6]} />
        <meshBasicMaterial color="#1a1208" fog={false} />
      </mesh>
      <group ref={wingL} position={[-0.05, 0, 0]}>
        <mesh position={[-0.24, 0, 0]} scale={[1, 0.08, 0.32]}>
          <sphereGeometry args={[0.26, 10, 6]} />
          <meshBasicMaterial color="#1a1208" fog={false} />
        </mesh>
      </group>
      <group ref={wingR} position={[0.05, 0, 0]}>
        <mesh position={[0.24, 0, 0]} scale={[1, 0.08, 0.32]}>
          <sphereGeometry args={[0.26, 10, 6]} />
          <meshBasicMaterial color="#1a1208" fog={false} />
        </mesh>
      </group>
    </group>
  );
}

function Butterfly({ home, color, phase = 0 }) {
  const ref = useRef();
  const wingL = useRef();
  const wingR = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.position.set(home[0] + Math.cos(t * 0.4) * 0.7, home[1] + 0.9 + Math.sin(t * 0.6) * 0.2, home[2] + Math.sin(t * 0.4) * 0.7);
    ref.current.rotation.y = -t * 0.4 - Math.PI / 2;
    const flap = Math.sin(t * 14) * 0.7;
    if (wingL.current) wingL.current.rotation.z = flap;
    if (wingR.current) wingR.current.rotation.z = -flap;
  });
  return (
    <group ref={ref} position={home}>
      <mesh scale={[0.4, 0.4, 1.6]}>
        <sphereGeometry args={[0.025, 8, 6]} />
        <meshStandardMaterial color="#1a1208" roughness={0.9} />
      </mesh>
      {[
        [wingL, -1],
        [wingR, 1],
      ].map(([r, sx]) => (
        <group key={sx} ref={r}>
          <mesh position={[sx * 0.055, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.25, 1]}>
            <circleGeometry args={[0.055, 16]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} side={THREE.DoubleSide} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Butterflies({ stage, homes }) {
  if (stage !== 'done') return null;
  return homes.map((h, i) => <Butterfly key={i} home={h.pos} color={h.color} phase={i * 1.6} />);
}

const STAR_COUNT = 90;
const STAR_POSITIONS = (() => {
  const arr = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = i * 137.5 * (Math.PI / 180);
    const phi = Math.acos((2 * ((i * 7) % 100)) / 100 - 1) * 0.45;
    const r = 120;
    arr[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    arr[i * 3 + 1] = Math.cos(phi) * r * 0.75 + 12;
    arr[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  return arr;
})();

// Bintang pertama di puncak langit senja (cuma setelah gerbang dibuka).
export function Stars({ stage }) {
  const matRef = useRef();
  const target = stage === 'done' ? 0.75 : stage === 'transitioning' ? 0.3 : 0;
  useFrame((_, delta) => {
    if (!matRef.current) return;
    matRef.current.opacity += (target - matRef.current.opacity) * Math.min(delta * 1.2, 1);
  });
  return (
    <points renderOrder={-1} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[STAR_POSITIONS, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={matRef} size={2.2} color="#fff1d6" transparent opacity={0} sizeAttenuation={false} depthWrite={false} fog={false} />
    </points>
  );
}
