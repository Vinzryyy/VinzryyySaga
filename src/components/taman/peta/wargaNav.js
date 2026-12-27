/**
 * Jalan warga di Peta: A* di peta rintangan yang dibakar dari scene
 * (wargaNav.data.js), lalu dirapikan jadi beberapa titik belok. Dengan ini
 * warga bisa berangkat dari mana pun ke titik singgah mana pun, pulang ke
 * pintu rumahnya dan keluar lagi kapan pun jadwalnya berubah, tanpa rute
 * yang ditulis tangan.
 *
 * - Jarak ke rintangan dihitung sekali saat pertama dipakai (transformasi
 *   jarak Felzenszwalb, ±10 ms). Di luar r 13,9 (tepi data) dianggap buntu.
 * - A* berjalan langsung di grid 0,1 unit (grid kasar 0,2 menutup celah
 *   sempit antar rumah timur). Biaya naik di dekat dinding, jadi jalur
 *   lebih suka lewat tengah jalan; celah sempit tetap bisa dilewati sampai
 *   PASS.
 * - Hasilnya ditarik lurus (string pulling) memakai grid halus: titik
 *   belok hanya di tempat yang memang perlu belok.
 * - Hasil disimpan (cache) per pasangan titik, karena rute harian berulang.
 *
 * Tidak bergantung three.js, jadi bisa diuji di Node.
 */
import { NAV_RLE } from './wargaNav.data.js';

const HALF = 14;
const CELL = 0.1;
const N = 280;
const SHORE_R = 13.9;
const K = 1;
const M = N / K;
const CC = CELL * K;
// Jarak bebas minimum untuk lewat (celah antar rumah timur ±0,16).
const PASS = 0.15;
// Di atas jarak ini biaya jalan normal; di bawahnya makin mahal.
const COMFY = 0.36;
// Garis lurus sah kalau jarak bebas sepanjang garis ≥ ini.
const LOS = 0.16;
// Dekat ujung (titik singgah di sebelah bangku, pintu, kios) cukup tidak
// menembus rintangan.
const END_RELAX = 0.45;
const INF = 1e20;
const CACHE_MAX = 800;

// Ukuran peta, dipakai juga oleh wargaNavBake.js (dev).
export { HALF as NAV_HALF, CELL as NAV_CELL, N as NAV_N };

let nav = null;
const cache = new Map();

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

function build() {
  const occ = new Uint8Array(N * N);
  NAV_RLE.split('|').forEach((row, j) => {
    let i = 0;
    row.split('.').forEach((x, k) => {
      const len = parseInt(x, 36);
      if (k % 2) occ.fill(1, j * N + i, j * N + i + len);
      i += len;
    });
  });
  for (let j = 0; j < N; j++) {
    const z = -HALF + (j + 0.5) * CELL;
    for (let i = 0; i < N; i++) {
      const x = -HALF + (i + 0.5) * CELL;
      if (x * x + z * z > SHORE_R * SHORE_R) occ[j * N + i] = 1;
    }
  }
  const g = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) g[i] = occ[i] ? 0 : INF;
  const f = new Float64Array(N);
  const d = new Float64Array(N);
  const v = new Int32Array(N);
  const zz = new Float64Array(N + 1);
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) f[y] = g[y * N + x];
    edt1d(f, d, v, zz, N);
    for (let y = 0; y < N; y++) g[y * N + x] = d[y];
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) f[x] = g[y * N + x];
    edt1d(f, d, v, zz, N);
    for (let x = 0; x < N; x++) g[y * N + x] = d[x];
  }
  const dist = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) dist[i] = occ[i] ? 0 : Math.max(0, Math.sqrt(g[i]) - 0.5) * CELL;
  const cdist = new Float32Array(M * M);
  for (let J = 0; J < M; J++) {
    for (let I = 0; I < M; I++) {
      let mn = INF;
      for (let dj = 0; dj < K; dj++) {
        for (let di = 0; di < K; di++) {
          const c = dist[(J * K + dj) * N + I * K + di];
          if (c < mn) mn = c;
        }
      }
      cdist[J * M + I] = mn;
    }
  }
  nav = { dist, cdist, asli: null };
}

/**
 * Halangan sementara di luar data yang dibakar (meja panjang cerita Tas Pos):
 * kotak { x, z, rot, hu, hv } setengah ukuran, atau null untuk melepasnya.
 */
export function halangi(kotak) {
  if (!kotak && !nav?.asli) return;
  ensure();
  nav.asli ??= nav.dist.slice();
  nav.dist.set(nav.asli);
  if (kotak) {
    const c = Math.cos(kotak.rot);
    const s = Math.sin(kotak.rot);
    for (let j = 0; j < N; j++) {
      const dz = -HALF + (j + 0.5) * CELL - kotak.z;
      if (Math.abs(dz) > 4) continue;
      for (let i = 0; i < N; i++) {
        const dx = -HALF + (i + 0.5) * CELL - kotak.x;
        if (Math.abs(dx) > 4) continue;
        const u = Math.max(0, Math.abs(dx * c - dz * s) - kotak.hu);
        const v = Math.max(0, Math.abs(dx * s + dz * c) - kotak.hv);
        const k = j * N + i;
        nav.dist[k] = Math.min(nav.dist[k], Math.hypot(u, v));
      }
    }
  }
  nav.cdist.set(nav.dist);
  cache.clear();
}

function ensure() {
  if (!nav) build();
  return nav;
}

/** Jarak bebas (unit dunia) dari rintangan terdekat di (x, z). */
export function clearanceAt(x, z) {
  const { dist } = ensure();
  const i = Math.floor((x + HALF) / CELL);
  const j = Math.floor((z + HALF) / CELL);
  if (i < 0 || j < 0 || i >= N || j >= N) return 0;
  return dist[j * N + i];
}

function lineClear(ax, az, bx, bz, relaxA, relaxB) {
  const len = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.ceil(len / 0.05));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const x = ax + (bx - ax) * t;
    const z = az + (bz - az) * t;
    const da = t * len;
    const db = (1 - t) * len;
    const need = (relaxA && da < END_RELAX) || (relaxB && db < END_RELAX) ? 0.04 : LOS;
    if (clearanceAt(x, z) < need) return false;
  }
  return true;
}

const cellOf = (x, z) => {
  const I = Math.floor((x + HALF) / CC);
  const J = Math.floor((z + HALF) / CC);
  return I < 0 || J < 0 || I >= M || J >= M ? -1 : J * M + I;
};
const cx = (c) => -HALF + ((c % M) + 0.5) * CC;
const cz = (c) => -HALF + (Math.floor(c / M) + 0.5) * CC;

// Sel kasar yang bisa dilewati terdekat dari (x, z), lebih suka yang
// terlihat lurus dari titik itu.
function snap(x, z) {
  const { cdist } = nav;
  const c0 = cellOf(x, z);
  if (c0 >= 0 && cdist[c0] >= PASS) return c0;
  const I0 = Math.floor((x + HALF) / CC);
  const J0 = Math.floor((z + HALF) / CC);
  let best = -1;
  let bestD = INF;
  for (let r = 1; r <= 9; r++) {
    for (let J = J0 - r; J <= J0 + r; J++) {
      for (let I = I0 - r; I <= I0 + r; I++) {
        if (Math.max(Math.abs(I - I0), Math.abs(J - J0)) !== r) continue;
        if (I < 0 || J < 0 || I >= M || J >= M) continue;
        const c = J * M + I;
        if (cdist[c] < PASS) continue;
        const d = Math.hypot(cx(c) - x, cz(c) - z) + (lineClear(x, z, cx(c), cz(c), true, false) ? 0 : 1);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
    }
    if (best >= 0 && bestD < r * CC + 0.3) break;
  }
  return best;
}

// Antrean prioritas (heap biner) atas indeks sel.
const heapIdx = new Int32Array(M * M * 4);
const heapKey = new Float64Array(M * M * 4);
const gScore = new Float64Array(M * M);
const came = new Int32Array(M * M);
const closed = new Uint8Array(M * M);
const NB = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

function astar(s, g) {
  const { cdist } = nav;
  gScore.fill(INF);
  closed.fill(0);
  came.fill(-1);
  let size = 0;
  const push = (idx, key) => {
    let i = size++;
    heapIdx[i] = idx;
    heapKey[i] = key;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapKey[p] <= heapKey[i]) break;
      const ti = heapIdx[p];
      const tk = heapKey[p];
      heapIdx[p] = heapIdx[i];
      heapKey[p] = heapKey[i];
      heapIdx[i] = ti;
      heapKey[i] = tk;
      i = p;
    }
  };
  const pop = () => {
    const top = heapIdx[0];
    size--;
    heapIdx[0] = heapIdx[size];
    heapKey[0] = heapKey[size];
    let i = 0;
    for (;;) {
      const l = i * 2 + 1;
      const r = l + 1;
      let m = i;
      if (l < size && heapKey[l] < heapKey[m]) m = l;
      if (r < size && heapKey[r] < heapKey[m]) m = r;
      if (m === i) break;
      const ti = heapIdx[m];
      const tk = heapKey[m];
      heapIdx[m] = heapIdx[i];
      heapKey[m] = heapKey[i];
      heapIdx[i] = ti;
      heapKey[i] = tk;
      i = m;
    }
    return top;
  };
  const gx = g % M;
  const gy = Math.floor(g / M);
  const h = (c) => {
    const dx = Math.abs((c % M) - gx);
    const dy = Math.abs(Math.floor(c / M) - gy);
    return (Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)) * CC;
  };
  gScore[s] = 0;
  push(s, h(s));
  while (size > 0) {
    const c = pop();
    if (c === g) break;
    if (closed[c]) continue;
    closed[c] = 1;
    const I = c % M;
    const J = Math.floor(c / M);
    for (let k = 0; k < 8; k++) {
      const nI = I + NB[k][0];
      const nJ = J + NB[k][1];
      if (nI < 0 || nJ < 0 || nI >= M || nJ >= M) continue;
      const nc = nJ * M + nI;
      if (closed[nc] || cdist[nc] < PASS) continue;
      // Diagonal tidak memotong sudut rintangan.
      if (k >= 4 && (cdist[J * M + nI] < PASS || cdist[nJ * M + I] < PASS)) continue;
      const tight = Math.max(0, COMFY - cdist[nc]) / COMFY;
      const ng = gScore[c] + NB[k][2] * CC * (1 + 2.4 * tight * tight);
      if (ng < gScore[nc]) {
        gScore[nc] = ng;
        came[nc] = c;
        push(nc, ng + h(nc));
      }
    }
  }
  if (gScore[g] >= INF) return null;
  const cells = [];
  for (let c = g; c !== -1; c = came[c]) cells.push(c);
  return cells.reverse();
}

/**
 * Jalur dari (ax, az) ke (bx, bz): daftar titik [x, z] tanpa titik awal,
 * diakhiri tepat di tujuan. Tidak ada jalan → langsung ke tujuan.
 */
export function findPath(ax, az, bx, bz) {
  ensure();
  const key = `${Math.round(ax * 20)},${Math.round(az * 20)}>${Math.round(bx * 20)},${Math.round(bz * 20)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let out;
  if (lineClear(ax, az, bx, bz, true, true)) {
    out = [[bx, bz]];
  } else {
    const s = snap(ax, az);
    const g = snap(bx, bz);
    const cells = s >= 0 && g >= 0 ? astar(s, g) : null;
    if (!cells) {
      out = [[bx, bz]];
    } else {
      const pts = [[ax, az], ...cells.map((c) => [cx(c), cz(c)]), [bx, bz]];
      out = [];
      let i = 0;
      while (i < pts.length - 1) {
        let j = pts.length - 1;
        while (j > i + 1 && !lineClear(pts[i][0], pts[i][1], pts[j][0], pts[j][1], i === 0, j === pts.length - 1)) j--;
        out.push([+pts[j][0].toFixed(3), +pts[j][1].toFixed(3)]);
        i = j;
      }
    }
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, out);
  return out;
}

/** Titik bebas terdekat (jarak bebas ≥ need) dari (x, z), untuk dev/uji. */
export function nearestFree(x, z, need = 0.22, maxR = 2) {
  ensure();
  if (clearanceAt(x, z) >= need) return [x, z];
  for (let r = 0.05; r <= maxR; r += 0.05) {
    const steps = Math.max(8, Math.ceil((Math.PI * 2 * r) / 0.05));
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      if (clearanceAt(px, pz) >= need) return [+px.toFixed(2), +pz.toFixed(2)];
    }
  }
  return null;
}
