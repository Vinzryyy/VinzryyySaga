/**
 * Properti cerita di padang Gerbang, dibangun ulang dengan kit:
 * papan penunjuk jalan, roda gerobak yang setengah terkubur, tempayan
 * retak, sisa pagar, dan tiga bunga yang bertahan di musim kering lalu
 * mekar saat gerbang dibuka.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { blobGeometry, merge, place, roundedBox, taperedTube } from '../kit/geometry';
import { townMaterial } from '../kit/materials';
import { makeRng, smoothstep } from '../kit/rng';
import { terrainHeight } from './layout';

const V = THREE.Vector3;

function useDisposeAll(parts) {
  useEffect(
    () => () => {
      Object.values(parts).forEach((p) => p?.dispose?.());
    },
    [parts],
  );
}

export function SignPost({ x, z, rot = 0 }) {
  const parts = useMemo(() => {
    const wood = merge([
      place(new THREE.CylinderGeometry(0.04, 0.055, 1.25, 8), { p: [0, 0.55, 0], r: [0, 0, 0.05] }),
      place(roundedBox(0.74, 0.3, 0.045, 0.015, 4, 2, 1), { p: [0.12, 1.0, 0], r: [0, 0, -0.08] }),
      place(new THREE.ConeGeometry(0.11, 0.16, 3), { p: [0.55, 0.97, 0], r: [0, 0, -0.08 - Math.PI / 2] }),
    ]);
    const ink = merge([
      place(roundedBox(0.42, 0.028, 0.006, 0.005), { p: [0.1, 1.04, 0.025], r: [0, 0, -0.08] }),
      place(roundedBox(0.3, 0.022, 0.006, 0.005), { p: [0.06, 0.97, 0.025], r: [0, 0, -0.08] }),
    ]);
    return {
      wood,
      ink,
      woodMat: townMaterial('#6b5340', { roughness: 0.95, amp: 0.26, dirt: 0.5, scale: 2.5, grime: 0.4 }),
      inkMat: townMaterial('#2a1f18', { roughness: 0.9, amp: 0.1 }),
    };
  }, []);
  useDisposeAll(parts);
  return (
    <group position={[x, terrainHeight(x, z), z]} rotation={[0, rot, 0]}>
      <mesh geometry={parts.wood} material={parts.woodMat} castShadow receiveShadow />
      <mesh geometry={parts.ink} material={parts.inkMat} />
    </group>
  );
}

export function WagonWheel({ x, z, rot = 0 }) {
  const parts = useMemo(() => {
    const pieces = [new THREE.TorusGeometry(0.55, 0.045, 8, 32), place(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), { r: [Math.PI / 2, 0, 0] })];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      pieces.push(place(new THREE.CylinderGeometry(0.018, 0.024, 0.48, 6), { p: [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0], r: [0, 0, a - Math.PI / 2] }));
    }
    return {
      wheel: merge(pieces),
      mat: townMaterial('#5a4532', { roughness: 0.95, amp: 0.25, dirt: 0.55, scale: 2.5 }),
    };
  }, []);
  useDisposeAll(parts);
  return (
    <mesh
      geometry={parts.wheel}
      material={parts.mat}
      position={[x, terrainHeight(x, z) + 0.12, z]}
      rotation={[Math.PI / 2.25, 0, rot]}
      castShadow
      receiveShadow
    />
  );
}

export function Urn({ x, z, rot = 0 }) {
  const parts = useMemo(() => {
    const profile = [
      [0.0, 0], [0.12, 0], [0.17, 0.06], [0.22, 0.2], [0.21, 0.32], [0.13, 0.43], [0.1, 0.48], [0.13, 0.52], [0.125, 0.54],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const body = new THREE.LatheGeometry(profile, 22);
    // Pecahan: potongan lengkung dari tempayan yang sama.
    const shard = (len) => new THREE.LatheGeometry(profile.slice(2, 5), 6, 0, len);
    return {
      body: merge([
        place(body, { p: [0, -0.04, 0], r: [0.35, 0, 0.18] }),
        place(shard(0.7), { p: [0.34, 0.02, 0.2], r: [1.45, 0.3, 0.5], s: 0.9 }),
        place(shard(0.5), { p: [-0.22, 0.01, 0.28], r: [1.3, -0.4, -0.3], s: 0.8 }),
      ]),
      mat: townMaterial('#9a5a3c', { roughness: 0.9, amp: 0.22, dirt: 0.6, scale: 2, grime: 0.5, side: THREE.DoubleSide }),
    };
  }, []);
  useDisposeAll(parts);
  return (
    <mesh
      geometry={parts.body}
      material={parts.mat}
      position={[x, terrainHeight(x, z), z]}
      rotation={[0, rot, 0]}
      castShadow
      receiveShadow
    />
  );
}

export function BrokenFence() {
  const parts = useMemo(() => {
    const rng = makeRng(17);
    const pieces = [];
    const posts = [
      [3.7, 8.6, 1.15],
      [4.5, 9.6, 1.0],
      [5.3, 10.6, 0.8],
      [6.1, 11.7, 0.55],
    ];
    posts.forEach(([x, z, h]) => {
      const y = terrainHeight(x, z);
      pieces.push(place(new THREE.CylinderGeometry(0.045, 0.06, h, 7), { p: [x, y + h / 2 - 0.05, z], r: [(rng() - 0.5) * 0.12, 0, (rng() - 0.5) * 0.16] }));
    });
    // Palang yang masih tergantung, melengkung karena lapuk.
    const [ax, az] = posts[0];
    const [bx, bz] = posts[1];
    const ya = terrainHeight(ax, az);
    pieces.push(
      taperedTube([new V(ax, ya + 0.78, az), new V((ax + bx) / 2, ya + 0.66, (az + bz) / 2), new V(bx, ya + 0.72, bz)], 0.035, 0.03, { segments: 8, radial: 6, lump: 0.05 }),
    );
    // Palang yang sudah jatuh.
    const fy = terrainHeight(5.2, 9.4);
    pieces.push(place(roundedBox(1.15, 0.06, 0.08, 0.02), { p: [5.2, fy + 0.03, 9.4], r: [0, 0.75, 0.04] }));
    return {
      fence: merge(pieces),
      mat: townMaterial('#6b5a4a', { roughness: 0.96, amp: 0.25, dirt: 0.5, scale: 2.5, grime: 0.45 }),
    };
  }, []);
  useDisposeAll(parts);
  return <mesh geometry={parts.fence} material={parts.mat} castShadow receiveShadow />;
}

const WILT = new THREE.Color('#a07a62');
const STEM_DRY = new THREE.Color('#7a6a40');
const STEM_GREEN = new THREE.Color('#5d7a34');

function LonelyFlower({ x, z, color, uniforms }) {
  const parts = useMemo(() => {
    const stem = taperedTube([new V(0, 0, 0), new V(0.02, 0.16, 0.01), new V(0.05, 0.3, 0)], 0.012, 0.008, { segments: 8, radial: 5, lump: 0 });
    const leaf = place(blobGeometry(0.05, 1.1, { detail: 1, amount: 0.1, squash: 0.25 }), { p: [0.05, 0.1, 0], r: [0, 0, -0.5], s: [1.6, 1, 0.7] });
    const petals = merge(
      Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return place(blobGeometry(0.04, i + 0.5, { detail: 1, amount: 0.08, squash: 0.3 }), {
          p: [Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045],
          r: [0, -a, 0],
          s: [1.5, 1, 0.9],
        });
      }),
    );
    const center = new THREE.SphereGeometry(0.022, 10, 8);
    return {
      green: merge([stem, leaf]),
      petals,
      center,
      greenMat: townMaterial('#7a6a40', { roughness: 0.85, amp: 0.12 }),
      petalMat: townMaterial('#a07a62', { roughness: 0.7, amp: 0.1, dirt: 0.05, side: THREE.DoubleSide }),
      centerMat: townMaterial('#e3b448', { roughness: 0.8, amp: 0.15 }),
    };
  }, []);
  useDisposeAll(parts);
  const bloom = useMemo(() => new THREE.Color(color), [color]);
  const head = useRef();
  const dist = Math.hypot(x, z);
  useFrame((state) => {
    const k = smoothstep(dist - 0.5, dist + 1.5, uniforms.uGrow.value);
    parts.petalMat.color.lerpColors(WILT, bloom, k);
    parts.greenMat.color.lerpColors(STEM_DRY, STEM_GREEN, k);
    if (head.current) {
      const breathe = 1 + Math.sin(state.clock.elapsedTime * 1.5 + x) * 0.03 * k;
      head.current.rotation.z = 0.9 * (1 - k) + 0.1; // layu menunduk → tegak
      head.current.scale.setScalar((0.85 + 0.4 * k) * breathe);
    }
  });
  return (
    <group position={[x, terrainHeight(x, z), z]}>
      <mesh geometry={parts.green} material={parts.greenMat} castShadow />
      <group ref={head} position={[0.05, 0.3, 0]}>
        <mesh geometry={parts.petals} material={parts.petalMat} />
        <mesh geometry={parts.center} material={parts.centerMat} />
      </group>
    </group>
  );
}

export function LonelyFlowers({ flowers, uniforms }) {
  return flowers.map((f) => <LonelyFlower key={`${f.x},${f.z}`} {...f} uniforms={uniforms} />);
}
