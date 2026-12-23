/**
 * Pohon berdaun Peta, dari kit Lorong Pohon (tabung kulit kayu bercat +
 * kartu daun beratlas), diukur untuk kota mini: warga 0,6 unit, pohon
 * dewasa ±2,3–3,1 unit.
 *
 * - petaTree: batang miring sedikit, cabang utama + ranting, gumpalan daun
 *   di ujung cabang. Akar menjalar rendah (di bawah 0,1) supaya jejak
 *   tabrakannya tetap sebesar batang.
 * - buildLeafyForest: 12 pohon kota (dulu bola daun), sebagian berbuah
 *   aprikot, sebagian bersarang, enam bersulur, daun gugur di kakinya.
 * - buildRevivedDeadTrees: pohon mati yang hidup lagi. Batang hangus dan
 *   cabang patahnya tetap (luka kota tidak dihapus), tapi tunas baru
 *   tumbuh di sepanjang batang, di ujung cabang dan di pangkal, dengan
 *   daun muda hijau terang dan sesekali bunga aprikot.
 * - buildRevivedStumps: tunggul pohon tumbang dengan pohon muda yang
 *   tumbuh dari dalamnya (dulu gumpalan daun melayang tanpa tunggul).
 *
 * Semua dibangun di koordinat dunia dan digabung: satu geometri kulit
 * kayu, satu daun, satu hiasan (buah, sarang, bunga, jamur) per kelompok.
 */
import * as THREE from 'three';
import { makeRng } from '../../kit/rng';
import { blobGeometry, merge, place, taperedTube } from '../../kit/geometry';
import { paint, paintBy } from '../../kit/paint';
import { flowerHeadGeometry } from '../../kit/flowerHead';
import { buildFoliage, tube } from '../../lorong/treeShapes';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const KEEP = ['position', 'normal', 'color'];
const KEEP_UV = ['position', 'normal', 'color', 'uv'];
const _c = new THREE.Color();
const _c2 = new THREE.Color();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();

// ------------------------------------------------------------ pohon dasar

/**
 * Satu pohon berdaun. Mengembalikan { bark: geometri[], clumps, fork }.
 * detail 0 = versi hemat (pohon teras jauh): tanpa akar dan ranting.
 */
export function petaTree({ x, z, h, seed, y0 = 0, lean = 0.3, limbs = 5, detail = 1, moss = 0.35 }) {
  const rng = makeRng(seed * 31 + 7);
  const bark = [];
  const clumps = [];
  const s = h / 2.6;
  const r0 = 0.12 * s;
  const lx = (rng() - 0.5) * lean * s;
  const lz = (rng() - 0.5) * lean * s;
  const fork = V(x + lx, y0 + h * 0.42, z + lz);
  bark.push(
    tube([V(x, y0 - 0.05, z), V(x + lx * 0.25, y0 + h * 0.2, z + lz * 0.25), fork], r0, r0 * 0.62, seed, {
      segments: detail ? 10 : 6,
      radial: detail ? 9 : 6,
      lump: 0.09,
      moss,
    }),
  );
  if (detail) {
    // Akar menjalar di permukaan tanah, tidak lebih tinggi dari ±0,08.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + rng() * 0.9;
      const rr = r0 * (2.2 + rng() * 1.0);
      bark.push(
        tube(
          [
            V(x, y0 + r0 * 0.7, z),
            V(x + Math.cos(a) * rr * 0.45, y0 + r0 * 0.2, z + Math.sin(a) * rr * 0.45),
            V(x + Math.cos(a) * rr, y0 - r0 * 0.25, z + Math.sin(a) * rr),
          ],
          r0 * 0.42,
          r0 * 0.08,
          seed + i,
          { segments: 6, radial: 6, lump: 0.05, moss: 0.7 },
        ),
      );
    }
  }
  for (let i = 0; i < limbs; i++) {
    const a = (i / limbs) * Math.PI * 2 + rng() * 0.8;
    const out = h * (0.24 + rng() * 0.1);
    const up = h * (0.3 + rng() * 0.12);
    const e = fork.clone().add(V(Math.cos(a) * out, up, Math.sin(a) * out));
    const m = fork.clone().lerp(e, 0.45).add(V(Math.cos(a) * out * 0.15, -up * 0.05, Math.sin(a) * out * 0.15));
    const base = fork.clone().add(V(0, -0.06 * s, 0));
    bark.push(tube([base, m, e], r0 * 0.5, 0.012 * s, seed + i, { segments: detail ? 9 : 5, radial: detail ? 7 : 5 }));
    if (detail) {
      const tw = m.clone().add(V(Math.cos(a + 1.2) * out * 0.4, up * 0.35, Math.sin(a + 1.2) * out * 0.4));
      bark.push(tube([m, m.clone().lerp(tw, 0.5).add(V(0, 0.04 * s, 0)), tw], r0 * 0.22, 0.008 * s, seed + i + 50, { segments: 6, radial: 5 }));
      clumps.push({ c: tw.clone().add(V(0, 0.05 * s, 0)), r: h * (0.11 + rng() * 0.03) });
    }
    clumps.push({ c: e.clone().add(V(0, 0.06 * s, 0)), r: h * (0.15 + rng() * 0.03) });
    clumps.push({ c: m.clone().lerp(e, 0.6).add(V(0, 0.14 * s, 0)), r: h * 0.12 });
  }
  clumps.push({ c: fork.clone().add(V(0, h * 0.42, 0)), r: h * 0.17 });
  clumps.push({ c: fork.clone().add(V((rng() - 0.5) * h * 0.2, h * 0.3, (rng() - 0.5) * h * 0.2)), r: h * 0.15 });
  return { bark, clumps, fork };
}

/**
 * Inti tajuk: gumpalan kecil (0,58 r) berwarna daun dalam bayang, supaya
 * tajuk tidak tembus pandang dari jauh tapi tidak terlihat sebagai bola
 * gelap bersegi dari dekat (kartu daun menutupinya).
 */
function crownCores(clumps, seed, dark = '#34502a', light = '#58773c', isi = 0.58) {
  const out = [];
  clumps.forEach((cl, i) => {
    if (cl.r < 0.16) return;
    const g = blobGeometry(cl.r * isi, seed + i * 1.7, { detail: 2, amount: 0.22, squash: 0.86 });
    paintBy(g, (x, y) => _c.set(dark).lerp(_c2.set(light), THREE.MathUtils.clamp(y / (cl.r * isi) * 0.5 + 0.5, 0, 1)));
    out.push(place(g, { p: cl.c.toArray() }));
  });
  return out;
}

// --------------------------------------------------------------- hiasan

/** Kartu daun gugur rebah di tanah (atlas daun yang sama, satu draw call). */
function leafLitter(cx, cz, rng, n, rMin, rMax) {
  const LITTER = ['#a8782f', '#c8904e', '#8a6a3a', '#b5843a', '#7d8a3a', '#9a7a3e'];
  const pos = [];
  const nor = [];
  const col = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const r = rMin + Math.sqrt(rng()) * (rMax - rMin);
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    const y = 0.004 + i * 0.0003;
    const s = 0.07 + rng() * 0.05;
    const t = rng() * Math.PI * 2;
    const ux = Math.cos(t) * s * 0.5;
    const uz = Math.sin(t) * s * 0.5;
    _c.set(LITTER[Math.floor(rng() * LITTER.length)]).multiplyScalar(0.75 + rng() * 0.3);
    const cell = Math.floor(rng() * 4);
    const u0 = (cell % 2) * 0.5;
    const v0 = cell < 2 ? 0.5 : 0;
    const base = pos.length / 3;
    for (const [sa, sb, uu, vv] of [
      [-1, -1, 0, 0],
      [1, -1, 1, 0],
      [1, 1, 1, 1],
      [-1, 1, 0, 1],
    ]) {
      pos.push(x + ux * sa - uz * sb, y, z + uz * sa + ux * sb);
      nor.push(0, 1, 0);
      col.push(_c.r, _c.g, _c.b);
      uv.push(u0 + uu * 0.5, v0 + vv * 0.5);
    }
    idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const FRUIT = ['#e8924a', '#f0a35e', '#e57f3c', '#f2b46a'];
const BLUSH = new THREE.Color('#c8573a');

/** Buah aprikot di kulit tajuk. */
function fruits(out, clumps, rng, perClump = 2, min = 0.3, besar = 1) {
  for (const cl of clumps) {
    if (cl.r < min || rng() < 0.3) continue;
    for (let k = 0; k < perClump; k++) {
      let y = rng() * 1.4 - 0.7;
      const th = rng() * Math.PI * 2;
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      const n = V(Math.cos(th) * rr, y, Math.sin(th) * rr);
      const p = cl.c.clone().addScaledVector(n, cl.r * (0.82 + rng() * 0.14));
      const g = new THREE.IcosahedronGeometry((0.026 + rng() * 0.006) * besar, 1);
      // Semburat merah di sisi atas buah.
      _c2.set(FRUIT[Math.floor(rng() * FRUIT.length)]);
      paintBy(g, (gx, gy) => _c.copy(_c2).lerp(BLUSH, Math.max(0, gy / 0.03) * 0.35));
      out.push(place(g, { p: p.toArray() }));
    }
  }
}

/** Satu kuntum: lima kelopak sedikit menguncup, benang sari kuning. */
function kuntum(hex) {
  const pos = [];
  const col = [];
  const idx = [];
  _c.set(hex);
  _c2.set(hex).lerp(BLUSH, 0.3);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const at = (q, w, y) => pos.push(Math.cos(a + w) * q, y, Math.sin(a + w) * q);
    const b = pos.length / 3;
    at(0, 0, 0);
    at(0.62, -0.56, 0.1);
    at(1, -0.22, 0.24);
    at(1, 0.22, 0.24);
    at(0.62, 0.56, 0.1);
    for (let k = 0; k < 5; k++) col.push(...(k ? [_c.r, _c.g, _c.b] : [_c2.r, _c2.g, _c2.b]));
    // Dua sisi: material hiasan tidak menggambar punggungnya.
    for (const [p, q, r] of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) idx.push(b + p, b + r, b + q, b + p, b + q, b + r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** Tajuk berbunga: kuntum rapat di kulit tiap gumpalan. */
function kelopakTajuk(out, clumps, rng) {
  const jenis = MEKAR.map(kuntum);
  const naik = V(0, 1, 0);
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  for (const cl of clumps) {
    const n = Math.round(26 + 620 * cl.r * cl.r);
    for (let k = 0; k < n; k++) {
      const y = 1 - (2 * (k + rng() * 0.8)) / n;
      const th = k * 2.39996 + rng() * 0.5;
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      const arah = V(Math.cos(th) * rr, y, Math.sin(th) * rr);
      const s = 0.034 + rng() * 0.02;
      q.setFromUnitVectors(naik, arah.clone().add(V((rng() - 0.5) * 0.7, 0.15, (rng() - 0.5) * 0.7)).normalize());
      m.compose(cl.c.clone().add(V(arah.x, arah.y * 0.88, arah.z).multiplyScalar(cl.r * (0.82 + rng() * 0.2))), q, V(s, s, s));
      out.push(jenis[Math.floor(rng() * jenis.length)].clone().applyMatrix4(m));
    }
  }
}

/** Sarang burung di cabang, dengan dua telur. */
function nest(out, at) {
  const ring = new THREE.TorusGeometry(0.045, 0.017, 5, 12);
  ring.rotateX(Math.PI / 2);
  ring.scale(1, 0.75, 1);
  out.push(place(paint(ring, '#6b5233'), { p: [at.x, at.y + 0.012, at.z] }));
  const bowl = new THREE.SphereGeometry(0.043, 10, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  out.push(place(paint(bowl, '#3d2c1c'), { p: [at.x, at.y + 0.02, at.z] }));
  for (const [dx, dz] of [
    [0.012, 0.004],
    [-0.01, -0.006],
  ]) {
    const egg = new THREE.SphereGeometry(0.012, 7, 5);
    egg.scale(1, 1.25, 1);
    out.push(place(paint(egg, '#ece3cc'), { p: [at.x + dx, at.y + 0.016, at.z + dz] }));
  }
}

// --------------------------------------------------------- 12 pohon kota

const TREE_PALETTES = [
  null, // hijau daun bawaan Lorong
  ['#6f9a44', '#7fa84c', '#8db356', '#5f8a3e', '#98b85c', '#76a04a'],
  ['#4f7f3c', '#5a8a42', '#466f36', '#628f46', '#3f6a33', '#55803f'],
];

const MEKAR = ['#f7d3d0', '#f3bfc0', '#fbe6e0', '#eeb0b4', '#f9dcd4', '#f5c8c6'];
const CERAH = ['#86b04c', '#97bf58', '#a6c964', '#7aa544', '#b3d06e', '#8db852'];

/** defs: PROGRESSIVE_TREE_DEFS (pos, seed). Semua dewasa (kota pulih). */
/**
 * Pangkal sulur yang menjuntai dari tajuk: di dalam gumpalan daun di tepi
 * tajuk yang menghadap pusat kota (0, 0), supaya ujung atasnya tertutup daun.
 */
function vineAnchor(x, z, clumps) {
  const rim = clumps.filter((cl) => cl.r > 0.34 && Math.hypot(cl.c.x - x, cl.c.z - z) > 0.5);
  const near = (rim.length ? rim : clumps).reduce((a, b) => (Math.hypot(b.c.x, b.c.z) < Math.hypot(a.c.x, a.c.z) ? b : a));
  return [near.c.x, near.c.y - 0.35 * near.r, near.c.z];
}

export function buildLeafyForest(defs) {
  const bark = [];
  const leaves = [];
  const cores = [];
  const deco = [];
  const vines = []; // { pos, length }: digambar TreeSet (trees.jsx)
  for (const d of defs) {
    const [x, , z] = d.pos;
    const hs = 0.85 + ((d.seed * 13) % 30) / 100;
    const h = d.h ?? 2.75 * hs;
    const t = petaTree({ x, z, h, seed: 60 + d.seed * 7 });
    bark.push(...t.bark);
    // Pohon taman: berbunga (mekar) atau berbuah lebat (buah), daunnya cerah.
    const pal = d.mekar ? MEKAR : d.buah ? CERAH : TREE_PALETTES[d.seed % 3];
    if (d.mekar) kelopakTajuk(deco, t.clumps, makeRng(d.seed * 17 + 5));
    else leaves.push(buildFoliage(t.clumps, { seed: 90 + d.seed, density: 34, size: 0.32, ...(pal ? { greens: pal } : {}) }).cards);
    cores.push(...crownCores(t.clumps, 300 + d.seed * 9, ...(d.mekar ? ['#d99a9e', '#f3c6c2', 0.68] : d.buah ? ['#54803a', '#86ac52'] : [])));
    leaves.push(leafLitter(x, z, makeRng(d.seed * 5 + 3), 16, 0.35, 1.05));
    const rng = makeRng(d.seed * 11 + 1);
    if (d.buah) fruits(deco, t.clumps, rng, 7, 0.15, 0.95);
    else if (!d.mekar && d.seed % 2 === 0) fruits(deco, t.clumps, rng);
    if (d.seed % 4 === 2) nest(deco, t.fork.clone().add(V(0, 0.03, 0)));
    if (d.vine) vines.push({ pos: vineAnchor(x, z, t.clumps), length: d.vine });
  }
  return {
    bark: merge(bark, KEEP),
    leaves: merge(leaves, KEEP_UV),
    cores: merge(cores, KEEP),
    deco: deco.length ? merge(deco, KEEP) : null,
    vines,
  };
}

// ------------------------------------------------ pohon mati yang tumbuh lagi

/** Kulit kayu hangus: hitam di kaki, abu kecokelatan di atas, lumut di pangkal. */
function charPaint(g, seed, moss = 0.35) {
  return paintBy(g, (x, y, z, nx, ny, nz) => {
    const v = Math.sin(x * 23 + y * 9 + seed) * Math.sin(z * 19 - y * 7 + seed * 0.7);
    const streak = 0.5 + 0.5 * Math.sin(Math.atan2(nz, nx) * 7 + seed + y * 1.5);
    _c.set('#1f1814').lerp(_c2.set('#4d4339'), 0.22 + v * 0.18 + streak * 0.34);
    _c.multiplyScalar(0.7 + 0.3 * Math.min(1, Math.max(0, y) / 0.8));
    const m = moss * THREE.MathUtils.clamp(nz * 0.7 + 0.3, 0, 1) * (1 - THREE.MathUtils.smoothstep(y, 0.05, 0.75));
    _c.lerp(_c2.set('#4f6331'), m);
    return _c;
  });
}

/** Ranting muda: hijau kecokelatan, lebih terang ke ujung. */
function shootPaint(g) {
  return paintBy(g, (x, y) => _c.set('#5d5532').lerp(_c2.set('#7f8a3e'), THREE.MathUtils.clamp(y * 0.4, 0, 1)));
}

// Siluet lama (batang 1,8 + empat cabang) dipertahankan, kini sebagai tabung.
const DEAD_TRUNK = [
  [0, -0.06, 0],
  [0.015, 0.6, 0.01],
  [-0.01, 1.2, -0.015],
  [0.02, 1.8, 0],
];
const DEAD_BRANCHES = [
  { p: [[0.02, 1.08, 0], [0.24, 1.42, 0], [0.465, 1.83, 0]], r0: 0.055, r1: 0.022, shoot: true },
  { p: [[-0.03, 0.95, 0.03], [-0.2, 1.24, 0.08], [-0.388, 1.554, 0.126]], r0: 0.045, r1: 0.018, shoot: true },
  // Cabang atas yang patah: tidak bertunas di ujung.
  { p: [[0.03, 1.44, -0.1], [0.08, 1.7, -0.18], [0.129, 1.959, -0.26]], r0: 0.035, r1: 0.016, shoot: false },
  { p: [[0.25, 1.44, 0.02], [0.4, 1.6, 0.1], [0.526, 1.753, 0.074]], r0: 0.025, r1: 0.012, shoot: true },
];
const YOUNG = ['#8fb34d', '#a2c45a', '#7fa646', '#b4c765', '#6e9c43', '#a08a4c'];
const vec = (a) => V(a[0], a[1], a[2]);

function trunkAxisAt(y) {
  for (let i = 0; i < DEAD_TRUNK.length - 1; i++) {
    const a = DEAD_TRUNK[i];
    const b = DEAD_TRUNK[i + 1];
    if (y <= b[1] || i === DEAD_TRUNK.length - 2) {
      const t = THREE.MathUtils.clamp((y - a[1]) / (b[1] - a[1]), 0, 1);
      return V(a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t);
    }
  }
  return V(0, y, 0);
}

/**
 * defs: DEAD_TREE_DEFS ({ pos, rot, scale, lean }). Tiap pohon dapat
 * kekuatan tumbuh sendiri (vigor), jadi ada yang baru bertunas dan ada
 * yang tajuk mudanya sudah lebat.
 */
export function buildRevivedDeadTrees(defs, { bare = false } = {}) {
  const bark = [];
  const leaves = [];
  const deco = [];
  defs.forEach((d, i) => {
    const rng = makeRng(400 + i * 17);
    const vigor = 0.45 + 0.55 * (((i * 37) % 11) / 10);
    _e.set(0, d.rot, d.lean);
    _q.setFromEuler(_e);
    _m.compose(_p.set(d.pos[0], d.pos[1], d.pos[2]), _q, _s.setScalar(d.scale));
    const world = _m.clone();
    const local = [];
    const clumps = [];
    const addClump = (c, r) => clumps.push({ c: c.applyMatrix4(world), r: r * d.scale });

    // bare: batang dan cabang hangus dari model Blender (pohon-mati), di sini
    // hanya tunas, daun dan bunga.
    if (!bare) local.push(charPaint(taperedTube(DEAD_TRUNK.map(vec), 0.14, 0.055, { segments: 14, radial: 9, lump: 0.12 }), i * 3.1));
    for (const b of DEAD_BRANCHES) {
      if (!bare) local.push(charPaint(taperedTube(b.p.map(vec), b.r0, b.r1, { segments: 7, radial: 6, lump: 0.08 }), i * 3.1 + 1, 0.15));
      if (!b.shoot) continue;
      const tip = vec(b.p[2]);
      const dir = tip.clone().sub(vec(b.p[1])).normalize();
      const end = tip.clone().addScaledVector(dir, 0.18 + 0.12 * vigor).add(V(0, 0.12, 0));
      local.push(shootPaint(taperedTube([tip, tip.clone().lerp(end, 0.5).add(V(0, 0.03, 0)), end], 0.016, 0.006, { segments: 5, radial: 5, lump: 0.02 })));
      addClump(end.clone(), 0.2 + 0.12 * vigor);
      addClump(tip.clone().lerp(end, 0.4).add(V(0.05, 0.02, -0.04)), 0.13 + 0.06 * vigor);
      addClump(vec(b.p[1]).add(V(0, 0.08, 0)), 0.11 + 0.07 * vigor);
      addClump(vec(b.p[0]).lerp(vec(b.p[1]), 0.5).add(V(0, 0.06, 0)), 0.08 + 0.05 * vigor);
    }
    // Pohon yang paling kuat sudah punya tajuk muda di sekitar puncak patah.
    if (vigor > 0.7) {
      addClump(V(0.05, 1.86, -0.02), 0.2);
      addClump(V(-0.12, 1.72, 0.1), 0.15);
    }
    // Tunas epikormik: berkas daun muda yang menempel di sepanjang batang.
    const tufts = Math.round(4 + 6 * vigor);
    for (let k = 0; k < tufts; k++) {
      const y = 0.32 + ((k + rng()) / tufts) * 1.3;
      const a = rng() * Math.PI * 2;
      const rad = 0.14 + (0.055 - 0.14) * (y / 1.8) + 0.04;
      addClump(trunkAxisAt(y).add(V(Math.cos(a) * rad, 0, Math.sin(a) * rad)), 0.09 + 0.07 * rng() * vigor + 0.02);
    }
    // Tunas di pangkal batang.
    const sprouts = 2 + Math.round(2 * vigor);
    for (let k = 0; k < sprouts; k++) {
      const a = (k / sprouts) * Math.PI * 2 + rng() * 0.8;
      const start = V(Math.cos(a) * 0.11, 0.03, Math.sin(a) * 0.11);
      const end = V(Math.cos(a) * 0.22, 0.26 + rng() * 0.12, Math.sin(a) * 0.22);
      local.push(shootPaint(taperedTube([start, start.clone().lerp(end, 0.5).add(V(0, 0.02, 0)), end], 0.012, 0.005, { segments: 4, radial: 5, lump: 0.02 })));
      addClump(end.clone(), 0.075 + 0.03 * vigor);
    }
    for (const g of local) bark.push(g.applyMatrix4(world));
    leaves.push(buildFoliage(clumps, { seed: 700 + i, density: 36, size: 0.16 * d.scale, greens: YOUNG }).cards);
    // Bunga aprikot pertama di sebagian pohon.
    if (i % 3 === 0) {
      const tips = clumps.filter((c) => c.r > 0.12 * d.scale);
      for (let k = 0; k < 7 && tips.length; k++) {
        const cl = tips[k % tips.length];
        const n = V(rng() - 0.5, rng() * 0.8, rng() - 0.5).normalize();
        const p = cl.c.clone().addScaledVector(n, cl.r * 0.95);
        const f = flowerHeadGeometry(k % 2 ? '#f7dde0' : '#f2c4cc', '#f2c25a').clone();
        deco.push(place(f, { p: p.toArray(), r: [rng() - 0.5, rng() * 6.28, rng() - 0.5], s: 0.026 * d.scale }));
      }
    }
  });
  return {
    bark: merge(bark, KEEP),
    leaves: merge(leaves, KEEP_UV),
    deco: deco.length ? merge(deco, KEEP) : null,
  };
}

// -------------------------------------------- tunggul dengan pohon muda

/** defs: { pos, stumpH, rot } (posisi tunggul pohon tumbang era kering). */
export function buildRevivedStumps(defs, { bare = false } = {}) {
  const bark = [];
  const leaves = [];
  const deco = [];
  defs.forEach((d, i) => {
    const rng = makeRng(900 + i * 13);
    const h = d.stumpH;
    _e.set(0, d.rot ?? 0, 0);
    _q.setFromEuler(_e);
    _m.compose(_p.set(d.pos[0], 0, d.pos[2]), _q, _s.setScalar(1));
    const world = _m.clone();
    const local = [];
    const clumps = [];
    const addClump = (c, r) => clumps.push({ c: c.applyMatrix4(world), r });
    // bare: tunggul, serpihan dan jamur dari model Blender (pohon-mati).
    if (!bare) local.push(charPaint(taperedTube([V(0, -0.04, 0), V(0.01, h * 0.5, 0), V(0, h, 0.01)], 0.2, 0.15, { segments: 6, radial: 10, lump: 0.14 }), i + 11, 0.7));
    // Serpihan patahan di bibir tunggul.
    for (let k = 0; k < (bare ? 0 : 3); k++) {
      const a = (k / 3) * Math.PI * 2 + rng();
      const cone = new THREE.ConeGeometry(0.05 + rng() * 0.02, 0.12 + rng() * 0.06, 4);
      place(cone, { p: [Math.cos(a) * 0.1, h + 0.05, Math.sin(a) * 0.1], r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3] });
      local.push(charPaint(cone, i + k));
    }
    // Pohon muda dari dalam tunggul.
    const top = V(0.05, h + 0.78, -0.03);
    const mid = V(0.01, h + 0.36, 0.0);
    local.push(paint(taperedTube([V(0.02, h - 0.05, 0.01), mid, top], 0.034, 0.012, { segments: 8, radial: 6, lump: 0.05 }), '#5a4a32'));
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + rng() * 0.6;
      const from = mid.clone().lerp(top, 0.2 + k * 0.25);
      const to = from.clone().add(V(Math.cos(a) * 0.22, 0.12, Math.sin(a) * 0.22));
      local.push(shootPaint(taperedTube([from, from.clone().lerp(to, 0.5).add(V(0, 0.03, 0)), to], 0.012, 0.005, { segments: 4, radial: 5, lump: 0.02 })));
      addClump(to.clone(), 0.13 + rng() * 0.04);
    }
    addClump(top.clone().add(V(0, 0.06, 0)), 0.19);
    addClump(V(Math.cos(i) * 0.19, h * 0.55, Math.sin(i) * 0.19), 0.08);
    // Jamur kuping di sisi tunggul.
    for (let k = 0; k < (bare ? 0 : 3); k++) {
      const a = rng() * Math.PI * 2;
      const shelf = new THREE.CylinderGeometry(0.055, 0.05, 0.016, 10, 1, false, 0, Math.PI);
      paintBy(shelf, (x, y) => _c.set('#b68a55').lerp(_c2.set('#e2c79a'), THREE.MathUtils.clamp(y * 40 + 0.5, 0, 1)));
      place(shelf, { p: [Math.cos(a) * 0.17, 0.1 + k * h * 0.22, Math.sin(a) * 0.17], r: [0, -a + Math.PI / 2, 0] });
      deco.push(shelf.applyMatrix4(world));
    }
    for (const g of local) bark.push(g.applyMatrix4(world));
    leaves.push(buildFoliage(clumps, { seed: 950 + i, density: 30, size: 0.13, greens: YOUNG }).cards);
  });
  return {
    bark: merge(bark, KEEP),
    leaves: merge(leaves, KEEP_UV),
    deco: deco.length ? merge(deco, KEEP) : null,
  };
}

/** Lepas semua geometri hasil build*. */
export function disposeTreeSet(set) {
  if (!set) return;
  set.bark?.dispose();
  set.leaves?.dispose();
  set.cores?.dispose();
  set.deco?.dispose();
}
