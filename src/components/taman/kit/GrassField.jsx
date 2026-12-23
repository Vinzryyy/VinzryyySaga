/**
 * Padang rumput instanced untuk ruangan mana pun (satu draw call).
 * Helai kerucut tiga sisi yang ujungnya melengkung, bergoyang di GPU.
 *
 * sample(rng) → [x, z] atau null (ditolak); dipanggil sampai `count`
 * helai terkumpul (maks. count × 6 percobaan). heightAt(x, z) → y tanah.
 * `petak` (unit): padang dipotong per petak persegi, jadi petak di luar
 * pandangan tidak digambar. `jauh`: saat kamera di dekat tanah, petak yang
 * lebih jauh dari ini juga dilewati.
 * Tanpa `uniforms` rumput selalu sudah tumbuh dan angin jalan sendiri.
 */
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from './rng';
import { townMaterial } from './materials';
import { createGrowthUniforms } from './grow';
import GrowInstances from './GrowInstances';

export const GRASS_GREEN = ['#5f7f34', '#748f3d', '#8d9a48', '#56732f', '#6b8a3a'];

const GROW_OPTIONS = { dryColor: '#9c7a4f', bladeHeight: 0.26 };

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
  petak = 0,
  jauh = 0,
}) {
  const own = useMemo(() => {
    const u = createGrowthUniforms();
    u.uGrow.value = 1e4;
    u.uGlow.value = glow;
    return u;
  }, [glow]);
  const refs = useRef([]);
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
    const kelompok = new Map();
    for (const it of items) {
      const k = petak ? `${Math.floor(it.x / petak)},${Math.floor(it.z / petak)}` : '';
      if (!kelompok.has(k)) kelompok.set(k, []);
      kelompok.get(k).push(it);
    }
    return [...kelompok].map(([key, isi], i) => {
      let r = 0;
      const x = isi.reduce((s, it) => s + it.x, 0) / isi.length;
      const z = isi.reduce((s, it) => s + it.z, 0) / isi.length;
      for (const it of isi) r = Math.max(r, Math.hypot(it.x - x, it.z - z));
      return {
        key,
        x,
        z,
        r,
        set: {
          // Tumbuh per helai disimpan di geometri, jadi tiap petak punya salinannya.
          geometry: i ? g.clone() : g,
          material: townMaterial('#ffffff', { roughness: 0.88, amp: 0.12, dirt: 0.15, scale: 3 }),
          items: isi,
        },
      };
    });
    // sample/heightAt dianggap stabil (fungsi modul atau useCallback).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, scale, seed, colors, petak]);

  useFrame(({ camera }, delta) => {
    if (!external) own.uTime.value += delta;
    if (!jauh) return;
    const { x, y, z } = camera.position;
    parts.forEach((p, i) => {
      const o = refs.current[i];
      if (o) o.visible = y > 6 || Math.hypot(p.x - x, p.z - z) - p.r < jauh;
    });
  });

  return parts.map((p, i) => (
    <group
      key={p.key}
      ref={(o) => {
        refs.current[i] = o;
      }}
    >
      <GrowInstances {...p.set} mode="blade" uniforms={uniforms} growOptions={GROW_OPTIONS} />
    </group>
  ));
}
