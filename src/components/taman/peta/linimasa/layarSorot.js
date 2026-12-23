/**
 * Layar LED panggung Sorot: warna bergerak dan tulisan tanggal, dibaca lewat
 * kisi piksel. Tidak ada foto, logo, atau sosok siapa pun.
 */
import * as THREE from 'three';

const W = 1024;
const H = 512;
export function tulisanLayar() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) return null;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return {
    map,
    /** Tulisan putih di latar hitam; shader menambahkannya ke warna latar. */
    tulis(besar, kecil) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let px = 190; px > 40; px -= 6) {
        g.font = `800 ${px}px system-ui, sans-serif`;
        if (g.measureText(besar).width < W * 0.86) break;
      }
      g.fillText(besar, W / 2, kecil ? H * 0.43 : H / 2);
      if (kecil) {
        g.font = '600 54px system-ui, sans-serif';
        g.fillText(kecil, W / 2, H * 0.72);
      }
      map.needsUpdate = true;
    },
  };
}

export function bahanLayar(map) {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uT: { value: 0 }, uK: { value: 0 }, uTeks: { value: 1 }, uA: { value: new THREE.Color('#ff5d93') }, uB: { value: new THREE.Color('#5a3bd0') }, uC: { value: new THREE.Color('#ffb24a') } },
    vertexShader: 'varying vec2 vUv; varying float vJ; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vJ = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `
      uniform sampler2D uMap; uniform float uT, uK, uTeks; uniform vec3 uA, uB, uC;
      varying vec2 vUv; varying float vJ;
      void main() {
        vec2 p = vUv * vec2(1.9, 1.0);
        float a = 0.5 + 0.5 * sin(p.x * 3.1 + uT * 0.7 + 1.6 * sin(p.y * 2.6 - uT * 0.45));
        float b = 0.5 + 0.5 * sin(p.y * 4.2 - p.x * 1.7 + uT * 0.55);
        vec3 c = mix(uB, uA, a) * (0.35 + 0.5 * b);
        // Berkas naik dan butir kelopak.
        float s = clamp(sin(p.x * 21.0 + sin(uT * 0.6) * 4.0), 0.0, 1.0);
        c += uC * s * s * s * 0.3 * clamp(1.0 - vUv.y, 0.0, 1.0);
        vec2 q = fract(p * 7.0 + vec2(sin(uT * 0.3), uT * 0.22)) - 0.5;
        c += uC * smoothstep(0.13, 0.03, length(q * vec2(1.0, 1.7))) * 0.55;
        float t = texture2D(uMap, vUv).r * uTeks;
        c = mix(c * 0.8, vec3(1.0, 0.97, 0.92) * 1.25, t);
        // Kisi LED terlihat dari dekat saja, supaya tidak berpola moire dari jauh.
        vec2 k = abs(fract(vUv * vec2(230.0, 122.0)) - 0.5);
        float kisi = mix(1.0, 1.2 - 1.15 * smoothstep(0.24, 0.5, max(k.x, k.y)), 1.0 - smoothstep(0.7, 2.2, vJ));
        gl_FragColor = vec4(max(c * kisi * uK, vec3(0.0)) + vec3(0.006, 0.006, 0.008), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
