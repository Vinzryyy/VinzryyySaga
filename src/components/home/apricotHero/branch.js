/**
 * An apricot branch that grows along a path and breaks into blossom, drawn on
 * canvases. Everything is planned once from a fixed seed, so a branch keeps its
 * shape from visit to visit; draw(t) then paints the moment t seconds in.
 */

// Tip, middle and base of a petal, and its outline.
const COLOURS = [
  ['#fffafa', '#ffdbe4', '#f07d9f', 'rgb(214 96 128 / 0.32)'],
  ['#fff1f4', '#fdbccd', '#e4597f', 'rgb(200 70 108 / 0.34)'],
  ['#fffaf4', '#ffdcc6', '#f08a6c', 'rgb(214 110 80 / 0.32)'],
];
const KINDS = ['open', 'side', 'bud'];
const SPRITE = 168;
const TAU = 6.2832;

const clamp01 = (x) => Math.min(1, Math.max(0, x));

const newCanvas = (size) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return [canvas, canvas.getContext('2d')];
};

const petal = (g, [tip, middle, base, outline], r, angle, wide = 1) => {
  g.save();
  g.rotate(angle);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-r * 0.32 * wide, -r * 0.14, -r * 0.7 * wide, -r * 0.6, -r * 0.36 * wide, -r * 0.92);
  g.quadraticCurveTo(-r * 0.14 * wide, -r * 1.07, 0, -r * 0.94);
  g.quadraticCurveTo(r * 0.14 * wide, -r * 1.07, r * 0.36 * wide, -r * 0.92);
  g.bezierCurveTo(r * 0.7 * wide, -r * 0.6, r * 0.32 * wide, -r * 0.14, 0, 0);
  const fill = g.createRadialGradient(0, 0, r * 0.02, 0, -r * 0.15, r);
  fill.addColorStop(0, base);
  fill.addColorStop(0.36, middle);
  fill.addColorStop(1, tip);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = outline;
  g.lineWidth = 1.1;
  g.stroke();
  // veins
  g.globalAlpha = 0.5;
  g.lineWidth = 0.7;
  for (const s of [-0.16, 0, 0.16]) {
    g.beginPath();
    g.moveTo(0, -r * 0.2);
    g.quadraticCurveTo(s * r, -r * 0.5, s * r * 1.5, -r * 0.78);
    g.stroke();
  }
  g.restore();
};

const sepals = (g, r) => {
  g.fillStyle = '#8d2b3a';
  for (const a of [-0.7, 0, 0.7]) {
    g.save();
    g.rotate(a);
    g.beginPath();
    g.ellipse(0, -r * 0.42, r * 0.24, r * 0.48, 0, 0, TAU);
    g.fill();
    g.restore();
  }
  g.beginPath();
  g.arc(0, 0, r * 0.3, 0, TAU);
  g.fill();
};

const openBlossom = (g, colour, random) => {
  const r = SPRITE * 0.44;
  [0, 2, 4, 1, 3].forEach((i) => petal(g, colour, r, (i / 5) * TAU + random(-0.06, 0.06), random(0.94, 1.06)));
  g.strokeStyle = '#cf4a72';
  g.lineWidth = 1.2;
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4 + random(-0.2, 0.2);
    const length = r * random(0.2, 0.46);
    const x = Math.cos(a) * length;
    const y = Math.sin(a) * length;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(x * 0.5 + 2, y * 0.5 - 2, x, y);
    g.stroke();
    g.fillStyle = i % 4 ? '#ffc94d' : '#e9813a';
    g.beginPath();
    g.arc(x, y, SPRITE * 0.0135, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#a8c65a';
  g.beginPath();
  g.arc(0, 0, SPRITE * 0.017, 0, TAU);
  g.fill();
};

const sideBlossom = (g, colour) => {
  const r = SPRITE * 0.46;
  g.translate(0, SPRITE * 0.24);
  petal(g, colour, r * 0.94, -0.72, 0.8);
  petal(g, colour, r * 0.94, 0.72, 0.8);
  petal(g, colour, r, 0, 1.05);
  petal(g, colour, r * 0.82, -0.36, 0.86);
  petal(g, colour, r * 0.82, 0.36, 0.86);
  sepals(g, r * 0.36);
};

const bud = (g, [tip, middle, base, outline]) => {
  const r = SPRITE * 0.25;
  g.translate(0, SPRITE * 0.16);
  const fill = g.createRadialGradient(-r * 0.3, -r * 0.9, r * 0.1, 0, -r * 0.5, r * 1.3);
  fill.addColorStop(0, tip);
  fill.addColorStop(0.5, middle);
  fill.addColorStop(1, base);
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(0, -r * 0.62, r * 0.82, r * 0.98, 0, 0, TAU);
  g.fill();
  g.strokeStyle = outline;
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(-r * 0.5, -r * 1.2);
  g.quadraticCurveTo(r * 0.2, -r * 0.8, r * 0.1, r * 0.1);
  g.stroke();
  sepals(g, r * 0.62);
};

const PAINT = { open: openBlossom, side: sideBlossom, bud };

/** One flower, painted once and stamped many times. Its soft shadow is part of
    the picture: a canvas shadow per flower and frame makes phones stutter. */
const sprite = (kind, colour, random) => {
  const [flower, g] = newCanvas(SPRITE);
  g.translate(SPRITE / 2, SPRITE / 2);
  PAINT[kind](g, colour, random);
  const [canvas, h] = newCanvas(SPRITE);
  h.shadowColor = 'rgb(96 34 40 / 0.34)';
  h.shadowBlur = SPRITE * 0.055;
  h.shadowOffsetY = SPRITE * 0.018;
  h.drawImage(flower, SPRITE * 0.05, SPRITE * 0.05, SPRITE * 0.9, SPRITE * 0.9);
  return canvas;
};
const SPRITE_SCALE = 1.11; // the flower fills 90% of its picture

/** Catmull-Rom spline through every point of the path. */
const smooth = (path, steps) => {
  const p = [path[0], ...path, path.at(-1)];
  const out = [];
  for (let i = 1; i < p.length - 2; i++) {
    for (let j = 0; j < steps; j++) {
      const u = j / steps;
      out.push([0, 1].map((k) => {
        const [a, b, c, d] = [p[i - 1][k], p[i][k], p[i + 1][k], p[i + 2][k]];
        return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3);
      }));
    }
  }
  return out;
};

// How far the main stem has come after a part q of its time, and back.
const eased = (q) => 1 - (1 - q) ** 1.7;
const uneased = (p) => 1 - (1 - p) ** (1 / 1.7);
// A flower opens a little too far, then settles.
const spring = (q) => 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2;

/**
 * @param canvases  { wood, blossoms, front? }, already sized by CSS; flowers for
 *                  which inFront(x, y) is true go on the front canvas
 * @param path      points [x, y] in CSS px, from the foot of the branch to its tip
 * @param side      which side most twigs grow on (-1 or 1), 0 for both
 * @param avoid     (x, y) => true where neither twig nor flower may be
 */
export const growBranch = ({
  canvases, path, thickness, bloom, duration = 1.9, density = 1, side = 0, seed = 11,
  inFront = () => false, avoid = () => false,
}) => {
  let state = seed;
  const random = (a = 0, b = 1) => {
    state = (state * 16807) % 2147483647;
    return a + ((state - 1) / 2147483646) * (b - a);
  };

  const sprites = { open: [], side: [], bud: [] };
  for (const colour of COLOURS) for (const kind of KINDS) sprites[kind].push(sprite(kind, colour, random));

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for (const canvas of Object.values(canvases)) {
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
  }
  const wood = canvases.wood.getContext('2d');
  const behind = canvases.blossoms.getContext('2d');
  const front = canvases.front?.getContext('2d');

  const stems = [];
  const flowers = [];

  const addFlower = (x, y, heading, at, scale = 1) => {
    if (avoid(x, y)) return;
    const pick = random();
    const kind = pick < 0.6 ? 'open' : pick < 0.8 ? 'side' : 'bud';
    const size = kind === 'open' ? random(0.7, 1.3) : kind === 'side' ? random(0.65, 0.95) : random(0.5, 0.72);
    const turn = kind === 'open' ? random(0, 6.28) : heading + 1.57 + random(-0.5, 0.5);
    const picture = sprites[kind][Math.floor(random(0, 2.999))];
    flowers.push({ x, y, size: bloom * scale * size, turn, picture, at: at + random(0.02, 0.3), front: inFront(x, y) });
  };

  const addTwig = (x, y, heading, length, width, from, mayFork) => {
    const n = 16;
    const points = [[x, y, width]];
    const bend = random(-0.055, 0.055);
    let a = heading;
    for (let i = 1; i <= n; i++) {
      a += bend + random(-0.05, 0.05) - Math.sin(a + 1.57) * 0.012;
      x += Math.cos(a) * (length / n);
      y += Math.sin(a) * (length / n);
      points.push([x, y, width * (1 - (i / n) * 0.82)]);
    }
    if (points.some(([px, py]) => avoid(px, py))) return;
    const lasts = 0.22 + (length / bloom) * 0.05;
    const when = (i) => from + (i / n) * lasts;
    stems.push({ points, from, lasts, drawn: 0 });
    addFlower(x, y, a, when(n), 1.06);
    for (let i = 4; i < n; i += Math.max(2, Math.round(random(2, 5) / density))) {
      const s = random() < 0.5 ? -1 : 1;
      const [bx, by] = points[i];
      const away = bloom * random(0.14, 0.42);
      addFlower(bx + Math.cos(a + s * 1.4) * away, by + Math.sin(a + s * 1.4) * away, a + s * 1.2, when(i), 0.92);
    }
    if (!mayFork) return;
    for (const f of [0.42, 0.7]) {
      if (random() >= 0.78) continue;
      const i = Math.round(n * f);
      const s = random() < 0.5 ? -1 : 1;
      addTwig(points[i][0], points[i][1], a + s * random(0.5, 0.95), length * random(0.38, 0.58), points[i][2] * 0.72, when(i), false);
    }
  };

  // The main stem: the path, made a little crooked, thinning towards its tip.
  const main = smooth(path, 34);
  const count = main.length;
  let dx = 0;
  let dy = 0;
  main.forEach((p, i) => {
    dx = dx * 0.86 + random(-1, 1) * thickness * 0.05;
    dy = dy * 0.86 + random(-1, 1) * thickness * 0.05;
    p[0] += dx;
    p[1] += dy;
    p.push(thickness * ((1 - i / count) ** 0.75 * 0.86 + 0.14) * (1 + 0.1 * Math.sin(i * 0.7) * random(0.3, 1)));
  });
  stems.push({ points: main, from: 0, lasts: duration, drawn: 0, main: true });

  const reached = (i) => uneased(i / count) * duration;
  const stride = Math.max(3, Math.round(7 / density));
  for (let i = Math.round(count * 0.05), s = 1; i < count - 2; i += Math.round(stride * random(0.75, 1.4)), s = -s) {
    const [x, y, width] = main[i];
    const [x2, y2] = main[Math.min(count - 1, i + 2)];
    const along = Math.atan2(y2 - y, x2 - x);
    const to = side && random() < 0.72 ? side : s;
    if (random() < 0.5) {
      addTwig(x, y, along + to * random(0.55, 1.15), bloom * random(1.5, 3.6) * (1 - (i / count) * 0.25), Math.max(1.6, width * 0.42), reached(i), true);
    } else {
      addFlower(x + Math.cos(along + to * 1.5) * width * 0.7, y + Math.sin(along + to * 1.5) * width * 0.7, along + to * 1.3, reached(i) + 0.12, 0.96);
    }
  }
  const [endX, endY] = main[count - 1];
  addFlower(endX, endY, 0, duration, 1.1);
  const end = Math.max(...flowers.map((f) => f.at)) + 0.6;

  /** The stretch of a stem from point i to point j: bark, and light on its upper side. */
  const strokeStem = (points, i, j) => {
    wood.lineCap = 'round';
    for (let k = i; k < j; k++) {
      const [x0, y0, w0] = points[k];
      const [x1, y1, w1] = points[k + 1];
      const w = (w0 + w1) / 2;
      wood.strokeStyle = '#4b2a26';
      wood.lineWidth = w;
      wood.beginPath();
      wood.moveTo(x0, y0);
      wood.lineTo(x1, y1);
      wood.stroke();
      if (w <= 3) continue;
      const a = Math.atan2(y1 - y0, x1 - x0) - 1.57;
      const up = Math.cos(a) + Math.sin(a) < 0 ? 1 : -1;
      const ox = Math.cos(a) * w * 0.24 * up;
      const oy = Math.sin(a) * w * 0.24 * up;
      wood.strokeStyle = 'rgb(150 98 80 / 0.55)';
      wood.lineWidth = w * 0.24;
      wood.beginPath();
      wood.moveTo(x0 + ox, y0 + oy);
      wood.lineTo(x1 + ox, y1 + oy);
      wood.stroke();
    }
  };

  return {
    /** Seconds until the last flower is open. */
    end,
    /** Paints the moment t (never go back in time). Returns whether there is more to come. */
    draw(t) {
      wood.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const stem of stems) {
        const q = clamp01((t - stem.from) / stem.lasts);
        const to = Math.floor((stem.main ? eased(q) : q) * (stem.points.length - 1));
        if (to > stem.drawn) {
          strokeStem(stem.points, stem.drawn, to);
          stem.drawn = to;
        }
      }
      for (const g of [behind, front]) {
        if (!g) continue;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      }
      for (const f of flowers) {
        const q = Math.min(1, (t - f.at) / 0.5);
        if (q <= 0) continue;
        const g = f.front && front ? front : behind;
        const scale = f.size * SPRITE_SCALE * spring(q) * dpr;
        const turn = f.turn + (1 - q) * 0.9;
        const c = Math.cos(turn) * scale;
        const s = Math.sin(turn) * scale;
        g.setTransform(c, s, -s, c, f.x * dpr, f.y * dpr);
        g.drawImage(f.picture, -0.5, -0.5, 1, 1);
      }
      return t < end;
    },
  };
};
