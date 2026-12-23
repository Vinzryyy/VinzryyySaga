/**
 * Kit festival Peta (keadaan pulih), dibuat untuk dilihat setinggi mata
 * (warga 0,6 unit). Dulu kios, tirai, dan lonceng = kotak dan silinder
 * polos; dari dekat terbaca seperti kardus.
 *
 * - yataiGeometry(kind): gerobak kayu beroda dengan papan berurat, meja
 *   saji, gagang tarik, atap sirap pelana, papan nama dan noren bergambar
 *   (gambar saja, tanpa huruf), dua chōchin, dan dagangan: tusukan
 *   yakitori di atas panggangan arang (kind 0) atau dango di nampan dan
 *   ketel di anglo (kind 1). Topeng kitsune / oni terpisah (puncak
 *   festival).
 * - stallGeometry(i): kios pasar: tenda kanvas bergaris dengan jumbai
 *   bergelombang, meja papan, peti buah (kit), rak botol, dagangan gantung.
 * - kohakuGeometry(): tirai merah-putih di tali antara dua tiang bambu.
 * - shoroGeometry(): menara lonceng kecil: alas batu, empat tiang, atap
 *   genteng kawara, bonshō perunggu (pita, tonjolan chi, tempat pukul,
 *   ryūzu) dan kayu pemukul (shumoku) bertali.
 *
 * Bagian diam = geometri berwarna per verteks (digabung StaticBatch).
 * Kain (noren, tirai) memakai material goyang angin dengan atribut
 * `hang` (0 di tepi atas, 1 di bawah); WIND_TIME dimajukan PetaWindClock.
 * Kertas lentera menyala sesuai senja/malam lewat FestivalGlowClock.
 */
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { blobGeometry, merge, place, roundedBox, taperedTube } from '../../kit/geometry';
import { mixHex, paint, paintBy } from '../../kit/paint';
import { townMaterial } from '../../kit/materials';
import { clamp, makeRng } from '../../kit/rng';
import { Tris, box, gableRoof, orientSlope, plank, ridgeRoll, stonePlinth, tileSlope } from '../../kit/houseKit';
import { crateGeometry } from '../../kit/streetFurniture';
import { clothSurface } from '../../kit/stageKit';
import { WIND_TIME } from '../../lorong/materials';

const KEEP = ['position', 'normal', 'color'];
const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _c = new THREE.Color();
const _c2 = new THREE.Color();

const WOOD = { dark: '#3f2716', mid: '#5f3d22', light: '#86603a', pale: '#a47c4e' };
const SHINGLE = ['#6e5236', '#58402a', '#87684a'];
const KAWARA = ['#565b60', '#44484c', '#6b7075'];
const ROPE = '#9a8358';

/* ------------------------------------------------------------------ */
/* Pembantu                                                            */
/* ------------------------------------------------------------------ */
/** Silinder polos dari A ke B. */
export function rod(A, B, r0, r1, hex, radial = 8) {
  _a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
  const g = new THREE.CylinderGeometry(r1, r0, _a.length(), radial, 1, false);
  paint(g, hex);
  _q.setFromUnitVectors(UP, _a.normalize());
  g.applyQuaternion(_q);
  g.translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
  return g;
}

/** Tiang kayu bulat dari A ke B, serat memanjang. */
function woodRod(A, B, r0, r1, base, alt, seed, radial = 10) {
  _a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
  const g = new THREE.CylinderGeometry(r1, r0, _a.length(), radial, 4, false);
  paintBy(g, (x, y, z) => {
    const ang = Math.atan2(z, x);
    const n = Math.sin(ang * 5 + seed * 1.7 + Math.sin(y * 9 + seed) * 0.6) * 0.5 + Math.sin(ang * 13 + y * 3 + seed * 3.1) * 0.25;
    return mixHex(base, alt, 0.5 + 0.5 * n);
  });
  _q.setFromUnitVectors(UP, _a.normalize());
  g.applyQuaternion(_q);
  g.translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
  return g;
}

/** Tali melengkung lewat titik-titik. */
export function ropeTube(points, r = 0.004, hex = ROPE) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return paint(new THREE.TubeGeometry(curve, Math.max(6, points.length * 6), r, 5, false), hex);
}

/** Bola kecil (buah, dango, bola kertas). */
export function ball(r, hex, p, seg = 8) {
  return paint(place(new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2)), { p }), hex);
}

export function disposeSet(set) {
  for (const v of Object.values(set)) if (v?.isBufferGeometry) v.dispose();
}

/* ------------------------------------------------------------------ */
/* Material                                                            */
/* ------------------------------------------------------------------ */
let bodyMat = null;
let bronzeMat = null;
let glowMat = null;
const clothMats = new Map();
let toriiMats = null;

/** Kayu, genteng, batu, dagangan: semua berwarna per verteks. */
export function festivalBodyMaterial() {
  if (!bodyMat) bodyMat = townMaterial('#ffffff', { vertexColors: true, roughness: 0.82, amp: 0.15, dirt: 0.28, scale: 2.4, grime: 0.12 });
  return bodyMat;
}

/** Perunggu lonceng (warna per verteks: perunggu gelap + patina hijau). */
export function festivalBronzeMaterial() {
  if (!bronzeMat) bronzeMat = townMaterial('#ffffff', { vertexColors: true, metalness: 0.5, roughness: 0.46, amp: 0.1, dirt: 0.3, scale: 3 });
  return bronzeMat;
}

/**
 * Kertas lentera dan bara: pendar = warna verteks × intensitas, jadi
 * rusuk bambu tampak gelap di kertas yang menyala.
 */
export function festivalGlowMaterial() {
  if (glowMat) return glowMat;
  glowMat = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.5, roughness: 0.75 });
  glowMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      'vec3 totalEmissiveRadiance = emissive;',
      'vec3 totalEmissiveRadiance = emissive * vColor.rgb;',
    );
  };
  glowMat.customProgramCacheKey = () => 'peta-fest-glow';
  return glowMat;
}

/** Kain bergoyang: 'noren' (atlas gambar) atau 'plain' (warna verteks). */
export function festivalClothMaterial(kind = 'plain') {
  let m = clothMats.get(kind);
  if (m) return m;
  const amp = kind === 'noren' ? 0.016 : 0.026;
  m = new THREE.MeshStandardMaterial({
    vertexColors: kind !== 'noren',
    map: kind === 'noren' ? signAtlas() : null,
    side: THREE.DoubleSide,
    roughness: 0.9,
  });
  m.defines = { TOWN_AMP: '0.0500', TOWN_DIRT: '0.0800', TOWN_SCALE: '3.0000', TOWN_GRIME: '0.0000' };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = WIND_TIME;
    shader.vertexShader = `uniform float uWindTime;\nattribute float hang;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      /* glsl */ `#include <begin_vertex>
	float clH = hang * hang;
	float clP = position.x * 5.3 + position.z * 2.9;
	float clG = 0.65 + 0.35 * sin( uWindTime * 0.31 + clP * 0.13 );
	transformed.z += ( sin( uWindTime * 1.8 + clP ) * 0.7 + sin( uWindTime * 3.3 + clP * 1.9 ) * 0.3 ) * ${amp.toFixed(4)} * clH * clG;
	transformed.x += sin( uWindTime * 1.2 + clP * 0.7 ) * ${(amp * 0.3).toFixed(4)} * clH;`,
    );
  };
  m.customProgramCacheKey = () => `peta-cloth-${kind}`;
  clothMats.set(kind, m);
  return m;
}

/** Material torii Peta (geometri kit/toriiKit, skala grup 0,28). */
export function petaToriiMaterials() {
  if (toriiMats) return toriiMats;
  toriiMats = {
    red: townMaterial('#ffffff', { vertexColors: true, roughness: 0.55, amp: 0.14, dirt: 0.35, scale: 5, grime: 0.15 }),
    black: townMaterial('#ffffff', { vertexColors: true, roughness: 0.6, amp: 0.1, dirt: 0.25, scale: 4 }),
    wood: townMaterial('#ffffff', { vertexColors: true, roughness: 0.85, amp: 0.22, dirt: 0.4, scale: 6 }),
    gold: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.35 }),
  };
  return toriiMats;
}

/** Nyala kertas lentera: redup di sore keemasan, penuh di malam hari. */
export function FestivalGlowClock({ golden = 0 }) {
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const night = 0.3 + 0.7 * (1 - golden);
    festivalGlowMaterial().emissiveIntensity = 1.05 * night * (0.94 + Math.sin(t * 7.3) * 0.035 + Math.sin(t * 12.7 + 1.3) * 0.025);
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Atlas gambar: noren dan papan nama (kanvas, tanpa huruf)            */
/* ------------------------------------------------------------------ */
const AT = 512;
// [x, y, w, h] piksel. Rasio sama dengan permukaannya (noren 0,94 × 0,19,
// papan 0,37 × 0,105), jadi lingkaran tetap bulat.
const NOREN_RECT = [
  [0, 0, 512, 104],
  [0, 128, 512, 104],
];
const KANBAN_RECT = [
  [0, 256, 256, 74],
  [256, 256, 256, 74],
];
const NOREN_BG = ['#2a3a66', '#8c2a25'];
let atlasTex = null;

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function weave(g, [x, y, w, h], seed) {
  const rng = makeRng(seed);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  for (let i = 0; i < 140; i++) {
    g.globalAlpha = 0.05 * (0.4 + rng());
    g.fillStyle = rng() < 0.5 ? '#000000' : '#ffffff';
    g.fillRect(x, y + rng() * h, w, 1);
  }
  for (let i = 0; i < 240; i++) {
    g.globalAlpha = 0.03 * (0.4 + rng());
    g.fillStyle = rng() < 0.5 ? '#000000' : '#ffffff';
    g.fillRect(x + rng() * w, y, 1, h);
  }
  g.restore();
}

/** Tusukan yakitori (pusat di titik asal, jari-jari s). */
function skewerIcon(g, s, { meat = '#8a3f1c', hi = '#b8642e', negi = '#86a24a', stick = '#d8c08e' } = {}) {
  g.save();
  g.rotate(-0.6);
  g.fillStyle = stick;
  g.fillRect(-s * 0.98, -s * 0.05, s * 1.96, s * 0.1);
  for (let i = 0; i < 4; i++) {
    const cx = -s * 0.55 + i * s * 0.36;
    g.fillStyle = i === 1 ? negi : meat;
    roundRect(g, cx - s * 0.15, -s * 0.21, s * 0.3, s * 0.42, s * 0.08);
    g.fill();
    if (i !== 1 && hi) {
      g.fillStyle = hi;
      roundRect(g, cx - s * 0.1, -s * 0.17, s * 0.13, s * 0.14, s * 0.04);
      g.fill();
    }
  }
  g.restore();
}

/** Tusukan dango tiga warna. */
function dangoIcon(g, s, cols = ['#9cc46a', '#fbf4e6', '#f2a2b6'], stick = '#c9a46a') {
  g.save();
  g.rotate(-0.6);
  g.fillStyle = stick;
  g.fillRect(-s * 0.98, -s * 0.045, s * 1.96, s * 0.09);
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(-s * 0.44 + i * s * 0.42, 0, s * 0.22, 0, Math.PI * 2);
    g.fillStyle = cols[i];
    g.fill();
    g.lineWidth = Math.max(1, s * 0.035);
    g.strokeStyle = 'rgba(60,40,30,0.35)';
    g.stroke();
  }
  g.restore();
}

function drawNoren(g, k) {
  const [x, y, w, h] = NOREN_RECT[k];
  g.fillStyle = NOREN_BG[k];
  g.fillRect(x, y, w, h);
  weave(g, NOREN_RECT[k], 11 + k);
  // Kantong tongkat di atas + jahitan.
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x, y, w, 11);
  g.fillStyle = 'rgba(255,248,232,0.55)';
  for (let i = 3; i < w; i += 9) g.fillRect(x + i, y + 12, 5, 1.5);
  // Ombak seigaiha di tepi bawah.
  g.save();
  g.beginPath();
  g.rect(x, y + h - 19, w, 19);
  g.clip();
  g.strokeStyle = 'rgba(255,248,232,0.5)';
  g.lineWidth = 1.4;
  for (let row = 0; row < 3; row++) {
    for (let i = -1; i < w / 16 + 1; i++) {
      const cx = x + i * 16 + (row % 2 ? 8 : 0);
      const cy = y + h + 3 - row * 6;
      for (let r = 3; r <= 9; r += 3) {
        g.beginPath();
        g.arc(cx, cy, r, Math.PI, Math.PI * 2);
        g.stroke();
      }
    }
  }
  g.restore();
  // Lambang besar di tengah (melintasi belahan noren) + dua lambang kecil.
  const cx = x + w / 2;
  const cy = y + h * 0.48;
  g.save();
  g.translate(cx, cy);
  g.beginPath();
  g.arc(0, 0, 33, 0, Math.PI * 2);
  g.fillStyle = '#f5ecd8';
  g.fill();
  g.lineWidth = 2.5;
  g.strokeStyle = 'rgba(0,0,0,0.18)';
  g.stroke();
  if (k === 0) skewerIcon(g, 27);
  else dangoIcon(g, 27);
  g.restore();
  for (const sx of [-1, 1]) {
    g.save();
    g.translate(cx + sx * w * 0.38, cy);
    g.strokeStyle = 'rgba(245,236,216,0.85)';
    g.fillStyle = 'rgba(245,236,216,0.85)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0, 0, 13, 0, Math.PI * 2);
    g.stroke();
    // Bunga aprikot lima kelopak (lambang kota).
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      g.beginPath();
      g.arc(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 3.4, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
}

function drawKanban(g, k) {
  const [x, y, w, h] = KANBAN_RECT[k];
  g.fillStyle = '#b88a54';
  g.fillRect(x, y, w, h);
  const rng = makeRng(31 + k);
  for (let i = 0; i < 22; i++) {
    g.strokeStyle = `rgba(90,58,30,${(0.12 + rng() * 0.18).toFixed(3)})`;
    g.lineWidth = 1 + rng() * 1.4;
    const yy = y + rng() * h;
    g.beginPath();
    g.moveTo(x, yy);
    g.bezierCurveTo(x + w * 0.3, yy + (rng() - 0.5) * 6, x + w * 0.7, yy + (rng() - 0.5) * 6, x + w, yy + (rng() - 0.5) * 5);
    g.stroke();
  }
  g.strokeStyle = '#4a2e1a';
  g.lineWidth = 6;
  g.strokeRect(x + 3, y + 3, w - 6, h - 6);
  g.save();
  g.translate(x + w * 0.42, y + h / 2);
  if (k === 0) skewerIcon(g, 25, { meat: '#3a2216', hi: null, negi: '#3a2216', stick: '#3a2216' });
  else dangoIcon(g, 25, ['#6f9a48', '#f6efe0', '#e58aa0'], '#3a2216');
  g.restore();
  g.beginPath();
  g.arc(x + w * 0.8, y + h / 2, 11, 0, Math.PI * 2);
  g.fillStyle = '#b8352a';
  g.fill();
  g.beginPath();
  g.arc(x + w * 0.8, y + h / 2, 5, 0, Math.PI * 2);
  g.fillStyle = '#b88a54';
  g.fill();
}

function signAtlas() {
  if (atlasTex) return atlasTex;
  const c = document.createElement('canvas');
  c.width = AT;
  c.height = AT;
  const g = c.getContext('2d');
  g.fillStyle = '#6b4a2e';
  g.fillRect(0, 0, AT, AT);
  drawNoren(g, 0);
  drawNoren(g, 1);
  drawKanban(g, 0);
  drawKanban(g, 1);
  atlasTex = new THREE.CanvasTexture(c);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = 4;
  atlasTex.needsUpdate = true;
  return atlasTex;
}

/** UV (flipY bawaan kanvas) untuk persegi piksel [x, y, w, h]. */
const rectUV = ([x, y, w, h]) => [x / AT, (x + w) / AT, 1 - y / AT, 1 - (y + h) / AT];

/** Panel kain/papan menghadap +z, grid nu × nv, dengan uv dan hang. */
function clothPanel(out, { x0, x1, yTop, yBot, z, uv, nu = 6, nv = 5, bulge = 0.006, sway = true }) {
  const base = out.pos.length / 3;
  const [u0, u1, v0, v1] = uv;
  for (let j = 0; j <= nv; j++) {
    const t = j / nv;
    for (let i = 0; i <= nu; i++) {
      const s = i / nu;
      out.pos.push(x0 + (x1 - x0) * s, yTop + (yBot - yTop) * t, z + bulge * Math.sin(s * Math.PI) * t);
      out.nor.push(0, 0, 1);
      out.uv.push(u0 + (u1 - u0) * s, v0 + (v1 - v0) * t);
      out.hang.push(sway ? t : 0);
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i;
      const c = a + nu + 1;
      out.idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
}

function clothGeometry(out) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(out.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
  g.setAttribute('hang', new THREE.Float32BufferAttribute(out.hang, 1));
  g.setIndex(out.idx);
  return g;
}

/* ------------------------------------------------------------------ */
/* Lentera kertas (chōchin)                                            */
/* ------------------------------------------------------------------ */
/**
 * Lentera tergantung: badan kertas berusuk (glow), tutup hitam dan tali
 * (body). Titik gantung `top`; badan setinggi h di bawahnya.
 */
export function chochin(body, glow, top, { h = 0.12, r = 0.056, cord = 0.04, paper = '#c8402f', band = null } = {}) {
  const [x, y, z] = top;
  const cy = y - cord - h / 2;
  const prof = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    prof.push(new THREE.Vector2(r * 0.55 + Math.sin(t * Math.PI) * r * 0.45, -h / 2 + t * h));
  }
  const g = new THREE.LatheGeometry(prof, 16);
  paintBy(g, (px, py) => {
    const rib = Math.pow(Math.abs(Math.cos((py / h + 0.5) * Math.PI * 9)), 12);
    _c.set(band && Math.abs(py) < h * 0.13 ? band : paper);
    return _c.multiplyScalar(1 - rib * 0.55);
  });
  glow.push(place(g, { p: [x, cy, z] }));
  for (const sy of [-1, 1]) {
    body.push(paint(place(new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.012, 12), { p: [x, cy + sy * (h / 2 + 0.004), z] }), '#1c1612'));
  }
  body.push(rod([x, y, z], [x, cy + h / 2, z], 0.0028, 0.0028, '#1c1612', 4));
}

/* ------------------------------------------------------------------ */
/* Yatai                                                               */
/* ------------------------------------------------------------------ */
function wheel(out, x, y, z, r, seed) {
  const rim = new THREE.TorusGeometry(r, 0.013, 6, 22);
  paintBy(rim, (px, py) => mixHex(WOOD.dark, WOOD.mid, 0.5 + 0.5 * Math.sin(Math.atan2(py, px) * 9 + seed)));
  out.push(place(rim, { p: [x, y, z], r: [0, Math.PI / 2, 0] }));
  out.push(paint(place(new THREE.TorusGeometry(r + 0.011, 0.0055, 4, 26), { p: [x, y, z], r: [0, Math.PI / 2, 0] }), '#2c2622'));
  for (let k = 0; k < 6; k++) {
    out.push(box(0.011, r * 2 - 0.02, 0.013, k % 2 ? WOOD.mid : WOOD.dark, [x, y, z], [(k * Math.PI) / 6, 0, 0], 0.003));
  }
  out.push(paint(place(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10), { p: [x, y, z], r: [0, 0, Math.PI / 2] }), WOOD.dark));
}

/** Topeng kecil (menghadap +z) di titik p. */
function maskGeometry(kind, p) {
  const parts = [];
  if (kind === 0) {
    // Kitsune: wajah putih, moncong, telinga, mata dan pipi merah.
    const face = new THREE.SphereGeometry(0.038, 14, 10);
    place(face, { s: [1, 1.12, 0.55] });
    paintBy(face, (x, y, z) => {
      const eye = Math.abs(Math.abs(x) - 0.015) < 0.008 && Math.abs(y - 0.008 - Math.abs(x) * 0.25) < 0.0045 && z > 0;
      const cheek = Math.abs(Math.abs(x) - 0.022) < 0.006 && Math.abs(y + 0.012) < 0.008 && z > 0;
      return _c.set(eye || cheek ? '#c83828' : '#f4ece0');
    });
    parts.push(face);
    parts.push(paint(place(new THREE.ConeGeometry(0.016, 0.04, 8), { p: [0, -0.01, 0.03], r: [Math.PI / 2, 0, 0] }), '#f1e8da'));
    parts.push(ball(0.006, '#2a1c16', [0, -0.012, 0.05], 6));
    for (const sx of [-1, 1]) {
      parts.push(paint(place(new THREE.ConeGeometry(0.012, 0.032, 6), { p: [sx * 0.022, 0.044, 0], r: [0, 0, -sx * 0.3] }), '#f4ece0'));
      parts.push(paint(place(new THREE.ConeGeometry(0.006, 0.02, 5), { p: [sx * 0.022, 0.043, 0.005], r: [0, 0, -sx * 0.3] }), '#c83828'));
    }
  } else {
    // Oni: wajah merah, tanduk emas, alis gelap, taring putih.
    const face = new THREE.SphereGeometry(0.04, 14, 10);
    place(face, { s: [1, 1.08, 0.55] });
    paintBy(face, (x, y, z) => {
      const brow = Math.abs(y - 0.016 + Math.abs(x) * 0.35) < 0.004 && Math.abs(x) > 0.006 && Math.abs(x) < 0.03 && z > 0;
      const eye = Math.abs(Math.abs(x) - 0.016) < 0.006 && Math.abs(y - 0.004) < 0.004 && z > 0;
      return _c.set(brow ? '#2a1612' : eye ? '#f2d27a' : '#b8352a');
    });
    parts.push(face);
    for (const sx of [-1, 1]) {
      parts.push(paint(place(new THREE.ConeGeometry(0.008, 0.032, 6), { p: [sx * 0.02, 0.044, 0], r: [0, 0, -sx * 0.35] }), '#e3c06a'));
      parts.push(paint(place(new THREE.ConeGeometry(0.004, 0.012, 4), { p: [sx * 0.012, -0.027, 0.018], r: [Math.PI, 0, 0] }), '#f6f1e6'));
    }
  }
  parts.push(rod([0, 0.04, -0.006], [0, 0.1, -0.006], 0.0022, 0.0022, '#1c1612', 4));
  const g = merge(parts, KEEP);
  return place(g, { p });
}

/**
 * Yatai (gerobak makanan). Depan (+z) = sisi pembeli, penjual di
 * belakang. Tapak ±0,55 × ±0,3 (gagang tarik sampai z −0,48).
 */
export function yataiGeometry(kind = 0) {
  const rng = makeRng(410 + kind * 31);
  const body = [];
  const glow = [];
  const cl = { pos: [], nor: [], uv: [], hang: [], idx: [] };

  // Badan gerobak: inti gelap, papan tegak di depan dan samping, dua lis.
  body.push(box(0.97, 0.29, 0.35, '#3a2414', [0, 0.225, 0]));
  for (let i = 0; i < 9; i++) {
    body.push(plank(0.104, 0.29, 0.014, i % 2 ? WOOD.mid : '#6b4527', WOOD.light, 20 + i + kind * 9, [-0.44 + i * 0.11, 0.225, 0.183]));
  }
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) body.push(plank(0.014, 0.29, 0.116, WOOD.mid, WOOD.light, 40 + i * 3 + sx, [sx * 0.492, 0.225, -0.118 + i * 0.118]));
  }
  for (const y of [0.088, 0.362]) body.push(plank(1.02, 0.028, 0.022, WOOD.dark, WOOD.mid, 60 + y * 10, [0, y, 0.196]));
  // Kaki pendek di empat sudut, meja saji menjorok ke depan.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.push(box(0.03, 0.08, 0.03, WOOD.dark, [sx * 0.43, 0.04, sz * 0.15]));
  body.push(plank(1.1, 0.026, 0.5, WOOD.light, WOOD.pale, 62 + kind, [0, 0.393, 0.04]));
  // Roda dan as.
  for (const sx of [-1, 1]) wheel(body, sx * 0.53, 0.152, -0.03, 0.142, sx + kind);
  body.push(rod([-0.55, 0.152, -0.03], [0.55, 0.152, -0.03], 0.011, 0.011, '#2c2622', 6));
  // Gagang tarik di belakang + palang.
  for (const sx of [-1, 1]) body.push(woodRod([sx * 0.4, 0.33, -0.17], [sx * 0.4, 0.28, -0.47], 0.014, 0.012, WOOD.mid, WOOD.light, 70 + sx));
  body.push(woodRod([-0.41, 0.282, -0.455], [0.41, 0.282, -0.455], 0.012, 0.012, WOOD.dark, WOOD.mid, 73));

  // Rangka atap: empat tiang, balok tepi, tongkat noren.
  const yBeam = 0.962;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) body.push(plank(0.032, yBeam - 0.406, 0.032, WOOD.mid, WOOD.light, 80 + sx + sz * 2, [sx * 0.47, (0.406 + yBeam) / 2, sz * 0.155]));
  }
  for (const sz of [-1, 1]) body.push(plank(1.0, 0.034, 0.038, WOOD.dark, WOOD.mid, 84 + sz, [0, yBeam, sz * 0.155]));
  for (const sx of [-1, 1]) body.push(plank(0.038, 0.034, 0.35, WOOD.dark, WOOD.mid, 86 + sx, [sx * 0.47, yBeam, 0]));
  body.push(rod([-0.5, 0.94, 0.2], [0.5, 0.94, 0.2], 0.007, 0.007, '#2a1f18', 6));
  for (const sx of [-1, 1]) body.push(box(0.02, 0.02, 0.05, WOOD.dark, [sx * 0.47, 0.94, 0.18]));

  // Atap sirap pelana (bubungan sepanjang x).
  const pitch = 0.46;
  const yr = 1.085;
  const len = 0.31 / Math.cos(pitch);
  for (const sz of [-1, 1]) {
    const g = tileSlope({ len, x0: -0.6, x1: 0.6, courses: 5, step: 0.009, thick: 0.02, tones: SHINGLE, moss: 0.06, under: WOOD.dark, seed: 90 + kind * 5 + (sz > 0 ? 1 : 2) });
    body.push(orientSlope(g, pitch, sz > 0 ? 0 : Math.PI, [0, yr, 0]));
    for (const sx of [-1, 1]) {
      const mid = [sx * 0.607, yr - (len / 2) * Math.sin(pitch) - 0.012, sz * (len / 2) * Math.cos(pitch)];
      body.push(plank(0.014, 0.032, len + 0.02, WOOD.dark, WOOD.mid, 95 + sx + sz * 3, mid, [sz * pitch, 0, 0]));
    }
  }
  body.push(ridgeRoll([-0.615, yr + 0.003, 0], [0.615, yr + 0.003, 0], 0.02, ['#4a3222', '#5d412b'], 7 + kind));

  // Papan nama di bubungan: bingkai kayu + muka bergambar (atlas).
  body.push(box(0.4, 0.13, 0.02, '#4a2e1a', [0, yr + 0.115, 0]));
  for (const sx of [-1, 1]) body.push(box(0.02, 0.07, 0.02, WOOD.dark, [sx * 0.15, yr + 0.03, 0]));
  clothPanel(cl, { x0: -0.185, x1: 0.185, yTop: yr + 0.1675, yBot: yr + 0.0625, z: 0.0125, uv: rectUV(KANBAN_RECT[kind]), nu: 1, nv: 1, bulge: 0, sway: false });

  // Noren: empat helai dengan belahan, tergantung dari tongkat.
  const nW = 0.94;
  const gap = 0.012;
  const pw = (nW - gap * 3) / 4;
  const [u0, u1, v0, v1] = rectUV(NOREN_RECT[kind]);
  for (let i = 0; i < 4; i++) {
    const x0 = -nW / 2 + i * (pw + gap);
    const x1 = x0 + pw;
    const a = (x0 + nW / 2) / nW;
    const b = (x1 + nW / 2) / nW;
    clothPanel(cl, { x0, x1, yTop: 0.947, yBot: 0.757, z: 0.207, uv: [u0 + (u1 - u0) * a, u0 + (u1 - u0) * b, v0, v1] });
  }

  // Dua chōchin di sudut depan atap.
  const paper = kind === 0 ? '#c8402f' : '#f3e6c8';
  const band = kind === 0 ? null : '#c8402f';
  for (const sx of [-1, 1]) chochin(body, glow, [sx * 0.575, 0.95, 0.25], { paper, band });

  // Dagangan.
  const top = 0.406;
  let smoke;
  if (kind === 0) {
    // Panggangan arang: kotak tanah liat, bara menyala, kisi, delapan tusukan.
    body.push(box(0.44, 0.066, 0.12, '#4a3f38', [0, top + 0.033, -0.06], [0, 0, 0], 0.008));
    glow.push(paint(place(new THREE.BoxGeometry(0.4, 0.006, 0.085), { p: [0, top + 0.064, -0.06] }), '#ff7a2a'));
    for (const z of [-0.09, -0.06, -0.03]) body.push(rod([-0.2, top + 0.07, z], [0.2, top + 0.07, z], 0.0025, 0.0025, '#2a2420', 4));
    for (let i = 0; i < 8; i++) {
      const x = -0.175 + i * 0.05;
      body.push(rod([x, top + 0.076, -0.135], [x, top + 0.076, 0.03], 0.0025, 0.0025, '#d9c39a', 4));
      for (let j = 0; j < 4; j++) {
        const negi = j === 1 || (j === 2 && i % 3 === 0);
        body.push(box(0.02, 0.016, 0.02, negi ? '#86a24a' : j % 2 ? '#9a5426' : '#7a3a18', [x, top + 0.076, -0.105 + j * 0.03], [0, rng() * 0.4, 0], 0.005));
      }
    }
    // Piring tusukan matang, pot saus dengan kuas, tumpukan piring.
    for (const sx of [-1, 1]) {
      body.push(paint(place(new THREE.CylinderGeometry(0.045, 0.04, 0.008, 14), { p: [sx * 0.27, top + 0.004, 0.17] }), '#efe8da'));
      for (let k = 0; k < 3; k++) {
        const z0 = 0.13 + k * 0.025;
        body.push(rod([sx * 0.27 - 0.05, top + 0.014, z0], [sx * 0.27 + 0.05, top + 0.014, z0 + 0.01], 0.002, 0.002, '#d9c39a', 4));
        for (let j = 0; j < 3; j++) body.push(box(0.018, 0.014, 0.016, j === 1 ? '#86a24a' : '#8a4420', [sx * 0.27 - 0.025 + j * 0.025, top + 0.016, z0 + j * 0.003], [0, 0, 0], 0.004));
      }
    }
    body.push(paint(place(new THREE.CylinderGeometry(0.028, 0.026, 0.05, 12), { p: [0.34, top + 0.025, -0.07] }), '#2a1c14'));
    body.push(rod([0.34, top + 0.04, -0.07], [0.37, top + 0.1, -0.06], 0.003, 0.002, '#c9a46a', 4));
    for (let k = 0; k < 4; k++) body.push(paint(place(new THREE.CylinderGeometry(0.035, 0.03, 0.006, 12), { p: [-0.34, top + 0.004 + k * 0.007, -0.06] }), '#e9e2d4'));
    smoke = [0, top + 0.09, -0.06];
  } else {
    // Nampan dango, anglo dengan ketel, cangkir merah, kotak bungkus.
    body.push(box(0.36, 0.014, 0.13, '#3a1c18', [-0.06, top + 0.007, 0.12], [0, 0, 0], 0.004));
    body.push(box(0.37, 0.006, 0.14, '#9a2a22', [-0.06, top + 0.002, 0.12], [0, 0, 0], 0.002));
    const cols = ['#9cc46a', '#fbf4e6', '#f2a2b6'];
    for (let i = 0; i < 9; i++) {
      const x = -0.2 + (i % 5) * 0.07;
      const z = i < 5 ? 0.09 : 0.15;
      body.push(rod([x - 0.03, top + 0.026, z + 0.012], [x + 0.06, top + 0.026, z - 0.01], 0.0022, 0.0022, '#d9c39a', 4));
      for (let j = 0; j < 3; j++) body.push(ball(0.0115, cols[j], [x - 0.012 + j * 0.022, top + 0.027, z + 0.006 - j * 0.0055], 8));
    }
    body.push(box(0.1, 0.05, 0.1, '#5a4a40', [0.33, top + 0.025, -0.07], [0, 0, 0], 0.008));
    glow.push(paint(place(new THREE.BoxGeometry(0.07, 0.005, 0.07), { p: [0.33, top + 0.051, -0.07] }), '#ff7a2a'));
    const kettle = new THREE.SphereGeometry(0.042, 14, 10);
    body.push(paint(place(kettle, { p: [0.33, top + 0.083, -0.07], s: [1, 0.78, 1] }), '#2e2a28'));
    body.push(paint(place(new THREE.CylinderGeometry(0.006, 0.009, 0.045, 6), { p: [0.37, top + 0.095, -0.05], r: [0.6, 0, -0.9] }), '#2e2a28'));
    body.push(paint(place(new THREE.TorusGeometry(0.03, 0.003, 4, 14, Math.PI), { p: [0.33, top + 0.11, -0.07] }), '#2a2420'));
    body.push(ball(0.008, '#2a2420', [0.33, top + 0.118, -0.07], 6));
    for (let k = 0; k < 3; k++) {
      for (let s = 0; s <= k; s++) body.push(paint(place(new THREE.CylinderGeometry(0.014, 0.011, 0.024, 10), { p: [-0.36 + s * 0.03, top + 0.012, -0.08 + k * 0.03] }), '#c8402f'));
    }
    for (let k = 0; k < 2; k++) {
      body.push(box(0.07, 0.035, 0.05, '#e8d8b0', [0.3, top + 0.0175 + k * 0.036, 0.15], [0, k * 0.2, 0], 0.004));
      body.push(box(0.072, 0.004, 0.012, '#c8402f', [0.3, top + 0.0175 + k * 0.036, 0.15], [0, k * 0.2, 0], 0.001));
    }
    smoke = [0.37, top + 0.12, -0.04];
  }

  return {
    body: merge(body, KEEP),
    glow: merge(glow, KEEP),
    cloth: clothGeometry(cl),
    mask: maskGeometry(kind, [0.47, 0.66, 0.195]),
    smoke,
  };
}

/* ------------------------------------------------------------------ */
/* Kios pasar                                                          */
/* ------------------------------------------------------------------ */
const STALL_FILLS = [
  ['oranges', 'apples', 'greens'],
  ['apples', 'greens', 'oranges'],
  ['greens', 'oranges', 'apples'],
];
const CANVAS = '#efe3c8';

/**
 * Kios pasar, depan +z. Tiang di (±0,42, ±0,3) seperti versi lama;
 * tenda miring ke depan dengan jumbai bergelombang.
 */
export function stallGeometry(i = 0, color = '#a83838') {
  const rng = makeRng(520 + i * 17);
  const body = [];
  const glow = [];
  const PX = 0.42;
  const PZ = 0.3;
  const yF = 0.92;
  const yB = 1.04;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const h = sz > 0 ? yF : yB;
      body.push(plank(0.034, h, 0.034, WOOD.mid, WOOD.light, 10 + sx + sz * 2 + i * 5, [sx * PX, h / 2, sz * PZ]));
    }
  }
  body.push(plank(0.9, 0.032, 0.036, WOOD.dark, WOOD.mid, 20 + i, [0, yF - 0.012, PZ]));
  body.push(plank(0.9, 0.032, 0.036, WOOD.dark, WOOD.mid, 21 + i, [0, yB - 0.012, -PZ]));
  const slope = Math.atan2(yB - yF, 2 * PZ);
  for (const sx of [-1, 1]) body.push(plank(0.036, 0.032, 2 * PZ + 0.06, WOOD.dark, WOOD.mid, 22 + sx, [sx * PX, (yF + yB) / 2 - 0.012, 0], [slope, 0, 0]));

  // Tenda kanvas bergaris + jumbai kerang di depan.
  const T = new Tris();
  const stripes = 10;
  const stripeColor = (u, shade) => {
    _c.set(Math.floor(u * stripes) % 2 ? CANVAS : color);
    return _c.multiplyScalar(shade);
  };
  const aw = { x0: -0.5, x1: 0.5, zB: -0.36, zF: 0.39, yB: yB + 0.025, yF: yF - 0.005 };
  clothSurface(
    T,
    40,
    10,
    (u, v) => {
      const x = aw.x0 + (aw.x1 - aw.x0) * u;
      const z = aw.zB + (aw.zF - aw.zB) * v;
      const sag = 0.018 * Math.sin(Math.PI * v) * (0.6 + 0.4 * Math.sin(Math.PI * u));
      return [x, aw.yB + (aw.yF - aw.yB) * v - sag, z];
    },
    (u, v) => stripeColor(u, 0.92 + 0.08 * v),
    [0, 1, 0],
    0.005,
  );
  const scallops = 7;
  const depth = (u) => {
    const f = (u * scallops) % 1;
    return 0.035 + 0.035 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2));
  };
  clothSurface(
    T,
    70,
    5,
    (u, v) => [aw.x0 + (aw.x1 - aw.x0) * u, aw.yF - v * depth(u), aw.zF + 0.004 + 0.004 * Math.sin(u * 60)],
    (u) => stripeColor(u, 0.86),
    [0, 0, 1],
    0.004,
  );
  body.push(T.geometry());

  // Meja: papan atas, papan muka, papan samping.
  body.push(plank(0.84, 0.024, 0.2, WOOD.light, WOOD.pale, 30 + i, [0, 0.41, 0.215]));
  body.push(plank(0.84, 0.17, 0.014, WOOD.mid, WOOD.light, 31 + i, [0, 0.31, 0.31]));
  for (const sx of [-1, 1]) body.push(plank(0.014, 0.17, 0.19, WOOD.mid, WOOD.light, 32 + sx, [sx * 0.41, 0.31, 0.215]));
  // Tiga peti buah di meja, dimiringkan ke pembeli.
  STALL_FILLS[i % 3].forEach((fill, k) => {
    const g = crateGeometry('natural', 0.16, fill).clone();
    body.push(place(g, { p: [-0.27 + k * 0.27, 0.43, 0.22], r: [0.22, (rng() - 0.5) * 0.2, 0] }));
  });
  // Rak belakang: papan, siku, botol dan guci.
  body.push(plank(0.8, 0.02, 0.11, WOOD.mid, WOOD.light, 40 + i, [0, 0.6, -0.245]));
  for (const sx of [-1, 1]) body.push(box(0.02, 0.06, 0.08, WOOD.dark, [sx * 0.36, 0.57, -0.255]));
  for (let k = 0; k < 6; k++) {
    const x = -0.33 + k * 0.13;
    if (k % 3 === 2) {
      body.push(paint(place(new THREE.CylinderGeometry(0.024, 0.028, 0.05, 10), { p: [x, 0.635, -0.245] }), '#c79a5c'));
      body.push(paint(place(new THREE.CylinderGeometry(0.014, 0.018, 0.012, 10), { p: [x, 0.666, -0.245] }), '#8a5a2a'));
    } else {
      const glass = ['#3b2a18', '#2f3b2a', '#5a4a2a'][(k + i) % 3];
      body.push(paint(place(new THREE.CylinderGeometry(0.017, 0.019, 0.07, 10), { p: [x, 0.645, -0.245] }), glass));
      body.push(paint(place(new THREE.CylinderGeometry(0.006, 0.009, 0.03, 8), { p: [x, 0.695, -0.245] }), glass));
      body.push(paint(place(new THREE.CylinderGeometry(0.0065, 0.0065, 0.008, 8), { p: [x, 0.712, -0.245] }), '#c9a46a'));
    }
  }
  // Peti cadangan di belakang (sisi penjual).
  body.push(place(crateGeometry('aged', 0.18).clone(), { p: [-0.2, 0, -0.14], r: [0, 0.15, 0] }));
  body.push(place(crateGeometry('aged', 0.15).clone(), { p: [-0.21, 0.19, -0.14], r: [0, -0.2, 0] }));
  // Dagangan gantung di balok depan: kesemek kering / bawang putih.
  for (const [x, hex, n] of [
    [-0.3, '#d9772e', 5],
    [0.16, '#efe6d2', 4],
  ]) {
    body.push(rod([x, yF - 0.03, PZ], [x, yF - 0.06 - n * 0.032, PZ], 0.002, 0.002, ROPE, 4));
    for (let k = 0; k < n; k++) body.push(ball(0.016, hex, [x + (k % 2 ? 0.008 : -0.008), yF - 0.07 - k * 0.032, PZ], 8));
  }
  chochin(body, glow, [0.42, yF - 0.02, 0.33], { h: 0.09, r: 0.042, cord: 0.03, paper: '#f0dcb0', band: '#c8402f' });
  return { body: merge(body, KEEP), glow: merge(glow, KEEP) };
}

/* ------------------------------------------------------------------ */
/* Kohaku-maku                                                         */
/* ------------------------------------------------------------------ */
/**
 * Tirai merah-putih selebar W di tali melengkung antara dua bambu,
 * menghadap +z. Lipatan tiap satu garis, bawah sedikit tidak rata.
 */
export function kohakuGeometry(W = 1.0) {
  const T = new Tris();
  const stripes = 11;
  const ropeY = (u) => 0.85 - 0.03 * (1 - (2 * u - 1) ** 2);
  const xAt = (u) => -W / 2 + 0.03 + u * (W - 0.06);
  const yBot = 0.07;
  clothSurface(
    T,
    stripes * 6,
    12,
    (u, v) => {
      const yt = ropeY(u) - 0.012;
      const yb = yBot + 0.01 * Math.sin(u * 23);
      return [xAt(u), yt + (yb - yt) * v, 0.012 * Math.sin(u * Math.PI * 2 * stripes) * (0.45 + 0.55 * v)];
    },
    (u, v) => {
      _c.set(v < 0.04 ? '#efe6d6' : Math.floor(u * stripes) % 2 ? '#f4ece0' : '#c23a2e');
      // Kotor sedikit dekat tanah.
      return _c.multiplyScalar(1 - 0.12 * Math.max(0, v - 0.75) * 4);
    },
    [0, 0, 1],
    0.004,
  );
  const cloth = T.geometry();
  const P = cloth.attributes.position;
  const hang = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const u = clamp((P.getX(i) + W / 2 - 0.03) / (W - 0.06), 0, 1);
    const yt = ropeY(u) - 0.012;
    hang[i] = clamp((yt - P.getY(i)) / (yt - yBot), 0, 1);
  }
  cloth.setAttribute('hang', new THREE.BufferAttribute(hang, 1));

  const body = [];
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2);
    body.push(rod([x, -0.02, 0], [x, 0.96, 0], 0.017, 0.015, '#8a9a52', 10));
    for (let k = 1; k <= 4; k++) body.push(paint(place(new THREE.CylinderGeometry(0.019, 0.019, 0.01, 10), { p: [x, k * 0.2, 0] }), '#6c7a3e'));
    body.push(paint(place(new THREE.TorusGeometry(0.019, 0.005, 4, 10), { p: [x, 0.85, 0], r: [Math.PI / 2, 0, 0] }), ROPE));
  }
  const pts = [];
  for (let k = 0; k <= 8; k++) {
    const u = k / 8;
    pts.push([-W / 2 + u * W, ropeY(u) + 0.002, 0]);
  }
  body.push(ropeTube(pts, 0.0045));
  return { body: merge(body, KEEP), cloth };
}

/* ------------------------------------------------------------------ */
/* Shōrō (menara lonceng)                                              */
/* ------------------------------------------------------------------ */
const BRONZE = '#4b3a28';
const BRONZE_HI = '#6e5638';
const PATINA = '#5c8a72';

function bronzePaint(g, seed, base = BRONZE, hi = BRONZE_HI) {
  return paintBy(g, (x, y, z) => {
    const ang = Math.atan2(z, x);
    const n = 0.5 + 0.5 * Math.sin(ang * 7 + seed + Math.sin(y * 40) * 0.5);
    _c.copy(mixHex(base, hi, n * 0.7));
    const streak = 0.5 + 0.5 * Math.sin(ang * 13 + seed * 2.1 + Math.sin(y * 25 + ang * 3) * 0.8);
    const patina = Math.max(0, streak - 0.62) * 1.6 * (0.6 + 0.4 * Math.sin(y * 18 + seed));
    return _c.lerp(_c2.set(PATINA), Math.min(0.65, patina));
  });
}

/**
 * Lonceng bonshō, titik gantung di asal (y = 0), badan sampai bibir di
 * y −0,47. Jari-jari bibir 0,17.
 */
function bellGeometry() {
  const parts = [];
  const outer = [
    [0.0, -0.05],
    [0.07, -0.052],
    [0.115, -0.064],
    [0.138, -0.085],
    [0.147, -0.12],
    [0.151, -0.2],
    [0.155, -0.3],
    [0.159, -0.4],
    [0.165, -0.445],
    [0.171, -0.462],
    [0.167, -0.47],
  ];
  const inner = [
    [0.152, -0.47],
    [0.147, -0.44],
    [0.141, -0.3],
    [0.135, -0.16],
    [0.11, -0.092],
    [0.06, -0.072],
    [0.0, -0.068],
  ];
  const lathe = new THREE.LatheGeometry([...outer, ...inner].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  parts.push(bronzePaint(lathe, 1));
  const rAt = (y) => {
    for (let i = 1; i < outer.length; i++) {
      if (y >= outer[i][1]) {
        const [r0, y0] = outer[i - 1];
        const [r1, y1] = outer[i];
        return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
      }
    }
    return 0.167;
  };
  // Pita mendatar (koma-no-tsume, pita bawah ganda, pita tengah, pita atas).
  for (const [y, tube] of [
    [-0.44, 0.006],
    [-0.37, 0.005],
    [-0.356, 0.004],
    [-0.25, 0.005],
    [-0.178, 0.004],
    [-0.106, 0.005],
  ]) {
    const t = new THREE.TorusGeometry(rAt(y) + 0.001, tube, 5, 40);
    parts.push(bronzePaint(place(t, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }), 3 + y * 10, BRONZE_HI, '#86704a'));
  }
  // Pita tegak di empat diagonal.
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const r = rAt(-0.24) + 0.002;
    const g = roundedBox(0.011, 0.25, 0.008, 0.002);
    parts.push(bronzePaint(place(g, { p: [Math.cos(a) * r, -0.233, Math.sin(a) * r], r: [0, Math.PI / 2 - a, 0] }), 5 + k, BRONZE_HI, '#86704a'));
  }
  // Tonjolan chi: tiap panel atas 3 baris × 4 kolom.
  for (let k = 0; k < 4; k++) {
    const ac = (k * Math.PI) / 2;
    for (let row = 0; row < 3; row++) {
      const y = -0.122 - row * 0.018;
      const r = rAt(y) + 0.002;
      for (let col = 0; col < 4; col++) {
        const a = ac + (col - 1.5) * 0.2;
        parts.push(bronzePaint(place(new THREE.SphereGeometry(0.0068, 6, 4), { p: [Math.cos(a) * r, y, Math.sin(a) * r] }), 9 + col, BRONZE_HI, '#8a744c'));
      }
    }
  }
  // Tempat pukul (tsuki-za) depan dan belakang, mengilap karena dipukul.
  for (const sz of [-1, 1]) {
    const r = rAt(-0.31) + 0.003;
    parts.push(paint(place(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16), { p: [0, -0.31, sz * r], r: [Math.PI / 2, 0, 0] }), '#9a7a4c'));
    parts.push(paint(place(new THREE.TorusGeometry(0.027, 0.004, 4, 18), { p: [0, -0.31, sz * (r + 0.002)] }), '#7a6040'));
  }
  // Ryūzu: cincin gantung tegak + dua kepala naga kecil.
  parts.push(bronzePaint(place(new THREE.TorusGeometry(0.025, 0.0095, 6, 18), { p: [0, -0.024, 0] }), 13, BRONZE_HI, '#7a6444'));
  for (const sx of [-1, 1]) parts.push(bronzePaint(place(blobGeometry(0.017, 20 + sx, { detail: 1, amount: 0.25, squash: 0.8 }), { p: [sx * 0.022, -0.052, 0] }), 15));
  return merge(parts, KEEP);
}

/** Kayu pemukul: titik putar di asal (bawah balok depan), menggantung 0,34. */
function strikerGeometry() {
  const parts = [];
  const log = taperedTube([new THREE.Vector3(0, -0.34, -0.1), new THREE.Vector3(0, -0.343, 0.07), new THREE.Vector3(0, -0.34, 0.24)], 0.026, 0.024, {
    segments: 8,
    radial: 10,
    lump: 0.004,
  });
  paintBy(log, (x, y, z) => mixHex('#6b5034', '#8a6a46', 0.5 + 0.5 * Math.sin(Math.atan2(y + 0.34, x) * 6 + z * 20)));
  parts.push(log);
  for (const sz of [-1, 1]) {
    const g = new THREE.SphereGeometry(0.025, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    parts.push(paint(place(g, { p: [0, -0.34, sz > 0 ? 0.24 : -0.1], r: [sz * (Math.PI / 2), 0, 0] }), '#a08058'));
  }
  // Pita besi di ujung pemukul.
  parts.push(paint(place(new THREE.TorusGeometry(0.0255, 0.003, 4, 14), { p: [0, -0.34, -0.08] }), '#2c2622'));
  parts.push(rod([0, 0, -0.025], [0, -0.32, -0.05], 0.0035, 0.0035, ROPE, 5));
  parts.push(rod([0, 0, 0.025], [0, -0.32, 0.18], 0.0035, 0.0035, ROPE, 5));
  // Tali tarik dengan rumbai merah.
  parts.push(rod([0, -0.36, 0.23], [0, -0.7, 0.26], 0.004, 0.004, '#e8dcc0', 5));
  parts.push(paint(place(new THREE.ConeGeometry(0.014, 0.05, 8), { p: [0, -0.725, 0.262] }), '#c8402f'));
  parts.push(ball(0.008, '#c8402f', [0, -0.698, 0.261], 6));
  return merge(parts, KEEP);
}

/**
 * Shōrō, depan +z. Alas batu ±0,47, tiang di ±0,32, atap kawara
 * (bubungan sepanjang x) sampai y ±1,5. Lonceng digantung di bellAt,
 * pemukul berputar di strikerAt (keduanya di luar `body`, bergerak).
 */
export function shoroGeometry() {
  const body = [];
  stonePlinth(body, 0.47, 0.47, 0, 0.075, 77);
  // Ubin batu di permukaan alas.
  const rng = makeRng(78);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const t = rng();
      body.push(box(0.215, 0.016, 0.215, mixHex('#8a7558', '#a9987b', t), [-0.345 + i * 0.23, 0.077, -0.345 + j * 0.23], [0, (rng() - 0.5) * 0.04, 0], 0.006));
    }
  }
  const PP = 0.32;
  const yTop = 1.205;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      body.push(paint(place(new THREE.CylinderGeometry(0.046, 0.054, 0.034, 10), { p: [sx * PP, 0.1, sz * PP] }), '#8f8270'));
      body.push(woodRod([sx * PP, 0.115, sz * PP], [sx * (PP - 0.012), yTop, sz * (PP - 0.012)], 0.031, 0.027, '#5a3a24', '#7a5236', 100 + sx + sz * 2));
      body.push(box(0.072, 0.03, 0.072, WOOD.dark, [sx * (PP - 0.012), yTop, sz * (PP - 0.012)]));
    }
  }
  const P2 = PP - 0.008;
  for (const [y, h] of [
    [0.93, 0.032],
    [1.13, 0.04],
  ]) {
    for (const s of [-1, 1]) {
      body.push(plank(0.74, h, 0.024, WOOD.mid, WOOD.light, 110 + y * 10 + s, [0, y, s * P2]));
      body.push(plank(0.024, h, 0.74, WOOD.mid, WOOD.light, 112 + y * 10 + s, [s * P2, y, 0]));
    }
  }
  // Balok gantung lonceng dan balok atas.
  body.push(plank(0.7, 0.05, 0.05, WOOD.dark, WOOD.mid, 120, [0, 1.175, 0]));
  for (const s of [-1, 1]) {
    body.push(plank(0.86, 0.04, 0.045, WOOD.dark, WOOD.mid, 121 + s, [0, 1.237, s * (PP - 0.012)]));
    body.push(plank(0.045, 0.04, 0.72, WOOD.dark, WOOD.mid, 123 + s, [s * (PP - 0.012), 1.237, 0]));
  }
  // Atap kawara: gableRoof membangun bubungan sepanjang z, diputar ke x.
  const roof = [];
  const info = gableRoof(roof, {
    hw: 0.33,
    hd: 0.33,
    y1: 1.262,
    pitch: 0.58,
    eave: 0.2,
    gableOver: 0.14,
    thick: 0.028,
    board: WOOD.dark,
    ridge: ['#3c4044', '#55595e'],
    courses: 8,
    step: 0.01,
    barrel: true,
    waveW: 0.045,
    waveAmp: 0.01,
    tones: KAWARA,
    moss: 0.08,
    under: '#3a2a1c',
    seed: 130,
  });
  for (const g of roof) body.push(place(g, { r: [0, Math.PI / 2, 0] }));
  // Onigawara di ujung bubungan.
  for (const sx of [-1, 1]) {
    const x = sx * (info.D + 0.016);
    body.push(box(0.03, 0.075, 0.075, '#3c4044', [x, info.yr + 0.03, 0], [0, 0, 0], 0.008));
    body.push(box(0.026, 0.03, 0.03, '#4a4e52', [x + sx * 0.008, info.yr + 0.075, 0], [0, 0, -sx * 0.4], 0.006));
  }
  // Belenggu besi lonceng di bawah balok.
  body.push(paint(place(new THREE.TorusGeometry(0.014, 0.004, 4, 12), { p: [0, 1.152, 0], r: [0, Math.PI / 2, 0] }), '#2c2622'));
  return {
    body: merge(body, KEEP),
    bell: bellGeometry(),
    striker: strikerGeometry(),
    bellAt: [0, 1.15, 0],
    strikerAt: [0, 1.214, PP - 0.012],
  };
}
