/**
 * Ruang dalam Rumah Dua Tetangga. Bangunan dan perabotnya dari
 * scripts/blender/rumah_tetangga.py; yang bergerak di SuasanaTetangga.jsx.
 */
import React, { Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ModelBoundary, useBakedModel } from '../peta/BakedModel';
import KerangkaRuang from './KerangkaRuang';
import { Debu, Pemandangan, kalender, suasanaJam } from './SuasanaRumah';
import { Burung, FotoKecil, GordenDua, JamKanan, JamKiri, Laci, LantaiDua } from './SuasanaTetangga';
import Tokoh from './Tokoh';
import { TETANGGA_SPEC } from './tetanggaSpec';
import { BENDA, DUDUK, EYE, KALENDER, KARPET, KURSI, MASUK, PINTU, RUANG, berpenghuni, kosong } from './rumahTetangga';

const noRay = { raycast: () => null };
const SKALA = 2.2;
const ID = ['kampung-obrol-a', 'kampung-obrol-b'];
const SUASANA = {
  siang: { hemi: ['#fffaf0', '#efd2ac', 2.6], sinar: '#ffe6b8', kuat: 4.6, lampu: 1, muka: 0.6, latar: '#f6e6c8' },
  sore: { hemi: ['#ffeacb', '#dda878', 2.5], sinar: '#ffb56e', kuat: 6, lampu: 3.6, muka: 1, latar: '#ecc9a0' },
  malam: { hemi: ['#ffe0b8', '#b08a68', 1.7], sinar: '#8fa8dc', kuat: 0.7, lampu: 6.5, muka: 2.6, latar: '#33302f' },
};

function Cahaya({ s }) {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(-0.1, 0.2, 0.3);
    return o;
  }, []);
  return (
    <>
      <color attach="background" args={[s.latar]} />
      <hemisphereLight args={s.hemi} />
      <directionalLight position={[1.4, 3.7, -4.8]} target={target} color={s.sinar} intensity={s.kuat} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-4, 4, 4.2, -3.8, 0.5, 13]} />
      </directionalLight>
      <primitive object={target} />
      <pointLight position={[0, 1.86, KARPET.z]} color="#ffd9a0" intensity={s.lampu} distance={7} decay={1.7} />
      {/* Pantulan hangat dari arah pintu, supaya wajah mereka tidak gelap di bawah lampu. */}
      <pointLight position={[0, 1.35, 2.1]} color="#ffe2bc" intensity={s.muka} distance={5} decay={1.4} />
      <mesh position={[0, 2.0, KARPET.z]} {...noRay}>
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

function Kalender() {
  const t = useMemo(() => kalender(), []);
  useEffect(() => () => t.dispose(), [t]);
  return (
    <mesh position={[KALENDER.x, KALENDER.y, RUANG.z1 - 0.0125]} rotation={[0, Math.PI, 0]} receiveShadow {...noRay}>
      <planeGeometry args={[KALENDER.w, KALENDER.h]} />
      <meshStandardMaterial map={t} roughness={0.85} />
    </mesh>
  );
}

function Ruangan({ isMobile, dihuni, lem, sentuhRef }) {
  const { geo, map } = useBakedModel('rumah-tetangga', isMobile ? 'rumah-tetangga-m' : 'rumah-tetangga');
  return (
    <>
      {[geo.RuangTetangga, dihuni && geo.KursiTetangga].filter(Boolean).map((g) => (
        <mesh key={g.uuid} geometry={g} castShadow receiveShadow {...noRay}>
          <meshStandardMaterial map={map} roughness={0.78} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <LantaiDua geo={geo.LantaiTetangga} map={map} />
      <GordenDua geo={geo.GordenTetangga} map={map} />
      <Laci geo={geo} map={map} lem={lem} sentuhRef={sentuhRef} />
    </>
  );
}

const TANPA_KARPET = BENDA.filter((b) => b.id !== 'karpet');

export default function RumahTetanggaScene({ isMobile, jam, dihuni, adegan, lem, kontrol }) {
  const { onLihat, onHover, sentuhRef } = kontrol;
  const suasana = suasanaJam(jam);
  const benda = dihuni ? TANPA_KARPET : BENDA;
  const daftar = useMemo(() => [...benda, ...(dihuni ? KURSI.map((k, i) => ({ id: ID[i], x: k.x, z: k.z, r: 1.8 })) : []), { id: 'pintu', x: PINTU.x, z: PINTU.z, r: 1.1 }], [benda, dihuni]);
  return (
    <>
      <Cahaya s={SUASANA[suasana]} />
      {/* Pemandangan dibuat untuk jendela di -x; di sini jendelanya di -z. */}
      <group rotation={[0, -Math.PI / 2, 0]} position={[-0.3, 0, 0]}>
        <Pemandangan suasana={suasana} kampung />
        {suasana !== 'malam' && <Debu />}
      </group>
      <JamKiri sentuhRef={sentuhRef} />
      <JamKanan />
      <Burung malam={suasana === 'malam'} />
      <FotoKecil />
      <Kalender />
      <Suspense fallback={null}>
        <ModelBoundary name="rumah-tetangga" fallback={null}>
          <Ruangan isMobile={isMobile} dihuni={dihuni} lem={lem} sentuhRef={sentuhRef} />
        </ModelBoundary>
      </Suspense>
      {dihuni && KURSI.map((k, i) => <Tokoh key={ID[i]} spec={TETANGGA_SPEC[i]} at={[k.x, 0, k.z]} yaw={k.yaw} skala={SKALA} duduk={DUDUK} bicara={ID.includes(adegan?.dengan)} dekat={2.2} onSapa={() => onLihat(ID[i])} onHover={onHover} />)}
      <KerangkaRuang benda={benda} daftar={daftar} eye={EYE} stand={MASUK} langkah={(dihuni ? berpenghuni : kosong).langkah} devName="nenek" {...kontrol} />
    </>
  );
}
