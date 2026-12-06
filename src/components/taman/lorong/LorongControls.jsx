/**
 * Kontrol kamera Lorong Pohon: berdiri setinggi mata (1,6 m di atas
 * tanah), tidak lagi mengorbit dari udara. Mesinnya kit/EyeLevelControls;
 * di sini cuma aturan khas Lorong:
 *
 * - "Tatap langit" (viewMode 'fpv') = menengadah pelan ke rasi; keluar
 *   = kembali ke pandangan berdiri. Posisi tidak dipindah. Di ponsel
 *   mode ini juga menyalakan joystick.
 * - Berjalan dibatasi di sepanjang jalan setapak (WALK_BOUNDS).
 * - Pembuka kunjungan pertama: berjalan dari mulut terowongan sampai
 *   langit terbuka di tepi padang.
 */
import * as THREE from 'three';
import EyeLevelControls from '../kit/EyeLevelControls';
import { EYE, INTRO_FROM, SKY_GAZE, STAND, WALK_BOUNDS, groundY, pathX } from './layout';

const ss = THREE.MathUtils.smoothstep;

const INTRO = {
  from: INTRO_FROM,
  duration: 8.5,
  pose(u, out) {
    const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    out.z = THREE.MathUtils.lerp(INTRO_FROM.z, STAND.z, e);
    out.x = THREE.MathUtils.lerp(INTRO_FROM.x, STAND.x, e) + pathX(out.z) * 0.5 * (1 - ss(u, 0.7, 1));
    out.pitch = THREE.MathUtils.lerp(INTRO_FROM.pitch, STAND.pitch, ss(u, 0.42, 1));
    out.yaw = Math.sin(u * Math.PI) * 0.035;
  },
};

function constrain(nx, nz) {
  const z = THREE.MathUtils.clamp(nz, WALK_BOUNDS.zMin, WALK_BOUNDS.zMax);
  const px = pathX(z);
  return [THREE.MathUtils.clamp(nx, px - WALK_BOUNDS.x, px + WALK_BOUNDS.x), z];
}

export default function LorongControls(props) {
  return (
    <EyeLevelControls
      {...props}
      heightAt={groundY}
      eye={EYE}
      stand={STAND}
      gazePitch={SKY_GAZE.pitch}
      intro={INTRO}
      constrain={constrain}
      devName="lorong"
    />
  );
}
