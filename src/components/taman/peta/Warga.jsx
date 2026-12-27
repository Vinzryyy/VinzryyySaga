/**
 * Warga — satu sosok kota yang hidup di rutenya sendiri. Dipakai warga
 * yang kembali (ReturningResidents) dan warga desa (TownVillagers).
 *
 * Sosok dari kit/figureKit (SkinnedMesh 14 tulang). Rute = titik singgah;
 * jalan di antaranya dicari saat itu juga (A* di peta rintangan,
 * wargaNav.js), jadi warga bisa berangkat dari mana pun. Di titik singgah
 * warga berhenti, menghadap sasarannya, lalu melakukan kegiatannya (lihat
 * `S` di wargaRoute.js):
 * menyapu, membungkuk, mengetuk pintu, menimba, memercik air dengan
 * gayung (dengan percikan air), melihat dagangan, bermain, duduk di rumput
 * atau di bangku (meluncur naik ke dudukan, kaki menjuntai berayun).
 * Peralihan antar kegiatan dihaluskan, jadi tidak ada pose yang meloncat.
 *
 * Jadwal WIB (dayClock.js): tiap bagian hari punya rutenya sendiri
 * (def.day.pagi/siang/sore/malam/larut, sisanya def.route). Saat jam
 * berganti, warga menyelesaikan kegiatannya dulu (yang duduk berdiri),
 * lalu berangkat ke kegiatan berikutnya. 'home' = pulang: berjalan ke
 * depan pintu rumahnya, naik ke ambang dan memudar masuk; keluar lagi dari
 * pintu yang sama saat jadwalnya tiba. 'away' = pergi lewat Gerbang.
 * Malam hari yang punya def.lantern membawa lentera kertas yang berayun
 * dari genggamannya (wargaLantern.js), dan meletakkannya saat duduk.
 *
 * Mode jalan kaki: warga menoleh ke arahmu kalau kamu dekat, melambai
 * sekali saat kamu menghampiri, berhenti kalau kamu menghalangi jalannya,
 * dan saat disapa (klik / E) berbalik menghadapmu (yang duduk tetap
 * duduk), melambai, lalu cerita satu barisnya muncul. Mereka lingkaran
 * tabrakan yang bergerak (userData.walkActor).
 */

import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Gelembung } from '../kit/WargaBicara';
import { PAYUNG_MAT, payungGeo } from '../kit/payung';
import { hujan } from './cuaca';
import { PetaWalkContext } from './walk/context';
import { B, HAND_GRIP, LADLE, createFigure, disposeFigure, figureMaterial } from '../kit/figureKit';
import { nightOf, townHour } from './dayClock';
import { clearanceAt, findPath } from './wargaNav';
import { balasLambai, selingan, selinganBaru } from '../kit/figureSelingan';
import { manusia } from '../kit/manusia';
import { gerakPenuh, irama, iramaBaru } from '../kit/irama';
import { createLantern } from './wargaLantern';
import { lenteraMenyala } from '../cerita/tasPos';
import {
  poseBow,
  poseBreath,
  poseBrowse,
  poseCarry,
  poseCarryStaff,
  poseClap,
  poseDrawWater,
  poseElder,
  poseHandsBehind,
  poseHang,
  poseKnock,
  poseLantern,
  poseLook,
  poseNod,
  poseLompat,
  posePlay,
  poseRead,
  poseReset,
  poseSprinkle,
  poseSweep,
  poseTalk,
  poseWalk,
  poseWave,
} from '../kit/figureMotion';
import { GAYA_SANDAR, gayaCocok, giliranObrol, pilihGaya, poseDuduk, poseObrol } from '../kit/figureDuduk';
import { makeRng } from '../kit/rng';
import {
  ACTIVE,
  SPOTS,
  STORY_AUTO_DISMISS_MS,
  approach,
  buildNodes,
  holdOf,
  nextFree,
  personKey,
  planOf,
  spotFree,
  wrap,
} from './wargaRoute';

// Mode jalan kaki: warga = lingkaran tabrakan yang ikut berjalan, dan
// bisa disapa lewat bidikan/ketukan.
const PAYUNG_DATA = { walkIgnore: true, noBatch: true };
const noRay = () => null;
const _payung = new THREE.Vector3();
const WARGA_WALK_DATA = { walkHint: 'Sapa', walkActor: 0.2 };
const DROP_DATA = { walkIgnore: true, noBatch: true };
// Pudar di ambang pintu: tak terlihat begitu tinggal sejauh ini dari `in`.
const DOOR_FADE = 0.22;
// Mengitari warga lain: mulai menghindar sejauh AVOID_R di depan; lewat
// di samping dengan jarak AVOID_LANE (dua badan + sela).
const AVOID_R = 1.0;
const AVOID_LANE = 0.34;
const TAMU = { x: 0, z: 0 };
const _piv = new THREE.Vector3();
const ROK = new Set(['dress', 'robe', 'kebaya']);
/** Tidak ada warga lain dalam 0,7 satuan. */
const sendiri = (uid, x, z) => {
  for (const [id, p] of ACTIVE) if (id !== uid && Math.hypot(p.x - x, p.z - z) < 0.7) return false;
  return true;
};
// Laju tetap: peralihan duduk dihaluskan di poseDuduk.
const tetap = (cur, target, step) => (cur < target ? Math.min(target, cur + step) : Math.max(target, cur - step));
// Kegiatan dua tangan: lentera diletakkan di tanah dulu.
const LAMP_DOWN = new Set(['sweep', 'sprinkle', 'draw', 'play', 'lompat', 'read']);
// Kegiatan yang memakai pose di lantai / menyandar (figureDuduk.js).
const LANTAI = new Set(['floor', 'lean']);
// Kegiatan berdiri yang boleh diselingi gerak acak.
const SANTAI = new Set([null, 'watch', 'rest']);
const TOPI = ['caping', 'brim', 'hood', 'headphones', 'beret'];
const LAMP_DOWN_R = new Set(['knock', 'browse']);

// Percikan air dari gayung: tetes kecil yang terlempar lalu jatuh.
const DROPS = 22;
const GRAVITY = 3.4;
const _drop = new THREE.Object3D();
const _cup = new THREE.Vector3();
const _inv = new THREE.Matrix4();

function createDrops() {
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.015, 6, 4),
    new THREE.MeshBasicMaterial({ color: '#7cc0ea', transparent: true, opacity: 0.9, depthWrite: false }),
    DROPS,
  );
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  mesh.userData = DROP_DATA;
  _drop.scale.setScalar(0);
  _drop.updateMatrix();
  for (let i = 0; i < DROPS; i++) mesh.setMatrixAt(i, _drop.matrix);
  mesh.instanceMatrix.needsUpdate = true;
  return {
    mesh,
    p: new Float32Array(DROPS * 3),
    v: new Float32Array(DROPS * 3),
    life: new Float32Array(DROPS),
    next: 0,
    live: 0,
  };
}

const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

function nearestStop(nodes, x, z) {
  let best = 0;
  let bd = Infinity;
  nodes.forEach((n, i) => {
    const d = Math.hypot(n.x - x, n.z - z) + (n.stop ? 0 : 1e3);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

// Berangkat ke titik s.nodes[s.i]: jalur dari posisi sekarang.
function leg(s) {
  const n = s.nodes[s.i];
  s.path = findPath(s.x, s.z, n.x, n.z);
  s.pi = 0;
}

// Kios tujuan (s.nodes[s.i]) dipesan selama menuju dan berdiri di sana.
// Kios yang ditinggalkan baru dilepas setelah warga benar-benar menjauh
// (bisa tertahan memberi jalan di tempat), supaya tidak ada yang masuk
// ke tempat yang masih ia tempati.
const LEAVE_R = 0.35;
function dropKey(s, k) {
  if (SPOTS.get(k) === s.uid) SPOTS.delete(k);
}
function leaveSpot(s) {
  if (!s.held) return;
  if (s.leaving && s.leaving !== s.held) dropKey(s, s.leaving);
  s.leaving = s.held;
  s.leaveX = s.x;
  s.leaveZ = s.z;
  s.held = null;
}
function releaseSpot(s) {
  if (s.held) dropKey(s, s.held);
  if (s.leaving) dropKey(s, s.leaving);
  s.held = null;
  s.leaving = null;
}
function holdSpot(s) {
  const n = s.nodes[s.i];
  const k = (n && n.stop && n.stop.spot) || null;
  if (s.held && s.held !== k) leaveSpot(s);
  if (k && spotFree(s.nodes, s.i, s.uid)) {
    SPOTS.set(k, s.uid);
    s.held = k;
    if (s.leaving === k) s.leaving = null;
  }
}
// Berangkat ke titik i (sudah dipilih yang bebas).
function goTo(s, i) {
  s.mode = 'walk';
  s.stop = null;
  s.i = i;
  holdSpot(s);
  leg(s);
}
// Menunggu sebentar di tempat (kios tujuan sedang dipakai orang lain),
// sambil memandang ke kios itu.
function linger(s, face) {
  s.mode = 'wait';
  s.stop = { wait: [1, 2.5], face, linger: true };
  s.waitT = 1 + s.rnd() * 1.5;
  s.stopT = 0;
  s.lapang = false;
  s.clapT = 0;
}

// Ganti rencana ke bagian hari `key` (dari posisi sekarang).
function applyPlan(s, def, key) {
  s.key = key;
  leaveSpot(s);
  const plan = planOf(def, key);
  if (plan.route) {
    s.nodes = buildNodes(plan.route);
    const near = nearestStop(s.nodes, s.x, s.z);
    const free = nextFree(s.nodes, near, s.uid);
    s.i = free < 0 ? near : free;
    holdSpot(s);
    s.end = null;
    if (s.mode === 'inside') {
      const p = s.place;
      s.mode = 'exit';
      s.x = p.in[0];
      s.z = p.in[1];
      s.yaw = Math.atan2(p.at[0] - p.in[0], p.at[1] - p.in[1]);
      s.present = 0;
    } else {
      s.mode = 'walk';
      s.stop = null;
      leg(s);
    }
    return;
  }
  s.end = plan.end;
  if (s.mode === 'inside') {
    s.place = plan.end;
    return;
  }
  const e = plan.end;
  s.nodes = [{ x: e.at[0], z: e.at[1], stop: { enter: true, face: e.face, wait: [0.25, 0.55] } }];
  s.i = 0;
  s.mode = 'walk';
  s.stop = null;
  leg(s);
}

const Warga = ({ def, uid, seed, count, isActive, onSelect, obrol = null, tenang = false }) => {
  const payung = useRef(null);
  const teduh = useRef(0);
  const groupRef = useRef();
  const walking = useContext(PetaWalkContext);
  const walkingRef = useRef(walking);
  walkingRef.current = walking;
  const [hovered, setHovered] = useState(false);

  const material = useMemo(() => figureMaterial({ emissive: '#ffe6c8', emissiveIntensity: 0 }), []);
  const fig = useMemo(() => createFigure(manusia(def.spec), material), [def, material]);
  useEffect(() => () => disposeFigure(fig), [fig]);
  useEffect(() => () => material.dispose(), [material]);
  const hold = useMemo(() => holdOf(def.spec), [def]);
  const drops = useMemo(() => (hold.right === 'ladle' ? createDrops() : null), [hold]);
  // Lentera malam: di tangan kiri kecuali def.lantern === 'R'.
  const lantern = useMemo(
    () => (def.lantern ? createLantern((fig.m.headY * fig.m.scale) / 0.66) : null),
    [def, fig],
  );
  useEffect(() => () => lantern?.dispose(), [lantern]);
  const lampLeft = def.lantern !== 'R';
  const shadowMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#1c1f2a', transparent: true, opacity: 0, depthWrite: false }),
    [],
  );
  useEffect(() => () => shadowMat.dispose(), [shadowMat]);
  const fadeRef = useRef(1);
  useEffect(
    () => () => {
      if (!drops) return;
      drops.mesh.geometry.dispose();
      drops.mesh.material.dispose();
    },
    [drops],
  );

  const sim = useMemo(() => {
    const rnd = makeRng(seed);
    // Tiap warga berganti kegiatan pada menitnya sendiri (±20 menit).
    const offset = (rnd() - 0.5) * 0.7;
    const key = personKey(def, townHour() + offset);
    const plan = planOf(def, key);
    const nodes = plan.route ? buildNodes(plan.route) : [];
    const start = plan.route ? (uid * 3) % nodes.length : 0;
    const place = plan.end || null;
    const n = plan.route ? nodes[start] : { x: place.in[0], z: place.in[1] };
    const m = fig.m;
    const elder = def.spec.body === 'elder';
    // Jubah membatasi langkah: lebih pendek dan anggun.
    const stride = elder ? 0.28 : def.spec.outfit === 'robe' ? 0.3 : def.spec.body === 'short' ? 0.46 : 0.42;
    return {
      uid,
      held: null,
      leaving: null,
      leaveX: 0,
      leaveZ: 0,
      nodes,
      rnd,
      offset,
      key,
      end: place,
      place,
      path: null,
      pi: 0,
      present: place ? 0 : 1,
      op: -1,
      lift: 0,
      lamp: 0,
      lampOff: rnd() * 0.12,
      i: start,
      x: n.x,
      z: n.z,
      yaw: rnd() * Math.PI * 2,
      mode: place ? 'inside' : 'wait',
      waitT: 0.5 + rnd() * 3,
      stop: null,
      stopT: 0,
      phase: 0,
      walkAmt: 0,
      stride,
      stepLen: 2 * m.legLen * Math.sin(stride) * m.scale * 1.05,
      speed: def.speed || 0.32,
      elder,
      lookYaw: 0,
      lookPitch: 0,
      idleLook: { yaw: 0, pitch: 0, t: 0 },
      waveT: 0,
      waveAmt: 0,
      lastWave: -99,
      greetT: 0,
      act: null,
      actAmt: 0,
      bowAmt: 0,
      sitAmt: 0,
      floorAmt: 0,
      seat: null,
      seatH: 0,
      duduk: { gaya: null, sisi: 1, ganti: 0 },
      ragam: null,
      bicara: 0,
      dengar: 0,
      kantuk: 0,
      spin: 1,
      flung: false,
      lapang: false,
      irama: iramaBaru(uid),
      sela: selinganBaru(uid * 1.7),
      sapaKe: null,
      sapaT: 4 + (uid % 9) * 2,
      clapT: 0,
      clapAmt: 0,
      yieldT: 0,
      sabar: 0,
      macet: 0,
      steerTamu: false,
    };
  }, [def, uid, seed, fig]);

  // Disapa: berhenti, berbalik ke kamera, melambai.
  const greetRef = useRef(0);
  useEffect(() => {
    if (isActive) greetRef.current += 1;
  }, [isActive]);
  const greetSeen = useRef(0);

  useEffect(() => () => ACTIVE.delete(uid), [uid]);
  useEffect(() => () => releaseSpot(sim), [sim]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const s = sim;
    const dt = irama(s.irama, delta, !walkingRef.current || s.greetT > 0 || gerakPenuh(state.camera, s.x, s.z));
    if (!dt) return;
    const t = state.clock.elapsedTime;
    const m = fig.m;
    const cam = state.camera.position;
    const inWalk = walkingRef.current;
    const hour = townHour();
    const key = personKey(def, hour + s.offset);
    const night = nightOf(hour);

    // Di dalam rumah / sudah pergi: tersembunyi sampai jadwalnya keluar.
    if (s.mode === 'inside') {
      if (key !== s.key) applyPlan(s, def, key);
      if (s.mode === 'inside') {
        if (g.visible) g.visible = false;
        ACTIVE.delete(uid);
        if (lantern) lantern.update(_piv, 0, 0, dt);
        return;
      }
    }

    if (greetSeen.current !== greetRef.current) {
      greetSeen.current = greetRef.current;
      s.greetT = STORY_AUTO_DISMISS_MS / 1000;
      s.waveT = 2.4;
      s.lastWave = t;
    }

    const fx = Math.sin(s.yaw);
    const fz = Math.cos(s.yaw);
    const pdx = cam.x - s.x;
    const pdz = cam.z - s.z;
    const pd = Math.hypot(pdx, pdz);
    // Yang sedang asyik mengobrol baru menoleh kalau didekati benar.
    const playerNear = inWalk && s.kantuk < 0.5 && pd < (s.dengar + s.bicara > 0.2 ? 1.15 : 2.6);
    const seated = s.sitAmt > 0.04 || s.floorAmt > 0.04;

    // Menghampiri di mode jalan: lambaian sekali per 30 detik.
    if (inWalk && pd < 1.5 && s.kantuk < 0.5 && t - s.lastWave > 30 && s.greetT <= 0) {
      s.waveT = 2.2;
      s.lastWave = t;
    }

    if (s.leaving && Math.hypot(s.x - s.leaveX, s.z - s.leaveZ) > LEAVE_R) {
      dropKey(s, s.leaving);
      s.leaving = null;
    }
    // Kios tujuan keburu dipakai orang lain: pilih kios lain dalam rute,
    // atau tunggu sebentar di dekatnya sampai kosong.
    if (s.mode === 'walk' && s.greetT <= 0) {
      const n = s.nodes[s.i];
      const k = n.stop && n.stop.spot;
      if (k && SPOTS.get(k) !== s.uid) {
        if (!SPOTS.has(k)) holdSpot(s);
        else if (Math.hypot(n.x - s.x, n.z - s.z) < 0.9) {
          const free = nextFree(s.nodes, s.i + 1, s.uid);
          if (free >= 0 && free !== s.i) goTo(s, free);
          else linger(s, n.stop.face);
        }
      }
    }

    // Kegiatan titik singgah: `stopAct` tetap selama di titik singgah
    // (duduk tetap duduk saat disapa); `act` kosong saat disapa.
    const stopAct = s.mode === 'wait' && s.stop ? s.stop.act || null : null;
    const act = s.greetT > 0 ? null : stopAct;

    let moving = false;
    let wantYaw = s.yaw;
    let liftY = 0;
    if (s.greetT > 0) {
      s.greetT -= dt;
      if (!seated) wantYaw = Math.atan2(pdx, pdz);
    } else if (s.mode === 'walk') {
      if (key !== s.key) applyPlan(s, def, key);
      const n = s.nodes[s.i];
      // Titik belok jalur dulu, lalu titik tujuannya sendiri.
      const last = !s.path || s.pi >= s.path.length - 1;
      const tx = last ? n.x : s.path[s.pi][0];
      const tz = last ? n.z : s.path[s.pi][1];
      const dx = tx - s.x;
      const dz = tz - s.z;
      const d = Math.hypot(dx, dz);
      if (!last && (d < 0.1 || (s.steer && d < 0.3))) {
        s.pi += 1;
      } else if (last && d < 0.05) {
        s.x = n.x;
        s.z = n.z;
        if (n.stop) {
          s.mode = 'wait';
          s.stop = n.stop;
          const [a, b] = n.stop.wait;
          s.waitT = a + (b - a) * s.rnd();
          s.stopT = 0;
          if (n.stop.act === 'sit' || LANTAI.has(n.stop.act)) {
            s.ragam = n.stop.gaya || (n.stop.act === 'lean' ? GAYA_SANDAR : null) || gayaCocok(def.spec, n.stop.act === 'sit');
            s.duduk.gaya = null;
          }
          s.lapang = clearanceAt(s.x, s.z) >= 0.3;
          // Sesekali, di tempat singgah biasa yang lapang: berjongkok sebentar
          // atau membetulkan tali sepatu.
          const g0 = def.spec.gear || [];
          if (!n.stop.act && !n.stop.spot && !n.stop.enter && s.lapang && !s.elder && !hold.left && !hold.right && !g0.includes('cloak') && !ROK.has(def.spec.outfit) && hujan() < 0.15 && night < 0.3 && s.rnd() < 0.22 && sendiri(uid, s.x, s.z)) {
            s.stop = { ...n.stop, act: 'floor', gaya: [s.rnd() < 0.6 ? 'ikat' : 'jongkok'] };
            s.ragam = s.stop.gaya;
            s.duduk.gaya = null;
            s.waitT = 6 + s.rnd() * 3;
          }
          s.clapT = 0;
          s.spin = s.rnd() < 0.5 ? 1 : -1;
          s.seat = n.stop.seat || null;
          if (s.seat) {
            s.seatH = (n.stop.seatH ?? 0.32) / m.scale;
          }
        } else {
          const free = nextFree(s.nodes, s.i + 1, s.uid);
          goTo(s, free < 0 ? (s.i + 1) % s.nodes.length : free);
        }
      } else {
        // Beri jalan pada pengunjung (mode jalan). Warga terdekat di lajur
        // depan (yang berdiri di kios, atau yang berpapasan) dikitari:
        // arahkan langkah ke titik lewat di sampingnya (AVOID_LANE), di sisi
        // yang menjauh darinya (ke kanan kalau ia persis di depan); sisi
        // lain dicoba kalau titik itu terhalang benda atau orang. Kalau dua
        // sisi buntu, baru berhenti memberi jalan (uid lebih kecil mengalah).
        // Dekat tujuan tidak berbelok; yang di balik tujuan tidak dihitung.
        let ux = dx / d;
        let uz = dz / d;
        let blocked = inWalk && pd < 0.7 && (pdx * fx + pdz * fz) / (pd || 1) > 0.35;
        // Pengunjung tidak kunjung minggir: jalan memutarinya, supaya yang
        // di belakang tidak mengantre berdempetan.
        if (blocked) s.sabar += dt;
        else s.sabar = Math.max(0, s.sabar - dt * 0.4);
        const memutar = inWalk && (s.sabar > 2.2 || (s.steerTamu && s.sabar > 0));
        s.steerTamu = memutar;
        if (memutar) blocked = false;
        s.steer = false;
        if (!blocked && !(last && d < 0.3)) {
          let bp = null;
          let bId = 0;
          let bLat = 0;
          let bAhead = AVOID_R;
          for (const [id, p] of ACTIVE) {
            if (id === uid) continue;
            const ox = p.x - s.x;
            const oz = p.z - s.z;
            const ahead = ox * ux + oz * uz;
            if (ahead <= 0 || ahead >= bAhead || (last && ahead > d + 0.15)) continue;
            // Kiri sosok = (uz, −ux): lat > 0 berarti ia di kiri kita.
            const lat = ox * uz - oz * ux;
            if (Math.abs(lat) >= AVOID_LANE) continue;
            bp = p;
            bId = id;
            bLat = lat;
            bAhead = ahead;
          }
          if (memutar) {
            const ahead = pdx * ux + pdz * uz;
            const lat = pdx * uz - pdz * ux;
            if (ahead > 0 && ahead < bAhead && Math.abs(lat) < AVOID_LANE) {
              TAMU.x = cam.x;
              TAMU.z = cam.z;
              bp = TAMU;
              bId = -1;
              bLat = lat;
            }
          }
          if (bp) {
            const first = bLat < -0.03 ? 1 : -1;
            let ok = false;
            for (const sgn of [first, -first]) {
              const sx = bp.x + uz * sgn * AVOID_LANE;
              const sz = bp.z - ux * sgn * AVOID_LANE;
              if (clearanceAt(sx, sz) < 0.12) continue;
              let crowd = false;
              for (const [id, p] of ACTIVE) {
                if (id !== uid && p !== bp && Math.hypot(p.x - sx, p.z - sz) < 0.3) {
                  crowd = true;
                  break;
                }
              }
              if (crowd) continue;
              const vl = Math.hypot(sx - s.x, sz - s.z) || 1;
              ux = (sx - s.x) / vl;
              uz = (sz - s.z) / vl;
              s.steer = true;
              ok = true;
              break;
            }
            if (!ok && bId > uid && Math.hypot(bp.x - s.x, bp.z - s.z) < 0.55 && s.macet < 5) blocked = true;
          }
        }
        wantYaw = Math.atan2(ux, uz);
        // Tidak saling menunggu selamanya.
        s.macet = blocked ? s.macet + dt : Math.max(0, s.macet - dt * 0.5);
        if (blocked) s.yieldT = 0.6;
        if (s.yieldT > 0) {
          s.yieldT -= dt;
        } else {
          const err = Math.abs(wrap(wantYaw - s.yaw));
          const k = err > 1.2 ? 0.15 : err > 0.6 ? 0.55 : 1;
          const wave = s.waveT > 0 ? 0.35 : 1;
          const step = Math.min(d, s.speed * k * wave * dt);
          s.x += ux * step;
          s.z += uz * step;
          s.phase += (step / s.stepLen) * Math.PI;
          moving = step > 1e-5;
        }
      }
    } else if (s.mode === 'enter' || s.mode === 'exit') {
      // Masuk: dari depan pintu naik ke ambang sambil memudar. Keluar:
      // kebalikannya, lalu berangkat ke titik singgah pertama.
      const pl = s.mode === 'enter' ? s.end : s.place;
      const to = s.mode === 'enter' ? pl.in : pl.at;
      const dx = to[0] - s.x;
      const dz = to[1] - s.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.02) {
        wantYaw = Math.atan2(dx, dz);
        const err = Math.abs(wrap(wantYaw - s.yaw));
        const step = Math.min(d, s.speed * 0.7 * (err > 0.6 ? 0.25 : 1) * dt);
        s.x += (dx / d) * step;
        s.z += (dz / d) * step;
        s.phase += (step / s.stepLen) * Math.PI;
        moving = step > 1e-5;
      }
      const rem = Math.hypot(s.x - pl.in[0], s.z - pl.in[1]);
      s.present = clamp01(rem / DOOR_FADE);
      if (pl.liftFrom > pl.liftTo) liftY = pl.lift * smooth(clamp01((pl.liftFrom - rem) / (pl.liftFrom - pl.liftTo)));
      if (d <= 0.02) {
        if (s.mode === 'enter') {
          s.mode = 'inside';
          s.place = s.end;
          s.present = 0;
        } else {
          s.mode = 'walk';
          s.present = 1;
          leg(s);
        }
      }
    } else {
      s.waitT -= dt;
      const enter = !!(s.stop && s.stop.enter);
      // Jam berganti: selesaikan kegiatan (yang duduk berdiri dulu).
      if (key !== s.key && !enter) s.waitT = Math.min(s.waitT, 0.4);
      // Kios yang sedang ditempati tetap tercatat miliknya.
      if (s.held && !SPOTS.has(s.held)) SPOTS.set(s.held, s.uid);
      // Satu-satunya titik singgah (berjaga, duduk lama): tetap di tempat.
      if (s.waitT <= 0 && key === s.key && s.nodes.length === 1 && !enter && s.stop && !s.stop.linger) {
        const [a, b] = s.stop.wait;
        s.waitT = a + (b - a) * s.rnd();
      }
      if (s.stop && s.stop.face) wantYaw = Math.atan2(s.stop.face[0] - s.x, s.stop.face[1] - s.z);
      if (stopAct === 'play' && act) {
        s.yaw = wrap(s.yaw + s.spin * 2.3 * dt);
        wantYaw = s.yaw;
      }
      // Berdiri dulu sebelum melanjutkan perjalanan.
      if (s.waitT <= 0 && s.sitAmt < 0.03 && s.floorAmt < 0.03) {
        if (enter) {
          releaseSpot(s);
          s.mode = 'enter';
          s.stop = null;
        } else if (key !== s.key) {
          applyPlan(s, def, key);
        } else {
          // Titik berikutnya yang tidak sedang dipakai; kalau semua kios
          // tujuan penuh, tunggu sebentar lagi di sini.
          const lingering = !!(s.stop && s.stop.linger);
          const free = nextFree(s.nodes, lingering ? s.i : s.i + 1, s.uid);
          if (free < 0 || (!lingering && free === s.i && s.nodes.length > 1)) s.waitT = 1 + s.rnd() * 1.5;
          else goTo(s, free);
        }
      }
    }
    s.lift = liftY;
    if (seated && s.greetT > 0) wantYaw = s.yaw;

    // Belok halus (langkah kecil saat berputar di tempat).
    const yawErr = wrap(wantYaw - s.yaw);
    const turn = Math.sign(yawErr) * Math.min(Math.abs(yawErr), (moving ? 3.2 : 2.4) * dt);
    s.yaw = wrap(s.yaw + turn);
    if (!moving && Math.abs(turn) > 0.004) s.phase += Math.abs(turn) * 2.2;
    const turning = !moving && Math.abs(yawErr) > 0.08;
    s.walkAmt = approach(s.walkAmt, moving ? 1 : turning ? 0.45 : 0, 6, dt);
    const facing = Math.abs(yawErr) < 0.2;
    if (s.mode === 'wait' && facing) s.stopT += dt;

    // Duduk: di bangku (meluncur ke dudukan) atau di rumput.
    const staying = s.waitT > 0;
    s.sitAmt = tetap(s.sitAmt, stopAct === 'sit' && facing && staying ? 1 : 0, dt / (s.elder ? 2 : 1.5));
    s.floorAmt = tetap(s.floorAmt, LANTAI.has(stopAct) && facing && staying ? 1 : 0, dt / (s.elder ? 2.2 : 1.7));
    const sitting = Math.max(s.sitAmt, s.floorAmt);
    if (s.ragam && sitting > 0.02) pilihGaya(s.duduk, s.ragam, t, s.rnd);
    const rebah = s.duduk.gaya === 'rebah' && sitting > 0.3;
    // Tidur siang: mata terpejam, bangun kalau disapa atau didekati.
    const terjaga = s.greetT > 0 || s.waveT > 0 || (inWalk && pd < 0.8);
    s.kantuk = approach(s.kantuk, s.stop && s.stop.tidur && sitting > 0.95 && !terjaga ? 1 : 0, terjaga ? 6 : 0.8, dt);

    // Ada orang di dekatnya: siku dan tangan tidak melebar.
    let lega = 1;
    // Warga lain yang tampak di depannya: bisa dilambai.
    let kawan = null;
    let kawanD = 2.4;
    for (const [id, p] of ACTIVE) {
      if (id === uid) continue;
      const jx = p.x - s.x;
      const jz = p.z - s.z;
      const j = Math.hypot(jx, jz);
      if (j < 0.55) lega = 0;
      if (j > 0.8 && j < kawanD && Math.abs(wrap(Math.atan2(jx, jz) - s.yaw)) < 1.15) {
        kawanD = j;
        kawan = p;
      }
    }
    fig.lega = approach(fig.lega ?? 1, lega, lega ? 1.5 : 7, dt);

    // Mengobrol dengan yang duduk di sebelah: bergantian bercerita.
    const teman = sitting > 0.9 && s.greetT <= 0 && s.stop ? s.stop.teman : null;
    let adaTeman = false;
    if (teman) {
      for (const [id, p] of ACTIVE) {
        if (id !== uid && p.duduk && Math.hypot(p.x - teman.di[0], p.z - teman.di[1]) < 0.3) {
          adaTeman = true;
          break;
        }
      }
    }
    const giliran = adaTeman ? giliranObrol(t, teman.urut) : 0;
    s.bicara = approach(s.bicara, giliran, 5, dt);
    s.dengar = approach(s.dengar, adaTeman && giliranObrol(t, 1 - teman.urut) > 0.1 ? 1 : 0, 4, dt);

    // Lapisan kegiatan: target 1 selama kegiatan berlangsung, lalu meluruh
    // halus (kegiatan terakhir tetap dipakai selama meluruh).
    if (act) s.act = act;
    let actTarget = act && facing ? 1 : 0;
    if (act === 'knock') actTarget = s.stopT < 3.4 ? actTarget : 0;
    if (act === 'bow') actTarget = s.stopT % 7 > 0.3 && s.stopT % 7 < 2.3 ? actTarget : 0;
    if (act === 'sit' || LANTAI.has(act)) actTarget = 0;
    s.actAmt = approach(s.actAmt, actTarget, 3, dt);
    const bowTarget = act === 'bow' ? actTarget : act === 'knock' && s.waitT < 1.6 && s.waitT > 0.15 ? 0.5 : 0;
    s.bowAmt = approach(s.bowAmt, bowTarget, 3.5, dt);
    const busy = act === 'bow' || act === 'knock' || act === 'sweep' || act === 'draw' || act === 'sprinkle' || act === 'play' || act === 'lompat';
    if (act === 'watch') {
      s.clapT -= dt;
      if (s.clapT < -4 - s.rnd() * 4) s.clapT = 1.8;
    }
    // Lentera: dinyalakan begitu gelap (tiap warga sedikit berbeda), padam
    // saat masuk rumah.
    if (lantern) s.lamp = approach(s.lamp, night > 0.3 + s.lampOff && s.present > 0.05 ? 1 : 0, 1.2, dt);
    const lampHold = lantern ? smooth(s.lamp) : 0;
    s.clapAmt = approach(s.clapAmt, act === 'watch' && s.clapT > 0 && count >= 9000 && lampHold < 0.3 ? 1 : 0, 5, dt);
    if (s.waveT > 0) s.waveT -= dt;
    s.waveAmt = approach(s.waveAmt, s.waveT > 0 ? 1 : 0, 6, dt);

    // Arah pandang: disapa/dekat → kamera; singgah → sasaran; selain itu
    // melihat sekeliling pelan-pelan.
    let ly = 0;
    let lp = 0;
    const headY = m.headY * m.scale;
    const il = s.idleLook;
    const idle = (wide, slow) => {
      il.t -= dt;
      if (il.t <= 0) {
        il.t = (2.5 + s.rnd() * 4) * slow;
        il.yaw = (s.rnd() - 0.5) * wide;
        il.pitch = (s.rnd() - 0.6) * 0.25;
      }
      ly = il.yaw;
      lp = il.pitch;
    };
    // Yang sedang membungkuk tetap menunduk, tidak melirik pengunjung.
    if (s.greetT > 0 || (playerNear && s.bowAmt < 0.25)) {
      ly = wrap(Math.atan2(pdx, pdz) - s.yaw);
      lp = -Math.atan2(cam.y - headY, Math.max(0.3, pd)) * 0.8;
      if (!s.greetT && Math.abs(ly) > 1.6) ly = il.yaw;
    } else if (s.sela.nama === 'lambai' && s.sapaKe) {
      ly = Math.max(-1.3, Math.min(1.3, wrap(Math.atan2(s.sapaKe.x - s.x, s.sapaKe.z - s.z) - s.yaw)));
    } else if (s.sela.nama && s.sela.nama !== 'senandung') {
      // Kepala mengikuti gerak selingannya.
      ly = 0;
    } else if (adaTeman) {
      // Menoleh ke lawan bicara, sesekali memandang ke depan.
      idle(0.5, 1.2);
      const ke = wrap(Math.atan2(teman.di[0] - s.x, teman.di[1] - s.z) - s.yaw);
      if ((t * 0.13 + teman.urut * 0.4) % 1 < 0.78) ly = Math.max(-1.05, Math.min(1.05, ke)) + il.yaw * 0.3;
    } else if (s.kantuk > 0.3) {
      ly = 0;
      lp = 0;
    } else if (rebah) {
      idle(0.5, 2);
      lp = 0;
    } else if (stopAct === 'sit') {
      idle(1.9, 1.4);
    } else if (stopAct === 'floor') {
      idle(1.3, 1.2);
      lp = s.stop && s.stop.face ? 0.2 + il.pitch * 0.6 : il.pitch;
    } else if (act === 'look-up') {
      lp = -0.55;
    } else if (act === 'sweep' || act === 'draw' || act === 'browse' || act === 'sprinkle' || act === 'bow') {
      ly = 0;
      lp = 0;
    } else if (act === 'play') {
      lp = -0.14;
    } else if (act === 'watch' || act === 'knock' || (s.stop && s.stop.face)) {
      lp = -0.06;
    } else {
      idle(moving ? 0.5 : 1.5, 1);
      // Lentera baru di depan bengkel: yang lewat menoleh sebentar.
      const L = lenteraMenyala();
      if (L && moving) {
        const lx = L[0] - s.x;
        const lz = L[1] - s.z;
        const ke = wrap(Math.atan2(lx, lz) - s.yaw);
        if (lx * lx + lz * lz < 2.6 && Math.abs(ke) < 1.5) {
          ly = Math.max(-1.05, Math.min(1.05, ke));
          lp = -0.22;
        }
      }
    }
    s.lookYaw = approach(s.lookYaw, ly, 4, dt);
    s.lookPitch = approach(s.lookPitch, lp, 4, dt);

    // Pose.
    poseReset(fig);
    if (s.elder) poseElder(fig, 1);
    poseBreath(fig, t, uid * 1.7, 1 - s.walkAmt * 0.7, sitting < 0.3);
    poseWalk(fig, s.phase, s.walkAmt, {
      stride: s.stride,
      swing: s.elder ? 0.2 : 0.34,
      holdL: !!hold.left || (lampLeft && lampHold > 0.5),
      holdR: !!hold.right || (!lampLeft && lampHold > 0.5),
    });
    if (hold.left) poseCarry(fig, hold.left === 'book' ? 'book' : 'basket', s.phase, s.walkAmt);
    if (hold.right === 'cane') poseCarry(fig, 'cane', s.phase, s.walkAmt);
    // Sapu dibawa tegak seperti tongkat (lengan kanan menekuk).
    if (hold.right === 'broom') poseCarryStaff(fig, s.phase, s.walkAmt, 1 - sitting);
    if (def.walkHands === 'behind') poseHandsBehind(fig, 0.9 * (1 - sitting));
    const bangku = s.sitAmt >= s.floorAmt;
    poseDuduk(fig, sitting, {
      gaya: s.duduk.gaya || (bangku ? 'pangku' : 'peluk'),
      sisi: s.duduk.sisi,
      seatH: bangku ? s.seatH : 0,
      t,
      seed: uid,
      tanganL: hold.left ? 0 : 1,
      tanganR: hold.right ? 0 : 1,
    });
    if (s.kantuk > 0.02) {
      const mata = fig.bones[B.eyes].scale;
      mata.y = Math.min(mata.y, 1 - 0.92 * s.kantuk);
    }
    if (s.bicara > 0.01 || s.dengar > 0.01) {
      // Isyarat dengan tangan yang tidak menghalangi lawan bicaranya.
      const ke = s.stop && s.stop.teman ? wrap(Math.atan2(s.stop.teman.di[0] - s.x, s.stop.teman.di[1] - s.z) - s.yaw) : 0;
      poseObrol(fig, t, uid, s.bicara, s.dengar, ke > 0 ? -1 : 1, rebah ? 0 : 1);
      poseTalk(fig, t, s.bicara);
    }
    const a = s.actAmt;
    const last = s.act;
    if (last === 'read' && hold.left === 'book') poseRead(fig, t, a);
    if (last === 'rest' || (last === 'look-up' && s.elder)) poseHandsBehind(fig, a * (hold.right === 'cane' ? 0 : 1));
    if (last === 'sweep') poseSweep(fig, t, a);
    if (last === 'knock') poseKnock(fig, t, a);
    if (last === 'draw') poseDrawWater(fig, t, a);
    if (last === 'browse') poseBrowse(fig, t, a);
    let flick = 0;
    if (last === 'sprinkle') flick = poseSprinkle(fig, t, a);
    let hop = 0;
    if (last === 'play') hop = posePlay(fig, t, a);
    if (last === 'lompat') hop = poseLompat(fig, t + uid * 0.31, a);
    poseBow(fig, s.bowAmt);
    // Membungkuk sambil tetap memegang sapu tegak di samping.
    if (hold.right === 'broom') poseCarryStaff(fig, 0, 0, s.bowAmt);
    poseClap(fig, t, 2.2, s.clapAmt);
    // Lentera di genggaman (diletakkan di tanah selama duduk).
    const down = LAMP_DOWN.has(last) || (!lampLeft && LAMP_DOWN_R.has(last)) ? s.actAmt : 0;
    const lampDown = Math.max(sitting, down);
    if (lampHold > 0.001) poseLantern(fig, lampLeft, s.phase, s.walkAmt, lampHold * (1 - lampDown));
    const leftBusy = !!hold.left || (lampLeft && lampHold > 0.5);
    const rightBusy = !!hold.right || (!lampLeft && lampHold > 0.5);
    // Gerak selingan acak: menguap, meregang, bersin, melambai ke tetangga, ...
    s.sapaT -= dt;
    const kering = hujan() < 0.15;
    const diri = ACTIVE.get(uid);
    const ctx = {
      boleh: sitting < 0.02 && s.greetT <= 0 && s.waveT <= 0 && s.waveAmt < 0.05 && s.clapAmt < 0.05 && s.bowAmt < 0.05 && s.present > 0.95 && (s.mode === 'walk' || (s.mode === 'wait' && SANTAI.has(stopAct) && s.actAmt * (SANTAI.has(s.act) ? 0 : 1) < 0.05)),
      jalan: s.mode === 'walk' || s.walkAmt > 0.25,
      L: !leftBusy && kering,
      R: !rightBusy && kering,
      lega: lega > 0 && s.lapang,
      jam: hour,
      tua: s.elder,
      anak: def.spec.body === 'short',
      topi: (def.spec.gear || []).some((x) => TOPI.includes(x)),
      sapa: kawan && s.sapaT <= 0 ? 1 : null,
      rnd: s.rnd,
    };
    const dari = diri && diri.disapa;
    if (dari && t - dari.t > 0.7) {
      diri.disapa = null;
      if (t - dari.t < 3 && balasLambai(s.sela, ctx)) {
        s.sapaKe = dari.p;
        s.sapaT = 45;
      }
    }
    const dulu = s.sela.nama;
    hop += selingan(s.sela, fig, dt, ctx);
    if (s.sela.nama === 'lambai' && dulu !== 'lambai' && kawan) {
      s.sapaKe = kawan;
      s.sapaT = 45 + s.rnd() * 45;
      kawan.disapa = { p: diri, t };
    }
    // Menyapa: melambai, atau mengangguk kalau kedua tangan penuh / sedang
    // bekerja (gayung dan sapu tidak ikut dilambaikan).
    if ((leftBusy && rightBusy) || (busy && s.mode === 'wait')) poseNod(fig, t, s.waveAmt);
    else poseWave(fig, t, s.waveAmt, hold.right === 'cane' || hold.right === 'broom' || (rightBusy && !leftBusy));
    // Ember dan keranjang menggantung tegak dari genggaman.
    if (hold.left === 'bucket' || hold.left === 'basket') poseHang(fig, true, 1);
    poseLook(fig, s.lookYaw, s.lookPitch);

    // Hujan: yang tangannya bebas membuka payung selama tidak duduk.
    const mauTeduh = hujan() > 0.15 && !(leftBusy && rightBusy) && sitting < 0.1 && s.floorAmt < 0.1 ? 1 : 0;
    teduh.current += (mauTeduh - teduh.current) * Math.min(1, dt * 3);
    const kiri = !leftBusy;
    if (payung.current) {
      const k = teduh.current;
      payung.current.visible = k > 0.05 && s.present > 0.6;
      if (payung.current.visible) {
        const arm = fig.bones[kiri ? B.armL : B.armR].rotation;
        const fore = fig.bones[kiri ? B.foreL : B.foreR].rotation;
        arm.x += (-1.0 - arm.x) * k;
        arm.z += -arm.z * k;
        fore.x += (-1.25 - fore.x) * k;
        fore.z += -fore.z * k;
        fig.mesh.updateWorldMatrix(true, true);
        payung.current.position.copy(g.worldToLocal(_payung.setFromMatrixPosition(fig.bones[kiri ? B.handL : B.handR].matrixWorld)));
        payung.current.scale.set(k, 0.6 + 0.4 * k, k);
        payung.current.rotation.z = kiri ? 0.16 : -0.16;
      }
    }

    // Posisi: yang duduk di bangku meluncur dari titik depan ke dudukan.
    let rx = s.x;
    let rz = s.z;
    if (s.seat && sitting > 0.001) {
      // Panggul naik setinggi dudukan dulu, baru meluncur ke atasnya.
      const e = smooth(clamp01((sitting - 0.22) / 0.78));
      rx += (s.seat[0] - s.x) * e;
      rz += (s.seat[1] - s.z) * e;
    }
    // Duduk di atas tikar: setebal kainnya.
    const alas = s.stop && s.stop.alas ? s.stop.alas * s.floorAmt : 0;
    g.position.set(rx, hop * m.scale + s.lift + alas, rz);
    g.rotation.y = s.yaw;

    // Tampak: pudar ambang batas siraman × pudar di ambang pintu.
    const op = fadeRef.current * s.present;
    if (op !== s.op) {
      s.op = op;
      material.opacity = op;
      const tr = op < 0.999;
      if (material.transparent !== tr) {
        material.transparent = tr;
        material.needsUpdate = true;
      }
      shadowMat.opacity = 0.3 * Math.min(1, fadeRef.current * 1.6) * s.present;
    }
    const show = op > 0.002;
    if (g.visible !== show) g.visible = show;
    if (show) {
      let p = ACTIVE.get(uid);
      if (!p) {
        p = { x: 0, z: 0 };
        ACTIVE.set(uid, p);
      }
      p.x = s.x;
      p.z = s.z;
      p.duduk = sitting > 0.9;
    } else {
      ACTIVE.delete(uid);
    }

    // Lentera: bandul dari genggaman (matriks tulang frame sebelumnya,
    // selisihnya tak terlihat), atau berdiri di tanah di samping yang duduk.
    if (lantern && g.parent) {
      const amt = s.lamp * s.present * fadeRef.current;
      if (amt > 0.005) {
        _piv.set(0, -m.hs * HAND_GRIP - 0.012, 0).applyMatrix4(fig.bones[lampLeft ? B.handL : B.handR].matrixWorld);
        _inv.copy(g.parent.matrixWorld).invert();
        _piv.applyMatrix4(_inv);
        if (lampDown > 0.01) {
          const side = lampLeft ? 1 : -1;
          const gx = rx + fz * side * 0.27 + fx * 0.06;
          const gz = rz - fx * side * 0.27 + fz * 0.06;
          const gy = 0.17 * ((m.headY * m.scale) / 0.66);
          const e = smooth(Math.min(1, lampDown));
          _piv.x += (gx - _piv.x) * e;
          _piv.y += (gy - _piv.y) * e;
          _piv.z += (gz - _piv.z) * e;
        }
      }
      lantern.update(_piv, 0, amt, dt);
    }

    // Percikan: tiap ayunan gayung melempar beberapa tetes dari mangkuknya.
    if (drops) {
      const fling = flick > 0 && a > 0.7;
      if (fling && !s.flung && g.parent) {
        // Matriks tulang dari frame sebelumnya: cukup untuk titik lepas.
        _cup.set(0, -(m.hs * HAND_GRIP + LADLE.cup), LADLE.z + 0.018).applyMatrix4(fig.bones[B.handR].matrixWorld);
        _inv.copy(g.parent.matrixWorld).invert();
        _cup.applyMatrix4(_inv);
        for (let k = 0; k < 11; k++) {
          const i = drops.next;
          drops.next = (drops.next + 1) % DROPS;
          const sp = 0.55 + s.rnd() * 0.55;
          const side = (s.rnd() - 0.5) * 0.8;
          drops.p[i * 3] = _cup.x;
          drops.p[i * 3 + 1] = _cup.y;
          drops.p[i * 3 + 2] = _cup.z;
          drops.v[i * 3] = fx * sp + fz * side;
          drops.v[i * 3 + 1] = 0.6 + s.rnd() * 0.6;
          drops.v[i * 3 + 2] = fz * sp - fx * side;
          drops.life[i] = 1.4;
        }
        drops.live = 1.6;
      }
      s.flung = fling;
      if (drops.live > 0) {
        drops.live -= dt;
        for (let i = 0; i < DROPS; i++) {
          if (drops.life[i] > 0) {
            drops.life[i] -= dt;
            drops.v[i * 3 + 1] -= GRAVITY * dt;
            drops.p[i * 3] += drops.v[i * 3] * dt;
            drops.p[i * 3 + 1] += drops.v[i * 3 + 1] * dt;
            drops.p[i * 3 + 2] += drops.v[i * 3 + 2] * dt;
            if (drops.p[i * 3 + 1] < 0.01) drops.life[i] = 0;
          }
          const on = drops.life[i] > 0;
          _drop.position.set(drops.p[i * 3], drops.p[i * 3 + 1], drops.p[i * 3 + 2]);
          _drop.scale.setScalar(on ? 1 : 0);
          _drop.updateMatrix();
          drops.mesh.setMatrixAt(i, _drop.matrix);
        }
        drops.mesh.instanceMatrix.needsUpdate = true;
      }
    }
  });

  // Muncul pelan: opasitas 0 → 1 selama 200 siraman sesudah ambangnya.
  const fadeProgress = Math.min(1, Math.max(0, (count - def.appearAt) / 200));
  fadeRef.current = fadeProgress;
  // Yang di dalam rumah tidak bisa diklik/dibidik (anak-anaknya dilewati).
  useEffect(() => {
    const g = groupRef.current;
    if (g) g.raycast = () => (sim.mode === 'inside' || sim.present < 0.3 ? false : undefined);
  }, [sim]);
  useEffect(() => {
    material.emissiveIntensity = hovered ? 0.15 : 0;
  }, [material, hovered]);

  const handleClick = (e) => {
    e.stopPropagation();
    onSelect(uid);
  };
  const handlePointerOver = (e) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
  };
  const handlePointerOut = () => {
    setHovered(false);
    document.body.style.cursor = '';
  };

  const m = fig.m;
  return (
    <>
      <group
        ref={groupRef}
        position={[sim.x, 0, sim.z]}
        scale={m.scale}
        visible={sim.mode !== 'inside'}
        userData={WARGA_WALK_DATA}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {/* Hitbox tak terlihat: target ketuk yang besar di HP. */}
        <mesh position={[0, 0.45, 0]}>
          <sphereGeometry args={[0.5, 8, 6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} material={shadowMat}>
          <circleGeometry args={[m.hw * 1.65, 18]} />
        </mesh>
        <primitive object={fig.mesh} />
        <mesh ref={payung} visible={false} geometry={payungGeo(seed / 97, (m.headY + m.hs) * 0.62)} material={PAYUNG_MAT} userData={PAYUNG_DATA} raycast={noRay} />
        {isActive && obrol && <Gelembung {...obrol} y={(m.headY + m.hs) + 0.34} bubble={0} />}
        {isActive && !obrol && !tenang && (
          <Html
            position={[0, m.headY + 0.45, 0]}
            center
            // Di tinggi mata label berukuran tetap; dari atas ikut jarak.
            distanceFactor={walking ? undefined : 8}
            occlude={false}
            style={{ pointerEvents: 'none' }}
          >
            <div
              style={{
                background: 'rgba(28, 22, 20, 0.96)',
                color: '#f4d8a8',
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid rgba(212, 168, 72, 0.4)',
                fontSize: 11,
                fontFamily: '"Plus Jakarta Sans Variable", sans-serif',
                maxWidth: 200,
                textAlign: 'center',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.6)',
                whiteSpace: 'normal',
                lineHeight: 1.35,
                animation: 'wargaStoryIn 240ms ease-out',
              }}
            >
              {def.story}
            </div>
            <style>{`
              @keyframes wargaStoryIn {
                0%   { opacity: 0; transform: translateY(4px) scale(0.94); }
                100% { opacity: 1; transform: translateY(0) scale(1); }
              }
            `}</style>
          </Html>
        )}
      </group>
      {drops && <primitive object={drops.mesh} />}
      {lantern && <primitive object={lantern.group} />}
      {lantern && <primitive object={lantern.pool} />}
    </>
  );
};

export default Warga;
