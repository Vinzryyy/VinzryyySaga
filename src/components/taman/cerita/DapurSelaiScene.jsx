/**
 * Ruang dalam Dapur Selai. Bangunan dan perabotnya dari
 * scripts/blender/dapur_selai.py; yang bergerak di SuasanaSelai.jsx.
 */
import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { ModelBoundary, useBakedModel } from '../peta/BakedModel';
import KerangkaRuang from './KerangkaRuang';
import StoplesLabel from './StoplesLabel';
import { Debu, Pemandangan, suasanaJam } from './SuasanaRumah';
import { Api, GordenPendek, LantaiDapur, Lewat, Selai } from './SuasanaSelai';
import Tokoh from './Tokoh';
import { BENDA, EYE, LABEL_DI, MASUK, MEJA, PENJUAL_DI, PINTU, RUANG, berpenghuni, kosong } from './dapurSelai';
import { SELAI_SPEC } from './selaiSpec';

const noRay = { raycast: () => null };
const SUASANA = {
  siang: { hemi: ['#fffaf0', '#f6dcb6', 3.0], sinar: '#ffe6b8', kuat: 4.4, lampu: 1, muka: 0.8, latar: '#f8e8c6' },
  sore: { hemi: ['#ffeacb', '#dda878', 2.5], sinar: '#ffb56e', kuat: 6, lampu: 3.4, muka: 1.2, latar: '#ecc9a0' },
  malam: { hemi: ['#ffe0b8', '#b08a68', 1.7], sinar: '#8fa8dc', kuat: 0.7, lampu: 6.5, muka: 2.6, latar: '#33302f' },
};

function Cahaya({ s }) {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(-0.2, 0.2, 0.1);
    return o;
  }, []);
  return (
    <>
      <color attach="background" args={[s.latar]} />
      <hemisphereLight args={s.hemi} />
      <directionalLight position={[4.9, 3.7, -1.7]} target={target} color={s.sinar} intensity={s.kuat} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-4, 4, 4.2, -3.8, 0.5, 13]} />
      </directionalLight>
      <primitive object={target} />
      <pointLight position={[MEJA.x, 1.86, MEJA.z]} color="#ffd9a0" intensity={s.lampu} distance={7} decay={1.7} />
      <pointLight position={[0.9, 1.4, 1.7]} color="#ffe2bc" intensity={s.muka} distance={5} decay={1.4} />
      <mesh position={[MEJA.x, 2.0, MEJA.z]} {...noRay}>
        <sphereGeometry args={[0.055, 18, 14]} />
        <meshBasicMaterial color="#fff0cc" />
      </mesh>
      {/* Penahan cahaya di luar: langit-langit tidak tembus matahari. */}
      <mesh position={[0, RUANG.h + 0.16, 0.1]} castShadow {...noRay}>
        <boxGeometry args={[5.9, 0.1, 5.4]} />
        <meshBasicMaterial color={s.latar} />
      </mesh>
    </>
  );
}

function Ruangan({ isMobile, penuh, sentuhRef }) {
  const { geo, map } = useBakedModel('dapur-selai', isMobile ? 'dapur-selai-m' : 'dapur-selai');
  return (
    <>
      <mesh geometry={geo.RuangDapur} castShadow receiveShadow {...noRay}>
        <meshStandardMaterial map={map} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.StoplesDapur} castShadow receiveShadow {...noRay}>
        <meshStandardMaterial map={map} roughness={0.22} side={THREE.DoubleSide} />
      </mesh>
      <LantaiDapur geo={geo.LantaiDapur} map={map} />
      <GordenPendek geo={geo.GordenDapur} map={map} />
      <Selai geo={geo} map={map} penuh={penuh} sentuhRef={sentuhRef} />
    </>
  );
}

export default function DapurSelaiScene({ isMobile, jam, dihuni, adegan, label, kontrol }) {
  const { onLihat, onHover, sentuhRef } = kontrol;
  const suasana = suasanaJam(jam);
  const daftar = useMemo(() => [...BENDA, ...(dihuni ? [{ id: 'jual-selai', x: PENJUAL_DI.x, z: PENJUAL_DI.z, r: 1.8 }] : []), { id: 'pintu', x: PINTU.x, z: PINTU.z, r: 1.1 }], [dihuni]);
  return (
    <>
      <Cahaya s={SUASANA[suasana]} />
      {/* Pemandangan dibuat untuk jendela di -x; di sini jendelanya di +x. */}
      <group rotation={[0, Math.PI, 0]} position={[0.2, 0, -0.85]}>
        <Pemandangan suasana={suasana} kampung />
        {suasana !== 'malam' && <Debu />}
      </group>
      {suasana !== 'malam' && <Lewat sentuhRef={sentuhRef} />}
      <Api />
      {label !== null && <StoplesLabel at={[LABEL_DI.x, LABEL_DI.y, LABEL_DI.z]} yaw={0.55} label={label} />}
      <Suspense fallback={null}>
        <ModelBoundary name="dapur-selai" fallback={null}>
          <Ruangan isMobile={isMobile} penuh={label !== null} sentuhRef={sentuhRef} />
        </ModelBoundary>
      </Suspense>
      {dihuni && <Tokoh spec={SELAI_SPEC} at={[PENJUAL_DI.x, 0, PENJUAL_DI.z]} yaw={PENJUAL_DI.yaw} skala={2.2} bicara={adegan?.dengan === 'jual-selai'} dekat={2.2} onSapa={() => onLihat('jual-selai')} onHover={onHover} />}
      <KerangkaRuang benda={BENDA} daftar={daftar} eye={EYE} stand={MASUK} langkah={(dihuni ? berpenghuni : kosong).langkah} devName="nenek" {...kontrol} />
    </>
  );
}
