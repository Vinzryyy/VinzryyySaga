/**
 * Jalan Konser, Jalan Tur, dan Panggung Terakhir (konser.js). Kayu dan ikonnya
 * dari scripts/blender/kisah_eli.py; tulisan, lightstick, dan cahaya dari kode.
 * Panggung gelap sampai pengunjung menyalakannya, lalu lautan lightstick,
 * bohlam kelopak, dan lampu sorot menyala sebanyak cahaya yang dibawa.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BakedPiece } from '../../kit/BakedProps';
import { B, createFigure, disposeFigure, figureMaterial } from '../../kit/figureKit';
import { poseBounce, poseBreath, posePenlight, poseReset } from '../../kit/figureMotion';
import { makeRng } from '../../kit/rng';
import { isMotionOff } from '../../../../lib/motionPref';
import { nightOf, useTownHour } from '../dayClock';
import { PANGGUNG, cityY, jalurDist } from '../tanah';
import { getKisahRead, subscribeKisahRead } from './kisahRead';
import { CAHAYA, KONSER, KONSER_AKHIR, KOTA, NYALA_ID, PANGGUNG_Z, PENUNJUK, getMulai, jumlahCahaya, panggungToWorld, subscribeMulai } from './konser';
import { LINIMASA, landY, railDist } from './layout';
import { PAPAN_KOTA } from './papanKota';
import { arahTexture, fontsReady, konserTexture, kotaTexture, papanKotaTexture } from './papanTeks';

const SOFT = { walkIgnore: true, noCast: true };
const tanahY = (x, z) => Math.max(landY(x, z) ?? -9, cityY(x, z));
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const WARNA = ['#ff5d8f', '#ff9ec0', '#fff0d8', '#ffb35c'];
const REDUP = new THREE.Color('#6a6058');

/** Bidang tulisan: `gambar()` dipanggil setelah huruf siap. */
export function Tinta({ gambar, w, h, position, rotation }) {
  const [tex, setTex] = useState(null);
  useEffect(() => {
    let live = true;
    let t = null;
    fontsReady.then(() => {
      if (!live) return;
      t = gambar();
      setTex(t);
    });
    return () => {
      live = false;
      if (t) t.dispose();
    };
  }, [gambar]);
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h), [w, h]);
  useEffect(() => () => geo.dispose(), [geo]);
  if (!tex) return null;
  return (
    <mesh geometry={geo} position={position} rotation={rotation} userData={SOFT} renderOrder={1}>
      <meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.92} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

const STICK = new THREE.CapsuleGeometry(0.016, 0.12, 3, 8).translate(0, 0.17, 0);
const GRIP = new THREE.CylinderGeometry(0.011, 0.013, 0.11, 7).translate(0, 0.05, 0);
const GRIP_MAT = new THREE.MeshStandardMaterial({ color: '#f1ece6', roughness: 0.6 });
const useBaca = () => useSyncExternalStore(subscribeKisahRead, getKisahRead);

function Papan({ k, nyala, terang }) {
  const gambar = useMemo(() => () => konserTexture(k), [k]);
  const warna = useMemo(() => new THREE.Color(nyala ? '#ff7da6' : '#6a6058').multiplyScalar(nyala ? terang : 0.7), [nyala, terang]);
  return (
    <group position={[k.x, tanahY(k.x, k.z), k.z]} rotation={[0, k.rotY, 0]}>
      <BakedPiece name="PapanKonser" />
      <Tinta gambar={gambar} w={0.66} h={0.5} position={[0, 0.62, 0.0325]} />
      <mesh geometry={GRIP} material={GRIP_MAT} position={[0, 1.02, 0]} userData={SOFT} />
      <mesh geometry={STICK} position={[0, 1.02, 0]} userData={SOFT}>
        <meshBasicMaterial color={warna} toneMapped={false} />
      </mesh>
    </group>
  );
}

const gambarPapanKota = () => papanKotaTexture(PAPAN_KOTA.tulisan);
function PapanKota() {
  const { x, z, rotY } = PAPAN_KOTA;
  return (
    <group position={[x, tanahY(x, z), z]} rotation={[0, rotY, 0]}>
      <BakedPiece name="PapanKonser" />
      <Tinta gambar={gambarPapanKota} w={0.66} h={0.5} position={[0, 0.62, 0.0325]} />
    </group>
  );
}

function Kota({ k }) {
  const gambar = useMemo(() => () => kotaTexture(k), [k]);
  return (
    <group position={[k.x, tanahY(k.x, k.z), k.z]} rotation={[0, k.rotY, 0]}>
      <BakedPiece name={k.id.replace(/^kota-(.)/, (_, c) => `Kota${c.toUpperCase()}`)} />
      <Tinta gambar={gambar} w={0.76} h={0.37} position={[0, 0.27, 0.3035]} />
    </group>
  );
}

function Penunjuk({ p }) {
  const [a, b] = p.teks;
  const atas = useMemo(() => () => arahTexture(a, 1), [a]);
  const bawah = useMemo(() => () => arahTexture(b, -1), [b]);
  return (
    <group position={[p.x, tanahY(p.x, p.z), p.z]} rotation={[0, p.rotY, 0]}>
      <BakedPiece name="PenunjukJalan" />
      <Tinta gambar={atas} w={0.64} h={0.17} position={[0, 1.02, 0.0635]} />
      <Tinta gambar={bawah} w={0.64} h={0.17} position={[0, 0.76, 0.0635]} />
    </group>
  );
}

// ------------------------------------------------------------ Panggung Terakhir

const H = 0.36;
const LAMPU = [-1, 1].flatMap((s) => [0, 1, 2].map((k) => ({ s, p: [s * 2.38 + s * -0.04, 2.5 - k * 0.42, -0.9 + PANGGUNG_Z] })));

/** Titik bohlam di tepi lima kelopak (rumus yang sama dengan kisah_eli.py). */
function bohlam() {
  const out = [];
  const L0 = 2.75;
  [-1.18, 1.18, -0.6, 0.6, 0].forEach((a, k) => {
    const L = L0 - 0.36 * Math.abs(a);
    for (let i = 3; i < 20; i++) {
      for (const s of i === 19 ? [0] : [-1, 1]) {
        const t = i / 19;
        const ww = t < 1 ? 0.8 * Math.sin(Math.PI * t ** 0.82) ** 0.72 * (0.55 + 0.45 * t) : 0;
        const h = t * L - (t === 1 ? 0.1 : 0);
        const x = Math.sin(a) * (0.35 + h) + Math.cos(a) * ww * 0.965 * s;
        const y = H + 0.05 + Math.cos(a) * h - Math.sin(a) * ww * 0.965 * s;
        if (y < H + 0.08) continue;
        out.push([x, y, -1.07 + 0.055 * k + 0.16 * (h / L) ** 2 - 0.1 * (ww / 0.8) + PANGGUNG_Z]);
      }
    }
  });
  return out;
}

/** Lautan lightstick di depan panggung, terdekat ke panggung dulu. */
function lautan(n) {
  const rng = makeRng(1912);
  const out = [];
  for (let c = 0; c < 6000 && out.length < n; c++) {
    const x = (rng() * 2 - 1) * 5.4;
    const z = -0.6 + rng() * 5.6;
    if (Math.hypot(x, z) > 5.5 || Math.abs(x) < 0.42) continue;
    if (Math.hypot(x, z - 0.25) < 1.2 || (z < 0.25 && Math.abs(x) < 3.35)) continue;
    if (Math.hypot(x + 2.55, z - 3.1) < 0.75 || out.some((p) => Math.hypot(p.x - x, p.z - z) < 0.17)) continue;
    const w = panggungToWorld(x, z);
    const y = tanahY(w.x, w.z);
    if (y < -0.7 || jalurDist(w.x, w.z) < 0.5 || railDist(w.x, w.z) < 1.1) continue;
    if ([...KONSER, ...LINIMASA.moments].some((k) => Math.hypot(k.x - w.x, k.z - w.z) < 1)) continue;
    out.push({ x, z, y, c: Math.floor(rng() * WARNA.length), r: rng(), d: Math.hypot(x, z - 0.25) });
  }
  return out.sort((a, b) => a.d - b.d);
}

const KULIT = ['#ecccae', '#d6b494', '#c89f7c', '#efd0b4'];
const BAJU = ['#e07a8c', '#34507e', '#8fbfa8', '#f0e4cc', '#d9a03a', '#6e4660', '#e9a3b6', '#4a5a72'];
const RAMBUT = ['short', 'bob', 'pony', 'long', 'twin', 'cropped', 'bun'];
function penonton(n) {
  const rng = makeRng(81);
  return Array.from({ length: n }, (_, i) => {
    const baris = Math.floor(i / 8);
    const s = i % 2 ? 1 : -1;
    const a = 0.5 + Math.floor((i % 8) / 2) * 0.27 + baris * 0.09;
    const r = 1.75 + baris * 0.55;
    return {
      x: s * Math.sin(a) * r,
      z: 0.25 + Math.cos(a) * r,
      yaw: Math.atan2(-s * Math.sin(a) * r, -1.6 - Math.cos(a) * r),
      seed: i * 1.7,
      warna: WARNA[i % WARNA.length],
      spec: {
        body: ['medium', 'tall', 'medium', 'stout'][i % 4],
        outfit: ['shirt', 'happi', 'dress', 'tunic'][(i * 3 + baris) % 4],
        top: BAJU[(i * 3) % BAJU.length],
        bottom: ['#3a3a4a', '#4a5a72', '#5a4634'][i % 3],
        collar: '#f2ece0',
        obi: '#c8423a',
        hair: ['#1f1a17', '#2a1f1a', '#3a2a20'][i % 3],
        hairStyle: RAMBUT[Math.floor(rng() * RAMBUT.length)],
        skin: KULIT[Math.floor(rng() * KULIT.length)],
        seed: 300 + i,
      },
    };
  });
}

function Penonton({ n, nyalaRef, night }) {
  const root = useRef();
  const orang = useMemo(() => {
    const material = figureMaterial();
    const list = penonton(n).map((p) => {
      const fig = createFigure(p.spec, material);
      const cahaya = new THREE.MeshBasicMaterial({ toneMapped: false, color: REDUP });
      const stick = new THREE.Mesh(STICK, cahaya);
      const grip = new THREE.Mesh(GRIP, GRIP_MAT);
      for (const m of [stick, grip]) {
        m.rotation.x = Math.PI;
        m.position.y = -0.02;
        m.userData = { ...SOFT };
        m.raycast = () => {};
        fig.bones[B.handR].add(m);
      }
      return { ...p, fig, cahaya, on: new THREE.Color(p.warna) };
    });
    return { list, material };
  }, [n]);
  useEffect(
    () => () => {
      orang.list.forEach((p) => {
        disposeFigure(p.fig);
        p.cahaya.dispose();
      });
      orang.material.dispose();
    },
    [orang],
  );
  const last = useRef(-1);
  useFrame(({ camera, clock }) => {
    const g = root.current;
    if (!g) return;
    const d = Math.hypot(camera.position.x - PANGGUNG.x, camera.position.z - PANGGUNG.z);
    g.visible = d < 26 && camera.position.y < 22;
    if (!g.visible) return;
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    // Jauh: cukup ±15 kali per detik.
    if (d > 9 && t - last.current < 0.066 && t > last.current) return;
    last.current = t;
    const k = nyalaRef.current.laut;
    const beat = (t * 72) / 60;
    for (const p of orang.list) {
      poseReset(p.fig);
      poseBreath(p.fig, t, p.seed);
      poseBounce(p.fig, beat + p.seed * 0.02, 0.35 * k);
      posePenlight(p.fig, beat + p.seed * 0.03, 0.25 + 0.75 * k);
      p.cahaya.color.copy(REDUP).lerp(p.on, k).multiplyScalar(0.8 + k * (0.3 + 0.5 * night));
    }
  });
  return (
    <group ref={root}>
      {orang.list.map((p) => (
        <group key={p.seed} position={[p.x, 0, p.z]} rotation={[0, p.yaw, 0]} userData={{ walkActor: 0.13, noBatch: true }}>
          <primitive object={p.fig.mesh} scale={p.fig.m.scale} />
        </group>
      ))}
    </group>
  );
}

const BOHLAM_GEO = new THREE.SphereGeometry(0.021, 7, 5);
const KERUCUT = (() => {
  const g = new THREE.CylinderGeometry(0.07, 0.62, 3.6, 20, 1, true).translate(0, -1.8, 0);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.fill(clamp01(1 + g.attributes.position.getY(i) / 3.6) ** 1.4, i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
})();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const _t = new THREE.Vector3();
const _e = new THREE.Euler();
const TURUN = new THREE.Vector3(0, -1, 0);

/** Matriks satu lightstick yang tertancap; k 0 = belum ada, 1 = berdiri penuh. */
const tancap = (p, k) => _m.compose(_p.set(p.x, p.y, p.z), _q.setFromEuler(_e.set((p.r - 0.5) * 0.3, p.r * 6, (0.5 - p.r) * 0.24)), _s.setScalar(Math.max(1e-4, k * (0.8 + 0.25 * p.r))));

function PanggungTerakhir({ lite }) {
  const read = useBaca();
  const mulai = useSyncExternalStore(subscribeMulai, getMulai);
  const night = nightOf(useTownHour());
  const nyala = read.has(NYALA_ID);
  const bagian = jumlahCahaya(read) / CAHAYA.length;
  const laut = useMemo(() => lautan(lite ? 130 : 280), [lite]);
  const titik = useMemo(() => bohlam(), []);
  const mats = useMemo(
    () => ({
      stick: new THREE.MeshBasicMaterial({ toneMapped: false }),
      bohlam: new THREE.MeshBasicMaterial({ toneMapped: false }),
      sorot: new THREE.MeshBasicMaterial({ color: '#ffc9b8', vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const stick = useRef();
  const grip = useRef();
  const lampu = useRef();
  const kerucut = useRef();
  const nyalaRef = useRef({ laut: 0 });
  const st = useRef({ kunci: '', selesai: false });

  useLayoutEffect(() => {
    _q.identity();
    laut.forEach((p, i) => {
      tancap(p, 1);
      stick.current.setMatrixAt(i, _m);
      grip.current.setMatrixAt(i, _m);
      stick.current.setColorAt(i, REDUP);
    });
    titik.forEach((p, i) => {
      lampu.current.setMatrixAt(i, _m.makeTranslation(...p));
      lampu.current.setColorAt(i, REDUP);
    });
    LAMPU.forEach((l, i) => {
      _t.set(l.s * -0.6 * (i % 3) + l.s * 0.2, H, 0.2 + 0.35 * (i % 3) + PANGGUNG_Z).sub(_p.set(...l.p)).normalize();
      kerucut.current.setMatrixAt(i, _m.compose(_p, _q.setFromUnitVectors(TURUN, _t), _s.setScalar(1)));
    });
    for (const r of [stick, grip, lampu, kerucut]) {
      r.current.instanceMatrix.needsUpdate = true;
      r.current.computeBoundingSphere();
    }
    st.current.kunci = '';
  }, [laut, titik]);

  useFrame(({ clock }) => {
    const kunci = `${nyala}|${mulai}|${bagian}|${night.toFixed(2)}`;
    const s = st.current;
    if (s.kunci !== kunci) {
      s.kunci = kunci;
      s.selesai = false;
    }
    const e = !nyala ? 0 : isMotionOff() || !mulai ? 99 : (performance.now() - mulai) / 1000;
    if (kerucut.current) kerucut.current.visible = mats.sorot.opacity > 0.002;
    if (nyala && e >= 9 && !isMotionOff()) mats.sorot.opacity = bagian * (0.045 + 0.075 * night) * (0.93 + 0.07 * Math.sin(clock.elapsedTime * 1.3));
    if (s.selesai) return;
    // Lautan menyala dari depan ke belakang, lalu bohlam kelopak, lalu lampu sorot.
    const n = Math.round(laut.length * bagian);
    laut.forEach((p, i) => {
      const k = i < n ? clamp01((e - (i / laut.length) * 4) / 0.5) : 0;
      _c.copy(REDUP).lerp(_t2.set(WARNA[p.c]), k);
      stick.current.setColorAt(i, _c.multiplyScalar(0.75 + k * (0.3 + 0.55 * night)));
      // Lightstick baru muncul saat cahayanya datang.
      tancap(p, k);
      stick.current.setMatrixAt(i, _m);
      grip.current.setMatrixAt(i, _m);
    });
    stick.current.instanceMatrix.needsUpdate = true;
    grip.current.instanceMatrix.needsUpdate = true;
    stick.current.instanceColor.needsUpdate = true;
    const nb = Math.round(titik.length * bagian);
    titik.forEach((p, i) => {
      const k = i < nb ? clamp01((e - 3.5 - (i / titik.length) * 2.5) / 0.4) : 0;
      _c.copy(REDUP).lerp(_t2.set('#ffe2b8'), k);
      lampu.current.setColorAt(i, _c.multiplyScalar(0.8 + k * (0.4 + 0.6 * night)));
    });
    lampu.current.instanceColor.needsUpdate = true;
    nyalaRef.current.laut = clamp01((e - 0.4) / 2);
    mats.sorot.opacity = clamp01((e - 6.5) / 2.5) * bagian * (0.045 + 0.075 * night);
    if (e === 0 || e >= 9) s.selesai = true;
  });

  const noRay = { raycast: () => null, userData: SOFT };
  return (
    <group position={[PANGGUNG.x, 0, PANGGUNG.z]} rotation={[0, PANGGUNG.rotY, 0]}>
      <group position={[0, 0, PANGGUNG_Z]}>
        <BakedPiece name="PanggungAkhir" />
      </group>
      <instancedMesh ref={stick} args={[STICK, mats.stick, laut.length]} {...noRay} />
      <instancedMesh ref={grip} args={[GRIP, GRIP_MAT, laut.length]} {...noRay} />
      <instancedMesh ref={lampu} args={[BOHLAM_GEO, mats.bohlam, titik.length]} {...noRay} />
      <instancedMesh ref={kerucut} args={[KERUCUT, mats.sorot, LAMPU.length]} renderOrder={3} {...noRay} />
      <Penonton n={lite ? 8 : 16} nyalaRef={nyalaRef} night={night} />
    </group>
  );
}
const _t2 = new THREE.Color();

export default function JalanKonser({ Model, lite }) {
  const read = useBaca();
  const terang = 0.95 + 0.6 * nightOf(useTownHour());
  return (
    <>
      <Model name="kisah-panggung" relief={false}>
        {KONSER.map((k) => (
          <Papan key={k.id} k={k} nyala={read.has(k.id)} terang={terang} />
        ))}
        <Papan k={KONSER_AKHIR} nyala={read.has(NYALA_ID)} terang={terang} />
        {PENUNJUK.map((p) => (
          <Penunjuk key={p.id} p={p} />
        ))}
        <PapanKota />
        <PanggungTerakhir lite={lite} />
      </Model>
      <Model name="kisah-kota" relief={false}>
        {KOTA.map((k) => (
          <Kota key={k.id} k={k} />
        ))}
      </Model>
    </>
  );
}
