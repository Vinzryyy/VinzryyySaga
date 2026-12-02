import { describe, expect, it } from 'vitest';
import { FILTERS, applyFilterSteps, filterCss } from '../photostripFilters';

const pixel = (r, g, b, a = 255) => new Uint8ClampedArray([r, g, b, a]);
const run = (key, data) => {
  applyFilterSteps(data, FILTERS[key].steps);
  return [...data];
};

describe('photostrip filters', () => {
  it('keeps the CSS the previews have always used', () => {
    expect(FILTERS.none.css).toBe('none');
    expect(FILTERS.grayscale.css).toBe('grayscale(100%)');
    expect(FILTERS.warm.css).toBe('sepia(40%) saturate(130%) brightness(108%)');
    expect(FILTERS.vintage.css).toBe('sepia(60%) contrast(88%) brightness(96%)');
    expect(filterCss([])).toBe('none');
  });

  it('leaves pixels alone on Normal', () => {
    expect(run('none', pixel(12, 34, 56))).toEqual([12, 34, 56, 255]);
  });

  it('turns colours into their luminance on Grayscale', () => {
    expect(run('grayscale', pixel(255, 0, 0))).toEqual([54, 54, 54, 255]);
    expect(run('grayscale', pixel(0, 255, 0))).toEqual([182, 182, 182, 255]);
    expect(run('grayscale', pixel(0, 0, 255))).toEqual([18, 18, 18, 255]);
  });

  it('tints grey towards red and away from blue on Warm', () => {
    const [r, g, b] = run('warm', pixel(128, 128, 128));
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
  });

  it('lifts black and dims white on Vintage', () => {
    const [blackR] = run('vintage', pixel(0, 0, 0));
    const [whiteR, , whiteB] = run('vintage', pixel(255, 255, 255));
    expect(blackR).toBeGreaterThan(0);
    expect(whiteB).toBeLessThan(255);
    expect(whiteR).toBeLessThanOrEqual(255);
  });

  it('never touches alpha', () => {
    for (const key of Object.keys(FILTERS)) {
      expect(run(key, pixel(200, 100, 50, 77))[3]).toBe(77);
    }
  });

  it('rejects a step it does not know', () => {
    expect(() => applyFilterSteps(pixel(1, 2, 3), [['blur', 1]])).toThrow('Unknown filter step');
  });
});
