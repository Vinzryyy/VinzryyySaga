/**
 * Isi gerbong Kereta Kenangan: penumpang yang duduk dan kondektur yang
 * memeriksa karcis (daftar dan kalimatnya di daftarPenumpang.js). Dipasang di
 * dalam grup gerbong, jadi semua letaknya bingkai gerbong dan ikut berbelok.
 *
 * Hanya digambar selama kamera dekat kereta, dan muncul satu per satu supaya
 * tidak ada frame yang tersendat. Klik / ketuk = menyapa.
 * "Jeda animasi" / prefers-reduced-motion: semua diam di pose tenang.
 */
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { B, createFigure, disposeFigure, figureMaterial } from '../../kit/figureKit';
import { poseDuduk } from '../../kit/figureDuduk';
import { poseBreath, poseElder, poseLook, poseNod, posePenlight, poseRead, poseReset, poseTalk, poseWalk } from '../../kit/figureMotion';
import { Gelembung } from '../../kit/WargaBicara';
import { PetaWalkContext } from '../walk/context';
import { DUDUKAN, ISI, KECIL, KONDEKTUR, LANTAI_GERBONG, kerjaKondektur, ucapKondektur } from './daftarPenumpang';
import { posisiKereta } from './jadwalKereta';
import { playTrainSfx } from '../../../../lib/trainSfx';
import { BAB, getKarcis, lubangi, sodorkan, sudahLubang } from './karcis';
import { KABIN, KURSI, uLampu } from './kabin';
import { STATIONS } from './layout';

const NAMA = Object.fromEntries(STATIONS.map((S) => [S.id, S.name]));
const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const SAPA = { walkHint: 'Sapa', walkActor: 0.1 };
const DEKAT = 11;
const TUTUP = 6;
const MULAI_SAPA = 24.5; // perjalanan sepanjang ini: penumpang di depan sempat menyapa
const LANGKAH = 0.34;
const HIT_GEO = new THREE.CapsuleGeometry(0.15, 0.4, 3, 8);
const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dekati = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const _k = new THREE.Vector3();
const _v = new THREE.Vector3();

/** Bahan sosok yang ikut hangat oleh lampu gerbong. */
function bahanPenumpang() {
  const m = figureMaterial();
  const dasar = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    dasar(sh, r);
    sh.uniforms.uLampu = uLampu;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLampu;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.46) * uLampu * 0.8;');
  };
  m.customProgramCacheKey = () => 'penumpang-1';
  return m;
}

/** Badan bersama: sosok, kotak klik, gelembung. */
function Badan({ def, fig, grup, posisi, yaw, ucapan, duduk, onSapa, children }) {
  const walking = useContext(PetaWalkContext);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!hover) return undefined;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover]);
  const { m } = fig;
  const tinggi = m.headY + m.hs - (duduk ? m.hipY - DUDUKAN / (m.scale * KECIL) : 0);
  return (
    <group
      ref={grup}
      position={posisi}
      rotation-y={yaw}
      scale={m.scale * KECIL}
      userData={SAPA}
      onClick={(e) => {
        e.stopPropagation();
        onSapa(def);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
    >
      <mesh geometry={HIT_GEO} material={HIT_MAT} position={[0, tinggi * 0.6, 0]} userData={SOFT} />
      <primitive object={fig.mesh} />
      {children}
      {ucapan && <Gelembung name={def.nama} line={ucapan.teks} more={ucapan.lagi} y={tinggi + (duduk ? 0.22 : 0.1)} bubble={walking ? 0 : 8} />}
    </group>
  );
}

// Barang di pangkuan (ruang sosok), bahan dipakai bersama.
const KAIN_GEO = new THREE.BoxGeometry(0.17, 0.03, 0.12, 6, 1, 4);
const TAS_GEO = new THREE.CapsuleGeometry(0.062, 0.1, 4, 12).rotateZ(Math.PI / 2);
const TALI_GEO = new THREE.TorusGeometry(0.05, 0.007, 6, 14, Math.PI);
const KACA_GEO = new THREE.CylinderGeometry(0.04, 0.034, 0.075, 6);
const TUTUP_GEO = new THREE.CylinderGeometry(0.014, 0.05, 0.028, 6);
const ALAS_GEO = new THREE.CylinderGeometry(0.044, 0.044, 0.012, 6);
const API_GEO = new THREE.SphereGeometry(0.011, 8, 8).scale(1, 1.9, 1);
const API_MAT = new THREE.MeshBasicMaterial({ color: '#fff0c4', toneMapped: false });
const KACA_MAT = new THREE.MeshStandardMaterial({ color: '#ffb45e', emissive: '#ff8f3a', emissiveIntensity: 0.75, transparent: true, opacity: 0.62, roughness: 0.3, flatShading: true, depthWrite: false });
const GAGANG_GEO = new THREE.TorusGeometry(0.02, 0.0035, 6, 14);
const KAYU_MAT = new THREE.MeshStandardMaterial({ color: '#3a2418', roughness: 0.7 });
const barang = new Map();
const warnaMat = (c) => {
  if (!barang.has(c)) barang.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, emissive: c, emissiveIntensity: 0.1 }));
  return barang.get(c);
};
/** Pose satu lengan ditetapkan langsung (lengan atas x/z, lengan bawah x/y). */
function lengan(fig, atas, bawah, ax, az, bx, by) {
  fig.bones[atas].rotation.set(ax, 0, az);
  fig.bones[bawah].rotation.set(bx, by, 0);
}

function Bawaan({ def, fig, pegang }) {
  if (!def.bawa) return null;
  const { m } = fig;
  const y = DUDUKAN / (m.scale * KECIL) + m.thighR * 2;
  const p = { userData: SOFT, raycast: () => {} };
  const mat = def.warna && warnaMat(def.warna);
  return (
    <group ref={pegang} position={[0, y, (m.hipY - m.kneeY) * 0.62]}>
      {def.bawa === 'selendang' && <mesh geometry={KAIN_GEO} material={mat} position={[0, 0.02, 0]} {...p} />}
      {def.bawa === 'tas' && (
        <>
          <mesh geometry={TAS_GEO} material={mat} position={[0, 0.055, 0]} {...p} />
          <mesh geometry={TALI_GEO} material={KAYU_MAT} position={[0, 0.112, 0]} {...p} />
        </>
      )}
      {def.bawa === 'lentera' && (
        <>
          <mesh geometry={ALAS_GEO} material={KAYU_MAT} position={[0, 0.012, 0]} {...p} />
          <mesh geometry={API_GEO} material={API_MAT} position={[0, 0.047, 0]} {...p} />
          <mesh geometry={KACA_GEO} material={KACA_MAT} position={[0, 0.055, 0]} {...p} />
          <mesh geometry={GAGANG_GEO} material={KAYU_MAT} position={[0, 0.134, 0]} {...p} />
          <mesh geometry={TUTUP_GEO} material={KAYU_MAT} position={[0, 0.106, 0]} {...p} />
        </>
      )}
    </group>
  );
}

function useSosok(def, material) {
  const fig = useMemo(() => createFigure(def.spec, material), [def, material]);
  useEffect(() => () => disposeFigure(fig), [fig]);
  return fig;
}

/** Sudut pandang (yaw, pitch) dari kepala sosok ke kamera, di bingkai sosok. */
function keKamera(g, camera, m, tinggi) {
  g.worldToLocal(_k.copy(camera.position));
  const d = Math.hypot(_k.x, _k.z);
  return [Math.atan2(_k.x, _k.z), THREE.MathUtils.clamp(-Math.atan2(_k.y - tinggi, Math.max(0.3, d)), -0.45, 0.35), d * m.scale * KECIL];
}

const BY_ID = Object.fromEntries(Object.values(ISI).flat().map((p) => [p.id, p]));

function Duduk({ def, material, seed, ucapan, onSapa }) {
  const fig = useSosok(def, material);
  const g = useRef(null);
  const st = useRef({ lirik: 0, dongak: 0, ucap: 0, bangun: 0 });
  const pegang = useRef(null);
  const teman = BY_ID[def.teman];
  useFrame(({ clock, camera }, delta) => {
    if (!g.current) return;
    const { m } = fig;
    const s = st.current;
    const dt = Math.min(0.05, delta);
    const calm = isMotionOff();
    const T = calm ? 0 : clock.elapsedTime;
    const t = T + seed * 20;
    const [yaw, pitch, jauh] = keKamera(g.current, camera, m, m.headY * 0.75);
    const jalan = !calm && posisiKereta(clock.elapsedTime).dir !== 0;
    poseReset(fig);
    if (def.tua) poseElder(fig, 0.6);
    poseBreath(fig, t, seed * 6, 1, false);
    const lentera = def.bawa === 'lentera';
    const sibuk = def.baca && !ucapan;
    poseDuduk(fig, 1, { gaya: def.gaya, seatH: DUDUKAN / (m.scale * KECIL), t, seed: seed * 6, tanganL: sibuk || lentera ? 0 : 1, tanganR: sibuk || lentera ? 0 : 1 });
    if (sibuk) poseRead(fig, t, 1);
    if (lentera) {
      // Lentera diangkat setinggi dada dengan dua tangan; kepalanya menunduk sedikit.
      lengan(fig, B.armL, B.foreL, -0.3, -0.12, -1.85, 0.5);
      lengan(fig, B.armR, B.foreR, -0.3, 0.12, -1.85, -0.5);
      if (!ucapan) fig.bones[B.head].rotation.x += 0.16 + 0.03 * Math.sin(t * 0.5 + seed);
    }
    // Satu gerbong berlatih mengayun lightstick bersama; yang hening diam.
    // Yang di depan pengunjung memegangnya tegak di samping bahu, supaya wajahnya tidak tertutup.
    if (def.sorak && def.sapa) lengan(fig, B.armR, B.foreR, -0.35, -0.22 + 0.08 * Math.sin(T * 0.95 * Math.PI), -2.05, 0);
    else if (def.sorak) posePenlight(fig, T * 0.95, ucapan ? 0.6 : 0.92, { lift: 0.55 });
    if (def.ayun && !calm) {
      // Kaki kecilnya belum sampai lantai: berayun bergantian.
      fig.bones[B.shinL].rotation.x += 0.28 * Math.sin(t * 3.1);
      fig.bones[B.shinR].rotation.x += 0.28 * Math.sin(t * 3.1 + 2.4);
    }
    // Badan ikut goyangan gerbong, masing-masing dengan iramanya.
    if (jalan) {
      fig.bones[B.spine].rotation.z += 0.022 * Math.sin(T * 2.3 + seed) + 0.01 * Math.sin(T * 7.1);
      fig.bones[B.head].rotation.z -= 0.014 * Math.sin(T * 2.3 + seed - 0.4);
    }
    if (def.irama && !calm && !ucapan) fig.bones[B.head].rotation.x += 0.06 * Math.max(0, Math.sin(t * 6.2));
    s.bangun = dekati(s.bangun, !def.tidur || ucapan ? 1 : 0, 3, dt);
    if (s.bangun < 0.98) {
      const k = 1 - s.bangun;
      fig.bones[B.head].rotation.x += (0.42 + 0.05 * Math.sin(t * 1.1)) * k;
      fig.bones[B.head].rotation.z += 0.16 * k;
      fig.bones[B.eyes].scale.y = Math.max(0.08, 1 - k);
    }
    s.ucap = dekati(s.ucap, ucapan && performance.now() - ucapan.sejak < 600 + ucapan.teks.length * 55 ? 1 : 0, 9, dt);
    if (!calm) poseTalk(fig, t, s.ucap);
    // Menengok pengunjung yang duduk dekat atau menyapa; selain itu jendela, temannya, atau bukunya.
    const jendela = def.arah * Math.sign(def.x) * 1.05;
    const giliran = Math.sin(T * 0.31 + seed * 6);
    let mau = sibuk || def.tidur || def.hening || def.sorak ? 0 : giliran > -0.1 ? jendela * 0.85 : 0.1 * giliran;
    if (teman && !def.hening && giliran < 0.45) mau = wrap(Math.atan2(teman.x - def.x, teman.z - def.z) - (def.arah > 0 ? 0 : Math.PI)) * 0.8;
    const lihat = ucapan || (KABIN.naik && jauh < 0.6 && giliran < -0.35);
    s.lirik = dekati(s.lirik, lihat ? THREE.MathUtils.clamp(yaw, -1.15, 1.15) : mau, 3, dt);
    s.dongak = dekati(s.dongak, lihat ? pitch : 0, 3, dt);
    poseLook(fig, s.lirik, s.dongak, def.tidur ? s.bangun : 1);
    if (lentera && pegang.current) {
      // Lentera berdiri di antara dua tangannya.
      fig.mesh.updateWorldMatrix(true, true);
      _k.setFromMatrixPosition(fig.bones[B.handL].matrixWorld).add(_v.setFromMatrixPosition(fig.bones[B.handR].matrixWorld)).multiplyScalar(0.5);
      pegang.current.position.copy(g.current.worldToLocal(_k)).add(_v.set(0, -0.03, 0.035));
    }
  });
  return <Badan def={def} fig={fig} grup={g} posisi={[def.x, LANTAI_GERBONG, def.z]} yaw={def.arah > 0 ? 0 : Math.PI} ucapan={ucapan} duduk onSapa={onSapa}><Bawaan def={def} fig={fig} pegang={pegang} /></Badan>;
}

/** Kalimat kondektur ditetapkan sekali per perjalanan, sebelum karcisnya dilubangi. */
function naskah(s, k) {
  if (s.ke !== k.ke) {
    s.ke = k.ke;
    s.cetik = null;
    const sisa = BAB.length - getKarcis().lubang.length - (sudahLubang(k.ke) ? 0 : 1);
    s.naskah = { nama: NAMA[k.ke], hening: k.ke === 'senja', ...ucapKondektur({ ke: k.ke, nama: NAMA[k.ke], sisa, lama: sudahLubang(k.ke) }) };
  }
  return s.naskah;
}

function Kondektur({ material, ucapan, onSapa, onUcap }) {
  const def = KONDEKTUR;
  const fig = useSosok(def, material);
  const g = useRef(null);
  const st = useRef({ yaw: 0, jalan: 0, fase: 0, z: def.pos, ucap: 0, lirik: 0, dongak: 0, teks: null });
  useFrame(({ clock, camera }, delta) => {
    if (!g.current) return;
    const { m } = fig;
    const s = st.current;
    const dt = Math.min(0.05, delta);
    const calm = isMotionOff();
    const t = calm ? 3 : clock.elapsedTime;
    const k = posisiKereta(clock.elapsedTime);
    const ikut = KABIN.naik && k.dir !== 0 && k.lewat !== undefined;
    const W = ikut
      ? kerjaKondektur(k.lewat, k.dur, naskah(s, k))
      : { z: def.pos, jalan: 0, layani: false, lubangi: 0, ucap: null };
    if (!ikut) s.ke = null;
    sodorkan(W.layani);
    if (W.lubangi > 0.9 && s.cetik !== s.ke) {
      s.cetik = s.ke;
      if (lubangi(k.ke)) playTrainSfx('clack', 0.5);
    }
    if (W.ucap !== s.teks) {
      s.teks = W.ucap;
      if (W.ucap) onUcap(W.ucap);
    }
    const dz = W.z - s.z;
    s.z = W.z;
    KABIN.toleh = W.layani && !calm ? [def.x, def.dekat] : null;
    s.jalan = calm ? 0 : dekati(s.jalan, Math.abs(W.jalan), 7, dt);
    s.fase += (Math.min(0.05, Math.abs(dz)) / (2 * m.legLen * Math.sin(LANGKAH) * m.scale * KECIL)) * Math.PI;
    const x = -0.035 * KABIN.sisi * (W.layani ? 1 : 0.4);
    const hadap = W.layani ? Math.atan2(KURSI.x * KABIN.sisi - x, KURSI.z - s.z) : W.jalan < 0 ? Math.PI : 0;
    s.yaw += wrap(hadap - s.yaw) * (1 - Math.exp(-(calm ? 60 : 6) * dt));
    g.current.position.set(dekati(g.current.position.x, x, 5, dt), LANTAI_GERBONG, s.z);
    g.current.rotation.y = s.yaw;

    poseReset(fig);
    poseBreath(fig, t, 2, 1 - 0.7 * s.jalan);
    poseWalk(fig, s.fase, s.jalan, { stride: LANGKAH });
    // Karcis dipegang di depan dada; pelubangnya menjepit sekali.
    const pegang = W.layani ? 1 : 0;
    s.pegang = dekati(s.pegang ?? 0, pegang, 6, dt);
    poseRead(fig, t, s.pegang);
    fig.bones[B.head].rotation.x -= (0.34 - 0.3 * W.lubangi) * s.pegang; // membaca karcisnya hanya saat melubangi
    fig.bones[B.foreR].rotation.x -= 0.35 * W.lubangi;
    if (karcis.current) karcis.current.visible = s.pegang > 0.5;
    if (!calm && k.dir !== 0) fig.bones[B.spine].rotation.z += 0.03 * Math.sin(t * 2.3) + 0.01 * Math.sin(t * 7.1);
    s.ucap = dekati(s.ucap, ucapan && performance.now() - ucapan.sejak < 600 + ucapan.teks.length * 55 ? 1 : 0, 9, dt);
    if (!calm) poseTalk(fig, t, s.ucap);
    if (W.ucap && !W.layani) poseNod(fig, t, 0.4);
    const [yaw, pitch] = keKamera(g.current, camera, m, m.headY);
    const lihat = (W.layani && !W.lubangi) || ucapan;
    s.lirik = dekati(s.lirik, lihat && Math.abs(yaw) < 1.6 ? yaw : W.jalan ? 0 : 0.5 * Math.sin(t * 0.4), 4, dt);
    s.dongak = dekati(s.dongak, lihat ? pitch : 0, 4, dt);
    poseLook(fig, s.lirik, s.dongak);
  });
  const karcis = useRef(null);
  useEffect(() => {
    // Selembar karcis di tangan kiri.
    const o = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, 0.003), new THREE.MeshStandardMaterial({ color: '#f2dfb2', roughness: 0.9 }));
    o.position.set(0, -0.07, 0.02);
    o.visible = false;
    o.raycast = () => {};
    Object.assign(o.userData, SOFT);
    fig.bones[B.handL].add(o);
    karcis.current = o;
    return () => {
      o.removeFromParent();
      o.geometry.dispose();
      o.material.dispose();
      KABIN.toleh = null;
      sodorkan(false);
    };
  }, [fig]);
  return <Badan def={def} fig={fig} grup={g} posisi={[0, LANTAI_GERBONG, def.pos]} yaw={0} ucapan={ucapan} onSapa={onSapa} />;
}

export default function Penumpang({ car, lite = false }) {
  const [bab, setBab] = useState('kota');
  const daftar = useMemo(() => (lite ? ISI[bab].filter((p) => p.hp) : ISI[bab]), [lite, bab]);
  const material = useMemo(() => bahanPenumpang(), []);
  useEffect(() => () => material.dispose(), [material]);
  const [tampil, setTampil] = useState(0); // berapa orang sudah dipasang; 0 = kereta jauh
  const [ucapan, setUcapan] = useState(null); // hanya satu yang bicara pada satu waktu
  const n = useRef({ bingkai: 0, sapa: null });
  // Kalimat yang datang sendiri tidak memotong obrolan yang sedang berjalan.
  const bicara = useCallback((id, teks) => setUcapan((u) => u ?? { id, teks, i: -1, lagi: false, otomatis: true, sejak: performance.now() }), []);
  useEffect(() => {
    if (!ucapan) return undefined;
    const id = setTimeout(() => setUcapan(null), ucapan.lama ?? TUTUP * 1000);
    return () => clearTimeout(id);
  }, [ucapan]);
  useFrame(({ camera, clock }) => {
    const q = n.current;
    q.bingkai += 1;
    if (car.current && q.bingkai % 2 === 0) {
      const d = car.current.position.distanceTo(camera.position);
      // Isi gerbong berganti hanya saat tidak terlihat: keretanya jauh, atau layar baru saja gelap.
      const jadwal = posisiKereta(clock.elapsedTime);
      const mau = KABIN.menuju ?? (ISI[jadwal.next] ? jadwal.next : 'kota');
      const duduk = KABIN.naik && !q.naik;
      q.naik = KABIN.naik;
      if (mau !== bab && (duduk || (!KABIN.naik && (!tampil || d > 7)))) {
        setBab(mau);
        setTampil(0);
        setUcapan(null);
        return;
      }
      if (d > DEKAT * 1.25 && tampil && !KABIN.naik) {
        setTampil(0);
        setUcapan(null);
      } else if ((d < DEKAT || KABIN.naik) && tampil <= daftar.length) setTampil(tampil + 1);
    }
    // Di perjalanan panjang, teman seperjalanan di depan menyapa sekali.
    const k = posisiKereta(clock.elapsedTime);
    if (KABIN.naik && k.dir !== 0 && k.dur > MULAI_SAPA) {
      if (q.sapa !== k.ke && k.lewat > 18.5 && k.dur - k.lewat > 5.5) {
        q.sapa = k.ke;
        const p = daftar.find((o) => o.sapa && Math.sign(o.x) === KABIN.sisi);
        if (p) bicara(p.id, p.sapa);
      }
    } else if (!KABIN.naik) q.sapa = null;
  });
  const sapa = useCallback(
    (def) =>
      setUcapan((u) => {
        const i = u?.id === def.id && !u.otomatis ? u.i + 1 : 0;
        return i < def.kata.length ? { id: def.id, teks: def.kata[i], i, lagi: i + 1 < def.kata.length, sejak: performance.now() } : null;
      }),
    [],
  );
  const kondektur = useCallback((teks) => setUcapan({ id: KONDEKTUR.id, teks, i: -1, lagi: false, otomatis: true, lama: 3600, sejak: performance.now() }), []);
  const milik = (id) => (ucapan?.id === id ? ucapan : null);
  return (
    <>
      {tampil > 0 && <Kondektur material={material} ucapan={milik(KONDEKTUR.id)} onSapa={sapa} onUcap={kondektur} />}
      {daftar.slice(0, Math.max(0, tampil - 1)).map((p, i) => (
        <Duduk key={p.id} def={p} material={material} seed={(i * 0.618034 + 0.17) % 1} ucapan={milik(p.id)} onSapa={sapa} />
      ))}
    </>
  );
}
