// Material kit revamp: MeshStandardMaterial biasa ditambah defines
// untuk lapisan look (look/townShaders.js).
//   amp   = kekuatan variasi warna (default look global 0,085)
//   dirt  = kotoran di cekungan noise
//   scale = kerapatan pola (2 = pola dua kali lebih kecil)
//   grime = kotor dekat tanah, y < 0,8 m (kaki tiang, dinding)
import * as THREE from 'three';

const f4 = (n) => Number(n).toFixed(4);

export function townMaterial(color = '#ffffff', opts = {}) {
  const {
    roughness = 0.85,
    metalness = 0,
    amp = 0.18,
    dirt = 0.35,
    scale = 1,
    grime = 0,
    ...rest
  } = opts;
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...rest });
  m.defines = {
    ...(m.defines || {}),
    TOWN_AMP: f4(amp),
    TOWN_DIRT: f4(dirt),
    TOWN_SCALE: f4(scale),
    TOWN_GRIME: f4(grime),
  };
  return m;
}
