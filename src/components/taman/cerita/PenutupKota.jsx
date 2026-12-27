/**
 * Makan bersama di halaman kampung: meja panjang yang tetap ada sesudah surat
 * ketujuh, dan selama adegan penutup para penerima surat dengan bawaannya,
 * cahaya sore, serta kamera yang berpindah lalu naik.
 */
import React, { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { pinjamJam } from '../peta/dayClock';
import { islandGroundY } from '../peta/PetaIsland';
import { VILLAGER_DEFS } from '../peta/TownVillagers';
import { WALK } from '../peta/walk/config';
import { KAMPUNG } from '../peta/town/tataLetak';
import { BODIES } from '../kit/figureKit';
import { LenteraGantung } from './LenteraDepan';
import StoplesLabel from './StoplesLabel';
import Tokoh from './Tokoh';
import { BERDIRI, KURSI_PEMAIN, MEJA, RENGGANG, TAMU, diMeja } from './mejaPanjang';
import { alatMakanGeo, bangkuGeo, daunGeo, daunRebahGeo, hidanganGeo, mejaGeo } from './mejaKit';
import { WARGA_KOTA } from '../peta/walk/titipan';
import { PEMBUAT, PENYAPU } from './naskah';
import { PEMBUAT_BERTOPI } from './pembuatSpec';
import { getSinema, kameraCerita, subscribeSinema } from './sinema';

const DIAM = { noBatch: true };
const LEWAT = { walkIgnore: true, noBatch: true };
const noRay = { raycast: () => null };
const BAWAAN = new Set(['broom', 'bucket', 'basket', 'ladle']);
const SPEC = Object.fromEntries(VILLAGER_DEFS.map((d) => [d.id, { ...d.spec, gear: d.spec.gear?.filter((g) => !BAWAAN.has(g)) }]));
const JAM = [17.15, 20.3];
const NAIK = 15; // detik kamera naik
const lembut = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const jepit = (t) => Math.min(1, Math.max(0, t));

function Benda({ buat, ...rest }) {
  const geo = useMemo(() => buat(), [buat]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} castShadow receiveShadow userData={DIAM} {...noRay} {...rest}>
      <meshStandardMaterial vertexColors roughness={0.74} side={THREE.DoubleSide} />
    </mesh>
  );
}
const bangkuNenek = () => bangkuGeo(true);
const bangkuBiasa = () => bangkuGeo(false);

/** Seorang tamu di bangkunya; baris luar bergeser saat kursi pemain disiapkan. */
function Tamu({ t, dari, sorot, geser, tatap, biji }) {
  const g = useRef(null);
  const spec = SPEC[t.id];
  const skala = BODIES[spec.body].scale;
  const bicara = sorot === WARGA_KOTA[t.id];
  useFrame(() => {
    g.current.position.x = t.u + (dari - t.u) * (1 - lembut(geser.current));
  });
  return (
    <group ref={g} position={[dari, 0, t.v]} rotation={[0, t.v < 0 ? 0 : Math.PI, 0]}>
      <Benda buat={t.sandaran ? bangkuNenek : bangkuBiasa} />
      <Tokoh spec={spec} at={[0, 0, 0]} skala={skala} duduk={MEJA.bangku} bicara={bicara} dekat={0} obrol tatap={tatap} biji={biji} />
    </group>
  );
}

/** Sehelai daun jatuh ke meja saat penyapu halaman berbicara. */
function DaunJatuh({ jatuh }) {
  const m = useRef(null);
  const st = useRef(0);
  const geo = useMemo(() => daunGeo('#e6b24a'), []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame((_, dt) => {
    if (jatuh) st.current += Math.min(dt, 0.05) / 3.2;
    const k = isMotionOff() ? 1 : jepit(st.current);
    m.current.visible = jatuh || st.current > 0;
    const ayun = (1 - k) * Math.sin(k * 15);
    m.current.position.set(0.06 + ayun * 0.13, MEJA.tinggi + 0.01 + 1.1 * (1 - k), 0.1 + ayun * 0.05);
    m.current.rotation.set(ayun * 0.7, k * 3.4, ayun * 0.9);
  });
  return (
    <mesh ref={m} geometry={geo} visible={false} castShadow userData={LEWAT} {...noRay}>
      <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.8} />
    </mesh>
  );
}

// Titik kamera di bingkai meja [u, tinggi, v]: baris dalam, baris luar, dan ujung meja.
const DARI_LUAR = [-1.12, 0.8, 0.72];
const DARI_DALAM = [-1.2, 0.92, -0.1];
const DARI_UJUNG = [-1.3, 0.78, 0.2];
const DARI_TENGAH = [-0.12, 0.86, 0.1]; // melayang di atas meja, menghadap pembuat lentera
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const dunia = (out, [u, y, v]) => {
  const [x, z] = diMeja(u, v);
  return out.set(x, islandGroundY(MEJA.x, MEJA.z) + y, z);
};

function Panggung({ label }) {
  const { sorot, fase } = useSyncExternalStore(subscribeSinema, getSinema);
  const geser = useRef(0);
  const kursi = useRef(null);
  const tatap = useRef(new THREE.Vector3());
  const y0 = islandGroundY(MEJA.x, MEJA.z);

  useEffect(() => {
    pinjamJam(JAM[0]);
    const kini = { pos: null, lihat: new THREE.Vector3(), t: 0, jam: 0, dari: null };
    kameraCerita.gerak = (camera, dt, s, state, orbitFog) => {
      const S = getSinema();
      const tenang = isMotionOff();
      const naik = S.fase === 'naik' || S.fase === 'usai';
      let fov = state.size.height > state.size.width ? 62 : 44;
      if (!naik) {
        const t = TAMU.find((q) => WARGA_KOTA[q.id] === S.sorot);
        const orang = t ? [t.u, 0.52, t.v] : S.sorot === PEMBUAT ? [BERDIRI.u, 0.6, BERDIRI.v] : [0.05, 0.44, -0.05];
        dunia(_a, !t ? (S.sorot === PEMBUAT ? DARI_TENGAH : DARI_UJUNG) : t.v < 0 ? DARI_LUAR : DARI_DALAM);
        // Sasaran di antara pembicara dan meja, diturunkan supaya wajahnya di atas kotak kalimat.
        dunia(_b, [orang[0] * 0.8, orang[1] - 0.13, orang[2] * 0.75]);
        const k = kini.pos && !tenang ? 1 - Math.exp(-dt * 1.7) : 1;
        if (!kini.pos) kini.pos = _a.clone();
        kini.pos.lerp(_a, k);
        kini.lihat.lerp(_b, k);
      } else {
        // Memakai jam sungguhan, supaya tetap seirama dengan tulisannya walau gambarnya tersendat.
        kini.mulai ??= performance.now();
        kini.t = S.fase === 'usai' || tenang ? 99 : (performance.now() - kini.mulai) / 1000;
        kini.dari ??= { p: kini.pos.clone(), l: kini.lihat.clone() };
        // Duduk dulu, memandang meja sebentar, lalu naik mundur melewati celah rumah.
        const d = lembut(jepit(kini.t / 2));
        const n = lembut(jepit((kini.t - 3.6) / NAIK));
        dunia(_a, [KURSI_PEMAIN.u - 0.02, 0.62, KURSI_PEMAIN.v + 0.16]);
        dunia(_b, [-0.42, 0.44, -0.3]);
        kini.pos.lerpVectors(kini.dari.p, _a, d);
        kini.lihat.lerpVectors(kini.dari.l, _b, d);
        // Di sisi yang tidak terhalang pohon-pohon utara.
        dunia(_a, [-3.2, 5.6, 6.6]);
        _a.y = Math.max(_a.y, islandGroundY(_a.x, _a.z) + 1.6);
        const px = kini.pos.x + (_a.x - kini.pos.x) * n;
        const pz = kini.pos.z + (_a.z - kini.pos.z) * n;
        // Naik lebih dulu daripada mundur, supaya lewat di atas kepala dan pagar.
        kini.pos.set(px, kini.pos.y + (_a.y - kini.pos.y) * Math.sin((n * Math.PI) / 2), pz);
        kini.lihat.lerp(_b.set(KAMPUNG.x - 0.6, y0 + 1.25, KAMPUNG.z + 0.6), n);
        fov += 8 * n;
        // Sore menjadi malam bersama naiknya kamera; jendela mengikuti jamnya.
        const jam = JAM[0] + (JAM[1] - JAM[0]) * jepit((kini.t - 3.6) / (NAIK - 1));
        if (jam - kini.jam > 0.07 || (jam === JAM[1] && kini.jam !== jam)) {
          kini.jam = jam;
          pinjamJam(jam);
        }
        const fog = state.scene.fog;
        if (fog && orbitFog) {
          fog.near = WALK.fogNear + (orbitFog.near - WALK.fogNear) * n;
          fog.far = WALK.fogFar + (orbitFog.far - WALK.fogFar) * n;
        }
      }
      camera.position.copy(kini.pos);
      if (!tenang && !naik) camera.position.y += 0.004 * Math.sin(state.clock.elapsedTime * 0.8);
      camera.quaternion.copy(_q.setFromRotationMatrix(_m.lookAt(camera.position, kini.lihat, camera.up)));
      if (Math.abs(camera.fov - fov) > 0.02) {
        camera.fov += (fov - camera.fov) * (tenang ? 1 : 1 - Math.exp(-dt * 3));
        camera.updateProjectionMatrix();
      }
      // Sesudah selesai, pemain berdiri di ujung meja, memandangnya.
      const [x, z] = diMeja(-1.25, 0.3);
      Object.assign(s, { x, z, y: islandGroundY(x, z) + WALK.eye, yaw: Math.atan2(x - MEJA.x, z - MEJA.z), pitch: -0.05, vx: 0, vz: 0 });
      return true;
    };
    return () => {
      kameraCerita.gerak = null;
      pinjamJam(null);
    };
  }, [y0]);

  useFrame(({ camera }, dt) => {
    if (fase !== 'meja') geser.current = isMotionOff() ? 1 : Math.min(1, geser.current + Math.min(dt, 0.05) / 1.3);
    const k = lembut(geser.current);
    kursi.current.position.z = 0.04 + (KURSI_PEMAIN.v - 0.04) * k;
    // Semua menoleh ke yang sedang berbicara; saat kursinya disiapkan, ke pemain.
    const t = TAMU.find((q) => WARGA_KOTA[q.id] === sorot);
    if (fase !== 'meja') tatap.current.copy(camera.position);
    else if (t) dunia(tatap.current, [t.u, 0.55, t.v]);
    else dunia(tatap.current, sorot === PEMBUAT ? [BERDIRI.u, 0.62, 0] : [0, 0.4, 0]);
  });

  let luar = 0;
  return (
    <group position={[MEJA.x, y0, MEJA.z]} rotation={[0, MEJA.rot, 0]}>
      {TAMU.map((t, i) => (
        <Tamu key={t.id} t={t} dari={t.v > 0 ? RENGGANG[luar++] : t.u} sorot={sorot} geser={geser} tatap={tatap} biji={1.7 + i * 2.3} />
      ))}
      <Tokoh spec={PEMBUAT_BERTOPI} at={[BERDIRI.u, 0, BERDIRI.v]} yaw={-Math.PI / 2} skala={BODIES.medium.scale} bicara={sorot === PEMBUAT} dekat={0} tatap={tatap} biji={9.1} />
      <group ref={kursi} position={[KURSI_PEMAIN.u, 0, 0.04]}>
        <Benda buat={bangkuBiasa} />
      </group>
      <Benda buat={hidanganGeo} />
      <StoplesLabel at={[0.12, MEJA.tinggi + 0.005, -0.045]} yaw={-0.7} skala={0.62} label={label} />
      <DaunJatuh jatuh={sorot === PENYAPU} />
      <pointLight position={[-0.35, 1.15, 0.5]} color="#ffd9a4" intensity={0.55} distance={3.4} decay={1.5} />
    </group>
  );
}

/** Meja sesudah semua surat sampai: tetap di halaman, dengan lentera pilihan pemain di dahan. */
export default function PenutupKota({ tas }) {
  const { aktif } = useSyncExternalStore(subscribeSinema, getSinema);
  const y0 = islandGroundY(MEJA.x, MEJA.z);
  return (
    <>
      <group position={[MEJA.x, y0, MEJA.z]} rotation={[0, MEJA.rot, 0]}>
        <Benda buat={mejaGeo} />
        <Benda buat={alatMakanGeo} userData={LEWAT} />
        <Benda buat={daunRebahGeo} userData={LEWAT} />
        {!aktif && [...TAMU, KURSI_PEMAIN].map((t, i) => <Benda key={i} buat={t.sandaran ? bangkuNenek : bangkuBiasa} position={[t.u, 0, t.v]} rotation={[0, t.v < 0 ? 0 : Math.PI, 0]} />)}
        <LenteraGantung warna={tas.warna ?? 0} at={[0.1, 2.0, -0.12]} tali={0.78} r={0.09} />
      </group>
      {aktif && <Panggung label={tas.label ?? 0} />}
    </>
  );
}
