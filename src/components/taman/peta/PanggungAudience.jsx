/**
 * PanggungAudience — penonton festival di depan Panggung (count ≥ 9000).
 *
 * Menggantikan tujuh siluet kerucut hitam yang dulu berdiri di samping
 * panggung. Sekarang 19 warga (9 di HP) duduk di dua baris bangku
 * lengkung, empat berdiri di belakang, dan dua anak duduk di lantai
 * depan. Sosoknya dari kit/figureKit: yukata bermotif dengan obi dan
 * geta, happi dengan ikat kepala, kemeja, gaun; ada yang membawa kipas
 * uchiwa.
 *
 * Panggungnya sengaja kosong (perpisahan, bukan pertunjukan): penonton
 * menghadap genangan cahaya lampu sorot.
 *
 * Siang: ada yang mengipas, mengobrol dengan sebelahnya, sesekali tepuk
 * tangan bersambung dari satu sisi ke sisi lain, yang bersemangat
 * mengacungkan tangan, anak-anak menunjuk ke panggung.
 * Malam: lightstick pastel terangkat dan berayun pelan bersama, kiri-
 * kanan seirama (lagu pelan, 72 ketukan per menit); kipas ikut
 * diangkat; yang tidak membawa apa-apa melambai di atas kepala atau
 * bergoyang di tempat duduk.
 *
 * Ikut jam kota (dayClock): pagi baru dua-tiga orang yang duduk, siang
 * enam-delapan, sore bangku penuh (anak-anak datang), malam semua dengan
 * lightstick, larut tinggal tiga-empat yang bertahan. Penonton datang dan
 * pulang hanya saat tidak terlihat kamera (atau kamera jauh), jadi tidak
 * ada yang muncul atau hilang di depan mata.
 *
 * Mode jalan kaki: yang dekat menoleh ke arahmu, beberapa melambai.
 * Tiap sosok lingkaran tabrakan (userData.walkActor).
 *
 * Koordinat lokal panggung (sama dengan stageKit): bangku melengkung di
 * sekitar (0, 0.3), penonton di sisi -z.
 */

import { memo, useContext, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { STAGE } from '../kit/stageKit';
import { B, createFigure, disposeFigure, figureMaterial } from '../kit/figureKit';
import { manusia } from '../kit/manusia';
import {
  poseBounce,
  poseBreath,
  poseCheer,
  poseClap,
  poseFan,
  poseLook,
  posePenlight,
  posePoint,
  poseReset,
  poseSeatSway,
  poseWave,
} from '../kit/figureMotion';
import { pilihGaya, poseDuduk } from '../kit/figureDuduk';
import { gerakPenuh, irama, iramaBaru } from '../kit/irama';
import { merge } from '../kit/geometry';
import { paint } from '../kit/paint';
import { makeRng, smoothstep } from '../kit/rng';
import { PetaWalkContext } from './walk/context';
import { hourCurve, townHour } from './dayClock';

// Busur bangku (stageKit benches): pusat, jari-jari baris, tinggi dudukan.
const CX = 0;
const CZ = 0.3;
const SEAT_TOP = 0.205;
const ROW1 = 1.21;
const ROW2 = 1.74;
const STAND_R = 2.2;
const FLOOR_R = 0.75;
// Cincin batu tepi plaza 0,014 lebih tinggi dari paving.
const CURB = 0.014;
// Yang ditonton: genangan cahaya lampu sorot di papan panggung.
const LOOK = [STAGE.spotTarget[0], STAGE.deckY + 0.28, STAGE.spotTarget[2]];
const BPM = 72;

// Warna lightstick cukup pekat: malam hari dikali ±1,9 lalu kena bloom,
// warna pucat akan terbaca putih semua.
const PINK = '#ff4f9a';
const SKY = '#3fb4ff';
const MINT = '#3fe89a';
const LEMON = '#ffd23a';
const LILAC = '#a070ff';
const WHITE = '#fff0d8';
const ORANGE = '#ff8a2a';

// Jumlah penonton (dari 19) menurut jam WIB.
const PRESENCE = [
  [0, 4],
  [1.5, 3],
  [5, 2],
  [7.5, 3],
  [10, 6],
  [13, 8],
  [15, 14],
  [17, 18],
  [18.5, 19],
  [22, 19],
  [23, 7],
  [24, 4],
];

const SEAT = (row, side, a) => ({ k: 'seat', row, side, a });
const STAND = (side, a) => ({ k: 'stand', side, a });
const FLOOR = (side, a) => ({ k: 'floor', side, a });

const YUKATA = { outfit: 'robe', feet: 'geta', socks: '#f5f1e8', collar: '#f2ece0' };

/*
 * lights: lightstick di tangan kiri (L) / kanan (R). energy: seberapa
 * sering mengacungkan tangan. waver: melambai ke pengunjung. handsUp:
 * tanpa lightstick, malam hari melambai dengan dua tangan.
 */
const CROWD = [
  // Baris depan
  {
    at: SEAT(ROW1, -1, 0.26),
    mobile: true,
    lights: { L: PINK },
    waver: true,
    spec: {
      ...YUKATA,
      body: 'medium',
      top: '#34507e',
      pattern: 'flowers',
      accent: '#f1ece2',
      obi: '#d0503e',
      hair: '#2a1f1a',
      hairStyle: 'bun',
      hairPin: '#e7a33a',
      gear: ['uchiwa'],
      fan: '#f4ead8',
      fanAccent: '#e0566a',
      skin: '#ecccae',
      seed: 11,
    },
  },
  {
    at: SEAT(ROW1, -1, 0.61),
    mobile: true,
    lights: { L: SKY, R: SKY },
    energy: 1,
    spec: {
      body: 'medium',
      outfit: 'happi',
      top: '#263f66',
      bottom: '#2c2a2e',
      collar: '#f2ece0',
      obi: '#c8423a',
      gear: ['headband'],
      bandColor: '#f4efe4',
      hair: '#1f1a17',
      hairStyle: 'short',
      skin: '#d6b494',
      seed: 12,
    },
  },
  {
    at: SEAT(ROW1, -1, 0.96),
    mobile: true,
    energy: 0,
    spec: {
      ...YUKATA,
      body: 'elder',
      top: '#6e4660',
      pattern: 'dots',
      accent: '#cfa6be',
      obi: '#e3c886',
      collar: '#efe6d2',
      hair: '#d9d4cc',
      hairStyle: 'bun',
      gear: ['glasses', 'uchiwa'],
      fan: '#efe2c8',
      fanAccent: '#6a8f6a',
      skin: '#dcbc9c',
      seed: 13,
    },
  },
  {
    at: SEAT(ROW1, 1, 0.26),
    mobile: true,
    lights: { L: MINT, R: LILAC },
    energy: 0.7,
    waver: true,
    spec: {
      ...YUKATA,
      body: 'medium',
      top: '#e9a3b6',
      pattern: 'dots',
      accent: '#fff4f0',
      obi: '#7a4a8a',
      collar: '#fff4ec',
      hair: '#3a2a20',
      hairStyle: 'twin',
      hairPin: '#ffd04a',
      socks: '#ffffff',
      skin: '#efd0b4',
      seed: 14,
    },
  },
  {
    at: SEAT(ROW1, 1, 0.61),
    mobile: true,
    lights: { R: WHITE },
    spec: {
      body: 'tall',
      outfit: 'shirt',
      top: '#efe6d2',
      bottom: '#4a5a72',
      gear: ['glasses'],
      hair: '#2a2420',
      hairStyle: 'short',
      skin: '#d8b89a',
      shoes: '#3a2e26',
      seed: 15,
    },
  },
  {
    at: SEAT(ROW1, 1, 0.96),
    energy: 0,
    spec: {
      body: 'elder',
      outfit: 'tunic',
      top: '#6f7d5c',
      bottom: '#4a4a40',
      collar: '#e6dcc4',
      obi: '#4a3a2a',
      gear: ['glasses'],
      hair: '#cfcac2',
      hairStyle: 'bald',
      skin: '#c8a888',
      seed: 16,
    },
  },

  // Baris belakang (ujung kanan dikosongkan: kaki menara lampu sorot)
  {
    at: SEAT(ROW2, -1, 0.185),
    mobile: true,
    lights: { R: LEMON },
    spec: {
      ...YUKATA,
      body: 'medium',
      top: '#8fbfa8',
      pattern: 'stripes',
      accent: '#f4f1e6',
      obi: '#3f5f8a',
      collar: '#f6f2e8',
      hair: '#4a3426',
      hairStyle: 'pony',
      hairPin: '#e05a6a',
      skin: '#ecccae',
      seed: 17,
    },
  },
  {
    at: SEAT(ROW2, -1, 0.43),
    lights: { L: ORANGE, R: ORANGE },
    energy: 1,
    spec: {
      body: 'stout',
      outfit: 'happi',
      top: '#d9a03a',
      bottom: '#3a332c',
      collar: '#2e2a26',
      obi: '#2e3a5a',
      gear: ['headband'],
      bandColor: '#c8423a',
      hair: '#2a1f1a',
      hairStyle: 'cropped',
      skin: '#c8a080',
      seed: 18,
    },
  },
  {
    at: SEAT(ROW2, -1, 0.675),
    lights: { R: PINK },
    spec: {
      body: 'medium',
      outfit: 'dress',
      top: '#e07a5f',
      gear: ['beret'],
      hatColor: '#3f5a7a',
      hair: '#5a3a2a',
      hairStyle: 'bob',
      socks: '#f4efe4',
      shoes: '#5a3424',
      skin: '#e8c8a8',
      seed: 19,
    },
  },
  {
    at: SEAT(ROW2, -1, 0.92),
    spec: {
      body: 'tall',
      outfit: 'tunic',
      top: '#7a7f86',
      bottom: '#3e3a36',
      obi: '#2e2a26',
      gear: ['scarf', 'uchiwa'],
      scarf: '#c8a03a',
      fan: '#f2e6d0',
      fanAccent: '#3f6fa8',
      hair: '#3a2a1e',
      hairStyle: 'short',
      skin: '#d8b89a',
      seed: 20,
    },
  },
  {
    at: SEAT(ROW2, 1, 0.2),
    mobile: true,
    lights: { L: SKY },
    spec: {
      ...YUKATA,
      body: 'medium',
      top: '#2e3a5a',
      pattern: 'checks',
      accent: '#5f7aa8',
      obi: '#e8b04a',
      hair: '#1f1814',
      hairStyle: 'long',
      skin: '#e8c4a4',
      seed: 21,
    },
  },
  {
    at: SEAT(ROW2, 1, 0.54),
    lights: { R: MINT },
    energy: 0.6,
    waver: true,
    point: true,
    spec: {
      body: 'short',
      outfit: 'shirt',
      shorts: true,
      top: '#f0c84a',
      bottom: '#4a6a8a',
      longSleeve: false,
      socks: '#ffffff',
      shoes: '#3a5a8a',
      hair: '#3a2a1e',
      hairStyle: 'short',
      skin: '#e0c0a0',
      seed: 22,
    },
  },
  {
    at: SEAT(ROW2, 1, 0.88),
    lights: { R: WHITE },
    energy: 0.8,
    spec: {
      body: 'stout',
      outfit: 'happi',
      top: '#2f5a4a',
      bottom: '#2e2a2a',
      collar: '#f2ece0',
      obi: '#e0a040',
      gear: ['headband'],
      bandColor: '#f4efe4',
      hair: '#2a1f1a',
      hairStyle: 'short',
      skin: '#d0aa88',
      seed: 23,
    },
  },

  // Berdiri di belakang, di cincin batu tepi plaza
  {
    at: STAND(-1, 0.28),
    mobile: true,
    handsUp: true,
    waver: true,
    spec: {
      body: 'tall',
      outfit: 'tunic',
      top: '#5f6f8a',
      bottom: '#463d36',
      obi: '#3a2a20',
      gear: ['brim', 'bundle'],
      hatColor: '#3a3028',
      bag: '#8a7a5e',
      hair: '#4a3426',
      hairStyle: 'short',
      skin: '#c8a888',
      seed: 24,
    },
  },
  {
    at: STAND(1, 0.28),
    lights: { R: LILAC },
    spec: {
      ...YUKATA,
      body: 'tall',
      top: '#5a4a86',
      pattern: 'flowers',
      accent: '#e8d8f4',
      obi: '#e07a8a',
      collar: '#f4ecf2',
      hair: '#2a1f1a',
      hairStyle: 'bun',
      hairPin: '#ffd04a',
      skin: '#efd0b4',
      seed: 25,
    },
  },
  {
    at: STAND(-1, 0.62),
    lights: { L: PINK, R: SKY },
    energy: 1,
    spec: {
      body: 'medium',
      outfit: 'happi',
      top: '#b8372e',
      bottom: '#2c2a2e',
      collar: '#f2ece0',
      obi: '#2e3a5a',
      gear: ['headband'],
      bandColor: '#f4efe4',
      hair: '#2a1f1a',
      hairStyle: 'pony',
      skin: '#d6b494',
      seed: 26,
    },
  },
  {
    at: STAND(1, 0.56),
    lights: { R: ORANGE },
    waver: true,
    spec: {
      body: 'medium',
      outfit: 'dress',
      top: '#f2e6cc',
      skirt: '#6a7f5a',
      gear: ['scarf'],
      scarf: '#d86a5a',
      hair: '#4a3426',
      hairStyle: 'long',
      socks: '#f4efe4',
      shoes: '#4a3424',
      skin: '#e8c8a8',
      seed: 27,
    },
  },

  // Anak-anak duduk di lantai depan panggung (lorong tengah tetap bebas)
  {
    at: FLOOR(-1, 0.5),
    mobile: true,
    lights: { R: PINK },
    waver: true,
    point: true,
    spec: {
      ...YUKATA,
      body: 'short',
      top: '#f0a05a',
      pattern: 'flowers',
      accent: '#fff4e6',
      obi: '#d84a5a',
      collar: '#fff4ec',
      hair: '#3a2a20',
      hairStyle: 'bun',
      hairPin: '#ff7aa0',
      socks: '#ffffff',
      skin: '#efd0b4',
      seed: 28,
    },
  },
  {
    at: FLOOR(1, 0.5),
    handsUp: true,
    waver: true,
    point: true,
    spec: {
      body: 'short',
      outfit: 'shirt',
      shorts: true,
      top: '#4f86b8',
      bottom: '#8a7a56',
      longSleeve: false,
      socks: '#ffffff',
      shoes: '#c0503a',
      hair: '#2a1f1a',
      hairStyle: 'short',
      skin: '#d8b89a',
      seed: 29,
    },
  },
];

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const approach = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, rate * dt);

function ragamPenonton(spec, kind, pegang) {
  const rok = spec.outfit === 'robe' || spec.outfit === 'dress' || spec.outfit === 'kebaya';
  if (kind === 'floor') return rok ? ['simpuh'] : ['peluk', 'sila'];
  if (spec.body === 'elder') return ['pangku'];
  return rok ? ['pangku', 'topang'] : pegang ? ['pangku', 'silang'] : ['pangku', 'silang', 'condong', 'dagu', 'lipat'];
}

function placeOf(at) {
  const t = -Math.PI / 2 + at.side * at.a;
  if (at.k === 'seat') {
    // Panggul di separuh depan dudukan, supaya betis bebas dari tepi papan.
    const r = at.row - 0.06;
    const x = CX + r * Math.cos(t);
    const z = CZ + r * Math.sin(t);
    return { x, y: STAGE.paveY, z, yaw: Math.atan2(CX - x, CZ - z) };
  }
  const r = at.k === 'stand' ? STAND_R : FLOOR_R;
  const x = CX + r * Math.cos(t);
  const z = CZ + r * Math.sin(t);
  const y = STAGE.paveY + (at.k === 'stand' ? CURB : 0);
  return { x, y, z, yaw: Math.atan2(LOOK[0] - x, LOOK[2] - z) };
}

// Pegangan lightstick di kepalan tangan; batangnya meneruskan arah
// lengan bawah lalu condong ke depan (satuan sosok, ruang tulang).
function holdMatrix(m) {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI - 0.5);
  return new THREE.Matrix4().compose(new THREE.Vector3(0, -m.foreLen - m.hs * 0.18, 0.012), q, new THREE.Vector3(1, 1, 1));
}

function buildCrowd(isMobile, material) {
  const list = isMobile ? CROWD.filter((c) => c.mobile) : CROWD;
  const people = list.map((c, idx) => {
    const fig = createFigure(manusia(c.spec), material);
    const m = fig.m;
    const p = placeOf(c.at);
    const rnd = makeRng(9100 + idx * 131 + c.spec.seed * 7);
    const kind = c.at.k;
    const seatH = (SEAT_TOP - STAGE.paveY) / m.scale;
    const neckToHead = m.neckTop - m.hipY + m.hs;
    const headLocal =
      kind === 'seat' ? seatH + m.thighR * 0.75 + neckToHead : kind === 'floor' ? m.thighR + neckToHead : m.headY;
    const headY = p.y + headLocal * m.scale;
    const dx = LOOK[0] - p.x;
    const dz = LOOK[2] - p.z;
    const lights = c.lights || {};
    const hasFan = (c.spec.gear || []).includes('uchiwa');
    return {
      ...p,
      idx,
      c,
      fig,
      rnd,
      kind,
      seatH,
      headY,
      lights,
      hasFan,
      hasLight: !!(lights.L || lights.R),
      duduk: { gaya: null, sisi: 1, ganti: 0 },
      // Barisnya rapat: hanya gaya yang tidak menjulur ke tetangga.
      ragam: ragamPenonton(c.spec, kind, hasFan || !!(lights.L || lights.R)),
      energy: c.energy ?? 0.3,
      seed: rnd() * 10,
      stageYaw: wrap(Math.atan2(dx, dz) - p.yaw),
      stagePitch: -Math.atan2(LOOK[1] - headY, Math.hypot(dx, dz)) * 0.85,
      walk: { walkActor: kind === 'stand' ? 0.15 : 0.13 },
      nb: [],
      nbYaw: {},
      st: {
        lookYaw: 0,
        lookPitch: 0,
        clap: 0,
        fan: 0,
        cheer: 0,
        point: 0,
        wave: 0,
        light: 0,
        hands: 0,
        chat: 0,
        fanOn: true,
        fanWait: 3 + rnd() * 6,
        cheerT: 0,
        cheerWait: 4 + rnd() * 12,
        cheerLeft: false,
        pointT: 0,
        pointWait: 3 + rnd() * 8,
        chatT: 0,
        chatWith: -1,
        chatWait: 4 + rnd() * 14,
        waveT: 0,
        lastWave: -99,
        clapDur: 2.2 + rnd() * 1.1,
        clapRate: 2.1 + rnd() * 0.7,
        clapPhase: rnd() * 3,
        nightOff: (rnd() - 0.5) * 0.12,
        beatOff: rnd() * 0.07,
      },
    };
  });
  // Urutan datang: baris depan paling setia (datang pagi, pulang paling
  // akhir), lalu baris belakang, yang berdiri, terakhir anak-anak di lantai
  // (hanya sore dan malam).
  const score = (p) =>
    (p.kind === 'seat' ? (p.c.at.row === ROW1 ? 0 : 6) : p.kind === 'stand' ? 10 : 14) + ((p.idx * 7) % 5) * 0.9;
  [...people].sort((a, b) => score(a) - score(b)).forEach((p, r) => {
    p.rank = r;
    p.on = true;
  });
  // Tetangga untuk mengobrol: sebaris dan bersebelahan.
  for (const p of people) {
    for (const q of people) {
      if (p === q || p.kind !== q.kind) continue;
      const near = Math.hypot(p.x - q.x, p.z - q.z) < 0.62;
      const sameRow = p.kind !== 'seat' || p.c.at.row === q.c.at.row;
      if (near && sameRow) {
        p.nb.push(q.idx);
        p.nbYaw[q.idx] = wrap(Math.atan2(q.x - p.x, q.z - p.z) - p.yaw);
      }
    }
  }
  return people;
}

function penlightGeometry() {
  const handle = paint(new THREE.CylinderGeometry(0.015, 0.013, 0.062, 8), '#34343e');
  handle.translate(0, 0.004, 0);
  const ring = paint(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 8), '#9a9aa6');
  ring.translate(0, 0.036, 0);
  const tube = paint(new THREE.CylinderGeometry(0.012, 0.013, 0.13, 8), '#ffffff');
  tube.translate(0, 0.105, 0);
  const cap = paint(new THREE.SphereGeometry(0.012, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#ffffff');
  cap.translate(0, 0.17, 0);
  return merge([handle, ring, tube, cap], ['position', 'normal', 'color']);
}

function buildLights(people) {
  const items = [];
  for (const p of people) {
    for (const side of ['L', 'R']) {
      const col = p.lights[side];
      if (!col) continue;
      items.push({ p, bone: p.fig.bones[side === 'L' ? B.foreL : B.foreR], color: new THREE.Color(col), local: holdMatrix(p.fig.m) });
    }
  }
  if (!items.length) return null;
  const geometry = penlightGeometry();
  // Warna instance = warna lightstick; warna material = terangnya
  // (siang plastik pastel, malam di atas ambang bloom).
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  mesh.userData.walkIgnore = true;
  mesh.userData.noBatch = true;
  items.forEach((it, k) => mesh.setColorAt(k, it.color));
  mesh.instanceColor.needsUpdate = true;
  return { mesh, items, geometry, material };
}

// Bayangan bulat lembut di bawah tiap sosok: satu InstancedMesh, yang
// sedang tidak datang berskala nol.
const BLOB_GEO = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
const _bm = new THREE.Matrix4();
function blobMatrix(p, out) {
  const fwd = p.kind === 'stand' ? 0 : 0.05;
  const r = p.on ? (p.kind === 'stand' ? p.fig.m.hw * 1.7 * p.fig.m.scale : 0.12) : 0;
  return out.makeScale(r, 1, r).setPosition(p.x + Math.sin(p.yaw) * fwd, p.y + 0.006, p.z + Math.cos(p.yaw) * fwd);
}
function createBlobs(people) {
  const mesh = new THREE.InstancedMesh(
    BLOB_GEO,
    new THREE.MeshBasicMaterial({
      color: '#1c1f2a',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    people.length,
  );
  people.forEach((p, k) => mesh.setMatrixAt(k, blobMatrix(p, _bm)));
  mesh.raycast = () => {};
  mesh.renderOrder = 1;
  mesh.userData.walkIgnore = true;
  return mesh;
}

const _inv = new THREE.Matrix4();
const _m = new THREE.Matrix4();
const _cam = new THREE.Vector3();
const _ndc = new THREE.Vector3();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

function PanggungAudience({ night = 0, isMobile = false }) {
  const walking = useContext(PetaWalkContext);
  const walkingRef = useRef(walking);
  walkingRef.current = walking;
  const nightRef = useRef(night);
  nightRef.current = night;
  const rootRef = useRef();

  const material = useMemo(() => figureMaterial(), []);
  useEffect(() => () => material.dispose(), [material]);
  const people = useMemo(() => buildCrowd(isMobile, material), [isMobile, material]);
  useEffect(() => () => people.forEach((p) => disposeFigure(p.fig)), [people]);
  const lights = useMemo(() => buildLights(people), [people]);
  useEffect(
    () => () => {
      if (!lights) return;
      lights.geometry.dispose();
      lights.material.dispose();
      lights.mesh.dispose();
    },
    [lights],
  );
  const blobs = useMemo(() => createBlobs(people), [people]);
  useEffect(() => () => blobs.material.dispose(), [blobs]);

  const tempo = useRef(iramaBaru(1));
  const pusat = useMemo(() => ({ x: people.reduce((a, p) => a + p.x, 0) / people.length, z: people.reduce((a, p) => a + p.z, 0) / people.length }), [people]);
  const crowd = useRef({ rnd: makeRng(5150), nextApplause: 6, t0: -99, side: 1 });

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) return;
    const { x: rx, z: rz } = pusat;
    const c = state.camera;
    const dekat = Math.hypot(c.position.x - rx, c.position.z - rz) < 5;
    const dt = irama(tempo.current, delta, !walkingRef.current || dekat || gerakPenuh(c, rx, rz));
    if (!dt) return;
    const t = state.clock.elapsedTime;
    const night = nightRef.current;
    const beat = (t * BPM) / 60;
    const g = crowd.current;

    // Tepuk tangan bersambung dari satu sisi ke sisi lain.
    if (t > g.nextApplause) {
      g.t0 = t;
      g.side = g.rnd() < 0.5 ? -1 : 1;
      g.nextApplause = t + (night > 0.5 ? 24 : 14) + g.rnd() * 9;
    }

    // Kamera dalam koordinat lokal penonton.
    root.updateWorldMatrix(true, false);
    _inv.copy(root.matrixWorld).invert();
    _cam.copy(state.camera.position).applyMatrix4(_inv);
    const inWalk = walkingRef.current;

    // Datang / pulang sesuai jam, hanya di luar pandangan kamera.
    const want = Math.round((hourCurve(PRESENCE, townHour()) * people.length) / 19);
    let moved = false;
    for (const p of people) {
      const on = p.rank < want;
      if (on === p.on || !p.group) continue;
      _ndc.set(p.x, p.headY, p.z).applyMatrix4(root.matrixWorld);
      const far = _ndc.distanceTo(state.camera.position) > 13;
      _ndc.project(state.camera);
      const seen = _ndc.z < 1 && Math.abs(_ndc.x) < 1.15 && Math.abs(_ndc.y) < 1.15;
      if (seen && !far) continue;
      p.on = on;
      p.group.visible = on;
      blobs.setMatrixAt(p.idx, blobMatrix(p, _bm));
      moved = true;
    }
    if (moved) blobs.instanceMatrix.needsUpdate = true;

    for (const p of people) {
      if (!p.on) continue;
      const s = p.st;
      const fig = p.fig;
      const rnd = p.rnd;
      const nk = smoothstep(0.36 + s.nightOff, 0.56 + s.nightOff, night);
      const day = 1 - nk;

      const since = t - g.t0 - (p.x * g.side + 2.4) * 0.3;
      const clapping = since > 0 && since < s.clapDur && !(nk > 0.5 && (p.hasLight || p.hasFan));

      // Selingan siang: mengacungkan tangan, menunjuk, mengobrol, mengipas.
      if (s.cheerT > 0) s.cheerT -= dt;
      else if (p.energy > 0 && day > 0.5) {
        s.cheerWait -= dt * p.energy;
        if (s.cheerWait <= 0) {
          s.cheerT = 1.1 + rnd() * 0.6;
          s.cheerWait = 5 + rnd() * 9;
          s.cheerLeft = p.hasFan || rnd() < 0.4;
        }
      }
      if (s.pointT > 0) s.pointT -= dt;
      else if (p.c.point && day > 0.5) {
        s.pointWait -= dt;
        if (s.pointWait <= 0) {
          s.pointT = 1.6 + rnd() * 0.8;
          s.pointWait = 5 + rnd() * 7;
        }
      }
      if (s.chatT > 0) {
        s.chatT -= dt;
        if (s.chatT <= 0) s.chatWith = -1;
      } else if (p.nb.length && day > 0.5) {
        s.chatWait -= dt;
        if (s.chatWait <= 0) {
          const q = people[p.nb[Math.floor(rnd() * p.nb.length)]];
          if (q.st.chatT <= 0) {
            const dur = 3 + rnd() * 2.5;
            s.chatT = dur;
            s.chatWith = q.idx;
            q.st.chatT = dur;
            q.st.chatWith = p.idx;
          }
          s.chatWait = 9 + rnd() * 14;
        }
      }
      if (p.hasFan) {
        s.fanWait -= dt;
        if (s.fanWait <= 0) {
          s.fanOn = !s.fanOn;
          s.fanWait = s.fanOn ? 5 + rnd() * 6 : 2 + rnd() * 3;
        }
      }

      // Mode jalan: menoleh ke pengunjung yang dekat, sesekali melambai.
      let ly = p.stageYaw;
      let lp = p.stagePitch;
      let seesPlayer = false;
      if (inWalk) {
        const dx = _cam.x - p.x;
        const dz = _cam.z - p.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.5) {
          const rel = wrap(Math.atan2(dx, dz) - p.yaw);
          if (Math.abs(rel) < 1.8) {
            seesPlayer = true;
            ly = rel;
            lp = -Math.atan2(_cam.y - p.headY, Math.max(0.3, d)) * 0.8;
            if (p.c.waver && d < 1.15 && t - s.lastWave > 40) {
              s.waveT = 2.2;
              s.lastWave = t;
            }
          }
        }
      }
      if (!seesPlayer && s.chatWith >= 0 && s.chatT > 0) {
        ly = p.nbYaw[s.chatWith] ?? ly;
        lp = 0.04;
      }
      if (s.waveT > 0) s.waveT -= dt;

      s.clap = approach(s.clap, clapping ? 1 : 0, 7, dt);
      s.fan = approach(s.fan, p.hasFan && s.fanOn && !clapping ? day : 0, 4, dt);
      s.cheer = approach(s.cheer, s.cheerT > 0 && !clapping ? day : 0, 6, dt);
      s.point = approach(s.point, s.pointT > 0 && !clapping ? day : 0, 5, dt);
      s.wave = approach(s.wave, s.waveT > 0 ? 1 : 0, 6, dt);
      s.chat = approach(s.chat, s.chatT > 0 ? day : 0, 4, dt);
      s.light = approach(s.light, (p.hasLight || p.hasFan) && !clapping ? nk : 0, 2.5, dt);
      s.hands = approach(s.hands, p.c.handsUp && !clapping ? nk : 0, 2.5, dt);
      s.lookYaw = approach(s.lookYaw, ly, 3.5, dt);
      s.lookPitch = approach(s.lookPitch, lp, 3.5, dt);

      // Pose dasar.
      poseReset(fig);
      if (p.kind === 'seat') {
        pilihGaya(p.duduk, p.ragam, t, p.rnd);
        // Yang memegang lightstick atau kipas: lengan bawahnya mendatar di atas
        // paha, supaya batangnya tidak menembus pangkuan.
        const pegangL = !!p.lights.L;
        const pegangR = !!p.lights.R || p.hasFan;
        poseDuduk(fig, 1, { gaya: p.duduk.gaya, sisi: p.duduk.sisi, seatH: p.seatH, t, seed: p.seed, tanganL: pegangL ? 0 : 1, tanganR: pegangR ? 0 : 1 });
        for (const [ada, arm, fore, sx] of [
          [pegangL, B.armL, B.foreL, 1],
          [pegangR, B.armR, B.foreR, -1],
        ]) {
          if (!ada) continue;
          fig.bones[arm].rotation.set(-0.42, 0, sx * 0.01);
          fig.bones[fore].rotation.set(-1.32, 0, 0);
        }
        poseBreath(fig, t, p.seed, 0.8, false);
      } else if (p.kind === 'floor') {
        pilihGaya(p.duduk, p.ragam, t, p.rnd);
        poseDuduk(fig, 1, { gaya: p.duduk.gaya, sisi: p.duduk.sisi, t, seed: p.seed });
        fig.bones[B.spine].rotation.z += Math.sin(t * 1.25 + p.seed) * 0.05 * day;
      } else {
        poseBreath(fig, t, p.seed, 1, true);
        poseBounce(fig, beat + s.beatOff, 0.35 * p.energy * nk);
      }
      poseSeatSway(fig, beat + s.beatOff, nk * (p.kind === 'stand' ? 0.7 : 1));

      // Lapisan lengan.
      poseFan(fig, t + p.seed, s.fan);
      poseClap(fig, t + s.clapPhase, s.clapRate, s.clap);
      poseCheer(fig, t, s.cheer, s.cheerLeft);
      posePoint(fig, t, s.point, !!p.lights.R);
      if (s.chat > 0.01) {
        // Bicara: angguk kecil + tangan yang dekat lawan bicara bergerak.
        const toLeft = (p.nbYaw[s.chatWith] ?? 0) > 0;
        const fore = fig.bones[toLeft ? B.foreL : B.foreR];
        fore.rotation.x += (-0.55 - 0.18 * Math.sin(t * 4.2)) * s.chat * (1 - s.fan);
        fig.bones[B.head].rotation.x += 0.05 * Math.sin(t * 5.3 + p.seed) * s.chat;
      }
      if (s.light > 0.001) {
        const raiseL = !!p.lights.L;
        const raiseR = !!p.lights.R || p.hasFan;
        posePenlight(fig, beat + s.beatOff, s.light, { both: raiseL && raiseR, left: raiseL && !raiseR });
      }
      if (s.hands > 0.001) posePenlight(fig, beat + s.beatOff, s.hands, { both: true, lift: 0.55 });
      poseWave(fig, t, s.wave, !!p.lights.R || p.hasFan);
      poseLook(fig, s.lookYaw, s.lookPitch);
    }

    if (lights) {
      root.updateMatrixWorld(true);
      for (let k = 0; k < lights.items.length; k++) {
        const it = lights.items[k];
        if (!it.p.on) {
          lights.mesh.setMatrixAt(k, ZERO);
          continue;
        }
        _m.multiplyMatrices(_inv, it.bone.matrixWorld).multiply(it.local);
        lights.mesh.setMatrixAt(k, _m);
      }
      lights.mesh.instanceMatrix.needsUpdate = true;
      lights.material.color.setScalar(0.82 + 1.1 * smoothstep(0.3, 0.7, night));
    }
  });

  return (
    <group ref={rootRef} userData={{ noBatch: true }}>
      {people.map((p) => (
        <group
          key={p.idx}
          ref={(o) => {
            p.group = o;
          }}
          position={[p.x, p.y, p.z]}
          rotation={[0, p.yaw, 0]}
          scale={p.fig.m.scale}
          userData={p.walk}
        >
          <primitive object={p.fig.mesh} />
        </group>
      ))}
      {lights && <primitive object={lights.mesh} />}
      <primitive object={blobs} />
    </group>
  );
}

export default memo(PanggungAudience);
