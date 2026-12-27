/**
 * Kebiasaan orang di Bandung, bukan bangunannya: pengamen di Braga (lagu
 * karangan sendiri), tungku surabi, warung jagung bakar di puncak gunung, dan
 * jajanan yang benar-benar dipegang pengunjung (jajan.js).
 */
import React, { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { merge } from '../../kit/geometry';
import { useTownHour, townHour } from '../dayClock';
import { kabari } from '../walk/jelajah';
import { batuLit } from './airBandung';
import { BAMBU, BULB, Banyak, PAPAN_GEO, SOFT, TIANG_GEO, WIRE, tali } from './bandungAlat';
import { DEK, WARUNG, bandungH, bandungToWorld, worldToBandung } from './bandung';
import { lampLit, uNight } from './cahayaBandung';
import { SURABI, WARGA, adaPada } from './daftarWarga';
import { JEDA_SUAP, PENJUAL, getJajan, lepasJajan, subscribeJajan, suap } from './jajan';
import { Uap } from './JejakKecil';
import { NamaLapak } from './PasarMuter';
import { LAGU_BRAGA, LAMA_BRAGA, gitar } from './laguBraga';

const noRay = () => null;
const PADAT = {};
const warnai = (g, w) => {
  const c = new THREE.Color(w);
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
};
const KEEP = ['position', 'normal', 'color'];
const CAMPUR = lampLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
const KAYU = batuLit('#7a5236', 0.8);
const TUA = batuLit('#5a3b28', 0.85);
const LIAT = batuLit('#a4603c', 0.9);
const ARANG = batuLit('#2a2422', 0.95);
const TERPAL = batuLit('#c9572f', 0.85);
const TERPAL_B = batuLit('#f0e4c6', 0.85);
const bara = () => new THREE.MeshStandardMaterial({ color: '#3a1a10', emissive: '#ff5a1c', emissiveIntensity: 1.4, roughness: 1 });

/** Bara yang bernapas pelan. */
function useBara() {
  const m = useMemo(() => bara(), []);
  useEffect(() => () => m.dispose(), [m]);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    m.emissiveIntensity = 1.3 + 0.35 * Math.sin(t * 2.1) + 0.2 * Math.sin(t * 5.3);
  });
  return m;
}

const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const HIT_GEO = new THREE.BoxGeometry(1, 1, 1);
const HINT_MEJA = { ...SOFT, walkHint: 'Sapa dan jajan' };
/** Menyentuh meja dagangan sama dengan menyapa penjualnya. */
function MejaJajan({ id, position, scale }) {
  return (
    <mesh
      geometry={HIT_GEO}
      material={HIT_MAT}
      position={position}
      scale={scale}
      userData={HINT_MEJA}
      onClick={(e) => {
        if (e.delta > 6 || e.distance > 6) return;
        PENJUAL.get(id)?.(e);
      }}
    />
  );
}

// ------------------------------------------------------------ pengamen

const PENGAMEN = WARGA.find((w) => w.id === 'pengamen');
function Pengamen() {
  const camera = useThree((s) => s.camera);
  const st = useRef({ sejak: -1e9, timers: [], p: new THREE.Vector3() });
  useEffect(() => {
    const s = st.current;
    return () => {
      s.timers.forEach(clearTimeout);
      gitar.sampai = 0;
    };
  }, []);
  useFrame(({ clock }) => {
    const s = st.current;
    const kini = clock.elapsedTime;
    gitar.kini = kini;
    const p = worldToBandung(camera.position.x, camera.position.z);
    const dekat = camera.position.y < 1.4 && Math.hypot(p.x - PENGAMEN.di[0], p.z - PENGAMEN.di[1]) < 3.4;
    // Satu lagu tiap kali didekati, lalu istirahat; diam kalau tab disembunyikan.
    if (!dekat || kini - s.sejak < LAMA_BRAGA + 24 || document.hidden || !adaPada(PENGAMEN.jam, townHour())) return;
    s.sejak = kini;
    gitar.sampai = kini + LAMA_BRAGA;
    s.timers = LAGU_BRAGA.map(([at, f, k = 1]) =>
      setTimeout(() => {
        if (document.hidden) return;
        const w = bandungToWorld(...PENGAMEN.di);
        const q = trainSfxSpace(camera, s.p.set(w.x, 0.5, w.z), 8);
        playTrainSfx('petik', q.level * k, q.pan, f);
      }, at * 1000),
    );
  });
  // Tas gitar terbuka di trotoar, isinya beberapa bunga dan surat kecil, bukan uang.
  const [x, z] = [PENGAMEN.di[0] - 0.24, PENGAMEN.di[1] - 0.14];
  const tas = useMemo(
    () => merge(
      [
        warnai(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 20).scale(1, 1, 0.8), '#3a2a24'),
        warnai(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20).translate(0.17, 0, 0), '#3a2a24'),
        warnai(new THREE.BoxGeometry(0.3, 0.05, 0.075).translate(0.36, 0, 0), '#3a2a24'),
        warnai(new THREE.CylinderGeometry(0.11, 0.11, 0.004, 20).scale(1, 1, 0.8).translate(0, 0.026, 0), '#8f2f36'),
        warnai(new THREE.CylinderGeometry(0.083, 0.083, 0.004, 20).translate(0.17, 0.026, 0), '#8f2f36'),
        warnai(new THREE.BoxGeometry(0.28, 0.004, 0.05).translate(0.36, 0.026, 0), '#8f2f36'),
        ...[[0, 0.02, '#f2b83c'], [0.06, -0.03, '#f4efe4'], [-0.05, -0.02, '#e9839a'], [0.17, 0.02, '#f2b83c']].map(([a, b, w]) => warnai(new THREE.SphereGeometry(0.016, 8, 6).scale(1, 0.5, 1).translate(a, 0.034, b), w)),
        warnai(new THREE.BoxGeometry(0.06, 0.004, 0.042).rotateY(0.4).translate(0.12, 0.031, -0.03), '#f7f1e0'),
      ],
      KEEP,
    ),
    [],
  );
  return <mesh geometry={tas} material={CAMPUR} position={[x, 0.066, z]} rotation={[0, Math.PI - 0.06, 0]} scale={0.8} receiveShadow userData={SOFT} raycast={noRay} />;
}

// ------------------------------------------------------------ tungku surabi

const di = (l, x, y, z) => [l.x + Math.cos(l.r) * x + Math.sin(l.r) * z, y, l.z - Math.sin(l.r) * x + Math.cos(l.r) * z];
const TUNGKU_X = [-0.36, 0, 0.36];
const TUNGKU_GEO = new THREE.CylinderGeometry(0.135, 0.11, 0.2, 18);
const WAJAN_GEO = new THREE.SphereGeometry(0.115, 18, 8, 0, 6.2832, Math.PI * 0.62, Math.PI * 0.38);
const TUTUP_GEO = merge([new THREE.SphereGeometry(0.105, 18, 8, 0, 6.2832, 0, Math.PI * 0.42).scale(1, 0.8, 1), new THREE.SphereGeometry(0.02, 8, 6).translate(0, 0.095, 0)], ['position', 'normal']);
const KUE_GEO = new THREE.CylinderGeometry(0.06, 0.05, 0.022, 16);
const PUTIH_KUE = batuLit('#f4ead2', 0.7);
const HANGUS = batuLit('#9a6a34', 0.8);
const DAUN = batuLit('#4f7a3a', 0.75);
const MULUT_GEO = new THREE.CircleGeometry(0.042, 14);

function TungkuSurabi({ malam }) {
  const m = useBara();
  const S = SURABI;
  const y0 = 0.2;
  const l = useMemo(() => ({
    meja: [{ p: di(S, 0, 0.09, 0), s: [1.2, 0.18, 0.36], c: 0.9 }, { p: di(S, 0.86, 0.17, 0.04), s: [0.42, 0.03, 0.34], c: 1 }, ...[[0.7, -0.08], [1.02, -0.08], [0.7, 0.16], [1.02, 0.16]].map(([x, z]) => ({ p: di(S, x, 0.08, z), s: [0.03, 0.16, 0.03], c: 0.8 })), { p: di(S, 0, 0.09, -0.44), s: [0.3, 0.18, 0.22], c: 0.75 }],
    tiang: [[-0.68, 0.2], [0.68, 0.2], [-0.68, -0.68], [0.68, -0.68]].map(([x, z]) => ({ p: di(S, x, 0.62 + (z < 0 ? 0.06 : 0), z), s: [0.016, z < 0 ? 1.36 : 1.24, 0.016] })),
    atap: Array.from({ length: 6 }, (_, i) => ({ p: di(S, -0.65 + 0.26 * i, 1.31, -0.2), r: [-0.13, 0, 0], s: [0.26, 0.015, 1.16] })),
    tungku: TUNGKU_X.map((x) => ({ p: di(S, x, y0 + 0.08, 0) })),
    wajan: TUNGKU_X.map((x) => ({ p: di(S, x, y0 + 0.27, 0) })),
    tutup: TUNGKU_X.slice(0, 2).map((x, i) => ({ p: di(S, x, y0 + 0.17 + 0.012 * i, i ? 0.02 : 0), r: [0.1 * i, 0, 0] })),
    mulut: TUNGKU_X.map((x) => ({ p: di(S, x, y0 + 0.055, 0.125), r: [0, S.r, 0] })),
    kue: [[0.36, y0 + 0.175, 0], [0.78, 0.2, 0], [0.92, 0.2, 0.06], [0.84, 0.222, 0.05], [0.94, 0.2, -0.07]].map((p) => ({ p: di(S, ...p) })),
  }), [S]);
  return (
    <group name="tungku-surabi">
      <Banyak geometry={PAPAN_GEO} material={KAYU} list={l.meja} castShadow userData={PADAT} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={l.tiang} userData={PADAT} />
      <Banyak geometry={PAPAN_GEO} material={TERPAL} list={l.atap.filter((_, i) => i % 2 === 0)} castShadow userData={{ walkIgnore: true }} />
      <Banyak geometry={PAPAN_GEO} material={TERPAL_B} list={l.atap.filter((_, i) => i % 2)} castShadow userData={{ walkIgnore: true }} />
      <Banyak geometry={TUNGKU_GEO} material={LIAT} list={l.tungku} castShadow />
      <Banyak geometry={WAJAN_GEO} material={ARANG} list={l.wajan} />
      <Banyak geometry={TUTUP_GEO} material={LIAT} list={l.tutup} />
      <Banyak geometry={MULUT_GEO} material={m} list={l.mulut} />
      <Banyak geometry={KUE_GEO} material={PUTIH_KUE} list={l.kue} />
      <Banyak geometry={KUE_GEO} material={HANGUS} list={useMemo(() => l.kue.map((k) => ({ p: [k.p[0], k.p[1] - 0.004, k.p[2]], s: [1.05, 0.8, 1.05] })), [l])} />
      <mesh geometry={TIANG_GEO} material={DAUN} position={di(S, 0.86, 0.188, 0.02)} scale={[0.15, 0.006, 0.13]} raycast={noRay} userData={SOFT} />
      <MejaJajan id="surabi" position={di(S, 0.15, 0.3, 0.02)} scale={[1.75, 0.6, 0.46]} />
      <NamaLapak l={{ ...S, nama: 'Surabi' }} di={[0, 1.12, 0.36]} skala={0.95} />
      <mesh material={BULB} position={di(S, 0.2, 1.18, -0.1)} raycast={noRay} userData={SOFT}>
        <sphereGeometry args={[0.034, 10, 8]} />
      </mesh>
      <Uap night={malam} sumber={useMemo(() => [[...di(S, 0.36, 0.42, 0), 0.06, 0.6, 0.17, 12, 0.12], [...di(S, -0.18, 0.44, 0), 0.22, 0.8, 0.24, 14, 0.09]], [S])} />
    </group>
  );
}

// ------------------------------------------------------------ dek puncak dan warungnya

const W = WARUNG;
const LANTAI = DEK.y + 0.02;
const [X0, X1] = [W.x - W.hx, DEK.x + 0.65];
/** Garis pagar: dek lama, lalu teras warung; bagian tangga dan sambungannya terbuka. */
const GARIS = [[2.17, 3.79], [2.17, 4.25], [2.17, 4.71], [1.55, 4.71], [0.95, 4.71], [0.95, 4.91], [0.3, 4.91], [X0 + 0.04, 4.91], [X0 + 0.04, 4.22], [X0 + 0.04, 3.54], [0.3, 3.54], [0.87, 3.54], [0.87, 3.77]];
const DEK_KAYU = (() => {
  const papan = [];
  const tiang = [];
  const w = 0.105;
  const n = Math.round((X1 - X0) / w);
  for (let i = 0; i < n; i++) {
    const x = X0 + (i + 0.5) * ((X1 - X0) / n);
    const teras = x < 0.9;
    papan.push({ p: [x, LANTAI, teras ? W.z : DEK.z], s: [(X1 - X0) / n - 0.007, 0.03, teras ? 2 * W.hz : 1], c: 0.88 + 0.16 * Math.abs(Math.sin(i * 12.9)) });
  }
  // Di depan bangku pagarnya rendah, supaya lampu kota terlihat sambil duduk.
  const rendah = (x, z) => x < 0.9 && z > 4.2;
  for (const [x, z] of GARIS) {
    const t = rendah(x, z) ? 0.34 : 0.5;
    tiang.push({ p: [x, LANTAI - 0.01 + t / 2, z], s: [0.045, t, 0.045], c: 0.8 });
    const dasar = Math.min(LANTAI - 0.1, bandungH(x, z) - 0.15);
    tiang.push({ p: [x, (LANTAI + dasar) / 2 - 0.01, z], s: [0.055, LANTAI - dasar, 0.055], c: 0.62 });
  }
  const palang = GARIS.slice(1).flatMap(([x, z], i) => {
    const [a, b] = GARIS[i];
    const l = Math.hypot(x - a, z - b);
    return [rendah((x + a) / 2, (z + b) / 2) ? 0.29 : 0.45, 0.14].map((y) => ({ p: [(x + a) / 2, LANTAI + y, (z + b) / 2], r: [0, -Math.atan2(z - b, x - a), 0], s: [l, 0.03, 0.028], c: 0.95 }));
  });
  const balok = [3.62, 4.2, 4.8].map((z) => ({ p: [(X0 + 0.9) / 2, LANTAI - 0.05, z], s: [0.9 - X0, 0.06, 0.05], c: 0.6 }));
  return { papan, tiang, palang: [...palang, ...balok] };
})();
const JAGUNG_GEO = (() => {
  const biji = [];
  for (let k = 0; k < 11; k++) for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832 + (k % 2) * 0.31;
    const r = 0.021 * (1 - 0.35 * (k / 10) ** 3);
    const hangus = Math.sin(k * 5.1 + i * 2.3) > 0.45;
    biji.push(warnai(new THREE.SphereGeometry(0.0085, 5, 4).translate(Math.cos(a) * r, -0.06 + k * 0.0125, Math.sin(a) * r), hangus ? '#7a4a1c' : k % 3 ? '#f0b63c' : '#e8a22c'));
  }
  return merge(biji, KEEP);
})();
const BONGGOL_GEO = merge([warnai(new THREE.CylinderGeometry(0.012, 0.018, 0.14, 8), '#e4cf94'), warnai(new THREE.CylinderGeometry(0.0045, 0.0045, 0.12, 6).translate(0, -0.12, 0), '#a8804c')], KEEP);
const TEKO_GEO = merge([new THREE.SphereGeometry(0.075, 16, 10).scale(1, 0.85, 1), new THREE.CylinderGeometry(0.03, 0.045, 0.03, 12).translate(0, 0.07, 0), new THREE.CylinderGeometry(0.009, 0.015, 0.09, 8).rotateZ(-0.8).translate(0.095, 0.025, 0), new THREE.TorusGeometry(0.055, 0.007, 6, 14, Math.PI).translate(0, 0.075, 0)], ['position', 'normal']);
const BAJA = batuLit('#a9aca8', 0.35);

function WarungPuncak({ malam }) {
  const m = useBara();
  const l = useMemo(() => {
    const y = LANTAI + 0.015;
    const z = W.z - 0.24;
    const atas = [[X0 + 0.12, y + 1.12, W.z - 0.66], [0.8, y + 1.12, W.z - 0.66]];
    const depan = [[X0 + 0.12, y + 1.0, W.z - 0.02], [0.8, y + 1.0, W.z - 0.02]];
    return {
      meja: [
        { p: [W.x - 0.1, y + 0.36, z], s: [0.92, 0.03, 0.28], c: 1.1 },
        { p: [W.x - 0.1, y + 0.18, z + 0.11], s: [0.88, 0.34, 0.02], c: 0.85 },
        ...[-0.42, 0.42].map((x) => ({ p: [W.x - 0.1 + x, y + 0.18, z], s: [0.03, 0.36, 0.24], c: 0.75 })),
        // bangku panjang menghadap laut dan lampu kota
        { p: [W.x - 0.02, y + 0.19, W.z + 0.46], s: [1.02, 0.028, 0.2], c: 1.05 },
        ...[-0.42, 0.42].map((x) => ({ p: [W.x - 0.02 + x, y + 0.09, W.z + 0.46], s: [0.04, 0.18, 0.17], c: 0.75 })),
      ],
      tiang: [...atas, ...depan].map(([a, b, c]) => ({ p: [a, (b + y) / 2, c], s: [0.014, b - y, 0.014] })),
      atap: Array.from({ length: 5 }, (_, i) => ({ p: [X0 + 0.16 + 0.26 * i - 0.02, y + 1.07, W.z - 0.33], r: [0.18, 0, 0], s: [0.26, 0.014, 0.84] })),
      panggang: [{ p: [W.x - 0.28, y + 0.41, z], s: [0.36, 0.07, 0.2], c: 1 }],
      bara: [{ p: [W.x - 0.28, y + 0.447, z], s: [0.32, 0.006, 0.16] }],
      jagung: [-0.1, -0.03, 0.04, 0.11].map((x, i) => ({ p: [W.x - 0.28 + x, y + 0.475, z], r: [Math.PI / 2, 0, 0.1 * Math.sin(i * 4)] })),
      gelas: [0.24, 0.31, 0.27].map((x, i) => ({ p: [W.x - 0.02 + x, y + 0.41, z + [0.06, 0.02, -0.06][i]], s: [0.022, 0.065, 0.022] })),
      kabel: tali([X0 + 0.12, y + 1.0, W.z - 0.02], [2.17, y + 0.98, 4.71], 0.12, 0.004, 9).concat([]),
      bohlam: Array.from({ length: 7 }, (_, i) => {
        const t = (i + 0.5) / 7;
        return { p: [X0 + 0.12 + (2.05 - X0) * t, y + 1.0 - 0.02 * t - 0.12 * 4 * t * (1 - t) - 0.03, W.z - 0.02 + (4.71 - W.z + 0.02) * t] };
      }),
      ujung: [{ p: [2.17, y + 0.5, 4.71], s: [0.014, 1.0, 0.014] }],
    };
  }, []);
  const bandrek = useMemo(() => new THREE.MeshStandardMaterial({ color: '#a4622c', roughness: 0.2, transparent: true, opacity: 0.9 }), []);
  const bulat = useMemo(() => new THREE.SphereGeometry(0.026, 10, 8), []);
  useEffect(() => () => {
    bandrek.dispose();
    bulat.dispose();
  }, [bandrek, bulat]);
  return (
    <group name="warung-puncak">
      <Banyak geometry={PAPAN_GEO} material={KAYU} list={DEK_KAYU.papan} castShadow userData={{ walkIgnore: true }} />
      <Banyak geometry={PAPAN_GEO} material={TUA} list={DEK_KAYU.tiang} castShadow userData={PADAT} />
      <Banyak geometry={PAPAN_GEO} material={TUA} list={DEK_KAYU.palang} castShadow userData={PADAT} />
      <Banyak geometry={PAPAN_GEO} material={KAYU} list={l.meja} castShadow userData={PADAT} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={l.tiang} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={l.ujung} />
      <Banyak geometry={PAPAN_GEO} material={TERPAL} list={l.atap.filter((_, i) => i % 2 === 0)} userData={{ walkIgnore: true }} castShadow />
      <Banyak geometry={PAPAN_GEO} material={TERPAL_B} list={l.atap.filter((_, i) => i % 2)} userData={{ walkIgnore: true }} castShadow />
      <Banyak geometry={PAPAN_GEO} material={ARANG} list={l.panggang} />
      <Banyak geometry={PAPAN_GEO} material={m} list={l.bara} />
      <Banyak geometry={JAGUNG_GEO} material={CAMPUR} list={l.jagung} />
      <Banyak geometry={BONGGOL_GEO} material={CAMPUR} list={l.jagung} />
      <Banyak geometry={TIANG_GEO} material={bandrek} list={l.gelas} />
      <mesh geometry={TEKO_GEO} material={BAJA} position={[W.x + 0.12, LANTAI + 0.455, W.z - 0.26]} rotation={[0, 0.5, 0]} raycast={noRay} userData={SOFT} />
      <Banyak geometry={TIANG_GEO} material={WIRE} list={l.kabel} />
      <Banyak geometry={bulat} material={BULB} list={l.bohlam} />
      <MejaJajan id="warung-puncak" position={[W.x - 0.1, LANTAI + 0.3, W.z - 0.23]} scale={[0.98, 0.62, 0.32]} />
      <NamaLapak l={{ x: W.x - 0.1, z: W.z, r: 0, nama: 'Jagung & Bandrek' }} di={[0, LANTAI + 0.2, -0.105]} skala={0.72} />
      <Uap night={malam} sumber={useMemo(() => [[W.x - 0.28, LANTAI + 0.5, W.z - 0.24, 0.12, 0.6, 0.18, 14, 0.1], [W.x + 0.2, LANTAI + 0.55, W.z - 0.24, 0.02, 0.32, 0.1, 8, 0.12]], [])} />
    </group>
  );
}

// ------------------------------------------------------------ jajanan di tangan

const lingkaran = (r, n, fn) => Array.from({ length: n }, (_, i) => fn(r * Math.cos((i / n) * 6.2832 + 0.4), r * Math.sin((i / n) * 6.2832 + 0.4), i));
const TANGAN = {
  surabi: {
    dasar: merge([warnai(new THREE.CylinderGeometry(0.066, 0.05, 0.006, 18), '#4f7a3a'), warnai(new THREE.CylinderGeometry(0.05, 0.04, 0.005, 18).translate(0, 0.004, 0), '#6b9a4c')], KEEP),
    isi: [[-0.022, 0.012, 0.012], [0.024, 0.012, 0.01], [0, 0.013, -0.024], [0.002, 0.026, 0.002]].map(([x, y, z], i) =>
      merge([warnai(new THREE.CylinderGeometry(0.027, 0.023, 0.012, 16).translate(x, y, z), '#f6ecd4'), warnai(new THREE.CylinderGeometry(0.0285, 0.025, 0.008, 16).translate(x, y - 0.003, z), '#a8713a'), warnai(new THREE.CylinderGeometry(0.015, 0.018, 0.004, 12).translate(x, y + 0.007, z), i % 2 ? '#7a3f1c' : '#c98a3a')], KEEP),
    ),
  },
  cuanki: {
    dasar: merge([warnai(new THREE.CylinderGeometry(0.058, 0.032, 0.045, 20, 1, true), '#f3efe4'), warnai(new THREE.CylinderGeometry(0.032, 0.032, 0.004, 18).translate(0, -0.022, 0), '#f3efe4'), warnai(new THREE.TorusGeometry(0.058, 0.0022, 6, 24).rotateX(Math.PI / 2).translate(0, 0.0225, 0), '#b8402f'), warnai(new THREE.CircleGeometry(0.052, 20).rotateX(-Math.PI / 2).translate(0, 0.01, 0), '#c98f4a')], KEEP),
    isi: [...lingkaran(0.026, 4, (x, z, i) => merge([warnai(i % 2 ? new THREE.SphereGeometry(0.0135, 10, 8).translate(x, 0.012, z) : new THREE.BoxGeometry(0.026, 0.012, 0.02).rotateY(i).translate(x, 0.014, z), i % 2 ? '#b49a84' : '#e0b668'), warnai(new THREE.CylinderGeometry(0.002, 0.002, 0.004, 5).translate(x * 0.5, 0.012, z * 0.6 + 0.01), '#4f8a3a')], KEEP)), warnai(new THREE.SphereGeometry(0.0145, 10, 8).translate(0, 0.012, 0), '#bfa48c')],
  },
  jagung: { dasar: BONGGOL_GEO, isi: null },
  bandrek: {
    dasar: merge([warnai(new THREE.CylinderGeometry(0.028, 0.023, 0.07, 18, 1, true), '#dfe6e2'), warnai(new THREE.CylinderGeometry(0.023, 0.023, 0.005, 16).translate(0, -0.034, 0), '#cfd6d2'), warnai(new THREE.TorusGeometry(0.018, 0.004, 6, 14).translate(0.036, 0, 0), '#dfe6e2')], KEEP),
    isi: null,
  },
};
/** Jagung dimakan dari atas: enam irisan biji. */
const IRISAN = Array.from({ length: 6 }, (_, k) => {
  const p = JAGUNG_GEO.attributes.position;
  const g = new THREE.BufferGeometry();
  for (const n of KEEP) g.setAttribute(n, JAGUNG_GEO.attributes[n]);
  const ix = [];
  const jml = JAGUNG_GEO.index ? JAGUNG_GEO.index.count : p.count;
  const ke = (i) => (JAGUNG_GEO.index ? JAGUNG_GEO.index.getX(i) : i);
  for (let i = 0; i < jml; i += 3) {
    const y = (p.getY(ke(i)) + p.getY(ke(i + 1)) + p.getY(ke(i + 2))) / 3;
    if (Math.min(5, Math.max(0, Math.floor(((y + 0.07) / 0.145) * 6))) === k) ix.push(ke(i), ke(i + 1), ke(i + 2));
  }
  g.setIndex(ix);
  return g;
});
const HANGAT = lampLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), { doubleSide: true, kunci: 'jajan' });
const MINUM = new THREE.MeshStandardMaterial({ color: '#a4622c', roughness: 0.25 });
const MINUM_GEO = new THREE.CylinderGeometry(0.0262, 0.022, 1, 16).translate(0, 0.5, 0);
const ASAP_GEO = new THREE.PlaneGeometry(1, 1);

function JajanTangan() {
  const J = useSyncExternalStore(subscribeJajan, getJajan);
  const g = useRef(null);
  const asap = useRef([]);
  const st = useRef({ t: 0, k: 0, gigit: 9, p: new THREE.Vector3(), o: new THREE.Vector3() });
  const mAsap = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    if (!x) return null;
    const r = x.createRadialGradient(32, 32, 1, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,255,255,.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = r;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => {
    mAsap?.dispose();
    lepasJajan();
  }, [mAsap]);
  useEffect(() => {
    if (J.id) Object.assign(st.current, { t: 0, k: 0, gigit: 9 });
  }, [J.no, J.id]);
  useFrame(({ camera, clock }, delta) => {
    if (!g.current) return;
    const dt = Math.min(delta, 0.05);
    const s = st.current;
    // Ditinggal ke peta: jajanannya tidak ikut melayang.
    const v = s.p.distanceTo(camera.position) / Math.max(dt, 1e-3);
    s.p.copy(camera.position);
    if (v > 60 && s.k > 0) {
      lepasJajan();
      return;
    }
    s.k = Math.min(1, s.k + dt * 2.2);
    s.gigit += dt;
    s.t = v < 0.12 ? s.t + dt : s.t;
    if (s.t > JEDA_SUAP) {
      s.t = 0;
      s.gigit = 0;
    }
    if (s.gigit >= 0.45 && s.gigit - dt < 0.45) {
      const habis = suap();
      if (habis) {
        kabari('Habis', habis.habis);
        return;
      }
    }
    const naik = s.gigit < 1.1 ? Math.sin((s.gigit / 1.1) * Math.PI) : 0;
    const tenang = isMotionOff();
    const goyang = tenang ? 0 : 0.003 * Math.sin(clock.elapsedTime * (v > 0.3 ? 8 : 1.6));
    const sempit = camera.aspect < 1;
    s.o.set((sempit ? 0.05 : 0.12) * (1 - 0.7 * naik), -0.135 - 0.2 * (1 - s.k) ** 2 + 0.055 * naik + goyang, -0.33 + 0.07 * naik);
    g.current.position.copy(camera.position).add(s.o.applyQuaternion(camera.quaternion));
    g.current.quaternion.copy(camera.quaternion);
    // Malam hari jajanannya tetap terbaca, seolah kena cahaya warung.
    HANGAT.emissive.setScalar(0.09 * uNight.value);
    MINUM.emissive.setRGB(0.1 * uNight.value, 0.05 * uNight.value, 0.02 * uNight.value);
    asap.current.forEach((m, i) => {
      if (!m) return;
      const u = tenang ? 0.4 : (clock.elapsedTime * 0.35 + i / 3) % 1;
      m.position.set(0.01 * Math.sin(u * 6 + i * 2), 0.03 + 0.09 * u, 0);
      m.scale.setScalar(0.03 + 0.05 * u);
      m.material.opacity = 0.34 * Math.sin(Math.PI * u);
    });
  });
  if (!J.id) return null;
  const T = TANGAN[J.id];
  const isi = J.id === 'jagung' ? IRISAN : T.isi;
  return (
    <group ref={g} userData={SOFT}>
      <group rotation={J.id === 'jagung' ? [0.15, 0, -0.35] : [0.42, -0.3, 0]}>
        <mesh geometry={T.dasar} material={HANGAT} raycast={noRay} userData={SOFT} />
        {isi?.slice(0, J.sisa).map((q, i) => (
          <mesh key={i} geometry={q} material={HANGAT} raycast={noRay} userData={SOFT} />
        ))}
        {J.id === 'bandrek' && <mesh geometry={MINUM_GEO} material={MINUM} position={[0, -0.031, 0]} scale={[1, 0.011 * J.sisa, 1]} raycast={noRay} userData={SOFT} />}
      </group>
      {mAsap && [0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => (asap.current[i] = m)} geometry={ASAP_GEO} raycast={noRay} userData={SOFT} renderOrder={5}>
          <meshBasicMaterial map={mAsap} transparent depthWrite={false} opacity={0} />
        </mesh>
      ))}
    </group>
  );
}

/** Bagian dalam bingkai pulau. */
export default function BragaHidup() {
  useTownHour(); // digambar ulang tiap jam berganti: asapnya meredup malam
  const malam = uNight.value;
  return (
    <>
      <Pengamen />
      <TungkuSurabi malam={malam} />
      <WarungPuncak malam={malam} />
    </>
  );
}
export { JajanTangan };
