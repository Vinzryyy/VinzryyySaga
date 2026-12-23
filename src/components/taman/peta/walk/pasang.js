/** Alat bersama kejutan pantai: letak di tanah dan jarak pemain. */
import { useRef } from 'react';
import { WATER_Y, islandGroundY, islandWalkLimit } from '../PetaIsland';
import { KEJUTAN } from './jelajah';

/** Pasang di pantai: posisi, arah, dan tinggi tanah di titik lokal. */
export function pasang(id) {
  const K = typeof id === 'string' ? KEJUTAN.find((k) => k.id === id) : id;
  const rot = Math.atan2(K.x, K.z);
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const tanah = (x, z) => {
    const wx = K.x + c * x + s * z;
    const wz = K.z - s * x + c * z;
    return Math.max(WATER_Y, islandGroundY(wx, wz));
  };
  return { ...K, rot, tanah, air: islandWalkLimit(K.x, K.z, 0) - Math.hypot(K.x, K.z) };
}

/** Jarak pemain; `dekat` menyala di bawah r dan padam lagi setelah ditinggal jauh. */
export function useDekat(bus, K, r, jauh = 5) {
  const st = useRef({ on: false, t: 0 });
  return (dt) => {
    const s = st.current;
    const p = bus.pose;
    const d = p ? Math.hypot(p.x - K.x, p.z - K.z) : 99;
    const baru = !s.on && d < r;
    if (baru) s.on = true;
    else if (s.on && d > jauh) s.on = false;
    s.t = s.on ? s.t + dt : 0;
    return { on: s.on, t: s.t, baru, d };
  };
}
