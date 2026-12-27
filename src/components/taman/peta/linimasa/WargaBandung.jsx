/**
 * Warga Pulau Bandung yang tampak (daftar dan kalimatnya di daftarWarga.js):
 * sosok figureKit yang sama dengan warga kota, tetapi tidak mencari jalan
 * sendiri; tiap orang punya tempat atau jalur bolak-balik yang tetap.
 * Juga layang-layang di tangan anaknya dan kawanan burung di atas gunung.
 *
 * Klik / ketuk / E = ia menoleh, melambai (atau mengangguk kalau tangannya
 * sibuk), lalu bicara; klik lagi untuk kalimat berikutnya.
 * "Jeda animasi" / prefers-reduced-motion: semua diam di pose tenang.
 */
import React, { useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { B, badanTua, createFigure, disposeFigure, figureMaterial } from '../../kit/figureKit';
import {
  poseBreath,
  poseBrowse,
  poseCarry,
  poseElder,
  poseHandsBehind,
  poseHang,
  poseLook,
  poseNod,
  poseRead,
  poseReset,
  poseWalk,
  poseWave,
} from '../../kit/figureMotion';
import { selingan, selinganBaru } from '../../kit/figureSelingan';
import { poseDuduk } from '../../kit/figureDuduk';
import { Gelembung } from '../../kit/WargaBicara';
import { merge } from '../../kit/geometry';
import { PAYUNG_MAT, payungGeo } from '../../kit/payung';
import { makeRng } from '../../kit/rng';
import { dayPhase, townHour, useTownHour } from '../dayClock';
import { hujan } from '../cuaca';
import { PetaWalkContext } from '../walk/context';
import { diam, ucapkan } from '../walk/suaraWarga';
import { getTitipan, obrolan, subscribeTitipan } from '../walk/titipan';
import { acara } from './irama';
import { LEMPAR } from './LapanganSate';
import { BANDUNG, MATA_AIR, bandungGroundY, bandungH, bandungToWorld } from './bandung';
import { lampLit } from './cahayaBandung';
import { TandaKisah } from './LampionKisah';
import { dengar } from './kisahBandung';
import { dengarMuter } from './muter';
import { LAYANG, PEJALAN, RINGAN, WARGA, adaPada, diSelatan, diTimur } from './daftarWarga';
import { linimasaGroundY } from './layout';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { PENJUAL, beriJajan } from './jajan';
import { gitar } from './laguBraga';
import { kabari } from '../walk/jelajah';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const SAPA = { walkHint: 'Sapa', walkActor: 0.17 };
const JAJAN_HINT = { walkHint: 'Sapa dan jajan', walkActor: 0.17 };
const noRay = () => null;
const TUTUP = 7; // detik gelembung tanpa disentuh
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dekati = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const _v = new THREE.Vector3();

/** Hanya satu orang yang bicara pada satu waktu. */
let tutupLain = null;

/** Letak pejalan sekarang, supaya mereka tidak saling menembus. */
const JALAN = new Map();

function to(bone, axis, v, k) {
  bone.rotation[axis] += (v - bone.rotation[axis]) * k;
  // Lengan yang tadinya dipecahkan IK (duduk) diluruskan dulu putarannya.
  if (axis === 'x') bone.rotation.y *= 1 - k;
}

// ------------------------------------------------------------ gaya

/** Melempar di awal gilirannya, menangkap di akhir giliran temannya (irama BolaLempar). */
function lempar(f, t, k, siapa) {
  const u = (((t / LEMPAR) % 2) - siapa + 2) % 2;
  const lepas = u < 0.35 ? Math.sin((u / 0.35) * Math.PI) : 0;
  const siap = u > 1.3 ? Math.min(1, (u - 1.3) / 0.35) : u < 0.15 ? 1 : 0.35;
  const b = f.bones;
  for (const [lengan, siku, s] of [[B.armR, B.foreR, -1], [B.armL, B.foreL, 1]]) {
    to(b[lengan], 'x', -0.7 * siap - 1.2 * lepas, k);
    to(b[lengan], 'z', 0.12 * s, k);
    to(b[siku], 'x', -0.9 * siap + 0.6 * lepas, k);
  }
  b[B.spine].rotation.x += (0.12 * siap - 0.2 * lepas) * k;
}

/** Tiap gaya menulis lapisan lengan dan badan; k = 0 saat sedang disapa. */
const GAYA = {
  masak(f, t, k) {
    // Tangan kanan mengaduk wajan, kiri bertumpu di gerobak.
    const b = f.bones;
    b[B.spine].rotation.x += 0.12 * k;
    b[B.head].rotation.x += 0.22 * k;
    to(b[B.armR], 'x', -0.86 + 0.12 * Math.sin(t * 3.1), k);
    to(b[B.armR], 'z', -0.1 + 0.16 * Math.cos(t * 3.1), k);
    to(b[B.foreR], 'x', -0.72, k);
    to(b[B.armL], 'x', -0.62, k);
    to(b[B.foreL], 'x', -0.6, k);
  },
  makan(f, t, k, seed) {
    // Suapan: dari pangkuan ke mulut, lalu mengunyah sebentar.
    const b = f.bones;
    const u = (t * 0.22 + seed) % 1;
    const up = u < 0.2 ? Math.sin((u / 0.2) * Math.PI) : 0;
    to(b[B.armL], 'x', -0.72, k);
    to(b[B.foreL], 'x', -1.25, k);
    to(b[B.foreL], 'y', 0.5, k);
    to(b[B.armR], 'x', -0.72 - 0.5 * up, k);
    to(b[B.foreR], 'x', -1.2 - 0.85 * up, k);
    to(b[B.foreR], 'z', 0.4 * up, k);
    b[B.head].rotation.x += (0.26 - 0.16 * up + (u > 0.2 && u < 0.6 ? 0.02 * Math.sin(t * 9) : 0)) * k;
  },
  panggil(f, t, k) {
    // Memanggil penumpang: lengan naik mengajak, lalu istirahat.
    const u = (t % 7) / 7;
    const on = u < 0.42 ? Math.sin((u / 0.42) * Math.PI) ** 0.5 : 0;
    const b = f.bones;
    to(b[B.armR], 'x', -1.7, k * on);
    to(b[B.armR], 'z', -0.35, k * on);
    to(b[B.foreR], 'x', -0.5 - 0.45 * Math.sin(t * 6.5), k * on);
    to(b[B.armL], 'x', 0.35, k);
    to(b[B.armL], 'z', 0.5, k);
    to(b[B.foreL], 'x', -1.2, k);
    to(b[B.foreL], 'z', -0.9, k);
  },
  baca: (f, t, k) => poseRead(f, t, k),
  ngobrol(f, t, k, seed) {
    // Bergantian bercerita dengan tangan; yang mendengar mengangguk.
    const b = f.bones;
    const cerita = 0.5 + 0.5 * Math.sin(t * 0.5 + (seed > 0.5 ? Math.PI : 0));
    const c = cerita * cerita * (3 - 2 * cerita);
    to(b[B.armR], 'x', -0.7 - 0.2 * Math.sin(t * 2.3), k * c);
    to(b[B.armR], 'z', -0.32 - 0.12 * Math.sin(t * 1.7), k * c);
    to(b[B.foreR], 'x', -1.25 + 0.3 * Math.sin(t * 2.9), k * c);
    b[B.head].rotation.x += (0.05 * Math.sin(t * 2.6) * c + 0.09 * Math.max(0, Math.sin(t * 1.9)) * (1 - c)) * k;
    b[B.head].rotation.z += 0.06 * Math.sin(t * 0.8 + seed * 4) * k;
  },
  jaga: (f, t, k) => poseHandsBehind(f, k),
  tunggu() {},
  angklung(f, t, k) {
    // Dua tangan memegang angklung setinggi dada; digoyang tiap ketukan.
    const b = f.bones;
    const u = (t % 2.4) / 2.4;
    const goyang = u < 0.35 ? Math.sin(t * 34) * Math.sin((u / 0.35) * Math.PI) : 0;
    to(b[B.armR], 'x', -1.12, k);
    to(b[B.armR], 'z', 0.05 + 0.05 * goyang, k);
    to(b[B.foreR], 'x', -0.6, k);
    to(b[B.foreR], 'z', 0.16 * goyang, k);
    to(b[B.armL], 'x', -0.8, k);
    to(b[B.foreL], 'x', -1.0, k);
    b[B.head].rotation.z += 0.05 * Math.sin((t * Math.PI) / 1.2) * k;
  },
  petik(f, t, k, seed) {
    poseBrowse(f, t * 1.5 + seed * 5, k);
    const b = f.bones;
    b[B.spine].rotation.x += 0.12 * k;
    to(b[B.armL], 'x', -0.85 + 0.14 * Math.sin(t * 1.7 + seed), k);
    to(b[B.foreL], 'x', -0.5, k);
  },
  menari(f, t, k) {
    // Meniru selendang: lengan mengalun bergantian, badan menurun tiap ketuk.
    const b = f.bones;
    const s = Math.sin(t * 1.5);
    const c = Math.cos(t * 1.5);
    const turun = 0.16 + 0.1 * Math.abs(Math.sin(t * 3));
    to(b[B.armL], 'z', 1.25 + 0.5 * s, k);
    to(b[B.armR], 'z', -1.25 + 0.5 * s, k);
    to(b[B.armL], 'x', -0.35 - 0.25 * c, k);
    to(b[B.armR], 'x', -0.35 + 0.25 * c, k);
    to(b[B.foreL], 'x', -0.55 + 0.45 * s, k);
    to(b[B.foreR], 'x', -0.55 - 0.45 * s, k);
    to(b[B.handL], 'z', 0.7 * c, k);
    to(b[B.handR], 'z', 0.7 * c, k);
    b[B.hips].rotation.z += 0.1 * s * k;
    b[B.spine].rotation.z -= 0.14 * s * k;
    b[B.spine].rotation.y += 0.22 * c * k;
    b[B.head].rotation.z += 0.12 * s * k;
    const l = turun * k;
    b[B.thighL].rotation.x -= l;
    b[B.thighR].rotation.x -= l;
    b[B.shinL].rotation.x += l * 2;
    b[B.shinR].rotation.x += l * 2;
    b[B.hips].position.y -= f.m.legLen * (1 - Math.cos(l)) * 2;
  },
  balon(f, t, k) {
    // Seikat balon di tangan kanan, tangan kiri menawarkan.
    const b = f.bones;
    to(b[B.armR], 'x', -1.35 + 0.05 * Math.sin(t * 1.1), k);
    to(b[B.foreR], 'x', -0.85, k);
    const u = Math.max(0, Math.sin(t * 0.7));
    to(b[B.armL], 'x', -0.55 * u, k);
    to(b[B.armL], 'z', 0.35 * u, k);
    to(b[B.foreL], 'x', -0.7 * u, k);
  },
  gitar(f, t, k) {
    // Kiri di leher gitar, kanan memetik; saat lagunya jalan kepalanya ikut.
    const b = f.bones;
    const main = gitar.kini < gitar.sampai ? 1 : 0.25;
    const p = (gitar.kini / gitar.ketuk) * Math.PI;
    to(b[B.armR], 'x', -0.62, k);
    to(b[B.armR], 'z', -0.22, k);
    to(b[B.foreR], 'x', -1.25 + 0.1 * main * Math.sin(p * 2), k);
    to(b[B.foreR], 'z', 0.85 + 0.12 * main * Math.sin(p * 2 + 0.6), k);
    to(b[B.armL], 'x', -0.8, k);
    to(b[B.armL], 'z', 0.62, k);
    to(b[B.foreL], 'x', -0.95, k);
    to(b[B.foreL], 'z', -0.12 + 0.06 * Math.sin(t * 0.9), k);
    b[B.head].rotation.x += (0.14 + 0.06 * main * Math.sin(p)) * k;
    b[B.head].rotation.z += 0.07 * main * Math.sin(p * 0.5) * k;
    b[B.spine].rotation.z += 0.03 * main * Math.sin(p * 0.5) * k;
  },
  lukis(f, t, k) {
    // Beberapa sapuan, lalu mundur melihat hasilnya.
    const b = f.bones;
    const u = (t % 9) / 9;
    const sapu = u < 0.62 ? 1 : 0;
    const halus = sapu ? Math.min(1, u * 12, (0.62 - u) * 12) : 0;
    to(b[B.armR], 'x', -0.55 - 0.62 * halus + 0.1 * halus * Math.sin(t * 2.4), k);
    to(b[B.armR], 'z', -0.08 + 0.16 * halus * Math.sin(t * 1.7), k);
    to(b[B.foreR], 'x', -0.85 + 0.12 * halus * Math.cos(t * 3.1), k);
    to(b[B.armL], 'x', -0.5, k);
    to(b[B.armL], 'z', 0.16, k);
    to(b[B.foreL], 'x', -1.05, k);
    b[B.spine].rotation.x += (0.08 * halus - 0.05 * (1 - halus)) * k;
    b[B.head].rotation.z += 0.14 * (1 - halus) * k;
  },
  kipas(f, t, k) {
    // Mengipas bara: cepat sebentar, lalu istirahat dan membalik dagangannya.
    const b = f.bones;
    const u = (t % 6) / 6;
    const kipas = u < 0.6 ? Math.min(1, u * 10, (0.6 - u) * 10) : 0;
    to(b[B.armR], 'x', -0.72, k);
    to(b[B.armR], 'z', -0.12, k);
    to(b[B.foreR], 'x', -0.75 + 0.05 * kipas * Math.sin(t * 13), k);
    to(b[B.foreR], 'z', 0.34 * kipas * Math.sin(t * 13), k);
    to(b[B.armL], 'x', -0.7 - 0.1 * (1 - kipas) * Math.sin(t * 2.6), k);
    to(b[B.foreL], 'x', -0.65, k);
    b[B.spine].rotation.x += 0.12 * k;
    b[B.head].rotation.x += 0.2 * k;
  },
  pikul(f, t, k) {
    // Tangan kanan menahan pikulan di bahu, kiri mengayun ringan.
    const b = f.bones;
    to(b[B.armR], 'x', -1.5, k);
    to(b[B.armR], 'z', -0.12, k);
    to(b[B.foreR], 'x', -1.3, k);
    b[B.head].rotation.z += 0.05 * k;
  },
  // Berlatih pelan; begitu air mancurnya menari, gerakannya penuh dan serempak.
  rampak: (f, t, k, seed) => GAYA.menari(f, (t - seed * 20) * 1.496, k * (0.4 + 0.6 * acara.k)),
  lemparA: (f, t, k, seed) => lempar(f, t - seed * 20, k, 0),
  lemparB: (f, t, k, seed) => lempar(f, t - seed * 20, k, 1),
  layangan(f, t, k) {
    // Benang ditarik-ulur, kepala mendongak.
    const b = f.bones;
    const tarik = 0.5 + 0.5 * Math.sin(t * 1.3);
    to(b[B.armR], 'x', -1.55 + 0.35 * tarik, k);
    to(b[B.foreR], 'x', -0.55 - 0.5 * tarik, k);
    to(b[B.armL], 'x', -0.95, k);
    to(b[B.foreL], 'x', -0.95, k);
    b[B.head].rotation.x -= 0.42 * k;
    b[B.spine].rotation.x -= 0.08 * k;
  },
};
// Tangannya penuh: menyapa dengan anggukan, pekerjaannya jalan terus.
const SIBUK = new Set(['masak', 'makan', 'baca', 'petik', 'layangan', 'angklung', 'balon', 'lemparA', 'lemparB', 'gitar', 'lukis', 'kipas', 'pikul']);
// Yang membuka payung saat hujan; sisanya sudah teduh atau bertopi caping.
const BERPAYUNG = new Set(['panggil', undefined, 'layangan', 'balon']);

/** Tinggi pijakan di (x, z) lokal; peron stasiun ikut. */
function lantai(x, z) {
  const w = bandungToWorld(x, z);
  return bandungGroundY(w.x, w.z) === null ? bandungH(x, z) : (linimasaGroundY(w.x, w.z) ?? bandungH(x, z));
}

// ------------------------------------------------------------ yang dipegang

const warnai = (g, w) => {
  const c = new THREE.Color(w);
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
};
const KEEP = ['position', 'normal', 'color'];
/** Piring batagor: piring, tiga potong, bumbu kacang. */
const PIRING_GEO = merge(
  [
    warnai(new THREE.CylinderGeometry(0.095, 0.06, 0.022, 14), '#f4efe4'),
    warnai(new THREE.CylinderGeometry(0.066, 0.066, 0.008, 12).translate(0, 0.014, 0), '#8a4a22'),
    ...[[0.03, 0.02], [-0.032, 0.012], [0.004, -0.034]].map(([x, z]) => warnai(new THREE.SphereGeometry(0.027, 8, 6).translate(x, 0.03, z), '#d79a4a')),
  ],
  KEEP,
);
/** Angklung kecil: bingkai dan tiga tabung bambu. */
const ANGKLUNG_GEO = merge(
  [
    ...[-0.1, 0.0, 0.1].map((x, i) => warnai(new THREE.CylinderGeometry(0.02, 0.02, 0.26 - i * 0.05, 8).translate(x, 0.1 - i * 0.025, 0), '#d9b46a')),
    ...[-0.15, 0.15].map((x) => warnai(new THREE.CylinderGeometry(0.008, 0.008, 0.38, 6).translate(x, 0.12, 0), '#8a5a30')),
    ...[-0.05, 0.27].map((y) => warnai(new THREE.CylinderGeometry(0.009, 0.009, 0.32, 6).rotateZ(Math.PI / 2).translate(0, y, 0), '#8a5a30')),
  ],
  KEEP,
);
/** Seikat balon: talinya bertemu di genggaman. */
const BALON_GEO = merge(
  [[-0.17, 0.86, 0.05, '#e0483c'], [0.15, 0.92, 0.08, '#f2b83c'], [0, 1.1, -0.06, '#4f9ac0'], [-0.12, 0.74, -0.15, '#6fae5a'], [0.19, 0.72, -0.1, '#d977a0'], [0.02, 0.8, 0.19, '#8a6ac0']].flatMap(([x, y, z, w]) => {
    const l = Math.hypot(x, y, z);
    const tali = new THREE.CylinderGeometry(0.003, 0.003, l - 0.1, 4).translate(0, (l - 0.1) / 2, 0);
    tali.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z).normalize()));
    return [warnai(new THREE.SphereGeometry(0.115, 14, 10).scale(1, 1.18, 1).translate(x, y, z), w), warnai(tali, '#f4ead8')];
  }),
  KEEP,
);
const PETI_GEO = warnai(new THREE.BoxGeometry(0.36, 1, 0.3).translate(0, -0.5, 0), '#8a6238');
const BENDA_MAT = lampLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
/** Gitar kayu, kipas anyaman, kuas, palet, dan pikulan cuanki. */
const GITAR_GEO = merge(
  [
    ...[[0, 0.105], [0.13, 0.08]].flatMap(([x, r]) => [warnai(new THREE.CylinderGeometry(r, r, 0.055, 22).rotateX(Math.PI / 2).translate(x, 0, 0), '#c07a3a'), warnai(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.058, 22).rotateX(Math.PI / 2).translate(x, 0, 0.001), '#dba05a')]),
    warnai(new THREE.CylinderGeometry(0.03, 0.03, 0.062, 16).rotateX(Math.PI / 2).translate(0.085, 0, 0.001), '#2a1a12'),
    warnai(new THREE.BoxGeometry(0.36, 0.03, 0.022).translate(0.37, 0, 0.018), '#5a3622'),
    warnai(new THREE.BoxGeometry(0.08, 0.044, 0.02).translate(0.57, 0, 0.014), '#3a2218'),
    warnai(new THREE.BoxGeometry(0.014, 0.07, 0.012).translate(-0.045, 0, 0.034), '#3a2218'),
    ...[-0.009, -0.003, 0.003, 0.009].map((y) => warnai(new THREE.BoxGeometry(0.6, 0.0016, 0.0016).translate(0.26, y, 0.036), '#f4efe4')),
  ],
  KEEP,
);
const KIPAS_GEO = merge([warnai(new THREE.BoxGeometry(0.15, 0.13, 0.008).translate(0, 0.12, 0), '#d9b46a'), ...[-0.045, 0, 0.045].map((x) => warnai(new THREE.BoxGeometry(0.008, 0.13, 0.011).translate(x, 0.12, 0), '#a4743a')), warnai(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6).translate(0, 0.02, 0), '#8a5a30')], KEEP);
const KUAS_GEO = merge([warnai(new THREE.CylinderGeometry(0.0055, 0.007, 0.17, 6).rotateX(1.25).translate(0, 0.02, 0.07), '#8a5a30'), warnai(new THREE.SphereGeometry(0.011, 8, 6).scale(1, 1, 1.8).translate(0, 0.045, 0.158), '#3f6f9f')], KEEP);
const PALET_GEO = merge([warnai(new THREE.CylinderGeometry(0.085, 0.085, 0.01, 20).scale(1.25, 1, 0.9), '#b98a56'), ...['#c8402f', '#f0b03c', '#3f6f9f', '#f4efe4', '#5f8f5a'].map((w, i) => warnai(new THREE.SphereGeometry(0.014, 8, 6).scale(1, 0.5, 1).translate(0.075 * Math.cos(i * 0.75 - 0.4), 0.008, 0.05 * Math.sin(i * 0.75 - 0.4)), w))], KEEP);
const PIKUL_GEO = merge(
  [
    warnai(new THREE.CylinderGeometry(0.014, 0.014, 1.14, 8).rotateX(Math.PI / 2), '#c79a52'),
    ...[-0.47, 0.47].flatMap((z, i) => [
      ...[-0.09, 0.09].flatMap((x) => [warnai(new THREE.CylinderGeometry(0.004, 0.004, 0.32, 5).rotateZ(-x * 3).translate(x * 0.5, -0.15, z), '#8a5a30')]),
      warnai(new THREE.BoxGeometry(0.23, 0.27, 0.21).translate(0, -0.44, z), i ? '#4a7f8c' : '#b8553f'),
      warnai(new THREE.BoxGeometry(0.25, 0.018, 0.23).translate(0, -0.3, z), '#e9dcc0'),
      warnai(new THREE.BoxGeometry(0.236, 0.02, 0.216).translate(0, -0.44, z), '#e9dcc0'),
    ]),
    warnai(new THREE.CylinderGeometry(0.075, 0.07, 0.08, 16).translate(0, -0.255, 0.47), '#b4b8b6'),
    warnai(new THREE.CylinderGeometry(0.03, 0.078, 0.025, 16).translate(0, -0.205, 0.47), '#cfd3d0'),
    ...[0, 1, 2].map((i) => warnai(new THREE.CylinderGeometry(0.045, 0.028, 0.03, 12, 1, true).translate(0.04 * (i - 1), -0.275 + 0.012 * i, -0.47), '#f3efe4')),
  ],
  KEEP,
);
/** Menempel di badan, bukan di tangan: [bentuk, tinggi (x tinggi mata), x, z, putaran]. */
const DI_BADAN = { gitar: [GITAR_GEO, 0.62, -0.09, 0.15, [0.12, -0.12, 0.34]], pikul: [PIKUL_GEO, 0.9, -0.105, 0, [0, 0, 0]] };
const BENDA_KIRI = { lukis: PALET_GEO };
const BENDA = { kipas: [KIPAS_GEO, B.handR], lukis: [KUAS_GEO, B.handR], makan: [PIRING_GEO, B.handL], angklung: [ANGKLUNG_GEO, B.handR], balon: [BALON_GEO, B.handR] };

// ------------------------------------------------------------ satu orang

const BAYANG_GEO = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
const BAYANG_MAT = new THREE.MeshBasicMaterial({ color: '#1c1f2a', transparent: true, opacity: 0.26, depthWrite: false });
const HIT_GEO = new THREE.SphereGeometry(0.42, 8, 6);
const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

function Orang({ def, material, seed, tangan }) {
  const walking = useContext(PetaWalkContext);
  const g = useRef(null);
  const fig = useMemo(() => createFigure(def.spec, material), [def, material]);
  useEffect(() => () => disposeFigure(fig), [fig]);
  const benda = useRef(null);
  const kiriRef = useRef(null);
  const badan = useRef(null);
  const payung = useRef(null);
  const [obrol, setObrol] = useState(null); // kalimat percakapan ini
  const [bicara, setBicara] = useState(-1);
  const [hover, setHover] = useState(false);
  const rute = def.rute;
  const [mulai] = useState(() => {
    const [x, z] = rute ? rute[Math.floor(seed * rute.length)] : def.di;
    return { x, z };
  });
  const st = useRef(null);
  if (st.current === null) {
    const i = rute ? Math.floor(seed * rute.length) : 0;
    st.current = {
      x: mulai.x,
      z: mulai.z,
      y: null,
      yaw: rute ? 0 : Math.atan2(def.hadap[0] - mulai.x, def.hadap[1] - mulai.z),
      i,
      arah: i === (rute?.length ?? 0) - 1 ? -1 : 1,
      tunggu: 0.5 + seed * 3,
      fase: 0,
      jalan: 0,
      kerja: 1,
      sapa: 0,
      teduh: 0,
      lambai: 0,
      lirik: 0,
      dongak: 0,
      sudahSapa: -99,
      diam: 0,
    };
  }

  useEffect(() => {
    if (bicara < 0) return undefined;
    ucapkan(def.id, obrol[bicara]);
    if (walking) {
      dengar(def.id, obrol[bicara]);
      dengarMuter(def.id, obrol[bicara]);
    }
    const tutup = () => setBicara(-1);
    tutupLain = tutup;
    const id = setTimeout(tutup, TUTUP * 1000);
    return () => {
      clearTimeout(id);
      diam();
      if (tutupLain === tutup) tutupLain = null;
    };
  }, [bicara, obrol, def, walking]);
  useEffect(() => {
    if (!hover) return undefined;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover]);
  useEffect(() => () => JALAN.delete(def.id), [def]);

  const m = fig.m;
  useFrame(({ clock, camera }, delta) => {
    if (!g.current) return;
    const dt = Math.min(delta, 0.05);
    const s = st.current;
    const calm = isMotionOff();
    const t = calm ? seed * 9 : clock.elapsedTime + seed * 20;
    _v.copy(camera.position);
    g.current.parent.worldToLocal(_v);
    const dx = _v.x - s.x;
    const dz = _v.z - s.z;
    const jauh = Math.hypot(dx, dz);
    // Ditinggal pergi: obrolannya selesai.
    if (walking && bicara >= 0 && jauh > 3) setBicara(-1);
    // Pejalan kaki mendekat: dilambai sekali tiap setengah menit.
    if (walking && jauh < 1.4 && bicara < 0 && clock.elapsedTime - s.sudahSapa > 30) {
      s.sudahSapa = clock.elapsedTime;
      s.lambai = 1.7;
    }
    let mauYaw = def.hadap ? Math.atan2(def.hadap[0] - s.x, def.hadap[1] - s.z) : s.yaw;
    let gerak = false;
    if (rute && bicara < 0 && !calm) {
      const T = rute[s.i];
      const ux = T[0] - s.x;
      const uz = T[1] - s.z;
      const d = Math.hypot(ux, uz);
      if (s.tunggu > 0) {
        s.tunggu -= dt;
        if (T[2] && d < 0.06) mauYaw = Math.atan2(T[3] - s.x, T[4] - s.z);
      } else if (d < 0.05) {
        if (T[2] && !s.singgah) {
          s.singgah = true;
          s.tunggu = T[2];
        } else {
          s.singgah = false;
          if (s.i + s.arah < 0 || s.i + s.arah >= rute.length) s.arah *= -1;
          s.i += s.arah;
        }
      } else {
        mauYaw = Math.atan2(ux, uz);
        const depan = (ox, oz, r) => Math.hypot(ox, oz) < r && (ox * ux + oz * uz) / (d * (Math.hypot(ox, oz) || 1)) > 0.3;
        let halang = walking && depan(dx, dz, 0.62);
        for (const [id, p] of JALAN) if (id < def.id && depan(p.x - s.x, p.z - s.z, 0.42)) halang = true;
        // Tidak saling menunggu selamanya.
        s.diam = halang ? s.diam + dt : 0;
        if (!halang || (s.diam > 4 && !(walking && jauh < 0.45))) {
          const belok = Math.abs(wrap(mauYaw - s.yaw));
          const step = Math.min(d, def.laju * (belok > 0.9 ? 0.2 : 1) * dt);
          s.x += (ux / d) * step;
          s.z += (uz / d) * step;
          s.fase += (step / (2 * m.legLen * Math.sin(0.4) * m.scale)) * Math.PI;
          gerak = true;
        }
      }
      let p = JALAN.get(def.id);
      if (!p) JALAN.set(def.id, (p = { x: 0, z: 0 }));
      p.x = s.x;
      p.z = s.z;
    }
    if (bicara >= 0 && !def.duduk && !SIBUK.has(def.gaya)) mauYaw = Math.atan2(dx, dz);
    s.yaw = wrap(s.yaw + wrap(mauYaw - s.yaw) * Math.min(1, dt * (gerak ? 6 : 3.4)));
    s.jalan = dekati(s.jalan, gerak ? 1 : 0, 7, dt);
    s.lambai = Math.max(0, s.lambai - dt);
    s.sapa = dekati(s.sapa, s.lambai > 0.25 && !calm ? 1 : 0, 7, dt);
    const sibuk = SIBUK.has(def.gaya) || def.duduk;
    s.kerja = dekati(s.kerja, bicara >= 0 && !sibuk ? 0 : 1, 5, dt);

    // Lantai dibaca ulang: tanahnya bisa baru termuat, titian melengkung.
    const y = lantai(s.x, s.z) + (def.pijak ?? 0);
    s.y = s.y === null || !rute ? y : dekati(s.y, y, 14, dt);

    let naik = 0;
    poseReset(fig);
    if (badanTua(def.spec.body)) poseElder(fig, def.duduk ? 0.6 : 1);
    if (def.duduk) poseDuduk(fig, 1, { gaya: def.gayaDuduk || 'pangku', seatH: def.duduk / m.scale, t: calm ? 0 : t, seed: seed * 6 });
    poseBreath(fig, t, seed * 6, 1 - 0.7 * s.jalan, !def.duduk);
    poseWalk(fig, s.fase, s.jalan, { stride: 0.4, holdL: def.spec.gear?.includes('basket') });
    if (def.spec.gear?.includes('basket')) {
      poseCarry(fig, 'basket', s.fase, s.jalan);
      poseHang(fig, true, 1);
    }
    if (def.gaya) GAYA[def.gaya](fig, t, s.kerja, seed);
    // Yang menunggu, berjaga dan berjalan: gerak selingan acak.
    if (!calm && !def.duduk && (def.gaya === 'tunggu' || def.gaya === 'jaga' || (rute && !def.gaya))) {
      s.sela ??= selinganBaru(seed * 6);
      const gear = def.spec.gear ?? [];
      const kering = hujan() < 0.15;
      naik = selingan(s.sela, fig, dt, {
        boleh: bicara < 0 && s.sapa < 0.05 && s.lambai <= 0,
        jalan: gerak || s.jalan > 0.25,
        L: kering && !gear.some((x) => ['basket', 'book', 'bucket'].includes(x)),
        R: kering && !gear.some((x) => ['stick', 'broom', 'ladle', 'cane'].includes(x)),
        lega: false,
        jam: townHour(),
        tua: badanTua(def.spec.body),
        anak: false,
        topi: gear.some((x) => ['cap', 'caping', 'brim', 'hood', 'headphones', 'beret'].includes(x)),
        sapa: null,
        rnd: Math.random,
      });
    }
    if (s.sapa > 0.01) {
      if (sibuk) poseNod(fig, 1.7 - s.lambai, s.sapa);
      else poseWave(fig, 1.7 - s.lambai, s.sapa);
    }
    // Hujan: payung dibuka di tangan kiri (balon tetap di kanan).
    s.teduh = dekati(s.teduh, !def.duduk && BERPAYUNG.has(def.gaya) && hujan() > 0.15 ? 1 : 0, 3, dt);
    const kiri = def.gaya === 'balon' || def.gaya === 'layangan';
    if (s.teduh > 0.01) {
      to(fig.bones[kiri ? B.armL : B.armR], 'x', -1.0, s.teduh);
      to(fig.bones[kiri ? B.armL : B.armR], 'z', 0, s.teduh);
      to(fig.bones[kiri ? B.foreL : B.foreR], 'x', -1.25, s.teduh);
      to(fig.bones[kiri ? B.foreL : B.foreR], 'z', 0, s.teduh);
    }
    const rel = wrap(Math.atan2(dx, dz) - s.yaw);
    const lihat = bicara >= 0 || s.lambai > 0 || (walking && jauh < 1.1 && !gerak);
    const kepala = (m.headY * m.scale * (def.duduk ? 0.74 : 1)) + (s.y ?? 0);
    s.lirik = dekati(s.lirik, lihat && Math.abs(rel) < 2 ? rel : gerak ? 0 : 0.35 * Math.sin(t * 0.37 + seed * 5), 4, dt);
    s.dongak = dekati(s.dongak, lihat ? THREE.MathUtils.clamp(-Math.atan2(_v.y - kepala, Math.max(0.4, jauh)), -0.6, 0.2) : 0, 4, dt);
    poseLook(fig, s.lirik, s.dongak);

    g.current.position.set(s.x, s.y + naik * m.scale, s.z);
    g.current.rotation.y = s.yaw;
    // Bendanya mengikuti tangan tetapi tetap tegak, seperti dipegang sungguhan.
    if (benda.current) {
      fig.mesh.updateWorldMatrix(true, true);
      g.current.worldToLocal(_v.setFromMatrixPosition(fig.bones[BENDA[def.gaya][1]].matrixWorld));
      benda.current.position.copy(_v);
      benda.current.position.y += def.gaya === 'makan' ? 0.05 : 0.02;
      benda.current.position.z += 0.05;
      if (def.gaya === 'kipas') benda.current.rotation.set(0.5, 0, fig.bones[B.foreR].rotation.z * 1.6 - 0.5);
      if (def.gaya === 'angklung') benda.current.rotation.z = fig.bones[B.foreR].rotation.z * 1.2;
    }
    if (kiriRef.current) {
      g.current.worldToLocal(_v.setFromMatrixPosition(fig.bones[B.handL].matrixWorld));
      kiriRef.current.position.set(_v.x, _v.y + 0.03, _v.z + 0.05);
    }
    if (badan.current && def.gaya === 'pikul') {
      // Kotaknya mengayun mengikuti langkah.
      // Kentongannya hanya terdengar dari dekat, sesekali, selagi berjalan.
      s.tok = (s.tok ?? 4) - delta;
      if (s.tok <= 0) {
        s.tok = 7;
        const q = trainSfxSpace(camera, g.current.getWorldPosition(_v), 3.2);
        if (walking && s.jalan > 0.5) playTrainSfx('tok', q.level, q.pan);
      }
      badan.current.position.y = DI_BADAN.pikul[1] * m.headY + 0.012 * s.jalan * Math.abs(Math.sin(s.fase));
      badan.current.rotation.x = 0.035 * s.jalan * Math.sin(s.fase * 2);
    }
    if (payung.current) {
      payung.current.visible = s.teduh > 0.05;
      if (payung.current.visible) {
        fig.mesh.updateWorldMatrix(true, true);
        payung.current.position.copy(g.current.worldToLocal(_v.setFromMatrixPosition(fig.bones[kiri ? B.handL : B.handR].matrixWorld)));
        payung.current.scale.set(s.teduh, 0.6 + 0.4 * s.teduh, s.teduh);
        payung.current.rotation.set(0.05 * Math.sin(t * 1.3), 0, (kiri ? 0.16 : -0.16) + 0.03 * Math.sin(t * 0.9));
      }
    }
    // Genggaman tangan kanan untuk benang layang-layang (matriks bingkai lalu).
    if (tangan) tangan.current = g.current.parent.worldToLocal(_v.setFromMatrixPosition(fig.bones[B.handR].matrixWorld)).toArray();
  });

  const klik = (e) => {
    e.stopPropagation();
    if (bicara < 0) {
      tutupLain?.();
      st.current.lambai = 1.7;
      st.current.sudahSapa = 1e9;
      setObrol(walking ? obrolan(def.id, def.kata) : def.kata);
      setBicara(0);
      const J = walking && def.jajan ? beriJajan(def.id, def.jajan) : null;
      if (J) kabari(J.nama, J.teks, true);
    } else setBicara(bicara + 1 < obrol.length ? bicara + 1 : -1);
  };
  // Meja dagangannya memanggil sapaan yang sama (BragaHidup.jsx).
  useEffect(() => {
    if (!def.jajan) return undefined;
    PENJUAL.set(def.id, klik);
    return () => PENJUAL.delete(def.id);
  });
  const tinggi = (m.headY + m.hs) * (def.duduk ? 0.86 : 1);
  return (
    <group
      ref={g}
      position={[mulai.x, 0, mulai.z]}
      scale={m.scale}
      userData={def.jajan ? JAJAN_HINT : SAPA}
      onClick={klik}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
    >
      <mesh geometry={HIT_GEO} material={HIT_MAT} position={[0, tinggi * 0.55, 0]} userData={SOFT} />
      {!def.duduk && <mesh geometry={BAYANG_GEO} material={BAYANG_MAT} position={[0, 0.012, 0]} scale={m.hw * 1.6} userData={SOFT} raycast={noRay} />}
      <primitive object={fig.mesh} />
      {walking && bicara < 0 && <TandaKisah warga={def.id} y={(m.headY + m.hs) * (def.duduk ? 0.94 : 1) + 0.24} />}
      {def.pijak && <mesh geometry={PETI_GEO} material={BENDA_MAT} scale={[1, def.pijak / m.scale + 0.05, 1]} userData={SOFT} raycast={noRay} />}
      {BENDA[def.gaya] && <mesh ref={benda} geometry={BENDA[def.gaya][0]} material={BENDA_MAT} userData={SOFT} raycast={noRay} />}
      {BENDA_KIRI[def.gaya] && <mesh ref={kiriRef} geometry={BENDA_KIRI[def.gaya]} material={BENDA_MAT} rotation={[0.35, 0, 0]} userData={SOFT} raycast={noRay} />}
      {DI_BADAN[def.gaya] && <mesh ref={badan} geometry={DI_BADAN[def.gaya][0]} material={BENDA_MAT} position={[DI_BADAN[def.gaya][2], DI_BADAN[def.gaya][1] * m.headY, DI_BADAN[def.gaya][3]]} rotation={DI_BADAN[def.gaya][4]} userData={SOFT} raycast={noRay} />}
      {!def.duduk && BERPAYUNG.has(def.gaya) && <mesh ref={payung} visible={false} geometry={payungGeo(seed, tinggi * 0.62)} material={PAYUNG_MAT} userData={SOFT} raycast={noRay} />}
      {(bicara >= 0 || (hover && !walking)) && (
        <Gelembung name={def.nama} line={bicara >= 0 ? obrol[bicara] : null} more={bicara + 1 < (obrol?.length ?? 0)} y={tinggi + 0.34} bubble={walking ? 0 : 8} />
      )}
    </group>
  );
}

// ------------------------------------------------------------ layang-layang

const LAYANG_GEO = (() => {
  // Belah ketupat, dua warna, sedikit menekuk di tulang tengah.
  const g = new THREE.BufferGeometry();
  const P = [[0, 0.34, 0], [0.25, 0.08, -0.05], [0, -0.34, 0], [-0.25, 0.08, -0.05], [0, 0.08, 0]];
  const T = [[0, 4, 1, '#e4483c'], [4, 2, 1, '#ffd25a'], [0, 3, 4, '#ffd25a'], [4, 3, 2, '#e4483c']];
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  for (const [a, b, d, w] of T) {
    pos.push(...P[a], ...P[b], ...P[d]);
    c.set(w);
    for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
// Layangan kedua, setelah dikembalikan: biru, terbang lebih tinggi.
const LAYANG_BIRU_GEO = (() => {
  const g = LAYANG_GEO.clone();
  const c = g.attributes.color;
  const biru = [new THREE.Color('#2f7fc0'), new THREE.Color('#d8ecf4')];
  for (let i = 0; i < c.count; i++) c.setXYZ(i, ...biru[[0, 1, 1, 0][Math.floor(i / 3)]].toArray());
  return g;
})();
const LAYANG_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, emissive: '#5a2a18', emissiveIntensity: 0.5 });
const BENANG_N = 20;
const EKOR_N = 9;
const EKOR_GEO = new THREE.PlaneGeometry(0.05, 0.075);
const EKOR_MAT = new THREE.MeshBasicMaterial({ color: '#ffe0a0', side: THREE.DoubleSide });

function Layangan({ di, tangan, biru = false }) {
  const semua = useRef(null);
  const kite = useRef(null);
  const ekor = useRef(null);
  const benang = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(BENANG_N * 3), 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#fff4e0', transparent: true, opacity: 0.55 }));
    l.frustumCulled = false;
    l.raycast = noRay;
    l.userData = SOFT;
    return l;
  }, []);
  useEffect(
    () => () => {
      benang.geometry.dispose();
      benang.material.dispose();
    },
    [benang],
  );
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!kite.current || !ekor.current) return;
    // Hujan: layangannya diturunkan dulu.
    semua.current.visible = hujan() < 0.15;
    const t = (isMotionOff() ? 0 : clock.elapsedTime) + (biru ? 41 : 0);
    const x = di[0] + LAYANG.x + (biru ? 1.5 : 0) + 0.5 * Math.sin(t * 0.43) + 0.14 * Math.sin(t * 1.3);
    const y = LAYANG.y + (biru ? 0.85 : 0) + 0.3 * Math.sin(t * 0.61 + 1) + 0.09 * Math.sin(t * 1.9);
    const z = di[1] + LAYANG.z + 0.35 * Math.cos(t * 0.37);
    kite.current.position.set(x, y, z);
    kite.current.rotation.set(0.5, 0.75, 0.3 * Math.sin(t * 0.83) + 0.12 * Math.sin(t * 2.1), 'YXZ');
    kite.current.updateMatrix();
    const [hx, hy, hz] = tangan.current ?? [di[0], 0.5, di[1]];
    const p = benang.geometry.attributes.position;
    for (let i = 0; i < BENANG_N; i++) {
      const f = i / (BENANG_N - 1);
      p.setXYZ(i, hx + (x - hx) * f, hy + (y - hy) * f - 0.42 * Math.sin(Math.PI * f) * (1 - 0.3 * f), hz + (z - hz) * f);
    }
    p.needsUpdate = true;
    for (let i = 0; i < EKOR_N; i++) {
      const f = (i + 1) / EKOR_N;
      _v.set(0, -0.34, 0).applyMatrix4(kite.current.matrix);
      o.position.set(_v.x - 0.55 * f + 0.09 * f * Math.sin(t * 3.4 - i * 0.8), _v.y - 0.62 * f + 0.05 * Math.sin(t * 2.7 - i * 0.9), _v.z - 0.3 * f);
      o.rotation.set(0.3, 0.75 + Math.sin(t * 3 - i), 0.8 * Math.sin(t * 2.6 - i * 0.7));
      o.updateMatrix();
      ekor.current.setMatrixAt(i, o.matrix);
    }
    ekor.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group ref={semua}>
      <mesh ref={kite} geometry={biru ? LAYANG_BIRU_GEO : LAYANG_GEO} material={LAYANG_MAT} userData={SOFT} raycast={noRay} />
      <instancedMesh ref={ekor} args={[EKOR_GEO, EKOR_MAT, EKOR_N]} frustumCulled={false} userData={SOFT} raycast={noRay} />
      <primitive object={benang} />
    </group>
  );
}

// ------------------------------------------------------------ burung

const BURUNG_GEO = (() => {
  // Badan ramping dan dua sayap; aSayap = jarak dari badan (0 di badan).
  const V = [
    [0, 0, 0.09, 0], [0.022, 0, 0, 0], [-0.022, 0, 0, 0], [0, 0.004, -0.11, 0],
    [0.02, 0, 0.035, 0], [0.02, 0, -0.03, 0], [0.13, 0, 0.0, 0.5], [0.24, 0, -0.055, 1],
    [-0.02, 0, 0.035, 0], [-0.02, 0, -0.03, 0], [-0.13, 0, 0.0, 0.5], [-0.24, 0, -0.055, 1],
  ];
  const I = [0, 1, 2, 1, 3, 2, 4, 6, 5, 5, 6, 7, 8, 9, 10, 9, 11, 10];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(V.flatMap((v) => v.slice(0, 3)), 3));
  g.setAttribute('aSayap', new THREE.Float32BufferAttribute(V.map((v) => v[3]), 1));
  g.setIndex(I);
  return g;
})();

function Burung({ count }) {
  const { geo, mat } = useMemo(() => {
    const rnd = makeRng(515);
    const g = BURUNG_GEO.clone();
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count * 4 }, () => rnd())), 4));
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 } }]),
      // Dua kawanan mengitari puncak berlawanan tinggi; tiap burung punya jeda sayap.
      vertexShader: `
        attribute float aSayap; attribute vec4 aB;
        uniform float uT;
        #include <fog_pars_vertex>
        void main() {
          float kaw = step(0.6, aB.x);
          float w = mix(0.17, -0.13, kaw);
          float a = uT * w + kaw * 2.4 + (aB.y - 0.5) * 0.9;
          float r = mix(3.4, 5.6, kaw) + (aB.z - 0.5) * 1.5;
          vec3 c = vec3(cos(a) * r, mix(1.7, 2.7, kaw) + (aB.w - 0.5) * 0.9 + 0.25 * sin(uT * 0.4 + aB.y * 9.0), sin(a) * r * 0.8);
          vec2 d = normalize(vec2(-sin(a), cos(a) * 0.8) * sign(w));
          float kepak = sin(uT * (8.0 + 3.0 * aB.z) + aB.w * 6.3) * smoothstep(-0.35, 0.3, sin(uT * 0.7 + aB.y * 20.0));
          vec3 p = position * (0.85 + 0.4 * aB.z);
          p.y += aSayap * (0.05 + 0.13 * kepak);
          vec3 q = c + vec3(d.y * p.x + d.x * p.z, p.y, -d.x * p.x + d.y * p.z);
          vec4 mvPosition = modelViewMatrix * vec4(q, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        #include <fog_pars_fragment>
        void main() {
          gl_FragColor = vec4(0.09, 0.07, 0.1, 1.0);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    return { geo: g, mat: m };
  }, [count]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame(({ clock }) => {
    if (!isMotionOff()) mat.uniforms.uT.value = clock.elapsedTime;
  });
  return <instancedMesh args={[geo, mat, count]} position={[MATA_AIR.x, MATA_AIR.y, MATA_AIR.z]} frustumCulled={false} userData={SOFT} raycast={noRay} />;
}

// ------------------------------------------------------------ pulau

export { LAYANG_BIRU_GEO, LAYANG_MAT };

export default function WargaBandung({ lite, close, closeTimur, closeSelatan }) {
  useTownHour(); // menggambar ulang tiap menit, supaya yang pulang ikut hilang
  const jam = townHour();
  const material = useMemo(() => lampLit(figureMaterial()), []);
  useEffect(() => () => material.dispose(), [material]);
  const tangan = useRef(null);
  const tanganPadang = useRef(null);
  const titip = useSyncExternalStore(subscribeTitipan, getTitipan);
  const semua = useMemo(() => [...WARGA, ...PEJALAN].map((def, i) => ({ def, seed: (i * 0.618034) % 1 })), []);
  const ada = semua.filter(({ def }) => (!lite || RINGAN.has(def.id)) && adaPada(def.jam, jam));
  const anak = ada.find(({ def }) => def.id === 'layangan')?.def;
  const padang = closeSelatan && ada.find(({ def }) => def.id === 'layangan-b')?.def;
  const fase = dayPhase(jam);
  return (
    <group position={[BANDUNG.x, 0, BANDUNG.z]} rotation={[0, BANDUNG.rotY, 0]}>
      {ada.filter(({ def }) => (diSelatan(def) ? closeSelatan : diTimur(def) ? closeTimur : close)).map(({ def, seed }) => <Orang key={def.id} def={def} seed={seed} material={material} tangan={def === anak ? tangan : def.id === 'layangan-b' ? tanganPadang : undefined} />)}
      {close && anak && <Layangan di={anak.di} tangan={tangan} />}
      {padang && <Layangan di={padang.di} tangan={tanganPadang} />}
      {close && anak && titip.layangan === 'selesai' && <Layangan di={anak.di} tangan={tangan} biru />}
      {fase !== 'malam' && fase !== 'larut' && <Burung count={lite ? 9 : 18} />}
    </group>
  );
}
