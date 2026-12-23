import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useIsTouchDevice } from '../useMediaQuery';

/** matchMedia tiruan untuk satu layar: lebar dan jenis penunjuk utamanya. */
const layar = (w, jari) => {
  vi.stubGlobal('matchMedia', (q) => ({
    matches: q.split(',').some((bagian) =>
      bagian.split(' and ').every((s) => {
        const lebar = s.match(/max-width:\s*(\d+)px/);
        if (lebar) return w <= +lebar[1];
        return jari && /hover: none|pointer: coarse/.test(s);
      }),
    ),
    addEventListener() {},
    removeEventListener() {},
  }));
  return renderHook(() => useIsTouchDevice()).result.current;
};
afterEach(() => vi.unstubAllGlobals());

describe('useIsTouchDevice', () => {
  it('HP tegak, HP rebah, dan tablet mendapat kontrol jari', () => {
    for (const w of [360, 390, 667, 844, 932, 1024, 1180, 1366]) expect(layar(w, true), `${w}`).toBe(true);
  });
  it('komputer tidak', () => {
    for (const w of [1024, 1280, 1920]) expect(layar(w, false), `${w}`).toBe(false);
  });
});
