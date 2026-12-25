/**
 * Apricot petals drifting down the first screen, behind the arch, Eli and the
 * text. A quick pointer blows them aside.
 */

// Edge, middle and base of a petal.
const COLOURS = [
  ['#fff8f8', '#ffe1e8', '#f39ab6'],
  ['#fff3f5', '#fbc3d3', '#e66f97'],
  ['#fffaf2', '#ffe3cc', '#f6a27a'],
];
const TAU = Math.PI * 2;

/** One petal, or a whole five-petal blossom, painted once and reused. */
const picture = (size, [edge, middle, base], { blossom = false, back = false } = {}) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  g.translate(size / 2, size / 2);
  const petal = (r) => {
    g.beginPath();
    g.moveTo(0, r);
    g.bezierCurveTo(-r * 0.5, r * 0.62, -r * 1.06, -r * 0.12, -r * 0.6, -r * 0.74);
    g.quadraticCurveTo(-r * 0.3, -r * 1.04, 0, -r * 0.76);
    g.quadraticCurveTo(r * 0.3, -r * 1.04, r * 0.6, -r * 0.74);
    g.bezierCurveTo(r * 1.06, -r * 0.12, r * 0.5, r * 0.62, 0, r);
    const fill = g.createRadialGradient(0, r * 0.95, r * 0.05, 0, r * 0.2, r * 1.5);
    fill.addColorStop(0, base);
    fill.addColorStop(0.42, back ? base : middle);
    fill.addColorStop(1, back ? middle : edge);
    g.fillStyle = fill;
    g.fill();
  };
  if (!blossom) {
    petal(size * 0.46);
    return canvas;
  }
  const r = size * 0.235;
  for (let i = 0; i < 5; i++) {
    g.save();
    g.rotate((i / 5) * TAU);
    g.translate(0, -r * 0.98);
    petal(r);
    g.restore();
  }
  g.strokeStyle = '#c2365f';
  g.fillStyle = '#f7b23b';
  g.lineWidth = size * 0.008;
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    const length = size * (0.07 + (0.055 * ((i * 7) % 5)) / 5);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * length, Math.sin(a) * length);
    g.stroke();
    g.beginPath();
    g.arc(Math.cos(a) * length, Math.sin(a) * length, size * 0.014, 0, TAU);
    g.fill();
  }
  return canvas;
};

const between = (a, b) => a + Math.random() * (b - a);

export const createPetals = ({ canvas, count }) => {
  const g = canvas.getContext('2d');
  const pictures = COLOURS.map((colour) => ({
    petal: picture(96, colour),
    back: picture(96, colour, { back: true }),
    // Painted tiny and enlarged later: a petal close to the lens, out of focus.
    blurred: picture(14, colour),
    blossom: picture(132, colour, { blossom: true }),
  }));
  const wind = { x: -1e4, y: -1e4, vx: 0, vy: 0 };
  let width = 0;
  let height = 0;
  let dpr = 1;
  let petals = [];
  let frame = 0;
  let last = 0;
  let time = 0;

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  };

  const fromAbove = (y = -60, born = time) => {
    const near = Math.random();
    const kind = near > 0.93 ? 'blurred' : near > 0.84 ? 'blossom' : 'petal';
    return {
      kind,
      pictures: pictures[Math.floor(Math.random() * pictures.length)],
      size: kind === 'blurred' ? between(70, 120) : kind === 'blossom' ? between(34, 58) : between(13, 32),
      x: between(-0.1, 1.05) * width,
      y,
      vx: between(10, 40),
      vy: between(40, 90),
      turn: between(0, TAU),
      turning: between(-1.6, 1.6),
      roll: between(0, TAU),
      rolling: between(1.2, 3.6) * (Math.random() < 0.5 ? -1 : 1),
      phase: between(0, TAU),
      born,
    };
  };

  const paint = () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of petals) {
      const flat = p.kind === 'blossom' ? 0.72 + 0.28 * Math.cos(p.roll) : Math.cos(p.roll);
      const scale = p.size * Math.min(1, (time - p.born) / 0.12) * dpr;
      const c = Math.cos(p.turn) * scale;
      const s = Math.sin(p.turn) * scale;
      g.setTransform(c, s, -s * flat, c * flat, p.x * dpr, p.y * dpr);
      g.globalAlpha = p.kind === 'blurred' ? 0.62 : 1;
      g.drawImage(p.kind === 'petal' && flat < 0 ? p.pictures.back : p.pictures[p.kind], -0.5, -0.5, 1, 1);
    }
  };

  const step = (now) => {
    frame = requestAnimationFrame(step);
    const dt = Math.min(0.04, (now - (last || now)) / 1000);
    last = now;
    time += dt;
    const damping = Math.exp(-2.5 * dt);
    for (const p of petals) {
      const falling = 46 + p.size * 1.7;
      p.vx = (p.vx - 22) * damping + 22 + Math.sin(time * 1.1 + p.phase) * 46 * dt;
      p.vy = (p.vy - falling) * damping + falling;
      const distance = (p.x - wind.x) ** 2 + (p.y - wind.y) ** 2;
      if (distance < 32000) {
        const force = (1 - distance / 32000) * Math.min(1, dt * 9);
        p.vx += wind.vx * force;
        p.vy += wind.vy * force;
      }
      p.x += (p.vx + Math.sin(time * 1.7 + p.phase) * 24) * dt;
      p.y += p.vy * dt;
      const lively = 1 + Math.min(3, Math.hypot(p.vx, p.vy) / 260);
      p.turn += p.turning * lively * dt;
      p.roll += p.rolling * lively * dt;
    }
    wind.vx *= damping;
    wind.vy *= damping;
    petals = petals.filter((p) => p.y < height + 80 && p.x > -200 && p.x < width + 200);
    if (petals.length < count && Math.random() < dt * 5) petals.push(fromAbove());
    paint();
  };

  resize();
  return {
    resize,
    /** The pointer passed (x, y) at vx, vy px per second. */
    blow(x, y, vx, vy) {
      Object.assign(wind, { x, y, vx: wind.vx * 0.6 + vx * 0.4, vy: wind.vy * 0.6 + vy * 0.4 });
    },
    /** A still scatter, for visitors who asked for less motion. */
    still() {
      time = Math.max(time, 1);
      petals = Array.from({ length: Math.round(count * 0.7) }, () => fromAbove(between(0.04, 0.98) * height, 0));
      paint();
    },
    start() {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(step);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
};
