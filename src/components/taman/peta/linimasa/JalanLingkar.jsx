/**
 * Jalan Lingkar yang tampak (jalurnya di lingkar.js): aspal, garis, dan
 * penyeberangan, lalu lampu, papan nama halte, dan bangku pantainya.
 */
import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useBakedProps } from '../../kit/BakedProps';
import { Banyak, SOFT } from './bandungAlat';
import { batuLit } from './airBandung';
import { lampLit, uNight } from './cahayaBandung';
import { BANGKU_RAYA, HALTE, JALAN_HALF, JALUR, LAMPU_RAYA, PANJANG, ZEBRA, jarakLingkar, letakRaya, tinggiRaya } from './lingkar';
import { getMuter, subscribeMuter } from './muter';
import { Perabot, pita } from './PulauBandungTimur';
import { fontsReady, halteTexture } from './papanTeks';
import { selatanH } from './selatan';

const noRay = () => null;
const H = JALAN_HALF;
const [ASPAL, TEPI, BAHU] = ['#4b4c50', '#d9d6cc', '#8d8069'];
const BADAN = [[H + 0.12, -0.05, BAHU], [H + 0.03, -0.028, BAHU], [H + 0.02, 0, ASPAL], [H - 0.05, 0, ASPAL], [H - 0.052, 0.001, TEPI], [H - 0.082, 0.001, TEPI], [H - 0.084, 0, ASPAL], [0.15, 0.002, ASPAL], [-0.15, 0.002, ASPAL], [-H + 0.084, 0, ASPAL], [-H + 0.082, 0.001, TEPI], [-H + 0.052, 0.001, TEPI], [-H + 0.05, 0, ASPAL], [-H - 0.02, 0, ASPAL], [-H - 0.03, -0.028, BAHU], [-H - 0.12, -0.05, BAHU]];

/** Aspalnya; yang di dalam bundaran sudah ada, jadi di sana diturunkan sedikit. */
function buatAspal() {
  const P = [...JALUR, { ...JALUR[0], s: PANJANG }];
  const g = pita(P, BADAN, { tinggi: (x, z) => tinggiRaya(x, z) - (Math.abs(jarakLingkar(x, z)) < 0.36 ? 0.03 : 0) });
  return g;
}
const PLAT = new THREE.BoxGeometry(1, 1, 1);
const diBundaran = (p) => Math.abs(jarakLingkar(p.x, p.z)) < 0.3;
const GARIS = (() => {
  const out = [];
  for (let s = 0; s < PANJANG; s += 0.95) {
    const p = letakRaya(s);
    if (diBundaran(p) || ZEBRA.some((z) => Math.abs(z - s) < 0.6)) continue;
    out.push({ p: [p.x, tinggiRaya(p.x, p.z) + 0.002, p.z], r: [0, p.yaw, 0], s: [0.42, 0.004, 0.03] });
  }
  for (const z of ZEBRA) {
    if (diBundaran(letakRaya(z))) continue;
    for (let k = 0; k < 6; k++) {
      const q = letakRaya(z, -H + 0.12 + ((2 * H - 0.24) * k) / 5);
      out.push({ p: [q.x, tinggiRaya(q.x, q.z) + 0.003, q.z], r: [0, q.yaw, 0], s: [0.5, 0.004, 0.085] });
    }
  }
  return out;
})();

export default function JalanLingkar() {
  const geo = useMemo(() => buatAspal(), []);
  const mat = useMemo(
    () => ({
      aspal: lampLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), { warna: 'diffuseColor.rgb *= 0.84 + 0.2 * bN(vLampPos.xz * 1.6) + 0.14 * bN(vLampPos.xz * 26.0);', kunci: 'aspal-lingkar', genang: true }),
      cat: batuLit('#e4e1d6', 0.8),
    }),
    [],
  );
  useEffect(() => () => {
    geo.dispose();
    mat.aspal.dispose();
  }, [geo, mat]);
  return (
    <>
      <mesh geometry={geo} material={mat.aspal} receiveShadow userData={SOFT} />
      <Banyak geometry={PLAT} material={mat.cat} list={GARIS} />
    </>
  );
}

// ------------------------------------------------------------ lampu, papan halte, bangku

const PAPAN_MUKA = new THREE.PlaneGeometry(0.84, 0.21);
const BADAN_PAPAN = new THREE.BoxGeometry(0.88, 0.23, 0.03);
const KREM = batuLit('#f3ead2', 0.7);
function NamaHalte({ h }) {
  const { nama: tulisan } = useSyncExternalStore(subscribeMuter, getMuter);
  const nama = h.id === 'kosong' ? tulisan || '. . .' : h.nama;
  const [tex, setTex] = useState(null);
  useEffect(() => {
    let live = true;
    let t = null;
    fontsReady.then(() => {
      if (!live) return;
      t = halteTexture(nama);
      setTex(t);
    });
    return () => {
      live = false;
      t?.dispose();
    };
  }, [nama]);
  return (
    <group position={[h.teduh.x, 1.04, h.teduh.z]} rotation={[0, h.teduh.r, 0]}>
      <mesh geometry={BADAN_PAPAN} material={KREM} position={[0, 0, 0.2]} userData={SOFT} raycast={noRay} />
      {tex && (
        <mesh geometry={PAPAN_MUKA} position={[0, 0, 0.217]} userData={SOFT} raycast={noRay}>
          <meshStandardMaterial map={tex} transparent depthWrite={false} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

// Cahaya lampu di tanah: satu gambar bulat, bukan sumber cahaya sungguhan.
const PIJAR = new THREE.CircleGeometry(1.25, 28).rotateX(-Math.PI / 2);
PIJAR.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: PIJAR.attributes.position.count }, (_, i) => (i ? [0, 0, 0] : [1, 0.74, 0.4])).flat(), 3));
const PIJAR_MAT = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
const PIJAR_LIST = LAMPU_RAYA.map(([x, z]) => ({ p: [x, 0.07 + (z > 20 ? selatanH(x, z) : 0), z], s: [1, 1, 1] }));

export function LampuLingkar() {
  const baked = useBakedProps();
  useFrame(() => {
    PIJAR_MAT.opacity = 0.42 * uNight.value;
    PIJAR_MAT.visible = uNight.value > 0.02;
  });
  if (!baked) return null;
  return (
    <>
      <Perabot bangku={BANGKU_RAYA} lampu={LAMPU_RAYA} tinggi={(x, z) => (z > 20 ? selatanH(x, z) : 0)} />
      <Banyak geometry={PIJAR} material={PIJAR_MAT} list={PIJAR_LIST} />
      {HALTE.map((h) => (
        <NamaHalte key={h.id} h={h} />
      ))}
    </>
  );
}
