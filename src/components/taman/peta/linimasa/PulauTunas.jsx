/**
 * Pulau Tunas sebagai Jakarta: gedung, jalan, trotoar, garis langit di
 * seberang laut, jejak sepatu latihan, lantai latihan, lampu teater, dan malam
 * debut. Model: scripts/blender/pulau_tunas.py. Letak: tunasTata.js, cerita:
 * jejakTunas.js. "Jeda animasi": sorot dan lampu diam, latihannya tetap bisa.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { baruLanjut } from './ceritaPulau';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { useBakedProps } from '../../kit/BakedProps';
import { roundedBox } from '../../kit/geometry';
import { makeRng } from '../../kit/rng';
import { nightOf, pinjamJam, townHour, useTownHour } from '../dayClock';
import { kabari } from '../walk/jelajah';
import { Pemandu, Telapak, Titik } from './JejakKecil';
import { SetTunas } from './SetTunas';
import { TunasHidup } from './TunasHidup';
import { basahi } from '../cuaca';
import { aba, beriAba, BABAK, LAMPU_PENUH, LANGKAH_TUNAS, NADA_UBIN, getTunas, injak, malamDebut, sampaiTunas, setTunas, subscribeTunas, telapakTunas } from './jejakTunas';
import { LAMA_TEKS } from './jejak';
import { ISLAND_BY_ID, STATIONS, linimasaGroundY, linimasaSdf, railDist, stationUnder } from './layout';
import { SETAPAK, TEMA, bolehTanam, setapakDist, tamanPulau } from './letakTaman';
import { PANGGUNG, dekatPanggung, diLapang, diUndakan, tanjakanDist } from './sorotTata';
import { bahanTumbuhan, majukanAngin, palemKota, perdu, pohonPeneduh, rumpunRumput } from './tumbuhanKota';
import { pohonSorot, pohonTunas } from '../PetaIsland';
import { withNatureDetail } from '../../kit/natureDetail';
import { geometriKaca } from './airBandung';
import { aspalKota, betonTrotoar, catKendaraan, dindingKota, kacaBening, kacaKota, rangkaMenara, uMalam } from './bahanKota';
import { gambarLayar, gambarPoster } from './gambarTeater';
import { JENIS, buatMenara } from './menaraKota';
import { AULA, BAJAJ, GEROBAK, HALTE_KOTA, JALAN, LAMPU_KOTA, LANGIT_KOTA, LANTAI, MONAS, PALEM, TEATER, TIANG, diJalanKota, diMuka, diKota, pusatUbin, ubinDi } from './tunasTata';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const ayem = () => null;
const I = ISLAND_BY_ID.tunas;
const ST = STATIONS.find((s) => s.id === 'tunas');

/** Bahan bidang menyala: warna panggangannya sendiri, terang mengikuti malam. */
export function useNyala(baked, siang = 0.3) {
  const night = nightOf(useTownHour());
  const map = baked?.material.map ?? null;
  const mat = useMemo(() => (map ? new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', roughness: 0.35 }) : null), [map]);
  useEffect(() => () => mat?.dispose(), [mat]);
  if (mat) {
    mat.emissiveIntensity = siang + (1.15 - siang) * night;
    mat.color.setScalar(0.5 + 0.5 * night);
  }
  return mat;
}

const BERKACA = new WeakMap();
/** Geometri kaca dengan koordinat per panel (sekali per model). */
function berkaca(g) {
  if (!BERKACA.has(g)) BERKACA.set(g, geometriKaca(g, { stasiun: true }));
  return BERKACA.get(g);
}

/** Satu benda: badan panggangan, bidang menyala (Kaca), jendela pemantul, dan kaca bening. */
export function Benda({ baked, nyala, dinding, jendela, bening, name, kaca, x, z, r = 0, s = 1, y = 0, solid = true }) {
  const { geo } = baked;
  if (!geo[name]) return null;
  return (
    <group position={[x, y, z]} rotation={[0, r, 0]} scale={s}>
      <mesh geometry={geo[name]} material={dinding ?? baked.material} castShadow={solid} receiveShadow userData={solid ? undefined : SOFT} />
      {kaca && geo[kaca] && nyala && <mesh geometry={geo[kaca]} material={nyala} userData={SOFT} raycast={ayem} />}
      {jendela && geo[jendela.n] && <mesh geometry={berkaca(geo[jendela.n])} material={jendela.m} userData={SOFT} raycast={ayem} />}
      {bening && geo[bening.n] && <mesh geometry={geo[bening.n]} material={bening.m} userData={SOFT} raycast={ayem} renderOrder={3} />}
    </group>
  );
}

// ------------------------------------------------------------ kota

const STUDIO = diMuka(AULA, 0, -0.22); // mundur sedikit supaya trotoar di depannya lega
const UBIN = 0.2;
const UBIN_GEO = roundedBox(UBIN - 0.007, 0.05, UBIN - 0.007, 0.003, 1, 1, 1);
/** Ubin pemandu kuning: lima garis timbul. */
const PANDU_GEO = mergeGeometries([roundedBox(0.146, 0.05, 0.146, 0.004, 1, 1, 1), ...[-2, -1, 0, 1, 2].map((k) => roundedBox(0.013, 0.008, 0.128, 0.004, 1, 1, 1).translate(k * 0.026, 0.028, 0))]);
const diTrotoar = (x, z) => z > I.z - 1.6 && linimasaSdf(x, z) < -0.3 && railDist(x, z) > 0.98 && !stationUnder(x, z, 0.02) && !diJalanKota(x, z, 0.06);
/** Trotoar: ubin beton di plaza dan sepanjang jalan setapak, dengan ubin pemandu di tengahnya. */
function Trotoar() {
  const ref = useRef(null);
  const pandu = useRef(null);
  const mat = useMemo(() => betonTrotoar(), []);
  useEffect(() => basahi(mat), [mat]);
  useEffect(() => () => mat.dispose(), [mat]);
  const [list, garis] = useMemo(() => {
    const out = [];
    const rnd = makeRng(2018);
    for (let i = -41; i <= 41; i++) for (let j = -9; j <= 31; j++) {
      const x = I.x + i * UBIN;
      const z = I.z + j * UBIN;
      if (diTrotoar(x, z) && (diKota(x, z) || setapakDist(x, z) < 0.36)) out.push([x, z, 0.27 + 0.06 * rnd(), (rnd() - 0.5) * 0.005, rnd()]);
    }
    const g = [];
    for (const [ax, az, bx, bz] of SETAPAK) {
      const l = Math.hypot(bx - ax, bz - az);
      for (let d = 0.075; d < l; d += 0.15) {
        const x = ax + ((bx - ax) * d) / l;
        const z = az + ((bz - az) * d) / l;
        if (Math.hypot(x - I.x, z - I.z) > 6 || !diTrotoar(x, z) || ubinDi(x, z) !== null || g.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.12)) continue;
        g.push([x, z, Math.atan2(bx - ax, bz - az)]);
      }
    }
    return [out, g];
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    list.forEach(([x, z, w, d, k], i) => {
      ref.current.setMatrixAt(i, m.makeTranslation(x, 0.006 + d, z));
      ref.current.setColorAt(i, c.setRGB(w * (1.02 + 0.03 * k), w, w * (0.93 - 0.03 * k)));
    });
    garis.forEach(([x, z, r], i) => {
      pandu.current.setMatrixAt(i, m.makeRotationY(r).setPosition(x, 0.0125, z));
      pandu.current.setColorAt(i, c.set('#a8812f').multiplyScalar(0.86 + 0.2 * ((i * 0.618) % 1)));
    });
    for (const q of [ref, pandu]) {
      q.current.instanceMatrix.needsUpdate = true;
      q.current.instanceColor.needsUpdate = true;
      q.current.computeBoundingSphere();
    }
  }, [list, garis]);
  return (
    <>
      <instancedMesh ref={ref} args={[UBIN_GEO, mat, list.length]} receiveShadow userData={{ walkIgnore: true, noCast: true }} />
      <instancedMesh ref={pandu} args={[PANDU_GEO, mat, garis.length]} receiveShadow userData={{ walkIgnore: true, noCast: true }} />
    </>
  );
}

/** Banyak salinan satu geometri: [x, y, z, putaran, skala, terang]. */
function Tanam({ geometry, material, list, solid = false }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    list.forEach(([x, y, z, r, s, w], i) => {
      d.position.set(x, y, z);
      d.rotation.y = r;
      d.scale.setScalar(s);
      d.updateMatrix();
      ref.current.setMatrixAt(i, d.matrix);
      ref.current.setColorAt(i, w === undefined ? c.set('#fff') : c.setRGB(w, w * 0.98, w * 0.9));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
    ref.current.computeBoundingBox();
  }, [list, geometry]);
  return <instancedMesh ref={ref} geometry={geometry} material={material} args={[undefined, undefined, list.length]} castShadow={material.map ? list.length < 60 : solid} receiveShadow userData={solid ? undefined : list.length < 60 ? { walkIgnore: true } : SOFT} raycast={solid ? undefined : ayem} />;
}

/** Yang berbeda antara Pulau Tunas dan Pulau Sorot. */
const TUMBUH = {
  tunas: { I, palem: PALEM, larang: (x, z) => diKota(x, z, 0.06), kota: pohonTunas, r: 6.9 },
  sorot: { I: ISLAND_BY_ID.sorot, palem: [], larang: (x, z) => dekatPanggung(x, z, -0.12) && (diUndakan(x, z, 0.02) || diLapang(x, z, -0.25) || tanjakanDist(x, z) < 0.2 || dekatPanggung(x, z, -0.4)), kota: pohonSorot, r: 7.2 },
};
/** Pohon peneduh (letaknya dari tamanPulau), palem, perdu, dan rumput halus. */
export function Tumbuhan({ id = 'tunas', lite }) {
  const T = useMemo(() => {
    const { I, palem, larang, kota, r: R } = TUMBUH[id];
    const taman = tamanPulau(id, lite);
    const rnd = makeRng(3012);
    const pohon = TEMA[id].pohon.flatMap(([n]) => taman[n] ?? []).map(([x, y, z, r]) => [x, y, z, r, 0.92 + rnd() * 0.25]);
    for (const [x, z, y] of kota(lite)) pohon.push([x, y, z, rnd() * 6.283, 0.78 + rnd() * 0.3]);
    // Tajuknya lebar: tidak boleh menembus panggung konser.
    for (let i = pohon.length - 1; i >= 0; i--) if (Math.hypot(pohon[i][0] - PANGGUNG.x, pohon[i][2] - PANGGUNG.z) < 3) pohon.splice(i, 1);
    const semak = (taman.Semak ?? []).map(([x, y, z, r, s]) => [x, y, z, r, s * 1.15, 0.8 + rnd() * 0.3]);
    const rumput = [];
    const jumlah = lite ? 1500 : 6500;
    for (let i = 0; i < jumlah * 5 && rumput.length < jumlah; i++) {
      const a = rnd() * 6.283;
      const q = Math.sqrt(rnd()) * R;
      const x = I.x + Math.cos(a) * q;
      const z = I.z + Math.sin(a) * q;
      if (linimasaSdf(x, z) > -0.1 || railDist(x, z) < 0.88 || stationUnder(x, z, 0.06) || setapakDist(x, z) < 0.4 || larang(x, z)) continue;
      const rapat = 0.5 + 0.5 * Math.sin(x * 1.9 + Math.sin(z * 1.3) * 2) * Math.cos(z * 2.1);
      if (rnd() > 0.35 + 0.65 * rapat) continue;
      rumput.push([x, linimasaGroundY(x, z) ?? 0, z, rnd() * 6.283, 0.6 + rnd() * 0.75, 0.75 + rnd() * 0.45]);
    }
    return { pohon, semak: semak.filter(([x, , z]) => bolehTanam(x, z, 0.1)), rumput, palem: palem.slice(0, lite ? 5 : 8).map(([x, z, s], i) => [x, 0, z, i * 1.9, s]) };
  }, [id, lite]);
  const G = useMemo(() => ({ a: pohonPeneduh(7, lite), b: pohonPeneduh(23, lite), palem: palemKota(5, lite), palem2: palemKota(12, lite), perdu: perdu(9), rumput: rumpunRumput() }), [lite]);
  const M = useMemo(
    () => ({
      ...bahanTumbuhan(),
      kulit: withNatureDetail(new THREE.MeshStandardMaterial({ color: '#5a4d3f', roughness: 0.95 }), 'kulit-kayu', { scale: 2.6, amp: 0.7, bump: 0.02, far: 14 }),
      batang: withNatureDetail(new THREE.MeshStandardMaterial({ color: '#665d50', roughness: 0.95 }), 'kulit-kayu', { scale: 3.4, amp: 0.35, bump: 0.008, far: 12 }),
    }),
    [],
  );
  useEffect(() => () => {
    for (const g of [G.a, G.b, G.palem, G.palem2]) {
      g.kayu.dispose();
      g.daun.dispose();
    }
    G.perdu.dispose();
    G.rumput.dispose();
  }, [G]);
  useEffect(() => () => Object.values(M).forEach((m) => {
    m.map?.dispose();
    m.dispose();
  }), [M]);
  useFrame(({ clock }, dt) => {
    if (!isMotionOff()) majukanAngin(clock.elapsedTime, dt);
  });
  const genap = (l, k) => l.filter((_, i) => i % 2 === k);
  const [P, Q] = useMemo(() => [[genap(T.pohon, 0), genap(T.pohon, 1)], [genap(T.palem, 0), genap(T.palem, 1)]], [T]);
  return (
    <>
      {[G.a, G.b].map((g, k) => P[k].length > 0 && (
        <React.Fragment key={k}>
          <Tanam geometry={g.kayu} material={M.kulit} list={P[k]} solid />
          <Tanam geometry={g.daun} material={M.daun} list={P[k]} />
        </React.Fragment>
      ))}
      {[G.palem, G.palem2].map((g, k) => Q[k].length > 0 && (
        <React.Fragment key={k}>
          <Tanam geometry={g.kayu} material={M.batang} list={Q[k]} solid />
          <Tanam geometry={g.daun} material={M.pelepah} list={Q[k]} />
        </React.Fragment>
      ))}
      {T.semak.length > 0 && <Tanam geometry={G.perdu} material={M.daun} list={T.semak} />}
      <Tanam geometry={G.rumput} material={M.rumput} list={T.rumput} />
    </>
  );
}

const TINGGI_TIANG = 2.35;
const KABEL_MAT = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.75 });
/** Tiang listrik beton dengan kabel kendur berlapis-lapis, gulungan kabel, dan satu trafo. */
function TiangListrik() {
  const beton = useMemo(() => dindingKota(new THREE.MeshStandardMaterial({ color: '#8f8d87', roughness: 0.9 })), []);
  useEffect(() => () => beton.dispose(), [beton]);
  const [tiang, kabel] = useMemo(() => {
    const T = [];
    const K = [];
    const rnd = makeRng(77);
    const kotak = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const tali = (p, tebal) => K.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 14, tebal, 4));
    TIANG.forEach(([x, z, trafo], i) => {
      T.push(new THREE.CylinderGeometry(0.03, 0.05, TINGGI_TIANG, 12).translate(x, TINGGI_TIANG / 2, z), kotak(0.5, 0.03, 0.03, x, TINGGI_TIANG - 0.12, z), kotak(0.36, 0.025, 0.025, x, TINGGI_TIANG - 0.42, z));
      if (trafo) T.push(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 16).translate(x + 0.13, TINGGI_TIANG - 0.72, z), kotak(0.2, 0.3, 0.12, x - 0.1, 1.0, z));
      for (let k = 0; k < 3; k++) K.push(new THREE.TorusGeometry(0.07 + 0.012 * k, 0.005, 5, 22).rotateY(0.4 * k).translate(x + 0.04, TINGGI_TIANG - 0.62 - 0.02 * k, z + 0.04));
      const n = TIANG[i + 1];
      if (!n) return;
      for (let k = 0; k < 8; k++) {
        const atas = k < 3;
        const y = atas ? TINGGI_TIANG - 0.09 : TINGGI_TIANG - 0.4 - 0.035 * (k - 3);
        const o = atas ? (k - 1) * 0.21 : (rnd() - 0.5) * 0.12;
        const turun = (atas ? 0.16 : 0.24) + 0.16 * rnd();
        tali([0, 0.25, 0.5, 0.75, 1].map((u) => new THREE.Vector3(x + (n[0] - x) * u + o, y - turun * 4 * u * (1 - u), z + (n[1] - z) * u)), atas ? 0.0055 : 0.0045 + 0.003 * rnd());
      }
    });
    // Sambungan ke atap aula dan teater.
    for (const [L, a, h] of [[AULA, TIANG[2], 1.95], [TEATER, TIANG[3], 2.4]])
      for (let k = 0; k < 2; k++) tali([new THREE.Vector3(a[0], TINGGI_TIANG - 0.5, a[1]), new THREE.Vector3((a[0] + L.x) / 2, (TINGGI_TIANG + h) / 2 - 0.4 - 0.08 * k, (a[1] + L.z) / 2), new THREE.Vector3(L.x + 0.1 * k, h, L.z)], 0.005);
    return [mergeGeometries(T.map((g) => g.toNonIndexed())), mergeGeometries(K)];
  }, []);
  useEffect(() => () => {
    tiang.dispose();
    kabel.dispose();
  }, [tiang, kabel]);
  return (
    <>
      <mesh geometry={tiang} material={beton} castShadow receiveShadow />
      <mesh geometry={kabel} material={KABEL_MAT} userData={SOFT} raycast={ayem} />
    </>
  );
}

/** Layar LED dan poster di gedung teater; letaknya mengikuti pulau_tunas.py. */
function GambarTeater() {
  // Iklan di halte bus memakai poster yang sama.
  const { layar, poster, posterGeo, iklanGeo } = useMemo(() => {
    const L = gambarLayar();
    const P = gambarPoster();
    const lembar = [];
    const pasang = (w, h, x, y, z, r, n, ke = lembar) => {
      const g = new THREE.PlaneGeometry(w, h);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + n) / 3);
      ke.push(g.rotateY(r).translate(x, y, z));
    };
    pasang(0.235, 0.46, -0.8, 0.52, 0.5135, 0, 0);
    pasang(0.235, 0.46, 0.8, 0.52, 0.5135, 0, 2);
    pasang(0.28, 0.66, 1.055, 0.62, -0.17, Math.PI / 2, 1);
    pasang(0.28, 0.66, -1.055, 0.62, -0.17, -Math.PI / 2, 2);
    pasang(0.26, 0.66, -0.38, 0.62, -0.815, Math.PI, 0);
    pasang(0.26, 0.66, 0.38, 0.62, -0.815, Math.PI, 1);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pasang(0.1, 0.155, s * 0.62 + 0.16 * (i - 1), 0.72, 0.0075, 0, i);
    const iklan = [];
    pasang(0.31, 0.6, 0.541, 0.5, 0.05, Math.PI / 2, 0, iklan);
    pasang(0.31, 0.6, 0.499, 0.5, 0.05, -Math.PI / 2, 1, iklan);
    return {
      layar: L && new THREE.MeshBasicMaterial({ map: L, toneMapped: false }),
      poster: P && new THREE.MeshStandardMaterial({ map: P, emissiveMap: P, emissive: '#ffffff', roughness: 0.35 }),
      posterGeo: mergeGeometries(lembar),
      iklanGeo: mergeGeometries(iklan),
    };
  }, []);
  useEffect(() => () => {
    for (const m of [layar, poster]) {
      m?.map.dispose();
      m?.dispose();
    }
    posterGeo.dispose();
    iklanGeo.dispose();
  }, [layar, poster, posterGeo, iklanGeo]);
  useFrame(({ clock }) => {
    if (!layar) return;
    const kedip = isMotionOff() ? 1 : 0.97 + 0.03 * Math.sin(clock.elapsedTime * 2.1);
    layar.color.setScalar((0.95 + 0.25 * uMalam.value) * kedip);
    poster.emissiveIntensity = 0.08 + 0.55 * uMalam.value;
  });
  if (!layar) return null;
  return (
    <>
    <group position={[TEATER.x, 0, TEATER.z]} rotation={[0, TEATER.rotY, 0]}>
      <mesh material={layar} position={[0.2, 2, 0.542]} userData={SOFT} raycast={ayem}>
        <planeGeometry args={[1.08, 0.62]} />
      </mesh>
      <mesh geometry={posterGeo} material={poster} userData={SOFT} raycast={ayem} />
    </group>
      <mesh geometry={iklanGeo} material={poster} position={[HALTE_KOTA.x, 0, HALTE_KOTA.z]} rotation={[0, HALTE_KOTA.r, 0]} userData={SOFT} raycast={ayem} />
    </>
  );
}

/** Satu set bahan kota per model yang dimuat. */
function useBahan(baked) {
  const asal = baked?.material ?? null;
  const B = useMemo(() => {
    if (!asal) return null;
    return { dinding: dindingKota(asal), cat: catKendaraan(asal), aspal: aspalKota(asal, JALAN), jendela: kacaKota({ isi: 0.55 }), bus: kacaKota({ isi: 1, tint: '#33454c' }), bening: kacaBening(), cermin: kacaBening(0.5) };
  }, [asal]);
  useEffect(() => () => B && Object.values(B).forEach((m) => m.dispose()), [B]);
  useEffect(() => (B ? basahi(B.aspal) : undefined), [B]);
  return B;
}

export const SOROT_TANAH = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,240,214,.75)');
  r.addColorStop(0.5, 'rgba(255,226,180,.28)');
  r.addColorStop(1, 'rgba(255,220,170,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
export const RATA_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

export function KotaTunas({ lite }) {
  const baked = useBakedProps();
  const nyala = useNyala(baked);
  const night = nightOf(useTownHour());
  const B = useBahan(baked);
  useFrame(() => {
    uMalam.value = night;
  });
  if (!baked || !B) return null;
  const p = { baked, nyala, dinding: B.dinding };
  const genangan = [...LAMPU_KOTA.map(([x, z, r]) => [x + Math.sin(r) * 0.4, z + Math.cos(r) * 0.4, 2.1]), [TEATER.x + Math.sin(TEATER.rotY) * 1.05, TEATER.z + Math.cos(TEATER.rotY) * 1.05, 2.9], [AULA.x + Math.sin(AULA.rotY) * 0.8, AULA.z + Math.cos(AULA.rotY) * 0.8, 1.9], [GEROBAK.x, GEROBAK.z + 0.4, 1.5]];
  return (
    <>
      <Benda {...p} name="GedungTeater" kaca="KacaTeater" jendela={{ n: 'JendelaTeater', m: B.jendela }} bening={{ n: 'BeningTeater', m: B.bening }} x={TEATER.x} z={TEATER.z} r={TEATER.rotY} />
      <Benda {...p} name="GedungAula" kaca="KacaAula" jendela={{ n: 'JendelaAula', m: B.jendela }} bening={{ n: 'BeningAula', m: B.cermin }} x={STUDIO[0]} z={STUDIO[1]} r={AULA.rotY} s={0.92} />
      <Benda {...p} name="PeronTunas" kaca="KacaPeron" x={ST.x} z={ST.z} r={ST.rotY} />
      <mesh geometry={baked.geo.JalanKota} material={B.aspal} position={[JALAN.x, 0, JALAN.z]} rotation={[0, JALAN.yaw, 0]} receiveShadow userData={{ walkIgnore: true, noCast: true }} />
      <Benda {...p} dinding={B.cat} name="Bajaj" x={BAJAJ.x} y={0.045} z={BAJAJ.z} r={BAJAJ.r} />
      <Benda {...p} name="HalteBus" kaca="KacaHalte" bening={{ n: 'BeningHalte', m: B.bening }} x={HALTE_KOTA.x} z={HALTE_KOTA.z} r={HALTE_KOTA.r} />
      {LAMPU_KOTA.map(([x, z, r]) => (
        <Benda key={x} {...p} name="LampuKota" kaca="KacaLampuKota" x={x} z={z} r={r} />
      ))}
      {night > 0.05 &&
        genangan.map(([x, z, s]) => (
          <mesh key={x} geometry={RATA_GEO} position={[x, 0.044, z]} scale={[s, 1, s]} userData={SOFT} raycast={ayem}>
            <meshBasicMaterial map={SOROT_TANAH} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.55 * night} />
          </mesh>
        ))}
      <Trotoar />
      <SetTunas night={night} studio={STUDIO} rotStudio={AULA.rotY} skalaStudio={0.92} pendar={SOROT_TANAH}>
        {(S) => <TunasHidup Benda={Benda} p={p} B={B} S={S} studio={STUDIO} rotStudio={AULA.rotY} pendar={SOROT_TANAH} />}
      </SetTunas>
      <Tumbuhan lite={lite} />
      <TiangListrik />
      <GambarTeater />
      <LampuTeater />
    </>
  );
}

const LAYANG = { z: 44, x0: -25, x1: 15, putaran: 34, melintas: 14 };
/** Kereta layang melintas di depan gedung tinggi, bergantian arah. */
function KeretaLayang({ baked, nyala, jendela }) {
  const ref = useRef(null);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? LAYANG.melintas * 0.45 : clock.elapsedTime;
    const u = (t % LAYANG.putaran) / LAYANG.melintas;
    const balik = Math.floor(t / LAYANG.putaran) % 2 === 1;
    ref.current.visible = u < 1;
    ref.current.position.x = LAYANG.x0 + (LAYANG.x1 - LAYANG.x0) * (balik ? 1 - u : u);
  });
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <Benda key={i} baked={baked} name="JalurLayang" x={LAYANG.x0 - 2 + i * 4} z={LAYANG.z} solid={false} />
      ))}
      <group ref={ref} position={[0, 1.78, LAYANG.z]}>
        <Benda baked={baked} nyala={nyala} name="KeretaKota" kaca="KacaKeretaKota" jendela={{ n: 'JendelaKeretaKota', m: jendela }} x={0} z={0} solid={false} />
      </group>
    </>
  );
}

const PUNCAK = LANGIT_KOTA.filter(([n, , , , , baris]) => n === 'jarum' || (n === 'kaca' && !baris)).map(([n, x, z, , s]) => [x, (n === 'jarum' ? 14.05 : 9.45) * s, z]);
const MERAH_GEO = new THREE.SphereGeometry(0.07, 10, 8);
/** Lampu merah berkedip di puncak menara, hanya malam. */
function LampuMenara() {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff3b30', toneMapped: false, transparent: true }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const night = nightOf(useTownHour());
  useFrame(({ clock }) => {
    mat.opacity = isMotionOff() ? 0.8 : Math.max(0, Math.sin(clock.elapsedTime * 2.2)) ** 0.5;
  });
  return night > 0.3 ? PUNCAK.map((p) => <mesh key={p[0]} geometry={MERAH_GEO} material={mat} position={p} userData={SOFT} raycast={ayem} />) : null;
}

const PULAU_JAUH = new THREE.CylinderGeometry(1, 1.02, 0.4, 56).scale(22, 1, 11);
const KABUT = [0.13, 0.46];
/** Gedung tinggi di seberang laut, dua baris; tidak bisa didatangi, tidak ikut bayangan. */
export function LangitTunas({ lite }) {
  const baked = useBakedProps();
  const nyala = useNyala(baked, 0.12);
  const { menara, kaca, rangka, kereta } = useMemo(
    () => ({
      menara: Object.fromEntries(Object.entries(JENIS).map(([k, v]) => [k, buatMenara(lite ? { ...v, lantai: 0.3, bay: 0.3 } : v)])),
      kaca: KABUT.map((kabut) => kacaKota({ isi: 0.27, kabut, kuat: 0.9 })),
      rangka: KABUT.map((kabut) => rangkaMenara(kabut)),
      kereta: kacaKota({ isi: 1, kabut: 0.12 }),
    }),
    [lite],
  );
  useEffect(() => () => {
    for (const m of Object.values(menara)) {
      m.kaca.dispose();
      m.rangka.dispose();
    }
    for (const m of [...kaca, ...rangka, kereta]) m.dispose();
  }, [menara, kaca, rangka, kereta]);
  return (
    <group userData={SOFT}>
      <mesh geometry={PULAU_JAUH} position={[-5.4, -0.2, 56]} userData={SOFT} raycast={ayem}>
        <meshStandardMaterial color="#6d8268" roughness={1} />
      </mesh>
      {LANGIT_KOTA.map(([n, x, z, r, s, baris]) => (
        <group key={x} position={[x, -0.05, z]} rotation={[0, r, 0]} scale={s}>
          <mesh geometry={menara[n].kaca} material={kaca[baris]} userData={SOFT} raycast={ayem} />
          <mesh geometry={menara[n].rangka} material={rangka[baris]} userData={SOFT} raycast={ayem} />
        </group>
      ))}
      <LampuMenara />
      {baked && <Benda baked={baked} nyala={nyala} name="Monas" kaca="KacaMonas" x={MONAS.x} z={MONAS.z} s={MONAS.s} solid={false} />}
      {baked && <KeretaLayang baked={baked} nyala={nyala} jendela={kereta} />}
    </group>
  );
}

// ------------------------------------------------------------ lampu teater

const BOLA_GEO = new THREE.SphereGeometry(0.03, 12, 8);
const JUMLAH_LAMPU = LAMPU_PENUH * 3;
/** Dua belas lampu di bibir kanopi: tiga menyala tiap babak latihan selesai. */
function LampuTeater() {
  const ref = useRef(null);
  const e = useMemo(() => new Float32Array(JUMLAH_LAMPU), []);
  const c = useMemo(() => new THREE.Color(), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < JUMLAH_LAMPU; i++) {
      ref.current.setMatrixAt(i, m.makeTranslation(-0.69 + (1.38 * i) / (JUMLAH_LAMPU - 1), 1.15, 0.935));
      ref.current.setColorAt(i, c.set('#5a4038'));
    }
    ref.current.computeBoundingSphere();
  }, [c]);
  useFrame(({ clock }, dt) => {
    const n = getTunas().lampu * 3;
    const pesta = n >= JUMLAH_LAMPU && !isMotionOff();
    for (let i = 0; i < JUMLAH_LAMPU; i++) {
      e[i] += ((i < n ? 1 : 0) - e[i]) * Math.min(1, dt * 5);
      const k = e[i] * (pesta ? 0.65 + 0.35 * Math.sin(clock.elapsedTime * 5 - i * 1.05) : 1);
      ref.current.setColorAt(i, c.setRGB(0.12 + 1.5 * k, 0.07 + 1.05 * k, 0.05 + 0.5 * k));
    }
    ref.current.instanceColor.needsUpdate = true;
  });
  return (
    <group position={[TEATER.x, 0, TEATER.z]} rotation={[0, TEATER.rotY, 0]}>
      <instancedMesh ref={ref} args={[BOLA_GEO, undefined, JUMLAH_LAMPU]} userData={SOFT} raycast={ayem}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

// ------------------------------------------------------------ lantai latihan

const PAD_GEO = roundedBox(LANTAI.s - 0.03, 0.05, LANTAI.s - 0.03, 0.03, 3, 1, 1);
const WARNA_PAD = ['#ff7f9c', '#ffc252', '#74c7ff', '#b78cff'].map((w) => new THREE.Color(w));
const GELAP = new THREE.Color('#34323a');
/** Kaca lampu lantai: petak kecil dengan pendar di tengah dan sekat gelap. */
function kacaLantai() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#26262b';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const s = g.createRadialGradient(i * 64 + 32, j * 64 + 32, 4, i * 64 + 32, j * 64 + 32, 42);
    s.addColorStop(0, '#ffffff');
    s.addColorStop(1, '#9a9aa2');
    g.fillStyle = s;
    g.fillRect(i * 64 + 3, j * 64 + 3, 58, 58);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function LantaiLatihan({ play }) {
  const mats = useMemo(() => {
    const map = kacaLantai();
    return WARNA_PAD.map(() => new THREE.MeshStandardMaterial({ color: GELAP, map, emissiveMap: map, roughness: 0.16 }));
  }, []);
  useEffect(() => () => {
    mats[0].map?.dispose();
    mats.forEach((m) => m.dispose());
  }, [mats]);
  const kilat = useRef([0, 0, 0, 0]);
  const st = useRef({ pad: null, tunggu: 0, timer: [], sejak: 0, ketuk: 0, hitung: 0 });
  useEffect(() => {
    const s = st.current;
    return () => {
      s.timer.forEach(clearTimeout);
      setTunas({ fase: 'diam', i: 0 });
    };
  }, []);
  useFrame(({ camera, clock }, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.1);
    const T = getTunas();
    const dekat = camera.position.y < 1.5 && Math.hypot(camera.position.x - LANTAI.x, camera.position.z - LANTAI.z) < 2.6;
    const nyalakan = (i, k = 1) => {
      kilat.current[i] = k;
      play('angklung', LANTAI.x, 0.4, LANTAI.z, NADA_UBIN[i]);
    };
    if (T.lampu < LAMPU_PENUH) {
      if (!dekat && T.fase !== 'diam') {
        s.timer.forEach(clearTimeout);
        setTunas({ fase: 'diam', i: 0 });
      }
      if (dekat && T.fase === 'diam') {
        s.tunggu -= dt;
        if (s.tunggu <= 0) {
          // Pelatih memberi contoh, lalu giliran pengunjung.
          setTunas({ fase: 'contoh', i: 0 });
          const urut = BABAK[T.lampu];
          s.timer = urut.map((p, k) =>
            setTimeout(() => {
              nyalakan(p);
              beriAba(p, true);
            }, k * 620),
          );
          s.timer.push(
            setTimeout(() => {
              setTunas({ fase: 'giliran' });
              s.pad = -1; // yang sudah berdiri di ubin pertama langsung dihitung
              s.sejak = 0;
            }, urut.length * 620 + 250),
          );
          s.tunggu = 0.9;
        }
      } else if (!dekat) s.tunggu = 0.6;
      const pad = dekat ? ubinDi(camera.position.x, camera.position.z) : null;
      if (pad !== s.pad && getTunas().fase === 'giliran') {
        s.pad = pad;
        const h = injak(pad);
        if (h) s.sejak = 0;
        if (h === 'salah') {
          play('kendang', LANTAI.x, 0.3, LANTAI.z, 'dut');
          kabari('Hampir', 'Lihat sekali lagi, ya.');
          s.tunggu = 1.1;
        } else if (h) {
          nyalakan(pad, 1.4);
          beriAba(pad, false);
        }
        if (h === 'babak' || h === 'debut') aba.girang = performance.now() + 350;
        if (h === 'babak') {
          const n = getTunas().lampu;
          kabari(`Babak ${n} dari ${LAMPU_PENUH}`, n === 1 ? 'Lihat kanopi teaternya, lampunya mulai menyala.' : 'Lampu teaternya bertambah lagi.');
          s.tunggu = 1.8;
        }
        if (h === 'debut') {
          play('gong', TEATER.x, 1, TEATER.z, 'gong');
          kabari('Semua lampu menyala', 'Malam debut dimulai. Datanglah ke pintu teater.');
        }
      }
      s.sejak += dt;
      // Ketukan pelan selama latihan: dut di hitungan ganjil, pak di genap.
      s.ketuk -= dt;
      if (getTunas().fase !== 'diam' && s.ketuk <= 0) {
        s.ketuk = 0.62;
        s.hitung += 1;
        play('kendang', LANTAI.x, 0.3, LANTAI.z - 1, s.hitung % 2 ? 'dut' : 'pak', 0.45);
      }
    }
    const G = getTunas();
    const target = G.fase === 'giliran' && s.sejak > 2.5 ? BABAK[G.lampu]?.[G.i] : -1;
    mats.forEach((m, i) => {
      kilat.current[i] = Math.max(0, kilat.current[i] - dt * 1.9);
      const ajak = i === target ? 0.22 + 0.16 * Math.sin(clock.elapsedTime * 4) : 0;
      const k = Math.min(1.4, G.lampu >= LAMPU_PENUH ? 0.45 : Math.max(0.08, kilat.current[i], ajak));
      m.color.copy(GELAP).lerp(WARNA_PAD[i], Math.min(1, 0.25 + k));
      m.emissive.copy(WARNA_PAD[i]);
      m.emissiveIntensity = 1.5 * k;
    });
  });
  return mats.map((m, i) => {
    const [x, z] = pusatUbin(i);
    return <mesh key={i} geometry={PAD_GEO} material={m} position={[x, 0.02, z]} receiveShadow userData={{ walkIgnore: true, noCast: true }} />;
  });
}

// ------------------------------------------------------------ malam debut

const SINAR_GEO = new THREE.CylinderGeometry(0.55, 0.05, 6, 24, 1, true).translate(0, 3, 0);
function LampuSorot() {
  const refs = useRef([]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uK: { value: 0 } },
        vertexShader: 'varying float vY; varying float vD; void main() { vY = clamp(position.y / 6.0, 0.0, 1.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = abs(dot(normalize(normalMatrix * normal), normalize(mv.xyz))); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uK; varying float vY; varying float vD; void main() { float a = uK * 0.42 * pow(clamp(1.0 - vY, 0.0, 1.0), 1.4) * pow(clamp(vD, 0.0, 1.0), 1.5); gl_FragColor = vec4(vec3(1.0, 0.9, 0.74) * a, a); }',
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ clock }, dt) => {
    const u = mat.uniforms.uK;
    u.value += ((malamDebut() ? 1 : 0) - u.value) * Math.min(1, dt * 0.8);
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    refs.current.forEach((m, i) => {
      if (!m) return;
      m.visible = u.value > 0.01;
      m.rotation.set(0.42 * Math.sin(t * 0.5 + i * 2), 0, (i ? -1 : 1) * (0.32 + 0.2 * Math.sin(t * 0.37 + i)));
    });
  });
  return (
    <group position={[TEATER.x, 2.55, TEATER.z]} rotation={[0, TEATER.rotY, 0]}>
      {[-0.35, 0.7].map((x, i) => (
        <mesh key={x} ref={(m) => (refs.current[i] = m)} geometry={SINAR_GEO} material={mat} position={[x, 0, 0.2]} userData={SOFT} raycast={ayem} visible={false} />
      ))}
    </group>
  );
}

const JAM_DEBUT = 19.8;
const GELAP_MS = 900;
/**
 * Malam debut: lampu padam sejenak seperti sebelum pertunjukan, lalu kota sudah
 * malam. Jamnya pindah sekali saja (tiap perubahan jam menggambar ulang kota)
 * dan kembali saat pengunjung meninggalkan pulau.
 */
function LangitMalam() {
  const malam = malamDebut(useSyncExternalStore(subscribeTunas, getTunas));
  useEffect(() => {
    const h = townHour();
    if (!malam || h >= 18.6 || h < 4.5) return undefined;
    let b;
    const a = setTimeout(() => {
      pinjamJam(JAM_DEBUT);
      b = setTimeout(() => setTunas({ padam: false }), 500);
    }, GELAP_MS);
    setTunas({ padam: true });
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      setTunas({ padam: false });
      pinjamJam(null);
    };
  }, [malam]);
  return null;
}

const KERTAS = ['#ff8fb0', '#ffd27a', '#8ad0ff', '#c8a6ff', '#fff4dc'];
const HUJAN_KERTAS = 14; // detik
const depanTeater = (rnd) => diMuka(TEATER, (rnd() - 0.5) * 3.4, 0.7 + rnd() * 2.6);
/** Kertas warna-warni dari atap teater saat malam debut dimulai. */
function Confetti() {
  return <HujanKertas aktif={malamDebut(useSyncExternalStore(subscribeTunas, getTunas))} tempat={depanTeater} tunda={GELAP_MS + 700} />;
}

/** Hujan kertas sekali tiap `aktif` menyala; `tempat(rnd)` → [x, z]. */
export function HujanKertas({ aktif, tempat, tunda }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!aktif || isMotionOff()) return undefined;
    const a = setTimeout(() => setOn(true), tunda);
    const b = setTimeout(() => setOn(false), tunda + HUJAN_KERTAS * 1000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      setOn(false);
    };
  }, [aktif, tunda]);
  const { geo, mat } = useMemo(() => {
    const rnd = makeRng(1612);
    const pos = [];
    const acak = [];
    const warna = [];
    const c = new THREE.Color();
    for (let i = 0; i < 220; i++) {
      const [x, z] = tempat(rnd);
      pos.push(x, 3.2, z);
      acak.push(rnd(), rnd(), rnd());
      warna.push(...c.set(KERTAS[i % KERTAS.length]).toArray());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aAcak', new THREE.Float32BufferAttribute(acak, 3));
    g.setAttribute('aWarna', new THREE.Float32BufferAttribute(warna, 3));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: { value: 0 }, uS: { value: 800 } },
      vertexShader: `attribute vec3 aAcak; attribute vec3 aWarna; uniform float uT, uS; varying vec3 vW; varying float vA, vP;
        void main() { float t = uT - aAcak.x * 6.0; float y = 3.2 + aAcak.z - t * (0.42 + 0.2 * aAcak.y);
          vec3 p = vec3(position.x + 0.22 * sin(t * 1.7 + aAcak.y * 6.3), max(y, 0.06), position.z + 0.2 * cos(t * 1.4 + aAcak.z * 6.3));
          vA = step(0.0, t) * (1.0 - smoothstep(${(HUJAN_KERTAS - 2).toFixed(1)}, ${HUJAN_KERTAS.toFixed(1)}, uT)); vP = y > 0.06 ? t * 5.0 + aAcak.x * 6.3 : 1.2; vW = aWarna;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(0.05 * uS / max(0.3, -mv.z), 26.0); }`,
      fragmentShader: `varying vec3 vW; varying float vA, vP;
        void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float c = cos(vP * 0.4), s = sin(vP * 0.4); q = mat2(c, -s, s, c) * q;
          if (abs(q.x) > 0.62 || abs(q.y) > 0.18 + 0.42 * abs(sin(vP)) || vA < 0.02) discard; gl_FragColor = vec4(vW * (0.75 + 0.35 * abs(sin(vP))), vA);
          #include <colorspace_fragment>
        }`,
    });
    return { geo: g, mat: m };
  }, [tempat]);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  useFrame(({ size, viewport, camera }, dt) => {
    if (!on) {
      mat.uniforms.uT.value = 0;
      return;
    }
    mat.uniforms.uT.value += Math.min(dt, 0.1);
    mat.uniforms.uS.value = (size.height * viewport.dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  });
  return on ? <points geometry={geo} material={mat} userData={SOFT} raycast={ayem} frustumCulled={false} /> : null;
}

export function CeritaTunas() {
  const { at } = useSyncExternalStore(subscribeTunas, getTunas);
  const camera = useThree((s) => s.camera);
  const [dekat, setDekat] = useState(false);
  const st = useRef({ t: 0, on: false, teks: 0 });
  const telapak = useMemo(() => telapakTunas(), []);
  const play = useMemo(() => {
    const pos = new THREE.Vector3();
    return (name, x, y, z, note, keras = 1) => {
      const s = trainSfxSpace(camera, pos.set(x, y, z), 12);
      playTrainSfx(name, s.level * keras, s.pan, note);
    };
  }, [camera]);
  useEffect(() => () => setTunas({ teks: null }), []);
  useFrame((_, dt) => {
    const s = st.current;
    if (s.teks > 0) {
      s.teks -= Math.min(dt, 0.1);
      if (s.teks <= 0) setTunas({ teks: null });
    }
    s.t -= dt;
    if (s.t > 0) return;
    s.t = 0.15;
    const { x, y, z } = camera.position;
    const on = Math.hypot(x - I.x, z - I.z) < 14;
    if (on !== s.on) {
      s.on = on;
      setDekat(on);
      if (!on && getTunas().at === LANGKAH_TUNAS.length - 1) setTunas({ usai: true });
    }
    // Pejalan kaki di darat, bukan penumpang kereta dan bukan kamera peta.
    if (!on || y > 1.4 || railDist(x, z) < 0.62) return;
    if (baruLanjut('tunas')) kabari('Ceritanya dilanjutkan', 'Ikuti cahaya ke perhentian berikutnya.');
    if (sampaiTunas(x, z)) s.teks = LAMA_TEKS;
  });
  if (!dekat) return null;
  const next = LANGKAH_TUNAS[at + 1];
  return (
    <group userData={SOFT}>
      <Telapak at={at} daftar={telapak} />
      {next && at >= 0 && <Titik T={next} />}
      {next && <Pemandu T={next} />}
      <LantaiLatihan play={play} />
      <LampuSorot />
      <Confetti />
      <LangitMalam />
    </group>
  );
}
