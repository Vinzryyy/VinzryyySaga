/**
 * Lampu kit: lampu jalan besi dan lentera batu (tōrō). Padam waktu
 * kemarau; menyala pelan begitu gelombang hidup (uGrow) melewati
 * posisinya, dengan kedip singkat seperti sumbu yang baru tersulut.
 * Lampu titiknya selalu ada (intensitas 0 saat padam) supaya jumlah
 * lampu tetap dan material nggak dikompilasi ulang.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { merge, place, roundedBox } from './geometry';
import { townMaterial } from './materials';
import { smoothstep } from './rng';

const V = THREE.Vector3;
const GLASS_OFF = new THREE.Color('#4a4036');
const GLASS_ON = new THREE.Color('#ffe2b0');

function useLit(uniforms, litAt, glass, light, maxLight, maxGlow) {
  useFrame((state) => {
    const g = uniforms ? uniforms.uGrow.value : 1000;
    let k = smoothstep(litAt, litAt + 2.2, g);
    if (k > 0 && k < 1) k *= 0.75 + 0.25 * Math.sin(state.clock.elapsedTime * 31);
    glass.color.lerpColors(GLASS_OFF, GLASS_ON, k);
    glass.emissiveIntensity = maxGlow * k;
    if (light.current) light.current.intensity = maxLight * k;
  });
}

export function StreetLamp({ position, rotationY = 0, uniforms, litAt = 3, castShadow = true }) {
  const parts = useMemo(() => {
    const iron = merge([
      place(roundedBox(0.34, 0.3, 0.34, 0.05), { p: [0, 0.15, 0] }),
      place(roundedBox(0.2, 0.12, 0.2, 0.03), { p: [0, 0.36, 0] }),
      place(new THREE.CylinderGeometry(0.045, 0.07, 3.0, 14), { p: [0, 1.85, 0] }),
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([new V(0, 3.2, 0), new V(0.26, 3.38, 0), new V(0.52, 3.27, 0)]),
        18,
        0.026,
        7,
      ),
      place(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6), { p: [0.52, 3.2, 0] }),
      place(new THREE.ConeGeometry(0.22, 0.16, 6), { p: [0.52, 3.12, 0] }),
      place(new THREE.CylinderGeometry(0.13, 0.12, 0.04, 6), { p: [0.52, 2.7, 0] }),
    ]);
    const glass = place(new THREE.CylinderGeometry(0.15, 0.11, 0.34, 6), { p: [0.52, 2.88, 0] });
    return {
      iron,
      glass,
      ironMat: townMaterial('#2c2a2e', { roughness: 0.5, metalness: 0.6, amp: 0.15, dirt: 0.45, grime: 0.3 }),
      glassMat: townMaterial('#4a4036', { emissive: '#ffb45e', emissiveIntensity: 0, roughness: 0.3, amp: 0.05, dirt: 0.2 }),
    };
  }, []);
  useEffect(
    () => () => {
      parts.iron.dispose();
      parts.glass.dispose();
      parts.ironMat.dispose();
      parts.glassMat.dispose();
    },
    [parts],
  );
  const light = useRef();
  useLit(uniforms, litAt, parts.glassMat, light, 6, 2.6);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={parts.iron} material={parts.ironMat} castShadow={castShadow} receiveShadow />
      <mesh geometry={parts.glass} material={parts.glassMat} />
      <pointLight ref={light} position={[0.52, 2.86, 0]} color="#ffb36a" intensity={0} distance={8} decay={2} />
    </group>
  );
}

export function StoneLantern({ position, rotationY = 0, uniforms, litAt = 3, castShadow = true }) {
  const parts = useMemo(() => {
    const stone = merge([
      place(roundedBox(0.58, 0.18, 0.58, 0.05), { p: [0, 0.09, 0] }),
      place(new THREE.CylinderGeometry(0.11, 0.14, 0.62, 12), { p: [0, 0.49, 0] }),
      place(roundedBox(0.6, 0.12, 0.6, 0.04), { p: [0, 0.86, 0] }),
      // Ruang api: empat tiang sudut, kaca/api di tengah terlihat.
      ...[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz]) => place(roundedBox(0.08, 0.34, 0.08, 0.02), { p: [sx * 0.14, 1.09, sz * 0.14] })),
      place(new THREE.ConeGeometry(0.5, 0.3, 4, 1), { p: [0, 1.41, 0], r: [0, Math.PI / 4, 0] }),
      place(roundedBox(0.4, 0.05, 0.4, 0.02), { p: [0, 1.27, 0] }),
      place(new THREE.SphereGeometry(0.07, 12, 8), { p: [0, 1.6, 0] }),
    ]);
    const glass = place(new THREE.BoxGeometry(0.22, 0.28, 0.22), { p: [0, 1.09, 0] });
    return {
      stone,
      glass,
      stoneMat: townMaterial('#8f877c', { roughness: 0.92, amp: 0.26, dirt: 0.55, scale: 1.6, grime: 0.35 }),
      glassMat: townMaterial('#4a4036', { emissive: '#ffa04a', emissiveIntensity: 0, roughness: 0.6, amp: 0.05, dirt: 0.2 }),
    };
  }, []);
  useEffect(
    () => () => {
      parts.stone.dispose();
      parts.glass.dispose();
      parts.stoneMat.dispose();
      parts.glassMat.dispose();
    },
    [parts],
  );
  const light = useRef();
  useLit(uniforms, litAt, parts.glassMat, light, 3, 2.2);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={parts.stone} material={parts.stoneMat} castShadow={castShadow} receiveShadow />
      <mesh geometry={parts.glass} material={parts.glassMat} />
      <pointLight ref={light} position={[0, 1.1, 0]} color="#ffa555" intensity={0} distance={5} decay={2} />
    </group>
  );
}
