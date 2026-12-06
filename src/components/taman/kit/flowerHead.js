/**
 * Kepala bunga lima kelopak dengan putik kuning, menghadap ke atas dan
 * sedikit mangkuk. Jari-jari luar = 1 (diskalakan per bunga).
 *
 * Dulu bunga di Peta = bola polos di ujung tangkai; di tinggi mata
 * tangkainya hilang di rumput dan yang tersisa bola merah muda melayang.
 * Satu geometri per warna kelopak (warna per verteks), disimpan di cache
 * modul dan dipakai bersama (R3F tidak men-dispose geometri lewat prop).
 * ±380 segitiga per bunga: kecil di layar, jadi segmen bola dihemat.
 */
import * as THREE from 'three';
import { merge, place } from './geometry';

const cache = new Map();
const _c = new THREE.Color();

function paint(g, hex) {
  _c.set(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = _c.r;
    arr[i * 3 + 1] = _c.g;
    arr[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

export function flowerHeadGeometry(petalColor, centerColor = '#f2c25a') {
  const key = `${petalColor}|${centerColor}`;
  let g = cache.get(key);
  if (g) return g;
  const parts = [];
  const petals = 5;
  for (let k = 0; k < petals; k++) {
    const a = (k / petals) * Math.PI * 2;
    const petal = new THREE.SphereGeometry(0.5, 8, 5);
    petal.scale(0.62, 0.16, 1);
    // Kelopak menjulur keluar dan sedikit naik (bunga bermangkuk).
    petal.translate(0, 0, 0.5);
    petal.rotateX(-0.32);
    petal.rotateY(a);
    parts.push(paint(petal, petalColor));
  }
  const center = new THREE.SphereGeometry(0.3, 8, 5);
  center.scale(1, 0.62, 1);
  parts.push(paint(place(center, { p: [0, 0.05, 0] }), centerColor));
  g = merge(parts, ['position', 'normal', 'color']);
  g.computeBoundingSphere();
  cache.set(key, g);
  return g;
}
