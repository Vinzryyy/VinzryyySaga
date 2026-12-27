/**
 * Ruang dalam Bengkel Lentera. Bangunan dan perabotnya dari
 * scripts/blender/bengkel_lentera.py; yang bergerak di SuasanaBengkel.jsx.
 */
import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { ModelBoundary, useBakedModel } from '../peta/BakedModel';
import KerangkaRuang from './KerangkaRuang';
import { Bilik, CahayaLampion, JendelaKertas, Lampion, Teplok, useTerang } from './SuasanaBengkel';
import { Pemandangan, suasanaJam } from './SuasanaRumah';
import Tokoh from './Tokoh';
import { PEMBUAT_SPEC } from './pembuatSpec';
import { BENDA, EYE, MASUK, PEMBUAT_DI, PINTU, langkah } from './bengkelLentera';

const noRay = { raycast: () => null };
// Remang tapi hangat; lampion yang membuatnya terang.
const SUASANA = {
  siang: { hemi: ['#fff0d6', '#c99a68', 1.45], teplok: 2.6, muka: 1.5, kertas: '#fff0c4', latar: '#5a4432' },
  sore: { hemi: ['#ffdcae', '#b8804e', 1.3], teplok: 3, muka: 1.5, kertas: '#ffc078', latar: '#50382a' },
  malam: { hemi: ['#ffd6a4', '#8a6448', 1.0], teplok: 3.6, muka: 1.7, kertas: '#4a5888', latar: '#2c2422' },
};
const DAFTAR = [...BENDA, { id: 'pembuat-lentera', x: PEMBUAT_DI.x, z: PEMBUAT_DI.z, r: 1.8 }, { id: 'pintu', x: PINTU.x, z: PINTU.z, r: 1.1 }];
// Sesudah tamat, malam hari ia berkeliling menyalakan lampu.
const SEPI = DAFTAR.filter((d) => d.id !== 'pembuat-lentera');

function Ruangan({ isMobile }) {
  const { geo, map } = useBakedModel('bengkel-lentera', isMobile ? 'bengkel-lentera-m' : 'bengkel-lentera');
  return (
    <>
      {[geo.RuangBengkel, geo.LantaiBengkel].map((g) => (
        <mesh key={g.uuid} geometry={g} castShadow receiveShadow {...noRay}>
          <meshStandardMaterial map={map} roughness={0.72} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <Bilik geo={geo.BilikBengkel} map={map} />
    </>
  );
}

export default function BengkelLenteraScene({ isMobile, jam, adegan, menyala, terbuka = false, ada = true, kontrol }) {
  const { onLihat, onHover } = kontrol;
  const nama = suasanaJam(jam);
  const s = SUASANA[nama];
  const waktu = useTerang(menyala);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0.4, 0, 0.3);
    return o;
  }, []);
  return (
    <>
      <color attach="background" args={[s.latar]} />
      <CahayaLampion waktu={waktu} hemi={s.hemi} />
      {/* Cahaya umum dari atas, supaya perabot punya bayangan lembut. */}
      <directionalLight position={[-1.6, 4.4, 2.4]} target={target} color="#ffdcae" intensity={0.9} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-4, 4, 4, -4, 0.5, 10]} />
      </directionalLight>
      <primitive object={target} />
      <pointLight position={[-0.7, 1.45, 0.7]} color="#ffdcb0" intensity={s.muka} distance={4.6} decay={1.4} />
      {/* Sisi pintu, tempat topinya digantung. */}
      <pointLight position={[0.5, 1.6, 1.35]} color="#ffe2b8" intensity={0.9} distance={2.6} decay={1.4} />
      <Teplok kuat={s.teplok} />
      <group position={[0, 0, -0.1]}>
        <Pemandangan suasana={nama} />
      </group>
      {!terbuka && <JendelaKertas warna={s.kertas} />}
      <Lampion waktu={waktu} />
      <Suspense fallback={null}>
        <ModelBoundary name="bengkel-lentera" fallback={null}>
          <Ruangan isMobile={isMobile} />
        </ModelBoundary>
      </Suspense>
      {ada && <Tokoh spec={PEMBUAT_SPEC} at={[PEMBUAT_DI.x, 0, PEMBUAT_DI.z]} yaw={PEMBUAT_DI.yaw} skala={2.2} bicara={adegan?.dengan === 'pembuat-lentera'} dekat={2.2} onSapa={() => onLihat('pembuat-lentera')} onHover={onHover} />}
      <KerangkaRuang benda={BENDA} daftar={ada ? DAFTAR : SEPI} eye={EYE} stand={MASUK} langkah={langkah} devName="nenek" {...kontrol} />
    </>
  );
}
