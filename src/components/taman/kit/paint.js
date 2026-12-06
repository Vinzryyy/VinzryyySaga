/**
 * Warna per verteks untuk geometri kit yang digabung jadi satu mesh
 * (satu material `vertexColors`, satu draw call). THREE.Color.set(hex)
 * mengubah sRGB ke ruang linear, jadi nilai yang ditulis sudah benar
 * untuk atribut `color`.
 */
import * as THREE from 'three';

const _c = new THREE.Color();
const _a = new THREE.Color();
const _b = new THREE.Color();

/** Satu warna untuk semua verteks. */
export function paint(g, hex) {
  _c.set(hex);
  return paintBy(g, () => _c);
}

/**
 * Warna per verteks dari fn(x, y, z, nx, ny, nz, i), yang mengembalikan
 * THREE.Color (boleh objek bersama; nilainya langsung disalin).
 */
export function paintBy(g, fn) {
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = fn(
      pos.getX(i),
      pos.getY(i),
      pos.getZ(i),
      nor ? nor.getX(i) : 0,
      nor ? nor.getY(i) : 1,
      nor ? nor.getZ(i) : 0,
      i,
    );
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Campuran dua warna hex (t dijepit 0..1), di objek bersama. */
export function mixHex(a, b, t) {
  const k = Math.min(1, Math.max(0, t));
  return _c.copy(_a.set(a)).lerp(_b.set(b), k);
}

/** Campurkan warna c (THREE.Color) ke hex b sebanyak t, di objek bersama. */
export function towardHex(c, b, t) {
  const k = Math.min(1, Math.max(0, t));
  if (c !== _c) _c.copy(c);
  return _c.lerp(_b.set(b), k);
}
