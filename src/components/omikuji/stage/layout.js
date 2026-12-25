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
/** Eli's acrylic stand. On a wide screen it has room to be bigger (`big`), a step further from the box. */
export const ELI = { x: 0.1, y: 0.005, z: -0.012, turn: (-5 * Math.PI) / 180, big: 1.24, aside: 0.007 };
/**
 * Her picture, in pixels: Lemari Eli's canvas, 640 wide and `body` high, with
 * `pad` pixels of air above it for a tall hat; where her face lies in it, and
 * the acrylic base. `foot` is the point that stands on ELI (x, y), `m` metres
 * per pixel.
 */
export const FIGURE = { w: 640, h: 1032, pad: 25, body: 905, face: [258, 122, 86, 78], base: [65.5, 868, 493, 161.7], foot: [301, 894], m: 2.0108e-4 };
/** The faces of the strip next to it: her eyes closed for a blink, then one for a good slip, a rare one and a low one (ids: data/lemariWajah). */
export const FACES = ['tenang', 'ceria', 'panggung', 'semangat'];
export const ARME = { x: -0.0985, z: 0.03, h: 0.072, turn: (6 * Math.PI) / 180 };
/** The black cat of 2027, at the table's front edge: its height, the picture's width to height and where in it the feet are. */
export const CAT = { z: 0.27, h: 0.041, ratio: 185 / 256, foot: 0.41 };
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

/**
 * On the cord, per screen shape: photos from the last opened drawers (x per
 * photo, newest first; the width of an upright and of a flat one, metres) and
 * the visitor's own slips, nearest the middle first, always between them.
 */
export const PRINTS = {
  tall: { x: [0, -0.099, 0.099], up: 0.046, flat: 0.055 },
  wide: { x: [-0.12, -0.225, -0.33], up: 0.08, flat: 0.1 },
};
/** One of those prints as draw.js draws it, in pixels: 4 of air for its shadow, the peg on top (`grip`: where it holds the cord), a white edge. */
export function printBox(photo) {
  const [air, edge, top] = [4, 11, 26];
  const inner = (photo.flat ? 420 : 320) - edge * 2;
  const tall = Math.round((inner * photo.h) / photo.w);
  return { air, edge, top, inner, tall, w: inner + (edge + air) * 2, h: top + edge * 2 + tall + 16 + air * 2, grip: 24 };
}
export const TIES = {
  tall: [0.05, -0.05, 0.15, -0.15, 0.2, -0.2, -0.256, -0.342],
  wide: [0, 0.092, 0.168, 0.046, 0.13, -0.045, 0.212],
};
export const shapeOf = (w, h) => (w / h > 0.8 ? 'wide' : 'tall');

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

/** x of the cat on the glass: beside the buttons, and on the screen of a phone. omikuji.css repeats it for the hand that strokes it (--cat). */
export function catAt(w, h) {
  const f = windowFor(w, h);
  return shapeOf(w, h) === 'wide' ? Math.max(0.135, 160 / f.m) : Math.min(0.16, f.x1 - 34 / f.m);
}

/** A point of the scene as seen from EYE, on the glass. */
export function toGlass([x, y, z]) {
  const t = 1 / (EYE[2] - z);
  return [x * t, EYE[1] + (y - EYE[1]) * t];
}

/** A point of the scene as seen from EYE, in screen pixels. */
export function toScreen(point, w, h) {
  const f = windowFor(w, h);
  const [x, y] = toGlass(point);
  return [(x - f.x0) * f.m, (f.y1 - y) * f.m];
}

/** The part of a w × h screen that a photo covers in slot i of the cord, peg included: left, top, right, bottom in pixels. */
export function printArea(photo, i, shape, w, h) {
  const { x, up, flat } = PRINTS[shape];
  const box = printBox(photo);
  const wide = photo.flat ? flat : up;
  const y = cordY(x[i]);
  const [left, top] = toScreen([x[i] - wide / 2, y + 0.005, -0.246], w, h);
  const [right, bottom] = toScreen([x[i] + wide / 2, y - (box.h - box.grip) * (wide / box.w), -0.246], w, h);
  return { left, top, right, bottom };
}
