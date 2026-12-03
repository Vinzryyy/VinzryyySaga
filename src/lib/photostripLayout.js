/**
 * Frame geometry for /photostrip and /photostrip/bareng: where each photo goes
 * in a frame, which photo goes where, and a check of a frame entry
 * (src/data/photostripFrames.js). Pure, so the tests and the frame art
 * script use the same numbers the pages draw with.
 */

/**
 * Photos are drawn this many px past every side of their window, under the
 * frame's edge, so the white canvas never shows where a window's edge is
 * anti-aliased.
 */
export const BLEED = 2;

/** Windows listed column by column: each x with every y, top to bottom. */
export const grid = ({ xs, ys, w, h }) => xs.flatMap((x) => ys.map((y) => ({ x, y, w, h })));

/** Where each photo is drawn: its window, BLEED px bigger on every side. */
export const slotRects = (frame, bleed = BLEED) =>
  frame.windows.map(({ x, y, w, h }) => ({ x: x - bleed, y: y - bleed, w: w + 2 * bleed, h: h + 2 * bleed }));

/**
 * Which photo each window shows: window i gets photo i % count. With 3 photos
 * in a two-strip frame listed column by column, both strips get photos 1–3.
 */
export const slotMapFor = (frame, count) => frame.windows.map((_, i) => i % count);

/** Width / height of the frame's windows: the shape the camera preview takes. */
export const windowAspect = (frame) => frame.windows[0].w / frame.windows[0].h;

/** The frames that take exactly `count` photos. */
export const framesFor = (frames, count) => frames.filter((frame) => frame.shots.includes(count));

/**
 * The centred part of a srcW × srcH picture that fills a box of the given
 * width/height ratio without stretching (object-fit: cover).
 */
export function coverCrop(srcW, srcH, aspect) {
  if (srcW / srcH > aspect) {
    const sw = Math.round(srcH * aspect);
    return { sx: Math.round((srcW - sw) / 2), sy: 0, sw, sh: srcH };
  }
  const sh = Math.round(srcW / aspect);
  return { sx: 0, sy: Math.round((srcH - sh) / 2), sw: srcW, sh };
}

/** w × h scaled down so its longer side is at most `max` (never scaled up). */
export function fitWithin(w, h, max) {
  const scale = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

const ID_RE = /^[a-z0-9][a-z0-9-]{0,23}$/;
const SAME_SHAPE = 0.02; // windows may differ in size, not in shape (the camera preview has one)

/**
 * What is wrong with a frame entry, one sentence per problem; [] when it is
 * fine. The tests run it over every frame, so a mistake in a new entry is
 * named before it reaches the site.
 */
export function frameProblems(frame) {
  const problems = [];
  const say = (text) => problems.push(`${frame?.id ?? '(no id)'}: ${text}`);
  if (!frame || typeof frame !== 'object') return ['(frame): not an object'];

  if (!ID_RE.test(frame.id ?? '')) say('id must be 1–24 characters of a–z, 0–9 and -, starting with a letter or digit');
  if (typeof frame.name !== 'string' || !frame.name.trim() || frame.name.length > 40) say('name must be 1–40 characters');
  if (typeof frame.image !== 'string' || !/^\/Photobox\/[A-Za-z0-9._-]+\.(png|webp|svg)$/.test(frame.image)) {
    say('image must be a .png, .webp or .svg in public/Photobox/, without spaces in its name');
  }
  if (frame.thumb !== undefined && !/^\/Photobox\/[A-Za-z0-9._-]+\.(png|webp|jpg|svg)$/.test(frame.thumb)) {
    say('thumb, when given, must be an image in public/Photobox/');
  }

  const [W, H] = Array.isArray(frame.size) ? frame.size : [];
  if (!Number.isInteger(W) || !Number.isInteger(H) || W < 300 || H < 300 || W > 4000 || H > 4000) {
    say('size must be [width, height] in px, each 300–4000');
  }

  const windows = Array.isArray(frame.windows) ? frame.windows : [];
  if (!windows.length || windows.length > 12) say('windows must list 1–12 windows');
  windows.forEach((win, i) => {
    const { x, y, w, h } = win ?? {};
    if (![x, y, w, h].every(Number.isInteger) || w < 50 || h < 50) {
      say(`window ${i + 1} needs whole-number x, y, w, h (w and h at least 50)`);
      return;
    }
    // BLEED px of room on every side, for the photo drawn under the frame's edge.
    if (x < BLEED || y < BLEED || x + w > W - BLEED || y + h > H - BLEED) say(`window ${i + 1} must sit inside the image, ${BLEED} px from its edges`);
    if (windows[0]?.w && Math.abs(w / h - windows[0].w / windows[0].h) > SAME_SHAPE * (windows[0].w / windows[0].h)) {
      say(`window ${i + 1} has a different shape (width / height) from window 1`);
    }
  });

  const shots = Array.isArray(frame.shots) ? frame.shots : [];
  if (!shots.length) say('shots must list how many photos the frame takes, e.g. [4]');
  shots.forEach((n) => {
    if (!Number.isInteger(n) || n < 1 || n > windows.length || windows.length % n !== 0) {
      say(`shots: ${n} must be a whole number that divides the ${windows.length} windows`);
    }
  });
  if (new Set(shots).size !== shots.length) say('shots lists a count twice');

  (frame.logos ?? []).forEach((logo, i) => {
    if (![logo?.x, logo?.y, logo?.width].every(Number.isFinite) || !/^#[0-9a-fA-F]{6}$/.test(logo?.color ?? '')) {
      say(`logo ${i + 1} needs x, y, width and a #rrggbb color`);
    }
  });

  const credit = frame.credit;
  if (!credit || typeof credit.name !== 'string' || !credit.name.trim() || credit.name.length > 60) {
    say('credit.name must say who made the frame (1–60 characters)');
  }
  if (credit?.url !== undefined && !/^https:\/\/[^\s"'<>]+$/.test(credit.url)) say('credit.url, when given, must be an https:// link');

  return problems;
}
