/**
 * Lentera kertas (chōchin) yang dibawa warga saat malam: badan kertas
 * berusuk yang bersinar hangat dengan dua pita merah, tutup atas dan bawah
 * dari kayu gelap, tali ke genggaman dan rumbai merah kecil di bawah.
 * Di sekitarnya cahaya lembut (sprite aditif) dan di tanah genangan
 * cahaya yang ikut bergerak. Tanpa lampu sungguhan, jadi murah: sinarnya
 * hanyalah warna di atas ambang bloom.
 *
 * Lentera menggantung dari genggaman sebagai bandul (Verlet + batang
 * kaku): berayun sendiri saat warga melangkah, berbelok atau berhenti.
 * Saat pembawanya duduk, lentera diletakkan di tanah di sampingnya.
 *
 * Ukuran dalam satuan dunia untuk sosok setinggi ±0,7 (lihat `scale`).
 */
import * as THREE from 'three';
import { merge, place } from '../kit/geometry';
import { paint, paintBy } from '../kit/paint';

const BODY_TOP = -0.044;
const BODY_H = 0.1;
// Panjang bandul: dari genggaman ke titik berat badan lentera.
const ROD = 0.09;
// Gravitasi dunia miniatur (sosok 0,7 ≈ 1,6 m): periode ayun ±0,9 detik.
const GRAVITY = 4.6;
const HOLD = 0.97;

let shared = null;

function radialTexture(stops) {
  const n = 64;
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  for (const [t, a] of stops) grd.addColorStop(t, `rgba(255,255,255,${a})`);
  g.fillStyle = grd;
  g.fillRect(0, 0, n, n);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function sharedParts() {
  if (shared) return shared;
  // Badan: profil bulat telur, tiap baris selang-seling sedikit masuk
  // (rusuk bambu di balik kertas).
  const rows = 15;
  const pts = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const bulge = Math.pow(Math.sin(Math.PI * t), 0.8);
    const r = (0.022 + 0.027 * bulge) * (i % 2 ? 0.965 : 1);
    pts.push(new THREE.Vector2(r, BODY_TOP - BODY_H + t * BODY_H));
  }
  const body = new THREE.LatheGeometry(pts, 18);
  const paper = new THREE.Color('#ffc477');
  const edge = new THREE.Color('#f08a3e');
  const band = new THREE.Color('#e5533a');
  const tmp = new THREE.Color();
  paintBy(body, (x, y) => {
    const t = (y - (BODY_TOP - BODY_H)) / BODY_H;
    const k = Math.abs(t - 0.5) * 2;
    tmp.copy(paper).lerp(edge, k * k);
    if (Math.abs(t - 0.3) < 0.04 || Math.abs(t - 0.7) < 0.04) tmp.lerp(band, 0.75);
    return tmp;
  });

  const wood = '#2a1a13';
  const cord = paint(place(new THREE.CylinderGeometry(0.0022, 0.0022, 0.036, 4), { p: [0, -0.018, 0] }), '#3a2a20');
  const capTop = paint(place(new THREE.CylinderGeometry(0.019, 0.023, 0.01, 14), { p: [0, BODY_TOP + 0.002, 0] }), wood);
  const capBot = paint(place(new THREE.CylinderGeometry(0.023, 0.019, 0.01, 14), { p: [0, BODY_TOP - BODY_H - 0.002, 0] }), wood);
  const knob = paint(place(new THREE.SphereGeometry(0.006, 8, 5), { p: [0, BODY_TOP - BODY_H - 0.01, 0] }), wood);
  const tassel = paint(
    place(new THREE.CylinderGeometry(0.0035, 0.006, 0.026, 6), { p: [0, BODY_TOP - BODY_H - 0.027, 0] }),
    '#b8382c',
  );
  const trim = merge([cord, capTop, capBot, knob, tassel], ['position', 'normal', 'color']);

  shared = {
    body,
    trim,
    glow: radialTexture([
      [0, 0.9],
      [0.25, 0.45],
      [0.6, 0.1],
      [1, 0],
    ]),
    pool: radialTexture([
      [0, 0.75],
      [0.45, 0.32],
      [1, 0],
    ]),
    disc: new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2),
  };
  return shared;
}

const _dir = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
const NO_RAYCAST = () => {};
const DATA = { walkIgnore: true, noBatch: true };

/**
 * Lentera baru untuk satu warga. `scale` = tinggi sosok / 0,7.
 * Kembalikan { group, pool, update(pivot, groundY, amt, dt), dispose() };
 * group dan pool ditaruh di ruang induk sosok (bukan di tulangnya).
 */
export function createLantern(scale = 1) {
  const s = sharedParts();
  const bodyMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true });
  const trimMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true });
  const glowMat = new THREE.SpriteMaterial({
    map: s.glow,
    color: '#ffb35e',
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
  });
  const poolMat = new THREE.MeshBasicMaterial({
    map: s.pool,
    color: '#ffa65a',
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const group = new THREE.Group();
  group.userData = DATA;
  group.visible = false;
  const inner = new THREE.Group();
  inner.scale.setScalar(scale);
  group.add(inner);
  const body = new THREE.Mesh(s.body, bodyMat);
  const trim = new THREE.Mesh(s.trim, trimMat);
  const glow = new THREE.Sprite(glowMat);
  glow.position.set(0, BODY_TOP - BODY_H / 2, 0);
  glow.scale.setScalar(0.36);
  for (const o of [body, trim, glow]) {
    o.raycast = NO_RAYCAST;
    o.userData = DATA;
    inner.add(o);
  }
  const pool = new THREE.Mesh(s.disc, poolMat);
  pool.userData = DATA;
  pool.raycast = NO_RAYCAST;
  pool.visible = false;
  pool.renderOrder = 2;
  pool.scale.setScalar(0.55 * scale);

  const rod = ROD * scale;
  const bob = new THREE.Vector3();
  const prev = new THREE.Vector3();
  const last = new THREE.Vector3();
  let fresh = true;

  function update(pivot, groundY, amt, dt) {
    const on = amt > 0.005;
    group.visible = on;
    pool.visible = on;
    if (!on) {
      fresh = true;
      return;
    }
    if (fresh || last.distanceToSquared(pivot) > 0.25) {
      bob.set(pivot.x, pivot.y - rod, pivot.z);
      prev.copy(bob);
      fresh = false;
    }
    last.copy(pivot);
    // Verlet: kecepatan tersirat dari posisi sebelumnya, lalu batang kaku.
    const hold = Math.pow(HOLD, dt * 60);
    const vx = (bob.x - prev.x) * hold;
    const vy = (bob.y - prev.y) * hold;
    const vz = (bob.z - prev.z) * hold;
    prev.copy(bob);
    bob.x += vx;
    bob.y += vy - GRAVITY * dt * dt;
    bob.z += vz;
    _dir.subVectors(bob, pivot);
    const len = _dir.length() || 1;
    _dir.multiplyScalar(1 / len);
    // Tidak pernah terayun lebih tinggi dari datar.
    if (_dir.y > -0.2) {
      _dir.y = -0.2;
      _dir.normalize();
    }
    bob.copy(pivot).addScaledVector(_dir, rod);
    group.position.copy(pivot);
    group.quaternion.setFromUnitVectors(DOWN, _dir);

    bodyMat.color.setScalar(1 + 0.9 * amt);
    bodyMat.opacity = Math.min(1, amt * 1.6);
    trimMat.opacity = bodyMat.opacity;
    glowMat.opacity = 0.55 * amt;
    poolMat.opacity = 0.34 * amt;
    pool.position.set(bob.x, groundY + 0.012, bob.z);
  }

  function dispose() {
    bodyMat.dispose();
    trimMat.dispose();
    glowMat.dispose();
    poolMat.dispose();
  }

  return { group, pool, update, dispose };
}
