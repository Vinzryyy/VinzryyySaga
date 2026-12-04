/**
 * Gerbang kayu tua: tiang lancip yang sedikit condong ke dalam di atas
 * umpak batu, balok atas yang ujungnya melengkung naik, papan nama yang
 * berpendar hangat setelah gerbang terbuka, tali jerami terpilin, dan
 * tiga kertas putih berlipat yang bergoyang ditiup angin.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { bendX, merge, place, roundedBox } from '../kit/geometry';
import { townMaterial } from '../kit/materials';
import { smoothstep } from '../kit/rng';

const V = THREE.Vector3;
const POST_X = 1.9;
const PLATE_OFF = new THREE.Color('#6a4d2f');
const PLATE_ON = new THREE.Color('#f4c478');

function ropeGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new V(-POST_X + 0.18, 2.95, 0.05),
    new V(-0.9, 2.78, 0.1),
    new V(0, 2.72, 0.12),
    new V(0.9, 2.78, 0.1),
    new V(POST_X - 0.18, 2.95, 0.05),
  ]);
  const main = new THREE.TubeGeometry(curve, 56, 0.055, 8, false);
  // Pilinan: tabung tipis melingkari tali utama.
  const steps = 120;
  const frames = curve.computeFrenetFrames(steps, false);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * Math.PI * 2 * 22;
    const p = curve.getPointAt(t);
    p.addScaledVector(frames.normals[i], Math.cos(a) * 0.05);
    p.addScaledVector(frames.binormals[i], Math.sin(a) * 0.05);
    pts.push(p);
  }
  const twist = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps * 2, 0.02, 5, false);
  return merge([main, twist]);
}

// Kertas lipat zigzag (shide): empat lembar kecil yang bergeser
// bergantian, digantung dari titik atasnya.
function shideGeometry() {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    parts.push(place(new THREE.BoxGeometry(0.075, 0.088, 0.004), { p: [(i % 2) * 0.045 - 0.022, -0.05 - i * 0.085, 0] }));
  }
  return merge(parts);
}

export default function Gate({ y = 0, progressRef }) {
  const parts = useMemo(() => {
    const red = merge([
      ...[-1, 1].map((sx) =>
        place(new THREE.CylinderGeometry(0.19, 0.25, 4.1, 22, 4), { p: [sx * POST_X, 2.3, 0], r: [0, 0, sx * 0.022] }),
      ),
      place(roundedBox(5.2, 0.26, 0.24, 0.04, 16, 2, 2), { p: [0, 3.35, 0] }),
      place(bendX(roundedBox(6.7, 0.3, 0.44, 0.06, 24, 2, 2), 0.26, 3.35), { p: [0, 4.18, 0] }),
      place(roundedBox(0.24, 0.8, 0.2, 0.03), { p: [0, 3.78, 0] }),
      // Pasak kayu di tembusan balok tengah.
      ...[-1, 1].map((sx) => place(roundedBox(0.09, 0.22, 0.34, 0.02), { p: [sx * (POST_X + 0.27), 3.35, 0] })),
    ]);
    const ink = merge([
      ...[-1, 1].map((sx) => place(roundedBox(0.56, 0.16, 0.56, 0.05), { p: [sx * POST_X, 0.5, 0] })),
      place(bendX(roundedBox(7.0, 0.13, 0.52, 0.05, 24, 1, 2), 0.28, 3.5), { p: [0, 4.4, 0] }),
      place(roundedBox(0.62, 0.64, 0.07, 0.03), { p: [0, 3.8, 0.13] }),
    ]);
    const stone = merge([-1, 1].map((sx) => place(roundedBox(0.78, 0.48, 0.78, 0.08), { p: [sx * POST_X, 0.2, 0] })));
    const plate = place(roundedBox(0.46, 0.48, 0.022, 0.008), { p: [0, 3.8, 0.175] });
    return {
      red,
      ink,
      stone,
      plate,
      rope: ropeGeometry(),
      shide: shideGeometry(),
      redMat: townMaterial('#8a3a28', { roughness: 0.72, amp: 0.22, dirt: 0.55, grime: 0.35 }),
      inkMat: townMaterial('#2a2220', { roughness: 0.6, amp: 0.15, dirt: 0.3 }),
      stoneMat: townMaterial('#8f877c', { roughness: 0.92, amp: 0.25, dirt: 0.5, scale: 1.5, grime: 0.4 }),
      ropeMat: townMaterial('#cdb88a', { roughness: 0.95, amp: 0.2, dirt: 0.25, scale: 3 }),
      paperMat: townMaterial('#f1ece2', { roughness: 0.8, amp: 0.06, dirt: 0.1, side: THREE.DoubleSide }),
      plateMat: townMaterial('#6a4d2f', { roughness: 0.85, amp: 0.1, emissive: '#f4a060', emissiveIntensity: 0 }),
    };
  }, []);
  useEffect(
    () => () => {
      Object.values(parts).forEach((p) => p.dispose?.());
    },
    [parts],
  );

  const shideRefs = useRef([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    shideRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.x = Math.sin(t * 1.3 + i * 1.7) * 0.12;
      g.rotation.z = Math.sin(t * 0.9 + i) * 0.06;
    });
    const k = smoothstep(0.55, 0.95, progressRef?.current ?? 0);
    parts.plateMat.color.lerpColors(PLATE_OFF, PLATE_ON, k);
    parts.plateMat.emissiveIntensity = 0.9 * k;
  });

  return (
    <group position={[0, y, 0]}>
      <mesh geometry={parts.red} material={parts.redMat} castShadow receiveShadow />
      <mesh geometry={parts.ink} material={parts.inkMat} castShadow receiveShadow />
      <mesh geometry={parts.stone} material={parts.stoneMat} castShadow receiveShadow />
      <mesh geometry={parts.plate} material={parts.plateMat} />
      <mesh geometry={parts.rope} material={parts.ropeMat} castShadow receiveShadow />
      {[-0.85, 0, 0.85].map((x, i) => (
        <group
          key={x}
          ref={(el) => {
            shideRefs.current[i] = el;
          }}
          position={[x, 2.7 + Math.abs(x) * 0.07, 0.13]}
        >
          <mesh geometry={parts.shide} material={parts.paperMat} castShadow />
        </group>
      ))}
    </group>
  );
}
