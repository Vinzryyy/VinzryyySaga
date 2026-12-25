/**
 * Padang rumput Peta (kota pulih). Dulu dataran pulau hijau rata dengan
 * sedikit rumput, sementara Lorong Pohon sudah punya padang rumput.
 *
 * Helai GrassField seukuran kota mini (warga 0,6 unit → helai ±0,1),
 * lebih rapat di petak-petak, tapi tidak tumbuh di jalan dan alun-alun,
 * di atas batu pijakan, kolam, lantai bangunan, atau menutupi barang
 * temuan. Tempat bebas dibaca sekali dari scene (walkGrid, pita 0,03–0,6
 * di atas tanah) beberapa detik setelah kota tenang, dicicil ±4 ms per
 * frame; setelah itu rumput tumbuh pelan dari alun-alun ke tepi pulau.
 * Angin dan pendar ujung helai di GPU, satu draw call.
 */
import React, { useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import GrassField from '../kit/GrassField';
import { createGrowthUniforms } from '../kit/grow';
import { ISLAND_FLAT_R, islandGroundY } from './PetaIsland';
import { dekatKonser } from './linimasa/konser';
import { jalurDist } from './tanah';
import { petaPathMask } from './PetaPaths';
import { HIDDEN_DISCOVERY_DEFS } from './HiddenDiscoveries';
import { buildWalkGrid, createWalkGrid, sampleSdf } from './walk/walkGrid';
import { ISLAND_PATH, islandPathDist, stationFloorY, linimasaActive } from './linimasa/layout';

const MEADOW_GREENS = ['#667d3a', '#728641', '#5b7038', '#7f8b48', '#546a34', '#8c9350'];
const PUSAT = [0, 0];
const START_DELAY = 3.5;
const BUDGET_MS = 4;
const GROW_SPEED = 4.5;
const HIDDEN = HIDDEN_DISCOVERY_DEFS.map((d) => [d.pos[0], d.pos[2]]);
const R_MAX = ISLAND_FLAT_R - 0.4;

// Petak rapat-jarang yang lebar, supaya padang tidak rata seperti karpet.
const patch = (x, z) =>
  0.5 + 0.5 * (Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.47 - 0.6) * 0.6 + Math.sin(x * 1.3 - z * 1.1 + 2) * 0.4);

// Dev: ?meadow=0 mematikan padang (perbandingan performa).
const MEADOW_OFF = import.meta.env.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('meadow') === '0';

export default function PetaMeadow(props) {
  return MEADOW_OFF ? null : <Meadow {...props} />;
}

function Meadow({ isMobile = false, golden = 0 }) {
  const scene = useThree((s) => s.scene);
  const uniforms = useMemo(() => {
    const u = createGrowthUniforms();
    u.uWind.value = 0.22;
    u.uGrow.value = 0;
    return u;
  }, []);
  const job = useRef({ t: 0, gen: null, grid: null });
  const [field, setField] = useState(null);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.1);
    uniforms.uTime.value += d;
    uniforms.uGlow.value = 0.04 + 0.08 * (1 - golden);
    const j = job.current;
    if (field) {
      if (uniforms.uGrow.value < 40) uniforms.uGrow.value += d * GROW_SPEED;
      return;
    }
    j.t += d;
    if (j.t < START_DELAY) return;
    if (!j.gen) {
      j.grid = createWalkGrid();
      j.gen = buildWalkGrid(j.grid, scene, { stepHeight: 0.03, headroom: 0.6 });
    }
    const until = performance.now() + BUDGET_MS;
    let r;
    do r = j.gen.next();
    while (!r.done && performance.now() < until);
    if (!r.done) return;
    const grid = j.grid;
    const path = petaPathMask(grid.n, grid.cell, grid.half, 0);
    const lini = linimasaActive();
    const sample = (rng) => {
      const rr = Math.sqrt(rng()) * R_MAX;
      const a = rng() * Math.PI * 2;
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      if (rng() > 0.35 + 0.65 * patch(x, z)) return null;
      const i = Math.floor((x + grid.half) / grid.cell);
      const k = Math.floor((z + grid.half) / grid.cell);
      if (path[k * grid.n + i]) return null;
      // Jalan tanah ke jembatan Jalan Linimasa.
      if (lini && islandPathDist(x, z) < ISLAND_PATH.half + 0.05) return null;
      if (jalurDist(x, z) < 0.5 || dekatKonser(x, z, -0.1)) return null;
      // Peron dan lantai Stasiun Kota.
      if (lini && stationFloorY(x, z) !== null) return null;
      if (sampleSdf(grid, x, z) < 0.05) return null;
      for (const [hx, hz] of HIDDEN) if ((x - hx) ** 2 + (z - hz) ** 2 < 0.36) return null;
      return [x, z];
    };
    j.gen = null;
    j.grid = null;
    setField({ sample });
  });

  if (!field) return null;
  return (
    <group userData={{ walkIgnore: true }}>
      <GrassField
        count={isMobile ? 12000 : 46000}
        sample={field.sample}
        heightAt={islandGroundY}
        colors={MEADOW_GREENS}
        scale={0.42}
        seed={2026}
        uniforms={uniforms}
        growFrom={PUSAT}
        petak={8}
        jauh={22}
      />
    </group>
  );
}
