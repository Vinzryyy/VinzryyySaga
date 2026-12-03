// @vitest-environment node
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { DEFAULT_FRAME_ID, FRAMES, LOGO_ASPECT, frameById } from '../../data/photostripFrames';
import { BLEED, coverCrop, fitWithin, frameProblems, framesFor, grid, slotMapFor, slotRects, windowAspect } from '../photostripLayout';

const frame = (extra = {}) => ({
  id: 'contoh',
  name: 'Contoh',
  image: '/Photobox/contoh.webp',
  size: [600, 1800],
  windows: grid({ xs: [40], ys: [60, 460, 860, 1260], w: 520, h: 360 }),
  shots: [4, 2],
  credit: { name: 'Penggemar', url: 'https://example.com/karya' },
  ...extra,
});

describe('frame geometry', () => {
  it('lists windows column by column', () => {
    expect(grid({ xs: [10, 300], ys: [20, 200], w: 100, h: 50 })).toEqual([
      { x: 10, y: 20, w: 100, h: 50 },
      { x: 10, y: 200, w: 100, h: 50 },
      { x: 300, y: 20, w: 100, h: 50 },
      { x: 300, y: 200, w: 100, h: 50 },
    ]);
  });

  it('draws each photo BLEED px past its window', () => {
    expect(BLEED).toBe(2);
    expect(slotRects(frame())[0]).toEqual({ x: 38, y: 58, w: 524, h: 364 });
  });

  it('repeats the photos when there are fewer than windows, so 3 fill both strips', () => {
    const harmoni = frameById('harmoni');
    expect(slotMapFor(harmoni, 3)).toEqual([0, 1, 2, 0, 1, 2]);
    expect(slotMapFor(harmoni, 6)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(slotMapFor(frame(), 2)).toEqual([0, 1, 0, 1]);
  });

  it('keeps the measured windows of the HarmoniKebaikan frame', () => {
    expect(frameById('harmoni').windows.map((w) => slotRects({ windows: [w] })[0])).toEqual([
      { x: 39, y: 189, w: 512, h: 354 }, { x: 39, y: 595, w: 512, h: 354 }, { x: 39, y: 1001, w: 512, h: 354 },
      { x: 629, y: 189, w: 512, h: 354 }, { x: 629, y: 595, w: 512, h: 354 }, { x: 629, y: 1001, w: 512, h: 354 },
    ]);
  });

  it('crops the middle of a photo to the box shape', () => {
    expect(coverCrop(1280, 720, 4 / 3)).toEqual({ sx: 160, sy: 0, sw: 960, sh: 720 });
    expect(coverCrop(720, 1280, 4 / 3)).toEqual({ sx: 0, sy: 370, sw: 720, sh: 540 });
    expect(coverCrop(1200, 800, 1.5)).toEqual({ sx: 0, sy: 0, sw: 1200, sh: 800 });
  });

  it('only ever scales down', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ w: 1600, h: 1200 });
    expect(fitWithin(800, 600, 1600)).toEqual({ w: 800, h: 600 });
  });

  it('finds the frames for a number of photos', () => {
    expect(framesFor(FRAMES, 3).map((f) => f.id)).toEqual(['harmoni', 'aprikot']);
    expect(framesFor(FRAMES, 4).map((f) => f.id)).toEqual(['krem', 'film']);
    expect(framesFor(FRAMES, 2).map((f) => f.id)).toEqual(['krem', 'film']);
  });
});

describe('frameProblems', () => {
  it('passes a good entry', () => {
    expect(frameProblems(frame())).toEqual([]);
  });

  it('names what is wrong', () => {
    const problems = (extra) => frameProblems(frame(extra)).join(' | ');
    expect(problems({ id: 'Bad Id' })).toMatch(/id must be/);
    expect(problems({ image: '/Photobox/FRAME ARMEN 2.png' })).toMatch(/without spaces/);
    expect(problems({ shots: [3] })).toMatch(/shots: 3 must be a whole number that divides the 4 windows/);
    expect(problems({ windows: [{ x: 0, y: 60, w: 520, h: 360 }] })).toMatch(/inside the image/);
    expect(problems({ windows: [{ x: 40, y: 60, w: 520, h: 360 }, { x: 40, y: 460, w: 300, h: 360 }], shots: [2] })).toMatch(/different shape/);
    expect(problems({ credit: { name: '' } })).toMatch(/credit.name/);
    expect(problems({ credit: { name: 'X', url: 'http://example.com' } })).toMatch(/https/);
    expect(problems({ logos: [{ x: 1, y: 2, width: 3, color: 'red' }] })).toMatch(/logo 1/);
  });
});

describe('FRAMES', () => {
  it('are all valid, with unique ids and a default', () => {
    expect(FRAMES.flatMap(frameProblems)).toEqual([]);
    expect(new Set(FRAMES.map((f) => f.id)).size).toBe(FRAMES.length);
    expect(frameById(DEFAULT_FRAME_ID).id).toBe(DEFAULT_FRAME_ID);
    expect(frameById('no-such-frame').id).toBe(DEFAULT_FRAME_ID);
  });

  it('offer a frame for every Foto Bareng room size (2–4 people)', () => {
    for (const people of [2, 3, 4]) expect(framesFor(FRAMES, people).length, `${people} people`).toBeGreaterThan(0);
  });

  it('keep each logo inside the image and off the photos', () => {
    for (const f of FRAMES) {
      for (const logo of f.logos ?? []) {
        const box = { x: logo.x, y: logo.y, w: logo.width, h: logo.width / LOGO_ASPECT };
        expect(box.x >= 0 && box.y >= 0 && box.x + box.w <= f.size[0] && box.y + box.h <= f.size[1], f.id).toBe(true);
        for (const win of f.windows) {
          const apart = box.x + box.w <= win.x || win.x + win.w <= box.x || box.y + box.h <= win.y || win.y + win.h <= box.y;
          expect(apart, `${f.id}: a logo covers a window`).toBe(true);
        }
      }
    }
  });

  it('have the transparent windows the data says, with the frame opaque around them', async () => {
    for (const f of FRAMES) {
      const file = resolve(cwd(), `public${f.image}`);
      const { data, info } = await sharp(file, { density: 72 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      expect([info.width, info.height], `${f.id}: size`).toEqual(f.size);
      const alpha = (x, y) => data[(Math.round(y) * info.width + Math.round(x)) * 4 + 3];

      f.windows.forEach(({ x, y, w, h }, i) => {
        const where = `${f.id} window ${i + 1}`;
        // Inside: a grid over the window, plus points just inside each edge.
        // A frame may let art reach into a window (HarmoniKebaikan's
        // characters do), so most points, not all, must be see-through.
        const inside = [];
        for (let gx = 0; gx < 5; gx++) for (let gy = 0; gy < 5; gy++) inside.push([x + 8 + ((w - 16) * gx) / 4, y + 8 + ((h - 16) * gy) / 4]);
        for (let k = 0; k < 5; k++) {
          const fx = x + 8 + ((w - 16) * k) / 4;
          const fy = y + 8 + ((h - 16) * k) / 4;
          inside.push([fx, y + 3], [fx, y + h - 4], [x + 3, fy], [x + w - 4, fy]);
        }
        const clear = inside.filter(([px, py]) => alpha(px, py) < 16).length / inside.length;
        expect(clear, `${where}: see-through inside`).toBeGreaterThan(0.6);
        expect(alpha(x + w / 2, y + h / 2), `${where}: centre`).toBeLessThan(16);
        // Outside: 4 px beyond the middle of each edge the frame covers the photo's bleed.
        for (const [px, py] of [[x + w / 2, y - 4], [x + w / 2, y + h + 3], [x - 4, y + h / 2], [x + w + 3, y + h / 2]]) {
          expect(alpha(px, py), `${where}: opaque at ${px},${py}`).toBeGreaterThan(240);
        }
      });
    }
  });

  it('give the HarmoniKebaikan windows their measured shape', () => {
    expect(windowAspect(frameById('harmoni'))).toBeCloseTo(508 / 350, 5);
  });
});
