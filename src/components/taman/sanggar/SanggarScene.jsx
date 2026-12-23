/**
 * Ruang dalam Sanggar Tari. Kayu dan perabotnya dari scripts/blender/sanggar.py.
 * Cerminnya bukan pantulan sungguhan: ruangan yang sama digambar sekali lagi
 * terbalik di baliknya, jadi murah, dan di sana bisa ada yang tidak ada di
 * sini: selendang yang menari tanpa penari, lalu lautan lightstick.
 */
import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { playSfx } from '../../../lib/townSfx';
import { playTrainSfx } from '../../../lib/trainSfx';
import EyeLevelControls from '../kit/EyeLevelControls';
import KameraTitik from '../kit/KameraTitik';
import RuangSentuh from '../kit/RuangSentuh';
import { pisahGeometri } from '../kit/pisahGeometri';
import { makeRng } from '../kit/rng';
import { buatTitikLembut } from '../kit/titikLembut';
import { ModelBoundary, useBakedModel } from '../peta/BakedModel';
import { RIBBON_GEO, ribbonMat } from '../peta/linimasa/bandungHidup';
import { BENDA_LUCU, CERMIN, EYE, LAMPU, MASUK, PENARI, PERLU, POLA, PUTARAN, RUANG, WAKTU, POT, adegan, gerak, pantul, teksRamai } from './layout';

const noRay = { raycast: () => null };
const STICK_WARNA = ['#ff5d8f', '#ff9ec0', '#fff0d8', '#ffb35c'];
const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

// ------------------------------------------------------------ ruangan dan pantulannya

const PUKUL = ['dang', 'dut', 'pak'];
let pukulan = 0;
const BUNYI = {
  gong: () => playTrainSfx('gong', 1, 0.2),
  kendang: () => playTrainSfx('kendang', 1, 0.3, PUKUL[pukulan++ % 3]),
  sepatu: () => {
    playSfx('tap');
    setTimeout(() => playTrainSfx('kendang', 0.5, 0, 'pak'), 170);
  },
  mahkota: () => playSfx('chime'),
  tas: () => playSfx('tap'),
};

function Ruangan({ isMobile, onSiap, sentuh }) {
  const { geo, map } = useBakedModel('sanggar', isMobile ? 'sanggar-m' : 'sanggar');
  const { sisa, benda } = useMemo(() => {
    const { sisa: s, potong } = pisahGeometri(geo.RuangSanggar, BENDA_LUCU);
    return { sisa: s, benda: BENDA_LUCU.map((b) => ({ ...b, geo: potong[b.id], bunyi: BUNYI[b.id.split('-')[0]] ?? (() => playSfx('paperSlide')) })) };
  }, [geo]);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ map, roughness: 0.72, side: THREE.DoubleSide }), [map]);
  useEffect(
    () => () => {
      benda.forEach((b) => b.geo.dispose());
      sisa.dispose();
    },
    [benda, sisa],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => onSiap(), [onSiap]);
  return (
    <>
      <mesh geometry={sisa} castShadow receiveShadow {...noRay}>
        <meshStandardMaterial map={map} roughness={0.72} />
      </mesh>
      <mesh geometry={sisa} position={[0, 0, 2 * CERMIN.z]} scale={[1, 1, -1]} castShadow receiveShadow {...noRay}>
        <meshStandardMaterial map={map} roughness={0.72} />
      </mesh>
      <RuangSentuh ruang="sanggar" benda={benda} material={material} cermin={CERMIN.z} pot={POT} {...sentuh} />
      <mesh geometry={geo.CerminSanggar} receiveShadow {...noRay}>
        <meshStandardMaterial map={map} roughness={0.7} />
      </mesh>
    </>
  );
}

/** Bila model gagal dimuat: lantai polos di kedua sisi, latihannya tetap jalan. */
const RuangPolos = () => (
  <mesh position={[0, -0.03, CERMIN.z]} {...noRay}>
    <boxGeometry args={[9, 0.06, 17]} />
    <meshStandardMaterial color="#a9764a" />
  </mesh>
);

/** Kaca: selapis tipis kebiruan dengan kilau miring. */
const KACA = (() => {
  const c = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (!c) return null;
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(205,222,232,0.07)';
  g.fillRect(0, 0, 512, 160);
  for (const [x, w, a] of [[70, 34, 0.09], [122, 10, 0.07], [330, 52, 0.07], [402, 12, 0.06]]) {
    const l = g.createLinearGradient(x, 0, x + w, 0);
    l.addColorStop(0, 'rgba(255,255,255,0)');
    l.addColorStop(0.5, `rgba(255,255,255,${a})`);
    l.addColorStop(1, 'rgba(255,255,255,0)');
    g.setTransform(1, 0, -0.45, 1, 40, 0);
    g.fillStyle = l;
    g.fillRect(x, 0, w, 160);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
function Kaca({ waktu }) {
  const mat = useRef();
  // Kilaunya dari jendela, jadi ikut redup bersama sore.
  useFrame(() => {
    mat.current.opacity = 0.04 + 0.7 * waktu.current.sore;
  });
  return (
    <mesh position={[0, (CERMIN.y0 + CERMIN.y1) / 2, CERMIN.z + 0.01]} renderOrder={6} {...noRay}>
      <planeGeometry args={[2 * CERMIN.x, CERMIN.y1 - CERMIN.y0]} />
      <meshBasicMaterial ref={mat} map={KACA} transparent depthWrite={false} />
    </mesh>
  );
}

/** Pemandangan jendela: langit sore dan punggung bukit berlapis. */
const BUKIT = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 320;
  const g = c.getContext('2d');
  const l = g.createLinearGradient(0, 0, 0, 250);
  l.addColorStop(0, '#e79a68');
  l.addColorStop(0.55, '#f6bd80');
  l.addColorStop(1, '#fbdcae');
  g.fillStyle = l;
  g.fillRect(0, 0, 1024, 320);
  [['#c98f78', 172, 34, 0.9], ['#9a7a63', 204, 26, 2.3], ['#5f7a4c', 236, 18, 4.1], ['#42603a', 262, 10, 5.6]].forEach(([w, y, a, f]) => {
    g.fillStyle = w;
    g.beginPath();
    g.moveTo(0, 320);
    for (let x = 0; x <= 1024; x += 8) g.lineTo(x, y - a * (0.6 * Math.sin(x * 0.0092 + f) + 0.4 * Math.sin(x * 0.023 + f * 2)));
    g.lineTo(1024, 320);
    g.fill();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

// ------------------------------------------------------------ cahaya

/** Matahari sore lewat jendela kiri. Arahnya tanpa z, jadi pantulannya ikut benar. */
function Cahaya({ waktu, siap }) {
  const r = useRef({});
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(1.2, 0, CERMIN.z);
    return o;
  }, []);
  const langit = useMemo(() => new THREE.MeshBasicMaterial({ map: BUKIT, side: THREE.DoubleSide }), []);
  const bohlam = useMemo(() => new THREE.MeshBasicMaterial(), []);
  useEffect(
    () => () => {
      langit.dispose();
      bohlam.dispose();
    },
    [langit, bohlam],
  );
  useEffect(() => {
    const s = r.current.matahari.shadow;
    s.autoUpdate = false;
    s.needsUpdate = true;
  }, [siap]);
  const set = (k) => (o) => {
    r.current[k] = o;
  };
  useFrame(() => {
    const { sore, stick } = waktu.current;
    const L = r.current;
    if (!L.hemi || !L.matahari) return;
    L.hemi.intensity = 0.06 + 1.15 * sore + 0.05 * stick;
    L.matahari.intensity = 4.2 * sore;
    L.a.intensity = L.b.intensity = 5 * sore;
    L.laut.intensity = 6 * stick;
    langit.color.setRGB(0.1 + 1.0 * sore, 0.09 + 0.92 * sore, 0.16 + 0.74 * sore);
    bohlam.color.setRGB(0.1 + 1.3 * sore, 0.07 + 0.95 * sore, 0.05 + 0.55 * sore);
  });
  return (
    <>
      <hemisphereLight ref={set('hemi')} args={['#fff0da', '#8a5c3c', 1]} />
      <directionalLight ref={set('matahari')} position={[-9, 6.4, CERMIN.z]} target={target} color="#ffc48a" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-8.8, 8.8, 5, -5, 0.5, 20]} />
      </directionalLight>
      <primitive object={target} />
      {/* Atap rapat di atas papan langit-langit, supaya matahari hanya lewat jendela. */}
      <mesh position={[0, 3.3, CERMIN.z]} castShadow {...noRay}>
        <boxGeometry args={[9.6, 0.1, 17.4]} />
        <meshBasicMaterial color="#1a110c" />
      </mesh>
      <pointLight ref={set('a')} position={[0, 2.3, 0.4]} color="#ffd2a0" distance={9} decay={1.8} />
      <pointLight ref={set('b')} position={[0, 2.3, pantul(0.4)]} color="#ffd2a0" distance={9} decay={1.8} />
      <pointLight ref={set('laut')} position={[0, 1.9, pantul(2.6)]} color="#ff9cb8" distance={8} decay={1.5} />
      {[1, -1].map((s) => (
        <mesh key={s} position={[-RUANG.x - 0.55, 1.7, s > 0 ? 0.25 : pantul(0.25)]} rotation={[0, Math.PI / 2, 0]} material={langit} {...noRay}>
          <planeGeometry args={[8.4, 2.6]} />
        </mesh>
      ))}
      {LAMPU.flatMap((z) => [z, pantul(z)]).map((z) => (
        <mesh key={z} position={[0, 2.44, z]} material={bohlam} {...noRay}>
          <sphereGeometry args={[0.055, 14, 10]} />
        </mesh>
      ))}
    </>
  );
}

// ------------------------------------------------------------ selendang

const TINGGI = 1.32;
function Selendang({ p, i, waktu }) {
  const ref = useRef();
  const mats = useMemo(() => [ribbonMat(-1, p.warna), ribbonMat(1, p.warna)], [p.warna]);
  const st = useRef({ t: 3.2 + i * 0.35, k: 0, lift: 0 });
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  useFrame((_, delta) => {
    const s = st.current;
    const w = waktu.current;
    const dt = Math.min(delta, 0.05);
    const ada = w.latihan && w.n >= p.saat;
    s.k += ((ada ? 1 : 0) - s.k) * (1 - Math.exp(-dt * 2.4));
    ref.current.visible = s.k > 0.01;
    if (!ref.current.visible) return;
    s.lift += (Math.max(w.hentak, w.ramai ? 0.8 : 0) - s.lift) * Math.min(1, dt * 4);
    if (!isMotionOff()) s.t += dt * (0.75 + 1.1 * s.lift);
    ref.current.scale.setScalar(TINGGI * s.k);
    for (const m of mats) {
      m.uniforms.uT.value = s.t;
      m.uniforms.uLift.value = s.lift;
      m.uniforms.uNight.value = 1 - w.sore;
    }
  });
  return (
    <group ref={ref} position={[p.x, 0, pantul(p.z)]} visible={false}>
      {mats.map((m, j) => (
        <mesh key={j} geometry={RIBBON_GEO} material={m} frustumCulled={false} {...noRay} />
      ))}
    </group>
  );
}

// ------------------------------------------------------------ lightstick di cermin

const STICK = new THREE.CapsuleGeometry(0.02, 0.17, 3, 8);
function LautanStick({ waktu, isMobile }) {
  const batang = useRef();
  const pendar = useRef();
  const peta = useMemo(() => buatTitikLembut(), []);
  const { asal, geo, mat } = useMemo(() => {
    const rng = makeRng(1810);
    const n = isMobile ? 60 : 130;
    const a = Array.from({ length: n }, (_, i) => {
      const z = 0.4 + (i / n) * 3.4;
      return { x: (rng() - 0.5) * 8, y: 1.15 + rng() * 0.35 + z * 0.14, z: pantul(z), f: rng() * 0.5, w: new THREE.Color(STICK_WARNA[Math.floor(rng() * 4)]), d: rng() };
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(a.flatMap((p) => [p.x, p.y, p.z]), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(a.flatMap((p) => p.w.toArray()), 3));
    return { asal: a, geo: g, mat: new THREE.MeshBasicMaterial({ toneMapped: false }) };
  }, [isMobile]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
      peta.dispose();
    },
    [geo, mat, peta],
  );
  useLayoutEffect(() => {
    asal.forEach((p, i) => batang.current.setColorAt(i, p.w));
    batang.current.instanceColor.needsUpdate = true;
  }, [asal]);
  useFrame(({ clock }) => {
    const k = waktu.current.stick;
    const on = k > 0.005;
    batang.current.visible = pendar.current.visible = on;
    if (!on) return;
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    const pos = geo.attributes.position;
    asal.forEach((p, i) => {
      const a = Math.sin(t * 3.5 + p.f) * 0.32;
      const s = Math.min(1, Math.max(0, k * 2 - p.d));
      const x = p.x - Math.sin(a) * 0.35;
      _m.compose(_v.set(x, p.y, p.z), _q.setFromEuler(_e.set(0, 0, a)), new THREE.Vector3(s, s, s));
      batang.current.setMatrixAt(i, _m);
      pos.setXYZ(i, x, s > 0 ? p.y : -50, p.z);
    });
    batang.current.instanceMatrix.needsUpdate = true;
    pos.needsUpdate = true;
    mat.color.setScalar(1.5 * k);
    pendar.current.material.opacity = 0.5 * k;
  });
  return (
    <>
      <instancedMesh ref={batang} args={[STICK, mat, asal.length]} frustumCulled={false} visible={false} {...noRay} />
      <points ref={pendar} geometry={geo} frustumCulled={false} visible={false} renderOrder={4} {...noRay}>
        <pointsMaterial map={peta} size={0.8} vertexColors transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}

// ------------------------------------------------------------ irama dan urutan

/** Memajukan waktu, membunyikan kendang, dan mengabari halaman. */
function Pengiring({ waktu, onTeks, onSelesai }) {
  useFrame((_, delta) => {
    const w = waktu.current;
    const dt = Math.min(delta, 0.1);
    w.hentak = Math.max(0, w.hentak - dt * 0.9);
    if (w.latihan && !w.selesai) {
      w.t += dt;
      const langkah = Math.floor(w.t / (PUTARAN / POLA.length));
      if (langkah !== w.langkah) {
        w.langkah = langkah;
        const p = POLA[langkah % POLA.length];
        const redup = w.akhir > WAKTU.redup ? Math.max(0, 1 - (w.akhir - WAKTU.redup) / 3) : 1;
        if (p && redup > 0.05) playTrainSfx('kendang', (p === 'pak' ? 0.55 : 0.9) * redup, 0.3, p);
      }
    }
    if (w.n >= PERLU || w.lewati) {
      if (w.akhir < 0) {
        w.akhir = 0;
        w.ramai = true;
        playTrainSfx('gong', 0.9, 0.3);
      }
      if (!w.selesai) w.akhir += dt;
      const teks = w.selesai ? null : teksRamai(w.akhir);
      if (teks !== w.teks) {
        w.teks = teks;
        onTeks(teks);
      }
      if (w.akhir >= WAKTU.selesai && !w.kabari) {
        w.kabari = true;
        onSelesai();
      }
    }
    const a = adegan(w.selesai ? -1 : w.akhir);
    const h = 1 - Math.exp(-dt * 1.4);
    // Sesudah cahaya diambil: sore kembali, cerminnya kembali seperti biasa.
    w.sore = w.selesai ? w.sore + (1 - w.sore) * h : a.sore;
    w.stick = w.selesai ? w.stick + (0 - w.stick) * h : a.stick;
  });
  return null;
}

export default function SanggarScene({ isMobile, waktu, titikRef, viewMode, joystickRef, lookRef, onTeks, onSelesai, sentuh }) {
  const [siap, setSiap] = React.useState(false);
  const onSiap = React.useCallback(() => setSiap(true), []);
  const jalan = (nx, nz, x, z) => (titikRef.current.titik ? [x, z] : gerak(nx, nz, x, z));
  return (
    <>
      <color attach="background" args={['#1a110c']} />
      <Pengiring waktu={waktu} onTeks={onTeks} onSelesai={onSelesai} />
      <Cahaya waktu={waktu} siap={siap} />
      <Suspense fallback={null}>
        <ModelBoundary name="sanggar" fallback={<RuangPolos />}>
          <Ruangan isMobile={isMobile} onSiap={onSiap} sentuh={sentuh} />
        </ModelBoundary>
      </Suspense>
      {PENARI.map((p, i) => (
        <Selendang key={i} p={p} i={i} waktu={waktu} />
      ))}
      <LautanStick waktu={waktu} isMobile={isMobile} />
      <Kaca waktu={waktu} />
      <EyeLevelControls viewMode={viewMode} joystickRef={joystickRef} lookRef={lookRef} heightAt={() => 0} eye={EYE} stand={MASUK} constrain={jalan} pitchMin={-0.9} pitchMax={0.9} fovBase={62} devName="sanggar" />
      <KameraTitik titikRef={titikRef} eye={EYE} />
    </>
  );
}
