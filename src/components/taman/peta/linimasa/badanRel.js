/** Tinggi rel dan cara meletakkan badan kereta di atasnya (dipakai kereta dan penumpangnya). */
import * as THREE from 'three';
import { DECK_Y, landY, railAt, railOverWater } from './layout';

const RAIL_TOP = 0.085; // puncak besi rel di atas railBaseY (lihat buildRail)
export const CAR_BOGIE = 0.85;
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/** Tinggi dasar rel di titik p (dek jembatan di atas air, tanah di darat). */
export function railBaseY(p) {
  return railOverWater(p) ? DECK_Y + 0.04 : Math.max(0, landY(p.x, p.z) ?? 0) + 0.01;
}

/** Letakkan badan sepanjang rel dari dua titik tumpu (as/bogie) supaya pas di tikungan. */
export function placeOnRail(o, s, half, f) {
  const pa = railAt(s + half * f);
  const pb = railAt(s - half * f);
  _a.set(pa.x, railBaseY(pa) + RAIL_TOP, pa.z);
  _b.set(pb.x, railBaseY(pb) + RAIL_TOP, pb.z);
  o.position.copy(_a).add(_b).multiplyScalar(0.5);
  o.rotation.set(0, Math.atan2(_a.x - _b.x, _a.z - _b.z), 0);
  o.rotateX(-Math.atan2(_a.y - _b.y, Math.hypot(_a.x - _b.x, _a.z - _b.z)));
}
