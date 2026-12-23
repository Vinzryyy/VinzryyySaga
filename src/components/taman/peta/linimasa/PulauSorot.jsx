/**
 * Pulau Sorot: panggung konser luar ruang dengan bukit sebagai tribunnya.
 * Model: scripts/blender/pulau_sorot.py. Letak: sorotTata.js, cerita:
 * jejakSorot.js. Semua cahaya digerakkan satu penggerak (CahayaKonser) dengan
 * bahan tanpa lampu sungguhan, supaya kota tidak bertambah berat.
 * "Jeda animasi": sinar diam, ceritanya tetap bisa dijalani.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { baruLanjut } from './ceritaPulau';
import { isMotionOff } from '../../../../lib/motionPref';
import { playTrainSfx, trainSfxSpace } from '../../../../lib/trainSfx';
import { useBakedProps } from '../../kit/BakedProps';
import { nightOf, pinjamJam, townHour, useTownHour } from '../dayClock';
import { kabari } from '../walk/jelajah';
import { Pemandu, Telapak, Titik } from './JejakKecil';
import { LAMA_TEKS } from './jejak';
import { LANGKAH_SOROT, faseSorot, getSorot, malamSorot, nyalakanJalan, nyalakanMenara, sampaiSorot, setSorot, subscribeSorot, telapakSorot, tujuanSorot } from './jejakSorot';
import { setTunas } from './jejakTunas';
import { ISLAND_BY_ID, STATIONS, linimasaGroundY, railDist } from './layout';
import { bahanLayar, tulisanLayar } from './layarSorot';
import { Benda, HujanKertas, RATA_GEO, SOROT_TANAH, Tumbuhan, useNyala } from './PulauTunas';
import { dindingKota, kacaKota, uMalam } from './bahanKota';
import { BOHLAM, BUKIT, GAPURA, GERAI, HADAP, KURSI, LAMPU_BIBIR, LAMPU_GERAK, LAMPU_JALAN, LANTAI_Y, LAYAR, MENARA, PANGGUNG, SAYAP, diPanggung, majuTanjakan } from './sorotTata';

const SOFT = { walkIgnore: true, noCast: true, noShadow: true };
const ayem = () => null;
const I = ISLAND_BY_ID.sorot;
const ST = STATIONS.find((s) => s.id === 'sorot');
const lembut = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

// ------------------------------------------------------------ keadaan cahaya

const HANGAT = new THREE.Color('#ffe2b8');
const DINGIN = new THREE.Color('#9fc4ff');
const WARNA = MENARA.map((m) => new THREE.Color(m.warna));
/** Terang tiap sepertiga panggung, warnanya, layar, dan latar layar per babak. */
const BABAK = {
  biasa: { sinar: 0.3, layar: 0.55, rona: ['#c8517c', '#3b2f86', '#e8a04a'], teks: ['SELAMAT DATANG', 'di Panggung Sorot'] },
  terang: { sinar: 1, layar: 1, rona: ['#ff5d93', '#5a3bd0', '#ffb24a'], teks: ['22.01.2020', 'Rapsodi'] },
  sepi: { sinar: 0, layar: 0, rona: ['#30303a', '#101018', '#30303a'], teks: ['', ''] },
  satu: { sinar: 0.95, layar: 0.95, rona: ['#ffb070', '#a8483c', '#fff0d0'], teks: ['13.03.2021', 'satu barisan'] },
  jauh: { sinar: 0.22, layar: 0.6, rona: ['#4f7fd8', '#16204c', '#bcd4ff'], teks: ['04.09.2021', 'menonton dari jauh'] },
  penuh: { sinar: 1, layar: 1, rona: ['#ff7a4a', '#c02a78', '#ffe08a'], teks: ['200', '20 November 2021'] },
};
/** Terang yang sudah dihaluskan; ditulis CahayaKonser, dibaca bagian lain tiap frame. */
const cahaya = { g: [0, 0, 0], warna: WARNA.map((c) => c.clone()), layar: 0, penuh: 0, kursi: 0, sepi: 0 };
const sepertiga = (u) => (u < 1 / 3 ? 0 : u < 2 / 3 ? 1 : 2);

// ------------------------------------------------------------ sinar panggung

const SINAR_GEO = new THREE.CylinderGeometry(1, 0.12, 1, 20, 1, true).translate(0, 0.5, 0);
const DI_PANGGUNG = LAMPU_GERAK.map(([x, y, z]) => {
  const [wx, wz] = diPanggung(x, z);
  return { p: new THREE.Vector3(wx, y - 0.04, wz), x, belakang: z < 0 };
});
const SOROT_MENARA = MENARA.map((m) => new THREE.Vector3(m.x, 1.8, m.z));
const JUMLAH_SINAR = DI_PANGGUNG.length + MENARA.length;
const LENSA_GEO = new THREE.SphereGeometry(0.034, 10, 8);
const BOHLAM_GEO = new THREE.SphereGeometry(0.017, 8, 6);
const NYALA_MAT = new THREE.MeshBasicMaterial({ toneMapped: false });

function CahayaKonser() {
  const S = useSyncExternalStore(subscribeSorot, getSorot);
  const night = nightOf(useTownHour());
  const sinar = useRef(null);
  const lensa = useRef(null);
  const bohlam = useRef(null);
  const kolam = useRef([]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uMalam: { value: 0 } },
        vertexShader: `varying float vY, vD; varying vec3 vW;
          void main() { vY = position.y; vW = instanceColor; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
            vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * vec3(normal.x, 0.0, normal.z));
            vD = abs(dot(n, normalize(mv.xyz))) * smoothstep(0.4, 2.6, -mv.z); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float uMalam; varying float vY, vD; varying vec3 vW;
          void main() { float a = pow(clamp(1.0 - vY, 0.0, 1.0), 1.5) * pow(clamp(vD, 0.0, 1.0), 1.7) * mix(0.16, 0.5, uMalam);
            gl_FragColor = vec4(max(vW, vec3(0.0)) * a, a); }`,
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const o = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), d: new THREE.Vector3(), s: new THREE.Vector3(), t: new THREE.Vector3(), c: new THREE.Color(), y: new THREE.Vector3(0, 1, 0), tuju: new THREE.Color() }), []);
  useLayoutEffect(() => {
    const c = new THREE.Color('#000');
    DI_PANGGUNG.forEach((l, i) => {
      lensa.current.setMatrixAt(i, o.m.makeTranslation(l.p.x, l.p.y, l.p.z));
      lensa.current.setColorAt(i, c);
    });
    for (let i = 0; i < BOHLAM; i++) {
      const [x, z] = diPanggung(-1.2 + (2.4 * i) / (BOHLAM - 1), 0.71);
      bohlam.current.setMatrixAt(i, o.m.makeTranslation(x, 2.005, z));
      bohlam.current.setColorAt(i, c);
    }
    for (let i = 0; i < JUMLAH_SINAR; i++) sinar.current.setColorAt(i, c);
    for (const r of [lensa, bohlam]) r.current.computeBoundingSphere();
  }, [o]);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const fase = faseSorot(S);
    const B = BABAK[fase];
    const t = isMotionOff() ? 1.3 : clock.elapsedTime;
    const ramai = fase === 'terang' || fase === 'penuh';
    for (let g = 0; g < 3; g++) {
      const mau = fase === 'sepi' ? (S.menara[g] ? 0.8 : 0) : fase === 'biasa' ? B.sinar * night : B.sinar;
      cahaya.g[g] = lembut(cahaya.g[g], mau, mau > cahaya.g[g] ? 3.5 : 6, dt);
      o.tuju.copy(fase === 'satu' ? HANGAT : fase === 'jauh' ? DINGIN : WARNA[g]);
      if (ramai && !isMotionOff()) o.tuju.lerp(HANGAT, 0.35 + 0.35 * Math.sin(t * 0.9 + g * 2.1));
      cahaya.warna[g].lerp(o.tuju, 1 - Math.exp(-2.2 * dt));
    }
    cahaya.layar = lembut(cahaya.layar, B.layar * (fase === 'biasa' ? 0.75 + 0.25 * night : 1), 4, dt);
    cahaya.penuh = lembut(cahaya.penuh, fase === 'penuh' ? 1 : 0, 0.8, dt);
    cahaya.kursi = lembut(cahaya.kursi, fase === 'jauh' || fase === 'penuh' ? 1 : 0, 0.55, dt);
    mat.uniforms.uMalam.value = night;

    DI_PANGGUNG.forEach((l, i) => {
      const g = sepertiga((l.x + 1.021) / 2.05);
      const ayun = ramai ? 1 : 0.35;
      // Depan menyapu penonton, belakang menembus atap ke langit di atas mereka.
      const lx = l.x * (l.belakang ? 1.9 : 1.2) + ayun * 0.9 * Math.sin(t * (ramai ? 0.8 : 0.3) + i * 0.9);
      const lz = l.belakang ? 3.6 : 2.0 + ayun * 0.7 * Math.sin(t * 0.55 + i * 1.7);
      const [tx, tz] = diPanggung(lx, lz);
      o.d.set(tx, l.belakang ? 1.75 + 0.5 * Math.sin(t * 0.5 + i) : 0, tz).sub(l.p);
      const panjang = o.d.length();
      o.q.setFromUnitVectors(o.y, o.d.normalize());
      const k = cahaya.g[g];
      o.m.compose(l.p, o.q, o.s.set(0.2, panjang, 0.2));
      sinar.current.setMatrixAt(i, o.m);
      sinar.current.setColorAt(i, o.c.copy(cahaya.warna[g]).multiplyScalar(k * (l.belakang ? 0.8 : 0.5)));
      lensa.current.setColorAt(i, o.c.copy(cahaya.warna[g]).multiplyScalar(0.05 + 2.2 * k));
    });
    SOROT_MENARA.forEach((p, i) => {
      const [tx, tz] = diPanggung((i - 1) * 0.3, 0.2);
      o.d.set(tx, LANTAI_Y, tz).sub(p);
      const panjang = o.d.length();
      o.q.setFromUnitVectors(o.y, o.d.normalize());
      o.m.compose(p, o.q, o.s.set(0.3, panjang, 0.3));
      const n = DI_PANGGUNG.length + i;
      sinar.current.setMatrixAt(n, o.m);
      sinar.current.setColorAt(n, o.c.copy(cahaya.warna[i]).multiplyScalar(cahaya.g[i] * 1.25));
    });
    for (let i = 0; i < BOHLAM; i++) {
      const g = sepertiga(i / BOHLAM);
      const kejar = ramai && !isMotionOff() ? 0.6 + 0.4 * Math.sin(t * 4 - i * 0.57) : 1;
      bohlam.current.setColorAt(i, o.c.copy(cahaya.warna[g]).multiplyScalar(0.1 + 1.6 * cahaya.g[g] * kejar));
    }
    kolam.current.forEach((m, i) => {
      if (!m) return;
      m.material.color.copy(cahaya.warna[i]);
      m.material.opacity = cahaya.g[i] * (0.25 + 0.6 * night);
    });
    for (const r of [sinar, lensa, bohlam]) r.current.instanceColor.needsUpdate = true;
    sinar.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={sinar} args={[SINAR_GEO, mat, JUMLAH_SINAR]} userData={SOFT} raycast={ayem} frustumCulled={false} renderOrder={4} />
      <instancedMesh ref={lensa} args={[LENSA_GEO, NYALA_MAT, DI_PANGGUNG.length]} userData={SOFT} raycast={ayem} />
      <instancedMesh ref={bohlam} args={[BOHLAM_GEO, NYALA_MAT, BOHLAM]} userData={SOFT} raycast={ayem} />
      {[-0.7, 0, 0.7].map((x, i) => {
        const [wx, wz] = diPanggung(x, 0.18);
        return (
          <mesh key={x} ref={(m) => (kolam.current[i] = m)} geometry={RATA_GEO} position={[wx, LANTAI_Y + 0.008, wz]} scale={[0.95, 1, 0.95]} userData={SOFT} raycast={ayem}>
            <meshBasicMaterial map={SOROT_TANAH} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} />
          </mesh>
        );
      })}
    </>
  );
}

// ------------------------------------------------------------ layar LED

function LayarLed() {
  const S = useSyncExternalStore(subscribeSorot, getSorot);
  const fase = faseSorot(S);
  const T = useMemo(() => tulisanLayar(), []);
  const [utama, sayap] = useMemo(() => {
    if (!T) return [];
    const a = bahanLayar(T.map);
    const b = bahanLayar(T.map);
    // Sayap memakai jam dan warna yang sama, tanpa tulisan.
    for (const k of ['uT', 'uK', 'uA', 'uB', 'uC']) b.uniforms[k] = a.uniforms[k];
    b.uniforms.uTeks.value = 0;
    return [a, b];
  }, [T]);
  useEffect(() => () => {
    T?.map.dispose();
    utama?.dispose();
    sayap?.dispose();
  }, [T, utama, sayap]);
  useEffect(() => {
    T?.tulis(...BABAK[fase].teks);
  }, [T, fase]);
  const rona = useMemo(() => BABAK[fase].rona.map((c) => new THREE.Color(c)), [fase]);
  useFrame((_, delta) => {
    if (!utama) return;
    const dt = Math.min(delta, 0.1);
    const u = utama.uniforms;
    if (!isMotionOff()) u.uT.value += dt * (fase === 'terang' || fase === 'penuh' ? 1.5 : 0.6);
    u.uK.value = cahaya.layar;
    [u.uA, u.uB, u.uC].forEach((x, i) => x.value.lerp(rona[i], 1 - Math.exp(-2.5 * dt)));
  });
  if (!utama) return null;
  return (
    <group position={[PANGGUNG.x, 0, PANGGUNG.z]} rotation={[0, PANGGUNG.rotY, 0]}>
      <mesh material={utama} position={[0, LAYAR.y, LAYAR.z]} userData={SOFT} raycast={ayem}>
        <planeGeometry args={[LAYAR.w, LAYAR.h]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={sayap} position={[s * SAYAP.x, SAYAP.y, SAYAP.z]} userData={SOFT} raycast={ayem}>
          <planeGeometry args={[SAYAP.w, SAYAP.h]} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ lampu jalan dan kursi

const TIANG_GEO = new THREE.CylinderGeometry(0.006, 0.009, 0.1, 6).translate(0, 0.05, 0);
const TIANG_MAT = new THREE.MeshStandardMaterial({ color: '#2b2c30', roughness: 0.6, metalness: 0.4 });
const TITIK_GEO = new THREE.SphereGeometry(0.02, 9, 7);
const KUNING = new THREE.Color('#ffcf7d');
const PADAM = new THREE.Color('#8d8674');
/** Seratus lampu tanjakan, lalu seratus lagi di bibir undakan (pertunjukan ke-200). */
function DuaRatusLampu() {
  const tiang = useRef(null);
  const ref = useRef(null);
  const semua = useMemo(() => [...LAMPU_JALAN.map(([x, y, z]) => [x, y + 0.112, z]), ...LAMPU_BIBIR], []);
  const e = useMemo(() => new Float32Array(semua.length), [semua]);
  const c = useMemo(() => new THREE.Color(), []);
  const mb = useMemo(() => new THREE.Matrix4(), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    LAMPU_JALAN.forEach(([x, y, z], i) => tiang.current.setMatrixAt(i, m.makeTranslation(x, y, z)));
    semua.forEach(([x, y, z], i) => {
      ref.current.setMatrixAt(i, i < 100 ? m.makeTranslation(x, y, z) : m.makeScale(1e-4, 1e-4, 1e-4).setPosition(x, y, z));
      ref.current.setColorAt(i, PADAM);
    });
    tiang.current.computeBoundingSphere();
    ref.current.computeBoundingSphere();
  }, [semua]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const s = getSorot();
    const sunyi = ['sepi', 'satu', 'jauh'].includes(faseSorot(s)) ? 0.3 : 1;
    for (let i = 0; i < semua.length; i++) {
      const mau = i < 100 ? (i < s.lampu ? sunyi : 0) : cahaya.penuh > 0.02 + ((i - 100) / 100) * 0.9 ? 1 : 0;
      const lama = e[i];
      e[i] = lembut(e[i], mau, 5, dt);
      // Lampu bibir undakan tidak tampak sebelum gilirannya.
      if (i >= 100 && Math.abs(e[i] - lama) > 1e-4) {
        const [x, y, z] = semua[i];
        const s = 0.72 * e[i];
        ref.current.setMatrixAt(i, mb.makeScale(s, s, s).setPosition(x, y, z));
        ref.current.instanceMatrix.needsUpdate = true;
      }
      ref.current.setColorAt(i, c.copy(PADAM).lerp(KUNING, e[i]).multiplyScalar(0.6 + 1.3 * e[i]));
    }
    ref.current.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={tiang} args={[TIANG_GEO, TIANG_MAT, LAMPU_JALAN.length]} userData={SOFT} raycast={ayem} />
      <instancedMesh ref={ref} args={[TITIK_GEO, NYALA_MAT, semua.length]} userData={SOFT} raycast={ayem} />
    </>
  );
}

const STICK_GEO = new THREE.CapsuleGeometry(0.012, 0.085, 3, 8);
const STICK_WARNA = ['#ff7aa8', '#ffd48a', '#8ec5ff', '#fff3df'].map((c) => new THREE.Color(c));
/** Satu cahaya di tiap kursi: penonton yang menonton dari jauh, lalu yang benar-benar datang. */
function CahayaKursi() {
  const ref = useRef(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    ref.current.visible = cahaya.kursi > 0.01;
    if (!ref.current.visible) return;
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    KURSI.forEach(([x, y, z, r], i) => {
      const k = Math.min(1, Math.max(0, cahaya.kursi * 1.8 - ((i * 0.618) % 1) * 0.8));
      o.position.set(x, y + 0.13 + 0.05 * k + 0.012 * Math.sin(t * 1.7 + i), z);
      o.rotation.set(0, r, 0.32 * Math.sin(t * 1.5 + i * 0.05));
      o.scale.setScalar(Math.max(k, 0.001));
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      ref.current.setColorAt(i, c.copy(DINGIN).lerp(STICK_WARNA[i % 4], cahaya.penuh).multiplyScalar(1.35 * k));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[STICK_GEO, NYALA_MAT, KURSI.length]} userData={SOFT} raycast={ayem} frustumCulled={false} visible={false} />;
}

const SAKELAR_GEO = new THREE.SphereGeometry(0.026, 12, 8);
const DUDUK = new THREE.Color('#5a4630');
/** Lampu di kotak sakelar menara: berkedip menunggu, lalu menyala dengan warnanya. */
function Sakelar({ i }) {
  const ref = useRef(null);
  const M = MENARA[i];
  useFrame(({ clock }) => {
    const s = getSorot();
    const tunggu = faseSorot(s) === 'sepi' && !s.menara[i];
    const k = tunggu ? 0.4 + 0.6 * (isMotionOff() ? 1 : 0.5 + 0.5 * Math.sin(clock.elapsedTime * 4)) : s.menara[i] ? 1 : 0;
    ref.current.color.copy(DUDUK).lerp(WARNA[i], k).multiplyScalar(0.5 + 1.6 * k);
  });
  return (
    <mesh geometry={SAKELAR_GEO} position={[M.x + Math.sin(M.r) * 0.445, 0.53, M.z + Math.cos(M.r) * 0.445]} userData={SOFT} raycast={ayem}>
      <meshBasicMaterial ref={ref} toneMapped={false} />
    </mesh>
  );
}

// ------------------------------------------------------------ pulau

const PAGAR = [-1.05, -0.55, 0.55, 1.05].map((x) => [...diPanggung(x, 1.22), PANGGUNG.rotY]);
/** Bagian model pulau-sorot-konser; tanpa cerita pun panggungnya hidup. */
export function KonserSorot({ lite }) {
  const baked = useBakedProps();
  const nyala = useNyala(baked, 0.45);
  const panggungNyala = useNyala(baked, 0.45);
  const night = nightOf(useTownHour());
  const asal = baked?.material ?? null;
  const B = useMemo(() => asal && { dinding: dindingKota(asal), jendela: kacaKota({ isi: 0.8 }) }, [asal]);
  useEffect(() => () => B && Object.values(B).forEach((m) => m.dispose()), [B]);
  useFrame(() => {
    uMalam.value = night;
    // Garis cahaya dan papan nama ikut padam bersama panggungnya.
    if (panggungNyala) {
      const k = Math.min(1, cahaya.layar * 1.6);
      panggungNyala.emissiveIntensity = 0.02 + (0.45 + 0.7 * night) * k;
      panggungNyala.color.setScalar(0.12 + 0.6 * k);
    }
  });
  if (!baked || !B) return null;
  const p = { baked, nyala };
  const genangan = [[GERAI.x + Math.sin(GERAI.r) * 0.5, GERAI.z + Math.cos(GERAI.r) * 0.5, 1.7], [GAPURA.x, GAPURA.z, 1.5]];
  return (
    <>
      <Benda {...p} nyala={panggungNyala} name="PanggungKonser" kaca="KacaPanggung" x={PANGGUNG.x} z={PANGGUNG.z} r={PANGGUNG.rotY} />
      <Benda {...p} dinding={B.dinding} name="Undakan" x={BUKIT.x} z={BUKIT.z} r={HADAP} />
      <Benda {...p} dinding={B.dinding} name="StasiunKonser" kaca="KacaStasiun" jendela={{ n: 'JendelaStasiun', m: B.jendela }} x={ST.x} z={ST.z} r={ST.rotY} />
      {MENARA.map((m, i) => (
        <React.Fragment key={i}>
          <Benda {...p} name="MenaraLampu" x={m.x} z={m.z} r={m.r} />
          <Sakelar i={i} />
        </React.Fragment>
      ))}
      <Benda {...p} name="Gapura" kaca="KacaGapura" x={GAPURA.x} z={GAPURA.z} r={GAPURA.r} />
      <Benda {...p} name="Gerai" kaca="KacaGerai" x={GERAI.x} z={GERAI.z} r={GERAI.r} />
      {PAGAR.map(([x, z, r]) => (
        <Benda key={`${x}`} {...p} name="Barikade" x={x} z={z} r={r} />
      ))}
      {night > 0.05 &&
        genangan.map(([x, z, s]) => (
          <mesh key={x} geometry={RATA_GEO} position={[x, 0.044, z]} scale={[s, 1, s]} userData={SOFT} raycast={ayem}>
            <meshBasicMaterial map={SOROT_TANAH} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.5 * night} />
          </mesh>
        ))}
      <LayarLed />
      <CahayaKonser />
      <DuaRatusLampu />
      <CahayaKursi />
      <Tumbuhan id="sorot" lite={lite} />
    </>
  );
}

// ------------------------------------------------------------ cerita

const JAM_KONSER = 19.6;
const GELAP_MS = 900;
/** Hari menjadi malam sekali saat panggung menyala, dan layar padam sejenak saat panggungnya sepi. */
function LangitKonser() {
  const S = useSyncExternalStore(subscribeSorot, getSorot);
  const malam = malamSorot(S);
  const sepi = faseSorot(S) === 'sepi';
  useEffect(() => {
    const h = townHour();
    if (!malam || h >= 18.8 || h < 4.5) return undefined;
    let b;
    const a = setTimeout(() => {
      pinjamJam(JAM_KONSER);
      b = setTimeout(() => setSorot({ padam: false }), 500);
    }, GELAP_MS);
    setSorot({ padam: true });
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      setSorot({ padam: false });
      pinjamJam(null);
    };
  }, [malam]);
  useEffect(() => {
    if (!sepi) return undefined;
    setSorot({ padam: true });
    const a = setTimeout(() => setSorot({ padam: false }), 1100);
    return () => clearTimeout(a);
  }, [sepi]);
  return null;
}

const NADA = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];
const diAtasLapang = (rnd) => diPanggung((rnd() - 0.5) * 3.2, 0.9 + rnd() * 3.6);
export function CeritaSorot() {
  const S = useSyncExternalStore(subscribeSorot, getSorot);
  const camera = useThree((s) => s.camera);
  const [dekat, setDekat] = useState(false);
  const [tuju, setTuju] = useState(null);
  const st = useRef({ t: 0, on: false, teks: 0 });
  const telapak = useMemo(() => telapakSorot(), []);
  const play = useMemo(() => {
    const pos = new THREE.Vector3();
    return (name, x, y, z, note, keras = 1) => {
      const s = trainSfxSpace(camera, pos.set(x, y, z), 12);
      playTrainSfx(name, s.level * keras, s.pan, note);
    };
  }, [camera]);
  useEffect(() => () => setSorot({ teks: null }), []);
  useFrame((_, dt) => {
    const s = st.current;
    if (s.teks > 0) {
      s.teks -= Math.min(dt, 0.1);
      if (s.teks <= 0) setSorot({ teks: null });
    }
    s.t -= dt;
    if (s.t > 0) return;
    s.t = 0.12;
    const { x, y, z } = camera.position;
    const on = Math.hypot(x - I.x, z - I.z) < 13;
    if (on !== s.on) {
      s.on = on;
      setDekat(on);
      if (!on && getSorot().at === LANGKAH_SOROT.length - 1) setSorot({ usai: true });
    }
    // Pejalan kaki di darat, bukan penumpang kereta dan bukan kamera peta.
    if (!on || y > 2.2 || railDist(x, z) < 0.62) return;
    if (baruLanjut('sorot')) kabari('Ceritanya dilanjutkan', 'Ikuti cahaya ke perhentian berikutnya.');
    const u = majuTanjakan(x, z);
    if (u !== null) {
      const awal = getSorot().lampu;
      if (nyalakanJalan(u)) {
        const n = getSorot().lampu;
        play('angklung', x, y, z, NADA[Math.min(9, Math.floor(n / 10.01))], 0.7);
        if (n < 100 && Math.floor(n / 25) > Math.floor(awal / 25)) kabari(`${Math.floor(n / 25) * 25} pertunjukan`, 'Lampunya terus bertambah.');
      }
    }
    const m = nyalakanMenara(x, z);
    if (m) {
      play('gong', x, 1, z, 'gong', 0.6);
      play('angklung', x, 1, z, NADA[2 + m * 2]);
      kabari(`${m} dari 3 menara menyala`, m < 3 ? 'Cari menara berikutnya.' : 'Kembalilah ke depan panggung.');
    }
    const T = sampaiSorot(x, z);
    if (T) {
      s.teks = LAMA_TEKS;
      if (T.id === 'tiba') setTunas({ usai: true, teks: null }); // jam malam Tunas dikembalikan dulu
      if (T.id === 'sepi') setTimeout(() => kabari('Panggungnya gelap', 'Datangi tiga menara lampu untuk menyalakannya lagi.'), LAMA_TEKS * 500);
      if (['rapsodi', 'satu', 'duaratus'].includes(T.id)) play('gong', PANGGUNG.x, 1, PANGGUNG.z, 'gong');
    }
    const t = tujuanSorot(x, z);
    setTuju((q) => (q?.x === t?.x && q?.z === t?.z ? q : t && { x: t.x, z: t.z, y: Math.max(0, linimasaGroundY(t.x, t.z) ?? 0) }));
  });
  if (!dekat) return null;
  const fase = faseSorot(S);
  return (
    <group userData={SOFT}>
      <Telapak at={S.at} daftar={telapak} />
      {/* Selama puncak acaranya, tiang cahaya tidak berdiri di depan layar. */}
      {tuju && !(S.teks && (fase === 'terang' || fase === 'penuh')) && (
        <group key={`${tuju.x},${tuju.z}`} position={[0, tuju.y, 0]}>
          {S.at >= 0 && <Titik T={tuju} />}
          <Pemandu T={tuju} />
        </group>
      )}
      <HujanKertas aktif={fase === 'terang' || fase === 'penuh'} tempat={diAtasLapang} tunda={fase === 'terang' ? GELAP_MS + 700 : 300} />
      <LangitKonser />
    </group>
  );
}
