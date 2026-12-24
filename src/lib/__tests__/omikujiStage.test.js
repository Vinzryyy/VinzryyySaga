import { describe, expect, it } from 'vitest';
import { CABINET, CORD, cordY, drawerAt, EYE, TIES, toScreen, WINDOWS, windowFor } from '../../components/omikuji/stage/layout';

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

  it('hangs the cord between its poles, lowest in the middle', () => {
    expect(cordY(CORD.x0)).toBeCloseTo(CORD.y);
    expect(cordY(CORD.x1)).toBeCloseTo(CORD.y);
    expect(cordY((CORD.x0 + CORD.x1) / 2)).toBeCloseTo(CORD.y - CORD.sag);
    TIES.forEach((x) => expect(x > CORD.x0 && x < CORD.x1).toBe(true));
    expect(EYE[1]).toBeCloseTo(0.172);
  });
});
