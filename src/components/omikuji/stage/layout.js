/**
 * Where everything stands on the omikuji table, and which part of the
 * picture a screen shows. Pure numbers, no three.js: the page, the poster
 * (CSS) and the 3D stage (stage.js) all use the same rule, so the still
 * picture and the live scene line up to the pixel.
 *
 * Units are metres in three.js axes: x right, y up, z toward the visitor.
 * The table top is y = 0. Every picture was rendered from one eye, EYE, and
 * "the glass" is the plane z = 0, one metre in front of it: a picture's
 * window is the part of that glass it covers.
 */

export const EYE = [0, 0.172, 1];

/** x0, x1, y0, y1 on the glass, per rendered picture. */
export const WINDOWS = {
  sky: [-0.92, 0.92, -0.33, 0.7],
  table: [-0.78, 0.84, -0.24, 0.075],
  cloth: [-0.3, 0.3, -0.24, 0.075],
  shade: [-0.18, 0.24, -0.17, 0.07],
  eli: [0.052, 0.15, -0.02, 0.192],
  arme: [-0.15, -0.046, -0.028, 0.086],
  branch: [0, 0.52, 0.28, 0.6],
  cord: [-0.56, 0.24, 0.298, 0.342],
  lantern: [-0.2, -0.058, 0, 0.206],
  pole: [-0.56, -0.49, 0, 0.36],
  cabinet: [0.166, 0.7, 0, 0.425],
};

export const TABLE = { front: 0.3, back: -0.52, left: -1.3, right: 1.9, drop: -0.3 };
export const BOX = { x: 0, z: 0, foot: 0.0025, r: 0.0548, h: 0.232 };
export const TASSEL = [0.0614, 0.222, 0.0016];
export const LANTERN = { x: -0.136, z: -0.105, w: 0.092, h: 0.18, turn: (17 * Math.PI) / 180 };
export const ELI = { x: 0.1, z: -0.012, h: 0.17, turn: (-5 * Math.PI) / 180 };
export const ARME = { x: -0.0985, z: 0.03, h: 0.072, turn: (6 * Math.PI) / 180 };
export const BOOK = {
  x: 0.1975, z: -0.03, turn: (-9 * Math.PI) / 180,
  // the cover's hinge, inside the book's own axes
  hinge: [-0.03625, 0.00797, 0.00628], lean: (-17 * Math.PI) / 180, w: 0.0725, h: 0.1057, page: 0.0003, inside: -0.0003,
};
export const CABINET = { x0: 0.3, x1: 0.83, y0: 0, y1: 0.455, front: -0.26, back: -0.46 };
/** The cabinet's front, straight on: the picture's own window (x0, x1, y0, y1) in metres. */
export const FRONT = [0.295, 0.835, -0.004, 0.462];
export const DRAWER = { w: 0.05, h: 0.0417, pull: 0.062 };
export const CORD = { z: -0.25, y: 0.372, sag: 0.03, x0: -0.66, x1: 0.262 };

const COLS = 10;
const INNER = { x0: 0.565 - 0.265 + 0.015, y1: 0.455 - 0.015 };

/** Centre of drawer 1..100 on the cabinet's front: ten a row, 1 at the top left. */
export function drawerAt(no) {
  const i = Math.max(0, Math.min(99, Math.round(no) - 1));
  return [INNER.x0 + (i % COLS + 0.5) * DRAWER.w, INNER.y1 - (Math.floor(i / COLS) + 0.5) * DRAWER.h];
}

/** Height of the cord at x: a shallow sag between its two poles. */
export function cordY(x) {
  const t = (x - (CORD.x0 + CORD.x1) / 2) / ((CORD.x1 - CORD.x0) / 2);
  return CORD.y - CORD.sag * (1 - t * t);
}

/** Where the visitor's own slips are tied, nearest the middle of a phone screen first. */
export const TIES = [-0.0, 0.092, -0.09, 0.168, -0.172, -0.256, -0.342, -0.424];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * The window a w × h screen shows: narrow screens look at the box, wide
 * ones step back sideways so the cabinet fits too. omikuji.css repeats this
 * for the poster (--omk-m, --omk-cx), so change both together.
 */
export function windowFor(w, h) {
  const m = Math.max(Math.min(h / 0.62, w / 0.287), w / 1.52); // pixels per metre
  const cx = clamp((0.34156 * w - 0.25617 * h) / m, 0, Math.min(0.18, 0.835 - w / m / 2));
  const cy = EYE[1] + (cx / 0.18) * 0.01;
  return { m, x0: cx - w / m / 2, x1: cx + w / m / 2, y0: cy - h / m / 2, y1: cy + h / m / 2 };
}

/** A point of the scene as seen from EYE, in screen pixels. */
export function toScreen([x, y, z], w, h) {
  const f = windowFor(w, h);
  const t = 1 / (EYE[2] - z);
  return [(x * t - f.x0) * f.m, (f.y1 - (EYE[1] + (y - EYE[1]) * t)) * f.m];
}
