/**
 * Kelopak yang baru keluar dari bendanya: meloncat, melayang sebentar, lalu
 * masuk ke genggaman pengunjung. Kelopak kelima disusul hujan kelopak.
 *
 * terbangRef.current = [{ id, dari: Vector3 (dunia), t: 0 }], diisi pemanggil.
 * onKelopak(id) mengembalikan true bila kelimanya baru lengkap. skala: ukuran
 * dunia di sekitarnya (1 = ruangan; pulau lebih kecil). Pasang tanpa induk
 * yang diputar atau digeser.
 */
import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { makeRng } from './rng';

const N = 70;
const _v = new THREE.Vector3();
const _d = new THREE.Vector3();
const _o = new THREE.Object3D();
const DIAM = { walkIgnore: true, noCast: true, noBatch: true };

export default function KelopakTerbang({ terbangRef, bentuk, warna, skala = 1, onKelopak }) {
  const camera = useThree((s) => s.camera);
  const clock = useThree((s) => s.clock);
  const kelopak = useRef();
  const hujan = useRef();
  const mulai = useRef(-99);
  const pusat = useRef(new THREE.Vector3());
  const butir = useMemo(() => {
    const rng = makeRng(515);
    return Array.from({ length: N }, () => ({ x: (rng() - 0.5) * 6 * skala, z: (rng() - 0.5) * 6 * skala, d: rng() * 1.6, v: (0.6 + rng() * 0.5) * skala, a: rng() * 6.3 }));
  }, [skala]);

  useFrame((_, delta) => {
    const antre = terbangRef.current;
    const k = antre[0];
    kelopak.current.visible = !!k;
    if (k) {
      k.t += Math.min(delta, 0.1);
      _d.copy(camera.position).sub(k.dari);
      const jauh = _d.length();
      _d.normalize();
      const naik = Math.min(1, k.t / 0.55);
      _v.copy(k.dari).addScaledVector(_d, Math.min(0.5 * skala, jauh * 0.4) * naik);
      _v.y += 0.42 * skala * Math.sin(naik * Math.PI * 0.62);
      const masuk = Math.max(0, (k.t - 1.25) / 0.55) ** 2;
      _v.lerp(_o.position.copy(camera.position).addScaledVector(_d, -0.35 * skala).setY(camera.position.y - 0.25 * skala), Math.min(1, masuk));
      kelopak.current.position.copy(_v);
      kelopak.current.rotation.set(0.5, k.t * 5, 0.3);
      kelopak.current.scale.setScalar(1.5 * skala * Math.min(1, k.t * 5) * (1 - 0.6 * Math.min(1, masuk)));
      if (k.t >= 1.8) {
        antre.shift();
        if (onKelopak(k.id)) {
          mulai.current = clock.elapsedTime;
          camera.getWorldDirection(_d);
          pusat.current.copy(camera.position).addScaledVector(_d, 2.2 * skala);
        }
      }
    }
    const h = clock.elapsedTime - mulai.current;
    hujan.current.visible = h < 7 && !isMotionOff();
    if (!hujan.current.visible) return;
    butir.forEach((b, i) => {
      const t = Math.max(0, h - b.d);
      _o.position.set(pusat.current.x + b.x + 0.2 * skala * Math.sin(t * 1.6 + b.a), pusat.current.y + 1.5 * skala - t * b.v, pusat.current.z + b.z);
      _o.rotation.set(t * 1.8 + b.a, t * 1.2, b.a);
      _o.scale.setScalar(h < b.d ? 0.0001 : 0.55 * skala * Math.min(1, (7 - h) * 1.5));
      _o.updateMatrix();
      hujan.current.setMatrixAt(i, _o.matrix);
    });
    hujan.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <mesh ref={kelopak} geometry={bentuk} material={warna} visible={false} raycast={() => null} userData={DIAM} />
      <instancedMesh ref={hujan} args={[bentuk, warna, N]} visible={false} frustumCulled={false} raycast={() => null} userData={DIAM} />
    </>
  );
}
