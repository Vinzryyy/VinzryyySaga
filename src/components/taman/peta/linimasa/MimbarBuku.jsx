/** Mimbar kayu tempat Buku Perjalanan menunggu di awal (buku.js). */
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cityY } from '../tanah';
import { MIMBAR, punyaBuku, subscribeBuku } from './buku';
import { Pendar, detak } from './ceritaBersama';
import { Tinta } from './JalanKonser';
import { arahTexture } from './papanTeks';
import { bola, kotak, silinder } from './SetTunas';

const MIRING = 0.5; // kemiringan alasnya ke arah pembaca
const TINGGI = 0.5;
const datar = (B) => mergeGeometries(B.map((g) => (g.index ? g.toNonIndexed() : g)));

const mimbarGeo = () => {
  const kayu = '#6b452b';
  const tua = '#4a2f1f';
  return datar([
    kotak(0.26, 0.04, 0.22, [0, 0.02, 0], '#8b8578', undefined, 0.012),
    kotak(0.19, 0.03, 0.16, [0, 0.055, 0], tua),
    silinder(0.028, 0.036, 0.42, [0, 0.27, 0], kayu, undefined, 12),
    silinder(0.044, 0.044, 0.022, [0, 0.43, 0], tua, undefined, 12),
    kotak(0.34, 0.022, 0.25, [0, TINGGI, 0], kayu, [MIRING, 0, 0]),
    // Bibir di sisi bawah supaya bukunya tidak melorot.
    kotak(0.34, 0.03, 0.018, [0, TINGGI - 0.048, 0.118], tua, [MIRING, 0, 0]),
    // Papan nama kecil menggantung di depannya.
    kotak(0.3, 0.085, 0.012, [0, 0.345, 0.062], '#ead9b4', undefined, 0.004),
  ]);
};
const bukuGeo = () =>
  datar([
    kotak(0.225, 0.01, 0.17, [0, 0.005, 0], '#8e3b2e', undefined, 0.003),
    kotak(0.212, 0.026, 0.158, [0.004, 0.022, 0], '#f3e8cd', undefined, 0.002),
    kotak(0.225, 0.01, 0.17, [0, 0.039, 0], '#a3483a', undefined, 0.003),
    kotak(0.014, 0.046, 0.17, [-0.11, 0.022, 0], '#7a3026', undefined, 0.004),
    // Bunga aprikot lima kelopak di sampulnya, dan pita penanda.
    ...[0, 1, 2, 3, 4].map((i) => bola(0.02, [0.008 + Math.cos(i * 1.2566) * 0.022, 0.0445, Math.sin(i * 1.2566) * 0.022], '#f4c4b4', [1, 0.14, 1])),
    bola(0.009, [0.008, 0.047, 0], '#eab64a', [1, 0.4, 1]),
    kotak(0.014, 0.002, 0.05, [0.06, 0.02, 0.1], '#e0a83a'),
  ]);

const tulisan = () => arahTexture('Buku Perjalanan', 0);

export default function MimbarBuku() {
  const punya = useSyncExternalStore(subscribeBuku, punyaBuku);
  const { mimbar, buku, mat } = useMemo(() => ({ mimbar: mimbarGeo(), buku: bukuGeo(), mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }) }), []);
  useEffect(() => () => [mimbar, buku, mat].forEach((o) => o.dispose()), [mimbar, buku, mat]);
  const titik = useMemo(() => [{ p: [0, TINGGI + 0.08, 0], w: '#ffd890', u: 0.62 }], []);
  const terang = useRef(new Float32Array(1));
  const isi = useRef();
  useFrame(({ clock }) => {
    if (punya) return;
    const t = detak(clock);
    terang.current[0] = 0.3 + 0.1 * Math.sin(t * 2);
    if (isi.current) isi.current.position.y = TINGGI + 0.018 + 0.008 * (1 + Math.sin(t * 1.6));
  });
  return (
    <group position={[MIMBAR.x, cityY(MIMBAR.x, MIMBAR.z), MIMBAR.z]} rotation={[0, MIMBAR.rotY, 0]}>
      <mesh geometry={mimbar} material={mat} castShadow receiveShadow userData={{ noBatch: true }} />
      <Tinta gambar={tulisan} w={0.28} h={0.074} position={[0, 0.345, 0.0695]} />
      {!punya && (
        <>
          <group ref={isi} position={[0, TINGGI + 0.018, 0]} rotation={[MIRING, 0, 0]}>
            <mesh geometry={buku} material={mat} castShadow userData={{ walkIgnore: true, noBatch: true }} />
          </group>
          <Pendar titik={titik} terang={terang} />
        </>
      )}
    </group>
  );
}
