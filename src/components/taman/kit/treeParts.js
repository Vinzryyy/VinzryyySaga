/**
 * Bagian pohon, batu dan semak kit untuk ruangan lama: geometri yang
 * dibagi bersama (dibuat sekali, disimpan di cache modul, tidak pernah
 * di-dispose) dan dipasang lewat prop: <mesh geometry={kitCrown(...)}>.
 * R3F tidak men-dispose geometri yang diberikan lewat prop, jadi aman
 * dipakai puluhan pohon sekaligus.
 *
 * Ukuran mengikuti primitif lama supaya posisi benda lain (burung hantu
 * di puncak tajuk, dahan ayunan) tidak bergeser:
 * - kitTrunk: dari y = 0 sampai `height` (silinder lama berpusat di h/2).
 * - kitCrown: berpusat di titik asal, puncaknya tepat di y = radius.
 * - kitRock: muat di kotak 1×1×1 seperti <boxGeometry args={[1,1,1]}>.
 */
import * as THREE from 'three';
import { makeRng } from './rng';
import { blobGeometry, merge, place, rockGeometry, taperedTube } from './geometry';

const V = THREE.Vector3;
const cache = new Map();
function memo(key, build) {
  let g = cache.get(key);
  if (!g) {
    g = build();
    cache.set(key, g);
  }
  return g;
}

/** Batang lancip benjol dengan akar menjalar dan pangkal dahan ke tajuk. */
export function kitTrunk({ height = 1.8, r0 = 0.12, r1 = 0.07, seed = 1, branches = 3, lean = 0.12 } = {}) {
  return memo(`trunk:${height}:${r0}:${r1}:${seed}:${branches}:${lean}`, () => {
    const rng = makeRng(seed * 131 + 7);
    const lx = (rng() - 0.5) * lean * height;
    const lz = (rng() - 0.5) * lean * height;
    const top = new V(lx, height, lz);
    const parts = [
      taperedTube(
        [new V(0, -0.05 * height, 0), new V(lx * 0.2, height * 0.35, lz * 0.25), new V(lx * 0.65, height * 0.7, lz * 0.6), top],
        r0,
        r1,
        { segments: 12, radial: 9, lump: 0.08 },
      ),
    ];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + rng();
      const rr = r0 * (2.2 + rng());
      parts.push(
        taperedTube(
          [new V(0, r0 * 1.6, 0), new V(Math.cos(a) * rr * 0.5, r0 * 0.45, Math.sin(a) * rr * 0.5), new V(Math.cos(a) * rr, -r0 * 0.3, Math.sin(a) * rr)],
          r0 * 0.5,
          r0 * 0.12,
          { segments: 5, radial: 6, lump: 0.05 },
        ),
      );
    }
    for (let b = 0; b < branches; b++) {
      const a = (b / branches) * Math.PI * 2 + rng() * 0.8;
      const len = height * (0.22 + rng() * 0.12);
      const start = new V(lx * 0.8, height * (0.76 + rng() * 0.1), lz * 0.8);
      const end = start.clone().add(new V(Math.cos(a) * len, len * 0.9, Math.sin(a) * len));
      const mid = start.clone().lerp(end, 0.5).add(new V(0, len * 0.08, 0));
      parts.push(taperedTube([start, mid, end], r1 * 0.8, r1 * 0.3, { segments: 6, radial: 6, lump: 0.05 }));
    }
    const g = merge(parts);
    g.computeBoundingSphere();
    return g;
  });
}

/** Tajuk rimbun dari beberapa gumpalan; puncaknya tepat di y = radius. */
export function kitCrown({ radius = 0.8, seed = 1, lobes = 5, detail = 4, squash = 0.92 } = {}) {
  return memo(`crown:${radius}:${seed}:${lobes}:${detail}:${squash}`, () => {
    const rng = makeRng(seed * 977 + 3);
    const parts = [blobGeometry(radius * 0.78, seed, { detail, amount: 0.12, squash })];
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2 + rng() * 0.6;
      const el = (rng() - 0.35) * 0.9;
      const d = radius * (0.42 + rng() * 0.12);
      const r = radius * (0.42 + rng() * 0.14);
      parts.push(
        place(blobGeometry(r, seed + i * 1.7, { detail: Math.max(2, detail - 1), amount: 0.14, squash }), {
          p: [Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d * 0.8, Math.sin(a) * Math.cos(el) * d],
        }),
      );
    }
    const g = merge(parts);
    g.computeBoundingBox();
    const s = radius / Math.max(1e-6, g.boundingBox.max.y);
    g.scale(s, s, s);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  });
}

/** Satu gumpalan (semak, bunga besar, awan kecil). */
export function kitBlob(radius = 0.4, seed = 1, { detail = 3, amount = 0.16, squash = 0.88 } = {}) {
  return memo(`blob:${radius}:${seed}:${detail}:${amount}:${squash}`, () => {
    const g = blobGeometry(radius, seed, { detail, amount, squash });
    g.computeBoundingSphere();
    return g;
  });
}

/** Batu kasar yang dipaskan ke kotak 1×1×1 (pengganti kotak berskala). */
export function kitRock(seed = 1, { detail = 2, amount = 0.24 } = {}) {
  return memo(`rock:${seed}:${detail}:${amount}`, () => {
    const g = rockGeometry(0.5, seed, { detail, amount, flatten: 1 });
    g.computeBoundingBox();
    const b = g.boundingBox;
    const c = b.getCenter(new V());
    const size = b.getSize(new V());
    g.translate(-c.x, -c.y, -c.z);
    g.scale(1 / size.x, 1 / size.y, 1 / size.z);
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  });
}
