import { describe, expect, it } from 'vitest';
import { LIGHT_START, LOW_LIGHT, meanLuma, nextLightState } from '../photostripLight';

const pixels = (...rgb) => new Uint8ClampedArray(rgb.flatMap(([r, g, b]) => [r, g, b, 255]));
const run = (lumas, state = LIGHT_START) => lumas.reduce((s, luma) => nextLightState(s, luma), state);

describe('meanLuma', () => {
  it('weighs green most, then red, then blue', () => {
    expect(meanLuma(pixels([255, 255, 255]))).toBeCloseTo(255, 5);
    expect(meanLuma(pixels([0, 0, 0]))).toBe(0);
    expect(meanLuma(pixels([0, 255, 0]))).toBeGreaterThan(meanLuma(pixels([255, 0, 0])));
    expect(meanLuma(pixels([255, 0, 0]))).toBeGreaterThan(meanLuma(pixels([0, 0, 255])));
  });

  it('averages every pixel, ignoring alpha', () => {
    expect(meanLuma(pixels([0, 0, 0], [200, 200, 200]))).toBeCloseTo(100, 5);
    expect(meanLuma(new Uint8ClampedArray([100, 100, 100, 0]))).toBeCloseTo(100, 5);
    expect(meanLuma(new Uint8ClampedArray([]))).toBeNaN();
  });
});

describe('nextLightState', () => {
  it('waits for a few dark samples before saying it is dark (the camera starts dark)', () => {
    expect(run([20, 20]).dark).toBe(false);
    expect(run([20, 20, 20]).dark).toBe(true);
    expect(run([20, 20, 120, 20, 20]).dark).toBe(false); // one bright sample starts the count again
  });

  it('stays dark until the picture is clearly brighter, so it does not flicker', () => {
    const dark = run([20, 20, 20]);
    expect(run([LOW_LIGHT.enter + 5, LOW_LIGHT.enter + 5, LOW_LIGHT.enter + 5], dark).dark).toBe(true);
    expect(run([LOW_LIGHT.leave, LOW_LIGHT.leave], dark).dark).toBe(false);
    expect(run([LOW_LIGHT.leave, 30, LOW_LIGHT.leave], dark).dark).toBe(true);
  });

  it('ignores a sample that is not a number', () => {
    const state = run([20, 20]);
    expect(nextLightState(state, NaN)).toBe(state);
  });
});
