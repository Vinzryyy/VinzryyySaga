/**
 * Warga empat pulau bab (daftar dan kalimatnya di daftarWargaPulau.js).
 * Sosok figureKit yang sama dengan warga kota dan Pulau Bandung; tiap orang
 * punya tempat atau jalur setapak yang tetap, dan hanya digambar selama
 * kamera dekat pulaunya (`close` dari TamanPulau).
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
  poseClap,
  poseElder,
  poseHandsBehind,
  poseHang,
  poseLook,
  poseNod,
  posePenlight,
  poseRead,
  poseReset,
  poseSprinkle,
  poseStretch,
  poseSweep,
  poseTalk,
  poseWalk,
  poseWave,
  reachArm,
} from '../../kit/figureMotion';
import { selingan, selinganBaru } from '../../kit/figureSelingan';
import { poseDuduk } from '../../kit/figureDuduk';
import { gerakPenuh, irama, iramaBaru } from '../../kit/irama';
import { Gelembung } from '../../kit/WargaBicara';
import { PAYUNG_MAT, payungGeo } from '../../kit/payung';
import { hujan } from '../cuaca';
import { townHour, useTownHour } from '../dayClock';
import { PetaWalkContext } from '../walk/context';
import { diam } from '../walk/suaraWarga';
import { adaPada } from './daftarWarga';
import { PENJAGA_STASIUN, ANTRE_DEBUT, MURID_CERMIN, PETEDUH, PEJALAN_PULAU, PENARI_MIMPI, PENONTON_SOROT, WARGA_PULAU, kataKini } from './daftarWargaPulau';
import { aba, getTunas, malamDebut, poseAba, subscribeTunas } from './jejakTunas';
import { adaPenonton, getSorot, malamSorot, subscribeSorot } from './jejakSorot';
import { getLangit, lewatLangit, subscribeLangit } from './jejakLangit';
import { getMimpi, lewatMimpi, senjaMimpi, subscribeMimpi } from './jejakMimpi';
import { getSenja, lewatSenja, subscribeSenja } from './jejakSenja';
import { MURID_MIMPI, tujuanMurid } from './muridMimpi';
import { abaCermin } from './tunasSibuk';
import { linimasaGroundY } from './layout';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const SAPA = { walkHint: 'Sapa', walkActor: 0.17 };
const noRay = () => null;
const TUTUP = 7; // detik gelembung tanpa disentuh
const LANGKAH = 0.4;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dekati = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const halus = (x) => {
  const v = Math.min(1, Math.max(0, x));
  return v * v * (3 - 2 * v);
};
const _v = new THREE.Vector3();
const _t = new THREE.Vector3();
const _p = new THREE.Vector3();

/** Hanya satu orang yang bicara pada satu waktu. */
let tutupLain = null;
/** Letak pejalan sekarang, supaya mereka tidak saling menembus. */
const JALAN = new Map();

function to(bone, axis, v, k) {
  bone.rotation[axis] += (v - bone.rotation[axis]) * k;
  // Lengan yang tadinya dipecahkan IK (duduk) diluruskan dulu putarannya.
  if (axis === 'x') bone.rotation.y *= 1 - k;
}

/** Lutut melentur serempak; telapak tetap di tanah. */
function lentur(f, l) {
  const b = f.bones;
  b[B.thighL].rotation.x -= l;
  b[B.thighR].rotation.x -= l;
  b[B.shinL].rotation.x += l * 2;
  b[B.shinR].rotation.x += l * 2;
  b[B.footL].rotation.x -= l;
  b[B.footR].rotation.x -= l;
  b[B.hips].position.y -= f.m.legLen * (1 - Math.cos(l));
}

// ------------------------------------------------------------ gaya

/** Latihan bersama pengunjung (jejakTunas.js): pose per ubin, lalu melompat saat babak selesai. */
function tiruUbin(f, k, T, i, A = aba) {
  const b = f.bones;
  const lewat = performance.now() - A.girang - i * 70;
  const girang = lewat > 0 && lewat < 2400 ? Math.min(1, lewat / 150, (2400 - lewat) / 300) : 0;
  const p = girang ? null : poseAba(i, undefined, A);
  const m = p ? p.k : 0;
  const L = p?.kiri ? m : 0;
  const R = p && !p.kiri ? m : 0;
  const atas = p?.atas ? 1 : 0;
  const s = R - L;
  to(b[B.armR], 'x', -0.35 - 2.3 * R * atas - 2.4 * girang, k);
  to(b[B.armL], 'x', -0.35 - 2.3 * L * atas - 2.4 * girang, k);
  to(b[B.armR], 'z', -0.2 - (atas ? 0.25 : 1.3) * R - 0.3 * girang, k);
  to(b[B.armL], 'z', 0.2 + (atas ? 0.25 : 1.3) * L + 0.3 * girang, k);
  to(b[B.foreR], 'x', -1.05 + 0.95 * R + 0.8 * girang, k);
  to(b[B.foreL], 'x', -1.05 + 0.95 * L + 0.8 * girang, k);
  b[B.hips].rotation.z += 0.12 * s * k;
  b[B.spine].rotation.z -= 0.2 * s * k;
  b[B.spine].rotation.y -= 0.25 * s * k;
  b[B.head].rotation.y -= 0.3 * s * k;
  b[B.head].rotation.x -= 0.18 * m * atas * k;
  const udara = girang * Math.abs(Math.sin(lewat * 0.0075));
  lentur(f, (0.06 + 0.12 * m + 0.05 * Math.abs(Math.sin(T * 5.07)) + 0.2 * girang * (1 - udara)) * k);
  return 0.1 * udara * k;
}

/**
 * Tiap gaya menulis lapisan lengan dan badan; k = 0 saat sedang disapa.
 * t = waktu orang itu, T = waktu bersama (untuk yang seregu), i = urutan di
 * regunya. Kembalian: tinggi lompatan (satuan sosok).
 */
const GAYA = {
  /** Murid Mimpi menirukan contoh pengunjung (jejakMimpi.js). */
  tiru: (f, t, k, T, i) => tiruUbin(f, k, T, i),
  /** Latihan di depan cermin Aula Belajar (tunasSibuk.js). */
  cermin: (f, t, k, T, i) => tiruUbin(f, k, T, i, abaCermin),
  gugup(f, t, k) {
    // Tangan saling menggenggam di depan, menunduk, berganti tumpuan.
    const b = f.bones;
    const g = Math.sin(t * 1.1);
    to(b[B.armL], 'x', -0.5, k);
    to(b[B.armR], 'x', -0.5, k);
    to(b[B.armL], 'z', -0.12, k);
    to(b[B.armR], 'z', 0.12, k);
    to(b[B.foreL], 'x', -0.95 - 0.05 * Math.sin(t * 6), k);
    to(b[B.foreR], 'x', -0.95 + 0.05 * Math.sin(t * 6), k);
    b[B.head].rotation.x += 0.24 * k;
    b[B.hips].rotation.z += 0.05 * g * k;
    b[B.spine].rotation.z -= 0.07 * g * k;
    lentur(f, 0.05 * k);
    return 0;
  },
  latihan(f, t, k, T, i) {
    if (getTunas().fase !== 'diam' || performance.now() - aba.at < 700 || performance.now() - aba.girang < 2600) return tiruUbin(f, k, T, i);
    // Delapan hitungan: buka kanan, buka kiri, dua tangan naik, turun.
    // Murid sedikit tertinggal dari pelatih, masing-masing beda sedikit.
    const b = f.bones;
    const u = ((T - i * 0.11) * 0.42) % 1;
    const kanan = Math.sin(Math.PI * halus(u / 0.27)) ** 2;
    const kiri = Math.sin(Math.PI * halus((u - 0.25) / 0.27)) ** 2;
    const naik = halus((u - 0.5) / 0.14) * halus((0.96 - u) / 0.2);
    const ketuk = 0.5 - 0.5 * Math.cos(u * Math.PI * 16);
    to(b[B.armR], 'z', -0.2 - 1.25 * kanan - 0.5 * naik, k);
    to(b[B.armL], 'z', 0.2 + 1.25 * kiri + 0.5 * naik, k);
    to(b[B.armR], 'x', -0.25 - 2.1 * naik, k);
    to(b[B.armL], 'x', -0.25 - 2.1 * naik, k);
    to(b[B.foreR], 'x', -0.95 + 0.8 * kanan + 0.55 * naik, k);
    to(b[B.foreL], 'x', -0.95 + 0.8 * kiri + 0.55 * naik, k);
    const s = kanan - kiri;
    b[B.hips].rotation.z += 0.1 * s * k;
    b[B.hips].position.x -= 0.022 * s * k;
    b[B.spine].rotation.z -= 0.17 * s * k;
    b[B.spine].rotation.y -= 0.22 * s * k;
    b[B.head].rotation.y -= 0.25 * s * k;
    b[B.head].rotation.x -= 0.16 * naik * k;
    b[B.thighL].rotation.z -= 0.1 * s * k;
    b[B.thighR].rotation.z -= 0.1 * s * k;
    lentur(f, (0.05 + 0.13 * ketuk) * k);
    return 0;
  },
  kain(f, t, k, T, i) {
    // Meniru selendang: lengan mengalun bergantian, badan ikut berayun.
    const b = f.bones;
    const a = T * 1.35 - i * 0.7;
    const s = Math.sin(a);
    const c = Math.cos(a);
    to(b[B.armL], 'z', 1.2 + 0.45 * s, k);
    to(b[B.armR], 'z', -1.2 + 0.45 * s, k);
    to(b[B.armL], 'x', -0.4 - 0.3 * c, k);
    to(b[B.armR], 'x', -0.4 + 0.3 * c, k);
    to(b[B.foreL], 'x', -0.5 + 0.4 * Math.sin(a - 0.6), k);
    to(b[B.foreR], 'x', -0.5 - 0.4 * Math.sin(a - 0.6), k);
    to(b[B.handL], 'z', 0.6 * Math.cos(a - 1.1), k);
    to(b[B.handR], 'z', 0.6 * Math.cos(a - 1.1), k);
    b[B.hips].rotation.z += 0.09 * s * k;
    b[B.spine].rotation.z -= 0.14 * s * k;
    b[B.spine].rotation.y += 0.22 * c * k;
    b[B.head].rotation.z += 0.12 * s * k;
    lentur(f, (0.14 - 0.08 * Math.cos(a * 2)) * k);
    return 0;
  },
  sorak(f, t, k, T, i) {
    // Tongkat cahaya diayun bersama; lutut memantul mengikuti ketukan.
    posePenlight(f, T * 0.82 - i * 0.05, k);
    to(f.bones[B.armL], 'x', -0.3, k);
    to(f.bones[B.foreL], 'x', -1.3, k);
    lentur(f, (0.07 - 0.06 * Math.cos(T * 0.82 * Math.PI * 2)) * k);
    return 0;
  },
  lompat(f, t, k, T) {
    // Berjinjit dan melompat kecil: tekuk, lepas, mendarat empuk.
    const u = (T * 0.82) % 4;
    const di = u < 2 ? u % 1 : 1;
    const udara = di > 0.3 && di < 0.8 ? Math.sin(((di - 0.3) / 0.5) * Math.PI) : 0;
    const tekuk = di < 0.3 ? Math.sin((di / 0.3) * Math.PI) : di > 0.8 && di < 1 ? 0.8 * Math.sin(((di - 0.8) / 0.2) * Math.PI) : 0;
    posePenlight(f, T * 0.82, k, { lift: 0.35 * udara });
    to(f.bones[B.armL], 'x', -0.5 - 1.5 * udara, k);
    to(f.bones[B.armL], 'z', 0.3, k);
    lentur(f, (0.05 + 0.4 * tekuk) * k);
    return 0.1 * udara * k;
  },
  tepuk(f, t, k, T) {
    // Dua tepuk, lalu jeda; ditulis poseClap, jedanya tangan bertaut.
    poseClap(f, T, 1.64, k);
    lentur(f, (0.04 - 0.03 * Math.cos(T * 1.64 * Math.PI)) * k);
    return 0;
  },
  irama(f, t, k) {
    // Kepala mengangguk ikut lagu, ujung kaki mengetuk, jari di headphone.
    const b = f.bones;
    const p = t * 1.75 * Math.PI * 2;
    const ketuk = 0.5 - 0.5 * Math.cos(p);
    b[B.head].rotation.x += (0.03 + 0.13 * ketuk) * k;
    b[B.head].rotation.z += 0.08 * Math.sin(p / 4) * k;
    b[B.hips].rotation.z += 0.05 * Math.sin(p / 4) * k;
    b[B.spine].rotation.z -= 0.07 * Math.sin(p / 4) * k;
    b[B.footR].rotation.x -= 0.32 * ketuk * k;
    const pegang = halus(Math.sin(t * 0.31) * 2.4 - 0.7) * k;
    const m = f.m;
    reachArm(f, false, _t.set(-m.hs * 1.28, m.headY - m.hs * 0.1, m.hs * 0.12), _p.set(-1, -0.6, 0.2), pegang, m.hs * 0.2);
    return 0;
  },
  foto(f, t, k) {
    // Dua tangan memegang kamera di dada; sesekali membidik.
    const m = f.m;
    const y = m.shoulderY + (m.waistY - m.shoulderY) * 0.6;
    const z = m.sw * 0.84 + 0.045;
    for (const kiri of [true, false]) {
      const sx = kiri ? 1 : -1;
      reachArm(f, kiri, _t.set(sx * 0.052, y - 0.006, z), _p.set(sx, -0.8, -0.2), k, m.hs * 0.2);
    }
    const bidik = halus(Math.sin(t * 0.5) * 2 - 0.2) * k;
    f.bones[B.head].rotation.x += 0.36 * bidik;
    f.bones[B.spine].rotation.x += 0.07 * bidik;
    lentur(f, 0.12 * bidik);
    return 0;
  },
  panggil(f, t, k) {
    // Mempersilakan: tangan kanan terulur mengajak, lalu kembali istirahat.
    const u = (t % 7.5) / 7.5;
    const on = halus(u / 0.1) * halus((0.46 - u) / 0.12) * k;
    const b = f.bones;
    to(b[B.armR], 'x', -0.95, on);
    to(b[B.armR], 'z', -0.55 - 0.12 * Math.sin(t * 2.2), on);
    to(b[B.foreR], 'x', -0.65 - 0.3 * Math.sin(t * 2.2), on);
    b[B.spine].rotation.x += 0.1 * on;
    b[B.head].rotation.x += 0.06 * on;
    b[B.head].rotation.z -= 0.08 * on;
    return 0;
  },
  ngobrol(f, t, k, T, i) {
    // Bergiliran: yang bercerita menggerakkan tangan dan mulut, yang
    // mendengar mengangguk.
    const b = f.bones;
    const giliran = Math.sin(T * 0.62 + i * Math.PI);
    const c = halus(giliran * 2.2 + 0.5);
    to(b[B.armR], 'x', -0.72 - 0.16 * Math.sin(t * 2.1), k * c);
    to(b[B.armR], 'z', -0.32 - 0.12 * Math.sin(t * 1.6), k * c);
    to(b[B.foreR], 'x', -1.2 + 0.28 * Math.sin(t * 2.5), k * c);
    const dua = c * halus(Math.sin(t * 0.8) * 2);
    to(b[B.armL], 'x', -0.66 + 0.14 * Math.sin(t * 2.1 + 1), k * dua);
    to(b[B.armL], 'z', 0.1, k * dua);
    to(b[B.foreL], 'x', -1.15 + 0.22 * Math.sin(t * 2.5 + 0.8), k * dua);
    poseTalk(f, t, k * c * 0.85);
    b[B.head].rotation.x += 0.08 * halus(Math.sin(t * 2.3)) * (1 - c) * k;
    b[B.head].rotation.z += 0.07 * Math.sin(t * 0.7 + i * 2) * k;
    return 0;
  },
  langit(f, t, k) {
    // Rebah memandang awan: kepala pelan-pelan mengikuti yang lewat.
    f.bones[B.head].rotation.y += 0.22 * Math.sin(t * 0.23) * k;
    return 0;
  },
  dongak(f, t, k) {
    // Bersandar ke dua tangan di belakang, menatap langit.
    const b = f.bones;
    const m = f.m;
    b[B.spine].rotation.x -= 0.3 * k;
    b[B.head].rotation.x -= (0.26 + 0.05 * Math.sin(t * 0.4)) * k;
    b[B.head].rotation.y += 0.25 * Math.sin(t * 0.23) * k;
    for (const kiri of [true, false]) {
      const sx = kiri ? 1 : -1;
      reachArm(f, kiri, _t.set(sx * (m.sw + 0.035), 0.03, -0.17), _p.set(sx, 0.2, -1), k, 0);
    }
    return 0;
  },
  regang(f, t, k) {
    // Tangan naik, condong ke kiri dan kanan, turun, ulang.
    const u = (t % 9) / 9;
    const on = halus(u / 0.14) * halus((0.82 - u) / 0.14) * k;
    poseStretch(f, t, on);
    const s = Math.sin(((u - 0.12) / 0.6) * Math.PI * 2) * on;
    f.bones[B.spine].rotation.z += 0.28 * s;
    f.bones[B.hips].rotation.z -= 0.06 * s;
    return 0;
  },
  baca(f, t, k) {
    poseRead(f, t, k);
    return 0;
  },
  jaga(f, t, k) {
    poseHandsBehind(f, k);
    return 0;
  },
  sapu(f, t, k) {
    poseSweep(f, t, k);
    return 0;
  },
  siram(f, t, k) {
    poseSprinkle(f, t, k);
    poseHang(f, true, 1);
    return 0;
  },
};
// Tangannya penuh: menyapa dengan anggukan, pekerjaannya jalan terus.
const SIBUK = new Set(['baca', 'sapu', 'siram', 'foto', 'dongak']);
// Tangan kanannya bebas untuk payung.
const BERPAYUNG = new Set([undefined, 'jaga', 'panggil', 'irama', 'tepuk', 'regang', 'ngobrol']);

const BAYANG_GEO = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
const BAYANG_MAT = new THREE.MeshBasicMaterial({ color: '#1c1f2a', transparent: true, opacity: 0.26, depthWrite: false });
const HIT_GEO = new THREE.SphereGeometry(0.42, 8, 6);
const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

function Orang({ def, material, seed, urut, debut, kini }) {
  // Di malam debut sebagian warga punya kalimat lain.
  const kata = debut && def.kataDebut ? def.kataDebut : kini;
  const walking = useContext(PetaWalkContext);
  const g = useRef(null);
  const payung = useRef(null);
  const fig = useMemo(() => createFigure(def.spec, material), [def, material]);
  useEffect(() => () => disposeFigure(fig), [fig]);
  const [bicara, setBicara] = useState(-1);
  const [hover, setHover] = useState(false);
  const rute = def.rute;
  const [mulai] = useState(() => {
    const i = rute ? Math.floor(seed * rute.length) : 0;
    const [x, z] = rute ? rute[i] : def.di;
    return { i, x, z };
  });
  const st = useRef(null);
  if (st.current === null) {
    st.current = {
      x: mulai.x,
      z: mulai.z,
      y: null,
      yaw: rute ? 0 : Math.atan2(def.hadap[0] - mulai.x, def.hadap[1] - mulai.z),
      i: mulai.i,
      arah: mulai.i === (rute?.length ?? 0) - 1 ? -1 : 1,
      tunggu: 0.5 + seed * 3,
      laju: 0,
      fase: 0,
      jalan: 0,
      kerja: 1,
      sapa: 0,
      teduh: 0,
      sela: selinganBaru(seed * 6),
      lambai: 0,
      lirik: 0,
      dongak: 0,
      ucap: 0,
      sudahSapa: -99,
      diam: 0,
      mulaiBicara: 0,
    };
  }

  useEffect(() => {
    if (bicara < 0) return undefined;
    diam(); // suara warga lain berhenti
    st.current.mulaiBicara = performance.now();
    const tutup = () => setBicara(-1);
    tutupLain = tutup;
    const id = setTimeout(tutup, TUTUP * 1000);
    return () => {
      clearTimeout(id);
      if (tutupLain === tutup) tutupLain = null;
    };
  }, [bicara]);
  useEffect(() => {
    if (!hover) return undefined;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover]);
  useEffect(() => () => JALAN.delete(def.id), [def]);
  // Memanggil kereta, melepas yang berangkat, menyambut yang tiba: melambai.
  useEffect(() => {
    if (!def.stasiun) return undefined;
    const panggil = (e) => {
      if (e.detail === def.stasiun) st.current.lambai = 1.9;
    };
    window.addEventListener('stasiun:panggil', panggil);
    return () => window.removeEventListener('stasiun:panggil', panggil);
  }, [def]);

  const m = fig.m;
  const gear = def.spec.gear ?? [];
  const sibuk = SIBUK.has(def.gaya) || !!def.lesehan;
  const teduhBisa = !def.lesehan && !def.basah && def.regu !== 'cermin' && BERPAYUNG.has(def.gaya);
  const tempo = useRef(iramaBaru(Math.floor(seed * 6)));
  useFrame(({ clock, camera }, delta) => {
    if (!g.current) return;
    const s = st.current;
    const dt = irama(tempo.current, delta, !walking || bicara >= 0 || gerakPenuh(camera, s.x, s.z));
    if (!dt) return;
    const calm = isMotionOff();
    const T = calm ? 0 : clock.elapsedTime;
    const t = calm ? seed * 9 : T + seed * 20;
    const dx = camera.position.x - s.x;
    const dz = camera.position.z - s.z;
    const jauh = Math.hypot(dx, dz);
    // Ditinggal pergi: obrolannya selesai.
    if (walking && bicara >= 0 && jauh > 3) setBicara(-1);
    // Pejalan kaki mendekat: dilambai sekali tiap setengah menit.
    if (walking && jauh < 1.4 && bicara < 0 && clock.elapsedTime - s.sudahSapa > 30) {
      s.sudahSapa = clock.elapsedTime;
      s.lambai = 1.9;
    }
    let mauYaw = def.hadap ? Math.atan2(def.hadap[0] - s.x, def.hadap[1] - s.z) : s.yaw;
    let mauLaju = 0;
    let gaya = def.gaya;
    if (def.murid !== undefined) {
      const q = tujuanMurid(def.murid);
      const ux = q.x - s.x;
      const uz = q.z - s.z;
      const d = Math.hypot(ux, uz);
      gaya = q.gaya;
      mauYaw = Math.atan2(q.hx - s.x, q.hz - s.z);
      if (calm || d > 7) {
        s.x = q.x;
        s.z = q.z;
      } else if (bicara < 0 && d > (s.maju ? 0.04 : 0.2)) {
        s.maju = true;
        mauYaw = Math.atan2(ux, uz);
        mauLaju = Math.min(2.1, 0.3 + d * 1.25);
        s.laju = dekati(s.laju, mauLaju, 6, dt);
        const step = Math.min(d, s.laju * dt);
        s.x += (ux / d) * step;
        s.z += (uz / d) * step;
        s.fase += (step / (2 * m.legLen * Math.sin(LANGKAH) * m.scale)) * Math.PI;
      } else s.maju = false;
    }
    if (rute && bicara < 0 && !calm) {
      const P = rute[s.i];
      const ux = P[0] - s.x;
      const uz = P[1] - s.z;
      const d = Math.hypot(ux, uz);
      if (s.tunggu > 0) {
        s.tunggu -= dt;
        if (P[2] && d < 0.1) mauYaw = Math.atan2(P[3] - s.x, P[4] - s.z);
      } else if (d < 0.05) {
        if (P[2] && !s.singgah) {
          s.singgah = true;
          s.tunggu = P[2];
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
          // Melambat menjelang titik singgah dan saat berbelok tajam.
          const rem = P[2] ? Math.min(1, 0.25 + d / 0.35) : 1;
          mauLaju = def.laju * rem * (belok > 1.2 ? 0.1 : belok > 0.6 ? 0.5 : 1);
        }
        s.laju = dekati(s.laju, mauLaju, 5, dt);
        const step = Math.min(d, s.laju * dt);
        s.x += (ux / d) * step;
        s.z += (uz / d) * step;
        s.fase += (step / (2 * m.legLen * Math.sin(LANGKAH) * m.scale)) * Math.PI;
      }
      let p = JALAN.get(def.id);
      if (!p) JALAN.set(def.id, (p = { x: 0, z: 0 }));
      p.x = s.x;
      p.z = s.z;
    }
    if (mauLaju === 0) s.laju = dekati(s.laju, 0, 6, dt);
    const gerak = mauLaju > 0;
    if (bicara >= 0 && !sibuk) mauYaw = Math.atan2(dx, dz);
    const putar = wrap(mauYaw - s.yaw);
    s.yaw = wrap(s.yaw + Math.sign(putar) * Math.min(Math.abs(putar) * Math.min(1, dt * 5), 2.6 * dt));
    s.jalan = dekati(s.jalan, gerak ? Math.min(1, 0.35 + s.laju / (def.laju ?? 1.2)) : 0, 6, dt);
    s.lambai = Math.max(0, s.lambai - dt);
    s.sapa = dekati(s.sapa, s.lambai > 0.25 && !calm ? 1 : 0, 6, dt);
    s.kerja = dekati(s.kerja, (bicara >= 0 || s.lambai > 0) && !sibuk ? 0 : 1, 4, dt);

    // Lantai dibaca ulang: dataran pulau dan bukit panggung.
    const y = (linimasaGroundY(s.x, s.z) ?? 0) + (def.alas ?? 0);
    s.y = s.y === null || (!rute && def.murid === undefined) ? y : dekati(s.y, y, 14, dt);

    poseReset(fig);
    if (badanTua(def.spec.body)) poseElder(fig, 1);
    poseBreath(fig, t, seed * 6, 1 - 0.7 * s.jalan, !def.lesehan);
    poseWalk(fig, s.fase, s.jalan, { stride: LANGKAH });
    if (def.lesehan) poseDuduk(fig, 1, { gaya: def.lesehan === true ? 'peluk' : def.lesehan, sisi: def.sisi, t: calm ? 0 : t, seed: seed * 6 });
    const lompat = gaya && !calm ? GAYA[gaya](fig, t, s.kerja * (1 - s.jalan), T, def.murid === undefined ? urut : def.murid + 1) : 0;
    if (def.gaya && calm && sibuk) GAYA[def.gaya](fig, t, 1, 0, urut);
    // Yang berjaga dan yang berjalan: gerak selingan acak.
    const kosong = (kiri) => !gear.some((x) => (kiri ? ['basket', 'book', 'bucket'] : ['stick', 'broom', 'ladle', 'cane']).includes(x));
    const loncat = calm || (!rute && def.gaya !== 'jaga') ? 0 : selingan(s.sela, fig, dt, {
      boleh: bicara < 0 && s.sapa < 0.05 && s.lambai <= 0,
      jalan: gerak || s.jalan > 0.25,
      L: kosong(true) && hujan() < 0.15,
      R: kosong(false) && hujan() < 0.15,
      lega: false,
      jam: townHour(),
      tua: badanTua(def.spec.body),
      anak: false,
      topi: gear.some((x) => ['cap', 'caping', 'brim', 'hood', 'headphones', 'beret'].includes(x)),
      sapa: null,
      rnd: Math.random,
    });
    if (s.sapa > 0.01) {
      if (sibuk) poseNod(fig, 1.9 - s.lambai, s.sapa);
      else poseWave(fig, 1.9 - s.lambai, s.sapa, gear.includes('stick'));
    }
    // Bicara: mulutnya bergerak selama kalimatnya kira-kira diucapkan.
    const lama = bicara >= 0 ? 0.6 + kata[Math.min(bicara, kata.length - 1)].length * 0.055 : 0;
    s.ucap = dekati(s.ucap, bicara >= 0 && performance.now() - s.mulaiBicara < lama * 1000 ? 1 : 0, 9, dt);
    if (!calm) poseTalk(fig, t, s.ucap);
    // Hujan: payung dibuka di tangan kanan.
    s.teduh = dekati(s.teduh, teduhBisa && hujan() > 0.15 ? 1 : 0, 3, dt);
    if (s.teduh > 0.01) {
      to(fig.bones[B.armR], 'x', -1.0, s.teduh);
      to(fig.bones[B.armR], 'z', 0, s.teduh);
      to(fig.bones[B.foreR], 'x', -1.25, s.teduh);
      to(fig.bones[B.foreR], 'z', 0, s.teduh);
    }
    const rel = wrap(Math.atan2(dx, dz) - s.yaw);
    const lihat = bicara >= 0 || s.lambai > 0 || (walking && jauh < 1.1 && !gerak);
    const kepala = m.headY * m.scale * (def.lesehan ? 0.62 : 1) + (s.y ?? 0);
    // Melamun: menoleh pelan; yang duduk berdua sesekali menengok temannya.
    let lamun = def.regu ? 0 : 0.35 * Math.sin(t * 0.37 + seed * 5);
    if (def.teman && !calm) lamun = 0.72 * wrap(Math.atan2(def.teman[0] - s.x, def.teman[1] - s.z) - s.yaw) * halus(Math.sin(T * 0.43 + urut * 0.9) * 1.6 + 0.6);
    s.lirik = dekati(s.lirik, lihat && Math.abs(rel) < 2 ? rel : gerak ? 0 : lamun, 4, dt);
    s.dongak = dekati(s.dongak, lihat ? THREE.MathUtils.clamp(-Math.atan2(camera.position.y - kepala, Math.max(0.4, jauh)), -0.6, 0.2) : 0, 4, dt);
    poseLook(fig, s.lirik, s.dongak);

    g.current.position.set(s.x, s.y + (lompat + loncat) * m.scale, s.z);
    g.current.rotation.y = s.yaw;
    if (payung.current) {
      payung.current.visible = s.teduh > 0.05;
      if (payung.current.visible) {
        fig.mesh.updateWorldMatrix(true, true);
        payung.current.position.copy(g.current.worldToLocal(_v.setFromMatrixPosition(fig.bones[B.handR].matrixWorld)));
        payung.current.scale.set(s.teduh, 0.6 + 0.4 * s.teduh, s.teduh);
        payung.current.rotation.set(0.05 * Math.sin(t * 1.3), 0, -0.16 + 0.03 * Math.sin(t * 0.9));
      }
    }
  });

  const klik = (e) => {
    e.stopPropagation();
    if (def.stasiun && walking) {
      // Penjaga stasiun: halaman membuka pilihan tujuan (TamanPeta).
      window.dispatchEvent(new CustomEvent('stasiun:naik', { detail: def.stasiun }));
      return;
    }
    if (bicara < 0) {
      tutupLain?.();
      st.current.lambai = 1.9;
      st.current.sudahSapa = 1e9;
      setBicara(0);
    } else setBicara(bicara + 1 < kata.length ? bicara + 1 : -1);
  };
  const tinggi = (m.headY + m.hs) * (def.lesehan ? 0.7 : 1);
  return (
    <group
      ref={g}
      position={[mulai.x, 0, mulai.z]}
      scale={m.scale}
      userData={SAPA}
      onClick={klik}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
    >
      <mesh geometry={HIT_GEO} material={HIT_MAT} position={[0, tinggi * 0.55, 0]} userData={SOFT} />
      <mesh geometry={BAYANG_GEO} material={BAYANG_MAT} position={[0, 0.012, 0]} scale={m.hw * (def.lesehan ? 2.1 : 1.6)} userData={SOFT} raycast={noRay} />
      <primitive object={fig.mesh} />
      {teduhBisa && <mesh ref={payung} visible={false} geometry={payungGeo(seed, tinggi * 0.62)} material={PAYUNG_MAT} userData={SOFT} raycast={noRay} />}
      {(bicara >= 0 || (hover && !walking)) && (
        <Gelembung name={def.nama} line={bicara >= 0 ? kata[Math.min(bicara, kata.length - 1)] : null} more={bicara + 1 < kata.length} y={tinggi + 0.34} bubble={walking ? 0 : 8} />
      )}
    </group>
  );
}

const SEMUA = [...WARGA_PULAU, ...PEJALAN_PULAU, ...ANTRE_DEBUT, ...MURID_CERMIN, ...PETEDUH, ...PENONTON_SOROT, ...PENARI_MIMPI, ...MURID_MIMPI, ...PENJAGA_STASIUN].map((def, i, all) => ({
  def,
  seed: (i * 0.618034 + 0.21) % 1,
  urut: def.regu ? all.filter((o) => o.regu === def.regu).indexOf(def) : 0,
}));

/** Panggung Sorot sepi: penontonnya baru hilang setelah layar gelap menutup. */
function useKonser() {
  const S = useSyncExternalStore(subscribeSorot, getSorot);
  const kini = `${adaPenonton(S)}|${malamSorot(S)}`;
  const [tampak, setTampak] = useState(kini);
  useEffect(() => {
    const a = setTimeout(() => setTampak(kini), 750);
    return () => clearTimeout(a);
  }, [kini]);
  const [ada, malam] = tampak.split('|').map((v) => v === 'true');
  return (def) => (def.konser ? ada && malam : def.pulau !== 'sorot' || def.regu !== 'sorak' || ada);
}

/** Yang berteduh di halte baru datang saat hujan. */
function useBasah() {
  const [basah, setBasah] = useState(() => hujan() > 0.15);
  useEffect(() => {
    const id = setInterval(() => setBasah(hujan() > 0.15), 1500);
    return () => clearInterval(id);
  }, []);
  return basah;
}
/** Di malam debut sebagian warga pindah dan menghadap teater. */
const diDebut = new Map(SEMUA.filter(({ def }) => def.saatDebut).map(({ def }) => [def.id, { ...def, ...def.saatDebut }]));

const LEWAT = { langit: lewatLangit, mimpi: lewatMimpi, senja: lewatSenja };
const lewatBab = (cerita, id) => LEWAT[cerita](id);

/** Warga satu pulau; dipasang TamanPulau selama kamera dekat. */
export default function WargaPulau({ id, lite = false }) {
  useTownHour(); // menggambar ulang tiap menit, supaya yang pulang ikut hilang
  const jam = townHour();
  const debut = malamDebut(useSyncExternalStore(subscribeTunas, getTunas));
  const konser = useKonser();
  const basah = useBasah();
  useSyncExternalStore(subscribeLangit, () => getLangit().at);
  useSyncExternalStore(subscribeSenja, () => getSenja().at);
  const menari = senjaMimpi(useSyncExternalStore(subscribeMimpi, getMimpi));
  const material = useMemo(() => figureMaterial(), []);
  useEffect(() => () => material.dispose(), [material]);
  return SEMUA.filter(({ def }) => def.pulau === id && (!def.debut || debut) && (!def.basah || basah) && (!def.tari || menari) && konser(def) && (!lite || def.hp) && adaPada(def.jam, jam)).map(({ def, seed, urut }) => (
    <Orang key={debut && def.saatDebut ? `${def.id}-debut` : def.id} def={(debut && diDebut.get(def.id)) || def} seed={seed} urut={urut} material={material} debut={debut} kini={kataKini(def, lewatBab)} />
  ));
}
