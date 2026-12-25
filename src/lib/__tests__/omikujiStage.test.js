import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CABINET, CORD, cordY, drawerAt, EYE, FACES, FIGURE, GUEST_Z, guestAt, printArea, printBox, PRINTS, shapeOf, TIES, toScreen, WINDOWS, windowFor,
} from '../../components/omikuji/stage/layout';
import { FIGURES } from '../../components/omikuji/figures';
import { EKSPRESI } from '../../data/lemariWajah';
import { startingOutfit, writeSaved } from '../lemari';

const SCREENS = [[320, 568], [360, 640], [390, 844], [412, 915], [430, 932], [600, 960], [768, 1024], [844, 390], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1080]];

describe('omikuji stage layout', () => {
  it('puts drawer 1 top left, 10 top right and 100 bottom right, all inside the cabinet', () => {
    const [a, b, c] = [1, 10, 100].map(drawerAt);
    expect(a[0]).toBeLessThan(b[0]);
    expect(a[1]).toBeCloseTo(b[1]);
    expect(c[0]).toBeCloseTo(b[0]);
    expect(c[1]).toBeLessThan(b[1]);
    for (let no = 1; no <= 100; no++) {
      const [x, y] = drawerAt(no);
      expect(x).toBeGreaterThan(CABINET.x0);
      expect(x).toBeLessThan(CABINET.x1);
      expect(y).toBeGreaterThan(CABINET.y0);
      expect(y).toBeLessThan(CABINET.y1);
    }
  });

  it('never shows more than the pictures cover', () => {
    for (const [w, h] of SCREENS) {
      const f = windowFor(w, h);
      expect(f.x0).toBeGreaterThan(Math.max(WINDOWS.sky[0], WINDOWS.table[0]));
      expect(f.x1).toBeLessThan(Math.min(WINDOWS.sky[1], WINDOWS.table[1]));
      expect(f.y1).toBeLessThan(WINDOWS.sky[3]);
      expect(f.y0).toBeGreaterThan(WINDOWS.table[2]);
    }
  });

  it('keeps the box, Arme and Eli on every screen, and the cabinet on wide ones', () => {
    for (const [w, h] of SCREENS) {
      for (const p of [[-0.13, 0.04, 0.03], [0.133, 0.09, -0.012], [0, 0.234, 0]]) {
        const [x, y] = toScreen(p, w, h);
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(w);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(h);
      }
      if (w / h > 1.55 && w / h < 2.2) expect(toScreen([CABINET.x1, 0.2, CABINET.front], w, h)[0]).toBeLessThan(w);
    }
  });

  it('seats every figure whole on every screen, beside the button', () => {
    for (const [w, h] of SCREENS) {
      for (const [id, [wide, tall]] of Object.entries(FIGURES)) {
        const x = guestAt(w, h, wide) * (EYE[2] - GUEST_Z);
        const [left, top] = toScreen([x - wide / 2, tall, GUEST_Z], w, h);
        const [right, feet] = toScreen([x + wide / 2, 0, GUEST_Z], w, h);
        expect(right, `${id}, ${w} x ${h}`).toBeLessThan(w);
        expect(feet, `${id}, ${w} x ${h}`).toBeLessThan(h);
        expect(top, `${id}, ${w} x ${h}`).toBeGreaterThan(h * 0.55);
        // the button is 198 px wide, in the middle of the box
        expect(left - toScreen([0, 0.1, 0], w, h)[0], `${id}, ${w} x ${h}`).toBeGreaterThan(100);
      }
    }
  });

  it('hangs the cord between its poles, lowest in the middle', () => {
    expect(cordY(CORD.x0)).toBeCloseTo(CORD.y);
    expect(cordY(CORD.x1)).toBeCloseTo(CORD.y);
    expect(cordY((CORD.x0 + CORD.x1) / 2)).toBeCloseTo(CORD.y - CORD.sag);
    Object.values(TIES).flat().forEach((x) => expect(x > CORD.x0 && x < CORD.x1).toBe(true));
    expect(EYE[1]).toBeCloseTo(0.172);
  });

  it('hangs the photos side by side, with the slips of the visitor between them', () => {
    for (const shape of ['tall', 'wide']) {
      const { x, up, flat } = PRINTS[shape];
      x.forEach((a, i) => {
        expect(a - flat / 2).toBeGreaterThan(CORD.x0);
        expect(a + flat / 2).toBeLessThan(CORD.x1);
        x.slice(i + 1).forEach((b) => expect(Math.abs(a - b), `${shape}: two flat photos`).toBeGreaterThanOrEqual(flat));
        TIES[shape].forEach((t) => expect(Math.abs(a - t), `${shape}: a slip at ${t}`).toBeGreaterThan(up / 2 + 0.01));
      });
    }
  });

  it('has room for the newest photo on every screen, below the cord', () => {
    for (const [w, h] of SCREENS) for (const photo of [{ w: 1365, h: 2048, flat: false }, { w: 1600, h: 1066, flat: true }]) {
      const a = printArea(photo, 0, shapeOf(w, h), w, h);
      expect(a.left, `${w} x ${h}`).toBeGreaterThan(0);
      expect(a.right, `${w} x ${h}`).toBeLessThan(w);
      expect((a.right - a.left) / (a.bottom - a.top)).toBeCloseTo(photo.flat ? 1.3 : 0.66, 0);
      const cord = toScreen([PRINTS[shapeOf(w, h)].x[0], cordY(PRINTS[shapeOf(w, h)].x[0]), CORD.z], w, h)[1];
      expect(a.top).toBeLessThan(cord);
      expect(a.bottom - cord).toBeGreaterThan(25);
    }
  });

  it('prints a photo whole, below its peg', () => {
    for (const [w, h] of [[1365, 2048], [1600, 1066], [1173, 2048]]) {
      const p = printBox({ w, h, flat: w > h });
      expect(p.inner / p.tall).toBeCloseTo(w / h, 1);
      expect(p.top + p.edge + p.tall).toBeLessThan(p.h);
      expect(p.grip).toBeLessThan(p.top);
    }
  });
});

/** Width and height of a WebP with an alpha channel. */
const sizeOf = (name) => {
  const b = readFileSync(`src/assets/omikuji/${name}.webp`);
  expect(b.toString('latin1', 12, 16)).toBe('VP8X');
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
};

describe('Eli on the table', () => {
  it('has her ready-made pictures in the sizes eliLook.js draws', () => {
    expect(sizeOf('eli-yukata')).toEqual([FIGURE.w, FIGURE.h]);
    expect(sizeOf('eli-yukata-faces')).toEqual([FIGURE.face[2] * FACES.length, FIGURE.face[3]]);
  });

  it('only makes faces Lemari Eli knows', () => {
    const known = EKSPRESI.map((e) => e.id);
    FACES.forEach((id) => expect(known).toContain(id));
  });

  it('looks for her clothes where Lemari Eli keeps them', () => {
    localStorage.clear();
    writeSaved(startingOutfit(), '', 'polaroid');
    const [key] = Object.keys(localStorage);
    expect(readFileSync('src/components/omikuji/OmikujiStage.jsx', 'utf8')).toContain(`localStorage.getItem('${key}')`);
    localStorage.clear();
  });
});
