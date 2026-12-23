import * as THREE from 'three';

/** Titik bulat yang memudar halus ke tepi, untuk pendar dan debu (aditif). */
export function buatTitikLembut() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let i = 0; i <= 10; i++) r.addColorStop(i / 10, `rgba(255,255,255,${((1 - i / 10) ** 3).toFixed(3)})`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
