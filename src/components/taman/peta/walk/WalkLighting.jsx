import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/**
 * Cahaya tambahan mode jalan kaki.
 *
 * Dari atas, matahari jam emas menyinari atap dan puncak tajuk. Di
 * tinggi mata kita justru melihat sisi benda dan bawah tajuk, yang
 * membelakangi matahari, jadi kota terbaca sebagai siluet gelap. Saat
 * berjalan dua lampu ini naik pelan:
 * - langit-tanah (hemisphere): sisi dan bawah benda dapat pantulan
 *   langit dan rumput;
 * - isi lembut dari belakang-atas kamera: muka benda yang sedang
 *   dilihat tidak pernah hitam.
 *
 * Keduanya selalu terpasang (intensitas 0 di mode orbit), jadi shader
 * tidak dikompilasi ulang saat tombol Jalan-jalan ditekan.
 * golden: 1 = jam emas, 0 = malam (lampu ikut meredup dan membiru).
 */
const DAY_SKY = new THREE.Color('#ffe6c6');
const NIGHT_SKY = new THREE.Color('#8590c4');
const DAY_GROUND = new THREE.Color('#6e7a3e');
const NIGHT_GROUND = new THREE.Color('#2e3346');
const DAY_FILL = new THREE.Color('#fff0dc');
const NIGHT_FILL = new THREE.Color('#aab4e6');
const NO_SHADOW = { noShadow: true };

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export default function WalkLighting({ active, golden = 1, hemi = [0.38, 0.85], fill = [0.16, 0.36] }) {
  const hemiRef = useRef();
  const fillRef = useRef();
  const k = useRef(0);

  useFrame((state, dt) => {
    const target = active ? 1 : 0;
    k.current += (target - k.current) * Math.min(1, dt * 1.8);
    if (Math.abs(target - k.current) < 1e-3) k.current = target;
    const g = Math.min(1, Math.max(0, golden));

    const h = hemiRef.current;
    if (h) {
      h.intensity = (hemi[0] + (hemi[1] - hemi[0]) * g) * k.current;
      h.color.copy(NIGHT_SKY).lerp(DAY_SKY, g);
      h.groundColor.copy(NIGHT_GROUND).lerp(DAY_GROUND, g);
    }

    const f = fillRef.current;
    if (f) {
      f.intensity = (fill[0] + (fill[1] - fill[0]) * g) * k.current;
      f.color.copy(NIGHT_FILL).lerp(DAY_FILL, g);
      if (k.current > 0) {
        const cam = state.camera;
        cam.getWorldDirection(_fwd);
        _fwd.y = 0;
        if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, -1);
        _fwd.normalize();
        _right.crossVectors(_fwd, UP);
        // Sedikit ke kanan-atas belakang kamera: bayangan halus tetap
        // memberi bentuk, bukan cahaya rata seperti lampu kilat.
        f.position.copy(cam.position).addScaledVector(_fwd, -2).addScaledVector(_right, 1.1);
        f.position.y += 1.6;
        f.target.position.copy(cam.position).addScaledVector(_fwd, 4);
        f.target.updateMatrixWorld();
      }
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} args={['#ffe6c6', '#6e7a3e', 0]} />
      <directionalLight ref={fillRef} intensity={0} color="#fff0dc" userData={NO_SHADOW} />
    </>
  );
}
