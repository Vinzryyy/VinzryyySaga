/**
 * Torii kit: tiang merah berpangkal hitam, nuki dengan pasak, gakuzuka,
 * shimaki dan kasagi melengkung, plakat gaku berbingkai emas dengan
 * lambang aprikot. Dibangun di skala Menara Jam (tinggi 4,75 m, setengah
 * bentang `half` dari sumbu ke tiang); Peta memakai geometri yang sama
 * dengan skala grup 0,28 (tiang di ±0,55, sama dengan torii kayu lama).
 *
 * Hasil: { red, black, plaque, crest }, satu geometri berwarna per
 * verteks untuk tiap material.
 */
import * as THREE from 'three';
import { bendX, merge, place, roundedBox } from './geometry';
import { paint } from './paint';
import { flowerHeadGeometry } from './flowerHead';

const KEEP = ['position', 'normal', 'color'];
export const TORII_VERMILION = '#c4442c';
export const TORII_BLACK = '#211b17';

export function toriiGeometry({ half = 1.95 } = {}) {
  const red = [];
  const black = [];
  const H = 4.75;
  const span = half * 2;
  for (const sx of [-1, 1]) {
    const x = sx * half;
    red.push(place(new THREE.CylinderGeometry(0.155, 0.185, H, 22), { p: [x, H / 2, 0], r: [0, 0, sx * 0.016] }));
    black.push(place(new THREE.CylinderGeometry(0.215, 0.235, 0.44, 22), { p: [x, 0.22, 0] }));
    black.push(place(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 22), { p: [x, 0.47, 0] }));
    // Pasak (kusabi) di sambungan nuki.
    red.push(place(roundedBox(0.09, 0.2, 0.2, 0.015), { p: [x + sx * 0.24, 3.55, 0] }));
  }
  red.push(place(roundedBox(span + 0.9, 0.24, 0.15, 0.03, 10), { p: [0, 3.55, 0] }));
  red.push(place(roundedBox(0.22, 0.5, 0.13, 0.02), { p: [0, 3.92, 0] }));
  const shimaki = roundedBox(span + 1.3, 0.2, 0.3, 0.03, 20);
  bendX(shimaki, 0.1, (span + 1.3) / 2);
  red.push(place(shimaki, { p: [0, 4.26, 0] }));
  const kasagi = roundedBox(span + 2.0, 0.24, 0.42, 0.04, 24);
  bendX(kasagi, 0.34, (span + 2.0) / 2);
  black.push(place(kasagi, { p: [0, 4.5, 0] }));
  // Plakat gaku: papan gelap berbingkai emas dengan lambang aprikot.
  const plaque = paint(place(roundedBox(0.44, 0.6, 0.05, 0.015), { p: [0, 3.92, 0.1] }), '#2a2018');
  const frame = paint(place(roundedBox(0.5, 0.66, 0.035, 0.012), { p: [0, 3.92, 0.085] }), '#b48a3c');
  // flowerHeadGeometry di-cache kit: salin dulu sebelum digeser dan digabung.
  const crest = place(flowerHeadGeometry('#d2a24c', '#e8c27a').clone(), { p: [0, 3.95, 0.135], r: [Math.PI / 2, 0, 0], s: 0.12 });
  return {
    red: merge(red.map((g) => paint(g, TORII_VERMILION)), KEEP),
    black: merge(black.map((g) => paint(g, TORII_BLACK)), KEEP),
    plaque: merge([plaque, frame], KEEP),
    crest: merge([crest], KEEP),
  };
}
