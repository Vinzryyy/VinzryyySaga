/**
 * Ruang dalam Gedung Teater. Kayu dan kursinya dari scripts/blender/teater.py;
 * tirai, lampu, penonton, dan lightstick dari kode. Semua mengikuti satu waktu
 * adegan (`waktu.current.t`, detik sejak duduk; -1 = belum mulai) lewat
 * adegan() di layout.js (dari kursi) atau adeganDebut() di debut.js (dari balik
 * tirai). Tidak ada sosok Eli: tempatnya di panggung kosong.
 */
import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { playSfx } from '../../../lib/townSfx';
import EyeLevelControls from '../kit/EyeLevelControls';
import { B, createFigure, disposeFigure, figureMaterial } from '../kit/figureKit';
import { poseBreath, poseCheer, posePenlight, poseReset, poseSeatSway, poseSit } from '../kit/figureMotion';
import LightShaft from '../kit/LightShaft';
import RuangSentuh from '../kit/RuangSentuh';
import { pisahGeometri } from '../kit/pisahGeometri';
import { makeRng } from '../kit/rng';
import { buatTitikLembut } from '../kit/titikLembut';
import KameraTitik from '../kit/KameraTitik';
import { ModelBoundary, useBakedModel } from '../peta/BakedModel';
import Lautan from './Lautan';
import { mulaiGumam, tepuk } from './suara';
import { LANGKAH, MASUK_PANGGUNG, PUNCAK, R_PIJAK, R_TANDA, WAKTU_DEBUT, adeganDebut, gelombang, gerakPanggung, nyalaStick, teksDebut, teksPuncak } from './debut';
import { NADA_UBIN } from '../peta/linimasa/jejakTunas';
import { playTrainSfx } from '../../../lib/trainSfx';
import { BUNGA, EYE, EYE_DUDUK, KURSI, LENTERA, LENTERA_SENTUH, MASUK, PANGGUNG, SOROT, TIRAI_SENTUH, TITIK, WAKTU, POT, adegan, gerak, lantaiY, penontonSentuh, teksCerita } from './layout';

const WARNA = ['#ff5d8f', '#ff9ec0', '#fff0d8', '#ffb35c'];
const WARNA_PUNCAK = new THREE.Color('#ff7fa6');
const GELAP = new THREE.Color('#000000');
const noRay = { raycast: () => null };
const _m = new THREE.Matrix4();

// ------------------------------------------------------------ ruangan

/** Bohlam cermin rias di balik tirai (letaknya sama dengan teater.py). */
const RIAS = Array.from({ length: 12 }, (_, i) => [-3.885, 1.5 + 0.2 * (i % 6), -7.75 + (i < 6 ? -0.42 : 0.42)]);
const BOLA_RIAS = new THREE.SphereGeometry(0.031, 12, 10);
function BohlamRias() {
  const ref = useRef();
  useLayoutEffect(() => {
    RIAS.forEach((p, i) => ref.current.setMatrixAt(i, _m.makeTranslation(...p)));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, []);
  return (
    <instancedMesh ref={ref} args={[BOLA_RIAS, undefined, RIAS.length]} {...noRay}>
      <meshBasicMaterial color={[1.7, 1.15, 0.7]} toneMapped={false} />
    </instancedMesh>
  );
}

function Ruangan({ isMobile, isi, sentuh, waktu }) {
  const belakang = useRef();
  useFrame(() => {
    if (belakang.current) belakang.current.visible = waktu.current.mode === 'panggung' && waktu.current.tirai < 0.01;
  });
  const { geo, map } = useBakedModel('teater', isMobile ? 'teater-m' : 'teater');
  const { ruang, panggung, benda } = useMemo(() => {
    const r = pisahGeometri(geo.RuangTeater, SOROT);
    const p = pisahGeometri(geo.PanggungTeater, BUNGA);
    const pakai = (daftar, potong, bunyi) => daftar.map((b) => ({ ...b, geo: potong?.[b.id], bunyi: () => playSfx(bunyi) }));
    return {
      ruang: r.sisa,
      panggung: p.sisa,
      benda: [
        ...pakai(SOROT, r.potong, 'tap'),
        ...pakai(BUNGA, p.potong, 'chime'),
        ...pakai(LENTERA_SENTUH, null, 'lonceng'),
        ...pakai(TIRAI_SENTUH, null, 'paperSlide'),
        ...pakai(penontonSentuh(isi), null, 'tap'),
      ],
    };
  }, [geo, isi]);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ map, roughness: 0.75, side: THREE.DoubleSide }), [map]);
  useEffect(
    () => () => {
      benda.forEach((b) => b.geo?.dispose());
      ruang.dispose();
      panggung.dispose();
    },
    [benda, ruang, panggung],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <>
      <RuangSentuh ruang="teater" pot={POT} benda={benda} material={material} {...sentuh} />
      <mesh geometry={ruang} {...noRay}>
        <meshStandardMaterial map={map} roughness={0.82} />
      </mesh>
      <mesh geometry={panggung} {...noRay}>
        <meshStandardMaterial map={map} roughness={0.46} side={THREE.DoubleSide} />
      </mesh>
      {geo.BelakangTeater && (
        <mesh ref={belakang} geometry={geo.BelakangTeater} {...noRay}>
          <meshStandardMaterial map={map} roughness={0.6} side={THREE.DoubleSide} />
          <BohlamRias />
        </mesh>
      )}
    </>
  );
}

/** Bila model gagal dimuat: lantai dan panggung polos, adegannya tetap jalan. */
const RuangPolos = () => (
  <>
    <mesh position={[0, -0.05, 0]} {...noRay}>
      <boxGeometry args={[14, 0.1, 19]} />
      <meshStandardMaterial color="#5a3d2b" />
    </mesh>
    <mesh position={[0, 0.5, -5.7]} {...noRay}>
      <boxGeometry args={[10, 1, 7]} />
      <meshStandardMaterial color="#8a6040" />
    </mesh>
  </>
);

/** Bohlam di mulut lampu gantung. */
const KERTAS = new THREE.SphereGeometry(0.056, 14, 10).translate(0, -0.52, 0);

function KursiDanLentera({ sentuhRef, waktu, onKursi, onHover, kosong }) {
  const { geo, map } = useBakedModel('teater-isi');
  const kursi = useRef();
  const lentera = useRef();
  const kertas = useRef();
  const matKertas = useMemo(() => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), []);
  useEffect(() => () => matKertas.dispose(), [matKertas]);
  useLayoutEffect(() => {
    KURSI.forEach((k, i) => kursi.current.setMatrixAt(i, _m.makeTranslation(k.x, k.y, k.z)));
    LENTERA.forEach((p, i) => {
      _m.makeTranslation(...p);
      lentera.current.setMatrixAt(i, _m);
      kertas.current.setMatrixAt(i, _m);
    });
    for (const r of [kursi, lentera, kertas]) {
      r.current.instanceMatrix.needsUpdate = true;
      r.current.computeBoundingSphere();
    }
  }, []);
  useFrame(({ clock }) => {
    // Lentera yang disentuh berayun dari talinya.
    let ubah = false;
    LENTERA.forEach((p, i) => {
      const t = clock.elapsedTime - (sentuhRef.current[`lentera-${i}`] ?? -99);
      if (t > 4 || isMotionOff()) return;
      const e = Math.exp(-1.1 * t) * Math.min(1, (4 - t) * 3);
      _m.makeRotationX(0.6 * e * Math.sin(t * 5)).setPosition(...p);
      lentera.current.setMatrixAt(i, _m);
      kertas.current.setMatrixAt(i, _m);
      ubah = true;
    });
    if (ubah) lentera.current.instanceMatrix.needsUpdate = kertas.current.instanceMatrix.needsUpdate = true;
    const k = waktu.current.lampu;
    matKertas.color.setRGB(0.06 + 1.5 * k, 0.03 + 0.95 * k, 0.015 + 0.5 * k);
  });
  const pilih = (e) => (kosong.has(e.instanceId) ? KURSI[e.instanceId] : null);
  return (
    <>
      <instancedMesh
        ref={kursi}
        args={[geo.KursiTeater, undefined, KURSI.length]}
        onClick={(e) => {
          if (e.delta > 6 || e.distance > 7) return;
          const k = pilih(e);
          if (k) {
            e.stopPropagation();
            onKursi(k);
          }
        }}
        onPointerMove={(e) => onHover(e.distance < 7 && !!pilih(e))}
        onPointerOut={() => onHover(false)}
      >
        <meshStandardMaterial map={map} roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={lentera} args={[geo.LenteraTeater, undefined, LENTERA.length]} {...noRay}>
        <meshStandardMaterial map={map} roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={kertas} args={[KERTAS, matKertas, LENTERA.length]} {...noRay} />
    </>
  );
}

// ------------------------------------------------------------ tirai

const NU = 264;
const NV = 6;
/** Satu belah tirai; k 0 = tertutup, 1 = terkumpul di sisi. */
function lipat(geo, s, k, colek = 0) {
  const p = geo.attributes.position;
  const w = 4.75 - 3.95 * k;
  const amp = 0.055 + 0.1 * k;
  for (let j = 0; j <= NV; j++) {
    const v = j / NV;
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      const a = u * 27 * Math.PI + Math.sin(u * 9) * 0.9 + Math.sin(u * 31) * 0.35;
      p.setXYZ(j * (NU + 1) + i, s * (4.72 - u * w), PANGGUNG.y + 0.03 + v * 3.95, PANGGUNG.tirai + Math.sin(a) * amp * (1.1 - 0.35 * v) + 0.03 * Math.sin(u * 5 + v * 2) + colek * Math.sin(u * 14 - v * 3) * (1 - v));
    }
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
}

function Tirai({ waktu, sentuhRef }) {
  const belah = useMemo(
    () =>
      [-1, 1].map((s) => {
        const g = new THREE.PlaneGeometry(1, 1, NU, NV);
        const col = [];
        const merah = new THREE.Color('#6d101c');
        const emas = new THREE.Color('#4a0b14');
        for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) (j === 0 ? emas : merah).toArray(col, col.length);
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        lipat(g, s, 0);
        return { s, g };
      }),
    [],
  );
  useEffect(() => () => belah.forEach((b) => b.g.dispose()), [belah]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide, emissive: '#5c0c12', emissiveIntensity: 0 }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const celah = useRef();
  const last = useRef(0);
  const goyang = useRef([false, false]);
  useFrame(({ clock }) => {
    const t = waktu.current.tirai;
    // Dari belakang: lampu ruangan merembes lewat kain dan celah di bawahnya.
    const rembes = waktu.current.mode === 'panggung' && t < 0.05 ? waktu.current.lampu : 0;
    mat.emissiveIntensity = 0.16 * rembes;
    celah.current.visible = rembes > 0.01;
    celah.current.material.color.setRGB(1.5 * rembes, 0.8 * rembes, 0.4 * rembes);
    const k = isMotionOff() ? Math.round(t) : t;
    belah.forEach((b, i) => {
      const s = clock.elapsedTime - (sentuhRef.current[`tirai-${b.s}`] ?? -99);
      const main = s < 3 && !isMotionOff();
      if (k === last.current && !main && !goyang.current[i]) return;
      goyang.current[i] = main;
      lipat(b.g, b.s, k, main ? 0.22 * Math.exp(-1.5 * s) * Math.sin(s * 7) : 0);
    });
    last.current = k;
  });
  return (
    <>
      {belah.map((b) => (
        <mesh key={b.s} geometry={b.g} material={mat} frustumCulled={false} {...noRay} />
      ))}
      <mesh ref={celah} position={[0, PANGGUNG.y + 0.016, PANGGUNG.tirai + 0.02]} {...noRay}>
        <boxGeometry args={[9.1, 0.02, 0.05]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
    </>
  );
}

// ------------------------------------------------------------ panggung: titik terang dan bunga lampu

/** Lima kelopak dari bohlam di kelir: bentuk yang sama dengan Panggung Terakhir. */
const BOHLAM = (() => {
  const out = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    for (let i = 0; i < 22; i++) {
      const u = i < 11 ? i / 11 : (22 - i) / 11;
      const r = 0.3 + 1.32 * u;
      const w = (i < 11 ? 1 : -1) * 0.52 * Math.sin(Math.PI * u ** 1.15) ** 0.8;
      out.push([Math.sin(a) * r + Math.cos(a) * w, 3.45 + Math.cos(a) * r - Math.sin(a) * w, PANGGUNG.belakang + 0.16]);
    }
  }
  return out;
})();
const BOLA = new THREE.SphereGeometry(0.028, 8, 6);
/** Tanda silang dari pita menyala di tengah panggung. */
function Silang({ waktu }) {
  const mat = useRef();
  useFrame(({ clock }) => {
    const w = waktu.current;
    const ajak = w.mode === 'panggung' && w.t < 0;
    const k = ajak ? 0.85 + (isMotionOff() ? 0 : 0.35 * Math.sin(clock.elapsedTime * 2.6)) : 0.28;
    mat.current.color.setRGB(0.5 * k, 1.25 * k, 0.75 * k);
  });
  const bahan = <meshBasicMaterial ref={mat} toneMapped={false} />;
  return (
    <group position={[TITIK.x, PANGGUNG.y + 0.007, TITIK.z]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
      <mesh {...noRay}>
        <shapeGeometry args={[PITA]} />
        {bahan}
      </mesh>
    </group>
  );
}
const PITA = (() => {
  const a = 0.025;
  const b = 0.2;
  const s = new THREE.Shape();
  [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
})();

function Titik({ waktu }) {
  const lampu = useRef();
  const berkas = useRef();
  const bohlam = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  useEffect(() => () => bohlam.dispose(), [bohlam]);
  useLayoutEffect(() => {
    BOHLAM.forEach((p, i) => lampu.current.setMatrixAt(i, _m.makeTranslation(...p)));
    lampu.current.instanceMatrix.needsUpdate = true;
    lampu.current.computeBoundingSphere();
  }, []);
  useFrame(() => {
    const { sorot, stick, sx, sz, di2 } = waktu.current;
    // Pengunjung di dalam sorot: berkasnya ditipiskan supaya pandangannya bersih.
    berkas.current.traverse((o) => {
      if (o.material?.uniforms) o.material.uniforms.uOpacity.value = (0.62 - 0.5 * di2) * sorot;
    });
    berkas.current.visible = sorot > 0.004;
    berkas.current.position.set(sx - TITIK.x, 0, sz - TITIK.z);
    const k = 0.06 + 1.5 * stick;
    bohlam.color.setRGB(k, k * 0.72, k * 0.6);
  });
  return (
    <>
      <instancedMesh ref={lampu} args={[BOLA, bohlam, BOHLAM.length]} {...noRay} />
      <group ref={berkas}>
        <LightShaft from={[TITIK.x, 6.3, TITIK.z + 0.4]} to={[TITIK.x, PANGGUNG.y - 0.9, TITIK.z]} r0={0.14} r1={1.05} color="#ffe2c4" opacity={0} segments={40} />
      </group>
      <Silang waktu={waktu} />
    </>
  );
}

/** Berkas lampu depan ke arah panggung, dan silaunya bila dilihat dari panggung. */
function LampuDepan({ waktu, peta }) {
  const berkas = useRef();
  const silau = useRef();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(SOROT.flatMap((s) => [s.poros[0] * 0.98, s.poros[1] - 0.12, s.poros[2] - 0.22]), 3));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(({ clock }) => {
    const w = waktu.current;
    const k = w.mode === 'panggung' ? Math.max(0.35 * w.sorot, w.puncak) : 0.25 * w.sorot;
    berkas.current.visible = silau.current.visible = k > 0.01;
    if (k <= 0.01) return;
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    berkas.current.children.forEach((g, i) => {
      g.rotation.z = 0.16 * Math.sin(t * 0.7 + i * 0.9) * w.puncak;
      g.traverse((o) => {
        if (o.material?.uniforms) o.material.uniforms.uOpacity.value = 0.2 * k;
      });
    });
    silau.current.material.opacity = 0.6 * k;
  });
  return (
    <>
      <group ref={berkas}>
        {SOROT.map((s, i) => (
          <group key={s.id} position={s.poros}>
            <LightShaft from={[0, 0, 0]} to={[-s.poros[0] * 0.75, -4.4, -6.2]} r0={0.08} r1={0.75} color={i % 2 ? '#ff9ab8' : '#ffe0bc'} opacity={0} segments={24} />
          </group>
        ))}
      </group>
      <points ref={silau} geometry={geo} renderOrder={5} {...noRay}>
        <pointsMaterial map={peta} size={1.1} color="#ffe6cc" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}

// ------------------------------------------------------------ penonton dan lightstick

const STICK = new THREE.CapsuleGeometry(0.02, 0.17, 3, 8);
const SKALA = 2.1;
const KULIT = ['#ecccae', '#d6b494', '#c89f7c', '#efd0b4'];
const BAJU = ['#a3606c', '#3c3f46', '#6f8478', '#cfc6b4', '#93733c', '#5c4354', '#b98a94', '#55585f'];
const RAMBUT = ['short', 'bob', 'pony', 'long', 'twin', 'cropped', 'bun'];

/** Kursi yang diduduki warga; barisan tengah (dekat lorong) disisakan untuk pengunjung. */
export const jumlahPenonton = (isMobile, penuh = false) => (penuh ? (isMobile ? 30 : KURSI.length) : isMobile ? 20 : 42);
/** penuh = dilihat dari panggung: kursi tengah pun terisi. */
export function pilihPenonton(n, penuh = false) {
  const rng = makeRng(1612);
  const calon = KURSI.map((k, i) => ({ i, k, r: rng() })).filter(({ k }) => penuh || !(k.baris >= 1 && k.baris <= 3 && Math.abs(k.x) < 2));
  return calon.sort((a, b) => a.r - b.r).slice(0, n).map((c) => c.i);
}

function Penonton({ waktu, isi, sticks, sentuhRef }) {
  const orang = useMemo(() => {
    const rng = makeRng(77);
    const material = figureMaterial();
    const list = isi.map((i, n) => {
      const k = KURSI[i];
      const fig = createFigure(
        {
          body: ['dewasa', 'ramping', 'remaja', 'kekar'][n % 4],
          outfit: ['shirt', 'shirt', 'dress', 'shirt'][n % 4],
          // Orang ke-3 menyimpan kelopak dan disebut berbaju biru di petunjuknya.
          top: n === 3 ? '#2f5fa8' : BAJU[(n * 3) % BAJU.length],
          bottom: ['#3a3a4a', '#4a5a72', '#5a4634'][n % 3],
          ...(n % 5 === 1 && n !== 3 ? { hoodie: true } : {}),
          ...(n % 6 === 4 ? { jacket: ['#2f3542', '#5a4a3c', '#6d747c'][n % 3] } : {}),
          longSleeve: n % 3 !== 0,
          shoes: '#d8d4cc',
          hair: ['#1f1a17', '#2a1f1a', '#3a2a20'][n % 3],
          hairStyle: RAMBUT[Math.floor(rng() * RAMBUT.length)],
          skin: KULIT[Math.floor(rng() * KULIT.length)],
          seed: 700 + n,
        },
        material,
      );
      const s = fig.m.scale * SKALA;
      const cahaya = new THREE.MeshBasicMaterial({ toneMapped: false });
      const stick = new THREE.Mesh(STICK, cahaya);
      stick.scale.setScalar(1 / s);
      stick.position.y = -0.09;
      stick.raycast = () => {};
      fig.mesh.raycast = () => {};
      fig.bones[B.handR].add(stick);
      return { kursi: i, k, fig, s, cahaya, stick, warna: new THREE.Color(WARNA[n % WARNA.length]), seed: n * 1.7, d: Math.hypot(k.x - TITIK.x, k.z - TITIK.z), urut: isi.length > 1 ? ((n * 0.618034) % 1) : 0 };
    });
    return { list, material };
  }, [isi]);
  useEffect(
    () => () => {
      orang.list.forEach((o) => {
        disposeFigure(o.fig);
        o.cahaya.dispose();
      });
      orang.material.dispose();
    },
    [orang],
  );
  useEffect(() => {
    sticks.current = orang.list.map((o) => o.stick);
  }, [orang, sticks]);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    const w = waktu.current;
    const { angkat } = w;
    const beat = (t * 66) / 60;
    for (const o of orang.list) {
      const stick = nyalaStick(w.stick, o.urut);
      const g = gelombang(w.t2, o.d);
      const naik = Math.max(angkat, g, 0.75 * w.puncak);
      poseReset(o.fig);
      poseSit(o.fig, 0.47 / o.s);
      poseBreath(o.fig, t, o.seed);
      poseSeatSway(o.fig, beat + o.seed * 0.02, 0.4 * stick);
      posePenlight(o.fig, beat + o.seed * 0.03, stick * (0.7 + 0.3 * naik), { lift: 0.5 * naik });
      // Disentuh: ia bersorak sebentar.
      const s = clock.elapsedTime - (sentuhRef.current[`orang-${o.kursi}`] ?? -99);
      if (s < 2.4 && !isMotionOff()) poseCheer(o.fig, s, Math.min(1, s * 5, (2.4 - s) * 3));
      o.stick.visible = stick > 0.02;
      o.cahaya.color.copy(o.warna).lerp(WARNA_PUNCAK, w.puncak).multiplyScalar(stick * (1.7 + 1.2 * g + 0.5 * w.puncak));
      o.stick.userData.k = stick * (1 + 0.8 * g);
    }
  });
  return orang.list.map((o) => (
    <group key={o.k.id} position={[o.k.x, o.k.y, o.k.z + 0.06]} rotation={[0, Math.PI, 0]} scale={o.s}>
      <primitive object={o.fig.mesh} />
    </group>
  ));
}

const _v = new THREE.Vector3();
const _c = new THREE.Color();

// ------------------------------------------------------------ pendar, debu, kelopak

/** Pendar di sekeliling tiap lightstick, semuanya satu gambar. */
function Pendar({ waktu, isi, sticks, peta }) {
  const ref = useRef();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const warna = isi.flatMap((_, n) => new THREE.Color(WARNA[n % WARNA.length]).toArray());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(isi.length * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
    return g;
  }, [isi]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(() => {
    const k = waktu.current.stick;
    ref.current.visible = k > 0.02;
    if (!ref.current.visible) return;
    const p = geo.attributes.position;
    const c = geo.attributes.color;
    sticks.current.forEach((s, i) => {
      if (i >= p.count) return;
      p.setXYZ(i, ...s.getWorldPosition(_v).toArray());
      _c.set(WARNA[i % WARNA.length]).lerp(WARNA_PUNCAK, waktu.current.puncak).multiplyScalar(s.userData.k ?? 0);
      c.setXYZ(i, _c.r, _c.g, _c.b);
    });
    p.needsUpdate = c.needsUpdate = true;
    ref.current.material.opacity = 0.55;
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false} renderOrder={4} {...noRay}>
      <pointsMaterial map={peta} size={0.8} vertexColors transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

const N_DEBU = 70;
function Debu({ waktu, peta }) {
  const ref = useRef();
  const { geo, asal } = useMemo(() => {
    const rng = makeRng(2018);
    const a = Array.from({ length: N_DEBU }, () => [rng() * Math.PI * 2, Math.sqrt(rng()), rng() * 4.6, 0.04 + rng() * 0.05]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N_DEBU * 3), 3));
    return { geo: g, asal: a };
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(({ clock }) => {
    const k = waktu.current.sorot;
    ref.current.visible = k > 0.02;
    if (!ref.current.visible) return;
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    asal.forEach(([a, r, h, v], i) => {
      const y = (h + t * v) % 4.6;
      const lebar = (0.85 - 0.13 * y) * r;
      geo.attributes.position.setXYZ(i, waktu.current.sx + Math.cos(a + t * v) * lebar, PANGGUNG.y + 0.1 + y, waktu.current.sz + Math.sin(a + t * v) * lebar);
    });
    geo.attributes.position.needsUpdate = true;
    // Dari titik tengah debunya tepat di depan mata: pudarkan.
    ref.current.material.opacity = 0.5 * k * (1 - Math.max(waktu.current.angkat, 0.8 * waktu.current.di2));
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false} renderOrder={4} {...noRay}>
      <pointsMaterial map={peta} size={0.045} color="#ffe9cf" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/** Kelopak aprikot turun di panggung sesudah cahaya diambil. */
const N_KELOPAK = 90;
const KELOPAK = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.05);
  s.bezierCurveTo(0.055, -0.02, 0.045, 0.05, 0, 0.042);
  s.bezierCurveTo(-0.045, 0.05, -0.055, -0.02, 0, -0.05);
  return new THREE.ShapeGeometry(s, 5);
})();
const _o = new THREE.Object3D();
function Kelopak({ waktu }) {
  const ref = useRef();
  const umur = useRef(0);
  const asal = useMemo(() => {
    const rng = makeRng(1216);
    return Array.from({ length: N_KELOPAK }, () => ({ x: (rng() - 0.5) * 8, z: -8.4 + rng() * 5.6, v: 0.45 + rng() * 0.35, d: rng() * 9, a: rng() * 6.3, s: 0.8 + rng() * 0.6 }));
  }, []);
  useFrame((_, dt) => {
    const on = (waktu.current.selesai || waktu.current.puncak > 0.05) && !isMotionOff();
    ref.current.visible = on;
    if (!on) return;
    umur.current += Math.min(dt, 0.1);
    asal.forEach((p, i) => {
      const t = umur.current - p.d;
      const y = PANGGUNG.y + 4.9 - Math.max(0, t) * p.v;
      const jatuh = y <= PANGGUNG.y + 0.02;
      const w = jatuh ? (4.88 / p.v) : Math.max(0, t);
      _o.position.set(p.x + Math.sin(w * 1.1 + p.a) * 0.3, Math.max(y, PANGGUNG.y + 0.015), p.z + Math.cos(w * 0.8 + p.a) * 0.16);
      if (jatuh) _o.rotation.set(-Math.PI / 2, 0, p.a);
      else _o.rotation.set(w * 1.7 + p.a, w * 1.1, p.a);
      _o.scale.setScalar(t < 0 ? 1e-4 : p.s);
      _o.updateMatrix();
      ref.current.setMatrixAt(i, _o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[KELOPAK, undefined, N_KELOPAK]} frustumCulled={false} {...noRay}>
      <meshStandardMaterial color="#ffd3dc" emissive="#ff9db3" emissiveIntensity={0.25} roughness={0.8} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

// ------------------------------------------------------------ lampu

function Lampu({ waktu }) {
  const r = useRef({});
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(TITIK.x, PANGGUNG.y, TITIK.z);
    return o;
  }, []);
  const target2 = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 2, -3.5);
    return o;
  }, []);
  const set = (k) => (o) => {
    r.current[k] = o;
  };
  useFrame(() => {
    const { sorot, angkat, kerja, puncak, sx, sz, mode, tirai } = waktu.current;
    const nyala = waktu.current.stick;
    // Selagi baru satu dua yang menyala, ruangannya tetap gelap.
    const stick = nyala * nyala * (1 + 0.6 * puncak);
    // Tirai tertutup menahan lampu ruangan: di belakangnya hanya lampu kerja biru.
    const balik = mode === 'panggung' && tirai < 0.5;
    const lampu = balik ? 0 : waktu.current.lampu;
    target.position.set(sx, PANGGUNG.y, sz);
    const L = r.current;
    if (!L.hemi) return;
    L.sorot.position.set(sx, 6.3, sz + 0.6);
    L.kerja.intensity = 5 * kerja;
    L.kerja2.intensity = 10 * kerja;
    L.hemi.intensity = (0.1 + 1.1 * lampu + 0.08 * stick + 0.16 * kerja + 0.12 * puncak) * (1 - 0.8 * angkat);
    L.a.intensity = 60 * lampu;
    L.b.intensity = 60 * lampu;
    L.tirai.intensity = 88 * lampu + (mode === 'panggung' ? (balik ? 22 * waktu.current.lampu : 0) : 40) * (1 - lampu) * (1 - sorot);
    L.sorot.intensity = 230 * sorot;
    L.kelir.intensity = 8 * sorot + 16 * stick + 26 * puncak;
    L.laut.intensity = 12 * stick * (1 - 0.75 * angkat);
  });
  return (
    <>
      <hemisphereLight ref={set('hemi')} args={['#ffe3c2', '#5a3a30', 1]} />
      <pointLight ref={set('a')} position={[0, 5.2, 0.5]} color="#ffc98a" distance={16} decay={1.7} />
      <pointLight ref={set('b')} position={[0, 5.2, 5.2]} color="#ffc98a" distance={16} decay={1.7} />
      <spotLight ref={set('tirai')} position={[0, 5.3, 1.6]} target={target2} angle={0.85} penumbra={0.9} color="#ffd9ae" distance={16} decay={1.6} />
      <spotLight ref={set('sorot')} position={[0, 6.3, -4.4]} target={target} angle={0.2} penumbra={0.55} color="#fff0dc" distance={12} decay={1.6} />
      <pointLight ref={set('kelir')} position={[0, 3.4, -7.4]} color="#ff9ab4" distance={8} decay={1.6} />
      <pointLight ref={set('laut')} position={[0, 2.6, 2.6]} color="#ff9cb8" distance={9} decay={1.6} />
      <pointLight ref={set('kerja')} position={[-3.45, 2.1, -7.6]} color="#ffbe85" distance={7} decay={1.6} />
      <pointLight ref={set('kerja2')} position={[3.1, 3.4, -6.2]} color="#8aa0ff" distance={8} decay={1.6} />
      <primitive object={target} />
      <primitive object={target2} />
    </>
  );
}

// ------------------------------------------------------------ waktu, duduk, titik tengah

/** Keadaan awal adegan; mode 'panggung' (dari balik tirai) atau 'kursi'. */
export const waktuAwal = (mode) => ({ mode, t: -1, lampu: 1, tirai: 0, sorot: 0, stick: 0, kerja: mode === 'panggung' ? 1 : 0, usai: 0, angkat: 0, puncak: 0, tp: -1, t2: 99, langkah: 0, sx: TITIK.x, sz: TITIK.z, di2: 0, selesai: false, kabari: false, di: false, teks: null });

/** Memajukan waktu adegan dan mengabari halaman saat kalimat atau tahap berganti. */
function Sutradara({ waktu, panahRef, onTeks, onSelesai, onTitik, onDebut }) {
  const camera = useThree((s) => s.camera);
  const gumam = useRef(null);
  useEffect(() => () => gumam.current?.henti(), []);
  useFrame((_, dt) => {
    const w = waktu.current;
    const d = Math.min(dt, 0.1);
    const { x, z } = camera.position;
    const pentas = w.mode === 'panggung';
    const dari = Math.hypot(x - TITIK.x, z - TITIK.z);
    w.t2 += d;
    if (pentas && w.t < 0 && dari < R_TANDA) {
      w.t = 0;
      onDebut('mulai');
    }
    if (w.t >= 0) w.t += d;
    // Waktu berhenti di sini sampai semua langkah selesai.
    const menari = pentas && w.t >= WAKTU_DEBUT.tari && w.langkah < LANGKAH.length;
    if (menari) {
      w.t = WAKTU_DEBUT.tari;
      if (!w.tari) {
        w.tari = true;
        onDebut('tari');
      }
      const L = LANGKAH[w.langkah];
      if (Math.hypot(x - L.x, z - L.z) < R_PIJAK) {
        w.langkah += 1;
        w.t2 = 0;
        const akhir = w.langkah === LANGKAH.length;
        playTrainSfx('angklung', 1, 0, L.ubin === null ? NADA_UBIN[0] * 2 : NADA_UBIN[L.ubin]);
        tepuk(akhir ? 1 : 0.45, akhir ? 7 : 1.1);
        if (akhir) w.tp = 0;
        onDebut(akhir ? 'puncak' : 'tari', w.langkah);
      }
    }
    if (w.tp >= 0) w.tp += d;
    w.puncak += ((w.tp >= 0 && !w.selesai ? 1 : 0) - w.puncak) * (1 - Math.exp(-d * 1.6));
    const L = pentas && w.tari ? LANGKAH[Math.min(w.langkah, LANGKAH.length - 1)] : TITIK;
    // Panah ke lampu sorot berikutnya, relatif ke arah pandang; hilang bila sudah di depan mata.
    if (panahRef?.current) {
      const sudut = Math.atan2(-(L.x - x), -(L.z - z)) - camera.rotation.y;
      const r = Math.atan2(Math.sin(sudut), Math.cos(sudut));
      panahRef.current.style.transform = `rotate(${(-r).toFixed(3)}rad)`;
      panahRef.current.style.opacity = pentas && w.tari && w.tp < 0 && Math.abs(r) > 0.45 ? 1 : 0;
    }
    const ke = 1 - Math.exp(-d * 5);
    w.sx += (L.x - w.sx) * ke;
    w.sz += (L.z - w.sz) * ke;
    w.di2 += ((pentas && Math.hypot(x - w.sx, z - w.sz) < 0.9 ? 1 : 0) - w.di2) * (1 - Math.exp(-d * 6));

    const a = pentas ? adeganDebut(w.t) : adegan(w.t);
    // Sesudah selesai lampu ruangan naik sedikit, tirai tetap terbuka.
    w.usai += ((w.selesai ? 1 : 0) - w.usai) * (1 - Math.exp(-d * 1.2));
    // Di titik tengah ruangannya gelap lagi: yang kelihatan cuma cahaya.
    w.lampu = Math.max(a.lampu, 0.24 * w.usai) * (1 - 0.93 * w.angkat);
    w.tirai = a.tirai;
    w.sorot = a.sorot;
    w.stick = a.stick;
    w.kerja = a.kerja ?? 0;

    // Gumam penonton terdengar sampai lampu padam.
    if (pentas && w.t < WAKTU_DEBUT.padam + 1.5) gumam.current ??= mulaiGumam();
    if (gumam.current) {
      if (pentas && w.t < WAKTU_DEBUT.tirai) gumam.current.atur(0.55 * a.lampu + (w.t < 0 ? 0.25 : 0));
      else {
        gumam.current.henti();
        gumam.current = null;
      }
    }

    const teks = w.selesai ? null : !pentas ? teksCerita(w.t) : w.tp >= 0 ? teksPuncak(w.tp) : teksDebut(w.t);
    if (teks !== w.teks) {
      w.teks = teks;
      onTeks(teks);
    }
    if ((pentas ? w.tp >= PUNCAK.akhir : w.t >= WAKTU.selesai) && !w.kabari) {
      w.kabari = true;
      onSelesai();
    }
    const di = w.selesai && dari < 0.75;
    w.angkat += ((di ? 1 : 0) - w.angkat) * (1 - Math.exp(-d * 2));
    if (di !== w.di) {
      w.di = di;
      onTitik(di);
    }
  });
  return null;
}

export default function TeaterScene({ isMobile, mode, waktu, panahRef, dudukRef, viewMode, joystickRef, lookRef, onKursi, onHover, onTeks, onSelesai, onTitik, onDebut, sentuh }) {
  const pentas = mode === 'panggung';
  const isi = useMemo(() => pilihPenonton(jumlahPenonton(isMobile, pentas), pentas), [isMobile, pentas]);
  const sticks = useRef([]);
  const peta = useMemo(() => buatTitikLembut(), []);
  useEffect(() => () => peta.dispose(), [peta]);
  const kosong = useMemo(() => {
    const s = new Set(KURSI.keys());
    isi.forEach((i) => s.delete(i));
    return s;
  }, [isi]);
  const jalan = (nx, nz, x, z) => {
    const w = waktu.current;
    if (dudukRef.current.titik) return [x, z];
    if (!pentas || w.selesai) return gerak(nx, nz, x, z, w.tirai > 0.98);
    // Dari berdiri di tanda sampai lampu sorot mengajak, pengunjung diam di tempat.
    if (w.t >= 0 && !w.tari) return [x, z];
    return gerakPanggung(nx, nz, x, z, !!w.tari);
  };
  return (
    <>
      <color attach="background" args={['#0a080b']} />
      <Lampu waktu={waktu} />
      <Suspense fallback={null}>
        <ModelBoundary name="teater" fallback={<RuangPolos />}>
          <Ruangan isMobile={isMobile} isi={isi} sentuh={sentuh} waktu={waktu} />
        </ModelBoundary>
        <ModelBoundary name="teater-isi" fallback={null}>
          <KursiDanLentera sentuhRef={sentuh.sentuhRef} waktu={waktu} onKursi={onKursi} onHover={onHover} kosong={kosong} />
        </ModelBoundary>
      </Suspense>
      <Tirai waktu={waktu} sentuhRef={sentuh.sentuhRef} />
      <Titik waktu={waktu} />
      <LampuDepan waktu={waktu} peta={peta} />
      <Penonton waktu={waktu} isi={isi} sticks={sticks} sentuhRef={sentuh.sentuhRef} />
      <Lautan waktu={waktu} jumlah={isMobile ? 34 : 77} warna={WARNA} puncak={WARNA_PUNCAK} peta={peta} />
      <Pendar waktu={waktu} isi={isi} sticks={sticks} peta={peta} />
      <Debu waktu={waktu} peta={peta} />
      <Kelopak waktu={waktu} />
      <EyeLevelControls key={mode} viewMode={viewMode} joystickRef={joystickRef} lookRef={lookRef} heightAt={lantaiY} eye={EYE} stand={pentas ? MASUK_PANGGUNG : MASUK} constrain={jalan} pitchMin={-0.8} pitchMax={0.9} fovBase={60} devName="teater" />
      <KameraTitik titikRef={dudukRef} eye={EYE_DUDUK} />
      <Sutradara waktu={waktu} panahRef={panahRef} onTeks={onTeks} onSelesai={onSelesai} onTitik={onTitik} onDebut={onDebut} />
    </>
  );
}
