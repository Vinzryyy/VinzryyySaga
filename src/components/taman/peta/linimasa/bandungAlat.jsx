/**
 * Alat gambar yang dipakai bersama oleh Pulau Bandung dan bagian timurnya:
 * instancedMesh dari daftar, tali dan tiang bambu, lentera kecil, dan benda
 * dari model Blender.
 */
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { roundedBox } from '../../kit/geometry';
import { GLOW, batuLit, geometriKaca } from './airBandung';

export const SOFT = { walkIgnore: true, noCast: true };

export const BULB = new THREE.MeshStandardMaterial({ color: '#ffe3a0', emissive: '#ffc766', emissiveIntensity: 2.2 });
export const WIRE = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.85 });
export const BAMBU = batuLit('#b8975a', 0.7);
export const TALI = batuLit('#8a6a44');

export const PAPAN_GEO = roundedBox(1, 1, 1, 0.06);

/** instancedMesh dari daftar { p, r, s, c }. */
export function Banyak({ geometry, material, list, ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    list.forEach((L, i) => {
      d.position.set(...L.p);
      if (L.q) d.quaternion.copy(L.q);
      else d.rotation.set(...(L.r ?? [0, 0, 0]));
      d.scale.set(...(L.s ?? [1, 1, 1]));
      d.updateMatrix();
      ref.current.setMatrixAt(i, d.matrix);
      if (L.c) ref.current.setColorAt(i, c.setScalar(L.c));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [list, geometry, material]) // instancedMesh dibuat ulang saat geometri atau bahannya berganti
  return <instancedMesh ref={ref} args={[geometry, material, list.length]} receiveShadow userData={SOFT} {...rest} />;
}
const UP = new THREE.Vector3(0, 1, 0);
export const TIANG_GEO = new THREE.CylinderGeometry(1, 1, 1, 8);
export const bentang = (a, b, r) => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const l = A.distanceTo(B);
  return { p: A.clone().add(B).multiplyScalar(0.5).toArray(), q: new THREE.Quaternion().setFromUnitVectors(UP, B.sub(A).divideScalar(l)), s: [r, l, r] };
};
/** Tali kendur dari a ke b. */
export const tali = (a, b, sag, r, n = 5) => {
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  return Array.from({ length: n }, (_, i) => bentang(at(i / n), at((i + 1) / n), r));
};

const LENTERA_GEO = new THREE.CylinderGeometry(0.045, 0.036, 0.09, 8);
const TUTUP_GEO = new THREE.ConeGeometry(0.075, 0.05, 8);

/** Lentera kecil bertudung di [x, y, z]. */
export function Lentera({ list }) {
  const nyala = useMemo(() => list.map(([x, y, z]) => ({ p: [x, y, z] })), [list]);
  const tutup = useMemo(() => list.map(([x, y, z]) => ({ p: [x, y + 0.07, z] })), [list]);
  return (
    <>
      <Banyak geometry={LENTERA_GEO} material={BULB} list={nyala} />
      <Banyak geometry={TUTUP_GEO} material={WIRE} list={tutup} />
    </>
  );
}

/** Mesh Blender: +z model menghadap kota, jadi diputar setengah lingkaran di bingkai pulau. */
const KACA = new WeakMap();
/** Geometri kaca dengan koordinat per jendela (sekali per model). */
export function kacaOf(g, opsi) {
  if (!KACA.has(g)) KACA.set(g, geometriKaca(g, opsi));
  return KACA.get(g);
}
export function P({ geo, mat, name, x = 0, y = 0, z = 0, r = 0, ...rest }) {
  if (!geo[name]) return null;
  const glow = name.startsWith('Kaca');
  return <mesh geometry={glow ? kacaOf(geo[name]) : geo[name]} material={glow ? GLOW : mat} position={[x, y, z]} rotation={[0, r + Math.PI, 0]} receiveShadow userData={glow ? SOFT : undefined} {...rest} />;
}
