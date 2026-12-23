/**
 * Lemari Eli art checks: pure functions over layers drawn on base_body's
 * canvas (W × H, RGBA, stacked at 0,0). scripts/check-lemari.mjs loads the
 * files and runs them; docs/lemari-eli.md (Pemeriksaan) says what each check
 * means and what to do about a finding.
 */

import { createHash } from 'node:crypto';

export const W = 1240;
export const H = 1754;
export const N = W * H;
/** Eli's centre line (x) on the canvas. */
export const AXIS = 583;
/** From this row down, the legs are feet. */
export const FOOT_TOP = 1530;

/**
 * Limits, in canvas pixels unless said otherwise. Tuned on the wardrobe of
 * 8 December 2026: every item then was looked at, at 1:1, and below these
 * except the findings recorded in accepted.json.
 */
export const LIMITS = {
  neckCover: 0.03, // share of Eli's neck and upper-chest skin a garment covers before a person must look
  baseShow: 60, // tube top or shorts pixels left showing
  baseSheer: 300, // tube top or shorts pixels seen through a half-transparent garment
  sleeve: 260, // garment pixels sticking out of a jacket's sleeves
  pair: 150, // shoe pixels in the wrong place, per pair of items
  colour: 200, // pixels whose alpha differs between an item's colours by more than 64
  haze: 800, // almost invisible pixels away from the garment
  centre: 30, // bounding-box centre off Eli's centre line
  footShift: 15, // a shoe's centre off its foot's
  soleAbove: 8, // a shoe ending this far above the sole of the foot: her toes show under it
  soleBelow: 45, // a shoe ending this far below the sole of the foot
  socksOff: 200, // sock pixels off Eli's legs
};

const count = (mask) => {
  let n = 0;
  for (let i = 0; i < N; i++) n += mask[i];
  return n;
};

/** Summed-area table of a 0/1 mask, (W + 1) × (H + 1). */
const areaTable = (mask) => {
  const w = W + 1;
  const s = new Uint32Array(w * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      row += mask[y * W + x];
      s[(y + 1) * w + x + 1] = s[y * w + x + 1] + row;
    }
  }
  return s;
};

/** Pixels set in the box (inclusive, clamped to the canvas). */
const boxSum = (s, x0, y0, x1, y1) => {
  const w = W + 1;
  const ax = Math.max(0, x0);
  const ay = Math.max(0, y0);
  const bx = Math.min(W - 1, x1);
  const by = Math.min(H - 1, y1);
  if (ax > bx || ay > by) return 0;
  return s[(by + 1) * w + bx + 1] - s[ay * w + bx + 1] - s[(by + 1) * w + ax] + s[ay * w + ax];
};

/** The mask grown by r pixels (square). */
export const dilate = (mask, r) => {
  const s = areaTable(mask);
  const out = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y * W + x] = boxSum(s, x - r, y - r, x + r, y + r) > 0 ? 1 : 0;
  return out;
};

/** The mask shrunk by r pixels (square). */
export const erode = (mask, r) => {
  const s = areaTable(mask);
  const out = new Uint8Array(N);
  const full = (2 * r + 1) ** 2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (mask[y * W + x] && boxSum(s, x - r, y - r, x + r, y + r) === full) out[y * W + x] = 1;
    }
  }
  return out;
};

/** Connected parts of a mask: { parts: [{ size, x0, y0, x1, y1 }], label } (label -1 = not in the mask). */
export const components = (mask, eight = true) => {
  const label = new Int32Array(N).fill(-1);
  const queue = new Int32Array(N);
  const parts = [];
  const steps = eight ? [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] : [[0, -1], [-1, 0], [1, 0], [0, 1]];
  for (let start = 0; start < N; start++) {
    if (!mask[start] || label[start] >= 0) continue;
    const id = parts.length;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    label[start] = id;
    let x0 = W;
    let y0 = H;
    let x1 = -1;
    let y1 = -1;
    while (head < tail) {
      const p = queue[head++];
      const px = p % W;
      const py = (p - px) / W;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
      for (const [dx, dy] of steps) {
        const qx = px + dx;
        const qy = py + dy;
        if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
        const q = qy * W + qx;
        if (mask[q] && label[q] < 0) {
          label[q] = id;
          queue[tail++] = q;
        }
      }
    }
    parts.push({ size: tail, x0, y0, x1, y1 });
  }
  return { parts, label };
};

/** The largest 4-connected part of `mask` inside the box [x0, y0, x1, y1]. */
const largestIn = (mask, [x0, y0, x1, y1]) => {
  const boxed = new Uint8Array(N);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) boxed[y * W + x] = mask[y * W + x];
  const { parts, label } = components(boxed, false);
  const out = new Uint8Array(N);
  if (!parts.length) return out;
  const best = parts.reduce((b, p, k) => (p.size > parts[b].size ? k : b), 0);
  for (let i = 0; i < N; i++) if (label[i] === best) out[i] = 1;
  return out;
};

/** Alpha channel of an RGBA buffer. */
export const alphaOf = (rgba) => {
  const a = new Uint8Array(N);
  for (let i = 0; i < N; i++) a[i] = rgba[i * 4 + 3];
  return a;
};

/**
 * Regions of Eli's base, found in base_body's own pixels so they follow the
 * drawing: her black tube top and shorts, the skin of her neck and upper
 * chest (`neckline`), her legs below the shorts, her feet and the lowest row
 * of her soles.
 */
export const baseRegions = (base) => {
  const dark = new Uint8Array(N);
  const skin = new Uint8Array(N);
  const body = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const j = i * 4;
    if (base[j + 3] < 200) continue;
    const r = base[j];
    const g = base[j + 1];
    const b = base[j + 2];
    body[i] = 1;
    const hi = Math.max(r, g, b);
    // The tube top and shorts are a cool near-black; her hair is a warmer brown.
    if (hi < 140 && Math.abs(r - b) <= 14 && hi - Math.min(r, g, b) <= 22) dark[i] = 1;
    if (r > 200 && r - b > 15) skin[i] = 1;
  }
  const tube = largestIn(dark, [470, 400, 700, 620]);
  const shorts = largestIn(dark, [400, 690, 770, 900]);
  const neckline = new Uint8Array(N);
  for (let y = 334; y <= 425; y++) {
    // The neck below the chin, then the upper chest down to the tube top.
    const [x0, x1] = y < 376 ? [556, 610] : [530, 636];
    for (let x = x0; x <= x1; x++) if (skin[y * W + x]) neckline[y * W + x] = 1;
  }
  const legs = new Uint8Array(N);
  const feet = new Uint8Array(N);
  let sole = 0;
  for (let y = 870; y < H; y++) {
    for (let x = 420; x <= 750; x++) {
      const i = y * W + x;
      if (!body[i] || shorts[i]) continue;
      legs[i] = 1;
      if (y >= FOOT_TOP) feet[i] = 1;
      if (y > sole) sole = y;
    }
  }
  return { tube, shorts, neckline, legs, feet, sole };
};

/** Throws when base_body no longer looks like the base these checks were tuned on. */
export const assertRegions = (regions) => {
  const sizes = { tube: count(regions.tube), shorts: count(regions.shorts), neckline: count(regions.neckline), feet: count(regions.feet) };
  const expected = { tube: [15000, 26000], shorts: [35000, 56000], neckline: [5000, 9000], feet: [10000, 18000] };
  for (const [name, [lo, hi]] of Object.entries(expected)) {
    if (sizes[name] < lo || sizes[name] > hi) {
      throw new Error(`base_body's ${name} is ${sizes[name]} px (expected ${lo}–${hi}): the base changed, so retune scripts/lemari-check/core.mjs`);
    }
  }
  return sizes;
};

/** Index list of a mask's pixels (findings keep these, not whole masks). */
export const pixels = (mask) => {
  const out = [];
  for (let i = 0; i < N; i++) if (mask[i]) out.push(i);
  return Int32Array.from(out);
};

/** Bounding box [x0, y0, x1, y1] of the pixels with alpha above `min`, or null. */
export const bboxOf = (alpha, min = 128) => {
  let x0 = W;
  let y0 = H;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (alpha[y * W + x] <= min) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : [x0, y0, x1, y1];
};

/** How much of Eli's neck and upper chest the garment covers (0..1), and where. */
export const neckCover = (alpha, regions) => {
  const mark = new Uint8Array(N);
  let covered = 0;
  let total = 0;
  for (let i = 0; i < N; i++) {
    if (!regions.neckline[i]) continue;
    total++;
    if (alpha[i] > 128) {
      covered++;
      mark[i] = 1;
    }
  }
  return { share: covered / total, mark };
};

/** Pixels of a base region (tube top or shorts, shrunk by 2 px) left showing, or seen through. */
export const baseShows = (alpha, region) => {
  const mark = new Uint8Array(N);
  let open = 0;
  let sheer = 0;
  for (let i = 0; i < N; i++) {
    if (!region[i]) continue;
    if (alpha[i] < 128) open++;
    else if (alpha[i] < 230) sheer++;
    else continue;
    mark[i] = 1;
  }
  return { open, sheer, mark };
};

/** Pixels whose alpha differs by more than 64: two colours of one item must be the same shape. */
export const shapeDiff = (a, b) => {
  const mark = new Uint8Array(N);
  let n = 0;
  for (let i = 0; i < N; i++) {
    if (Math.abs(a[i] - b[i]) > 64) {
      n++;
      mark[i] = 1;
    }
  }
  return { n, mark };
};

/**
 * Stray pixels: islands under 150 px more than 12 px from any part of 400 px
 * or more. A detached piece of the design (a wrist cuff) is bigger than that.
 */
export const specks = (alpha) => {
  const solid = new Uint8Array(N);
  for (let i = 0; i < N; i++) solid[i] = alpha[i] > 25 ? 1 : 0;
  const { parts, label } = components(solid);
  const big = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (label[i] >= 0 && parts[label[i]].size >= 400) big[i] = 1;
  const mark = new Uint8Array(N);
  if (!parts.some((p) => p.size >= 400)) return { n: 0, mark };
  const near = dilate(big, 12);
  let n = 0;
  parts.forEach((p, k) => {
    if (p.size >= 150) return;
    for (let y = p.y0; y <= p.y1; y++) for (let x = p.x0; x <= p.x1; x++) if (label[y * W + x] === k && near[y * W + x]) return;
    n++;
    for (let y = p.y0; y <= p.y1; y++) for (let x = p.x0; x <= p.x1; x++) if (label[y * W + x] === k) mark[y * W + x] = 1;
  });
  return { n, mark };
};

/**
 * Almost invisible pixels (alpha 1–25) more than 4 px from the garment: a
 * leftover background or a soft brush. The garment is what has alpha over
 * 40, so sheer tights count as garment and their soft edge as edge.
 */
export const haze = (alpha) => {
  const solid = new Uint8Array(N);
  for (let i = 0; i < N; i++) solid[i] = alpha[i] > 40 ? 1 : 0;
  const near = dilate(solid, 4);
  const mark = new Uint8Array(N);
  let n = 0;
  for (let i = 0; i < N; i++) {
    if (alpha[i] > 0 && alpha[i] <= 25 && !near[i]) {
      n++;
      mark[i] = 1;
    }
  }
  return { n, mark };
};

/**
 * Hairline gaps inside a garment: a thin line of see-through pixels with the
 * garment solid on both sides (two renders joined, a sleeve not meeting the
 * bodice). Lace holes are round and short, so only lines 12 px or longer count.
 */
export const cracks = (alpha) => {
  const dip = new Uint8Array(N);
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      const i = y * W + x;
      if (alpha[i] >= 160) continue;
      if ((alpha[i - 2] >= 245 && alpha[i + 2] >= 245) || (alpha[i - 2 * W] >= 245 && alpha[i + 2 * W] >= 245)) dip[i] = 1;
    }
  }
  const { parts, label } = components(dip);
  const mark = new Uint8Array(N);
  let n = 0;
  parts.forEach((p, k) => {
    const length = Math.max(p.x1 - p.x0, p.y1 - p.y0) + 1;
    if (length < 12 || p.size / length > 2.5) return;
    n++;
    for (let y = p.y0; y <= p.y1; y++) for (let x = p.x0; x <= p.x1; x++) if (label[y * W + x] === k) mark[y * W + x] = 1;
  });
  return { n, mark };
};

/** Per foot ('kiri' / 'kanan' as seen on screen): the shoe's centre off the foot's, and its lowest row against the sole. */
export const shoeFit = (alpha, regions) => {
  return ['kiri', 'kanan'].map((side) => {
    const inSide = (x) => (side === 'kiri' ? x < AXIS : x >= AXIS);
    let fx = 0;
    let fn = 0;
    let sx = 0;
    let sn = 0;
    let soleFoot = 0;
    let soleShoe = -1;
    for (let y = FOOT_TOP; y < H; y++) {
      for (let x = 400; x <= 780; x++) {
        if (!inSide(x)) continue;
        const i = y * W + x;
        if (regions.feet[i]) {
          fx += x;
          fn++;
          if (y > soleFoot) soleFoot = y;
        }
        if (alpha[i] > 128) {
          sx += x;
          sn++;
          if (y > soleShoe) soleShoe = y;
        }
      }
    }
    if (!sn) return { side, missing: true };
    return { side, dx: Math.round(sx / sn - fx / fn), below: soleShoe - soleFoot };
  });
};

/** Sock pixels off Eli's legs (grown by 4 px), and over her base shorts. */
export const socksFit = (alpha, regions, legsNear) => {
  const mark = new Uint8Array(N);
  let off = 0;
  for (let i = 0; i < N; i++) {
    if (alpha[i] > 128 && !legsNear[i] && !regions.shorts[i]) {
      off++;
      mark[i] = 1;
    }
  }
  return { off, mark };
};

/** The lowest row where a dress has skirt beside or between Eli's legs (not the tights painted on them), or -1. */
export const skirtHem = (alpha, legsNear) => {
  for (let y = H - 1; y >= 870; y--) for (let x = 425; x <= 745; x++) if (alpha[y * W + x] > 128 && !legsNear[y * W + x]) return y;
  return -1;
};

/** Shoe pixels drawn over a dress's skirt (shoes stacked over dresses). */
export const shoesOverSkirt = (shoe, dress, hem) => {
  const mark = new Uint8Array(N);
  let n = 0;
  for (let y = 870; y <= hem; y++) {
    for (let x = 400; x <= 780; x++) {
      const i = y * W + x;
      if (shoe[i] > 128 && dress[i] > 128) {
        n++;
        mark[i] = 1;
      }
    }
  }
  return { n, mark };
};

/**
 * Shoe pixels another layer above them would hide (shoes stacked under a
 * dress or trousers), below row `below`. Under a dress that is its hem: a
 * skirt over the top of a boot is how a skirt is worn, but under the hem
 * only something painted on the dress (tights, socks) can hide the shoes.
 */
export const shoesHidden = (shoe, over, below = 869) => {
  const mark = new Uint8Array(N);
  let n = 0;
  for (let y = Math.max(870, below + 1); y < H; y++) {
    for (let x = 400; x <= 780; x++) {
      const i = y * W + x;
      if (shoe[i] > 128 && over[i] > 128) {
        n++;
        mark[i] = 1;
      }
    }
  }
  return { n, mark };
};

/** Garment pixels beside a jacket worn over it: puffy sleeves and shoulders, from the collar down to the elbow (y 340-640). */
export const sleevesPeek = (garment, outer) => {
  const mark = new Uint8Array(N);
  let n = 0;
  for (let y = 340; y < 640; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (Math.abs(x - AXIS) > 95 && garment[i] > 128 && outer[i] < 100) {
        mark[i] = 1;
        n++;
      }
    }
  }
  return { n, mark };
};

/**
 * Shoe pixels showing beside trousers drawn over them: a boot shaft wider
 * than the trouser leg. Counted per row, on each leg, outside the trouser
 * leg's left and right edges, only where the leg is still whole (30 px or
 * more above its hem): a foot showing under or beside the hem is fine.
 */
export const bootsPeek = (shoe, bottom) => {
  const mark = new Uint8Array(N);
  let n = 0;
  for (const [x0, x1] of [[400, AXIS - 1], [AXIS, 780]]) {
    let hem = -1;
    for (let y = H - 1; y >= 870 && hem < 0; y--) {
      for (let x = x0; x <= x1; x++) {
        if (bottom[y * W + x] > 128) {
          hem = y;
          break;
        }
      }
    }
    for (let y = 870; y <= hem - 30; y++) {
      let first = -1;
      let last = -1;
      for (let x = x0; x <= x1; x++) {
        if (bottom[y * W + x] > 128) {
          if (first < 0) first = x;
          last = x;
        }
      }
      if (first < 0) continue;
      for (let x = x0; x <= x1; x++) {
        const i = y * W + x;
        if ((x < first || x > last) && shoe[i] > 128) {
          n++;
          mark[i] = 1;
        }
      }
    }
  }
  return { n, mark };
};

/** Fingerprint of a box of a layer, coarse enough that re-encoding the same drawing keeps it. */
export const fingerprint = (rgba, [x, y, w, h]) => {
  const hash = createHash('sha1');
  const row = Buffer.alloc(w * 4);
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const j = (yy * W + x + xx) * 4;
      for (let k = 0; k < 4; k++) row[xx * 4 + k] = rgba[j + k] >> 4;
    }
    hash.update(row);
  }
  return hash.digest('hex').slice(0, 12);
};
