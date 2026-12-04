/**
 * Udara Gerbang: debu yang melayang (bulat, bukan kotak), pusaran debu
 * dan semak kering yang menggelinding selama kemarau, dan kilat jauh
 * yang menyambar sekali saat gerbang dibuka (sekaligus menerangi langit
 * lewat flashRef).
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from '../kit/rng';
import { merge, place, taperedTube } from '../kit/geometry';
import { townMaterial } from '../kit/materials';
import { terrainHeight } from './layout';

const DUST = new THREE.Color('#d9b48a');
const GOLD = new THREE.Color('#ffdcaa');

export function Dust({ count = 260, stage }) {
  const ref = useRef();
  const mat = useRef();
  const positions = useMemo(() => {
    const rng = makeRng(5);
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      a[i * 3] = (rng() - 0.5) * 28;
      a[i * 3 + 1] = rng() * 7;
      a[i * 3 + 2] = 18 - rng() * 32;
    }
    return a;
  }, [count]);
  useFrame((state, delta) => {
    if (!ref.current || !mat.current) return;
    const attr = ref.current.geometry.attributes.position;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < attr.count; i++) {
      let y = attr.getY(i) + delta * (0.05 + (i % 7) * 0.01);
      if (y > 7) y = 0.1;
      attr.setY(i, y);
      attr.setX(i, attr.getX(i) + Math.sin(t * 0.7 + i) * delta * 0.03);
    }
    attr.needsUpdate = true;
    const alive = stage === 'done' || stage === 'transitioning';
    const k = Math.min(1, delta * 0.8);
    mat.current.color.lerp(alive ? GOLD : DUST, k);
    mat.current.opacity += ((alive ? 0.7 : 0.5) - mat.current.opacity) * k;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={mat} size={0.05} color="#d9b48a" transparent opacity={0.5} sizeAttenuation depthWrite={false} />
    </points>
  );
}

export function DustDevil({ pos, stage }) {
  const ref = useRef();
  const mat = useRef();
  const positions = useMemo(() => {
    const rng = makeRng(8);
    const n = 160;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const h = i / n;
      const r = 0.12 + h * 0.9 + (rng() - 0.5) * 0.12;
      const ang = i * 0.62;
      a[i * 3] = Math.cos(ang) * r;
      a[i * 3 + 1] = h * 3.6;
      a[i * 3 + 2] = Math.sin(ang) * r;
    }
    return a;
  }, []);
  useFrame((state, delta) => {
    if (!ref.current || !mat.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = t * 1.5;
    ref.current.position.set(pos[0] + Math.sin(t * 0.13) * 1.5, terrainHeight(pos[0], pos[2]), pos[2] + Math.cos(t * 0.11) * 1.2);
    const target = stage === 'done' ? 0 : 0.42;
    mat.current.opacity += (target - mat.current.opacity) * Math.min(1, delta * 1.2);
    ref.current.visible = mat.current.opacity > 0.01;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={mat} size={0.1} color="#c9a07a" transparent opacity={0.42} sizeAttenuation depthWrite={false} />
    </points>
  );
}

export function Tumbleweed({ stage }) {
  const parts = useMemo(() => {
    const rng = makeRng(21);
    const pieces = [];
    for (let i = 0; i < 8; i++) {
      pieces.push(
        place(new THREE.TorusGeometry(0.22 + rng() * 0.08, 0.011, 4, 26), {
          r: [rng() * Math.PI, rng() * Math.PI, rng() * Math.PI],
          s: [1, 0.85 + rng() * 0.3, 1],
        }),
      );
    }
    for (let i = 0; i < 6; i++) {
      const a = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize().multiplyScalar(0.25);
      pieces.push(taperedTube([a.clone().negate(), new THREE.Vector3((rng() - 0.5) * 0.1, (rng() - 0.5) * 0.1, 0), a], 0.012, 0.005, { segments: 4, radial: 4, lump: 0 }));
    }
    return { geometry: merge(pieces), material: townMaterial('#8a6c3a', { roughness: 1, amp: 0.2, dirt: 0.3 }) };
  }, []);
  useEffect(
    () => () => {
      parts.geometry.dispose();
      parts.material.dispose();
    },
    [parts],
  );
  const ref = useRef();
  const spin = useRef(0);
  useFrame((state, delta) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const phase = (t % 30) / 30;
    const x = -16 + phase * 32;
    const z = -1.8 + Math.sin(t * 0.7) * 0.8;
    ref.current.position.set(x, terrainHeight(x, z) + 0.27 + Math.abs(Math.sin(t * 2.2)) * 0.12, z);
    spin.current += delta * 4;
    ref.current.rotation.set(0, 0, -spin.current);
    ref.current.visible = stage !== 'done';
  });
  return <mesh ref={ref} geometry={parts.geometry} material={parts.material} castShadow />;
}

function boltGeometry(seed) {
  const rng = makeRng(seed);
  const positions = [];
  const index = [];
  const strand = (x0, y0, steps, stepY, spread, width) => {
    const base = positions.length / 3;
    let x = x0;
    for (let i = 0; i <= steps; i++) {
      const y = y0 - i * stepY;
      if (i > 0) x += (rng() - 0.5) * spread;
      const w = width * (1 - (i / steps) * 0.65);
      positions.push(x - w / 2, y, 0, x + w / 2, y, 0);
      if (i < steps) {
        const a = base + i * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    return x;
  };
  strand(0, 18, 16, 18 / 16, 1.7, 0.3);
  strand(-0.6, 11.5, 7, 0.75, 1.2, 0.14);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  return g;
}

export function Lightning({ stage, flashRef }) {
  const geometry = useMemo(() => boltGeometry(42), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const mat = useRef();
  const start = useRef(null);
  useFrame((state) => {
    let v = 0;
    const t = state.clock.elapsedTime;
    if (stage === 'transitioning') {
      if (start.current === null) start.current = t + 0.8;
      const e = t - start.current;
      if (e >= 0 && e < 0.35) {
        const v1 = e < 0.1 ? 1 - e / 0.1 : 0;
        const v2 = e > 0.18 && e < 0.28 ? (1 - (e - 0.18) / 0.1) * 0.45 : 0;
        v = Math.max(v1, v2);
      }
    } else {
      start.current = null;
    }
    if (mat.current) mat.current.opacity = v;
    if (flashRef) flashRef.current = v;
  });
  return (
    <mesh geometry={geometry} position={[-20, 0, -42]} rotation={[0, 0.4, 0]} frustumCulled={false}>
      <meshBasicMaterial
        ref={mat}
        color="#f4ecff"
        transparent
        opacity={0}
        depthWrite={false}
        fog={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

const PETAL = new THREE.Color('#f6cfc8');

// Kelopak aprikot yang gugur pelan dari tajuk setelah mekar.
export function FallingPetals({ sources, count = 160, stage }) {
  const ref = useRef();
  const mat = useRef();
  const state0 = useMemo(() => {
    const rng = makeRng(14);
    const pos = new Float32Array(count * 3);
    const speed = new Float32Array(count);
    const spawn = (i) => {
      const src = sources[Math.floor(rng() * sources.length)];
      pos[i * 3] = src.x + (rng() - 0.5) * 1.2;
      pos[i * 3 + 1] = src.y + (rng() - 0.3) * 0.6;
      pos[i * 3 + 2] = src.z + (rng() - 0.5) * 1.2;
      speed[i] = 0.22 + rng() * 0.25;
    };
    for (let i = 0; i < count; i++) {
      spawn(i);
      pos[i * 3 + 1] -= rng() * 2.5;
    }
    return { pos, speed, spawn };
  }, [sources, count]);
  useFrame((state, delta) => {
    if (!ref.current || !mat.current) return;
    const alive = stage === 'done';
    mat.current.opacity += ((alive ? 0.95 : 0) - mat.current.opacity) * Math.min(1, delta * 0.6);
    ref.current.visible = mat.current.opacity > 0.01;
    if (!ref.current.visible) return;
    const { pos, speed, spawn } = state0;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      pos[k] += (Math.sin(t * 1.3 + i) * 0.25 + 0.18) * delta;
      pos[k + 1] -= speed[i] * delta;
      pos[k + 2] += Math.cos(t * 0.9 + i * 1.7) * 0.15 * delta;
      if (pos[k + 1] < terrainHeight(pos[k], pos[k + 2]) + 0.03) spawn(i);
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[state0.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={mat} size={0.045} color={PETAL} transparent opacity={0} sizeAttenuation depthWrite={false} />
    </points>
  );
}
