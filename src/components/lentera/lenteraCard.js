/**
 * The "Aku menyalakan lentera ke-N" card: a 1080 × 1920 story image drawn
 * on a canvas in Malam Lentera's night colours, with the drawn "15" made of
 * fifteen lit lanterns (lenteraShapes.js, the same numbers as the SVG art).
 * Stories drop links, so like the arcade cards (lib/storyCard) it prints
 * the page URL and the "karya penggemar" line.
 *
 * The page draws it before any tap and keeps it as a Blob, so sharing runs
 * straight from the tap: mobile browsers refuse navigator.share after an
 * await, and the CSP's connect-src blocks fetch() of a data: URL.
 */

import { STORY_H, STORY_W, wrapLines } from '../../lib/storyCard';
import {
  FIFTEEN_CENTER,
  FIFTEEN_POINTS,
  FIFTEEN_STROKES,
  LANTERN_BODY,
  LANTERN_COLORS as LC,
  LANTERN_RIBS,
  seededRandom,
} from './lenteraShapes';

const SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';
const CREAM = '#FDF6E3';
const GOLD = '#E8C77A';
const GROUND = '#0A0E22';
const CX = STORY_W / 2;

const loadFonts = async () => {
  if (!document.fonts?.load) return;
  const wanted = [`900 120px ${SERIF}`, `700 76px ${SERIF}`, `800 36px ${SANS}`, `600 40px ${SANS}`];
  // A font that never arrives must not hold the card back: the system fonts will do.
  await Promise.race([
    Promise.all(wanted.map((f) => document.fonts.load(f))).catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
};

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/** One lit lantern at (x, y), in the units of the current transform. */
const drawLantern = (ctx, x, y, s) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const halo = ctx.createRadialGradient(0, 1, 0, 0, 1, 17);
  halo.addColorStop(0, 'rgba(255, 210, 122, 0.6)');
  halo.addColorStop(1, 'rgba(255, 210, 122, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 1, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = LC.cap;
  roundRect(ctx, -4.5, -12, 9, 2.8, 1.2);
  ctx.fill();
  // The SVG's objectBoundingBox gradient (cx 50%, cy 60%, r 65%) in user units.
  const paper = ctx.createRadialGradient(0, 1.3, 0, 0, 1.3, 11.7);
  paper.addColorStop(0, LC.paper[0]);
  paper.addColorStop(0.55, LC.paper[1]);
  paper.addColorStop(1, LC.paper[2]);
  const body = new Path2D(LANTERN_BODY);
  ctx.fillStyle = paper;
  ctx.fill(body);
  ctx.strokeStyle = LC.stroke;
  ctx.lineWidth = 0.8;
  ctx.stroke(body);
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = LC.rib;
  ctx.lineWidth = 0.6;
  ctx.stroke(new Path2D(LANTERN_RIBS));
  ctx.globalAlpha = 1;
  ctx.fillStyle = LC.cap;
  roundRect(ctx, -5, 8.2, 10, 2.2, 1);
  ctx.fill();
  ctx.fillStyle = LC.flame;
  ctx.beginPath();
  ctx.ellipse(0, 12.6, 1.5, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const drawTree = (ctx, x, base) => {
  ctx.fillStyle = GROUND;
  ctx.fillRect(x - 6, base - 58, 12, 62);
  for (const [dx, dy, r] of [[0, -70, 32], [-26, -54, 24], [26, -54, 24], [0, -96, 24]]) {
    ctx.beginPath();
    ctx.arc(x + dx, base + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
};

/**
 * Draw the card. spec:
 *   number  the lantern number, already formatted ('28.512')
 *   seed    seeds the stars, so the same lantern always gets the same sky
 *   frame   '15 tahun JKT48 · 8 tahun Eli'
 *   dates   the line under the "15"
 *   note    the line under the number
 *   url     printed at the bottom (no https://)
 * → HTMLCanvasElement
 */
export async function drawLanternCard({ number, seed = 1, frame, dates, note, url }) {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = STORY_W;
  canvas.height = STORY_H;
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, STORY_H);
  sky.addColorStop(0, '#0B1030');
  sky.addColorStop(0.45, '#1A1B45');
  sky.addColorStop(0.8, '#2E2150');
  sky.addColorStop(1, '#3B2348');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STORY_W, STORY_H);

  const rand = seededRandom(seed);
  ctx.fillStyle = '#FFF6DA';
  for (let i = 0; i < 110; i += 1) {
    const x = rand() * STORY_W;
    const y = rand() * 1560;
    const r = 1 + rand() * 2.4;
    ctx.globalAlpha = 0.25 + rand() * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The drawn "15", every lantern lit, on a warm aura. Text stays below
  // y ≈ 190 and above STORY_H - 170: Instagram lays its own bars over
  // the top and bottom of a story.
  const S = 3.2;
  const cy = 570;
  const aura = ctx.createRadialGradient(CX, cy, 0, CX, cy, 520);
  aura.addColorStop(0, 'rgba(255, 200, 97, 0.2)');
  aura.addColorStop(1, 'rgba(255, 200, 97, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, STORY_W, 1100);
  ctx.save();
  ctx.translate(CX - FIFTEEN_CENTER[0] * S, cy - FIFTEEN_CENTER[1] * S);
  ctx.scale(S, S);
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.6)';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const d of FIFTEEN_STROKES) ctx.stroke(new Path2D(d));
  for (const [x, y] of FIFTEEN_POINTS) drawLantern(ctx, x, y, 1.15);
  ctx.restore();

  // Thin gold frame, like the arcade cards.
  ctx.strokeStyle = GOLD;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 4;
  roundRect(ctx, 48, 48, STORY_W - 96, STORY_H - 96, 36);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = GOLD;
  ctx.font = `800 36px ${SANS}`;
  ctx.letterSpacing = '10px';
  ctx.fillText('MALAM LENTERA', CX, 190);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = CREAM;
  ctx.globalAlpha = 0.92;
  ctx.font = `700 40px ${SANS}`;
  ctx.fillText(frame, CX, 250);
  ctx.globalAlpha = 0.62;
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText(dates, CX, 925);
  ctx.globalAlpha = 1;

  ctx.font = `700 76px ${SERIF}`;
  ctx.fillText('Aku menyalakan', CX, 1045);
  ctx.fillText('lentera ke-', CX, 1133);

  let size = 250;
  ctx.font = `900 ${size}px ${SERIF}`;
  while (ctx.measureText(number).width > 880 && size > 120) {
    size -= 10;
    ctx.font = `900 ${size}px ${SERIF}`;
  }
  const baseline = 1345;
  const shine = ctx.createLinearGradient(0, baseline - size * 0.72, 0, baseline);
  shine.addColorStop(0, '#FFE9A8');
  shine.addColorStop(1, '#F2A33A');
  ctx.save();
  ctx.shadowColor = 'rgba(255, 190, 90, 0.55)';
  ctx.shadowBlur = 40;
  ctx.fillStyle = shine;
  ctx.fillText(number, CX, baseline);
  ctx.restore();

  if (note) {
    ctx.fillStyle = CREAM;
    ctx.globalAlpha = 0.88;
    ctx.font = `600 40px ${SANS}`;
    let y = 1432;
    for (const line of wrapLines(ctx, note, 860).slice(0, 2)) {
      ctx.fillText(line, CX, y);
      y += 54;
    }
    ctx.globalAlpha = 1;
  }

  // Hills, the tree, and three lanterns rising from it.
  ctx.fillStyle = GROUND;
  ctx.beginPath();
  ctx.moveTo(0, 1650);
  ctx.bezierCurveTo(220, 1592, 420, 1640, 600, 1626);
  ctx.bezierCurveTo(780, 1612, 940, 1650, STORY_W, 1620);
  ctx.lineTo(STORY_W, STORY_H);
  ctx.lineTo(0, STORY_H);
  ctx.closePath();
  ctx.fill();
  drawTree(ctx, 190, 1640);
  for (const [x, y, s] of [[292, 1566, 2.4], [352, 1536, 1.9], [405, 1578, 1.5]]) drawLantern(ctx, x, y, s);

  ctx.fillStyle = CREAM;
  ctx.font = `800 46px ${SANS}`;
  ctx.fillText(String(url || '').replace(/^https?:\/\//, ''), CX, STORY_H - 230);
  ctx.globalAlpha = 0.7;
  ctx.font = `600 32px ${SANS}`;
  ctx.fillText('Karya penggemar · bukan resmi JKT48', CX, STORY_H - 170);
  ctx.globalAlpha = 1;

  return canvas;
}
