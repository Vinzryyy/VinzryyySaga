/**
 * Pohon-pohon Lorong Pohon, dibangun dari kit bentuk (taperedTube,
 * blobGeometry) lalu digabung: satu mesh kulit kayu dan satu mesh daun
 * untuk semua pohon sejenis.
 *
 * Daun = kartu ranting berdaun (atlas kanvas 2×2, alpha test) yang
 * disebar di permukaan gumpalan tajuk, dengan normal mengarah keluar dari
 * pusat gumpalan supaya cahayanya lembut seperti satu volume. Di dalam
 * tiap gumpalan ada inti gelap (blob) supaya tajuk tidak tembus pandang.
 */
import * as THREE from 'three';
import { makeRng } from '../kit/rng';
import { blobGeometry, merge, place, taperedTube } from '../kit/geometry';
import { mixHex, paint, paintBy } from '../kit/paint';
import { ARCH_HALF, ARCH_TOP, groundY } from './layout';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const KEEP = ['position', 'normal', 'color'];
const _c = new THREE.Color();
const _c2 = new THREE.Color();

// ------------------------------------------------------------ tekstur daun
let leafTex = null;
let leafLoaded = false;
const leafListeners = new Set();

/**
 * Panggil `cb` setelah atlas daun Blender (public/models/daun-atlas.webp)
 * menggantikan atlas kanvas; langsung kalau sudah. Kembalikan pelepas.
 */
export function onLeafAtlasLoad(cb) {
  if (leafLoaded) {
    cb();
    return () => {};
  }
  leafListeners.add(cb);
  return () => leafListeners.delete(cb);
}

function drawLeaf(g, x, y, len, wid, ang) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(wid, -len * 0.42, 0, -len);
  g.quadraticCurveTo(-wid, -len * 0.42, 0, 0);
  g.fill();
  g.strokeStyle = 'rgba(150,150,150,0.55)';
  g.lineWidth = Math.max(1, wid * 0.12);
  g.beginPath();
  g.moveTo(0, -len * 0.08);
  g.lineTo(0, -len * 0.9);
  g.stroke();
  g.restore();
}

/**
 * Atlas 2×2 ranting berdaun, putih (warna dari vertex color). Kanvas
 * gambar tangan dipakai sampai atlas render Blender (scripts/blender/
 * tekstur_alam.py: daun melengkung, urat, bayangan antardaun) selesai
 * dimuat; tata letak sel dan pangkal ranting sama, jadi UV kartu tetap.
 */
export function leafAtlas() {
  if (leafTex) return leafTex;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  const rng = makeRng(7);
  const cell = S / 2;
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * cell;
    const oy = Math.floor(k / 2) * cell;
    const bx = ox + cell / 2;
    const by = oy + cell * 0.92;
    g.strokeStyle = '#d8d8d8';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(bx, by);
    g.quadraticCurveTo(bx + (rng() - 0.5) * 30, by - cell * 0.4, bx + (rng() - 0.5) * 20, by - cell * 0.72);
    g.stroke();
    const n = [7, 5, 8, 10][k];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const ang = (t - 0.5) * (k === 1 ? 2.2 : 2.6) + (rng() - 0.5) * 0.35;
      const len = cell * (k === 1 ? 0.36 : k === 3 ? 0.24 : 0.3) * (0.8 + rng() * 0.35);
      const wid = len * (k === 3 ? 0.32 : 0.26);
      const sy = by - cell * (0.12 + t * 0.48) * (k === 2 ? 1 : 0.65);
      const sx = bx + (rng() - 0.5) * cell * 0.08;
      drawLeaf(g, sx, sy, len, wid, ang);
    }
  }
  leafTex = new THREE.CanvasTexture(c);
  leafTex.colorSpace = THREE.SRGBColorSpace;
  leafTex.anisotropy = 4;
  leafTex.needsUpdate = true;
  if (typeof Image !== 'undefined' && typeof window !== 'undefined') {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      leafTex.needsUpdate = true;
      leafLoaded = true;
      for (const f of leafListeners) f();
      leafListeners.clear();
    };
    img.src = `${import.meta.env.BASE_URL || '/'}models/daun-atlas.webp`;
  }
  return leafTex;
}

// ------------------------------------------------------------- dedaunan
const LEAF_GREENS = ['#5f8f43', '#6e9c4a', '#55823d', '#7aa853', '#4d7a3a', '#86b35c'];

/**
 * Kartu daun + inti gelap untuk daftar gumpalan { c: Vector3, r }.
 * density = kartu per m² luas gumpalan; size = sisi kartu (m).
 */
export function buildFoliage(clumps, { seed = 1, density = 7, size = 0.52, greens = LEAF_GREENS, core = '#2c4425', cores: withCores = false } = {}) {
  const rng = makeRng(seed * 7 + 1);
  const pos = [];
  const nor = [];
  const col = [];
  const uv = [];
  const idx = [];
  const n = new THREE.Vector3();
  const w = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const r3 = new THREE.Vector3();
  const p = new THREE.Vector3();
  const cores = [];
  for (const cl of clumps) {
    const count = Math.max(6, Math.round(density * 4 * Math.PI * cl.r * cl.r * (cl.dense ?? 1)));
    for (let i = 0; i < count; i++) {
      // Arah acak; bagian bawah gumpalan lebih jarang daunnya.
      let y = rng() * 2 - 1;
      if (y < -0.45 && rng() < 0.55) y = -y * 0.6;
      const th = rng() * Math.PI * 2;
      const rr = Math.sqrt(1 - y * y);
      n.set(Math.cos(th) * rr, y, Math.sin(th) * rr);
      // 70% kartu di kulit tajuk, 30% di dalam (tajuk terasa bervolume,
      // tidak tembus pandang, tanpa inti gelap).
      const shell = rng() < 0.7;
      const reach = cl.r * (shell ? 0.78 + rng() * 0.28 : 0.3 + rng() * 0.48);
      p.copy(cl.c).addScaledVector(n, reach);
      // Kartu menghadap kurang lebih keluar, dengan putaran acak.
      r3.set(rng() - 0.5, rng() - 0.5, rng() - 0.5);
      w.copy(n).addScaledVector(r3, 1.1).normalize();
      r3.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
      a.crossVectors(w, r3).normalize();
      b.crossVectors(w, a).normalize();
      const s = size * (0.75 + rng() * 0.5) * (cl.leaf ?? 1);
      // Normal kartu = arah keluar gumpalan, dicondongkan ke atas (cahaya lembut).
      const len = Math.hypot(n.x, n.y + 0.35, n.z) || 1;
      const nx = n.x / len;
      const ny = (n.y + 0.35) / len;
      const nz = n.z / len;
      const top = THREE.MathUtils.clamp(n.y * 0.5 + 0.5, 0, 1);
      const inner = THREE.MathUtils.clamp((reach / cl.r - 0.3) / 0.76, 0, 1);
      _c.set(greens[Math.floor(rng() * greens.length)]);
      _c.multiplyScalar(0.34 + 0.26 * top + 0.36 * inner);
      if (cl.tint) _c.lerp(_c2.set(cl.tint), 0.35);
      const base = pos.length / 3;
      const cell = Math.floor(rng() * 4);
      const u0 = (cell % 2) * 0.5;
      const v0 = cell < 2 ? 0.5 : 0;
      for (const [sa, sb, uu, vv] of [
        [-0.5, -0.5, 0, 0],
        [0.5, -0.5, 1, 0],
        [0.5, 0.5, 1, 1],
        [-0.5, 0.5, 0, 1],
      ]) {
        pos.push(p.x + a.x * sa * s + b.x * sb * s, p.y + a.y * sa * s + b.y * sb * s, p.z + a.z * sa * s + b.z * sb * s);
        nor.push(nx, ny, nz);
        col.push(_c.r, _c.g, _c.b);
        uv.push(u0 + uu * 0.5, v0 + vv * 0.5);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    if (withCores && cl.core !== false) {
      const g = blobGeometry(cl.r * 0.7, seed + cores.length * 1.3, { detail: 1, amount: 0.18, squash: 0.85 });
      place(g, { p: cl.c.toArray() });
      paintBy(g, (x, yy) => mixHex(core, '#33502b', THREE.MathUtils.clamp((yy - cl.c.y) / cl.r * 0.5 + 0.5, 0, 1)));
      cores.push(g);
    }
  }
  const cards = new THREE.BufferGeometry();
  cards.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cards.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  cards.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  cards.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  cards.setIndex(idx);
  cards.computeBoundingSphere();
  return { cards, cores: cores.length ? merge(cores, KEEP) : null };
}

// ------------------------------------------------------------ kulit kayu
const BARK_DARK = '#2f2219';
const BARK_LIGHT = '#5a4433';
const MOSS = '#4a5a30';

function barkPaint(g, seed, { moss = 0.4 } = {}) {
  return paintBy(g, (x, y, z, nx, ny, nz) => {
    const v = Math.sin(x * 7.1 + y * 3.3 + seed) * Math.sin(z * 6.3 - y * 2.1 + seed * 0.7);
    _c.set(BARK_DARK).lerp(_c2.set(BARK_LIGHT), 0.45 + v * 0.3);
    // Lumut di sisi utara (−z… di sini sisi menghadap +z jalan pulang) dan dekat tanah.
    const m = moss * THREE.MathUtils.clamp(nz * 0.8 + 0.2, 0, 1) * (1 - THREE.MathUtils.smoothstep(y, 0.4, 2.2));
    _c.lerp(_c2.set(MOSS), m);
    return _c;
  });
}

/** Tabung kulit kayu bercat (lumut di sisi lembap, dekat tanah). */
export function tube(points, r0, r1, seed, opts = {}) {
  return barkPaint(taperedTube(points, r0, r1, { segments: opts.segments ?? 12, radial: opts.radial ?? 8, lump: opts.lump ?? 0.07 }), seed, opts);
}

/** Akar menjalar di kaki batang. */
export function roots(base, r0, rng, seed, n = 4) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.9;
    const rr = r0 * (2.4 + rng() * 1.2);
    const y0 = base.y;
    out.push(
      tube(
        [
          V(base.x, y0 + r0 * 1.5, base.z),
          V(base.x + Math.cos(a) * rr * 0.45, y0 + r0 * 0.35, base.z + Math.sin(a) * rr * 0.45),
          V(base.x + Math.cos(a) * rr, y0 - r0 * 0.35, base.z + Math.sin(a) * rr),
        ],
        r0 * 0.55,
        r0 * 0.1,
        seed + i,
        { segments: 6, radial: 6, lump: 0.05, moss: 0.7 },
      ),
    );
  }
  return out;
}

// --------------------------------------------------- busur terowongan
/**
 * Sepasang pohon yang batangnya melengkung ke tengah dan bersilangan di
 * atas jalan, dengan tiga dahan yang mengisi tajuk ke depan & belakang.
 */
export function archPair(z, seed) {
  const bark = [];
  const clumps = [];
  const hang = [];
  for (const side of [-1, 1]) {
    const rng = makeRng(seed * 31 + (side > 0 ? 17 : 3));
    const zc = z + (rng() - 0.5) * 0.35;
    const baseX = side * (ARCH_HALF + (rng() - 0.5) * 0.22);
    const top = ARCH_TOP + (rng() - 0.5) * 0.3;
    const dz = side * 0.17;
    const by = groundY(baseX, zc);
    const pts = [
      V(baseX, by - 0.15, zc),
      V(baseX - side * 0.04, by + 1.15, zc + (rng() - 0.5) * 0.16),
      V(baseX - side * 0.3, 2.35, zc + (rng() - 0.5) * 0.2),
      V(side * (ARCH_HALF - 0.95), 3.5, zc + dz * 0.5 + (rng() - 0.5) * 0.2),
      V(side * 0.72, top - 0.1, zc + dz),
      V(-side * (0.38 + rng() * 0.25), top + 0.04, zc + dz * 1.3),
    ];
    const r0 = 0.19 + rng() * 0.05;
    bark.push(tube(pts, r0, 0.035, seed + side, { segments: 24, radial: 9, lump: 0.08, moss: 0.55 }));
    bark.push(...roots(pts[0].clone().setY(by), r0, rng, seed * 3 + side));
    const curve = new THREE.CatmullRomCurve3(pts);
    const at = (t) => curve.getPointAt(t);
    const rAt = (t) => r0 + (0.035 - r0) * t;
    // Dahan pengisi tajuk: ke depan (+z), ke belakang (−z), dan ke atas.
    const limbs = [
      { t: 0.5, d: V(side * 0.45, 1.0, 1.15) },
      { t: 0.6, d: V(side * 0.25, 0.85, -1.2) },
      { t: 0.78, d: V(-side * 0.15, 0.55, (rng() < 0.5 ? 1 : -1) * 0.95) },
    ];
    for (const L of limbs) {
      const s = at(L.t);
      const e = s.clone().add(L.d.clone().multiplyScalar(0.85 + rng() * 0.35));
      const m = s.clone().lerp(e, 0.5).add(V(side * 0.12, 0.18, 0));
      L.mid = m.clone();
      L.rad = rAt(L.t) * 0.55;
      bark.push(tube([s, m, e], L.rad, 0.022, seed + L.t * 10, { segments: 8, radial: 6, lump: 0.05 }));
      clumps.push({ c: e.clone().add(V(0, 0.18, 0)), r: 0.62 + rng() * 0.18 });
      clumps.push({ c: m.clone().add(V(side * 0.18, 0.28, 0)), r: 0.5 + rng() * 0.12 });
    }
    for (let t = 0.52; t <= 1.0001; t += 0.12) {
      const c = at(Math.min(1, t));
      clumps.push({ c: c.add(V(side * 0.08, 0.32, (rng() - 0.5) * 0.4)), r: 0.6 + rng() * 0.2 });
    }
    // Titik gantung lentera: di bawah batang tepat di atas jalan
    // (persilangan), dan di bawah dahan belakang.
    let best = 0.8;
    let bestX = Infinity;
    for (let k = 0; k <= 60; k++) {
      const t = 0.6 + (k / 60) * 0.4;
      const x = Math.abs(at(t).x);
      if (x < bestX) {
        bestX = x;
        best = t;
      }
    }
    const cross = at(best);
    hang.push({ kind: 'cross', side, p: cross.setY(cross.y - rAt(best) * 0.9) });
    const back = limbs[1];
    hang.push({ kind: 'limb', side, p: back.mid.clone().setY(back.mid.y - back.rad * 0.6) });
  }
  return { bark, clumps, hang };
}

// ------------------------------------------------------------ pohon taman
/**
 * Pohon berdaun lebat di tepi padang. reachTip (opsional) = ujung dahan
 * mendatar panjang untuk menggantung ayunan / lonceng angin.
 */
export function gardenTree({ x, z, h, seed, reachTip = null, ground = groundY }) {
  const rng = makeRng(seed * 13 + 5);
  const bark = [];
  const clumps = [];
  const by = ground(x, z);
  const s = h / 5;
  const r0 = 0.24 * s;
  const lean = V((rng() - 0.5) * 0.35 * s, 0, (rng() - 0.5) * 0.35 * s);
  const fork = V(x + lean.x, by + h * 0.42, z + lean.z);
  bark.push(
    tube([V(x, by - 0.2, z), V(x + lean.x * 0.25, by + h * 0.18, z + lean.z * 0.25), fork], r0, r0 * 0.62, seed, {
      segments: 10,
      radial: 9,
      lump: 0.09,
      moss: 0.5,
    }),
  );
  bark.push(...roots(V(x, by, z), r0, rng, seed * 5, 5));
  const limbs = 5;
  // Tempat bertengger: dahan yang paling menghadap jalan dan pintu masuk.
  let perch = null;
  let perchScore = -Infinity;
  for (let i = 0; i < limbs; i++) {
    const a = (i / limbs) * Math.PI * 2 + rng() * 0.8;
    const out = h * (0.26 + rng() * 0.1);
    const up = h * (0.3 + rng() * 0.12);
    const e = fork.clone().add(V(Math.cos(a) * out, up, Math.sin(a) * out));
    const m = fork.clone().lerp(e, 0.45).add(V(Math.cos(a) * out * 0.15, -up * 0.05, Math.sin(a) * out * 0.15));
    const base = fork.clone().add(V(0, -0.15, 0));
    bark.push(tube([base, m, e], r0 * 0.5, 0.03, seed + i, { segments: 9, radial: 7 }));
    const score = Math.sin(a) * 0.7 - Math.sign(x) * Math.cos(a) * 0.5;
    if (score > perchScore) {
      perchScore = score;
      const pp = base.clone().lerp(m, 0.72);
      perch = pp.setY(pp.y + r0 * 0.42);
    }
    // Ranting samping dari tengah dahan.
    const tw = m.clone().add(V(Math.cos(a + 1.2) * out * 0.4, up * 0.35, Math.sin(a + 1.2) * out * 0.4));
    bark.push(tube([m, m.clone().lerp(tw, 0.5).add(V(0, 0.1, 0)), tw], r0 * 0.22, 0.018, seed + i + 50, { segments: 6, radial: 5 }));
    clumps.push({ c: e.clone().add(V(0, 0.15 * s, 0)), r: h * (0.15 + rng() * 0.03) });
    clumps.push({ c: tw.clone().add(V(0, 0.12, 0)), r: h * (0.11 + rng() * 0.03) });
    clumps.push({ c: m.clone().lerp(e, 0.6).add(V(0, 0.35 * s, 0)), r: h * 0.12 });
  }
  clumps.push({ c: fork.clone().add(V(0, h * 0.42, 0)), r: h * 0.17 });
  clumps.push({ c: fork.clone().add(V((rng() - 0.5) * h * 0.2, h * 0.3, (rng() - 0.5) * h * 0.2)), r: h * 0.15 });
  if (reachTip) {
    // Dahan panjang yang menjulur ke jalan: ramping, sedikit meliuk, berdaun.
    const tip = V(...reachTip);
    const start = V(x + lean.x * 0.5, by + 2.35, z + lean.z * 0.5);
    const across = tip.clone().sub(start).setY(0).normalize();
    const side = V(-across.z, 0, across.x);
    const q1 = start.clone().lerp(tip, 0.32).add(V(0, 0.26, 0)).addScaledVector(side, 0.12);
    const q2 = start.clone().lerp(tip, 0.68).add(V(0, 0.14, 0)).addScaledVector(side, -0.08);
    const beyond = tip.clone().addScaledVector(across, 0.32).add(V(0, 0.05, 0));
    bark.push(tube([start, q1, q2, tip, beyond], r0 * 0.3, 0.022, seed + 99, { segments: 18, radial: 7, lump: 0.06 }));
    clumps.push({ c: beyond.clone().add(V(0, 0.3, 0)), r: 0.4, dense: 0.8 });
    clumps.push({ c: q2.clone().add(V(0, 0.36, 0)), r: 0.44, dense: 0.8 });
    clumps.push({ c: q1.clone().add(V(0, 0.34, 0)).addScaledVector(side, 0.15), r: 0.42, dense: 0.8 });
  }
  return { bark, clumps, perch };
}

// ---------------------------------------------------------- pohon tua
/**
 * Pohon tua di ujung jalan (tempat pulang): batang besar beralur, enam
 * dahan lebar, tajuk luas. hang = titik gantung lentera di dahan bawah.
 */
export function ancientTree({ x, z }) {
  const rng = makeRng(907);
  const bark = [];
  const clumps = [];
  const hang = [];
  const by = groundY(x, z);
  const r0 = 0.9;
  const fork = V(x + 0.15, by + 3.5, z - 0.1);
  bark.push(tube([V(x, by - 0.3, z), V(x - 0.1, by + 1.6, z + 0.08), fork], r0, 0.6, 901, { segments: 12, radial: 14, lump: 0.12, moss: 0.6 }));
  // Alur batang: beberapa sulur tebal yang membelit naik.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const pts = [];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      const ang = a + t * 0.9;
      const rr = r0 * (1.02 - t * 0.32);
      pts.push(V(x + Math.cos(ang) * rr, by - 0.2 + t * 3.6, z + Math.sin(ang) * rr));
    }
    bark.push(tube(pts, 0.2, 0.08, 920 + i, { segments: 10, radial: 6, lump: 0.1, moss: 0.6 }));
  }
  bark.push(...roots(V(x, by, z), r0, rng, 930, 7));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rng() * 0.5;
    const out = 3.2 + rng() * 1.3;
    const up = 2.6 + rng() * 1.6;
    const e = fork.clone().add(V(Math.cos(a) * out, up, Math.sin(a) * out));
    const m = fork.clone().lerp(e, 0.42).add(V(Math.cos(a) * 0.5, -0.35, Math.sin(a) * 0.5));
    bark.push(tube([fork.clone().add(V(0, -0.4, 0)), m, e], 0.36, 0.05, 940 + i, { segments: 12, radial: 8 }));
    const tw = m.clone().add(V(Math.cos(a + 1) * 1.4, 1.2, Math.sin(a + 1) * 1.4));
    bark.push(tube([m, m.clone().lerp(tw, 0.5).add(V(0, 0.2, 0)), tw], 0.14, 0.03, 960 + i, { segments: 8, radial: 6 }));
    clumps.push({ c: e.clone().add(V(0, 0.35, 0)), r: 1.25 + rng() * 0.3 });
    clumps.push({ c: tw.clone().add(V(0, 0.35, 0)), r: 1.0 + rng() * 0.2 });
    clumps.push({ c: m.clone().lerp(e, 0.62).add(V(0, 0.7, 0)), r: 1.1 });
    // Titik gantung lentera di bagian bawah dahan, menghadap jalan.
    if (Math.sin(a) > -0.2) hang.push(m.clone().lerp(e, 0.3).add(V(0, -0.1, 0)));
  }
  clumps.push({ c: fork.clone().add(V(0, 4.4, 0)), r: 1.6 });
  clumps.push({ c: fork.clone().add(V(1.2, 3.6, 1.0)), r: 1.3 });
  clumps.push({ c: fork.clone().add(V(-1.3, 3.8, -0.8)), r: 1.3 });
  return { bark, clumps, hang };
}

// ------------------------------------------------------------ hutan jauh
export const FAR_GREENS = ['#1d2b1f', '#223320', '#1a271a', '#273b27', '#1f3022'];

/**
 * Barisan pohon di bukit sekeliling padang: batang sederhana + gumpalan
 * tajuk untuk kartu daun besar (siluet bergerigi di balik kabut, bukan
 * bola licin).
 */
/** Cincin hutan Lorong: bukit kiri-kanan padang, ujung dan pintu masuk. */
function lorongFarSample(rng) {
  const x = (rng() - 0.5) * 50;
  const z = -52 + rng() * 74;
  const ax = Math.abs(x);
  const ring = (ax > 8.5 && ax < 24) || z < -41 || z > 9.5;
  return ring && ax <= 26 ? [x, z] : null;
}

/**
 * sample(rng) → [x, z] atau null; ground(x, z) → y. Bawaan: cincin Lorong.
 * height = [min, rentang] tinggi pohon.
 */
export function farForest(seed = 5, count = 90, { sample = lorongFarSample, ground = groundY, height = [5, 4.5] } = {}) {
  const rng = makeRng(seed);
  const trunks = [];
  const clumps = [];
  let made = 0;
  for (let tries = 0; made < count && tries < count * 8; tries++) {
    const pt = sample(rng);
    if (!pt) continue;
    const [x, z] = pt;
    const h = height[0] + rng() * height[1];
    const y = ground(x, z);
    trunks.push(paint(place(new THREE.CylinderGeometry(0.1, 0.19, h * 0.55, 5), { p: [x, y + h * 0.27, z] }), '#17120e'));
    for (let k = 0; k < 3; k++) {
      const r = h * (0.22 - k * 0.04) * (0.85 + rng() * 0.3);
      clumps.push({
        c: V(x + (rng() - 0.5) * r * 0.6, y + h * (0.5 + k * 0.19), z + (rng() - 0.5) * r * 0.6),
        r,
      });
    }
    made++;
  }
  return { trunks: merge(trunks, KEEP), clumps };
}

/** Gabung daftar geometri kulit kayu (vertex color) jadi satu. */
export function mergeBark(list) {
  return merge(list, KEEP);
}
