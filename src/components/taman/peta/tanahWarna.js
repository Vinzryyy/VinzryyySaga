/** Warna tanah menurut tinggi dan kemiringan: rumput, tanah liat, batu, pasir. */
import * as THREE from 'three';
import { smoothstep, wave3 } from '../kit/rng';

const SAND = new THREE.Color('#d9bd8c');
const WET = new THREE.Color('#a68c66');
const EARTH = new THREE.Color('#8a7146');
const ROCK = new THREE.Color('#7a7066');
const ROCK2 = new THREE.Color('#5f574f');
const _rock = new THREE.Color();

/** Kemiringan (naik per satuan mendatar) permukaan heightAt di (x, z). */
export function groundSlope(heightAt, x, z) {
  const e = 0.18;
  return Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
}

/** Campur `out` (warna rumput) menurut ketinggian y dan kemiringan. */
export function groundTint(x, z, y, slope, out) {
  const n = wave3(x * 0.9, 0.3, z * 0.9);
  // Pasir mulai sedikit di atas garis air, batasnya bergelombang.
  const sand = 1 - smoothstep(-1.24, -1.0, y + 0.12 * n);
  out.lerp(EARTH, smoothstep(0.42, 0.75, slope + 0.1 * n) * 0.5 * (1 - sand));
  if (sand > 0) out.lerp(SAND, sand);
  if (y < -1.56) out.lerp(WET, smoothstep(-1.56, -1.72, y));
  const rock = smoothstep(0.78, 1.15, slope + 0.12 * n);
  if (rock > 0) {
    // Lapisan batu mendatar yang bergelombang pelan.
    _rock.copy(ROCK).lerp(ROCK2, 0.5 + 0.5 * Math.sin(y * 9 + n * 3));
    out.lerp(_rock, rock);
  }
  return out;
}
