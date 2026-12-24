/**
 * Tumbuhan Pulau Tunas yang mendekati aslinya, dibuat dari angka: pohon peneduh
 * bercabang dengan kartu daun, palem dengan anak daun di tiap pelepah, perdu,
 * dan rumpun rumput halus. Gambar daunnya dilukis di canvas (alphaTest, tanpa
 * pengurutan transparan). Normal daun mengarah keluar tajuk supaya cahayanya
 * lembut, bukan kartu datar.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../../kit/rng';

export const uAngin = { value: 0 };
let terakhir = -1;
/** Majukan angin sekali per frame, berapa pun pulau yang sedang tampil. */
export function majukanAngin(waktu, dt) {
  if (waktu === terakhir) return;
  terakhir = waktu;
  uAngin.value += Math.min(dt, 0.1);
}

export function lukis(w, h, fn) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;
  fn(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export const hijau = (rnd, h, s, l) => `hsl(${h + (rnd() - 0.5) * 16} ${s + rnd() * 10}% ${l + (rnd() - 0.5) * 12}%)`;

export function daun(g, x, y, a, p, l, warna) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = warna;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(l, -p * 0.45, 0, -p);
  g.quadraticCurveTo(-l, -p * 0.45, 0, 0);
  g.fill();
  g.strokeStyle = 'rgba(225,235,170,.28)';
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -p * 0.92);
  g.stroke();
  g.restore();
}
/** Ranting berdaun rapat, mengisi kartu. */
const gambarDaun = () =>
  lukis(512, 512, (g) => {
    const rnd = makeRng(41);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + rnd() * 0.4;
      const L = 150 + rnd() * 80;
      g.strokeStyle = '#4b3d2a';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(256, 256);
      g.lineTo(256 + Math.cos(a) * L, 256 + Math.sin(a) * L);
      g.stroke();
      for (let i = 1; i < 12; i++) {
        const t = i / 11;
        for (const s of [-1, 1]) daun(g, 256 + Math.cos(a) * L * t, 256 + Math.sin(a) * L * t, a + Math.PI / 2 + s * (0.85 - 0.35 * t) + (rnd() - 0.5) * 0.4, 46 + rnd() * 26, 13 + rnd() * 5, hijau(rnd, 92, 32, 25 + 11 * t));
      }
    }
  });
/** Satu pelepah palem: tulang tengah tegak (v 0..1), anak daun menyirip. */
const gambarPelepah = () =>
  lukis(256, 1024, (g) => {
    const rnd = makeRng(17);
    for (let i = 0; i < 92; i++) {
      const t = 0.08 + (0.92 * i) / 91;
      const w = 124 * Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.84)) ** 0.7;
      for (const s of [-1, 1]) {
        const y = 1024 * (1 - t);
        g.strokeStyle = hijau(rnd, 88, 34, 27 + 8 * t);
        g.lineWidth = 6.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(128, y);
        g.quadraticCurveTo(128 + s * w * 0.55, y - 22, 128 + s * w, Math.max(4, y - 62 + rnd() * 16));
        g.stroke();
      }
    }
    g.strokeStyle = '#8c9150';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(128, 1024);
    g.lineTo(128, 40);
    g.stroke();
  });
const gambarRumput = () =>
  lukis(256, 256, (g) => {
    const rnd = makeRng(5);
    for (let i = 0; i < 64; i++) {
      const x = 18 + rnd() * 220;
      const h = 90 + rnd() * 150;
      const b = (rnd() - 0.5) * 90;
      const l = g.createLinearGradient(0, 256, 0, 256 - h);
      l.addColorStop(0, `hsl(${68 + rnd() * 14} 26% 19%)`);
      l.addColorStop(1, rnd() < 0.2 ? 'hsl(52 38% 50%)' : hijau(rnd, 80, 30, 40));
      g.fillStyle = l;
      g.beginPath();
      g.moveTo(x - 3.2, 256);
      g.quadraticCurveTo(x + b * 0.2 - 2, 256 - h * 0.6, x + b, 256 - h);
      g.quadraticCurveTo(x + b * 0.2 + 3, 256 - h * 0.6, x + 3.2, 256);
      g.fill();
    }
  });

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Kartu di p, normal dibelokkan keluar dari pusat. */
function kartu(out, p, ukur, q, pusat, terang) {
  const g = new THREE.PlaneGeometry(ukur, ukur).applyQuaternion(q).translate(p.x, p.y, p.z);
  const n = g.attributes.normal;
  const P = g.attributes.position;
  const w = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const d = V(P.getX(i), P.getY(i), P.getZ(i)).sub(pusat).normalize();
    n.setXYZ(i, d.x, d.y * 0.8 + 0.35, d.z);
    w.fill(terang, i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(w, 3));
  out.push(g);
}
const dahan = (pts, r0, r1, seg = 7) => {
  const k = new THREE.CatmullRomCurve3(pts);
  const n = 8;
  const g = new THREE.TubeGeometry(k, n, 1, seg);
  const P = g.attributes.position;
  for (let i = 0; i <= n; i++) {
    const c = k.getPointAt(i / n);
    const r = r0 + (r1 - r0) * (i / n);
    for (let j = 0; j <= seg; j++) {
      const q = i * (seg + 1) + j;
      P.setXYZ(q, c.x + (P.getX(q) - c.x) * r, c.y + (P.getY(q) - c.y) * r, c.z + (P.getZ(q) - c.z) * r);
    }
  }
  return g;
};

/** Pohon peneduh jalan (tinggi ±2,3): batang bercabang dan tajuk melebar. */
export function pohonPeneduh(benih, lite) {
  const rnd = makeRng(benih);
  const kayu = [];
  const daunan = [];
  const pusat = V(0, 1.55, 0);
  const pecah = V((rnd() - 0.5) * 0.12, 0.78, (rnd() - 0.5) * 0.12);
  kayu.push(dahan([V(0, -0.05, 0), V(0.02, 0.3, 0.01), pecah], 0.075, 0.05, 9));
  for (let r = 0; r < 5; r++) {
    const a = (r / 5) * 6.283 + rnd();
    kayu.push(dahan([V(0, 0.09, 0), V(Math.cos(a) * 0.09, 0.03, Math.sin(a) * 0.09), V(Math.cos(a) * 0.2, -0.03, Math.sin(a) * 0.2)], 0.035, 0.012, 5));
  }
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rnd() * 0.7;
    const L = 0.55 + rnd() * 0.32;
    const naik = 0.5 + rnd() * 0.5;
    const ujung = V(pecah.x + Math.cos(a) * L, pecah.y + naik, pecah.z + Math.sin(a) * L);
    const tengah = pecah.clone().lerp(ujung, 0.5).add(V(0, 0.1, 0));
    kayu.push(dahan([pecah, tengah, ujung], 0.034, 0.012, 6));
    for (let j = 0; j < 3; j++) {
      const b = a + (j - 1) * 0.8 + (rnd() - 0.5) * 0.4;
      const akhir = ujung.clone().add(V(Math.cos(b) * 0.3, 0.1 + rnd() * 0.24, Math.sin(b) * 0.3));
      kayu.push(dahan([tengah.clone().lerp(ujung, 0.5 + 0.2 * j), ujung.clone().lerp(akhir, 0.3), akhir], 0.013, 0.004, 4));
      for (let k = 0; k < (lite ? 5 : 10); k++) {
        const p = akhir.clone().add(V((rnd() - 0.5) * 0.62, (rnd() - 0.5) * 0.38, (rnd() - 0.5) * 0.62));
        const dalam = Math.min(1, p.distanceTo(pusat) / 0.95);
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9 + rnd() * 1.1, rnd() * 6.283, rnd() * 6.283));
        kartu(daunan, p, (lite ? 0.52 : 0.4) * (0.8 + rnd() * 0.4), q, pusat, 0.5 + 0.5 * dalam * (0.75 + 0.25 * Math.max(0, (p.y - 1) / 1)));
      }
    }
  }
  return { kayu: mergeGeometries(kayu), daun: mergeGeometries(daunan) };
}

/** Palem jalan (tinggi ±2,2): batang bergelang dan pelepah melengkung. */
export function palemKota(benih, lite) {
  const rnd = makeRng(benih);
  const h = 1.72;
  const lengkung = (rnd() - 0.5) * 0.18;
  const batang = new THREE.CylinderGeometry(0.036, 0.058, h, 14, 44).translate(0, h / 2, 0);
  const P = batang.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i);
    const k = 1 + 0.07 * Math.max(0, Math.sin(y * 78)) + 0.55 * Math.exp(-y * 16);
    P.setXYZ(i, P.getX(i) * k + lengkung * (y / h) ** 2, y, P.getZ(i) * k);
  }
  const kayu = [batang, new THREE.CylinderGeometry(0.03, 0.042, 0.3, 10).translate(lengkung, h + 0.1, 0)];
  const daunan = [];
  const n = lite ? 13 : 22;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;
    const u = i / (n - 1); // 0 = pucuk tegak, 1 = pelepah tua terkulai
    const L = 0.72 + rnd() * 0.2;
    const mula = 1.25 - 1.35 * u;
    const g = new THREE.PlaneGeometry(1, 1, 2, 9);
    const p = g.attributes.position;
    const N = g.attributes.normal;
    const w = new Float32Array(p.count * 3);
    for (let q = 0; q < p.count; q++) {
      const s = p.getX(q) * 2; // -1..1
      const t = p.getY(q) + 0.5;
      const sudut = mula - t * (1.25 + 0.35 * u);
      const r = L * t * (0.62 + 0.38 * Math.cos(mula - t * 0.6));
      const y = h + 0.2 + L * (Math.sin(mula) * t - 0.62 * t * t * (0.8 + 0.4 * u));
      const lebar = 0.17 * s;
      const jatuh = -0.07 * Math.abs(s) * (0.5 + t);
      p.setXYZ(q, lengkung + Math.cos(a) * r - Math.sin(a) * lebar, y + jatuh, Math.sin(a) * r + Math.cos(a) * lebar);
      N.setXYZ(q, -Math.sin(sudut) * Math.cos(a) * 0.5 - Math.sin(a) * s * 0.4, 0.8, -Math.sin(sudut) * Math.sin(a) * 0.5 + Math.cos(a) * s * 0.4);
      w.set(u > 0.86 ? [0.95, 0.78, 0.5] : [1 - 0.32 * u, 1 - 0.3 * u, 1 - 0.35 * u], q * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(w, 3));
    daunan.push(g);
  }
  return { kayu: mergeGeometries(kayu.map((g) => g.toNonIndexed())), daun: mergeGeometries(daunan) };
}

/** Perdu pagar rendah (±0,32). */
export function perdu(benih) {
  const rnd = makeRng(benih);
  const d = [];
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 6.283;
    const r = 0.2 * Math.sqrt(rnd());
    const p = V(Math.cos(a) * r, 0.07 + rnd() * 0.2, Math.sin(a) * r);
    kartu(d, p, 0.2 + rnd() * 0.07, new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.7 + rnd() * 1.3, rnd() * 6.283, rnd() * 6.283)), V(0, 0.05, 0), 0.5 + 1.8 * p.y);
  }
  return mergeGeometries(d);
}

/** Rumpun rumput: tiga kartu tegak bersilang. */
export function rumpunRumput() {
  const k = [0, 1.05, 2.1].map((a) => new THREE.PlaneGeometry(0.17, 0.1).translate(0, 0.048, 0).rotateY(a));
  const g = mergeGeometries(k);
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n.count * 3).fill(1), 3));
  return g;
}

/** Bahan daun: tembus sebagian, bergoyang makin kuat makin tinggi, cahaya merembes dari belakang. */
export function bahanDaun(map, goyang) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.72, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uAngin = uAngin;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uAngin;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      { vec3 a0 = vec3(0.0);
      #ifdef USE_INSTANCING
        a0 = instanceMatrix[3].xyz;
      #endif
      float k = ${goyang.toFixed(3)} * max(0.0, position.y) ; float f = uAngin * 1.6 + a0.x * 2.3 + a0.z * 1.7;
      transformed.x += k * (sin(f) + 0.5 * sin(f * 2.7 + position.x * 9.0)); transformed.z += k * 0.7 * cos(f * 0.8 + position.z * 7.0); }`,
    );
    // Normal jangan dibalik di sisi belakang: arahnya sudah keluar tajuk.
    // Mipmap menipiskan alpha: dikuatkan lagi supaya tajuk jauh tidak gundul.
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        #ifdef USE_MAP
        { vec2 tx = vMapUv * vec2(textureSize(map, 0)); vec2 dx = dFdx(tx), dy = dFdy(tx);
          diffuseColor.a *= 1.0 + 0.28 * max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); }
        #endif`,
      )
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(0.07, 0.08, 0.02);');
  };
  m.customProgramCacheKey = () => `daun-kota|${goyang}`;
  return m;
}
export function bahanTumbuhan() {
  return { daun: bahanDaun(gambarDaun(), 0.012), pelepah: bahanDaun(gambarPelepah(), 0.012), rumput: bahanDaun(gambarRumput(), 0.13) };
}
