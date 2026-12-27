/**
 * Mode jalan kaki Peta (fase 2): sudut pandang orang pertama, tanpa
 * avatar. Dipasang di dalam <Canvas> selama mode aktif.
 *
 *   enter : kamera turun dari pose orbit ke tinggi mata di jalan setapak.
 *   on    : jalan. Desktop WASD/panah + Shift lari, mouse (pointer lock)
 *           atau seret untuk menoleh, E untuk membuka. HP: joystick kiri,
 *           geser kanan untuk menoleh, ketuk benda (lihat PetaWalkHud).
 *   exit  : kamera kembali ke pose orbit yang disimpan, lalu orbit aktif.
 *
 * Tanah mengikuti teras pulau (islandGroundY), garis air jadi batas,
 * rintangan dari peta tabrakan otomatis (walkGrid.js). Klik/ketuk tetap
 * memakai handler R3F yang sudah ada: compute event diganti supaya sinar
 * keluar dari tengah layar saat kursor terkunci, dan dibatasi jangkauan.
 */
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { kameraCerita } from '../../cerita/sinema';
import { useFrame, useThree } from '@react-three/fiber';
import { getBakedVersion, subscribeBaked } from '../../kit/BakedProps';
import { islandGroundY, islandStand } from '../PetaIsland';
import { CAR_BOGIE, placeOnRail } from '../linimasa/badanRel';
import { KABIN, KURSI, PANDANGAN, getTumpang, setTumpang, turunTumpang } from '../linimasa/kabin';
import { batalLompat, diUdara, lompatBaru, majuLompat, mintaLompat } from './lompat';
import { LAMA_KARCIS } from '../linimasa/daftarPenumpang';
import { potongan, sudutFoto } from '../linimasa/fotoRel';
import { punyaBuku } from '../linimasa/buku';
import { playSfx } from '../../../../lib/townSfx';
import { lubangi, sudahLubang } from '../linimasa/karcis';
import { PERON, akhiriLangsung, hentikanLangsung, turunHenti, jalanPenumpang, mulaiLangsung, panggilDatang, panggilKereta, posisiKereta, ruteLangsung, setPenumpang, tujuanLangsung } from '../linimasa/jadwalKereta';
import { STATIONS, linimasaActive, linimasaStand, railAt, stationToWorld } from '../linimasa/layout';
import { isMotionOff } from '../../../../lib/motionPref';
import { BANGKU } from './bangku';
import { tumpanganCepat } from '../linimasa/cepat';
import { tumpangan } from '../linimasa/naikAngkot';
import { tutupTeks } from '../linimasa/ceritaPulau';
import { setLangit } from '../linimasa/jejakLangit';
import { stasiunTerdekat } from './tujuan';
import { setKisah } from '../linimasa/kisahBandung';
import { WALK, WALK_LANDMARKS, WALK_SPAWNS } from './config';
import { avoidActors, buildWalkGrid, createWalkGrid, findFreeSpot, moveInGrid, sampleSdf } from './walkGrid';

const ORBIT_DEFAULT_POS = new THREE.Vector3(9, 11, 9);
const ORBIT_TARGET = new THREE.Vector3(0, 1, 0);
const UP = new THREE.Vector3(0, 1, 0);
const _ndc = new THREE.Vector2(0, 0);

const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();
const _out = { x: 0, z: 0 };

function poseQuat(yaw, pitch, out) {
  _e.set(pitch, yaw, 0, 'YXZ');
  return out.setFromEuler(_e);
}

const _fwd = new THREE.Vector3();
/** Arah pandang kamera tanpa roll (orbit memakai lookAt) → yaw/pitch. */
function yawPitchOf(q) {
  _fwd.set(0, 0, -1).applyQuaternion(q);
  return { yaw: Math.atan2(-_fwd.x, -_fwd.z), pitch: Math.asin(clamp(_fwd.y, -1, 1)) };
}

/**
 * Pose terbang: yaw lewat sudut terpendek, pitch linear. Bukan slerp —
 * slerp antara dua arah yang jauh menyelipkan roll, cakrawala jadi miring.
 */
function flightPose(p0, q0, p1, q1) {
  const a = yawPitchOf(q0);
  const b = yawPitchOf(q1);
  let dy = b.yaw - a.yaw;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  return { p0, p1, q1, yaw0: a.yaw, dyaw: dy, pitch0: a.pitch, pitch1: b.pitch };
}

function walkFov(size) {
  return size.height > size.width * 1.05 ? WALK.fovPortrait : WALK.fovLandscape;
}

function orbitFovDefault() {
  if (typeof window === 'undefined') return 38;
  const portrait =
    window.matchMedia('(orientation: portrait)').matches && window.matchMedia('(max-width: 767px)').matches;
  return portrait ? 55 : 38;
}

// --------------------------------------------------- saringan sinar klik
// Hitbox tak terlihat dibesarkan untuk mode orbit (gerbang, panggung, air
// mancur…). Dari tinggi mata kotak itu bisa menelan sinar yang dibidikkan
// ke benda lain, jadi hitbox hanya dipakai kalau
//   - kamera di luar bola batasnya (sudah sedekat itu, bendanya sendiri
//     cukup besar untuk dibidik), dan
//   - tidak ada benda terlihat milik objek lain di sepanjang sinar.
// Membidik celah rak omikuji tetap kena raknya; membidik rak sambil
// berdiri di tepi air mancur tetap kena rak.
const _sph = new THREE.Sphere();
function cameraInside(o, origin) {
  const g = o.geometry;
  if (!g) return true;
  if (!g.boundingSphere) g.computeBoundingSphere();
  return _sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld).containsPoint(origin);
}
function isHidden(o) {
  for (let p = o; p; p = p.parent) if (p.visible === false) return true;
  return false;
}
function clickOwner(o) {
  for (let p = o; p; p = p.parent) {
    const h = p.__r3f && p.__r3f.handlers;
    if (h && h.onClick) return p;
  }
  return null;
}

/**
 * Benda padat terdekat di sepanjang sinar (gabungan StaticBatch yang
 * opak): sinar R3F hanya menguji benda interaktif, jadi tanpa ini warga
 * di balik dinding bisa disapa.
 */
const _occHits = [];
function occluderDistance(scene, raycaster) {
  let best = Infinity;
  const scan = (o) => {
    if (!o.visible) return;
    if (o.name === 'town-batch' || (o.name === 'town-pool' && !o.material.transparent)) {
      _occHits.length = 0;
      o.raycast(raycaster, _occHits);
      for (const h of _occHits) if (h.distance < best) best = h.distance;
      return;
    }
    for (const c of o.children) scan(c);
  };
  for (const c of scene.children) scan(c);
  return best;
}

/** hits terurut jarak (R3F dan intersectObjects sama-sama mengurutkan). */
function walkFilterHits(hits, scene, raycaster) {
  const limit = occluderDistance(scene, raycaster) + 0.12;
  let seen = false;
  let owner = null;
  for (const h of hits) {
    if (h.distance > limit) break;
    if (!isHidden(h.object)) {
      seen = true;
      owner = clickOwner(h.object);
      break;
    }
  }
  const origin = raycaster.ray.origin;
  return hits.filter((h) => {
    if (h.distance > limit) return false;
    if (!isHidden(h.object)) return true;
    return !cameraInside(h.object, origin) && (!seen || clickOwner(h.object) === owner);
  });
}

function canStand(x, z) {
  return islandStand(x, z) || linimasaStand(x, z);
}

// ------------------------------------------------------- naik kereta
// Tempat duduk di gerbong (bingkai gerbong, scripts/blender/kereta.py): di
// tepi lorong dekat jendela; mata sedikit di atas mata duduk supaya
// pemandangan mengisi jendela.
const SERONG = 0.5; // pandangan awal di kursi, diputar dari jendela ke bangku depan
const KEDIP = 0.16; // setengah kedipan saat pindah pandangan
const GELAP = 0.45; // detik layar menggelap / terang lagi
const LANGKAH_NAIK = 1.5; // detik melangkah dari peron ke pintu gerbong
const LANGKAH_TURUN = 1.9; // detik melangkah dari kursi ke peron
const DI_STASIUN = 3.2; // sedekat ini ke stasiun: keretanya ditunggu masuk dulu
const TUNGGU_BATAL = 8; // kereta yang dipanggil lalu tidak jadi dinaiki berangkat lagi
const FOTO_TIBA = 0.7; // detik setelah kereta berhenti: juru foto di luar memotretnya
const JEDA_TIBA = 2.6; // detik duduk setelah kereta berhenti di tujuan
const _car = new THREE.Object3D();
const _seat = new THREE.Vector3();
const _ypr = new THREE.Euler(0, 0, 0, 'YXZ');

/** Di balik layar gelap: kamera ke tempat juru foto beberapa bingkai, lalu kembali ke kursi. */
function juruFoto(R, camera, size, bus) {
  const F = R.foto;
  if (!F || F.jadi || F.t < KEDIP) return;
  if (!F.A) {
    F.A = sudutFoto(R.ke);
    F.fov = camera.fov;
    playSfx('jepret');
    bus.jepretRel(R.ke, () => {
      F.jadi = true;
      camera.fov = F.fov;
      camera.updateProjectionMatrix();
    });
  }
  camera.position.copy(F.A.dari);
  camera.up.set(0, 1, 0);
  camera.lookAt(F.A.ke.x, F.A.ke.y, F.A.ke.z);
  camera.fov = potongan(size.width, size.height, F.A.fov).fov;
  camera.updateProjectionMatrix();
}

/** Layar meredup saat pandangan pindah ke juru foto di luar, dan terang lagi setelahnya. */
const redupFoto = (F) => (!F ? 0 : F.jadi ? Math.max(0, 1 - F.usai / (KEDIP * 1.6)) : Math.min(1, F.t / KEDIP));

/** Sisi gerbong (+1 = x lokal positif) yang menghadap peron stasiun S. */
function sisiPeron(S) {
  const p = railAt(S.s);
  return (S.x - p.x) * Math.cos(p.yaw) - (S.z - p.z) * Math.sin(p.yaw) >= 0 ? 1 : -1;
}

/**
 * Lintasan kamera peron → pintu → dalam gerbong (k 0..1), di `out`. `luar`:
 * titik di peron; `dalam`: titik bingkai gerbong (x dikali sisi pintunya).
 */
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();
function lewatPintu(el, sisi, luar, dalam, k, out) {
  placeOnRail(_car, posisiKereta(el).s, CAR_BOGIE, 1);
  _car.updateMatrixWorld();
  _p0.set(luar.x, luar.y, luar.z);
  _car.localToWorld(_p1.set(0.62 * sisi, 0.81, 0));
  _car.localToWorld(out.set(dalam.x * sisi, dalam.y, dalam.z));
  // Ruas lurus yang bertemu di ambang pintu, lalu lewat lorong ke kursi:
  // tidak menembus dinding gerbong maupun penumpang di bangku sebelah.
  const a = 0.62;
  const b = dalam.z > 0.2 ? 0.8 : 1;
  if (k < a) return out.copy(_p0).lerp(_p1, k / a);
  _p0.copy(out);
  if (b === 1) return out.lerpVectors(_p1, _p0, (k - a) / (1 - a));
  _car.localToWorld(_p2.set(0.02 * sisi, 0.82, 0.12));
  if (k < b) out.lerpVectors(_p1, _p2, (k - a) / (b - a));
  else out.lerpVectors(_p2, _p0, (k - b) / (1 - b));
  return out;
}

/** Tempat terdekat yang cukup dekat dan (kecuali sangat dekat) ada di depan. */
function nearestLandmark(x, z, fx, fz) {
  let best = null;
  let bestScore = Infinity;
  for (const L of WALK_LANDMARKS) {
    if ((L.lini && !linimasaActive()) || L.mati) continue;
    let px;
    let pz;
    if (L.seg) {
      const [x0, z0, x1, z1] = L.seg;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const t = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1);
      px = x0 + dx * t;
      pz = z0 + dz * t;
    } else {
      px = L.x;
      pz = L.z;
    }
    const d = Math.hypot(px - x, pz - z);
    if (d > L.radius) continue;
    let facing = 1;
    if (!L.seg && d > 0.001) facing = ((px - x) * fx + (pz - z) * fz) / d;
    if (!L.seg && facing < 0.2 && d > L.radius * 0.5) continue;
    const score = d / L.radius - facing * 0.25 - (L.dulu ?? 0);
    if (score < bestScore) {
      bestScore = score;
      best = L.id;
    }
  }
  return best;
}

export default function PetaWalkController(props) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const get = useThree((s) => s.get);
  const raycaster = useThree((s) => s.raycaster);

  // Props terbaru untuk handler event dan useFrame tanpa pasang ulang.
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });

  const st = useRef(null);
  if (st.current === null) {
    st.current = {
      x: 0,
      z: 0,
      y: WALK.eye,
      yaw: 0,
      pitch: 0,
      vx: 0,
      vz: 0,
      bobPhase: 0,
      bobAmp: 0,
      t: 0,
      flight: null,
      keys: { f: false, b: false, l: false, r: false, run: false },
      lompat: lompatBaru(),
      lookDX: 0,
      lookDY: 0,
      locked: false,
      unlockAt: -1e9,
      mouse: { x: 0, y: 0, inside: false },
      aimActive: false,
      aimX: 0,
      aimY: 0,
      aimHit: false,
      aimT: 0,
      grid: createWalkGrid(),
      next: null,
      gen: null,
      builtKey: undefined,
      readySent: false,
      promptId: null,
      drag: null,
      suppressClick: false,
      fogW: 0,
      ride: null,
      duduk: null,
    };
  }

  // ---------------------------------------------------------------- mount
  useEffect(() => {
    const s = st.current;
    const P = latest.current;
    const bus = P.bus;
    camera.rotation.order = 'YXZ';

    if (P.phase === 'enter') {
      bus.orbitPose = { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov };
      // Turun di sisi kota yang sedang dilihat.
      const az = Math.atan2(camera.position.x, camera.position.z);
      let spawn = WALK_SPAWNS[0];
      let bestCos = -2;
      for (const c of WALK_SPAWNS) {
        const cs = Math.cos(Math.atan2(c.x, c.z) - az);
        if (cs > bestCos) {
          bestCos = cs;
          spawn = c;
        }
      }
      s.x = spawn.x;
      s.z = spawn.z;
      s.yaw = Math.atan2(spawn.x, spawn.z);
      s.pitch = 0.1;
      s.y = islandGroundY(s.x, s.z) + WALK.eye;
      s.t = 0;
      s.flight = {
        toWalk: true,
        ...flightPose(
          camera.position.clone(),
          camera.quaternion,
          new THREE.Vector3(s.x, s.y, s.z),
          poseQuat(s.yaw, s.pitch, new THREE.Quaternion())
        ),
        fov0: camera.fov,
        fov1: walkFov(get().size),
        dur: WALK.enterDuration,
        arc: 1.6,
      };
    } else {
      // Kembali dari ruangan: langsung berdiri di tempat terakhir.
      const r = P.resume || { ...WALK_SPAWNS[0], yaw: 0, pitch: 0.1 };
      s.x = r.x;
      s.z = r.z;
      s.yaw = r.yaw;
      s.pitch = r.pitch;
      s.y = islandGroundY(s.x, s.z) + WALK.eye;
      camera.position.set(s.x, s.y, s.z);
      camera.quaternion.copy(poseQuat(s.yaw, s.pitch, _q));
      camera.fov = walkFov(get().size);
      camera.updateProjectionMatrix();
      s.fogW = 1;
    }

    // Klik R3F: sinar dari tengah layar saat terkunci (atau dari titik
    // ketuk), sejauh jangkauan tangan.
    const state = get();
    const prevCompute = state.events.compute;
    const prevFilter = state.events.filter;
    state.setEvents({
      compute: (event, rs) => {
        if (s.aimActive) rs.pointer.set(s.aimX, s.aimY);
        else rs.pointer.set((event.offsetX / rs.size.width) * 2 - 1, -(event.offsetY / rs.size.height) * 2 + 1);
        rs.raycaster.setFromCamera(rs.pointer, rs.camera);
        rs.raycaster.far = WALK.reach;
      },
      // Sinar di sini sudah disetel compute di atas untuk event yang sama.
      filter: (hits, rs) => (hits.length ? walkFilterHits(hits, rs.scene, rs.raycaster) : hits),
    });

    // Klik/ketuk sintetis ke sistem event R3F (dipakai E dan ketukan HP).
    const dispatchAt = (ndcX, ndcY) => {
      const rs = get();
      const el = rs.events.connected || gl.domElement.parentNode;
      if (!el) return;
      const prev = [s.aimActive, s.aimX, s.aimY];
      s.aimActive = true;
      s.aimX = ndcX;
      s.aimY = ndcY;
      const rect = el.getBoundingClientRect();
      const base = {
        bubbles: true,
        cancelable: true,
        clientX: rect.left + ((ndcX + 1) / 2) * rect.width,
        clientY: rect.top + ((1 - ndcY) / 2) * rect.height,
        button: 0,
      };
      const ptr = { ...base, pointerId: 91, isPrimary: true, pointerType: 'mouse' };
      try {
        el.dispatchEvent(new PointerEvent('pointerdown', { ...ptr, buttons: 1 }));
        el.dispatchEvent(new PointerEvent('pointerup', { ...ptr, buttons: 0 }));
        el.dispatchEvent(new MouseEvent('click', { ...base, buttons: 0 }));
      } finally {
        [s.aimActive, s.aimX, s.aimY] = prev;
      }
    };
    bus.lompat = () => {
      const L = latest.current;
      if (L.phase === 'on' && !L.paused && !s.ride && !s.duduk && !s.flight && !bus.foto && s.grid.ready) mintaLompat(s.lompat);
    };
    bus.interactAt = (ndcX, ndcY) => {
      const L = latest.current;
      if (L.phase !== 'on' || L.paused || bus.foto) return;
      dispatchAt(ndcX, ndcY);
    };

    bus.jalan = s;
    // Di dalam kereta: turun di stasiun yang disinggahi, atau lewati sisa perjalanannya.
    bus.kereta = (id) => {
      const L = latest.current;
      const R = s.ride;
      if (id !== 'kereta-turun' || L.phase !== 'on' || L.paused || R?.fase !== 'jalan') return;
      const ke = turunHenti() ?? R.ke ?? R.turun;
      if (ke) Object.assign(R, { fase: 'turun', t: 0, ke });
    };
    bus.penumpang = (aksi) => {
      const L = latest.current;
      const R = s.ride;
      if (L.phase !== 'on' || L.paused || R?.fase !== 'jalan') return;
      if (aksi === 'henti') setTumpang({ henti: hentikanLangsung(get().clock.elapsedTime) });
      else if (aksi === 'pandangan' && !R.kedip) R.kedip = { t: 0, ke: PANDANGAN[(PANDANGAN.findIndex((q) => q.id === getTumpang().pandangan) + 1) % PANDANGAN.length] };
    };
    // Naik kereta ke stasiun pilihan (PindahPulau.jsx), dari mana saja: duduk di
    // stasiun terdekat, berangkat tanpa singgah, turun sendiri di tujuan.
    bus.pergi = (id) => {
      const R = s.ride;
      if (latest.current.phase !== 'on' || !s.grid.ready || !STATIONS.some((q) => q.id === id)) return;
      if (R && R.fase !== 'jalan') return;
      if (s.angkot) {
        s.angkot.T.selesai();
        s.angkot = null;
      }
      if (s.duduk?.b.tangga) setLangit({ padam: false });
    s.duduk = null;
      if (!R) KABIN.menuju = id;
      if (R) {
        // Ganti tujuan di tengah jalan.
        mulaiLangsung(get().clock.elapsedTime, id);
        setTumpang({ henti: false });
        Object.assign(R, { ke: id, turun: null });
      } else {
        const S = STATIONS.find((q) => q.id === stasiunTerdekat(s.x, s.z, Infinity));
        if (S.id !== id && Math.hypot(S.x - s.x, S.z - s.z) < DI_STASIUN) {
          // Di stasiunnya: tunggu keretanya masuk dan pintunya terbuka.
          if (tujuanLangsung() !== S.id) bus.panggil(S.id);
          s.tunggu = { S, ke: id };
          return;
        }
        // Tujuannya stasiun terdekat itu sendiri: langsung diantar ke peronnya.
        s.ride = S.id === id ? { fase: 'turun', t: 0, ke: id, langsung: true } : { fase: 'naik', t: 0, S, ke: id, yaw: 0, sisi: 1, turun: null };
      }
      tutupTeks(); // kalimat jejak tidak menumpuk dengan kalimat di kereta
      setKisah({ judul: false });
    };

    // Penjaga memanggil kereta kembali; pengunjung menoleh ke arah datangnya.
    bus.panggil = (id) => {
      const S = STATIONS.find((q) => q.id === id);
      if (!S || s.ride || s.tunggu) return;
      const el = get().clock.elapsedTime;
      panggilDatang(el, id);
      // Pandangan ke arah datangnya, digeser sedikit supaya tidak tertutup daftar di kanan.
      const p = railAt(S.s + Math.sign(posisiKereta(el).s - S.s) * 4);
      s.toleh = { yaw: Math.atan2(-(p.x - s.x), -(p.z - s.z)) - 0.3, t: 1.2 };
      window.dispatchEvent(new CustomEvent('stasiun:panggil', { detail: id }));
    };
    // Adegan cerita meminta pengunjung menoleh ke (x, z).
    const toleh = (e) => {
      const { x, z, t = 1.5 } = e.detail;
      s.toleh = { yaw: Math.atan2(-(x - s.x), -(z - s.z)), t };
    };
    window.addEventListener('arme:toleh', toleh);
    // Penutup Malam Lentera: duduk di tepi laut di balik layar gelap; null = kembali.
    const dudukHanabi = ({ detail: b }) => {
      if (!b) {
        if (s.duduk?.b.hanabi) s.duduk.bangun = true;
      } else if (!s.duduk && !s.ride && !s.angkot) {
        setLangit({ padam: true });
        s.duduk = { b, k: 0, t: 0, diam: 0, x0: s.x, z0: s.z, y0: s.y, bangun: false };
      }
    };
    window.addEventListener('arme:duduk', dudukHanabi);
    bus.keretaTiba = () => (posisiKereta(get().clock.elapsedTime).tiba ?? -1) > 0;

    bus.duduk = (id) => {
      const L = latest.current;
      if (L.phase !== 'on' || L.paused || s.ride) return;
      if (s.angkot) {
        s.angkot.minta = true;
        return;
      }
      if (s.duduk) {
        s.duduk.bangun = true;
        return;
      }
      if (id.startsWith('duduk-angkot-')) {
        const T = tumpangan(id.slice('duduk-angkot-'.length));
        if (T) s.angkot = { T, fase: 'naik', t: 0, yaw: 0 };
        return;
      }
      if (id.startsWith('duduk-cepat-')) {
        const T = tumpanganCepat(id.slice('duduk-cepat-'.length));
        if (T) s.angkot = { T, fase: 'naik', t: 0, yaw: 0 };
        return;
      }
      const b = BANGKU.find((q) => q.id === id);
      if (b?.tangga) setLangit({ padam: true });
      if (b) s.duduk = { b, k: 0, t: 0, diam: 0, x0: s.x, z0: s.z, y0: s.y, bangun: false };
    };

    const interact = () => {
      const L = latest.current;
      if (s.aimHit) dispatchAt(0, 0);
      else if (s.promptId) L.onActivate?.(s.promptId);
    };

    // ------------------------------------------------------------ input
    const canvas = gl.domElement;
    const setKey = (code, v) => {
      const k = s.keys;
      switch (code) {
        case 'KeyW':
        case 'ArrowUp':
          k.f = v;
          return true;
        case 'KeyS':
        case 'ArrowDown':
          k.b = v;
          return true;
        case 'KeyA':
        case 'ArrowLeft':
          k.l = v;
          return true;
        case 'KeyD':
        case 'ArrowRight':
          k.r = v;
          return true;
        case 'ShiftLeft':
        case 'ShiftRight':
          k.run = v;
          return true;
        default:
          return false;
      }
    };
    const resetKeys = () => {
      const k = s.keys;
      k.f = k.b = k.l = k.r = k.run = false;
    };
    const onKeyDown = (e) => {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const L = latest.current;
      if (L.phase !== 'on') return;
      if (setKey(e.code, true)) return;
      if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        // Tombol yang dipilih lewat papan ketik tetap ditekan dengan Spasi.
        const tombolnya = t?.closest?.('button, a, [role="button"], [role="slider"], select');
        if (tombolnya && tombolnya.matches(':focus-visible')) return;
        e.preventDefault();
        tombolnya?.blur();
        if (!e.repeat) bus.lompat();
        return;
      }
      const tombol = s.ride && !e.repeat && !e.metaKey && !e.ctrlKey && { KeyC: 'pandangan', KeyR: 'henti' }[e.code];
      if (tombol) bus.penumpang(tombol);
      if (e.code === 'KeyE' && !e.repeat && !L.paused) interact();
      else if (e.key === 'Escape' && !L.paused && !e.defaultPrevented && !s.locked) L.onRequestExit?.();
    };
    const onKeyUp = (e) => setKey(e.code, false);

    const onLockChange = () => {
      const locked = document.pointerLockElement === canvas;
      if (!locked && s.locked) s.unlockAt = performance.now();
      s.locked = locked;
      s.aimActive = locked;
      s.aimX = 0;
      s.aimY = 0;
      if (locked) {
        bus.lockFailed = false;
        canvas.style.cursor = '';
      } else {
        s.aimHit = false;
        const cross = latest.current.bus.hud.cross;
        if (cross) cross.dataset.aim = '0';
      }
      latest.current.onLockChange?.(locked);
    };
    // Kunci kursor ditolak (iframe, kebijakan browser, jendela tak fokus):
    // pindah ke mode seret — seret untuk menoleh, klik benda langsung.
    // Penolakan sesaat setelah Esc melepas kunci bukan tanda gagal.
    const onLockError = () => {
      if (bus.lockFailed || performance.now() - s.unlockAt < 1500) return;
      bus.lockFailed = true;
      latest.current.onLockFail?.();
    };
    const onMouseMove = (e) => {
      if (s.locked) {
        s.lookDX += e.movementX || 0;
        s.lookDY += e.movementY || 0;
        return;
      }
      const r = canvas.getBoundingClientRect();
      const m = s.mouse;
      m.inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      m.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      m.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    };
    const onPointerDown = (e) => {
      const L = latest.current;
      if (!e.isTrusted || e.button !== 0 || e.pointerType === 'touch' || s.locked) return;
      if (L.isMobile || L.phase !== 'on' || L.paused) return;
      s.drag = { x: e.clientX, y: e.clientY, moved: 0 };
    };
    const onPointerMove = (e) => {
      const d = s.drag;
      if (!d) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      d.moved += Math.abs(dx) + Math.abs(dy);
      // Seret = "pegang dunia": geser ke kanan, pandangan ikut ke kiri.
      // Kecepatan dari FOV: 1 px seret ≈ 1,6 px gerak dunia di layar.
      if (d.moved > 4) {
        const k = ((camera.fov * Math.PI) / 180 / Math.max(1, canvas.clientHeight)) * 1.6 / WALK.lookSpeed;
        s.lookDX -= dx * k;
        s.lookDY -= dy * k;
      }
    };
    const onPointerUp = () => {
      const d = s.drag;
      s.drag = null;
      if (!d) return;
      const dragged = d.moved > 4;
      // Mode seret: klik biasa jatuh ke benda di bawah kursor (R3F),
      // hanya klik penutup seretan yang ditelan.
      if (bus.lockFailed || bus.foto) {
        // Mode foto: klik di layar bukan menyapa, dan kursor tetap bebas.
        s.suppressClick = dragged || Boolean(bus.foto);
        return;
      }
      // Klik sesudah pointerup ini milik mode jalan, bukan benda di scene.
      s.suppressClick = true;
      if (!dragged && canvas.requestPointerLock && !latest.current.paused) {
        try {
          const p = canvas.requestPointerLock();
          if (p && typeof p.catch === 'function') p.catch(onLockError);
        } catch {
          onLockError();
        }
      }
    };
    const onClickCapture = (e) => {
      if (!e.isTrusted || !s.suppressClick) return;
      s.suppressClick = false;
      const root = canvas.parentNode && canvas.parentNode.parentNode;
      if (root && root.contains(e.target)) e.stopPropagation();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', resetKeys);
    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('pointerlockerror', onLockError);
    document.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('click', onClickCapture, true);

    if (import.meta.env.DEV) {
      window.__petaWalk = {
        s,
        bus,
        scene,
        get grid() {
          return s.grid;
        },
      };
      // Bakar ulang peta jalan warga: copy(await __bakeWargaNav()).
      window.__bakeWargaNav = () => import('../wargaNavBake.js').then((m) => m.bakeWargaNav(scene));
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', resetKeys);
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('pointerlockerror', onLockError);
      document.removeEventListener('mousemove', onMouseMove);
      canvas.style.cursor = '';
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('click', onClickCapture, true);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      get().setEvents({ compute: prevCompute, filter: prevFilter });
      raycaster.far = Infinity;
      bus.interactAt = null;
      bus.lompat = null;
      bus.jalan = null;
      bus.kereta = null;
      bus.pergi = null;
      bus.penumpang = null;
      turunTumpang();
      bus.panggil = null;
      bus.keretaTiba = null;
      bus.duduk = null;
      window.removeEventListener('arme:toleh', toleh);
      window.removeEventListener('arme:duduk', dudukHanabi);
      if (s.ride || tujuanLangsung()) {
        akhiriLangsung(get().clock.elapsedTime);
        Object.assign(KABIN, { naik: false, menuju: null });
        setPenumpang(null);
      }
      s.angkot?.T.selesai();
      const f = scene.fog;
      const o = latest.current.orbitFog;
      if (f && o) {
        f.near = o.near;
        f.far = o.far;
      }
      camera.rotation.order = 'XYZ';
      if (import.meta.env.DEV) {
        delete window.__petaWalk;
        delete window.__bakeWargaNav;
      }
    };
    // Sekali per mode jalan; nilai terbaru dibaca lewat `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------- keluar: terbang balik
  const { phase, paused, sceneKey } = props;
  useEffect(() => {
    if (phase !== 'exit') return;
    const s = st.current;
    const bus = latest.current.bus;
    if (s.ride) {
      s.ride = null;
      turunTumpang();
      Object.assign(KABIN, { naik: false, menuju: null });
      setPenumpang(null);
      bus.hud.ruas?.(null);
    }
    s.duduk = null;
    s.angkot?.T.selesai();
    s.angkot = null;
    if (bus.hud.gelap) bus.hud.gelap.style.opacity = 0;
    if (document.pointerLockElement === gl.domElement) document.exitPointerLock?.();
    const o = bus.orbitPose;
    const p1 = o ? o.p.clone() : ORBIT_DEFAULT_POS.clone();
    const q1 = o ? o.q.clone() : new THREE.Quaternion().setFromRotationMatrix(_m.lookAt(p1, ORBIT_TARGET, UP));
    s.t = 0;
    s.flight = {
      toWalk: false,
      ...flightPose(camera.position.clone(), camera.quaternion, p1, q1),
      fov0: camera.fov,
      fov1: o ? o.fov : orbitFovDefault(),
      dur: WALK.exitDuration,
      arc: 1.2,
    };
  }, [phase, camera, gl]);

  // Modal/kartu terbuka: lepas kursor, hentikan langkah.
  useEffect(() => {
    if (!paused) return;
    const s = st.current;
    if (document.pointerLockElement === gl.domElement) document.exitPointerLock?.();
    const k = s.keys;
    k.f = k.b = k.l = k.r = k.run = false;
    s.vx = 0;
    s.vz = 0;
  }, [paused, gl]);

  // Isi scene berubah (data siraman masuk, petak pulih): bangun ulang di
  // latar; grid lama tetap dipakai sampai yang baru siap.
  // Model Blender yang baru termuat juga mengubah isi scene.
  const bakedV = useSyncExternalStore(subscribeBaked, getBakedVersion);
  useEffect(() => {
    const s = st.current;
    const key = `${sceneKey}|${bakedV}`;
    if (s.builtKey === key && (s.gen || s.grid.ready)) return;
    s.builtKey = key;
    s.next = s.grid.ready ? createWalkGrid() : s.grid;
    s.gen = buildWalkGrid(s.next, scene, { stepHeight: WALK.stepHeight, headroom: WALK.headroom });
  }, [sceneKey, bakedV, scene]);

  // ---------------------------------------------------------------- frame
  /**
   * Bidikan: tengah layar saat kursor terkunci; di mode seret, benda di bawah
   * kursor (kursor tangan kalau bisa diklik).
   */
  const bidik = (s, bus, P, dt, active) => {
    s.aimT -= dt;
    if (s.aimT <= 0) {
      s.aimT = WALK.aimInterval;
      const dragMode = bus.lockFailed && !s.locked && !P.isMobile;
      let hint = null;
      let probe = false;
      if (active && s.locked) {
        probe = true;
        _ndc.set(0, 0);
      } else if (active && dragMode && s.mouse.inside && !s.drag) {
        probe = true;
        _ndc.set(s.mouse.x, s.mouse.y);
      }
      if (probe) {
        const inter = get().internal.interaction;
        raycaster.setFromCamera(_ndc, camera);
        raycaster.far = WALK.reach;
        const raw = raycaster.intersectObjects(inter, true);
        const hits = raw.length ? walkFilterHits(raw, scene, raycaster) : raw;
        for (let i = 0; i < hits.length && !hint; i++) {
          let o = hits[i].object;
          let tag = null;
          while (o) {
            if (!tag && o.userData && o.userData.walkHint) tag = o.userData.walkHint;
            const h = o.__r3f && o.__r3f.handlers;
            if (h && h.onClick) {
              hint = tag || 'Lihat';
              break;
            }
            o = o.parent;
          }
        }
      }
      s.aimHit = s.locked && Boolean(hint);
      if (dragMode) {
        const cur = s.drag ? 'grabbing' : hint ? 'pointer' : 'grab';
        if (gl.domElement.style.cursor !== cur) gl.domElement.style.cursor = cur;
      }
      const cross = bus.hud.cross;
      if (cross) {
        const want = hint ? '1' : '0';
        if (cross.dataset.aim !== want) cross.dataset.aim = want;
        const label = bus.hud.crossLabel;
        if (label && hint && label.textContent !== hint) label.textContent = hint;
      }
    }
  };

  useFrame((state, rawDt) => {
    const s = st.current;
    const P = latest.current;
    const bus = P.bus;
    const dt = Math.min(rawDt, 0.05);
    if (s.ride || s.duduk || s.flight) batalLompat(s.lompat);

    // 1. Peta tabrakan, dicicil.
    if (s.gen) {
      const until = performance.now() + (P.isMobile ? 4 : 5);
      let r;
      do {
        r = s.gen.next();
      } while (!r.done && performance.now() < until);
      if (r.done) {
        s.gen = null;
        s.grid = s.next;
        s.next = null;
        // Titik berdiri ternyata di dalam benda: geser ke tempat bebas.
        if (sampleSdf(s.grid, s.x, s.z) < WALK.radius) {
          const f = findFreeSpot(s.grid, s.x, s.z, WALK.radius, 4, canStand);
          s.x = f.x;
          s.z = f.z;
          if (s.flight && s.flight.toWalk) {
            s.flight.p1.x = f.x;
            s.flight.p1.z = f.z;
            s.flight.p1.y = islandGroundY(f.x, f.z) + WALK.eye;
          }
        }
        if (!s.readySent) {
          s.readySent = true;
          P.onReady?.();
        }
      }
    }

    // 2. Terbang masuk/keluar.
    const fog = state.scene.fog;
    const orbitFog = P.orbitFog;
    if (s.flight) {
      const F = s.flight;
      s.t = Math.min(1, s.t + dt / F.dur);
      const e = smoother(s.t);
      camera.position.lerpVectors(F.p0, F.p1, e);
      camera.position.y += Math.sin(Math.PI * e) * F.arc;
      if (s.t >= 1) camera.quaternion.copy(F.q1);
      else camera.quaternion.copy(poseQuat(F.yaw0 + F.dyaw * e, F.pitch0 + (F.pitch1 - F.pitch0) * e, _q));
      const fov = F.fov0 + (F.fov1 - F.fov0) * e;
      if (Math.abs(camera.fov - fov) > 0.001) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      s.fogW = F.toWalk ? e : 1 - e;
      if (fog && orbitFog) {
        fog.near = orbitFog.near + (WALK.fogNear - orbitFog.near) * s.fogW;
        fog.far = orbitFog.far + (WALK.fogFar - orbitFog.far) * s.fogW;
      }
      if (s.t >= 1) {
        s.flight = null;
        if (F.toWalk) {
          s.y = F.p1.y;
          P.onEntered?.();
        } else {
          P.onExited?.();
        }
      }
      return;
    }
    if (P.phase !== 'on') return;
    if (fog && orbitFog) {
      fog.near = WALK.fogNear;
      fog.far = WALK.fogFar;
    }

    // Adegan penutup cerita memegang kameranya sendiri (cerita/PenutupKota.jsx).
    if (kameraCerita.gerak?.(camera, dt, s, state, orbitFog)) {
      s.duduk = null;
      if (s.promptId) {
        s.promptId = null;
        P.onPrompt?.(null);
      }
      return;
    }
    const active = !P.paused;

    // 3. Menoleh.
    const look = bus.look;
    if (active) {
      s.yaw -= s.lookDX * WALK.lookSpeed + look.dx * WALK.touchLookSpeed;
      s.pitch -= s.lookDY * WALK.lookSpeed + look.dy * WALK.touchLookSpeed;
      s.pitch = clamp(s.pitch, -WALK.pitchLimit, WALK.pitchLimit);
    }
    const menoleh = Math.abs(s.lookDX) + Math.abs(s.lookDY) + Math.abs(look.dx) + Math.abs(look.dy) > 0;
    const fovT = walkFov(state.size) / (bus.foto?.zoom ?? 1);
    if (Math.abs(camera.fov - fovT) > 0.05) {
      camera.fov = damp(camera.fov, fovT, 6, dt);
      camera.updateProjectionMatrix();
    }
    s.lookDX = 0;
    s.lookDY = 0;
    look.dx = 0;
    look.dy = 0;

    // 3a. Kereta dipanggil penjaga: menoleh ke rel, lalu naik begitu pintunya terbuka.
    if (s.toleh) {
      s.toleh.t -= dt;
      const d = s.toleh.yaw - s.yaw;
      s.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 4);
      if (s.toleh.t <= 0 || menoleh) s.toleh = null;
    }
    if (!s.ride && tujuanLangsung()) {
      const el = state.clock.elapsedTime;
      const { tiba = -1 } = posisiKereta(el);
      if (s.tunggu) {
        if (tiba > 0.9) {
          // Melangkah masuk lewat pintu, baru gelap sebentar (tanpa gerak: langsung gelap).
          const pelan = !isMotionOff();
          s.ride = {
            fase: 'naik',
            t: pelan ? -LANGKAH_NAIK : 0,
            S: s.tunggu.S,
            ke: s.tunggu.ke,
            yaw: 0,
            sisi: 1,
            turun: null,
            dari: pelan ? { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch } : null,
          };
          window.dispatchEvent(new CustomEvent('stasiun:panggil', { detail: s.tunggu.S.id }));
          s.tunggu = null;
        }
      } else if (active && tiba > TUNGGU_BATAL) akhiriLangsung(el);
    }

    // 3b. Naik kereta: gelap → duduk → terang; turun dengan urutan yang sama.
    if (s.ride) {
      const R = s.ride;
      const el = state.clock.elapsedTime;
      R.t += dt;
      const gelap = bus.hud.gelap;
      if (R.fase === 'naik' && R.dari && R.t < GELAP) {
        if (gelap) gelap.style.opacity = clamp(R.t / GELAP, 0, 1);
        const e = smoother(clamp((R.t + LANGKAH_NAIK) / (LANGKAH_NAIK + GELAP), 0, 1));
        lewatPintu(el, sisiPeron(R.S), R.dari, _seat.set(0.12, 0.82, 0), e, camera.position);
        const ke = _ypr.setFromQuaternion(_car.quaternion, 'YXZ').y + (Math.PI / 2) * sisiPeron(R.S);
        const d = ke - R.dari.yaw;
        camera.quaternion.copy(poseQuat(R.dari.yaw + Math.atan2(Math.sin(d), Math.cos(d)) * smoother(clamp(e * 1.6, 0, 1)), R.dari.pitch * (1 - e), _q));
        if (s.promptId) {
          s.promptId = null;
          P.onPrompt?.(null);
        }
        return;
      }
      if (R.fase === 'naik' && R.t >= GELAP) {
        if (tujuanLangsung() !== R.S.id) panggilKereta(el, R.S.id);
        setPenumpang(R.S.id);
        placeOnRail(_car, posisiKereta(el).s, CAR_BOGIE, 1);
        // Bab yang belum pernah didatangi: sedikit lebih pelan, supaya kondektur sempat melubangi karcisnya.
        mulaiLangsung(el, R.ke, sudahLubang(R.ke) ? 0 : LAMA_KARCIS + (R.ke === 'senja' ? 1 : 4.4));
        // Duduk di sisi peron tujuan; jendela dan teman seperjalanan sama-sama terlihat.
        R.sisi = sisiPeron(STATIONS.find((q) => q.id === R.ke));
        R.yaw = _car.rotation.y;
        const cx = Math.cos(R.yaw) * R.sisi;
        const cz = -Math.sin(R.yaw) * R.sisi;
        s.yaw = Math.atan2(-cx, -cz) + SERONG * R.sisi;
        s.pitch = -0.04;
        s.vx = 0;
        s.vz = 0;
        R.fase = 'jalan';
        R.t = 0;
        // Kalimat jejak yang baru muncul di peron tidak ikut naik.
        tutupTeks();
      } else if (R.fase === 'turun' && R.t >= GELAP) {
        const S = STATIONS.find((q) => q.id === R.ke);
        const w = stationToWorld(S, 0, PERON.z);
        const f = findFreeSpot(s.grid, w.x, w.z, WALK.radius, 1.5, canStand);
        const y = islandGroundY(f.x, f.z) + WALK.eye;
        // Di tengah peron, membelakangi rel (di Bandung: lorong ke panggung tari).
        const to = stationToWorld(S, 0, -3);
        const yaw = Math.atan2(-(to.x - f.x), -(to.z - f.z));
        const e = R.kursi ? smoother(clamp((R.t - GELAP) / LANGKAH_TURUN, 0, 1)) : 1;
        if (e < 1) {
          // Bangkit dari kursi dan melangkah keluar lewat pintu.
          lewatPintu(el, R.sisi, { x: f.x, y, z: f.z }, _seat.set(KURSI.x, KURSI.y, KURSI.z), 1 - e, camera.position);
          const d = yaw - R.kursi.yaw;
          camera.quaternion.copy(poseQuat(R.kursi.yaw + Math.atan2(Math.sin(d), Math.cos(d)) * e, R.kursi.pitch * (1 - e), _q));
          bus.hud.ruas?.(null);
          return;
        }
        Object.assign(s, { x: f.x, y, z: f.z, yaw, pitch: 0 });
        akhiriLangsung(el, R.ke);
        setPenumpang(null);
        turunTumpang();
        s.ride = null;
        Object.assign(KABIN, { naik: false, menuju: null });
        if (!R.langsung) lubangi(R.ke); // perjalanan yang dilewati tetap tercatat
        bus.hud.ruas?.(null);
        s.terang = R.kursi ? 0 : GELAP;
        window.dispatchEvent(new CustomEvent('stasiun:panggil', { detail: S.id }));
      }
      // Pindah pandangan: layar berkedip gelap sebentar, kamera pindah di tengahnya.
      if (R.kedip) R.kedip.t += dt;
      if (R.foto) {
        R.foto.t += dt;
        if (R.foto.jadi) R.foto.usai += dt;
      }
      const kedip = R.kedip ? Math.max(0, 1 - Math.abs(R.kedip.t / KEDIP - 1)) : 0;
      if (gelap && !R.kursi) gelap.style.opacity = R.fase === 'jalan' ? Math.max(kedip, redupFoto(R.foto), 1 - R.t / GELAP) : Math.min(1, R.t / GELAP);
      if (R.fase !== 'naik' && !R.langsung && s.ride) {
        const k = jalanPenumpang(el, dt);
        placeOnRail(_car, k.s, CAR_BOGIE, 1);
        _car.updateMatrixWorld();
        // Pandangan ikut berbelok bersama gerbong.
        _ypr.setFromQuaternion(_car.quaternion, 'YXZ');
        const dy = _ypr.y - R.yaw;
        s.yaw += Math.atan2(Math.sin(dy), Math.cos(dy));
        R.yaw = _ypr.y;
        Object.assign(KABIN, { naik: R.fase === 'jalan', sisi: R.sisi });
        let V = PANDANGAN.find((q) => q.id === getTumpang().pandangan);
        if (R.kedip && R.kedip.t >= KEDIP && R.kedip.ke !== V) {
          V = R.kedip.ke;
          R.toleh = null;
          setTumpang({ pandangan: V.id });
          s.yaw = R.yaw + (V.yaw ?? (R.sisi > 0 ? -Math.PI / 2 : Math.PI / 2) + (V.x ? 0 : SERONG * R.sisi));
          s.pitch = V.pitch ?? -0.04;
        }
        if (R.kedip?.t >= KEDIP * 2) R.kedip = null;
        const diKursi = V.id === 'kursi';
        // Kondektur datang: pandangan menoleh pelan, dan kembali setelahnya. Digerakkan pengunjung = batal.
        if (diKursi && KABIN.toleh && !R.toleh) R.toleh = { yaw: s.yaw, pitch: s.pitch, kini: s.yaw, kiniP: s.pitch, usai: 0 };
        if (R.toleh) {
          const o = R.toleh;
          if (KABIN.toleh) o.usai = 0;
          else o.usai += dt;
          if (Math.abs(s.yaw - o.kini) > 0.004 + Math.abs(dy) * 1.5 || Math.abs(s.pitch - o.kiniP) > 0.004) o.batal = true;
          if (!o.batal && o.usai < 1.6) {
            const [tx, tz] = KABIN.toleh ?? [0, 0];
            const lokal = Math.atan2(-(tx - KURSI.x * R.sisi), -(tz - KURSI.z));
            // Tidak memutar badan sepenuhnya: ia tampak di sisi layar, jendelanya tetap terlihat.
            const ke = KABIN.toleh ? R.yaw + lokal : R.pandang;
            s.yaw += Math.atan2(Math.sin(ke - s.yaw), Math.cos(ke - s.yaw)) * (1 - Math.exp(-2.6 * dt));
            s.pitch += ((KABIN.toleh ? 0.2 : -0.04) - s.pitch) * (1 - Math.exp(-2.6 * dt));
          }
          o.kini = s.yaw;
          o.kiniP = s.pitch;
          if (!KABIN.toleh && o.usai >= 1.6) R.toleh = null;
        }
        R.pandang = R.yaw + (R.sisi > 0 ? -Math.PI / 2 : Math.PI / 2) + SERONG * R.sisi;
        R.turun = R.fase === 'jalan' ? k.turun : null;
        // Sampai di tujuan: nama stasiunnya tampil sebentar, lalu turun sendiri.
        if (R.fase === 'jalan' && R.ke && k.at === R.ke && k.tiba > JEDA_TIBA && (!R.foto || R.foto.usai > 0.9)) Object.assign(R, { fase: 'turun', t: 0, kursi: isMotionOff() || !diKursi ? null : { yaw: s.yaw, pitch: s.pitch } });
        // Kalimat Eli dan nama stasiun di layar (PetaWalkHud), hanya saat berganti.
        const ruas = k.dir === 0 ? `@${k.at}` : `${k.dari}>${k.ke}`;
        if (ruas !== R.ruas) {
          R.ruas = ruas;
          bus.hud.ruas?.({ ruas, dur: k.dur ?? 0, rute: ruteLangsung() });
        }
        bus.hud.jalur?.style.setProperty('--s', k.s.toFixed(2));
        setTumpang({ duduk: active && R.fase === 'jalan', jalan: Boolean(R.ke) && k.dir !== 0 });
        const henti = clamp(Math.abs(k.s - (R.s ?? k.s)) / Math.max(dt, 1e-3), 0, 1);
        R.s = k.s;
        const goyang = k.dir === 0 ? 0 : 0.0035 * Math.sin(el * 7.1) * Math.sin(el * 2.3);
        _car.localToWorld(_seat.set((V.x ?? KURSI.x) * R.sisi, (V.y ?? KURSI.y) + goyang * henti, V.z ?? KURSI.z));
        camera.position.copy(_seat);
        camera.quaternion.copy(poseQuat(s.yaw, s.pitch, _q));
        if (active && R.fase === 'jalan' && R.ke && k.at === R.ke && k.tiba > FOTO_TIBA && !R.foto && !R.kedip && !bus.foto && bus.jepretRel && punyaBuku()) R.foto = { t: 0, usai: 0 };
        juruFoto(R, camera, get().size, bus);
        s.x = _seat.x;
        s.z = _seat.z;
        s.y = _seat.y;
        const id = active && R.fase === 'jalan' && (R.turun || (R.ke && k.dir !== 0)) ? 'kereta-turun' : null;
        if (id !== s.promptId) {
          s.promptId = id;
          P.onPrompt?.(id);
        }
        // Penumpang bisa disapa dengan klik; E tetap untuk turun.
        bidik(s, bus, P, dt, active && R.fase === 'jalan');
        s.aimHit = false;
        return;
      }
    } else if (s.terang > 0) {
      s.terang -= dt;
      if (bus.hud.gelap) bus.hud.gelap.style.opacity = Math.max(0, s.terang / GELAP);
    }

    // 3b2. Naik angkot: gelap sebentar, duduk di samping sopir, turun setelah angkotnya berhenti.
    if (s.angkot) {
      const R = s.angkot;
      const { T } = R;
      const t = state.clock.elapsedTime;
      const kk = s.keys;
      R.t += dt;
      T.langkah(t, camera, dt);
      if (R.fase === 'naik' && R.t >= GELAP) {
        T.masuk();
        Object.assign(R, { fase: 'jalan', t: 0, yaw: T.pose(t).yaw });
        s.yaw = R.yaw;
        s.pitch = 0;
        s.vx = 0;
        s.vz = 0;
      } else if (R.fase === 'jalan') {
        if (T.tiba?.() || (!T.cepat && active && R.t > 1 && (kk.f || kk.b || kk.l || kk.r || Math.hypot(bus.joy.x, bus.joy.y) > 0.3))) R.minta = true;
        if (R.minta) T.minta();
        if (R.minta && T.berhenti()) Object.assign(R, { fase: 'turun', t: 0 });
      }
      const gelap = bus.hud.gelap;
      if (gelap) gelap.style.opacity = R.fase === 'jalan' ? Math.max(0, 1 - R.t / GELAP) : Math.min(1, R.t / GELAP);
      if (R.fase === 'turun' && R.t >= GELAP) {
        const w = T.turun();
        const f = findFreeSpot(s.grid, w.x, w.z, WALK.radius, 1.5, canStand);
        Object.assign(s, { x: f.x, z: f.z, y: islandGroundY(f.x, f.z) + WALK.eye, yaw: w.yaw, pitch: 0, angkot: null, terang: GELAP });
        T.selesai();
      } else {
        if (R.fase !== 'naik') {
          const p = T.pose(t);
          s.yaw += Math.atan2(Math.sin(p.yaw - R.yaw), Math.cos(p.yaw - R.yaw));
          R.yaw = p.yaw;
          camera.position.set(p.x, p.y, p.z);
          Object.assign(s, { x: p.x, z: p.z, y: p.y });
        }
        camera.quaternion.copy(poseQuat(s.yaw, s.pitch, _q));
        if (bus.pose) Object.assign(bus.pose, { x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch });
        const id = active && R.fase === 'jalan' && !R.minta ? (T.cepat ? 'duduk-sampai' : 'duduk-turun') : null;
        if (id !== s.promptId) {
          s.promptId = id;
          P.onPrompt?.(id);
        }
        s.aimHit = false;
        if (bus.hud.cross && bus.hud.cross.dataset.aim !== '0') bus.hud.cross.dataset.aim = '0';
        return;
      }
    }

    // 3c. Duduk di bangku: turun pelan, lalu pandangan hanyut sendiri sampai disentuh.
    if (s.duduk) {
      const D = s.duduk;
      const { b } = D;
      const kk = s.keys;
      if (active && D.k >= 1 && (kk.f || kk.b || kk.l || kk.r || Math.hypot(bus.joy.x, bus.joy.y) > 0.3)) D.bangun = true;
      // Menara: gelap sejenak, lalu sudah di atas (dan sebaliknya).
      const dulu = D.k;
      if (b.tangga && D.bangun && D.k >= 1) setLangit({ padam: true });
      D.k = clamp(D.k + (D.bangun ? -dt : dt) / (b.tangga ? 2.2 : 0.9), 0, 1);
      D.t += dt;
      const e = b.tangga ? Number(D.k > 0.5) : smoother(D.k);
      const mauYaw = Math.atan2(-b.ux, -b.uz);
      const beda = (a) => Math.atan2(Math.sin(a - s.yaw), Math.cos(a - s.yaw));
      D.diam = menoleh || bus.foto || !active ? 0 : D.diam + dt;
      if (b.tangga && dulu > 0.5 !== D.k > 0.5) {
        s.yaw = D.bangun ? mauYaw + Math.PI : mauYaw;
        s.pitch = D.bangun ? 0 : (b.pitch ?? -0.06);
        setLangit({ padam: false });
      } else if (b.tangga && D.k < 1) {
        // pandangan menunggu di balik layar gelap
      } else if (D.k < 1 && !D.bangun) {
        s.yaw += beda(mauYaw) * Math.min(1, dt * 5);
        s.pitch = damp(s.pitch, 0, 5, dt);
      } else if (D.diam > 3 && !D.bangun && !isMotionOff()) {
        const w = Math.min(1, (D.diam - 3) / 4) * dt * 0.3;
        if (!b.hanabi) s.yaw += beda(mauYaw + (b.tangga ? 0.16 : 0.6) * Math.sin(D.t * 0.11)) * w;
        if (!b.hanabi) s.pitch += (0.02 + 0.05 * Math.sin(D.t * 0.17) - s.pitch) * w;
      }
      s.vx = 0;
      s.vz = 0;
      const napas = isMotionOff() ? 0 : 0.003 * Math.sin(D.t * 1.5);
      camera.position.set(D.x0 + (b.x - D.x0) * e, D.y0 + ((b.y ?? islandGroundY(b.x, b.z) + 0.55) + napas - D.y0) * e, D.z0 + (b.z - D.z0) * e);
      camera.quaternion.copy(poseQuat(s.yaw, s.pitch, _q));
      if (bus.pose) Object.assign(bus.pose, { x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch });
      const id = active && !D.bangun && D.k >= 1 ? 'duduk-berdiri' : null;
      if (id !== s.promptId) {
        s.promptId = id;
        P.onPrompt?.(id);
      }
      s.aimHit = false;
      if (bus.hud.cross && bus.hud.cross.dataset.aim !== '0') bus.hud.cross.dataset.aim = '0';
      if (D.bangun && D.k <= 0) s.duduk = null;
      return;
    }

    // 4. Melangkah.
    let ix = 0;
    let iz = 0;
    let speed = 0;
    if (active && s.grid.ready && !s.ride) {
      const k = s.keys;
      iz = (k.f ? 1 : 0) - (k.b ? 1 : 0);
      ix = (k.r ? 1 : 0) - (k.l ? 1 : 0);
      const km = Math.hypot(ix, iz);
      if (km > 0) {
        ix /= km;
        iz /= km;
        speed = k.run ? WALK.runSpeed : WALK.walkSpeed;
      } else {
        const j = bus.joy;
        const jm = Math.hypot(j.x, j.y);
        if (jm > 0.12) {
          ix = j.x / jm;
          iz = j.y / jm;
          speed = jm > 0.92 ? WALK.runSpeed : WALK.walkSpeed * Math.min(1, jm / 0.85);
        }
      }
    }
    const fx = -Math.sin(s.yaw);
    const fz = -Math.cos(s.yaw);
    const rx = Math.cos(s.yaw);
    const rz = -Math.sin(s.yaw);
    s.vx = damp(s.vx, (fx * iz + rx * ix) * speed, WALK.accel, dt);
    s.vz = damp(s.vz, (fz * iz + rz * ix) * speed, WALK.accel, dt);
    if (Math.abs(s.vx) + Math.abs(s.vz) > 1e-4) {
      moveInGrid(s.grid, s.x, s.z, s.vx * dt, s.vz * dt, WALK.radius, _out);
      let nx = _out.x;
      let nz = _out.z;
      // Garis air, tepi jembatan dan dermaga: meluncur di sepanjang tepinya.
      if (!canStand(nx, nz) && !canStand(s.x, s.z)) {
        // Terlanjur di air: hanya boleh melangkah ke tanah yang lebih tinggi.
        if (islandGroundY(nx, nz) <= islandGroundY(s.x, s.z)) {
          nx = s.x;
          nz = s.z;
        }
      } else if (!canStand(nx, nz)) {
        const mx = nx - s.x;
        const mz = nz - s.z;
        nx = s.x;
        nz = s.z;
        for (const a of [0.5, -0.5, 1, -1, 1.4, -1.4]) {
          const c = Math.cos(a) * Math.cos(a);
          const e = Math.sin(a) * Math.cos(a);
          const tx = s.x + mx * c - mz * e;
          const tz = s.z + mx * e + mz * c;
          if (!canStand(tx, tz)) continue;
          nx = tx;
          nz = tz;
          break;
        }
      }
      s.bobPhase += (Math.hypot(nx - s.x, nz - s.z) / WALK.stepLength) * Math.PI;
      s.x = nx;
      s.z = nz;
    }
    // Warga dan kucing bisa berjalan ke arahmu walau kamu diam.
    if (s.grid.ready && s.grid.actors.length) {
      avoidActors(s.grid, s.x, s.z, WALK.radius, _out);
      s.x = _out.x;
      s.z = _out.z;
    }

    // 5. Tanah, ayunan langkah, kamera.
    // Tanah pulau yang sedang dimuat ulang belum ada: tunggu di tempat, jangan jatuh ke dasar laut.
    let targetY = islandGroundY(s.x, s.z) + WALK.eye;
    if (targetY < s.y - 1.2 && !canStand(s.x, s.z)) targetY = s.y;
    s.y = damp(s.y, targetY, targetY < s.y ? 10 : 7, dt);
    const spd = Math.hypot(s.vx, s.vz);
    s.bobAmp = damp(s.bobAmp, Math.min(1, spd / WALK.walkSpeed) * WALK.bob, 8, dt);
    const naik = majuLompat(s.lompat, dt, isMotionOff());
    const bobY = diUdara(s.lompat) ? 0 : Math.abs(Math.sin(s.bobPhase)) * s.bobAmp;
    const sway = Math.sin(s.bobPhase) * s.bobAmp * 0.5;
    camera.position.set(s.x + rx * sway, s.y + bobY + naik, s.z + rz * sway);
    camera.quaternion.copy(poseQuat(s.yaw, s.pitch, _q));
    if (!bus.pose) bus.pose = { x: 0, z: 0, yaw: 0, pitch: 0 };
    bus.pose.x = s.x;
    bus.pose.z = s.z;
    bus.pose.yaw = s.yaw;
    bus.pose.pitch = s.pitch;

    // 6. Ajakan tempat terdekat (React hanya diberi tahu saat berubah).
    const id = active && s.grid.ready ? nearestLandmark(s.x, s.z, fx, fz) : null;
    if (id !== s.promptId) {
      s.promptId = id;
      P.onPrompt?.(id);
    }

    bidik(s, bus, P, dt, active);
  });

  return null;
}
