/**
 * Tekstur cahaya bersama untuk bintang dan lentera: inti panas kecil,
 * pendar lembut, dan (untuk bintang) empat garis difraksi tipis.
 * Dibuat sekali di kanvas, dipakai banyak sprite (blending aditif).
 */
import * as THREE from 'three';

const cache = new Map();

function make(key, draw, size = 128) {
  let t = cache.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  cache.set(key, t);
  return t;
}

/** Bintang: inti tajam, pendar, garis difraksi. */
export function starTexture() {
  return make('star', (g, s) => {
    const h = s / 2;
    const glow = g.createRadialGradient(h, h, 0, h, h, h);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.08, 'rgba(255,255,255,0.95)');
    glow.addColorStop(0.16, 'rgba(255,255,255,0.45)');
    glow.addColorStop(0.34, 'rgba(255,255,255,0.13)');
    glow.addColorStop(0.65, 'rgba(255,255,255,0.03)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, s, s);
    g.globalCompositeOperation = 'lighter';
    for (const [w, a, len] of [
      [1.6, 0.5, 0.92],
      [3.2, 0.14, 0.7],
    ]) {
      for (const rot of [0, Math.PI / 2]) {
        g.save();
        g.translate(h, h);
        g.rotate(rot);
        const lg = g.createLinearGradient(-h * len, 0, h * len, 0);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(0.5, `rgba(255,255,255,${a})`);
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = lg;
        g.fillRect(-h * len, -w / 2, h * len * 2, w);
        g.restore();
      }
    }
  });
}

/** Pendar bulat lembut tanpa garis (lentera, kunang-kunang, halo). */
export function softGlowTexture() {
  return make('soft', (g, s) => {
    const h = s / 2;
    const glow = g.createRadialGradient(h, h, 0, h, h, h);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    glow.addColorStop(0.45, 'rgba(255,255,255,0.16)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, s, s);
  });
}
