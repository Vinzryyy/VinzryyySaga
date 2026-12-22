/**
 * Papan nama Eli di tiap stasiun pulau (namaStasiun.js). Kayunya potongan
 * PapanPoster dari penanda.py, jadi harus di dalam <Model name="penanda">;
 * tulisannya digambar kode (papanTeks.js).
 */
import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { BakedPiece } from '../../kit/BakedProps';
import { PAPAN_NAMA } from './namaStasiun';
import { POSTER, fontsReady, namaTexture } from './papanTeks';

const SOFT = { walkIgnore: true, noCast: true };

function Tinta({ papan }) {
  const [tex, setTex] = useState(null);
  useEffect(() => {
    let live = true;
    let t = null;
    fontsReady.then(() => {
      if (!live) return;
      t = namaTexture(papan);
      setTex(t);
    });
    return () => {
      live = false;
      if (t) t.dispose();
    };
  }, [papan]);
  const geo = useMemo(() => new THREE.PlaneGeometry(POSTER.w, POSTER.h), []);
  useEffect(() => () => geo.dispose(), [geo]);
  if (!tex) return null;
  return (
    <mesh geometry={geo} position={POSTER.c} userData={SOFT} renderOrder={1}>
      <meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.92} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

export default function PapanNama() {
  return PAPAN_NAMA.map((P) => (
    <group key={P.id} position={[P.x, 0, P.z]} rotation={[0, P.rotY, 0]}>
      <BakedPiece name="PapanPoster" />
      <Tinta papan={P} />
    </group>
  ));
}
