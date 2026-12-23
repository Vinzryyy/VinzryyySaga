/**
 * Pot di dalam ruangan: tiap kelopak yang ketemu terpasang di bunganya, yang
 * belum tampak samar. Lengkap = bunganya mekar dan bergoyang pelan.
 */
import React, { useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { RUANG_KELOPAK, getKelopak, subscribeKelopak } from './kelopakRuang';

const buat = (runcing) => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.09);
  if (runcing) {
    s.bezierCurveTo(0.075, -0.03, 0.07, 0.045, 0, 0.11);
    s.bezierCurveTo(-0.07, 0.045, -0.075, -0.03, 0, -0.09);
  } else {
    s.bezierCurveTo(0.1, -0.035, 0.09, 0.075, 0.03, 0.095);
    s.lineTo(0, 0.07);
    s.lineTo(-0.03, 0.095);
    s.bezierCurveTo(-0.09, 0.075, -0.1, -0.035, 0, -0.09);
  }
  const g = new THREE.ShapeGeometry(s, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 3.2 * (p.getX(i) ** 2 + p.getY(i) ** 2));
  g.computeVertexNormals();
  return g;
};
const BENTUK = [buat(false), buat(true)];
export const bentukKelopak = (runcing) => BENTUK[runcing ? 1 : 0];

const POT = new THREE.LatheGeometry([[0.001, 0], [0.09, 0], [0.13, 0.08], [0.14, 0.17], [0.115, 0.24], [0.13, 0.27], [0.105, 0.27], [0.1, 0.23], [0.001, 0.23]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
const BATANG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.2, 0], [0.025, 0.4, 0.01], [0, 0.62, 0.03]].map((p) => new THREE.Vector3(...p))), 12, 0.011, 6);
const DAUN = BENTUK[1];
const INTI = new THREE.SphereGeometry(0.034, 14, 10);
const M_POT = new THREE.MeshStandardMaterial({ color: '#a5583a', roughness: 0.8, side: THREE.DoubleSide });
const M_DAUN = new THREE.MeshStandardMaterial({ color: '#5d8a48', roughness: 0.75, side: THREE.DoubleSide });
const M_INTI = new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffcf70', emissiveIntensity: 0.4 });
const M_SAMAR = new THREE.MeshBasicMaterial({ color: '#fff4e4', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
const diam = { raycast: () => null };

function Tanaman({ ruang, pos, warna, baru }) {
  const R = RUANG_KELOPAK[ruang];
  const s = useSyncExternalStore(subscribeKelopak, getKelopak);
  const kepala = useRef();
  const daun = useRef([]);
  const lengkap = R.isi.every((k) => s.has(`${ruang}:${k.id}`));
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    kepala.current.rotation.z = lengkap && !isMotionOff() ? 0.09 * Math.sin(t * 1.3) : 0;
    // Kelopak yang baru dipasang membesar sampai ukurannya.
    for (const m of daun.current) if (m) m.scale.setScalar(m.scale.x + ((m.userData.ada ? 1 : 0.8) - m.scale.x) * (1 - Math.exp(-dt * 4)));
  });
  return (
    <group position={pos}>
      <mesh geometry={POT} material={M_POT} castShadow={baru} receiveShadow {...diam} />
      <mesh geometry={BATANG} material={M_DAUN} castShadow={baru} {...diam} />
      {[-1, 1].map((k) => (
        <mesh key={k} geometry={DAUN} material={M_DAUN} position={[k * 0.075, 0.36 + k * 0.03, 0.01]} rotation={[0.3, 0, -k * 1.05]} {...diam} />
      ))}
      <group ref={kepala} position={[0, 0.64, 0.05]} rotation={[-0.15, 0, 0]}>
        <mesh geometry={INTI} material={M_INTI} {...diam} />
        {R.isi.map((k, i) => {
          const ada = s.has(`${ruang}:${k.id}`);
          return (
            <group key={k.id} rotation={[0, 0, (-i * Math.PI * 2) / 5]}>
              <mesh ref={(m) => (daun.current[i] = m)} userData={{ ada }} scale={0.8} geometry={bentukKelopak(R.runcing)} material={ada ? warna : M_SAMAR} position={[0, 0.115, 0]} castShadow={baru && ada} {...diam} />
            </group>
          );
        })}
      </group>
    </group>
  );
}

export default function PotBunga({ cermin, ...p }) {
  return (
    <>
      <Tanaman {...p} baru />
      {cermin !== undefined && (
        <group position={[0, 0, 2 * cermin]} scale={[1, 1, -1]}>
          <Tanaman {...p} />
        </group>
      )}
    </>
  );
}
