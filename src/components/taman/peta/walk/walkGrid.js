/**
 * Peta tabrakan mode jalan kaki, dibuat otomatis dari isi scene.
 *
 * Scene Peta berisi ±3.600 mesh yang ditulis tangan; menggambar ulang
 * dinding tabrakan untuk semuanya tidak mungkin dirawat. Jadi rintangan
 * dibaca dari geometri yang memang terlihat:
 *
 *   1. Kumpulkan mesh yang terlihat dan padat (bukan transparan tipis,
 *      bukan kotak klik tak terlihat), lewati yang ditandai
 *      userData.walkIgnore (tanah pulau, air, langit). Objek bertanda
 *      userData.walkActor (warga, kucing) jadi lingkaran tabrakan yang
 *      ikut bergerak, bukan bagian grid.
 *   2. Tunggu sebentar, bandingkan matriks dunia: yang berpindah (burung,
 *      daun jatuh, kucing) dibuang, yang diam atau hanya bergoyang di
 *      tempat dipakai.
 *   3. Tiap segitiga yang menembus pita [tanah + stepHeight, tanah +
 *      headroom] ditandai di grid 2D sel 0,1 unit. Segitiga besar dipecah
 *      dulu supaya dinding miring tidak menutup kotak pembatasnya.
 *   4. Grid diubah jadi medan jarak bertanda (SDF, Felzenszwalb), jadi
 *      tabrakan cukup "dorong keluar sepanjang gradien": meluncur mulus
 *      di sepanjang dinding, termasuk yang miring.
 *
 * Semua dikerjakan sebagai generator yang dicicil per frame (anggaran
 * beberapa ms), selama kamera turun, jadi tidak ada patah-patah.
 */
import * as THREE from 'three';
import { ISLAND_FLAT_R, islandGroundY } from '../PetaIsland';

export const GRID_CELL = 0.1;
// 40: termasuk Kepulauan Kereta Kenangan di seberang selat (sampai ±38).
export const GRID_HALF = 40;
const N = Math.round((GRID_HALF * 2) / GRID_CELL);

// Segitiga yang lebih lebar dari ini = tanah/langit/air, bukan rintangan.
const BIG_TRI = 10;
// Potongan segitiga ditandai lewat kotak pembatasnya setelah sekecil ini.
const PIECE = 0.2;
const MAX_DEPTH = 12;
// Gerak selama jeda pengamatan: lebih dari ini = benda berpindah.
const MOVE_EPS = 0.06;
const ROT_EPS = 0.15;
const SETTLE_MS = 350;
// Tanah terendah di sekitar pulau (dasar pantai), untuk tolak cepat.
const GROUND_MIN = -1.9;

const SKIP_NAMES = new Set(['town-batch', 'town-pool']);
const FLAT_R2 = ISLAND_FLAT_R * ISLAND_FLAT_R;
const INF = 1e20;

export function createWalkGrid() {
  return {
    n: N,
    cell: GRID_CELL,
    half: GRID_HALF,
    occ: new Uint8Array(N * N),
    sdf: null,
    actors: [],
    ready: false,
    stats: null,
  };
}

function solidMaterial(m) {
  if (!m || m.visible === false || m.colorWrite === false) return false;
  if (m.blending === THREE.AdditiveBlending) return false;
  if (m.transparent && (m.opacity < 0.55 || m.depthWrite === false)) return false;
  return true;
}

function collect(root, out, actors) {
  const visit = (o) => {
    const ud = o.userData;
    if (ud && ud.walkIgnore) return;
    // Pelaku (warga, kucing) dicatat walau sedang tak terlihat, misalnya
    // warga yang malam ini di dalam rumah: avoidActors melewatinya selama
    // tersembunyi dan menghitungnya lagi begitu ia keluar.
    if (ud && ud.walkActor) {
      actors.push({ o, r: ud.walkActor });
      return;
    }
    if (!o.visible) return;
    if (SKIP_NAMES.has(o.name)) return;
    if (o.isMesh && !o.isSkinnedMesh && o.geometry?.attributes?.position) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.some(solidMaterial)) {
        out.push({
          o,
          m: o.matrixWorld.clone(),
          v: o.isInstancedMesh ? o.instanceMatrix.version : 0,
        });
      }
    }
    const ch = o.children;
    for (let i = 0; i < ch.length; i++) visit(ch[i]);
  };
  visit(root);
}

const ROT_IDX = [0, 1, 2, 4, 5, 6, 8, 9, 10];
function movedBetween(a, b) {
  const ae = a.elements;
  const be = b.elements;
  if (Math.abs(ae[12] - be[12]) > MOVE_EPS || Math.abs(ae[14] - be[14]) > MOVE_EPS) return true;
  for (let k = 0; k < ROT_IDX.length; k++) {
    const i = ROT_IDX[k];
    if (Math.abs(ae[i] - be[i]) > ROT_EPS) return true;
  }
  return false;
}

function markRect(occ, x0, x1, z0, z1) {
  let i0 = Math.floor((x0 + GRID_HALF) / GRID_CELL);
  let i1 = Math.floor((x1 + GRID_HALF) / GRID_CELL);
  let j0 = Math.floor((z0 + GRID_HALF) / GRID_CELL);
  let j1 = Math.floor((z1 + GRID_HALF) / GRID_CELL);
  if (i1 < 0 || j1 < 0 || i0 >= N || j0 >= N) return;
  if (i0 < 0) i0 = 0;
  if (j0 < 0) j0 = 0;
  if (i1 >= N) i1 = N - 1;
  if (j1 >= N) j1 = N - 1;
  for (let j = j0; j <= j1; j++) {
    const row = j * N;
    for (let i = i0; i <= i1; i++) occ[row + i] = 1;
  }
}

// Tandai bagian segitiga yang berada di pita [lo, hi]. Dipecah di sisi
// terpanjang (proyeksi xz) sampai potongannya kecil.
function markTri(occ, ax, ay, az, bx, by, bz, cx, cy, cz, lo, hi, depth) {
  const minY = Math.min(ay, by, cy);
  const maxY = Math.max(ay, by, cy);
  if (maxY < lo || minY > hi) return;
  const x0 = Math.min(ax, bx, cx);
  const x1 = Math.max(ax, bx, cx);
  const z0 = Math.min(az, bz, cz);
  const z1 = Math.max(az, bz, cz);
  if ((x1 - x0 <= PIECE && z1 - z0 <= PIECE) || depth >= MAX_DEPTH) {
    markRect(occ, x0, x1, z0, z1);
    return;
  }
  const ab = (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
  const bc = (bx - cx) * (bx - cx) + (bz - cz) * (bz - cz);
  const ca = (cx - ax) * (cx - ax) + (cz - az) * (cz - az);
  const d = depth + 1;
  if (ab >= bc && ab >= ca) {
    const mx = (ax + bx) * 0.5;
    const my = (ay + by) * 0.5;
    const mz = (az + bz) * 0.5;
    markTri(occ, ax, ay, az, mx, my, mz, cx, cy, cz, lo, hi, d);
    markTri(occ, mx, my, mz, bx, by, bz, cx, cy, cz, lo, hi, d);
  } else if (bc >= ca) {
    const mx = (bx + cx) * 0.5;
    const my = (by + cy) * 0.5;
    const mz = (bz + cz) * 0.5;
    markTri(occ, ax, ay, az, bx, by, bz, mx, my, mz, lo, hi, d);
    markTri(occ, ax, ay, az, mx, my, mz, cx, cy, cz, lo, hi, d);
  } else {
    const mx = (cx + ax) * 0.5;
    const my = (cy + ay) * 0.5;
    const mz = (cz + az) * 0.5;
    markTri(occ, ax, ay, az, bx, by, bz, mx, my, mz, lo, hi, d);
    markTri(occ, mx, my, mz, bx, by, bz, cx, cy, cz, lo, hi, d);
  }
}

const _inst = new THREE.Matrix4();
const _world = new THREE.Matrix4();

/**
 * Tandai satu mesh (atau satu instance) dengan matriks dunia `mw`.
 * Generator: berhenti sejenak tiap ~1.500 segitiga supaya pemanggil bisa
 * menjaga anggaran waktu per frame.
 */
function* rasterize(grid, geometry, mw, opts, buf) {
  const pos = geometry.attributes.position;
  const count = pos.count;
  if (buf.w.length < count * 3) buf.w = new Float32Array(count * 3 * 1.5);
  const w = buf.w;
  const e = mw.elements;
  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = i * 3;
    w[k] = e[0] * x + e[4] * y + e[8] * z + e[12];
    w[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    w[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
  const index = geometry.index;
  const start = Math.max(0, geometry.drawRange.start);
  const total = index ? index.count : count;
  const end = Math.min(total, start + geometry.drawRange.count);
  const occ = grid.occ;
  const { stepHeight, headroom } = opts;
  const globalLo = GROUND_MIN + stepHeight;
  const globalHi = headroom;
  let since = 0;
  for (let t = start; t + 2 < end; t += 3) {
    const a = (index ? index.getX(t) : t) * 3;
    const b = (index ? index.getX(t + 1) : t + 1) * 3;
    const c = (index ? index.getX(t + 2) : t + 2) * 3;
    const ay = w[a + 1];
    const by = w[b + 1];
    const cy = w[c + 1];
    const maxY = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
    const minY = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
    if (maxY < globalLo || minY > globalHi) continue;
    const ax = w[a];
    const az = w[a + 2];
    const bx = w[b];
    const bz = w[b + 2];
    const cx = w[c];
    const cz = w[c + 2];
    if (Math.max(ax, bx, cx) - Math.min(ax, bx, cx) > BIG_TRI) continue;
    if (Math.max(az, bz, cz) - Math.min(az, bz, cz) > BIG_TRI) continue;
    const mx = (ax + bx + cx) / 3;
    const mz = (az + bz + cz) / 3;
    const g = mx * mx + mz * mz <= FLAT_R2 ? 0 : islandGroundY(mx, mz);
    markTri(occ, ax, ay, az, bx, by, bz, cx, cy, cz, g + stepHeight, g + headroom, 0);
    grid.stats.tris++;
    if (++since >= 1500) {
      since = 0;
      yield;
    }
  }
}

// Transformasi jarak Euclid 1D (Felzenszwalb & Huttenlocher).
function edt1d(f, d, v, z, n) {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q++) {
    let p = v[k];
    let s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p);
    while (s <= z[k]) {
      k--;
      p = v[k];
      s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const p = v[k];
    d[q] = (q - p) * (q - p) + f[p];
  }
}

// Jarak kuadrat (dalam sel) ke sel bernilai 0 terdekat, di tempat.
function* edt2d(g) {
  const f = new Float64Array(N);
  const d = new Float64Array(N);
  const v = new Int32Array(N);
  const z = new Float64Array(N + 1);
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) f[y] = g[y * N + x];
    edt1d(f, d, v, z, N);
    for (let y = 0; y < N; y++) g[y * N + x] = d[y];
    if ((x & 63) === 63) yield;
  }
  for (let y = 0; y < N; y++) {
    const row = y * N;
    for (let x = 0; x < N; x++) f[x] = g[row + x];
    edt1d(f, d, v, z, N);
    for (let x = 0; x < N; x++) g[row + x] = d[x];
    if ((y & 63) === 63) yield;
  }
}

/**
 * Bangun grid dari subtree `root`. Generator: panggil next() berulang
 * sampai done; tiap yield = titik aman untuk berhenti sampai frame
 * berikutnya.
 */
export function* buildWalkGrid(grid, root, opts) {
  const t0 = performance.now();
  grid.ready = false;
  grid.occ.fill(0);
  grid.stats = { meshes: 0, moving: 0, tris: 0, ms: 0 };

  const cands = [];
  grid.actors = [];
  collect(root, cands, grid.actors);
  yield;
  // Jeda pengamatan: biarkan animasi berjalan beberapa frame.
  const waitUntil = performance.now() + SETTLE_MS;
  while (performance.now() < waitUntil) yield;

  const buf = { w: new Float32Array(3 * 4096) };
  for (const c of cands) {
    const o = c.o;
    if (!o.parent) continue; // dilepas React selama jeda
    if (movedBetween(c.m, o.matrixWorld)) {
      grid.stats.moving++;
      continue;
    }
    if (o.isInstancedMesh) {
      if (o.instanceMatrix.version !== c.v) {
        grid.stats.moving++;
        continue;
      }
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, _inst);
        _world.multiplyMatrices(o.matrixWorld, _inst);
        yield* rasterize(grid, o.geometry, _world, opts, buf);
      }
    } else {
      yield* rasterize(grid, o.geometry, o.matrixWorld, opts, buf);
    }
    grid.stats.meshes++;
  }

  // Medan jarak bertanda: positif di ruang bebas (jarak ke rintangan),
  // negatif di dalam rintangan (jarak ke ruang bebas).
  const outside = new Float64Array(N * N);
  const inside = new Float64Array(N * N);
  const occ = grid.occ;
  for (let i = 0; i < N * N; i++) {
    outside[i] = occ[i] ? 0 : INF;
    inside[i] = occ[i] ? INF : 0;
  }
  yield;
  yield* edt2d(outside);
  yield* edt2d(inside);
  const sdf = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    sdf[i] = occ[i]
      ? -(Math.sqrt(inside[i]) - 0.5) * GRID_CELL
      : (Math.sqrt(outside[i]) - 0.5) * GRID_CELL;
  }
  grid.sdf = sdf;
  grid.ready = true;
  grid.stats.ms = Math.round(performance.now() - t0);
}

/** Jarak bertanda (unit dunia) di (x, z), interpolasi bilinear. */
export function sampleSdf(grid, x, z) {
  const s = grid.sdf;
  if (!s) return 99;
  const fx = (x + GRID_HALF) / GRID_CELL - 0.5;
  const fz = (z + GRID_HALF) / GRID_CELL - 0.5;
  const i = Math.floor(fx);
  const j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 99;
  const tx = fx - i;
  const tz = fz - j;
  const k = j * N + i;
  const top = s[k] + (s[k + 1] - s[k]) * tx;
  const bot = s[k + N] + (s[k + N + 1] - s[k + N]) * tx;
  return top + (bot - top) * tz;
}

/**
 * Geser (x, z) sejauh (dx, dz) sambil menjauhi rintangan. Hasil ditulis
 * ke `out`. Langkah dipecah kecil supaya tidak menembus dinding tipis.
 */
export function moveInGrid(grid, x, z, dx, dz, radius, out) {
  const len = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(len / 0.05));
  const sx = dx / steps;
  const sz = dz / steps;
  let px = x;
  let pz = z;
  for (let s = 0; s < steps; s++) {
    let nx = px + sx;
    let nz = pz + sz;
    for (let it = 0; it < 4; it++) {
      const d = sampleSdf(grid, nx, nz);
      if (d >= radius) break;
      const h = GRID_CELL;
      let gx = sampleSdf(grid, nx + h, nz) - sampleSdf(grid, nx - h, nz);
      let gz = sampleSdf(grid, nx, nz + h) - sampleSdf(grid, nx, nz - h);
      const gl = Math.hypot(gx, gz);
      if (gl < 1e-6) {
        nx = px;
        nz = pz;
        break;
      }
      gx /= gl;
      gz /= gl;
      const push = radius - d + 0.002;
      nx += gx * push;
      nz += gz * push;
    }
    px = nx;
    pz = nz;
  }
  out.x = px;
  out.z = pz;
  return out;
}

/**
 * Dorong (x, z) keluar dari lingkaran warga/kucing (posisi dunia saat
 * ini), lalu rapikan lagi terhadap grid. Hasil di `out`.
 */
export function avoidActors(grid, x, z, radius, out) {
  let px = x;
  let pz = z;
  let hit = false;
  for (const a of grid.actors) {
    const o = a.o;
    if (!o.parent || !o.visible) continue;
    const e = o.matrixWorld.elements;
    const dx = px - e[12];
    const dz = pz - e[14];
    const d = Math.hypot(dx, dz);
    const min = radius + a.r;
    if (d < min && d > 1e-4) {
      px = e[12] + (dx / d) * min;
      pz = e[14] + (dz / d) * min;
      hit = true;
    }
  }
  if (hit) return moveInGrid(grid, px, pz, 0, 0, radius, out);
  out.x = px;
  out.z = pz;
  return out;
}

/** Titik bebas terdekat dari (x, z), dicari melingkar sampai maxR. */
export function findFreeSpot(grid, x, z, radius, maxR = 4, accept = null) {
  const ok = (px, pz) => sampleSdf(grid, px, pz) >= radius + 0.03 && (!accept || accept(px, pz));
  if (ok(x, z)) return { x, z };
  for (let r = 0.1; r <= maxR; r += 0.1) {
    const steps = Math.max(8, Math.ceil((Math.PI * 2 * r) / 0.1));
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      if (ok(px, pz)) return { x: px, z: pz };
    }
  }
  return { x, z };
}
