/** Badan seekor kodok kecil; kakinya di y = 0, menghadap +z. */
import React from 'react';
import * as THREE from 'three';

const BOLA = new THREE.SphereGeometry(1, 16, 12);
const M = {
  kodok: new THREE.MeshStandardMaterial({ color: '#7fb04a', roughness: 0.75 }),
  perut: new THREE.MeshStandardMaterial({ color: '#e6e3a8', roughness: 0.75 }),
  hitam: new THREE.MeshStandardMaterial({ color: '#1d1a1a', roughness: 0.3 }),
};
const Bola = ({ m, p, s }) => <mesh geometry={BOLA} material={m} position={p} scale={s} />;

export function BadanKodok() {
  return (
    <>
      <Bola m={M.kodok} p={[0, 0.065, 0]} s={[0.085, 0.062, 0.1]} />
      <Bola m={M.perut} p={[0, 0.045, 0.03]} s={[0.07, 0.045, 0.075]} />
      {[-1, 1].map((q) => (
        <React.Fragment key={q}>
          <Bola m={M.kodok} p={[q * 0.045, 0.125, 0.05]} s={[0.028, 0.03, 0.028]} />
          <Bola m={M.hitam} p={[q * 0.05, 0.13, 0.071]} s={[0.013, 0.015, 0.01]} />
          <Bola m={M.kodok} p={[q * 0.082, 0.035, -0.045]} s={[0.032, 0.036, 0.062]} />
          <Bola m={M.kodok} p={[q * 0.062, 0.012, 0.08]} s={[0.022, 0.012, 0.034]} />
        </React.Fragment>
      ))}
    </>
  );
}
