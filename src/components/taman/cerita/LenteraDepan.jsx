/** Lentera pilihan pemain di depan rumah yang dulu paling gelap di jalan barat. */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { nightOf, townHour } from '../peta/dayClock';
import { RUMAH } from '../peta/town/tataLetak';
import { bahanKertas, kertasLampion, rangkaLampion } from './lampion';
import { KERTAS } from './naskah';
import { kanvas } from './SuasanaRumah';

const noRay = { raycast: () => null, userData: { walkIgnore: true, noBatch: true } };
const H5 = RUMAH[5];
const R = 0.085;
// Ruang lokal rumah: di antara pintu dan jendela, menjorok ke jalan.
const GANTUNG = [0.035, 0.84, 0.57];
const DINDING = 0.44;

/** Lentera berkertas warna pilihan pemain, tergantung pada talinya dan bergoyang pelan. */
export function LenteraGantung({ warna, at, r = R, tali = 0.06 }) {
  const B = useMemo(
    () => ({
      kertas: kertasLampion(0),
      rangka: rangkaLampion(0),
      bahan: bahanKertas(false, KERTAS[warna].warna),
      pendar: kanvas(128, 128, (g) => {
        const l = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        // Meluruh halus sampai nol, supaya tepinya tidak kelihatan sebagai lingkaran.
        for (let i = 0; i <= 10; i++) l.addColorStop(i / 10, `rgba(255,190,110,${(0.55 * (1 - i / 10) ** 3).toFixed(3)})`);
        g.fillStyle = l;
        g.fillRect(0, 0, 128, 128);
      }),
    }),
    [warna],
  );
  useEffect(() => () => Object.values(B).forEach((b) => b.dispose()), [B]);
  const g = useRef(null);
  const kertas = useRef(null);
  const pendar = useRef(null);
  useFrame(({ clock }) => {
    const malam = nightOf(townHour());
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    g.current.rotation.z = 0.05 * Math.sin(t * 1.1);
    g.current.rotation.x = 0.03 * Math.sin(t * 0.8 + 1);
    const denyut = 1 + 0.04 * Math.sin(t * 2.3);
    kertas.current.material.userData.nyala.value = (0.35 + 0.95 * malam) * denyut;
    pendar.current.opacity = 0.75 * malam * denyut;
  });
  return (
    <group ref={g} position={at}>
      <mesh position={[0, -tali / 2, 0]} {...noRay}>
        <cylinderGeometry args={[0.003, 0.003, tali, 6]} />
        <meshStandardMaterial color="#c9ad78" />
      </mesh>
      <group position={[0, -tali - r, 0]} scale={r}>
        <mesh ref={kertas} geometry={B.kertas} material={B.bahan} {...noRay} />
        <mesh geometry={B.rangka} castShadow {...noRay}>
          <meshStandardMaterial color="#8a5c30" roughness={0.75} />
        </mesh>
        <sprite scale={7} {...noRay}>
          <spriteMaterial ref={pendar} map={B.pendar} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
    </group>
  );
}

export default function LenteraDepan({ warna }) {
  const [x, y, z] = GANTUNG;
  return (
    <group position={H5.pos} rotation={[0, H5.rot, 0]}>
      {/* Lengan kayu dari dinding rumahnya. */}
      <mesh position={[x, y, (DINDING + z + 0.03) / 2]} {...noRay}>
        <boxGeometry args={[0.022, 0.022, z + 0.03 - DINDING]} />
        <meshStandardMaterial color="#5a3a24" roughness={0.9} />
      </mesh>
      <LenteraGantung warna={warna} at={GANTUNG} />
    </group>
  );
}
