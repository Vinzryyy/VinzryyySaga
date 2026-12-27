/**
 * Kepulauan Kereta Kenangan: empat pulau bab perjalanan Eli di seberang
 * selat (ELI_TIMELINE, 2018 → kelulusan 2026), satu rel kereta kecil dari
 * Stasiun Kota sampai Terminal Senja. Tata letak di ./layout.js.
 *
 * TAHAP KASAR: rel, jembatan, stasiun, bangunan bab dan kereta masih balok
 * kode (blockout) untuk menguji skala, rute, dan cerita; nanti diganti
 * model Blender. Yang sudah model Blender (scripts/blender/linimasa.py):
 * penanda momen, lentera, dan isi Terminal Senja.
 *
 * Tampil saat kota pulih; selama tampil, tanah dan batas berdiri mode
 * jalan kaki ikut menyertakannya (setLinimasaActive).
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BakedPiece, BakedPropsProvider, useBakedPiece, useBakedProps } from '../../kit/BakedProps';
import { dindingTua } from './bahanKota';
import { getKisahRead, subscribeKisahRead } from './kisahRead';
import { NAMA_LANDMARKS } from './namaStasiun';
import PapanNama from './PapanNama';
import PapanStasiun from './PapanStasiun';
import Penumpang from './Penumpang';
import { uLampu } from './kabin';
import PunggungPapan from './PunggungPapan';
import HiasanSenja from './HiasanSenja';
import { JADWAL, POSTER, fontsReady, inkTexture } from './papanTeks';
import { getIslandLoad, getIslandNear, makeIslandLoader, resetIslandLoad, subscribeIslandLoad } from './islandLoad';
import { availableOf, getLentera, subscribeLentera } from './lenteraHarapan';
import { BANDUNG } from './bandung';
import { CAR_OFF, SPEED, jamKereta, posisiKereta, trainS } from './jadwalKereta';
import { CAR_BOGIE, placeOnRail, railBaseY } from './badanRel';
import JalanKonser from './JalanKonser';
import { CeritaTunas, KotaTunas, LangitTunas } from './PulauTunas';
import { LANTAI_MIMPI } from './jejakMimpi';
import { CeritaLangit } from './PulauLangit';
import { CeritaMimpi } from './PulauMimpi';
import { TamanMain } from './TamanMain';
import { CeritaSenja } from './PulauSenja';
import { CeritaSorot, KonserSorot } from './PulauSorot';
import { dekatPanggung, diLapang, diUndakan, tanjakanDist } from './sorotTata';
import { diKota } from './tunasTata';
import JejakKecil from './JejakKecil';
import KembangApi from './KembangApi';
import LenteraKota from './LenteraKota';
import MimbarBuku from './MimbarBuku';
import PulauBandung from './PulauBandung';
import TamanPulau from './TamanPulau';
import TanahBaru from './TanahBaru';
import { nightOf, townHour } from '../dayClock';
import { SEABED_Y, WATER_Y, cityY, dekY, jalurDist } from '../tanah';
import { groundSlope, groundTint } from '../tanahWarna';
import { dekatKonser, dibawahPanggung } from './konser';
import { setapakDist } from './letakTaman';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { townMaterial } from '../../kit/materials';
import { withNatureDetail } from '../../kit/natureDetail';
import GrassField from '../../kit/GrassField';
import { createGrowthUniforms } from '../../kit/grow';
import { makeRng } from '../../kit/rng';
import {
  DECK_Y,
  ISLANDS,
  ISLAND_PATH,
  LANDMARKS,
  LINIMASA,
  RAIL,
  RAIL_LENGTH,
  STATIONS,
  SUN,
  TERRACE,
  TERRACE_ITEMS,
  landY,
  linimasaSdf,
  railAt,
  railDist,
  stationUnder,
  railOverWater,
  setLinimasaActive,
} from './layout';

const C = {
  meadow: new THREE.Color('#6a8838'),
  outer: new THREE.Color('#5a7436'),
  dry: new THREE.Color('#8c8a4a'),
  lip: new THREE.Color('#4d5a30'),
  soilTop: new THREE.Color('#6b4c34'),
  clay: new THREE.Color('#9a7650'),
  clay2: new THREE.Color('#80603f'),
  foot: new THREE.Color('#5e4634'),
  shelf: new THREE.Color('#5c7036'),
  sand: new THREE.Color('#d9bd8c'),
  wet: new THREE.Color('#a68c66'),
  rock: new THREE.Color('#6f675d'),
  ballast: new THREE.Color('#8a8172'),
  ballast2: new THREE.Color('#6e675c'),
  pathEdge: new THREE.Color('#87714d'),
  pathMid: new THREE.Color('#a3875b'),
  pathWorn: new THREE.Color('#b69b6e'),
};
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const wave = (x, z) => Math.sin(x * 0.53 + 1.3) * Math.cos(z * 0.47 - 0.6) * 0.6 + Math.sin(x * 1.3 - z * 1.1 + 2) * 0.4;

// ------------------------------------------------------------ daratan

const TUNAS = ISLANDS.find((i) => i.id === 'tunas');
const SOROT = ISLANDS.find((I) => I.id === 'sorot');
/** Pulau bab berumput halus sendiri: 1 di tengahnya. */
const [LANGIT, MIMPI] = ['langit', 'mimpi'].map((id) => ISLANDS.find((I) => I.id === id));
const diTunas = (x, z) => Math.max(1 - smooth(6.2, 8, Math.hypot(x - LANGIT.x, z - LANGIT.z)), 1 - smooth(6.2, 8, Math.hypot(x - MIMPI.x, z - MIMPI.z)), 1 - smooth(5.6, 7.4, Math.hypot(x - TUNAS.x, z - TUNAS.z)), 1 - smooth(5.9, 7.2, Math.hypot(x - SOROT.x, z - SOROT.z)));
const RUMPUT_KOTA = new THREE.Color('#59633a');
const TANAH_KOTA = new THREE.Color('#6b5b45');
/** Lapangan penonton dan tanjakan seratus lampu di Pulau Sorot. */
const terinjak = (x, z) => (dekatPanggung(x, z) ? Math.max(1 - smooth(0.2, 0.42, tanjakanDist(x, z)), diUndakan(x, z, 0.04) ? 0.7 : 0, diLapang(x, z, 0.05) ? 0.62 : 0) : 0);
/** Tanah kota: rumput kusam, terinjak dan bertanah di dekat trotoar. */
function tanahKota(x, z, out) {
  // Di antara pulau dan di lereng luar: sebagian saja, menipis ke arah kota.
  const k = Math.max(diTunas(x, z), 0.62 * smooth(20, 26, Math.hypot(x, z))) * smooth(0.62, 0.86, railDist(x, z));
  if (k <= 0) return out;
  const w = 0.5 + 0.5 * wave(x * 2.3 + 1, z * 2.3 - 4);
  const injak = Math.max(diKota(x, z, 0.24) ? 0.75 : 0, terinjak(x, z), 1 - smooth(0.36, 0.62, setapakDist(x, z)), 0.55 * smooth(0.6, 0.95, w));
  return out.lerp(RUMPUT_KOTA.clone().multiplyScalar(0.82 + 0.3 * w).lerp(TANAH_KOTA, injak), k * 0.92);
}
function landColor(x, z, d, y, out) {
  if (d <= 0.02) {
    out.copy(C.meadow).lerp(C.outer, 0.35 + 0.35 * Math.sin(x * 0.2 + z * 0.17));
    out.lerp(C.dry, smooth(0.35, 0.8, wave(x, z)) * 0.4);
    out.multiplyScalar(0.94 + 0.12 * (0.5 + 0.5 * wave(x * 1.7 + 3, z * 1.7 - 2)));
    // Badan rel: kerikil.
    const k = 1 - smooth(0.62, 0.86, railDist(x, z));
    if (k > 0) out.lerp(C.ballast.clone().lerp(C.ballast2, 0.5 + 0.5 * Math.sin(x * 11.3 + z * 9.7)), k);
    // Jalan setapak dari stasiun ke tempat-tempat di pulau.
    const s = d < -0.2 ? 1 - smooth(0.16, 0.34, setapakDist(x, z)) : 0;
    if (s > 0) out.lerp(C.pathMid.clone().lerp(C.pathWorn, 0.5 + 0.5 * Math.sin(x * 7.1 + z * 5.3)), s * 0.9);
    out.multiplyScalar(1 - 0.12 * smooth(-0.9, 0, d));
    return tanahKota(x, z, out);
  }
  out.copy(C.meadow).lerp(C.outer, 0.35 + 0.35 * Math.sin(x * 0.2 + z * 0.17));
  out.lerp(C.dry, smooth(0.35, 0.8, wave(x, z)) * 0.4);
  out.multiplyScalar(0.94 + 0.12 * (0.5 + 0.5 * wave(x * 1.7 + 3, z * 1.7 - 2)));
  tanahKota(x, z, out);
  return groundTint(x, z, y, groundSlope(landOr, x, z), out);
}
const landOr = (x, z) => landY(x, z) ?? SEABED_Y;

function buildLand() {
  const cell = 0.16;
  // Kotak bulan sabit sampai garis air.
  const x0 = -48;
  const z0 = -17; // termasuk tanjung Panggung Terakhir
  const nx = Math.round(52 / cell) + 1;
  const nz = Math.round(63 / cell) + 1;
  const h = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) h[j * nx + i] = landOr(x0 + i * cell, z0 + j * cell);
  }
  const map = new Int32Array(nx * nz).fill(-1);
  const pos = [];
  const col = [];
  const index = [];
  const flat = [];
  const tmp = new THREE.Color();
  const vert = (i, j) => {
    const k = j * nx + i;
    if (map[k] >= 0) return map[k];
    const x = x0 + i * cell;
    const z = z0 + j * cell;
    const y = h[k];
    pos.push(x, y, z);
    landColor(x, z, linimasaSdf(x, z), y, tmp);
    col.push(tmp.r, tmp.g, tmp.b);
    map[k] = pos.length / 3 - 1;
    if (y === 0) flat.push(map[k]);
    return map[k];
  };
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const k = j * nx + i;
      // Air tidak tembus pandang: dasar laut tidak perlu digambar.
      if (Math.max(h[k], h[k + 1], h[k + nx], h[k + nx + 1]) < WATER_Y - 0.25) continue;
      const a = vert(i, j);
      const b = vert(i + 1, j);
      const c = vert(i + 1, j + 1);
      const e = vert(i, j + 1);
      index.push(a, e, b, b, e, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (const v of flat) n.setXYZ(v, 0, 1, 0);
  g.computeBoundingSphere();
  return g;
}

/** Jalan tanah di dataran pulau utama: Gerbang → Stasiun Kota. */
function buildIslandPath() {
  const a = new THREE.Vector2(ISLAND_PATH.from[0], ISLAND_PATH.from[1]);
  const b = new THREE.Vector2(ISLAND_PATH.to[0], ISLAND_PATH.to[1]);
  const dir = b.clone().sub(a).normalize();
  const nrm = new THREE.Vector2(-dir.y, dir.x);
  const steps = Math.ceil(a.distanceTo(b) / 0.3);
  const K = [-1, -0.52, 0, 0.52, 1];
  const A = [0, 0.9, 1, 0.9, 0];
  const CC = [C.pathEdge, C.pathMid, C.pathWorn, C.pathMid, C.pathEdge];
  const rng = makeRng(2026);
  const pos = [];
  const col = [];
  const nor = [];
  const index = [];
  const tmp = new THREE.Color();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w = 0.5 + 0.1 * t;
    const px = a.x + (b.x - a.x) * t;
    const pz = a.y + (b.y - a.y) * t;
    const fade = smooth(0, 0.08, t);
    K.forEach((k, j) => {
      pos.push(px + nrm.x * k * w, 0.012, pz + nrm.y * k * w);
      nor.push(0, 1, 0);
      tmp.copy(CC[j]).multiplyScalar(1 + (rng() - 0.5) * 0.12);
      col.push(tmp.r, tmp.g, tmp.b, A[j] * fade);
    });
    if (i < steps) {
      const o = i * 5;
      for (let j = 0; j < 4; j++) index.push(o + j, o + j + 1, o + j + 5, o + j + 1, o + j + 6, o + j + 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
}

function LinimasaLand() {
  const land = useMemo(() => buildLand(), []);
  const path = useMemo(() => buildIslandPath(), []);
  const landMat = useMemo(
    () =>
      withNatureDetail(townMaterial('#ffffff', { roughness: 0.95, amp: 0.12, dirt: 0.25, scale: 0.8, vertexColors: true }), 'tanah-detail', {
        scale: 0.55,
        amp: 0.5,
        bump: 0.012,
        far: 10,
      }),
    [],
  );
  const pathMat = useMemo(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
    [],
  );
  useEffect(
    () => () => {
      land.dispose();
      path.dispose();
      landMat.dispose();
      pathMat.dispose();
    },
    [land, path, landMat, pathMat],
  );
  return (
    <group userData={{ walkIgnore: true }}>
      <mesh geometry={land} material={landMat} receiveShadow userData={{ noCast: true, walkIgnore: true }} />
      <mesh geometry={path} material={pathMat} renderOrder={1} userData={{ noCast: true, walkIgnore: true }} />
    </group>
  );
}

// ------------------------------------------------------------ balok (blockout)

/**
 * Penumpuk geometri sederhana berwarna per verteks: kotak, prisma atap,
 * silinder, dalam satu BufferGeometry tak berindeks dengan tumpukan frame.
 */
class Blocks {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.m = new THREE.Matrix4();
    this.stack = [];
  }

  push(m) {
    this.stack.push(this.m.clone());
    this.m = this.m.clone().multiply(m);
    return this;
  }

  pop() {
    this.m = this.stack.pop();
    return this;
  }

  /** Frame lokal: posisi (x, y, z) lalu putaran yaw. */
  at(x, y, z, yaw = 0) {
    return this.push(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
  }

  tri(a, b, c, color) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (const p of [a, b, c]) {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(n.x, n.y, n.z);
      this.col.push(color.r, color.g, color.b);
    }
  }

  quad(a, b, c, d, color) {
    this.tri(a, b, c, color);
    this.tri(a, c, d, color);
  }

  /** Kotak berpusat (x, z), alas di y, ukuran (sx, sy, sz). */
  box(x, y, z, sx, sy, sz, color) {
    const col = new THREE.Color(color);
    const m = this.m.clone().multiply(new THREE.Matrix4().setPosition(x, y, z));
    const v = (px, py, pz) => new THREE.Vector3(px * sx * 0.5, py * sy, pz * sz * 0.5).applyMatrix4(m);
    const p = [v(-1, 0, -1), v(1, 0, -1), v(1, 0, 1), v(-1, 0, 1), v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1)];
    this.quad(p[4], p[7], p[6], p[5], col);
    this.quad(p[0], p[1], p[2], p[3], col);
    this.quad(p[3], p[2], p[6], p[7], col);
    this.quad(p[1], p[0], p[4], p[5], col);
    this.quad(p[2], p[1], p[5], p[6], col);
    this.quad(p[0], p[3], p[7], p[4], col);
    return this;
  }

  /** Atap pelana: bubungan sejajar x, panjang sx, lebar sz, tinggi h. */
  gable(x, y, z, sx, sz, h, color) {
    const col = new THREE.Color(color);
    const m = this.m.clone().multiply(new THREE.Matrix4().setPosition(x, y, z));
    const v = (px, py, pz) => new THREE.Vector3(px, py, pz).applyMatrix4(m);
    const a = sx / 2;
    const b = sz / 2;
    const r0 = v(-a, h, 0);
    const r1 = v(a, h, 0);
    this.quad(v(-a, 0, b), v(a, 0, b), r1, r0, col);
    this.quad(v(a, 0, -b), v(-a, 0, -b), r0, r1, col);
    this.tri(v(-a, 0, -b), v(-a, 0, b), r0, col);
    this.tri(v(a, 0, b), v(a, 0, -b), r1, col);
    this.quad(v(-a, 0, -b), v(a, 0, -b), v(a, 0, b), v(-a, 0, b), col);
    return this;
  }

  /** Silinder sepanjang +y lokal (alas di y), jari-jari r0 bawah / r1 atas. */
  cyl(x, y, z, r0, r1, h, color, seg = 10) {
    const col = new THREE.Color(color);
    const m = this.m.clone().multiply(new THREE.Matrix4().setPosition(x, y, z));
    const v = (r, a, py) => new THREE.Vector3(Math.cos(a) * r, py, Math.sin(a) * r).applyMatrix4(m);
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const b = ((i + 1) / seg) * Math.PI * 2;
      this.quad(v(r0, a, 0), v(r1, a, h), v(r1, b, h), v(r0, b, 0), col);
      this.tri(v(0, h, 0), v(r1, b, h), v(r1, a, h), col);
      this.tri(v(0, 0, 0), v(r0, a, 0), v(r0, b, 0), col);
    }
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}

const W = {
  wood: '#6b4a32',
  woodDark: '#4a3424',
  woodLight: '#9a7652',
  plaster: '#e6dcc8',
  plaster2: '#d8cdb6',
  roof: '#4d4f58',
  roofRed: '#8a4636',
  stone: '#8e877c',
  iron: '#3d3f42',
  steel: '#7d8086',
  white: '#efeae0',
  red: '#a8342e',
  glass: '#7f9fb0',
  lamp: '#ffe6a8',
};

// --- rel & jembatan

function buildRail(B) {
  const step = 0.3;
  for (let s = 0.05; s < RAIL_LENGTH; s += step) {
    const p = railAt(s);
    const over = railOverWater(p);
    B.at(p.x, railBaseY(p), p.z, p.yaw);
    B.box(0, 0, 0, 0.62, 0.04, 0.09, W.woodDark); // bantalan
    if (over) {
      // Dek papan jembatan + gelagar.
      B.box(0, -0.06, 0, 1.36, 0.06, step + 0.01, W.wood);
      B.box(-0.62, -0.22, 0, 0.08, 0.16, step + 0.01, W.woodDark);
      B.box(0.62, -0.22, 0, 0.08, 0.16, step + 0.01, W.woodDark);
    }
    B.pop();
  }
  // Batang rel (lebar sepur 0,42).
  for (let i = 0; i < RAIL.length - 1; i++) {
    const a = RAIL[i];
    const b = RAIL[i + 1];
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    B.at(mid.x, railBaseY(mid) + 0.04, mid.z, Math.atan2(b.x - a.x, b.z - a.z));
    const len = Math.hypot(b.x - a.x, b.z - a.z) + 0.01;
    B.box(-0.21, 0, 0, 0.035, 0.045, len, W.steel);
    B.box(0.21, 0, 0, 0.035, 0.045, len, W.steel);
    B.pop();
  }
  // Tiang pancang + tiang pagar jembatan tiap 1,5.
  let last = -10;
  for (const p of RAIL) {
    if (!railOverWater(p) || p.s - last < 1.5) continue;
    last = p.s;
    const q = railAt(p.s);
    B.at(q.x, 0, q.z, q.yaw);
    for (const sx of [-0.6, 0.6]) {
      B.cyl(sx, -2.5, 0, 0.07, 0.06, 2.5 + DECK_Y - 0.1, W.woodDark, 7);
      B.box(sx, DECK_Y, 0, 0.06, 0.42, 0.06, W.wood);
    }
    B.pop();
  }
  // Sandaran pagar jembatan.
  for (let i = 0; i < RAIL.length - 2; i += 2) {
    const a = RAIL[i];
    const b = RAIL[i + 2];
    if (!railOverWater(a) || !railOverWater(b)) continue;
    B.at((a.x + b.x) / 2, DECK_Y, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z));
    const len = Math.hypot(b.x - a.x, b.z - a.z) + 0.02;
    B.box(-0.6, 0.36, 0, 0.05, 0.04, len, W.woodLight);
    B.box(0.6, 0.36, 0, 0.05, 0.04, len, W.woodLight);
    B.pop();
  }
}

// --- stasiun (frame lokal: +z menghadap rel, x sejajar rel; rel di z = +1,15)

function stationScale(S) {
  if (S.grand) return 1.45;
  if (S.terminal) return 1.3;
  return S.id === 'tunas' ? 0.7 : 1;
}

function station(B, S, accent) {
  const big = stationScale(S);
  const len = 2.6 * big;
  // Peron: tepi depan 0,72 dari tengah rel.
  B.box(0, 0, 0.05, len, 0.16, 0.85, W.stone);
  B.box(0, 0.16, 0.42, len, 0.006, 0.05, '#d8c070');
  if (S.id === 'tunas') {
    // Halte kayu mungil: atap di dua tiang, bangku, papan nama.
    for (const x of [-0.55, 0.55]) B.box(x, 0.16, -0.2, 0.06, 0.62, 0.06, W.wood);
    B.box(0, 0.78, -0.05, 1.5, 0.04, 0.7, W.woodDark);
    B.box(0, 0.16, -0.25, 0.9, 0.18, 0.18, W.woodLight);
    B.box(0, 0.82, -0.38, 0.7, 0.16, 0.03, accent);
    return;
  }
  const bw = 1.5 * big;
  const bd = 0.7 * Math.min(big, 1.2);
  const bh = (S.grand ? 1.05 : 0.72) * Math.min(big, 1.15);
  const bz = -0.35 - bd / 2;
  B.box(0, 0.16, bz, bw, bh, bd, W.plaster);
  B.box(0, 0.16, bz, bw + 0.04, 0.1, bd + 0.04, W.wood);
  B.box(0, 0.16, bz + bd / 2 + 0.005, 0.26, 0.48, 0.02, W.woodDark);
  for (const x of [-bw * 0.32, bw * 0.32]) B.box(x, 0.42, bz + bd / 2 + 0.005, 0.26, 0.24, 0.02, W.glass);
  B.gable(0, 0.16 + bh, bz, bw + 0.3, bd + 0.35, 0.42 * Math.min(big, 1.2), S.grand ? W.roofRed : W.roof);
  // Kanopi peron di tiang besi.
  for (const x of [-len * 0.4, 0, len * 0.4]) B.box(x, 0.16, 0.3, 0.05, 0.72, 0.05, W.iron);
  B.box(0, 0.88, 0.12, len * 0.95, 0.04, 0.8, S.id === 'kota' ? W.woodDark : accent);
  // Papan nama + jam stasiun.
  B.box(0, 0.92, 0.47, 0.8, 0.18, 0.04, W.white);
  B.box(0, 0.95, 0.495, 0.6, 0.12, 0.01, accent);
  B.push(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(len * 0.3, 0.75, 0.5));
  B.cyl(0, 0, 0, 0.07, 0.07, 0.03, W.white, 12);
  B.pop();
  if (S.grand) {
    // Stasiun Mimpi: menara jam dan bendera tiga tim.
    B.box(0, 0.16 + bh, bz, 0.42, 0.95, 0.42, W.plaster2);
    B.gable(0, 1.11 + bh, bz, 0.6, 0.6, 0.3, W.roofRed);
    B.push(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.82 + bh, bz + 0.22));
    B.cyl(0, 0, 0, 0.13, 0.13, 0.02, W.white, 14);
    B.pop();
    ['#ff7aa8', '#7ac8ff', '#ffd27a'].forEach((c, i) => {
      const x = -bw / 2 + 0.2 + i * 0.25;
      B.box(x, 0.16 + bh, bz + bd / 2 - 0.05, 0.02, 0.75, 0.02, W.iron);
      B.box(x + 0.08, 0.16 + bh + 0.58, bz + bd / 2 - 0.05, 0.16, 0.12, 0.01, c);
    });
  }
  if (S.terminal) {
    // Bunting perayaan di tepi kanopi.
    for (let i = 0; i < 11; i++) {
      const x = -len * 0.45 + (i * len * 0.9) / 10;
      B.box(x, 0.76, 0.51, 0.1, 0.1, 0.01, ['#ff9080', '#f6c8b4', '#ffe0a0'][i % 3]);
    }
  }
}

// --- bangunan bab (frame lokal: +z menghadap pusat pulau)

function landmark(B, L, accent) {
  switch (L.kind) {
    case 'theater': {
      // Theater kecil: bata, tirai merah di muka, marquee berlampu.
      B.box(0, 0, 0, 2.2, 1.25, 1.6, '#9c6a52');
      B.box(0, 1.25, 0, 2.3, 0.1, 1.7, W.woodDark);
      B.box(0, 0, 0.805, 1.0, 0.85, 0.02, W.red);
      B.box(0, 0.86, 0.85, 1.4, 0.22, 0.1, W.white);
      B.box(0, 0.9, 0.905, 1.2, 0.14, 0.01, accent);
      for (let i = 0; i < 7; i++) B.cyl(-0.6 + i * 0.2, 1.08, 0.9, 0.025, 0.025, 0.03, W.lamp, 6);
      break;
    }
    case 'aula': {
      // Kelas Academy: aula dengan jendela berderet.
      B.box(0, 0, 0, 1.7, 0.75, 1.1, W.plaster);
      B.gable(0, 0.75, 0, 2.0, 1.4, 0.45, W.roof);
      for (let i = 0; i < 4; i++) B.box(-0.6 + i * 0.4, 0.3, 0.555, 0.24, 0.28, 0.02, W.glass);
      break;
    }
    case 'panggung': {
      // Panggung di puncak bukit: lantai, latar, rangka lampu.
      B.box(0, 0, 0, 2.0, 0.28, 1.3, W.woodDark);
      B.box(0, 0.28, -0.6, 2.0, 1.0, 0.1, accent);
      for (const x of [-1, 1]) for (const z of [-0.55, 0.55]) B.box(x, 0, z, 0.08, 1.7, 0.08, W.iron);
      for (const z of [-0.55, 0.55]) B.box(0, 1.62, z, 2.08, 0.08, 0.08, W.iron);
      for (let i = 0; i < 5; i++) B.cyl(-0.8 + i * 0.4, 1.5, 0.55, 0.05, 0.05, 0.1, W.lamp, 6);
      break;
    }
    case 'mercusuar': {
      for (let i = 0; i < 6; i++) B.cyl(0, i * 0.5, 0, 0.42 - i * 0.03, 0.42 - (i + 1) * 0.03, 0.5, i % 2 ? accent : W.white, 14);
      B.cyl(0, 3, 0, 0.36, 0.36, 0.06, W.iron, 14);
      B.cyl(0, 3.06, 0, 0.2, 0.2, 0.3, W.lamp, 10);
      B.cyl(0, 3.36, 0, 0.28, 0.04, 0.3, W.roofRed, 12);
      B.box(0, 0, 0.38, 0.24, 0.42, 0.1, W.woodDark);
      break;
    }
    case 'kafe': {
      // Kafe kecil + antena TV (sisi variety, JKT48 TV).
      B.box(0, 0, 0, 1.5, 0.75, 1.0, '#e8cfa8');
      B.box(0, 0.75, 0, 1.6, 0.08, 1.1, W.woodDark);
      for (let i = 0; i < 6; i++) B.box(-0.625 + i * 0.25, 0.5, 0.62, 0.25, 0.03, 0.3, i % 2 ? W.white : accent);
      B.box(0.4, 0.1, 0.505, 0.5, 0.36, 0.02, W.glass);
      B.box(-0.4, 0, 0.505, 0.26, 0.48, 0.02, W.woodDark);
      B.box(0.5, 0.83, 0, 0.03, 0.6, 0.03, W.iron);
      B.box(0.5, 1.3, 0, 0.4, 0.02, 0.02, W.iron);
      B.box(0.5, 1.2, 0, 0.3, 0.02, 0.02, W.iron);
      for (const x of [-0.6, 0.6]) B.box(x, 0, 0.95, 0.5, 0.2, 0.3, W.woodLight);
      break;
    }
    // --- titik kisah (kartu KISAH)
    case 'papanDoa': {
      // Rak doa kayu dekat halte Tunas: atap kecil, papan-papan doa
      // bergantung, satu papan biru #SURVIVE di tengah, lentera batu.
      for (const x of [-0.45, 0.45]) B.box(x, 0, 0, 0.06, 0.78, 0.06, W.woodDark);
      B.box(0, 0.72, 0, 1.05, 0.05, 0.08, W.wood);
      B.box(0, 0.42, 0, 0.95, 0.03, 0.05, W.wood);
      B.gable(0, 0.78, 0, 1.2, 0.36, 0.16, W.roof);
      for (let i = 0; i < 6; i++) {
        const x = -0.36 + i * 0.144;
        B.box(x, 0.5, 0.04, 0.1, 0.07, 0.012, i % 2 ? W.woodLight : '#e8d8b8');
        B.box(x, 0.2, 0.04, 0.1, 0.07, 0.012, i % 3 ? '#e8d8b8' : W.woodLight);
      }
      B.box(0, 0.5, 0.055, 0.16, 0.1, 0.014, accent);
      B.box(0.75, 0, 0.2, 0.16, 0.08, 0.16, W.stone);
      B.box(0.75, 0.08, 0.2, 0.06, 0.2, 0.06, W.stone);
      B.box(0.75, 0.28, 0.2, 0.14, 0.1, 0.14, W.lamp);
      B.gable(0.75, 0.38, 0.2, 0.2, 0.2, 0.08, W.stone);
      break;
    }
    case 'ruangTunggu': {
      // Ruang tunggu terbuka menghadap pusat pulau: bangku panjang, meja
      // kecil dengan surat terbuka dan vas bunga.
      B.box(0, 0, 0, 1.6, 0.08, 1.0, W.stone);
      B.box(0, 0.08, -0.47, 1.6, 0.85, 0.06, W.plaster);
      for (const x of [-0.77, 0.77]) B.box(x, 0.08, -0.15, 0.06, 0.85, 0.6, W.plaster);
      for (const x of [-0.75, 0.75]) B.box(x, 0.08, 0.45, 0.06, 0.85, 0.06, W.wood);
      B.gable(0, 0.93, 0, 1.85, 1.25, 0.38, W.roof);
      B.box(0, 0.08, -0.33, 1.3, 0.2, 0.22, W.woodLight);
      B.box(0, 0.28, -0.42, 1.3, 0.22, 0.04, W.woodLight);
      // Jendela di dinding belakang dan papan jadwal.
      B.box(-0.4, 0.5, -0.435, 0.4, 0.26, 0.012, W.glass);
      B.box(0.42, 0.52, -0.435, 0.36, 0.24, 0.012, W.white);
      B.box(0.42, 0.6, -0.428, 0.3, 0.04, 0.005, accent);
      // Meja + surat.
      B.box(0.1, 0.08, 0.12, 0.05, 0.3, 0.05, W.woodDark);
      B.box(0.1, 0.38, 0.12, 0.42, 0.03, 0.3, W.wood);
      B.box(0.02, 0.41, 0.12, 0.16, 0.004, 0.11, W.white);
      B.box(0.13, 0.41, 0.13, 0.15, 0.004, 0.1, '#f4ecdc');
      B.cyl(0.24, 0.41, 0.06, 0.03, 0.025, 0.1, W.glass, 8);
      B.cyl(0.24, 0.51, 0.06, 0.035, 0.01, 0.05, accent, 6);
      break;
    }
    case 'bangkuTunas': {
      // Bangku "untuk yang berangkat berikutnya" dekat peron Mimpi: deretan
      // pot tunas di depannya, papan kecil di samping.
      B.box(0, 0, -0.2, 1.4, 0.04, 0.4, W.stone);
      for (const x of [-0.55, 0.55]) B.box(x, 0.04, -0.2, 0.06, 0.2, 0.32, W.iron);
      B.box(0, 0.24, -0.2, 1.3, 0.04, 0.32, W.woodLight);
      B.box(0, 0.28, -0.36, 1.3, 0.24, 0.04, W.woodLight);
      for (let i = 0; i < 7; i++) {
        const x = -0.6 + i * 0.2;
        const h = 0.05 + ((i * 37) % 5) * 0.022;
        B.cyl(x, 0, 0.18, 0.055, 0.045, 0.1, '#b86a48', 8);
        B.cyl(x, 0.1, 0.18, 0.012, 0.012, h, '#5f9a3e', 5);
        B.box(x - 0.025, 0.1 + h, 0.18, 0.05, 0.012, 0.025, '#7cbf52');
        B.box(x + 0.025, 0.08 + h, 0.18, 0.05, 0.012, 0.025, '#7cbf52');
      }
      B.box(0.85, 0, -0.1, 0.05, 0.5, 0.05, W.woodDark);
      B.box(0.85, 0.42, -0.08, 0.36, 0.22, 0.03, W.white);
      B.box(0.85, 0.47, -0.064, 0.3, 0.05, 0.005, accent);
      break;
    }
    default:
  }
}

function buildBlocks() {
  const B = new Blocks();
  buildRail(B);
  // Stasiun dan bangunan bab dari model Blender (StasiunKota, StasiunPulau,
  // BabPulau); blok kasarnya hanya pengganti selama model belum termuat.
  return B.geometry();
}

function LinimasaBlocks() {
  const geo = useMemo(() => buildBlocks(), []);
  const mat = useMemo(() => townMaterial('#ffffff', { roughness: 0.85, amp: 0.15, dirt: 0.3, vertexColors: true }), []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
}

// ------------------------------------------------------------ kereta

/**
 * Kereta kecil (lokomotif + satu gerbong): berangkat dari Stasiun Kota,
 * singgah sebentar di tiap stasiun pulau, berhenti lama di Terminal Senja,
 * lalu pulang. Tanpa penumpang yang digambar.
 */
function buildTrainCar(loco) {
  const B = new Blocks();
  const body = loco ? '#2f4a5c' : '#e8dcc4';
  const trim = loco ? '#c8a050' : '#ff9080';
  B.box(0, 0.08, 0, 0.62, 0.06, loco ? 1.0 : 1.12, W.iron);
  for (const z of loco ? [-0.32, 0.05, 0.36] : [-0.4, 0.4]) {
    for (const x of [-0.24, 0.24]) {
      B.push(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x + 0.03, 0.1, z));
      B.cyl(0, 0, 0, 0.09, 0.09, 0.06, W.iron, 10);
      B.pop();
    }
  }
  if (loco) {
    B.box(0, 0.14, -0.22, 0.6, 0.62, 0.5, body);
    B.box(0, 0.76, -0.22, 0.66, 0.05, 0.56, W.iron);
    for (const x of [-0.305, 0.305]) B.box(x, 0.46, -0.22, 0.01, 0.2, 0.3, W.glass);
    B.push(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.38, 0.04));
    B.cyl(0, 0, 0, 0.24, 0.24, 0.48, body, 14);
    B.pop();
    B.cyl(0, 0.6, 0.36, 0.06, 0.08, 0.26, W.iron, 8);
    B.box(0, 0.14, 0.5, 0.56, 0.06, 0.04, trim);
  } else {
    B.box(0, 0.14, 0, 0.6, 0.58, 1.08, body);
    B.box(0, 0.33, 0, 0.605, 0.04, 1.08, trim);
    for (const z of [-0.36, 0, 0.36]) for (const x of [-0.302, 0.302]) B.box(x, 0.4, z, 0.01, 0.2, 0.24, W.glass);
    B.gable(0, 0.72, 0, 0.66, 1.14, 0.08, W.roof);
  }
  return B.geometry();
}

// Model Blender (scripts/blender/kereta.py): asal di puncak rel, depan +z.
const LOCO_AXLES = [-0.55, -0.05, 0.45];
const CAR_AXLES = [-1.07, -0.63, 0.63, 1.07];
const ROD_R = 0.075;
const ROD_L = 0.6; // batang utama: pena engkol as tengah ke kepala silang (y 0,22)
const DOOR_OPEN = 0.31;

// Lokomotif selalu di sisi +s (ke arah pulau), gerbong di sisi Kota: rel Kota
// buntu dan pendek, jadi di sana gerbong yang menempel ke penahan rel dan
// perjalanan pulang didorong lokomotif tangki dari belakang (cara jalur cabang
// zaman dulu). Jadwal memakai s pusat gerbong.
// (Jadwalnya di jadwalKereta.js.)

// --- Hidupnya kereta: asap, lampu, tungku, suara (bingkai lokal kereta.py).
const CHIMNEY = new THREE.Vector3(0, 1.22, 1.06); // puncak cerobong lokomotif
const WHISTLE = new THREE.Vector3(0.1, 1.3, -0.34); // peluit di atap kabin
const HEADLAMP = [0, 1.02, 1.19]; // kaca lampu minyak depan
const CAR_LAMPS = [-0.9, 0, 0.9].map((z) => [0, 1.136, z]); // lampu gantung dalam gerbong
const WHEEL_R = 0.17;
const CLACK_EVERY = 0.75; // jarak sambungan rel

const SMOKE_N = 72;
const SMOKE_VS = `
  attribute float aSize;
  attribute float aAlpha;
  uniform float uScale;
  varying float vAlpha;
  #include <fog_pars_vertex>
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aSize * uScale / max(0.05, -mvPosition.z);
    vAlpha = aAlpha;
    #include <fog_vertex>
  }`;
const SMOKE_FS = `
  uniform vec3 uColor;
  varying float vAlpha;
  #include <fog_pars_fragment>
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    float a = (1.0 - smoothstep(0.18, 0.5, r)) * vAlpha;
    if (a < 0.004) discard;
    float shade = 0.86 + 0.14 * (0.5 - c.y);
    gl_FragColor = vec4(uColor * shade, a);
    #include <fog_fragment>
  }`;

/** Kumpulan gumpalan asap/uap di ruang dunia (Points, bukan bagian tabrakan). */
function useSmoke() {
  return useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(SMOKE_N * 3);
    const size = new Float32Array(SMOKE_N);
    const alpha = new Float32Array(SMOKE_N);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: SMOKE_VS,
      fragmentShader: SMOKE_FS,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        { uScale: { value: 400 }, uColor: { value: new THREE.Color('#d9d3ca') } },
      ]),
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    const P = Array.from({ length: SMOKE_N }, () => ({ life: 0, age: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, s0: 0, s1: 0, a: 0 }));
    let next = 0;
    return {
      geo,
      mat,
      emit(p, v, s0, s1, life, a) {
        const q = P[next];
        next = (next + 1) % SMOKE_N;
        Object.assign(q, { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, s0, s1, life, age: 0, a });
      },
      step(dt) {
        for (let i = 0; i < SMOKE_N; i++) {
          const q = P[i];
          if (q.age >= q.life) {
            alpha[i] = 0;
            continue;
          }
          q.age += dt;
          const t = Math.min(1, q.age / q.life);
          const drag = Math.exp(-dt * 1.6);
          q.vx = q.vx * drag + 0.05 * dt; // angin pelan
          q.vz *= drag;
          q.vy = q.vy * Math.exp(-dt * 0.9) + 0.03 * dt;
          q.x += q.vx * dt;
          q.y += q.vy * dt;
          q.z += q.vz * dt;
          pos[i * 3] = q.x;
          pos[i * 3 + 1] = q.y;
          pos[i * 3 + 2] = q.z;
          size[i] = q.s0 + (q.s1 - q.s0) * Math.sqrt(t);
          alpha[i] = q.a * Math.min(1, t * 8) * (1 - t) * (1 - t);
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.aSize.needsUpdate = true;
        geo.attributes.aAlpha.needsUpdate = true;
      },
    };
  }, []);
}

const LAMP_CONE_GEO = (() => {
  const g = new THREE.ConeGeometry(0.26, 1.1, 18, 1, true);
  g.rotateX(-Math.PI / 2); // puncak ke -z, alas ke depan (+z)
  g.translate(0, -0.05, 0.55);
  return g;
})();
const LAMP_CONE_MAT = new THREE.ShaderMaterial({
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'varying vec2 vUv; void main(){ float a = pow(vUv.y, 3.0) * 0.06; gl_FragColor = vec4(1.0, 0.86, 0.62, a); }',
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});
const FIRE_GEO = new THREE.PlaneGeometry(0.11, 0.022);
const _w = new THREE.Vector3();
const _v = new THREE.Vector3();

const ISLAND_COLOR = { bandung: BANDUNG.color, ...Object.fromEntries(ISLANDS.map((I) => [I.id, I.color])) };

/**
 * Bahan gerbong dengan cahaya lampu minyak di dalamnya: hanya titik di dalam
 * badan gerbong (bingkai kereta.py) yang menghangat, jadi tidak perlu lampu 3D.
 */
function bahanGerbong(material) {
  const m = material.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLampu = uLampu;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGerbong;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGerbong = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGerbong;\nuniform float uLampu;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec3 g = vGerbong;
          float ax = abs(g.x);
          float atap = ax < 0.24 ? 1.305 : 1.11 + 0.13 * (1.0 - pow(min(1.0, ax / 0.53), 1.6));
          if (ax < 0.45 && abs(g.z) < 1.475 && g.y > 0.29 && g.y < atap) {
            float k = 0.0;
            for (int i = -1; i <= 1; i++) {
              vec3 d = g - vec3(0.0, 1.13, 0.9 * float(i));
              k += 1.0 / (1.0 + 9.0 * dot(d, d));
            }
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.4) * k * uLampu;
          }
        }`,
      );
  };
  m.customProgramCacheKey = () => 'gerbong-lampu';
  return m;
}

function TrainModel({ pieces }) {
  const lite = React.useContext(MobileCtx);
  const { Lokomotif, Gerbong, AsLoko, BatangLoko, BatangUtama, KepalaSilang, AsGerbong, PintuGerbong, PapanKepala, material } = pieces;
  const loco = useRef();
  const car = useRef();
  const axL = useRef([]);
  const axC = useRef([]);
  const rods = useRef([]);
  const utama = useRef([]);
  const silang = useRef([]);
  const doors = useRef([]);
  const face = useRef();
  const st = useRef({ dist: 0, prev: null, door: 0, dir: 0, chuff: 0, clack: 0, idle: 0, whistled: false, puff: 0, at: null, doorSnd: true });
  const smoke = useSmoke();
  const fire = useRef();
  const carMat = useMemo(() => bahanGerbong(material), [material]);
  useEffect(() => () => carMat.dispose(), [carMat]);
  const fireMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff8a3a', toneMapped: false }), []);
  const faceGeo = useMemo(() => new THREE.CircleGeometry(0.15, 32), []);
  const faceMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ff9080', roughness: 0.6 }), []);
  useEffect(
    () => () => {
      faceGeo.dispose();
      faceMat.dispose();
      fireMat.dispose();
      smoke.geo.dispose();
      smoke.mat.dispose();
    },
    [faceGeo, faceMat, fireMat, smoke],
  );
  useFrame(({ clock, camera, size, gl }, dt) => {
    // Dev: window.__keretaDT memajukan jadwal (memotret kedatangan/keberangkatan).
    const dev = import.meta.env.DEV ? window.__keretaDT || 0 : 0;
    const { s, dir, next, rem } = dev ? trainS(jamKereta(clock.elapsedTime) + dev) : posisiKereta(clock.elapsedTime);
    const S = st.current;
    // Jarak bertanda: roda berputar mundur saat kereta didorong pulang.
    const ds = S.prev !== null ? s - S.prev : 0;
    if (S.prev !== null) S.dist += ds;
    S.prev = s;
    if (loco.current) placeOnRail(loco.current, s + CAR_OFF, 0.5, 1);
    if (car.current) placeOnRail(car.current, s, CAR_BOGIE, 1);
    const th = S.dist / 0.17;
    for (const o of axL.current) if (o) o.rotation.x = th;
    for (const o of axC.current) if (o) o.rotation.x = S.dist / 0.12;
    // Batang penghubung mengikuti pena engkol (kanan 0°, kiri 90°).
    const r0 = rods.current[0];
    const r1 = rods.current[1];
    if (r0) r0.position.set(0.305, 0.17 - ROD_R * Math.sin(th), -0.05 + ROD_R * Math.cos(th));
    if (r1) r1.position.set(-0.305, 0.17 + ROD_R * Math.cos(th), -0.05 + ROD_R * Math.sin(th));
    // Batang utama mendorong kepala silang maju mundur di rel luncurnya.
    [
      [0.17 - ROD_R * Math.sin(th), -0.05 + ROD_R * Math.cos(th)],
      [0.17 + ROD_R * Math.cos(th), -0.05 + ROD_R * Math.sin(th)],
    ].forEach(([y, z], i) => {
      const x = i ? -0.33 : 0.33;
      const dy = 0.22 - y;
      const dz = Math.sqrt(ROD_L * ROD_L - dy * dy);
      const b = utama.current[i];
      if (b) {
        b.position.set(x, y, z);
        b.rotation.x = -Math.atan2(dy, dz);
      }
      silang.current[i]?.position.set(x, 0.22, z + dz);
    });
    // Pintu geser terbuka saat berhenti.
    S.door += ((dir === 0 ? 1 : 0) - S.door) * Math.min(1, dt * 1.5);
    doors.current.forEach((o, i) => {
      if (o) o.position.z = (i === 0 ? 1 : -1) * S.door * DOOR_OPEN;
    });
    uLampu.value = (0.2 + 0.75 * nightOf(townHour())) * (1 + 0.03 * Math.sin(clock.elapsedTime * 9));
    faceMat.color.set(ISLAND_COLOR[next] || '#f4c890');

    // Asap, uap, tungku, suara.
    const L = loco.current;
    if (L) {
      L.updateMatrixWorld();
      const speed = Math.min(1, Math.abs(ds) / Math.max(dt, 1e-3) / SPEED);
      const at = L.localToWorld(_w.copy(CHIMNEY));
      const snd = (name, p, gain = 1) => {
        const { level, pan } = trainSfxSpace(camera, p);
        playTrainSfx(name, level * gain, pan);
      };
      // Hembusan: empat per putaran roda saat berjalan; asap tipis saat diam.
      const q = Math.floor(S.dist / WHEEL_R / (Math.PI / 2));
      if (dir !== 0 && q !== S.chuff) {
        S.chuff = q;
        const k = 0.35 + 0.65 * speed;
        smoke.emit(at, _v.set((Math.random() - 0.5) * 0.08, 0.55 + 0.5 * k, (Math.random() - 0.5) * 0.08), 0.1, 0.42 + 0.25 * k, 3.2, 0.5 * k + 0.12);
        snd('chuff', at, 0.3 + 0.7 * k);
      } else if (dir === 0) {
        S.idle -= dt;
        if (S.idle <= 0) {
          S.idle = 0.55 + Math.random() * 0.3;
          smoke.emit(at, _v.set(0, 0.28, 0), 0.07, 0.3, 3.6, 0.22);
        }
      }
      // Sambungan rel.
      const c = Math.floor(S.dist / CLACK_EVERY);
      if (c !== S.clack) {
        S.clack = c;
        if (car.current) snd('clack', car.current.position, 0.5 + 0.5 * speed);
      }
      // Tiba: desis uap, lonceng peron, pintu terbuka. Berangkat: pintu menutup.
      if (S.dir !== 0 && dir === 0) {
        snd('hiss', at);
        if (car.current) {
          snd('bell', car.current.position);
          S.at = car.current.position.clone();
          S.doorSnd = false;
        }
        S.whistled = false;
        S.puff = 0;
      }
      if (S.dir === 0 && dir !== 0 && car.current) snd('door', car.current.position);
      if (dir === 0 && S.at && S.door > 0.5 && !S.doorSnd) {
        S.doorSnd = true;
        snd('door', S.at);
      }
      // Peluit sebelum berangkat, dengan semburan uap putih dari peluitnya.
      if (dir === 0 && rem !== undefined && rem < 1.4 && !S.whistled) {
        S.whistled = true;
        S.puff = 0.9;
        snd('whistle', L.localToWorld(_v.copy(WHISTLE)), 1.2);
      }
      if (S.puff > 0) {
        S.puff -= dt;
        const wp = L.localToWorld(_v.copy(WHISTLE));
        smoke.emit(wp, { x: (Math.random() - 0.5) * 0.1, y: 0.9, z: (Math.random() - 0.5) * 0.1 }, 0.05, 0.2, 1.1, 0.5);
      }
      S.dir = dir;
      // Nyala tungku berkedip.
      if (fire.current) {
        const f = 0.75 + 0.25 * Math.sin(clock.elapsedTime * 17) * Math.sin(clock.elapsedTime * 7.3) + (dir === 0 ? 0 : 0.1);
        fireMat.color.setRGB(1 * f, 0.5 * f, 0.18 * f);
      }
    }
    smoke.mat.uniforms.uScale.value = size.height * gl.getPixelRatio() * 0.5 * camera.projectionMatrix.elements[5];
    smoke.step(dt);
    if (import.meta.env.DEV) window.__kereta = { loco: loco.current, car: car.current, s, dir, t: jamKereta(clock.elapsedTime), trainS };
  });
  const ud = { walkIgnore: true };
  return (
    <group userData={ud}>
      <group ref={loco}>
        <mesh geometry={Lokomotif} material={material} castShadow receiveShadow userData={ud} />
        {LOCO_AXLES.map((z, i) => (
          <group key={z} position={[0, 0.17, z]}>
            <mesh ref={(o) => (axL.current[i] = o)} geometry={AsLoko} material={material} castShadow userData={ud} />
          </group>
        ))}
        <mesh ref={(o) => (rods.current[0] = o)} geometry={BatangLoko} material={material} userData={ud} />
        <mesh ref={(o) => (rods.current[1] = o)} geometry={BatangLoko} material={material} rotation={[0, Math.PI, 0]} userData={ud} />
        {[0, 1].map((i) => (
          <React.Fragment key={i}>
            <mesh ref={(o) => (utama.current[i] = o)} geometry={BatangUtama} material={material} userData={ud} />
            <mesh ref={(o) => (silang.current[i] = o)} geometry={KepalaSilang} material={material} userData={ud} />
          </React.Fragment>
        ))}
        <group position={[0, 0.68, 1.215]}>
          <mesh geometry={PapanKepala} material={material} userData={ud} />
          <mesh ref={face} geometry={faceGeo} material={faceMat} position={[0, 0, 0.002]} userData={ud} />
        </group>
        <Glow position={HEADLAMP} r={0.02} />
        <mesh geometry={LAMP_CONE_GEO} material={LAMP_CONE_MAT} position={HEADLAMP} userData={{ walkIgnore: true, noCast: true }} />
        <mesh ref={fire} geometry={FIRE_GEO} material={fireMat} position={[0, 0.61, -0.4565]} rotation={[0, Math.PI, 0]} userData={{ walkIgnore: true, noCast: true }} />
      </group>
      <group ref={car}>
        <mesh geometry={Gerbong} material={carMat} castShadow receiveShadow userData={ud} />
        {CAR_AXLES.map((z, i) => (
          <group key={z} position={[0, 0.12, z]}>
            <mesh ref={(o) => (axC.current[i] = o)} geometry={AsGerbong} material={material} castShadow userData={ud} />
          </group>
        ))}
        <group position={[0.487, 0.305, 0]}>
          <mesh ref={(o) => (doors.current[0] = o)} geometry={PintuGerbong} material={material} userData={ud} />
        </group>
        <group position={[-0.487, 0.305, 0]} rotation={[0, Math.PI, 0]}>
          <mesh ref={(o) => (doors.current[1] = o)} geometry={PintuGerbong} material={material} userData={ud} />
        </group>
        <Penumpang car={car} lite={lite} />
        {CAR_LAMPS.map((p) => (
          <Glow key={p[2]} position={p} r={0.028} />
        ))}
      </group>
      <points geometry={smoke.geo} material={smoke.mat} frustumCulled={false} renderOrder={2} userData={{ walkIgnore: true, noCast: true }} />
    </group>
  );
}

const TRAIN_PIECES = ['Lokomotif', 'Gerbong', 'AsLoko', 'BatangLoko', 'BatangUtama', 'KepalaSilang', 'AsGerbong', 'PintuGerbong', 'PapanKepala'];

function TrainBlockout() {
  const loco = useMemo(() => buildTrainCar(true), []);
  const car = useMemo(() => buildTrainCar(false), []);
  const mat = useMemo(() => townMaterial('#ffffff', { roughness: 0.6, amp: 0.1, dirt: 0.25, vertexColors: true }), []);
  const locoRef = useRef();
  const carRef = useRef();
  useEffect(
    () => () => {
      loco.dispose();
      car.dispose();
      mat.dispose();
    },
    [loco, car, mat],
  );
  useFrame(({ clock }) => {
    const { s } = posisiKereta(clock.elapsedTime);
    [
      [locoRef.current, 1.15],
      [carRef.current, 0],
    ].forEach(([o, off]) => {
      if (!o) return;
      const p = railAt(s + off);
      o.position.set(p.x, railBaseY(p) + 0.05, p.z);
      o.rotation.y = p.yaw;
    });
  });
  return (
    <group userData={{ walkIgnore: true }}>
      <mesh ref={locoRef} geometry={loco} material={mat} castShadow userData={{ walkIgnore: true }} />
      <mesh ref={carRef} geometry={car} material={mat} castShadow userData={{ walkIgnore: true }} />
    </group>
  );
}

/** Kereta: model Blender bila sudah dimuat, selain itu blok kasar. */
function Train() {
  const pieces = [
    useBakedPiece('Lokomotif'),
    useBakedPiece('Gerbong'),
    useBakedPiece('AsLoko'),
    useBakedPiece('BatangLoko'),
    useBakedPiece('BatangUtama'),
    useBakedPiece('KepalaSilang'),
    useBakedPiece('AsGerbong'),
    useBakedPiece('PintuGerbong'),
    useBakedPiece('PapanKepala'),
  ];
  if (pieces.every(Boolean)) {
    const p = Object.fromEntries(TRAIN_PIECES.map((n, i) => [n, pieces[i].geo]));
    return <TrainModel pieces={{ ...p, material: pieces[0].material }} />;
  }
  return <TrainBlockout />;
}

// ------------------------------------------------------------ rumput

const MARK_PTS = [
  ...LINIMASA.moments.map((m) => [m.x, m.z, 0.42]),
  ...LANDMARKS.map((L) => [L.x, L.z, L.r + 0.15]),
  [TERRACE.x, TERRACE.z, TERRACE.r],
];
const AREA = ISLANDS.map((I) => I.r * I.r);
const AREA_SUM = AREA.reduce((a, b) => a + b, 0);

const grassY = (x, z) => Math.max(landY(x, z) ?? -9, x * x + z * z > 324 ? cityY(x, z) : -9);

/** Rumput lereng baru: semenanjung kota dan bulan sabit di luar dataran lama. */
function sampleSlope(rng) {
  const th = rng() * Math.PI * 2;
  const r = Math.sqrt(324 + rng() * (1750 - 324));
  const x = Math.cos(th) * r;
  const z = Math.sin(th) * r;
  const y = grassY(x, z);
  if (y < -0.98 || linimasaSdf(x, z) < 0) return null;
  if (railDist(x, z) < 0.9 || jalurDist(x, z) < 0.45 || dekY(x, z, 0.1) !== null) return null;
  if (dibawahPanggung(x, z)) return null;
  return groundSlope(grassY, x, z) > 0.8 ? null : [x, z];
}

function sampleGrass(rng) {
  if (rng() < 0.62) return sampleSlope(rng);
  let pick = rng() * AREA_SUM;
  let I = ISLANDS[ISLANDS.length - 1];
  for (let i = 0; i < ISLANDS.length; i++) {
    pick -= AREA[i];
    if (pick <= 0) {
      I = ISLANDS[i];
      break;
    }
  }
  const a = rng() * Math.PI * 2;
  const r = Math.sqrt(rng()) * I.r * 1.15;
  const x = I.x + Math.cos(a) * r;
  const z = I.z + Math.sin(a) * r;
  if (linimasaSdf(x, z) > -0.08) return null;
  if (railDist(x, z) < 0.9 || diTunas(x, z) > 0.5) return null; // rumput halusnya di PulauTunas.jsx dan letakHalus.js
  if (stationUnder(x, z, 0.12)) return null;
  if (setapakDist(x, z) < 0.24 || jalurDist(x, z) < 0.45 || diKota(x, z, 0.05) || dekatKonser(x, z, -0.1)) return null;
  if (Math.hypot(x - LANTAI_MIMPI.x, z - LANTAI_MIMPI.z) < 1.1) return null;
  for (const [mx, mz, rr] of MARK_PTS) if ((x - mx) ** 2 + (z - mz) ** 2 < rr * rr) return null;
  return [x, z];
}

function LinimasaGrass({ isMobile }) {
  const uniforms = useMemo(() => {
    const u = createGrowthUniforms();
    u.uWind.value = 0.22;
    u.uGrow.value = 1e4;
    u.uGlow.value = 0.08;
    return u;
  }, []);
  return (
    <group userData={{ walkIgnore: true }}>
      <GrassField
        count={isMobile ? 4200 : 17000}
        sample={sampleGrass}
        heightAt={grassY}
        colors={['#667d3a', '#728641', '#5b7038', '#7f8b48', '#546a34']}
        scale={0.42}
        seed={2018}
        uniforms={uniforms}
        petak={10}
        jauh={22}
      />
    </group>
  );
}

// ------------------------------------------------------------ properti Blender

/** Inti cahaya lentera (tidak ikut tabrakan jalan kaki). */
const GLOW_GEO = new THREE.SphereGeometry(1, 10, 8);
function Glow({ position, r = 0.04 }) {
  return (
    <mesh geometry={GLOW_GEO} position={position} scale={r} userData={{ walkIgnore: true, noCast: true }}>
      <meshBasicMaterial color="#ffd49a" toneMapped={false} />
    </mesh>
  );
}

// --- Muat model (Tahap 5): HP memakai tekstur setengah resolusi `<nama>-m`
// tanpa tekstur relief; model per pulau baru dimuat saat gilirannya
// (islandLoad.js).
const MobileCtx = React.createContext(false);
function Model({ name, island, lod = island, relief = true, children }) {
  const mobile = React.useContext(MobileCtx);
  const load = useSyncExternalStore(subscribeIslandLoad, getIslandLoad);
  const near = useSyncExternalStore(subscribeIslandLoad, getIslandNear);
  // HP: selalu tekstur kecil. Desktop: pulau jauh juga (LOD), dekat penuh.
  const small = mobile || (!!lod && !near.has(lod));
  return (
    <BakedPropsProvider
      name={name}
      tex={small ? `${name}-m` : undefined}
      normal={relief && !small}
      enabled={!island || load.has(island)}
      relief={0.6}
      freeOld={!mobile}
    >
      {children}
    </BakedPropsProvider>
  );
}

// Radius LOD tekstur dari pusat pulau. Pulau berjarak ~13 satu sama lain;
// dari ≥ 9 m bangunan selebar 4 m mengisi < 300 px layar, sementara tekstur
// setengah resolusi masih memberinya ~500 texel, jadi tidak terlihat bedanya.
const LOD = { in: 9, out: 12 };

function IslandLoadDriver() {
  const mobile = React.useContext(MobileCtx);
  const tick = useMemo(() => makeIslandLoader(mobile ? { near: 14, first: 3, gap: 5 } : { lod: LOD }), [mobile]);
  useEffect(() => () => resetIslandLoad(), []);
  useFrame(({ camera, clock, gl, scene }) => {
    tick(camera.position.x, camera.position.z, clock.elapsedTime);
    if (import.meta.env.DEV) window.__lini = { gl, scene, load: [...getIslandLoad()], near: [...getIslandNear()], mem: gl.info.memory, calls: gl.info.render.calls, tris: gl.info.render.triangles };
  });
  return null;
}

// --- Penanda momen (scripts/blender/penanda.py): km = patok batu show,
// poster = papan kōsatsu rilisan/program, jadwal = papan jadwal berlentera.
// Tulisan poster/jadwal digambar dari data (papanTeks.js).
const PIECE = { km: (m) => `PatokKM${m.show}`, poster: () => 'PapanPoster', jadwal: () => 'PapanJadwal' };
const ISLAND_NAME = Object.fromEntries(ISLANDS.map((I) => [I.id, I.name]));
// Badan lentera kertas papan jadwal (chochin h 0,1 r 0,04 di (0,355, 0,8, 0)).
const JADWAL_LAMP_GEO = (() => {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push(new THREE.Vector2(0.022 + 0.018 * Math.sin(Math.PI * t) ** 0.8 + 0.0015, -t * 0.1));
  }
  return new THREE.LatheGeometry(pts.reverse(), 12);
})();
const INK_UD = { walkIgnore: true, noCast: true };

function MomentInk({ m }) {
  const spec = m.kind === 'poster' ? POSTER : JADWAL;
  const [tex, setTex] = React.useState(null);
  useEffect(() => {
    let live = true;
    let t = null;
    fontsReady.then(() => {
      if (!live) return;
      t = inkTexture(m, { accent: ISLAND_COLOR[m.island] || '#a8382c', islandName: ISLAND_NAME[m.island] || '' });
      setTex(t);
    });
    return () => {
      live = false;
      if (t) t.dispose();
    };
  }, [m]);
  const geo = useMemo(() => new THREE.PlaneGeometry(spec.w, spec.h), [spec]);
  useEffect(() => () => geo.dispose(), [geo]);
  if (!tex) return null;
  return (
    <mesh geometry={geo} position={spec.c} userData={INK_UD} renderOrder={1}>
      <meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.92} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

function Penanda() {
  return (
    <Model name="penanda">
      <PunggungPapan />
      {LINIMASA.moments.map((m) => (
        <group key={m.id} position={[m.x, m.y, m.z]} rotation={[0, m.rotY, 0]}>
          <BakedPiece name={PIECE[m.kind](m)} />
          {m.kind !== 'km' && <MomentInk m={m} />}
          {m.kind === 'jadwal' && (
            <mesh geometry={JADWAL_LAMP_GEO} position={[0.355, 0.758, 0]} userData={INK_UD}>
              <meshBasicMaterial color="#ffd49a" toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </Model>
  );
}

// --- Lentera Harapan · #WhenThePetalsFall (lenteraHarapan.js): lentera langit
// kertas merah muda bermotif kelopak di dai teras Senja. Dilepas, ia naik
// pelan lalu hanyut ke arah matahari terbenam sambil menggugurkan kelopak
// aprikot (Prunus armeniaca, motif #WhenThePetalsFall), dan menetap menyala di langit di atas laut. Lenteranya dari kode
// (kertas menyala = tanpa bayangan), dai dan papannya dari penanda.py.
const LT = TERRACE_ITEMS.lantern;
const LT_REST = new THREE.Vector3(LT.x, 0.02 + 0.335, LT.z);
// Agak ke samping matahari supaya tidak tenggelam dalam silaunya.
const LT_SKY = new THREE.Vector3(LT.x + SUN.x * 12 - SUN.z * 4.5, 5.4, LT.z + SUN.z * 12 + SUN.x * 4.5);
const LT_RISE = 22; // detik dari dai sampai tempatnya di langit
const LANTERN_GEO = (() => {
  const pts = [
    [0.068, 0],
    [0.09, 0.05],
    [0.108, 0.12],
    [0.112, 0.18],
    [0.104, 0.235],
    [0.07, 0.258],
    [0.0, 0.264],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 24);
})();
const RING_GEO = new THREE.TorusGeometry(0.068, 0.004, 5, 24).rotateX(Math.PI / 2);

function lanternPaper() {
  // Washi merah muda aprikot, makin hangat ke bawah (api, lembayung), kelopak aprikot dan tagar melingkar.
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#f2b4c2');
  grd.addColorStop(0.55, '#fbd9dc');
  grd.addColorStop(0.85, '#ffd2a8');
  grd.addColorStop(1, '#f6a77e');
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 256);
  const rng = makeRng(2026);
  const petal = (x, y, s, a) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = 'rgba(214, 112, 142, 0.55)';
    for (let k = 0; k < 5; k++) {
      g.rotate((Math.PI * 2) / 5);
      g.beginPath();
      g.ellipse(0, -s * 0.55, s * 0.32, s * 0.55, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(176, 74, 104, 0.7)';
    g.beginPath();
    g.arc(0, 0, s * 0.14, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  for (let i = 0; i < 22; i++) petal(rng() * 512, 20 + rng() * 120, 9 + rng() * 9, rng() * 6.3);
  g.fillStyle = 'rgba(150, 56, 86, 0.85)';
  g.font = '600 24px "Fraunces Variable", Georgia, serif';
  g.textAlign = 'center';
  g.fillText('#WhenThePetalsFall', 128, 200);
  g.fillText('#WhenThePetalsFall', 384, 200);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

const HALO_TEX = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,200,170,0.9)');
  r.addColorStop(0.35, 'rgba(255,170,160,0.35)');
  r.addColorStop(1, 'rgba(255,160,160,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

const PETAL_N = 48;
const PETAL_GEO = (() => {
  const g = new THREE.CircleGeometry(0.018, 6);
  g.scale(1, 0.6, 1);
  return g;
})();

// Lentera di langit: satu tempat per lentera yang sudah dilepas, menyebar
// berkelompok di atas laut ke arah senja (sudut emas, deterministik).
const SKY_MAX = 30;
const LT_SLOT = (i) => {
  const a = i * 2.39996;
  const r = 0.6 + 0.55 * Math.sqrt(i);
  return new THREE.Vector3(
    LT_SKY.x + Math.cos(a) * r,
    LT_SKY.y + (((i * 0.618034) % 1) - 0.5) * 1.8,
    LT_SKY.z + Math.sin(a) * r,
  );
};
const SKY_SCALE = 2.4;

function SkyLantern({ i, mat, paused }) {
  const g = useRef();
  const home = useMemo(() => LT_SLOT(i), [i]);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = paused() ? 0 : clock.elapsedTime + i * 1.7;
    g.current.position.set(home.x, home.y + Math.sin(t * 0.5) * 0.08, home.z);
    g.current.rotation.z = Math.sin(t * 0.7) * 0.05;
  });
  return (
    <group ref={g} position={home} scale={SKY_SCALE}>
      <mesh geometry={LANTERN_GEO} material={mat} userData={INK_UD} />
      <sprite position={[0, 0.13, 0]} scale={0.6} userData={INK_UD}>
        <spriteMaterial map={HALO_TEX} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} opacity={0.8} />
      </sprite>
    </group>
  );
}

function LenteraHarapan() {
  const state = useSyncExternalStore(subscribeLentera, getLentera);
  const n = state.lanterns.length;
  const avail = availableOf(state);
  const lamp = useRef();
  const flame = useRef();
  const petals = useRef();
  const halo = useRef();
  const beacon = useRef();
  // Kertas menyala: tanpa kabut, supaya dari pulau lain tetap hangat, bukan pucat.
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide, fog: false }), []);
  const petalMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#f3c2cc', side: THREE.DoubleSide, roughness: 0.7 }),
    [],
  );
  useEffect(() => {
    let live = true;
    fontsReady.then(() => {
      if (!live) return;
      mat.map = lanternPaper();
      mat.needsUpdate = true;
    });
    return () => {
      live = false;
      mat.map?.dispose();
      mat.dispose();
      petalMat.dispose();
    };
  }, [mat, petalMat]);
  // knownN: lentera yang sudah ada saat halaman dibuka langsung di langit;
  // yang dilepas sesudahnya diterbangkan dari dai ke tempatnya.
  const sim = useRef({ knownN: n, fly: null, t0: 0, appear: 1, emit: 0, P: [] });
  const [flying, setFlying] = useState(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const paused = isMotionOff;
  useFrame(({ clock, camera }, dt) => {
    const S = sim.current;
    const still = isMotionOff(); // "Jeda animasi": langsung di langit, tanpa goyang/kelopak
    const t = still ? 0 : clock.elapsedTime;
    const L = lamp.current;
    if (!L) return;
    if (n > S.knownN) {
      S.knownN = n;
      if (!still) {
        S.fly = n - 1;
        S.t0 = clock.elapsedTime;
        setFlying(n - 1);
      }
    }
    let k = 0;
    if (S.fly !== null) {
      k = Math.min(1, (clock.elapsedTime - S.t0) / LT_RISE);
      if (k >= 1) {
        S.fly = null;
        S.appear = 0;
        setFlying(null);
      }
    }
    const target = S.fly !== null ? LT_SLOT(S.fly) : LT_SKY;
    const rise = Math.min(1, k / 0.25); // naik tegak dulu
    const drift = k <= 0.25 ? 0 : (k - 0.25) / 0.75;
    const e = drift * drift * (3 - 2 * drift);
    L.position.set(
      THREE.MathUtils.lerp(LT_REST.x, target.x, e),
      LT_REST.y + rise * 1.4 + e * (target.y - LT_REST.y - 1.4) + Math.sin(t * 0.7) * 0.05 * k,
      THREE.MathUtils.lerp(LT_REST.z, target.z, e),
    );
    L.rotation.z = Math.sin(t * 0.9) * 0.05 * k;
    L.rotation.x = Math.sin(t * 0.6 + 1) * 0.04 * k;
    // Lentera di dai: tampil bila masih ada yang menunggu (muncul pelan
    // sesudah yang sebelumnya terbang); saat terbang selalu tampil.
    S.appear = Math.min(1, S.appear + dt / 1.2);
    const show = S.fly !== null ? 1 : avail > 0 ? (still ? 1 : S.appear) : 0;
    L.visible = show > 0.01;
    const f = 0.82 + 0.18 * Math.sin(t * 9.1) * Math.sin(t * 3.7);
    mat.color.setRGB(f * 1.0, f * 0.86, f * 0.8);
    L.scale.setScalar(show * (1 + (SKY_SCALE - 1) * e));
    if (halo.current) {
      halo.current.material.opacity = 0.25 + 0.6 * k;
      halo.current.scale.setScalar(0.5 + 0.25 * f);
    }
    // Dari pulau lain lentera-lentera tetap terlihat: titik hangat seukuran
    // bintang di tengah kelompoknya (ukuran layar tetap, tanpa kabut).
    const B = beacon.current;
    if (B) {
      const d = camera.position.distanceTo(LT_SKY);
      B.position.copy(camera.position).sub(LT_SKY).setLength(1.2).add(LT_SKY);
      const far = THREE.MathUtils.smoothstep(d, 9, 22);
      B.material.opacity = n > 0 ? far * (0.5 + 0.15 * f) : 0;
      B.visible = B.material.opacity > 0.01;
    }
    if (flame.current) flame.current.scale.setScalar(0.02 * (0.9 + 0.2 * f));
    // Kelopak aprikot: deras dari lentera yang terbang, sesekali dari langit.
    S.emit -= dt;
    if ((S.fly !== null || n > 0) && S.emit <= 0 && !still) {
      S.emit = S.fly !== null ? 0.18 : 1.6;
      const from = S.fly !== null ? L.position : LT_SLOT(Math.floor(Math.random() * Math.min(n, SKY_MAX)));
      const q = S.P.length < PETAL_N ? {} : S.P.find((p) => p.life <= 0);
      if (q) {
        if (S.P.length < PETAL_N && !S.P.includes(q)) S.P.push(q);
        Object.assign(q, {
          x: from.x + (Math.random() - 0.5) * 0.15,
          y: from.y,
          z: from.z + (Math.random() - 0.5) * 0.15,
          vx: (Math.random() - 0.5) * 0.12,
          vz: (Math.random() - 0.5) * 0.12,
          life: 9,
          ph: Math.random() * 6.3,
        });
      }
    }
    const M = petals.current;
    if (!M) return;
    S.P.forEach((p, i) => {
      if (p.life > 0) {
        p.life -= dt;
        p.x += (p.vx + Math.sin(t * 1.3 + p.ph) * 0.08) * dt;
        p.z += (p.vz + Math.cos(t * 1.1 + p.ph) * 0.08) * dt;
        p.y -= 0.16 * dt;
      }
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(t * 1.7 + p.ph, t * 1.1 + p.ph * 2, t * 0.6);
      dummy.scale.setScalar(p.life > 0 ? Math.min(1, p.life / 1.5) : 0);
      dummy.updateMatrix();
      M.setMatrixAt(i, dummy.matrix);
    });
    for (let i = S.P.length; i < PETAL_N; i++) {
      dummy.scale.setScalar(0);
      dummy.updateMatrix();
      M.setMatrixAt(i, dummy.matrix);
    }
    M.instanceMatrix.needsUpdate = true;
  });
  // Yang terbaru di langit (paling banyak SKY_MAX), kecuali yang sedang terbang.
  const sky = [];
  for (let i = Math.max(0, n - SKY_MAX); i < n; i++) if (i !== flying) sky.push(i);
  return (
    <>
      <group position={[LT.x, 0.02, LT.z]} rotation={[0, LT.rotY, 0]}>
        <BakedPiece name="DaiLentera" />
      </group>
      {sky.map((i) => (
        <SkyLantern key={i} i={i} mat={mat} paused={paused} />
      ))}
      <group ref={lamp} position={LT_REST} visible={avail > 0}>
        <mesh geometry={LANTERN_GEO} material={mat} userData={INK_UD} />
        <mesh geometry={RING_GEO} userData={INK_UD}>
          <meshStandardMaterial color="#8a6a42" roughness={0.8} />
        </mesh>
        <mesh ref={flame} geometry={GLOW_GEO} position={[0, 0.03, 0]} scale={0.02} userData={INK_UD}>
          <meshBasicMaterial color="#ffb060" toneMapped={false} />
        </mesh>
        <sprite ref={halo} position={[0, 0.13, 0]} scale={0.5} userData={INK_UD}>
          <spriteMaterial map={HALO_TEX} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      </group>
      {/* Langit senja sudah terang: titik dibuat jingga pekat (bukan aditif) supaya kontras. */}
      <sprite ref={beacon} scale={0.05} visible={false} userData={INK_UD}>
        <spriteMaterial
          map={HALO_TEX}
          color="#ff5a1a"
          transparent
          depthWrite={false}
          toneMapped={false}
          fog={false}
          sizeAttenuation={false}
          opacity={0}
        />
      </sprite>
      <instancedMesh ref={petals} args={[PETAL_GEO, petalMat, PETAL_N]} frustumCulled={false} userData={INK_UD} />
    </>
  );
}

function LinimasaProps() {
  return (
    <>
      <group position={[TERRACE_ITEMS.floor.x, 0, TERRACE_ITEMS.floor.z]} rotation={[0, TERRACE_ITEMS.floor.rotY, 0]}>
        <BakedPiece name="TerasLantai" />
      </group>
      {['bench', 'stele', 'ema'].map((k) => (
        <group key={k} position={[TERRACE_ITEMS[k].x, 0.02, TERRACE_ITEMS[k].z]} rotation={[0, TERRACE_ITEMS[k].rotY, 0]}>
          <BakedPiece name={{ bench: 'BangkuSenja', stele: 'PrasastiLulus', ema: 'RakEma' }[k]} />
        </group>
      ))}
    </>
  );
}

// --- Stasiun Kota (scripts/blender/stasiun_kota.py)

const KOTA = STATIONS[0];
// Badan kertas lentera (chōchin) di pintu belakang, menyala hangat; rusuk dan
// tutupnya ada di model. Bingkai lokal stasiun.
const CHOCHIN = [-0.28, 0.68].map((x) => [x, 1.118, -2.005]);
const CHOCHIN_GEO = (() => {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push(new THREE.Vector2(0.022 + 0.028 * Math.sin(Math.PI * t) ** 0.8 + 0.002, -t * 0.12));
  }
  return new THREE.LatheGeometry(pts.reverse(), 14);
})();

const ISLAND_ACCENT = Object.fromEntries(ISLANDS.map((I) => [I.id, I.color]));

/** Blok kasar stasiun selama model Blender belum termuat. */
function StationFallback({ S }) {
  const geo = useMemo(() => {
    const B = new Blocks();
    station(B, S, S.terminal ? '#ff9080' : ISLAND_ACCENT[S.island] || '#c89060');
    return B.geometry();
  }, [S]);
  const mat = useMemo(() => townMaterial('#ffffff', { roughness: 0.85, amp: 0.15, dirt: 0.3, vertexColors: true }), []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
}

function StasiunKota() {
  return (
    <group position={[KOTA.x, 0, KOTA.z]} rotation={[0, KOTA.rotY, 0]}>
      <Model name="stasiun-kota" lod="kota">
        <BakedPiece name="StasiunKota">
          <StationFallback S={KOTA} />
        </BakedPiece>
      </Model>
      {CHOCHIN.map((p) => (
        <mesh key={p[0]} geometry={CHOCHIN_GEO} position={p} userData={{ walkIgnore: true, noCast: true }}>
          <meshBasicMaterial color="#ffb27a" toneMapped={false} />
        </mesh>
      ))}
      <Glow position={[-0.45, 1.0, -1.1]} r={0.03} />
    </group>
  );
}

// --- Stasiun pulau (scripts/blender/stasiun_pulau.py): satu GLB, satu potongan
// per stasiun. Lentera kertas (badan menyala) dan lampu gantung dalam rumah
// stasiun, di bingkai lokal masing-masing (sama dengan skrip).
const PULAU = {
  // Pulau Tunas: PulauTunas.jsx. Pulau Sorot: PulauSorot.jsx.
  langit: { piece: 'StasiunLangit', chochin: [-0.48, 0.48].map((x) => [x, 1.118, -1.755]), lamps: [[-0.25, 1.12, -0.98]] },
  mimpi: {
    piece: 'StasiunMimpi',
    chochin: [-0.52, 0.52].map((x) => [x, 1.288, -2.255]),
    lamps: [
      [-1.06, 1.29, -1.22],
      [0, 1.29, -1.22],
    ],
  },
  senja: { piece: 'TerminalSenja', chochin: [-0.6, 0.6, 1.2].map((x) => [x, 1.248, 0.1]), lamps: [] },
};

/** Bangunan Langit Biru, Mimpi, dan Terminal Senja: bahannya diberi bekas cuaca. */
const TUA = new Set(['langit', 'mimpi']);
function Menua({ island }) {
  const baked = useBakedProps();
  useLayoutEffect(() => {
    if (baked && TUA.has(island)) dindingTua(baked.material);
  }, [baked, island]);
  return null;
}

// Tiap pulau satu GLB (stasiun_pulau.py --group): Terminal Senja ikut Mimpi.
function StasiunPulau() {
  return STATIONS.filter((S) => PULAU[S.id]).map((S) => {
    const P = PULAU[S.id];
    return (
      <Model key={S.id} name={`stasiun-pulau-${S.island}`} island={S.island}>
        <Menua island={S.island} />
        <group position={[S.x, 0, S.z]} rotation={[0, S.rotY, 0]}>
          <BakedPiece name={P.piece}>
            <StationFallback S={S} />
          </BakedPiece>
          <PapanStasiun id={S.id} piece={P.piece} />
          {P.chochin.map((p) => (
            <mesh key={p.join()} geometry={CHOCHIN_GEO} position={p} userData={{ walkIgnore: true, noCast: true }}>
              <meshBasicMaterial color={P.color || '#ffb27a'} toneMapped={false} />
            </mesh>
          ))}
          {P.lamps.map((p) => (
            <Glow key={p.join()} position={p} r={0.03} />
          ))}
        </group>
      </Model>
    );
  });
}

// --- Bangunan bab dan titik kisah (scripts/blender/bab_pulau.py): satu GLB per pulau,
// satu potongan per landmark, bingkai lokal sama dengan landmark() di atas.
// chochin: badan lentera kertas yang menyala; glow: inti api/lampu.
const BAB = {
  mercusuar: { piece: 'MercusuarLangit', chochin: [], glow: [[0, 2.4, 0, 0.09]] },
  kafe: { piece: 'KedaiLangit', chochin: [], glow: [] },
  'kisah-doa': { piece: 'RakDoa', chochin: [], glow: [[0.75, 0.25, 0.2, 0.02]] },
  'kisah-bertahan': { piece: 'RuangTunggu', chochin: [[0, 0.888, 0.42]], glow: [] },
};

/** Blok kasar bangunan bab selama model Blender belum termuat. */
function LandmarkFallback({ L }) {
  const geo = useMemo(() => {
    const B = new Blocks();
    landmark(B, L, ISLAND_ACCENT[L.island] || '#c89060');
    return B.geometry();
  }, [L]);
  const mat = useMemo(() => townMaterial('#ffffff', { roughness: 0.85, amp: 0.15, dirt: 0.3, vertexColors: true }), []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
}

// Papan doa bergantung di dua palang rak (bab_pulau.py RAIL_Y), diayun angin:
// tiap baris berayun pelan di palangnya, sesekali hembusan lebih kuat.
const EMA_ROWS = [
  ['RakDoaEmaAtas', 0.56, 0],
  ['RakDoaEmaBawah', 0.3, 1.7],
];
function EmaSway() {
  const refs = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const gust = Math.max(0, Math.sin(t * 0.23)) ** 3;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const ph = EMA_ROWS[i][2];
      g.rotation.x = Math.sin(t * 1.25 + ph) * (0.035 + 0.08 * gust) + Math.sin(t * 2.9 + ph * 2) * 0.012;
    });
  });
  return EMA_ROWS.map(([name, y], i) => (
    <group key={name} position={[0, y, 0]} ref={(g) => (refs.current[i] = g)}>
      <BakedPiece name={name} />
    </group>
  ));
}

// Tiap pulau satu GLB (bab_pulau.py --group).
function BabPulau() {
  return LANDMARKS.filter((L) => BAB[L.id]).map((L) => {
    const P = BAB[L.id];
    return (
      <Model key={L.id} name={`bab-pulau-${L.island}`} island={L.island}>
        <Menua island={L.island} />
        <group position={[L.x, L.y, L.z]} rotation={[0, L.rotY, 0]}>
          <BakedPiece name={P.piece}>
            <LandmarkFallback L={L} />
          </BakedPiece>
          {P.chochin.map((p) => (
            <mesh key={p.join()} geometry={CHOCHIN_GEO} position={p} userData={{ walkIgnore: true, noCast: true }}>
              <meshBasicMaterial color="#ffb27a" toneMapped={false} />
            </mesh>
          ))}
          {P.glow.map(([x, y, z, r]) => (
            <Glow key={`${x},${y},${z}`} position={[x, y, z]} r={r} />
          ))}
          {L.id === 'kisah-doa' && <EmaSway />}
        </group>
      </Model>
    );
  });
}

// --- Cahaya penunjuk titik kisah yang belum dibaca: setitik cahaya hangat
// yang naik-turun pelan di atas tempatnya, padam setelah kartunya dibuka.
const KISAH_MOTES = [
  ...LANDMARKS.filter((L) => L.kisah).map((L) => {
    const up = { 'kisah-doa': 1.15, 'kisah-bertahan': 0.62, 'kisah-adik': 0.75 }[L.id] ?? 1.0;
    return { id: L.id, x: L.x, y: L.y + up, z: L.z };
  }),
  { id: 'kisah-jalan', x: TERRACE_ITEMS.bench.x, y: 0.75, z: TERRACE_ITEMS.bench.z },
  ...NAMA_LANDMARKS.map((L) => ({ id: L.id, x: L.x, y: 1.05, z: L.z })),
];
function KisahMotes() {
  const read = useSyncExternalStore(subscribeKisahRead, getKisahRead);
  const refs = useRef({});
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    KISAH_MOTES.forEach((m, i) => {
      const g = refs.current[m.id];
      if (!g) return;
      g.position.y = m.y + Math.sin(t * 1.1 + i * 1.7) * 0.06;
      g.scale.setScalar(0.022 * (1 + 0.25 * Math.sin(t * 2.3 + i)));
    });
  });
  return KISAH_MOTES.filter((m) => !read.has(m.id)).map((m) => (
    <mesh
      key={m.id}
      ref={(g) => (refs.current[m.id] = g)}
      geometry={GLOW_GEO}
      position={[m.x, m.y, m.z]}
      scale={0.022}
      userData={{ walkIgnore: true, noCast: true }}
    >
      <meshBasicMaterial color="#ffe2b0" toneMapped={false} transparent opacity={0.9} />
    </mesh>
  ));
}

// HP mendatar lebih lebar dari 767 px (useIsMobile) tapi tetap HP: layar
// sentuh dengan sisi pendek < 600 px juga memakai tekstur versi HP.
const COARSE_SMALL =
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(pointer: coarse)').matches &&
  Math.min(window.screen?.width || 9999, window.screen?.height || 9999) < 600;

export default function Linimasa({ isMobile = false }) {
  const lite = isMobile || COARSE_SMALL;
  useLayoutEffect(() => {
    setLinimasaActive(true);
    return () => setLinimasaActive(false);
  }, []);
  return (
    <MobileCtx.Provider value={lite}>
      <group name="linimasa">
        <LinimasaLand />
        <TanahBaru />
        <LinimasaGrass isMobile={isMobile} />
        <LinimasaBlocks />
        <StasiunKota />
        <StasiunPulau />
        <BabPulau />
        <KisahMotes />
        <Model name="kereta">
          <Train />
        </Model>
        <Penanda />
        <Model name="penanda">
          <PapanNama />
        </Model>
        <Model name="linimasa">
          <LinimasaProps />
        </Model>
        <HiasanSenja lite={lite} />
        <Model name="penanda">
          <LenteraHarapan />
        </Model>
        <PulauBandung Model={Model} lite={lite} />
        <JalanKonser Model={Model} lite={lite} />
        <JejakKecil />
        <Model name="pulau-tunas-kota" island="tunas">
          <KotaTunas lite={lite} />
        </Model>
        <Model name="pulau-tunas-langit" island="tunas" lod={null}>
          <LangitTunas lite={lite} />
        </Model>
        <CeritaTunas />
        <Model name="pulau-sorot-konser" island="sorot">
          <KonserSorot lite={lite} />
        </Model>
        <CeritaSorot />
        <CeritaLangit />
        <CeritaMimpi />
        <CeritaSenja />
        <TamanMain />
        <LenteraKota lite={lite} />
        <MimbarBuku />
        <TamanPulau lite={lite} />
        <KembangApi lite={lite} />
        <IslandLoadDriver />
      </group>
    </MobileCtx.Provider>
  );
}
