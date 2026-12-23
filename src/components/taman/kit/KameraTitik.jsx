/**
 * Memindahkan kamera ke satu titik (kursi, tempat menari) dan kembali;
 * menoleh tetap lewat EyeLevelControls. Pasang sesudah EyeLevelControls.
 * titikRef.current = { aktif, k, titik: {x, y, z} | null, off }; selama
 * `titik` ada, halaman menahan langkah lewat constrain.
 */
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const _v = new THREE.Vector3();
export const titikAwal = () => ({ aktif: false, k: 0, titik: null, off: null });

export default function KameraTitik({ titikRef, eye }) {
  const camera = useThree((s) => s.camera);
  useFrame((_, dt) => {
    const d = titikRef.current;
    d.k += ((d.aktif ? 1 : 0) - d.k) * (1 - Math.exp(-Math.min(dt, 0.1) * 3.2));
    if (!d.aktif && d.k < 0.002) {
      d.k = 0;
      d.titik = null;
      d.off = null;
    }
    if (!d.titik) return;
    if (!d.off) d.off = [Math.atan2(Math.sin(camera.rotation.y), Math.cos(camera.rotation.y)), camera.rotation.x - 0.05];
    camera.position.lerp(_v.set(d.titik.x, d.titik.y + eye, d.titik.z), d.k);
    camera.rotation.set(camera.rotation.x - d.off[1] * d.k, camera.rotation.y - d.off[0] * d.k, 0, 'YXZ');
  });
  return null;
}
