/**
 * Peta jarak ke garis pantai untuk shader air: air dangkal kehijauan dan buih
 * mengikuti semua daratan (kota, bulan sabit, Bandung) memakai tinggi tanah
 * yang sama dengan geometrinya.
 */
import * as THREE from 'three';
import { bandungInset, worldToBandung } from './linimasa/bandung';
import { landY } from './linimasa/layout';
import { WATER_Y, cityY } from './tanah';
import { edt1d } from './walk/edt';

/** Kotak peta: pojok (x, z) dan panjang sisinya. Di luarnya = laut lepas. */
export const SEA_BOX = { x: -54, z: -44, size: 100 };
/** Jarak (unit) pada nilai tekstur 0 dan 1; negatif = di darat. */
export const SEA_NEAR = -2;
export const SEA_FAR = 6;
const N = 320;
// Pantai Pulau Bandung berakhir sejauh ini dari tepi datarannya (pulau_bandung.py).
const BANDUNG_BEACH = 2.08;

export function isLand(x, z) {
  if (cityY(x, z) > WATER_Y || (landY(x, z) ?? -9) > WATER_Y) return true;
  const b = worldToBandung(x, z);
  return bandungInset(b.x, b.z) > -BANDUNG_BEACH;
}

function distance(mask, inside) {
  const g = new Float64Array(N * N);
  for (let i = 0; i < g.length; i++) g[i] = !!mask[i] === inside ? 0 : 1e9;
  const f = new Float64Array(N);
  const d = new Float64Array(N);
  const v = new Int32Array(N);
  const z = new Float64Array(N + 1);
  for (let pass = 0; pass < 2; pass++) {
    const [step, jump] = pass ? [1, N] : [N, 1];
    for (let a = 0; a < N; a++) {
      for (let i = 0; i < N; i++) f[i] = g[a * jump + i * step];
      edt1d(f, d, v, z, N);
      for (let i = 0; i < N; i++) g[a * jump + i * step] = d[i];
    }
  }
  return g;
}

export function buildSeaMap() {
  const cell = SEA_BOX.size / N;
  const mask = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) mask[j * N + i] = isLand(SEA_BOX.x + (i + 0.5) * cell, SEA_BOX.z + (j + 0.5) * cell) ? 1 : 0;
  const toLand = distance(mask, true);
  const toSea = distance(mask, false);
  const data = new Uint8Array(N * N);
  for (let i = 0; i < data.length; i++) {
    const s = (Math.sqrt(toLand[i]) - Math.sqrt(toSea[i])) * cell;
    data[i] = Math.round(Math.min(1, Math.max(0, (s - SEA_NEAR) / (SEA_FAR - SEA_NEAR))) * 255);
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
