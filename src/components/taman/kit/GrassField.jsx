/**
 * Padang rumput instanced untuk ruangan mana pun (satu draw call).
 * Helai kerucut tiga sisi yang ujungnya melengkung, bergoyang di GPU.
 *
 * sample(rng) → [x, z] atau null (ditolak); dipanggil sampai `count`
 * helai terkumpul (maks. count × 6 percobaan). heightAt(x, z) → y tanah.
 * Tanpa `uniforms` rumput selalu sudah tumbuh dan angin jalan sendiri.
 */
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from './rng';
import { townMaterial } from './materials';
import { createGrowthUniforms } from './grow';
import GrowInstances from './GrowInstances';

export const GRASS_GREEN = ['#5f7f34', '#748f3d', '#8d9a48', '#56732f', '#6b8a3a'];

export default function GrassField({
  count = 4000,
  sample,
  heightAt = () => 0,
  colors = GRASS_GREEN,
  scale = 1,
  seed = 9,
  uniforms: external,
  growFrom = null,
  glow = 0.14,
}) {
  const own = useMemo(() => {
    const u = createGrowthUniforms();
    u.uGrow.value = 1e4;
    u.uGlow.value = glow;
    return u;
  }, [glow]);
  useFrame((_, delta) => {
    if (!external) own.uTime.value += delta;
  });
  const uniforms = external || own;

  const parts = useMemo(() => {
    const rng = makeRng(seed);
    const items = [];
    for (let tries = 0; items.length < count && tries < count * 6; tries++) {
      const p = sample(rng);
      if (!p) continue;
      const [x, z] = p;
      const s = (0.6 + rng() * 0.65) * scale;
      items.push({
        x,
        y: heightAt(x, z) - 0.01 * scale,
        z,
        s,
        sy: s * (0.7 + rng() * 0.8),
        ry: rng() * 6.283,
        rx: (rng() - 0.5) * 0.35,
        rz: (rng() - 0.5) * 0.35,
        color: colors[Math.floor(rng() * colors.length)],
        grow: growFrom ? Math.hypot(x - growFrom[0], z - growFrom[1]) + rng() * 1.2 : -1000,
      });
    }
    const g = new THREE.ConeGeometry(0.024, 0.26, 3, 2, true);
    g.translate(0, 0.13, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 0.26;
      pos.setX(i, pos.getX(i) + 0.05 * y * y);
    }
    g.computeVertexNormals();
    return {
      geometry: g,
      material: townMaterial('#ffffff', { roughness: 0.88, amp: 0.12, dirt: 0.15, scale: 3 }),
      items,
    };
    // sample/heightAt dianggap stabil (fungsi modul atau useCallback).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, scale, seed, colors]);

  return (
    <GrowInstances
      {...parts}
      mode="blade"
      uniforms={uniforms}
      growOptions={{ dryColor: '#9c7a4f', bladeHeight: 0.26 }}
    />
  );
}
