/**
 * Rumah warga kit untuk tinggi mata (Peta, keadaan pulih). Dulu tiap
 * rumah = kotak dinding, dua papan atap miring dan kotak tipis sebagai
 * jendela; dari dekat terbaca seperti rumah kardus.
 *
 * Empat gaya yang sama (Tudor, rumah beranda, rumah bata dua lantai,
 * vila Mediterania) sekarang dibangun dari bagian sungguhan:
 * - atap genteng: tiap baris menumpang di baris bawahnya (tepi berundak),
 *   genteng lengkung untuk terakota Spanyol, warna per genteng sedikit
 *   beda; bubungan dan jurai dari genteng setengah bulat; lisplang kayu
 *   di ujung pelana;
 * - dinding plester dengan kaki yang lebih kusam, rangka kayu Tudor,
 *   dinding bata satu per satu (ikatan setengah bata), fondasi batu kali;
 * - jendela berkusen dengan ambang, palang, daun jendela dan pot bunga;
 *   pintu papan dengan gagang kuningan dan anak tangga batu;
 * - cerobong dengan tutup dan pot tanah liat. Asap Peta keluar dari
 *   puncaknya (houseChimneyTop).
 *
 * Per gaya: satu geometri berwarna per verteks untuk badan rumah dan satu
 * untuk kaca (material menyala), dibuat sekali lalu dipakai ulang. Tapak,
 * tinggi dan arah depan (+z) sama dengan versi lama, jadi posisi di
 * RESTORED_HOUSE_DEFS dan tabrakan mode jalan tetap.
 */
import * as THREE from 'three';
import { blobGeometry, merge, place, rockGeometry, roundedBox } from './geometry';
import { mixHex, paint, paintBy, towardHex } from './paint';
import { makeRng, smoothstep } from './rng';

const KEEP = ['position', 'normal', 'color'];
const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);

export const C = {
  plaster: '#e8d2a8',
  plasterLight: '#f0e0c0',
  plasterDirt: '#b49b74',
  whitewash: '#f3ebdc',
  whitewashDirt: '#cbbca1',
  ochre: '#c9935a',
  woodDark: '#3a2010',
  woodMid: '#5a3820',
  woodTrim: '#7a4828',
  woodDoor: '#4a2c14',
  sage: '#6f7f5a',
  roofTile: '#b85838',
  roofTileDeep: '#963d20',
  roofTileLight: '#cc6e45',
  moss: '#6f7a3c',
  brickA: '#a8543c',
  brickB: '#8a4030',
  brickBurnt: '#6a3024',
  mortar: '#b9a88e',
  mortarDark: '#5e5243',
  stone: '#8a7558',
  stoneLight: '#a9987b',
  stoneDark: '#6b5a44',
  iron: '#2a2420',
  brass: '#d4a050',
  soil: '#4a3424',
  leaf: '#4f7a34',
  leafLight: '#79a24a',
  clay: '#b4643c',
};

export const hash2 = (a, b) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/* ------------------------------------------------------------------ */
/* Triangle builder (non-indexed, per-vertex normal and colour)        */
/* ------------------------------------------------------------------ */
const _n = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();

export class Tris {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }

  v(p, n, col) {
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.c.push(col.r, col.g, col.b);
  }

  /** a,b,c,d counter-clockwise seen from the front. */
  quad(a, b, c, d, col, na, nb, nc, nd) {
    if (!na) {
      _e1.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      _e2.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]);
      _n.crossVectors(_e1, _e2);
      if (_n.lengthSq() < 1e-14) return;
      _n.normalize();
      na = nb = nc = nd = [_n.x, _n.y, _n.z];
    }
    this.v(a, na, col);
    this.v(b, nb, col);
    this.v(c, nc, col);
    this.v(a, na, col);
    this.v(c, nc, col);
    this.v(d, nd, col);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */
export function box(w, h, d, hex, p = [0, 0, 0], r = [0, 0, 0], rad = null) {
  const rr = rad ?? Math.min(0.012, Math.min(w, h, d) * 0.3);
  return paint(place(roundedBox(w, h, d, rr), { p, r }), hex);
}

/** Box with a wood-grain tint along its longest axis. */
export function plank(w, h, d, base, alt, seed, p, r = [0, 0, 0]) {
  const g = roundedBox(w, h, d, Math.min(0.006, Math.min(w, h, d) * 0.3));
  const long = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
  paintBy(g, (x, y, z) => {
    const a = [x, y, z][long];
    const n = Math.sin(a * 41 + seed * 2.3) * 0.5 + Math.sin(a * 97 + seed * 5.1) * 0.25;
    return mixHex(base, alt, 0.5 + 0.5 * n);
  });
  return place(g, { p, r });
}

const WALL_YAW = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };

/**
 * Put geometries built in a wall frame (wall plane z = 0, outward +z,
 * x to the right seen from outside) onto a house wall at horizontal
 * offset u and height y.
 */
function toWall(list, face, u, y, hw, hd) {
  const p = {
    front: [u, y, hd],
    right: [hw, y, -u],
    back: [-u, y, -hd],
    left: [-hw, y, u],
  }[face];
  for (const g of list) place(g, { p, r: [0, WALL_YAW[face], 0] });
  return list;
}

/* ------------------------------------------------------------------ */
/* Roofs                                                               */
/* ------------------------------------------------------------------ */
/**
 * Tiled roof slope in a canonical frame: ridge along x at z = 0, slope
 * running down to the eave at z = len, top surface facing +y (tilt and
 * orientation are applied by the caller). At the ridge x spans [x0, x1],
 * at the eave [x0e, x1e] (trapezoids and triangles for hip roofs).
 */
export function tileSlope({
  len,
  x0,
  x1,
  x0e = x0,
  x1e = x1,
  courses = 6,
  step = 0.012,
  thick = 0.03,
  barrel = false,
  waveW = 0.06,
  waveAmp = 0.012,
  tones = [C.roofTile, C.roofTileDeep, C.roofTileLight],
  moss = 0,
  under = C.woodMid,
  seed = 1,
}) {
  const T = new Tris();
  const maxW = Math.max(x1 - x0, x1e - x0e);
  const nx = Math.max(2, Math.ceil(maxW / waveW) * (barrel ? 3 : 2));
  const xl = (z) => x0 + ((x0e - x0) * z) / len;
  const xr = (z) => x1 + ((x1e - x1) * z) / len;
  const k = TAU / waveW;
  const wave = (x) => (barrel ? waveAmp * (0.5 - 0.5 * Math.cos(k * x)) : 0);
  const dwave = (x) => (barrel ? waveAmp * 0.5 * k * Math.sin(k * x) : 0);
  const nrm = (x, sy) => {
    const a = -dwave(x);
    const c = -sy;
    const l = Math.hypot(a, 1, c);
    return [a / l, 1 / l, c / l];
  };
  const edgeCol = new THREE.Color(tones[1]).lerp(new THREE.Color('#2a1a12'), 0.3);
  const underCol = new THREE.Color(under);
  const tile = new THREE.Color();
  const tileColor = (ci, tx) => {
    const h = hash2(ci + seed * 13.1, tx);
    if (moss && hash2(tx * 1.7 + seed, ci * 5.3) < moss) {
      return tile.copy(mixHex(C.moss, tones[0], 0.3 + 0.3 * h));
    }
    return tile.copy(towardHex(mixHex(tones[0], tones[1], h), tones[2] || tones[0], hash2(tx + seed, ci * 3.7) * 0.6));
  };
  for (let ci = 0; ci < courses; ci++) {
    const za = (len * ci) / courses;
    const zb = (len * (ci + 1)) / courses;
    const sy = step / (zb - za);
    const last = ci === courses - 1;
    const stagger = barrel ? 0 : (ci % 2) * 0.5;
    const la = xl(za);
    const ra = xr(za);
    const lb = xl(zb);
    const rb = xr(zb);
    for (let j = 0; j < nx; j++) {
      const u0 = j / nx;
      const u1 = (j + 1) / nx;
      const a0 = la + (ra - la) * u0;
      const a1 = la + (ra - la) * u1;
      const b0 = lb + (rb - lb) * u0;
      const b1 = lb + (rb - lb) * u1;
      if (Math.max(Math.abs(a1 - a0), Math.abs(b1 - b0)) < 1e-6) continue;
      const xm = (a0 + a1 + b0 + b1) * 0.25;
      const col = tileColor(ci, Math.floor(xm / waveW + stagger + 500));
      T.quad(
        [a0, wave(a0), za],
        [b0, step + wave(b0), zb],
        [b1, step + wave(b1), zb],
        [a1, wave(a1), za],
        col,
        nrm(a0, sy),
        nrm(b0, sy),
        nrm(b1, sy),
        nrm(a1, sy),
      );
      const lo0 = last ? -thick : wave(b0);
      const lo1 = last ? -thick : wave(b1);
      T.quad([b0, lo0, zb], [b1, lo1, zb], [b1, step + wave(b1), zb], [b0, step + wave(b0), zb], edgeCol);
    }
    // Verge sides (left faces -x, right faces +x for a rectangle).
    T.quad([la, -thick, za], [lb, -thick, zb], [lb, step + wave(lb), zb], [la, wave(la), za], edgeCol);
    T.quad([rb, -thick, zb], [ra, -thick, za], [ra, wave(ra), za], [rb, step + wave(rb), zb], edgeCol);
  }
  T.quad([x0, -thick, 0], [x1, -thick, 0], [x1e, -thick, len], [x0e, -thick, len], underCol);
  return T.geometry();
}

/** Tilt a canonical slope by `pitch`, turn it by `yaw` and move it to p. */
export function orientSlope(g, pitch, yaw, p) {
  place(g, { r: [pitch, 0, 0] });
  place(g, { r: [0, yaw, 0], p });
  return g;
}

/** Half-round ridge/hip tiles from P to Q (open below), each tile flared at its start. */
export function ridgeRoll(P, Q, r, tones, seed, tileLen = 0.075) {
  const T = new Tris();
  const p = new THREE.Vector3(...P);
  const dir = new THREE.Vector3(...Q).sub(p);
  const L = dir.length();
  dir.normalize();
  const side = new THREE.Vector3().crossVectors(dir, UP);
  if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
  side.normalize();
  const up = new THREE.Vector3().crossVectors(side, dir).normalize();
  const n = Math.max(1, Math.round(L / tileLen));
  const seg = 6;
  const rad = (a) => [side.x * Math.cos(a) + up.x * Math.sin(a), side.y * Math.cos(a) + up.y * Math.sin(a), side.z * Math.cos(a) + up.z * Math.sin(a)];
  const at = (s, a, rr) => {
    const d = rad(a);
    return [p.x + dir.x * s + d[0] * rr, p.y + dir.y * s + d[1] * rr, p.z + dir.z * s + d[2] * rr];
  };
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const s0 = (L * i) / n;
    const s1 = (L * (i + 1)) / n;
    const r0 = r * 1.13;
    col.copy(mixHex(tones[0], tones[1], hash2(i + seed, seed * 3.1)));
    for (let j = 0; j < seg; j++) {
      const a0 = (Math.PI * j) / seg;
      const a1 = (Math.PI * (j + 1)) / seg;
      T.quad(at(s0, a0, r0), at(s1, a0, r), at(s1, a1, r), at(s0, a1, r0), col, rad(a0), rad(a0), rad(a1), rad(a1));
      // Step at the start of the tile (faces back along the ridge).
      const ri = i === 0 ? 0.0001 : r;
      T.quad(at(s0, a0, ri), at(s0, a0, r0), at(s0, a1, r0), at(s0, a1, ri), col);
      if (i === n - 1) T.quad(at(s1, a0, 0.0001), at(s1, a1, 0.0001), at(s1, a1, r), at(s1, a0, r), col);
    }
  }
  return T.geometry();
}

/**
 * Gable roof with the ridge along z (gable ends face front and back).
 * The underside passes through the wall tops at x = ±hw.
 */
export function gableRoof(parts, { hw, hd, y1, pitch, eave = 0.07, gableOver = 0.06, thick = 0.03, board = C.woodDark, ridge, ...tile }) {
  const tan = Math.tan(pitch);
  const cos = Math.cos(pitch);
  const sin = Math.sin(pitch);
  const yApex = y1 + hw * tan;
  const yr = yApex + thick / cos;
  const len = (hw + eave) / cos;
  const D = hd + gableOver;
  for (const sx of [-1, 1]) {
    const g = tileSlope({ len, x0: -D, x1: D, thick, ...tile, seed: (tile.seed || 1) + (sx > 0 ? 3 : 7) });
    parts.push(orientSlope(g, pitch, (sx * Math.PI) / 2, [0, yr, 0]));
  }
  const rt = ridge || [tile.tones?.[1] || C.roofTileDeep, tile.tones?.[0] || C.roofTile];
  parts.push(ridgeRoll([0, yr + 0.004, -D - 0.012], [0, yr + 0.004, D + 0.012], 0.03, rt, tile.seed || 1));
  // Bargeboards on both gable ends.
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const bl = len + 0.03;
      const mid = [sx * (len / 2) * cos, yr - (len / 2) * sin];
      const nUp = [sx * sin, cos];
      parts.push(
        plank(bl, 0.062, 0.022, board, C.woodMid, sz * 3 + sx, [mid[0] - nUp[0] * 0.024, mid[1] - nUp[1] * 0.024 + 0.008, sz * (D + 0.011)], [0, 0, -sx * pitch]),
      );
    }
    // Small finial where the boards meet.
    parts.push(box(0.03, 0.08, 0.03, board, [0, yr + 0.02, sz * (D + 0.011)]));
  }
  return { yApex, yr, len, D };
}

/** Hip roof (ridge along x) with equal pitch on all four sides. */
function hipRoof(parts, { hw, hd, y1, pitch, eave = 0.08, thick = 0.03, ...tile }) {
  const tan = Math.tan(pitch);
  const cos = Math.cos(pitch);
  const yr = y1 + hd * tan + thick / cos;
  const r = Math.max(0, hw - hd);
  const B = hd + eave;
  const A = r + B;
  const len = B / cos;
  const seed = tile.seed || 1;
  parts.push(orientSlope(tileSlope({ len, x0: -r, x1: r, x0e: -A, x1e: A, thick, ...tile, seed: seed + 1 }), pitch, 0, [0, yr, 0]));
  parts.push(orientSlope(tileSlope({ len, x0: -r, x1: r, x0e: -A, x1e: A, thick, ...tile, seed: seed + 2 }), pitch, Math.PI, [0, yr, 0]));
  parts.push(orientSlope(tileSlope({ len, x0: 0, x1: 0, x0e: -B, x1e: B, thick, ...tile, seed: seed + 3 }), pitch, Math.PI / 2, [r, yr, 0]));
  parts.push(orientSlope(tileSlope({ len, x0: 0, x1: 0, x0e: -B, x1e: B, thick, ...tile, seed: seed + 4 }), pitch, -Math.PI / 2, [-r, yr, 0]));
  const yE = yr - B * tan;
  const tones = [tile.tones?.[1] || C.roofTileDeep, tile.tones?.[0] || C.roofTile];
  if (r > 0.01) parts.push(ridgeRoll([-r - 0.01, yr + 0.004, 0], [r + 0.01, yr + 0.004, 0], 0.028, tones, seed));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push(ridgeRoll([sx * r, yr + 0.004, 0], [sx * (A - 0.005), yE + 0.004, sz * (B - 0.005)], 0.024, tones, seed + sx * 2 + sz));
    }
  }
  return { yr };
}

/* ------------------------------------------------------------------ */
/* Walls                                                               */
/* ------------------------------------------------------------------ */
function gableWalls(hw, hd, y0, y1, yApex, base, dirt) {
  const shape = new THREE.Shape();
  shape.moveTo(-hw, y0);
  shape.lineTo(hw, y0);
  shape.lineTo(hw, y1);
  shape.lineTo(0, yApex);
  shape.lineTo(-hw, y1);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: hd * 2, bevelEnabled: false, steps: 1, curveSegments: 1 });
  g.translate(0, 0, -hd);
  return paintBy(g, (x, y) => mixHex(dirt, base, smoothstep(y0 - 0.05, y0 + 0.5, y)));
}

function boxWalls(hw, hd, y0, y1, base, dirt) {
  const g = place(roundedBox(hw * 2, y1 - y0, hd * 2, 0.01, 2, 4, 2), { p: [0, (y0 + y1) / 2, 0] });
  return paintBy(g, (x, y) => mixHex(dirt, base, smoothstep(y0 - 0.05, y0 + 0.5, y)));
}

/** Two courses of rubble stones around a mortar core. */
export function stonePlinth(parts, hx, hz, y0, y1, seed) {
  parts.push(box(hx * 2 - 0.02, y1 - y0 - 0.006, hz * 2 - 0.02, C.mortarDark, [0, (y0 + y1) / 2, 0]));
  const rnd = makeRng(seed);
  const rows = 2;
  const rh = (y1 - y0) / rows;
  const tones = [C.stone, C.stoneLight, C.stoneDark];
  for (let side = 0; side < 4; side++) {
    const L = side % 2 === 0 ? hx * 2 : hz * 2;
    const yaw = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side];
    const out = side % 2 === 0 ? hz : hx;
    for (let r = 0; r < rows; r++) {
      let u = -L / 2 - (r % 2 ? 0.04 : 0);
      while (u < L / 2 - 0.01) {
        let w = 0.08 + rnd() * 0.07;
        const ua = Math.max(u, -L / 2);
        const ub = Math.min(u + w, L / 2);
        u += w;
        w = ub - ua;
        if (w < 0.03) continue;
        const d = 0.05 + rnd() * 0.012;
        const g = roundedBox(w - 0.008, rh - 0.008, d, 0.014, 1, 1, 1);
        const t = rnd();
        paint(g, t < 0.5 ? mixHex(tones[0], tones[1], t * 2) : mixHex(tones[0], tones[2], (t - 0.5) * 2));
        // Local: along +x, outward +z; then turned onto the side.
        place(g, { p: [(ua + ub) / 2, y0 + rh * (r + 0.5), out - d / 2 + 0.012 + rnd() * 0.004] });
        place(g, { r: [0, yaw, 0] });
        parts.push(g);
      }
    }
  }
}

/** Bricks as slightly proud quads on a wall frame (z = 0 plane), skipping holes. */
function brickFace({ W, y0, y1, yApex = null, holes = [], seed = 1, bw = 0.07, bh = 0.032, mortar = 0.007 }) {
  const T = new Tris();
  const col = new THREE.Color();
  const top = yApex ?? y1;
  const half = (yy) => (yApex && yy > y1 ? (W / 2) * (1 - (yy - y1) / (yApex - y1)) : W / 2);
  let row = 0;
  for (let y = y0; y < top - 0.008; y += bh, row++) {
    const yA = y + mortar / 2;
    const yB = Math.min(y + bh - mortar / 2, top - 0.004);
    const hx = Math.min(half(yA), half(yB)) - 0.004;
    if (hx < bw * 0.3) continue;
    for (let x = -W / 2 - (row % 2) * bw * 0.5; x < W / 2; x += bw) {
      const xa = Math.max(x + mortar / 2, -hx);
      const xb = Math.min(x + bw - mortar / 2, hx);
      if (xb - xa < 0.014) continue;
      if (holes.some((h) => xb > h.x0 && xa < h.x1 && yB > h.y0 && yA < h.y1)) continue;
      const t = hash2(row * 7.1 + seed, Math.floor(x / bw) + 300);
      if (t > 0.93) col.copy(mixHex(C.brickBurnt, C.brickB, (t - 0.93) * 8));
      else col.copy(mixHex(C.brickA, C.brickB, t / 0.93));
      const z = 0.003 + hash2(row + 0.5, x * 9) * 0.002;
      T.quad([xa, yA, z], [xb, yA, z], [xb, yB, z], [xa, yB, z], col);
    }
  }
  return T.geometry();
}

/* ------------------------------------------------------------------ */
/* Openings and details (built in a wall frame, see toWall)            */
/* ------------------------------------------------------------------ */
function flowerBoxParts(w, seed, palette) {
  const rnd = makeRng(seed);
  const parts = [plank(w, 0.05, 0.05, C.woodTrim, C.woodMid, seed, [0, -0.025, 0.032])];
  parts.push(box(w - 0.012, 0.012, 0.04, C.soil, [0, 0.001, 0.032], [0, 0, 0], 0.004));
  const n = Math.max(2, Math.round(w / 0.042));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / n + (rnd() - 0.5) * 0.01;
    const leaf = paint(blobGeometry(0.024, seed + i, { detail: 0, amount: 0.25, squash: 0.7 }), mixHex(C.leaf, C.leafLight, rnd()));
    parts.push(place(leaf, { p: [x, 0.016, 0.03 + (rnd() - 0.5) * 0.01] }));
    const f = tinyFlower(palette[i % palette.length]);
    parts.push(place(f, { p: [x + (rnd() - 0.5) * 0.012, 0.04 + rnd() * 0.012, 0.036], r: [0.5 + rnd() * 0.3, rnd() * TAU, 0], s: 0.034 + rnd() * 0.008 }));
  }
  return parts;
}

function shutterParts(sw, sh, color, seed) {
  const parts = [];
  const n = 3;
  for (let i = 0; i < n; i++) {
    parts.push(plank(sw / n - 0.003, sh, 0.012, color, mixHex(color, '#20160e', 0.25).getStyle(), seed + i, [-sw / 2 + (sw * (i + 0.5)) / n, 0, 0.006]));
  }
  parts.push(box(sw * 0.96, 0.018, 0.008, color, [0, sh * 0.32, 0.015]));
  parts.push(box(sw * 0.96, 0.018, 0.008, color, [0, -sh * 0.32, 0.015]));
  const diag = Math.hypot(sw * 0.9, sh * 0.64);
  parts.push(box(diag, 0.016, 0.008, color, [0, 0, 0.016], [0, 0, Math.atan2(sh * 0.64, sw * 0.9)]));
  return parts;
}

/**
 * Window centred at the wall-frame origin. Returns { parts, glass }.
 * opts: w, h, cols, rows, frame, sill, lintel, shutters, flowers, arch
 */
function windowUnit({ w, h, cols = 2, rows = 2, frame = C.woodDark, sill = C.woodTrim, lintel = null, shutters = null, flowers = null, arch = false, seed = 1 }) {
  const parts = [];
  const glass = [];
  const ft = 0.022;
  const depth = 0.018;
  const pane = new THREE.PlaneGeometry(w, h);
  glass.push(place(pane, { p: [0, 0, 0.005] }));
  parts.push(box(w + ft * 2, ft, depth, frame, [0, -h / 2 - ft / 2, depth / 2]));
  parts.push(box(ft, h, depth, frame, [-w / 2 - ft / 2, 0, depth / 2]));
  parts.push(box(ft, h, depth, frame, [w / 2 + ft / 2, 0, depth / 2]));
  if (arch) {
    const r = w / 2;
    glass.push(place(new THREE.CircleGeometry(r, 14, 0, Math.PI), { p: [0, h / 2, 0.005] }));
    const ring = new THREE.TorusGeometry(r + ft / 2, ft / 2, 5, 16, Math.PI);
    parts.push(paint(place(ring, { p: [0, h / 2, depth / 2] }), frame));
  } else {
    parts.push(box(w + ft * 2, ft, depth, frame, [0, h / 2 + ft / 2, depth / 2]));
  }
  for (let i = 1; i < cols; i++) parts.push(box(0.009, h + (arch ? w / 2 : 0), 0.01, frame, [-w / 2 + (w * i) / cols, arch ? w / 4 : 0, 0.008]));
  for (let j = 1; j < rows; j++) parts.push(box(w, 0.009, 0.01, frame, [0, -h / 2 + (h * j) / rows, 0.008]));
  parts.push(plank(w + ft * 2 + 0.035, 0.022, 0.055, sill, C.woodMid, seed, [0, -h / 2 - ft - 0.008, 0.024]));
  if (lintel) parts.push(box(w + ft * 2 + 0.04, 0.036, 0.022, lintel, [0, h / 2 + ft + 0.017, 0.01]));
  if (shutters) {
    const sw = w * 0.52;
    for (const s of [-1, 1]) {
      const sp = shutterParts(sw, h + ft * 2, shutters, seed + s * 5);
      for (const g of sp) place(g, { p: [s * (w / 2 + ft + sw / 2 + 0.006), 0, 0.002] });
      parts.push(...sp);
    }
  }
  if (flowers) {
    const fb = flowerBoxParts(w + ft * 2, seed + 11, flowers);
    for (const g of fb) place(g, { p: [0, -h / 2 - ft - 0.03, 0.03] });
    parts.push(...fb);
  }
  return { parts, glass };
}

/** Plank door with frame, knob and a stone step; origin = threshold centre. */
function doorUnit({ w, h, planks = 4, color = C.woodDoor, frame = C.woodDark, straps = true, panels = false, transom = false, stepDepth = 0.09, stepH = 0.05, seed = 1 }) {
  const parts = [];
  const glass = [];
  const pw = w / planks;
  for (let i = 0; i < planks; i++) {
    parts.push(plank(pw - 0.004, h, 0.022, color, mixHex(color, '#1c120a', 0.3).getStyle(), seed + i * 3, [-w / 2 + pw * (i + 0.5), h / 2, 0.011]));
  }
  if (straps) {
    for (const t of [0.22, 0.76]) {
      parts.push(box(w * 0.92, 0.022, 0.008, C.iron, [0, h * t, 0.025], [0, 0, 0], 0.003));
      for (const s of [-1, 1]) parts.push(box(0.012, 0.012, 0.01, C.iron, [s * w * 0.36, h * t, 0.03], [0, 0, 0], 0.004));
    }
  }
  if (panels) {
    for (const t of [0.3, 0.72]) parts.push(box(w * 0.66, h * 0.3, 0.012, mixHex(color, '#ffffff', 0.08).getStyle(), [0, h * t, 0.028]));
  }
  const ft = 0.026;
  const extra = transom ? 0.07 : 0;
  parts.push(plank(ft, h + extra + ft, 0.03, C.woodDark, C.woodMid, seed + 20, [-w / 2 - ft / 2, (h + extra + ft) / 2, 0.015]));
  parts.push(plank(ft, h + extra + ft, 0.03, C.woodDark, C.woodMid, seed + 21, [w / 2 + ft / 2, (h + extra + ft) / 2, 0.015]));
  parts.push(plank(w + ft * 2 + 0.02, ft, 0.034, frame, C.woodMid, seed + 22, [0, h + extra + ft / 2, 0.017]));
  if (transom) {
    glass.push(place(new THREE.PlaneGeometry(w, extra - 0.016), { p: [0, h + extra / 2, 0.006] }));
    parts.push(box(w, 0.014, 0.024, frame, [0, h + 0.007, 0.012]));
    for (const s of [-1, 1]) parts.push(box(0.008, extra - 0.016, 0.01, frame, [s * w * 0.18, h + extra / 2, 0.01]));
  }
  const knob = paint(new THREE.SphereGeometry(0.013, 8, 6), C.brass);
  parts.push(place(knob, { p: [w * 0.32, h * 0.47, 0.034] }));
  if (stepDepth > 0) {
    const st = paint(place(roundedBox(w + 0.1, stepH, stepDepth, 0.012, 2, 1, 2), { p: [0, -stepH / 2, stepDepth / 2 + 0.002] }), C.stoneLight);
    parts.push(st);
  }
  return { parts, glass };
}

function brickChimney(parts, { x, z, y0, y1, w = 0.13, seed = 1, plaster = null }) {
  if (plaster) {
    parts.push(paintBy(place(roundedBox(w, y1 - y0, w, 0.008, 1, 3, 1), { p: [x, (y0 + y1) / 2, z] }), (px, py) => mixHex(C.whitewashDirt, plaster, smoothstep(y1 - 0.3, y1 - 0.05, py))));
  } else {
    parts.push(box(w, y1 - y0, w, C.mortar, [x, (y0 + y1) / 2, z], [0, 0, 0], 0.004));
    for (const face of ['front', 'right', 'back', 'left']) {
      const g = brickFace({ W: w, y0, y1, seed: seed + face.length, bw: 0.06, bh: 0.028 });
      place(g, { p: { front: [x, 0, z + w / 2], right: [x + w / 2, 0, z], back: [x, 0, z - w / 2], left: [x - w / 2, 0, z] }[face], r: [0, WALL_YAW[face], 0] });
      parts.push(g);
    }
  }
  parts.push(box(w + 0.045, 0.032, w + 0.045, C.stoneLight, [x, y1 + 0.016, z]));
  const pot = new THREE.LatheGeometry(
    [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.03, 0), new THREE.Vector2(0.026, 0.05), new THREE.Vector2(0.032, 0.056), new THREE.Vector2(0.032, 0.066), new THREE.Vector2(0.001, 0.066)],
    10,
  );
  parts.push(paint(place(pot, { p: [x, y1 + 0.032, z] }), C.clay));
  return [x, y1 + 0.098, z];
}

function terracottaPot(p, seed, palette) {
  const rnd = makeRng(seed);
  const parts = [];
  const pot = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.042, 0),
      new THREE.Vector2(0.058, 0.11),
      new THREE.Vector2(0.066, 0.115),
      new THREE.Vector2(0.066, 0.132),
      new THREE.Vector2(0.001, 0.132),
    ],
    12,
  );
  parts.push(paintBy(place(pot, { p }), (x, y) => mixHex('#8e4a2a', C.clay, smoothstep(p[1], p[1] + 0.12, y))));
  const bush = paint(blobGeometry(0.065, seed, { detail: 1, amount: 0.22, squash: 0.85 }), mixHex(C.leaf, C.leafLight, 0.4));
  parts.push(place(bush, { p: [p[0], p[1] + 0.17, p[2]] }));
  for (let i = 0; i < 5; i++) {
    const a = rnd() * TAU;
    const f = tinyFlower(palette[i % palette.length]);
    parts.push(place(f, { p: [p[0] + Math.cos(a) * 0.045, p[1] + 0.2 + rnd() * 0.03, p[2] + Math.sin(a) * 0.045], r: [rnd() * 0.6 - 0.3, rnd() * TAU, rnd() * 0.6 - 0.3], s: 0.034 }));
  }
  return parts;
}

function climbingVine(x, z, top, seed, out) {
  const rnd = makeRng(seed);
  const parts = [];
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const y = 0.12 + t * (top - 0.12);
    const wob = Math.sin(t * 9 + seed) * 0.03;
    const leaf = paint(blobGeometry(0.045 + rnd() * 0.02, seed + i, { detail: 1, amount: 0.3, squash: 0.75 }), mixHex(C.leaf, C.leafLight, rnd() * 0.8));
    parts.push(place(leaf, { p: [x + out[0] * (0.02 + rnd() * 0.02) + wob * out[1], y, z + out[1] * (0.02 + rnd() * 0.02) + wob * out[0]], s: [1, 1.2, 1] }));
    if (i % 3 === 1) {
      const f = tinyFlower(i % 2 ? '#f6f0f4' : '#f2a9c0');
      parts.push(place(f, { p: [x + out[0] * 0.06, y + 0.02, z + out[1] * 0.06], r: [0.9, rnd() * TAU, 0], s: 0.03 }));
    }
  }
  return parts;
}

/* ------------------------------------------------------------------ */
/* The four houses                                                     */
/* ------------------------------------------------------------------ */
/**
 * Bunga kecil murah (~110 segitiga, flowerHead penuh ~480): di rumah
 * bunga cuma 3-4 cm, jadi kelopak cukup bola rendah.
 */
const tinyFlowerCache = new Map();
export function tinyFlower(petal, center = '#f2c25a') {
  const key = `${petal}|${center}`;
  let g = tinyFlowerCache.get(key);
  if (!g) {
    const parts = [];
    for (let k = 0; k < 5; k++) {
      const pg = new THREE.SphereGeometry(0.5, 5, 3);
      pg.scale(0.62, 0.16, 1);
      pg.translate(0, 0, 0.5);
      pg.rotateX(-0.32);
      pg.rotateY((k / 5) * TAU);
      parts.push(paint(pg, petal));
    }
    const c = new THREE.SphereGeometry(0.3, 5, 3);
    c.scale(1, 0.62, 1);
    parts.push(paint(place(c, { p: [0, 0.05, 0] }), center));
    g = merge(parts, KEEP);
    tinyFlowerCache.set(key, g);
  }
  return g.clone();
}

const FLOWERS_WARM = ['#e8483c', '#f3c33c', '#f07a3a', '#e8483c'];
const FLOWERS_SOFT = ['#f2a9c0', '#ffffff', '#c58ad8', '#f2a9c0'];

/** Variant 0: Tudor half-timber cottage. */
function tudor() {
  const parts = [];
  const glass = [];
  const hw = 0.43;
  const hd = 0.36;
  const y0 = 0.1;
  const y1 = 0.82;
  const pitch = 0.7;
  stonePlinth(parts, 0.5, 0.41, 0, y0, 101);
  const roof = gableRoof(parts, {
    hw, hd, y1, pitch, eave: 0.075, gableOver: 0.06,
    courses: 7, step: 0.011, tones: ['#9c4a30', '#7c3826', '#ad5c3a'], moss: 0.05, seed: 11,
  });
  parts.push(gableWalls(hw, hd, y0, y1, roof.yApex, C.plaster, C.plasterDirt));
  // Half-timbering: dark oak, slightly proud of the plaster.
  const tw = 0.034;
  const td = 0.012;
  const timber = (len, p, rz, face, u, seed) => {
    const g = plank(len, tw, td, C.woodDark, C.woodMid, seed, [0, 0, td / 2], [0, 0, rz]);
    place(g, { p: [p[0], p[1], 0] });
    return toWall([g], face, u, 0, hw, hd)[0];
  };
  for (const face of ['front', 'right', 'back', 'left']) {
    const fb = face === 'front' || face === 'back';
    const W = fb ? hw * 2 : hd * 2;
    const s = face.length * 7;
    // Front/back beams run past the corners; side beams stop short so the
    // overlapping corner never has two coplanar faces.
    const bl = fb ? W + 0.01 : W - 0.002;
    parts.push(timber(bl, [0, y0 + tw / 2], 0, face, 0, s));
    parts.push(timber(bl, [0, y1 - tw / 2], 0, face, 0, s + 1));
    for (const e of [-1, 1]) parts.push(timber(y1 - y0, [e * (W / 2 - tw / 2 + 0.002), (y0 + y1) / 2], Math.PI / 2, face, 0, s + 2 + e));
  }
  // Front: door left, window right, framed by studs; X-brace under the window.
  const yRail = 0.665;
  parts.push(timber(hw * 2, [0, yRail], 0, 'front', 0, 40));
  for (const u of [-0.315, -0.085]) parts.push(timber(y1 - y0 - 0.06, [u, (y0 + y1) / 2], Math.PI / 2, 'front', 0, 41));
  for (const u of [0.055, 0.305]) parts.push(timber(yRail - y0, [u, (y0 + yRail) / 2], Math.PI / 2, 'front', 0, 42));
  const xb = Math.atan2(0.4 - y0 - 0.04, 0.25);
  const xl = Math.hypot(0.25, 0.4 - y0 - 0.04);
  parts.push(timber(xl, [0.18, (y0 + 0.4) / 2 + 0.01], xb, 'front', 0, 43));
  parts.push(timber(xl, [0.18, (y0 + 0.4) / 2 + 0.01], -xb, 'front', 0, 44));
  // Short struts in the band above the rail.
  for (const u of [-0.2, 0.18]) parts.push(timber(y1 - yRail - 0.03, [u, (yRail + y1) / 2], Math.PI / 2, 'front', 0, 45));
  // Sides: mid rail + K braces; back: rail + studs.
  for (const face of ['right', 'left', 'back']) {
    const W = face === 'back' ? hw * 2 : hd * 2;
    parts.push(timber(W, [0, 0.46], 0, face, 0, 50 + face.length));
    const bl = Math.hypot(W / 2 - 0.05, 0.46 - y0 - 0.03);
    const ba = Math.atan2(0.46 - y0 - 0.03, W / 2 - 0.05);
    parts.push(timber(bl, [-W / 4, (y0 + 0.46) / 2 + 0.005], ba, face, 0, 60));
    parts.push(timber(bl, [W / 4, (y0 + 0.46) / 2 + 0.005], -ba, face, 0, 61));
    if (face !== 'left') parts.push(timber(y1 - 0.46 - 0.03, [0, (0.46 + y1) / 2], Math.PI / 2, face, 0, 62));
  }
  // Gables: king post and two struts on front and back.
  for (const face of ['front', 'back']) {
    const kh = roof.yApex - y1 - 0.04;
    parts.push(timber(kh, [0, y1 + kh / 2], Math.PI / 2, face, 0, 70));
    for (const s of [-1, 1]) {
      const sl = Math.hypot(hw * 0.5, kh * 0.55);
      parts.push(timber(sl, [s * hw * 0.27, y1 + kh * 0.3], -s * Math.atan2(kh * 0.55, hw * 0.5), face, 0, 71 + s));
    }
  }
  const door = doorUnit({ w: 0.19, h: 0.4, planks: 4, seed: 3 });
  parts.push(...toWall(door.parts, 'front', -0.2, y0, hw, hd));
  glass.push(...toWall(door.glass, 'front', -0.2, y0, hw, hd));
  const win = windowUnit({ w: 0.2, h: 0.2, cols: 2, rows: 3, seed: 5 });
  parts.push(...toWall(win.parts, 'front', 0.18, 0.52, hw, hd));
  glass.push(...toWall(win.glass, 'front', 0.18, 0.52, hw, hd));
  const side = windowUnit({ w: 0.15, h: 0.16, cols: 2, rows: 2, seed: 6 });
  parts.push(...toWall(side.parts, 'left', -0.05, 0.6, hw, hd));
  glass.push(...toWall(side.glass, 'left', -0.05, 0.6, hw, hd));
  const chimneyTop = brickChimney(parts, { x: 0.27, z: -0.26, y0: 0.7, y1: 1.33, w: 0.13, seed: 9 });
  return { parts, glass, chimneyTop };
}

/** Variant 1: country house with a covered porch. */
function countryHouse() {
  const parts = [];
  const glass = [];
  const hw = 0.38;
  const hd = 0.31;
  const y0 = 0.1;
  const y1 = 0.82;
  const pitch = 0.5;
  stonePlinth(parts, 0.43, 0.35, 0, y0, 202);
  const roof = gableRoof(parts, {
    hw, hd, y1, pitch, eave: 0.095, gableOver: 0.07,
    courses: 6, step: 0.01, barrel: true, waveW: 0.058, waveAmp: 0.014,
    tones: ['#c0603a', '#a24c2c', '#d47a4c'], seed: 21,
  });
  parts.push(gableWalls(hw, hd, y0, y1, roof.yApex, C.plasterLight, C.plasterDirt));
  // Corner boards and a skirting board.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) parts.push(plank(0.03, y1 - y0, 0.03, C.woodTrim, C.woodMid, sx * 3 + sz, [sx * (hw - 0.01), (y0 + y1) / 2, sz * (hd - 0.01)]));
  }
  parts.push(box(hw * 2 + 0.012, 0.035, hd * 2 + 0.012, C.woodMid, [0, y0 + 0.0175, 0]));
  // Porch: deck boards, turned posts, beam and a small barrel-tile roof.
  const deckZ0 = hd;
  const deckZ1 = 0.68;
  parts.push(box(0.74, y0 - 0.005, deckZ1 - deckZ0, C.stoneDark, [0, (y0 - 0.005) / 2, (deckZ0 + deckZ1) / 2]));
  for (let i = 0; i < 6; i++) {
    const z = deckZ0 + ((deckZ1 - deckZ0) * (i + 0.5)) / 6;
    parts.push(plank(0.74, 0.024, (deckZ1 - deckZ0) / 6 - 0.006, C.woodTrim, C.woodMid, 30 + i, [0, y0 + 0.012, z]));
  }
  parts.push(plank(0.5, 0.03, 0.08, C.woodTrim, C.woodMid, 37, [0, 0.05, deckZ1 + 0.045]));
  const postTop = 0.705;
  for (const x of [-0.32, 0.32]) {
    const prof = [
      [0.001, 0], [0.034, 0], [0.034, 0.03], [0.026, 0.045], [0.022, 0.12], [0.028, 0.16], [0.02, 0.2],
      [0.018, 0.45], [0.026, 0.49], [0.02, 0.52], [0.03, 0.56], [0.034, 0.575], [0.001, 0.575],
    ].map(([r, y]) => new THREE.Vector2(r, y * ((postTop - y0 - 0.024) / 0.575)));
    parts.push(paint(place(new THREE.LatheGeometry(prof, 10), { p: [x, y0 + 0.024, deckZ1 - 0.04] }), C.woodTrim));
  }
  parts.push(plank(0.76, 0.045, 0.05, C.woodMid, C.woodDark, 38, [0, postTop + 0.0225, deckZ1 - 0.04]));
  const pp = 0.26;
  const pLen = (deckZ1 + 0.06 - deckZ0) / Math.cos(pp);
  const yTop = postTop + 0.045 + (deckZ1 - 0.04 - deckZ0) * Math.tan(pp) + 0.03 / Math.cos(pp);
  parts.push(orientSlope(tileSlope({ len: pLen, x0: -0.42, x1: 0.42, courses: 3, step: 0.009, barrel: true, waveW: 0.058, waveAmp: 0.012, tones: ['#c0603a', '#a24c2c', '#d47a4c'], seed: 24 }), pp, 0, [0, yTop, deckZ0]));
  parts.push(box(0.86, 0.03, 0.03, C.woodMid, [0, yTop + 0.006, deckZ0 + 0.012]));
  // Door with raised panels and a glowing transom.
  const door = doorUnit({ w: 0.2, h: 0.46, planks: 1, straps: false, panels: true, transom: true, stepDepth: 0, color: '#5a3a22', seed: 31 });
  parts.push(...toWall(door.parts, 'front', 0, y0 + 0.024, hw, hd));
  glass.push(...toWall(door.glass, 'front', 0, y0 + 0.024, hw, hd));
  const win = windowUnit({ w: 0.24, h: 0.24, cols: 2, rows: 2, shutters: C.sage, flowers: FLOWERS_WARM, seed: 32 });
  parts.push(...toWall(win.parts, 'right', 0, 0.5, hw, hd));
  glass.push(...toWall(win.glass, 'right', 0, 0.5, hw, hd));
  const back = windowUnit({ w: 0.18, h: 0.2, cols: 2, rows: 2, shutters: C.sage, seed: 33 });
  parts.push(...toWall(back.parts, 'left', 0, 0.5, hw, hd));
  glass.push(...toWall(back.glass, 'left', 0, 0.5, hw, hd));
  parts.push(...climbingVine(-hw - 0.01, hd + 0.01, 0.74, 34, [-0.7, 0.7]));
  const chimneyTop = brickChimney(parts, { x: -0.2, z: -0.12, y0: 0.7, y1: 1.2, w: 0.12, seed: 35, plaster: '#d9c7a4' });
  return { parts, glass, chimneyTop };
}

/** Variant 2: brick house with two storeys. */
function brickHouse() {
  const parts = [];
  const glass = [];
  const hw = 0.42;
  const hd = 0.36;
  const y0 = 0.12;
  const y1 = 1.31;
  const pitch = 0.55;
  stonePlinth(parts, 0.475, 0.4, 0, y0, 303);
  const roof = gableRoof(parts, {
    hw, hd, y1, pitch, eave: 0.07, gableOver: 0.06,
    courses: 8, step: 0.011, tones: ['#7c3626', '#913f2c', '#6a2c20'], moss: 0.03, seed: 31,
  });
  parts.push(gableWalls(hw, hd, y0, y1, roof.yApex, C.mortar, '#9c8d76'));
  const doorRect = { u: -0.22, w: 0.22, h: 0.5 };
  const winLow = { u: 0.18, y: 0.5, w: 0.24, h: 0.28 };
  const winUp = { u: 0, y: 1.03, w: 0.2, h: 0.22 };
  const sideUp = { u: 0.05, y: 1.0, w: 0.16, h: 0.2 };
  const pad = 0.035;
  const holesFront = [
    { x0: doorRect.u - doorRect.w / 2 - pad, x1: doorRect.u + doorRect.w / 2 + pad, y0: 0, y1: y0 + doorRect.h + 0.09 },
    { x0: winLow.u - winLow.w / 2 - pad, x1: winLow.u + winLow.w / 2 + pad, y0: winLow.y - winLow.h / 2 - pad, y1: winLow.y + winLow.h / 2 + pad + 0.02 },
    { x0: winUp.u - winUp.w / 2 - pad, x1: winUp.u + winUp.w / 2 + pad, y0: winUp.y - winUp.h / 2 - pad, y1: winUp.y + winUp.h / 2 + pad + 0.02 },
    { x0: -hw - 1, x1: hw + 1, y0: 0.742, y1: 0.778 },
  ];
  const band = { x0: -1, x1: 1, y0: 0.742, y1: 0.778 };
  const sideHoles = [band, { x0: sideUp.u - sideUp.w / 2 - pad, x1: sideUp.u + sideUp.w / 2 + pad, y0: sideUp.y - sideUp.h / 2 - pad, y1: sideUp.y + sideUp.h / 2 + pad + 0.02 }];
  for (const face of ['front', 'back', 'right', 'left']) {
    const W = face === 'front' || face === 'back' ? hw * 2 : hd * 2;
    const g = brickFace({
      W,
      y0,
      y1,
      yApex: face === 'front' || face === 'back' ? roof.yApex : null,
      holes: face === 'front' ? holesFront : face === 'right' ? sideHoles : [band],
      seed: face.length * 13,
    });
    parts.push(...toWall([g], face, 0, 0, hw, hd));
  }
  // Stone string course between the floors.
  parts.push(box(hw * 2 + 0.024, 0.036, hd * 2 + 0.024, C.stoneLight, [0, 0.76, 0]));
  // Door with a segmental stone arch.
  const door = doorUnit({ w: doorRect.w, h: doorRect.h, planks: 5, seed: 41 });
  parts.push(...toWall(door.parts, 'front', doorRect.u, y0, hw, hd));
  glass.push(...toWall(door.glass, 'front', doorRect.u, y0, hw, hd));
  const arch = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 0.18 + (Math.PI * 0.64 * (i + 0.5)) / n;
    const R = 0.19;
    arch.push(box(0.045, 0.06, 0.03, i === 3 ? C.stoneLight : C.stone, [Math.cos(a) * R, Math.sin(a) * R - 0.115, 0.015], [0, 0, a - Math.PI / 2]));
  }
  parts.push(...toWall(arch, 'front', doorRect.u, y0 + doorRect.h + 0.04, hw, hd));
  const low = windowUnit({ ...winLow, cols: 2, rows: 2, sill: C.stoneLight, lintel: C.stoneLight, shutters: C.woodMid, seed: 42 });
  parts.push(...toWall(low.parts, 'front', winLow.u, winLow.y, hw, hd));
  glass.push(...toWall(low.glass, 'front', winLow.u, winLow.y, hw, hd));
  const up = windowUnit({ ...winUp, cols: 2, rows: 2, sill: C.stoneLight, lintel: C.stoneLight, flowers: FLOWERS_SOFT, seed: 43 });
  parts.push(...toWall(up.parts, 'front', winUp.u, winUp.y, hw, hd));
  glass.push(...toWall(up.glass, 'front', winUp.u, winUp.y, hw, hd));
  const sw = windowUnit({ ...sideUp, cols: 1, rows: 2, sill: C.stoneLight, lintel: C.stoneLight, seed: 44 });
  parts.push(...toWall(sw.parts, 'right', sideUp.u, sideUp.y, hw, hd));
  glass.push(...toWall(sw.glass, 'right', sideUp.u, sideUp.y, hw, hd));
  const chimneyTop = brickChimney(parts, { x: 0.28, z: -0.22, y0: 1.2, y1: 1.88, w: 0.14, seed: 45 });
  return { parts, glass, chimneyTop };
}

/** Variant 3: whitewashed villa with arches and a hip roof. */
function villa() {
  const parts = [];
  const glass = [];
  const hw = 0.34;
  const hd = 0.29;
  const y0 = 0.08;
  const y1 = 0.84;
  const pitch = 0.5;
  stonePlinth(parts, 0.39, 0.34, 0, y0, 404);
  hipRoof(parts, {
    hw, hd, y1, pitch, eave: 0.08,
    courses: 6, step: 0.01, barrel: true, waveW: 0.056, waveAmp: 0.013,
    tones: ['#cc6a40', '#b45534', '#de8452'], seed: 41,
  });
  parts.push(boxWalls(hw, hd, y0, y1, C.whitewash, C.whitewashDirt));
  // Ochre plinth band and a cornice under the eaves.
  parts.push(box(hw * 2 + 0.008, 0.07, hd * 2 + 0.008, C.ochre, [0, y0 + 0.035, 0]));
  parts.push(box(hw * 2 + 0.03, 0.03, hd * 2 + 0.03, '#e6dccb', [0, y1 - 0.015, 0]));
  parts.push(box(hw * 2 + 0.05, 0.016, hd * 2 + 0.05, '#d8ccb6', [0, y1 - 0.038, 0]));
  // Arched door: planks, half-round fanlight, stone surround.
  const dw = 0.22;
  const dh = 0.42;
  const door = doorUnit({ w: dw, h: dh, planks: 4, straps: true, stepDepth: 0.08, stepH: 0.04, color: '#6a3c22', seed: 51 });
  parts.push(...toWall(door.parts, 'front', 0, y0, hw, hd));
  glass.push(...toWall(door.glass, 'front', 0, y0, hw, hd));
  const fan = [place(new THREE.CircleGeometry(dw / 2, 14, 0, Math.PI), { p: [0, dh + 0.026, 0.006] })];
  glass.push(...toWall(fan, 'front', 0, y0, hw, hd));
  const sur = [];
  const vn = 9;
  for (let i = 0; i < vn; i++) {
    const a = (Math.PI * (i + 0.5)) / vn;
    const R = dw / 2 + 0.045;
    sur.push(box(0.05, 0.04, 0.03, i % 2 ? C.stoneLight : C.stone, [Math.cos(a) * R, dh + 0.026 + Math.sin(a) * R, 0.015], [0, 0, a - Math.PI / 2]));
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) sur.push(box(0.05, 0.1, 0.03, j % 2 ? C.stone : C.stoneLight, [s * (dw / 2 + 0.045), 0.06 + j * 0.11, 0.015]));
  }
  parts.push(...toWall(sur, 'front', 0, y0, hw, hd));
  const aw = windowUnit({ w: 0.16, h: 0.18, cols: 2, rows: 1, arch: true, sill: '#d8ccb6', frame: C.woodMid, seed: 52 });
  parts.push(...toWall(aw.parts, 'right', 0, 0.48, hw, hd));
  glass.push(...toWall(aw.glass, 'right', 0, 0.48, hw, hd));
  const aw2 = windowUnit({ w: 0.14, h: 0.16, cols: 1, rows: 1, arch: true, sill: '#d8ccb6', frame: C.woodMid, seed: 53 });
  parts.push(...toWall(aw2.parts, 'left', 0.04, 0.5, hw, hd));
  glass.push(...toWall(aw2.glass, 'left', 0.04, 0.5, hw, hd));
  // Path stones and pots of flowers by the door.
  [0.43, 0.55, 0.67].forEach((z, i) => {
    const r = paint(rockGeometry(0.065, 60 + i, { detail: 1, amount: 0.2, flatten: 0.22 }), mixHex(C.stone, C.stoneLight, 0.3 + i * 0.2));
    parts.push(place(r, { p: [(i - 1) * 0.035, 0.008, z] }));
  });
  parts.push(...terracottaPot([-0.19, 0, 0.4], 61, FLOWERS_WARM));
  parts.push(...terracottaPot([0.19, 0, 0.4], 62, ['#e8483c', '#f2a9c0', '#ffffff']));
  const chimneyTop = brickChimney(parts, { x: 0.13, z: -0.14, y0: 0.8, y1: 1.12, w: 0.1, seed: 54, plaster: C.whitewash });
  return { parts, glass, chimneyTop };
}

const BUILDERS = [tudor, countryHouse, brickHouse, villa];
const cache = new Map();

/** { body, glass, chimneyTop } for a house variant (0..3), cached. */
export function houseGeometries(variant) {
  const v = ((variant % 4) + 4) % 4;
  let h = cache.get(v);
  if (h) return h;
  const { parts, glass, chimneyTop } = BUILDERS[v]();
  const body = merge(parts, KEEP);
  body.computeBoundingBox();
  body.computeBoundingSphere();
  const g = merge(glass, ['position', 'normal']);
  g.computeBoundingSphere();
  h = { body, glass: g, chimneyTop };
  cache.set(v, h);
  return h;
}

/** Puncak cerobong (bingkai rumah, depan = +z) untuk asap Peta. */
export const houseChimneyTop = (variant) => houseGeometries(variant).chimneyTop;
