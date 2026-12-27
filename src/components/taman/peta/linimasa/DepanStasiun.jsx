/**
 * Yang pertama dilihat setelah keluar Stasiun Bandung: penunjuk arah ke kiri
 * dan ke kanan. Jembatan bambu ke Pulau Tunas ada di belakang stasiun, lewat
 * perlintasan papan di atas rel.
 */
import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { BAMBU, Banyak, PAPAN_GEO, SOFT, TIANG_GEO } from './bandungAlat';
import { batuLit } from './airBandung';
import { LINTASAN, PANGKAL } from './bandung';
import { fontsReady, penunjukTexture } from './papanTeks';

const noRay = () => null;
const KREM = batuLit('#f3ead2', 0.8);

/** Lengan papan berujung runcing; `arah` +1 menunjuk +x bingkai tiang. */
const L = 1.02;
const T = 0.2;
const BENTUK = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -T / 2);
  s.lineTo(L - 0.12, -T / 2);
  s.lineTo(L, 0);
  s.lineTo(L - 0.12, T / 2);
  s.lineTo(0, T / 2);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }).translate(0, 0, -0.0125);
})();
const MUKA = new THREE.PlaneGeometry(L - 0.16, T * 0.86);

function Lengan({ teks, y, arah, tex }) {
  // Dibaca dari kedua sisi: tulisannya tidak pernah terbalik.
  return (
    <group position={[0, y, 0]} rotation={[0, arah > 0 ? 0 : Math.PI, 0]}>
      <mesh geometry={BENTUK} material={KREM} castShadow userData={SOFT} raycast={noRay} />
      {tex &&
        [1, -1].map((s) => (
          <mesh key={s} geometry={MUKA} position={[(L - 0.12) / 2 + 0.01, 0, s * 0.0135]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} userData={SOFT} raycast={noRay} name={teks}>
            <meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.9} />
          </mesh>
        ))}
    </group>
  );
}

function Penunjuk({ x, z, r = 0, skala = 1, papan }) {
  const [tex, setTex] = useState([]);
  useEffect(() => {
    let live = true;
    let jadi = [];
    fontsReady.then(() => {
      if (!live) return;
      jadi = papan.map((p) => penunjukTexture(p.teks));
      setTex(jadi);
    });
    return () => {
      live = false;
      jadi.forEach((t) => t.dispose());
    };
  }, [papan]);
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]} scale={skala}>
      <mesh geometry={TIANG_GEO} material={BAMBU} position={[0, 0.72, 0]} scale={[0.03, 1.44, 0.03]} castShadow raycast={noRay} />
      {papan.map((p, i) => (
        <Lengan key={p.teks} {...p} tex={tex[i]} />
      ))}
    </group>
  );
}

// Di samping panggung tari, terlihat dari dalam gerbang. Yang keluar stasiun menghadap +z: kirinya +x.
const KIRI_KANAN = [
  { teks: 'Braga · Gedung Sate', y: 1.3, arah: 1 },
  { teks: 'Asia Afrika · Tepi laut', y: 1.06, arah: -1 },
];
const KE_JEMBATAN = [{ teks: 'Jembatan ke Tunas', y: 0.72, arah: 1 }];

export default function DepanStasiun() {
  const papan = useMemo(() => {
    const out = [];
    const { x, z } = LINTASAN;
    // Papan di antara dan di luar kedua rel, rata dengan kepala rel.
    for (const d of [-0.62, -0.46, -0.1, 0.06, 0.42, 0.58]) out.push({ p: [x + 0.01 * Math.sin(d * 40), 0.052, z + d + 0.02], s: [0.95, 0.03, 0.14], c: 0.85 + 0.12 * Math.sin(d * 17) });
    // Lantai pangkal jembatan: papannya searah papan jembatan.
    for (let i = 0; i < 6; i++) out.push({ p: [PANGKAL.x - PANGKAL.hx + 0.085 + i * 0.166, PANGKAL.y - 0.012, PANGKAL.z], s: [0.15, 0.03, PANGKAL.hz * 2], c: 0.86 + 0.12 * Math.sin(i * 2.7) });
    return out;
  }, []);
  const tiang = useMemo(() => [-1, 1].map((s) => ({ p: [PANGKAL.x + s * (PANGKAL.hx - 0.06), -0.3, PANGKAL.z - PANGKAL.hz + 0.06], s: [0.04, 0.74, 0.04] })), []);
  return (
    <group name="depan-stasiun">
      <Penunjuk x={-2.25} z={-4.25} skala={0.78} papan={KIRI_KANAN} />
      <Penunjuk x={-6.25} z={-8.35} r={Math.PI / 2} papan={KE_JEMBATAN} />
      <Banyak geometry={PAPAN_GEO} material={BAMBU} list={papan} userData={SOFT} />
      <Banyak geometry={TIANG_GEO} material={BAMBU} list={tiang} userData={SOFT} />
    </group>
  );
}
