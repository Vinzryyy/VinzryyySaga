/**
 * Ruang dalam Rumah Nenek. Bangunan dan perabotnya dari
 * scripts/blender/rumah_nenek.py; gambar anak-anak, kacamata, dan cahayanya di sini.
 */
import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { ModelBoundary, useBakedModel } from '../peta/BakedModel';
import KerangkaRuang from './KerangkaRuang';
import { gambarKrayon } from './gambarKrayon';
import { Debu, DindingDepan, Gorden, Jam, Lantai, Pemandangan, Radio, TutupKaleng, Uap, suasanaJam } from './SuasanaRumah';
import Tokoh from './Tokoh';
import { NENEK_SPEC } from './nenekSpec';
import { BENDA, EYE, GAMBAR, JENDELA, KURSI_NENEK, MASUK, MEJA, PINTU, POT, RUANG, langkah } from './rumahNenek';

const noRay = { raycast: () => null };
/** Tinggi nenek 1,38 m: satuan tokoh kit ke meter. */
const SKALA = 2.2;

// ------------------------------------------------------------ gambar anak-anak

const tekstur = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
function Gambar() {
  const peta = useMemo(() => GAMBAR.map((_, i) => tekstur(gambarKrayon(i))), []);
  useEffect(() => () => peta.forEach((t) => t.dispose()), [peta]);
  return GAMBAR.map(([x, y, w, h], i) => (
    <mesh key={i} position={[x, y, RUANG.z0 + 0.0125]} receiveShadow {...noRay}>
      <planeGeometry args={[w - 0.012, h - 0.012]} />
      <meshStandardMaterial map={peta[i]} roughness={0.95} />
    </mesh>
  ));
}

// ------------------------------------------------------------ kacamata di pot

const GAGANG = new THREE.TorusGeometry(0.026, 0.0034, 8, 28);
const KACA = new THREE.CircleGeometry(0.025, 24);
const BATANG = new THREE.CylinderGeometry(0.0028, 0.0028, 0.105, 7).rotateX(Math.PI / 2);
const JEMBATAN = new THREE.TorusGeometry(0.0095, 0.0028, 7, 12, Math.PI);
function Kacamata() {
  const ref = useRef(null);
  useFrame(({ clock }) => {
    if (!isMotionOff()) ref.current.rotation.z = 0.1 + 0.06 * Math.sin(clock.elapsedTime * 1.3);
  });
  const emas = <meshStandardMaterial color="#c8862e" roughness={0.3} metalness={0.45} />;
  return (
    <group position={[POT.x + 0.155, POT.y + 0.318, POT.z + 0.017]} rotation={[0, Math.PI / 2, 0]}>
      <group ref={ref}>
        <group position={[0, -0.012, 0]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.034, -0.012, 0]}>
              <mesh geometry={GAGANG} castShadow {...noRay}>{emas}</mesh>
              <mesh geometry={KACA} {...noRay}>
                <meshStandardMaterial color="#dff3f7" transparent opacity={0.38} roughness={0.08} side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
              <mesh geometry={BATANG} position={[s * 0.026, 0.004, -0.052]} {...noRay}>{emas}</mesh>
            </group>
          ))}
          <mesh geometry={JEMBATAN} position={[0, -0.008, 0]} {...noRay}>{emas}</mesh>
        </group>
      </group>
    </group>
  );
}

// ------------------------------------------------------------ cahaya

const SUASANA = {
  siang: { hemi: ['#fff8ea', '#ecc79c', 2.5], sinar: '#ffe2ae', kuat: 5.5, lampu: 1.2, latar: '#f3e2c4' },
  sore: { hemi: ['#ffeacb', '#dda878', 2.5], sinar: '#ffb56e', kuat: 7, lampu: 3.6, latar: '#ecc9a0' },
  malam: { hemi: ['#ffe0b8', '#9a7458', 1.5], sinar: '#8fa8dc', kuat: 0.8, lampu: 9, latar: '#33302f' },
};

function Cahaya({ jam }) {
  const s = SUASANA[suasanaJam(jam)];
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0.2, 0.3, 0.1);
    return o;
  }, []);
  return (
    <>
      <color attach="background" args={[s.latar]} />
      <hemisphereLight args={s.hemi} />
      <directionalLight position={[-5, 3.5, -1.2]} target={target} color={s.sinar} intensity={s.kuat} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-3.8, 3.8, 4.2, -3.6, 0.5, 13]} />
      </directionalLight>
      <primitive object={target} />
      <pointLight position={[MEJA.x, 1.82, MEJA.z]} color="#ffd9a0" intensity={s.lampu} distance={7} decay={1.7} />
      <mesh position={[MEJA.x, 1.955, MEJA.z]} {...noRay}>
        <sphereGeometry args={[0.055, 18, 14]} />
        <meshBasicMaterial color="#fff0cc" />
      </mesh>
      {/* Penahan cahaya di luar: dinding tidak tembus matahari. */}
      <mesh position={[0, RUANG.h + 0.16, 0.1]} castShadow {...noRay}>
        <boxGeometry args={[5.9, 0.1, 5.4]} />
        <meshBasicMaterial color={s.latar} />
      </mesh>
    </>
  );
}

// ------------------------------------------------------------ ruangan

function Ruangan({ isMobile, kacamata, tehKedua, sentuhRef }) {
  const { geo, map } = useBakedModel('rumah-nenek', isMobile ? 'rumah-nenek-m' : 'rumah-nenek');
  return (
    <>
      <mesh geometry={geo.RuangNenek} castShadow receiveShadow {...noRay}>
        <meshStandardMaterial map={map} roughness={0.78} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.PotKacamata} position={[POT.x, POT.y, POT.z]} castShadow receiveShadow {...noRay}>
        <meshStandardMaterial map={map} roughness={0.78} side={THREE.DoubleSide} />
      </mesh>
      <Lantai geo={geo.LantaiNenek} map={map} />
      <Gorden geo={geo.GordenNenek} map={map} />
      <TutupKaleng geo={geo.TutupKaleng} map={map} sentuhRef={sentuhRef} />
      <Gambar />
      {kacamata && <Kacamata />}
      {tehKedua && (
        <mesh position={[MEJA.x + 0.02, 0.798, MEJA.z + 0.33]} rotation={[-Math.PI / 2, 0, 0]} {...noRay}>
          <circleGeometry args={[0.0385, 24]} />
          <meshStandardMaterial color="#a8602c" roughness={0.25} />
        </mesh>
      )}
    </>
  );
}

const BERKACAMATA = { ...NENEK_SPEC, gear: [...NENEK_SPEC.gear, 'glasses'] };

export default function RumahNenekScene({ isMobile, jam, nenek, adegan, kacamata, tehKedua, kontrol }) {
  const { onLihat, onHover, sentuhRef } = kontrol;
  const daftar = useMemo(
    () => [...BENDA, ...(nenek ? [{ id: 'nenek', x: KURSI_NENEK.x, z: KURSI_NENEK.z, r: 1.7 }] : []), { id: 'pintu', x: PINTU.x, z: PINTU.z, r: 1.1 }],
    [nenek],
  );
  return (
    <>
      <Cahaya jam={jam} />
      <Pemandangan suasana={suasanaJam(jam)} />
      {suasanaJam(jam) !== 'malam' && <Debu />}
      <Jam />
      <DindingDepan />
      <Radio sentuhRef={sentuhRef} malam={suasanaJam(jam) === 'malam'} />
      <Uap at={[MEJA.x - 0.05, 0.81, MEJA.z - 0.33]} />
      <Uap at={[MEJA.x - 0.25, 0.905, MEJA.z + 0.135]} seed={3} />
      {tehKedua && <Uap at={[MEJA.x + 0.02, 0.81, MEJA.z + 0.33]} seed={6} />}
      <Suspense fallback={null}>
        <ModelBoundary name="rumah-nenek" fallback={null}>
          <Ruangan isMobile={isMobile} kacamata={kacamata} tehKedua={tehKedua} sentuhRef={sentuhRef} />
        </ModelBoundary>
      </Suspense>
      {nenek && <Tokoh spec={tehKedua ? BERKACAMATA : NENEK_SPEC} at={[KURSI_NENEK.x, 0, KURSI_NENEK.z]} skala={SKALA} duduk={KURSI_NENEK.h} bicara={adegan?.dengan === 'kota-bangku'} dekat={2.4} onSapa={() => onLihat('nenek')} onHover={onHover} />}
      <KerangkaRuang benda={BENDA} daftar={daftar} eye={EYE} stand={MASUK} langkah={langkah} devName="nenek" {...kontrol} />
    </>
  );
}
