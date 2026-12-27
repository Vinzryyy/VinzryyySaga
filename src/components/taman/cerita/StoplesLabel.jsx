/** Stoples selai dengan label cuaca pilihan pemain: di meja dapur dan di lapak kota. */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { labelStoples } from './gambarSelai';

const noRay = { raycast: () => null };
const DIAM = { walkIgnore: true, noBatch: true };
const lathe = (titik, n = 32) => new THREE.LatheGeometry(titik.map(([r, y]) => new THREE.Vector2(r, y)), n);
const R = 0.068;

export default function StoplesLabel({ at, yaw = 0, skala = 1, label }) {
  const B = useMemo(() => {
    const kain = lathe([[R * 1.16, 0.142], [R * 0.93, 0.162], [R * 0.93, 0.176], [0.0006, 0.182]], 48); // bukan 0: puncak runcing membuat normalnya nol dan layar menghitam
    const p = kain.attributes.position;
    // Tepi kain bergelombang.
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0.15) continue;
      const k = 1 + 0.06 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 9);
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
    }
    kain.computeVertexNormals();
    const t = new THREE.CanvasTexture(labelStoples(label));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return {
      badan: lathe([[0, 0], [R * 0.94, 0], [R, 0.01], [R, 0.135], [R * 0.82, 0.156], [0, 0.156]]),
      kain,
      tali: new THREE.TorusGeometry(R * 0.94, 0.0045, 8, 40).rotateX(Math.PI / 2),
      // Kertas melengkung mengikuti kaca, menghadap +z.
      kertas: new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.074, 24, 1, true, -0.93, 1.86),
      t,
    };
  }, [label]);
  useEffect(() => () => Object.values(B).forEach((b) => b.dispose()), [B]);
  const bagian = (geometry, y, bahan) => (
    <mesh geometry={geometry} position={[0, y, 0]} castShadow receiveShadow userData={DIAM} {...noRay}>
      {bahan}
    </mesh>
  );
  return (
    <group position={at} rotation={[0, yaw, 0]} scale={skala}>
      {bagian(B.badan, 0, <meshStandardMaterial color="#ee8f33" roughness={0.18} emissive="#c25a10" emissiveIntensity={0.18} />)}
      {bagian(B.kain, 0, <meshStandardMaterial color="#d9604a" roughness={0.9} side={THREE.DoubleSide} />)}
      {bagian(B.tali, 0.158, <meshStandardMaterial color="#e6d2a0" roughness={0.9} />)}
      {bagian(B.kertas, 0.072, <meshStandardMaterial map={B.t} roughness={0.85} />)}
    </group>
  );
}
