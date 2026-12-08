// @vitest-environment node
// The Lemari Eli art checks (scripts/lemari-check/core.mjs) on small drawn cases.
import { describe, expect, it } from 'vitest';
import * as C from '../../../scripts/lemari-check/core.mjs';

const { W, N } = C;
const layer = () => new Uint8Array(N);
const fill = (a, [x0, y0, x1, y1], v = 255) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) a[y * W + x] = v;
  return a;
};
const LEFT_LEG = [470, 870, 540, 1640];
const RIGHT_LEG = [626, 870, 696, 1640];
const legs = () => fill(fill(layer(), LEFT_LEG, 1), RIGHT_LEG, 1);

describe('neck', () => {
  const regions = { neckline: fill(layer(), [560, 340, 606, 420], 1) };

  it('measures how much of the neck a garment covers', () => {
    expect(C.neckCover(fill(layer(), [500, 300, 680, 600]), regions).share).toBe(1);
    expect(C.neckCover(fill(layer(), [500, 421, 680, 600]), regions).share).toBe(0);
    expect(C.neckCover(fill(layer(), [560, 381, 606, 420]), regions).share).toBeCloseTo(0.49, 1);
  });

  it("fingerprints what was looked at, coarse enough for re-encoding but not for a new drawing", () => {
    const rgba = new Uint8Array(N * 4).fill(200);
    const box = [480, 290, 206, 160];
    const before = C.fingerprint(rgba, box);
    const nudged = Uint8Array.from(rgba);
    nudged[(300 * W + 583) * 4] = 203;
    expect(C.fingerprint(nudged, box)).toBe(before);
    const redrawn = Uint8Array.from(rgba);
    redrawn[(300 * W + 583) * 4 + 3] = 0;
    expect(C.fingerprint(redrawn, box)).not.toBe(before);
  });
});

describe("Eli's base showing", () => {
  const tube = fill(layer(), [500, 440, 660, 520], 1);

  it('counts tube top left open or seen through', () => {
    const covers = fill(layer(), [480, 420, 680, 540]);
    expect(C.baseShows(covers, tube)).toMatchObject({ open: 0, sheer: 0 });
    expect(C.baseShows(fill(Uint8Array.from(covers), [570, 470, 579, 479], 0), tube).open).toBe(100);
    expect(C.baseShows(fill(layer(), [480, 420, 680, 540], 180), tube).sheer).toBe(161 * 81);
  });
});

describe('clean files', () => {
  it('finds stray pixels, but not a detached piece of the design', () => {
    const garment = fill(layer(), [500, 500, 700, 700]);
    expect(C.specks(garment).n).toBe(0);
    expect(C.specks(fill(Uint8Array.from(garment), [760, 600, 762, 602])).n).toBe(1);
    expect(C.specks(fill(Uint8Array.from(garment), [706, 600, 708, 602])).n).toBe(0);
    expect(C.specks(fill(Uint8Array.from(garment), [800, 600, 814, 614])).n).toBe(0);
  });

  it('finds a hairline gap, but not a round hole', () => {
    const garment = fill(layer(), [500, 500, 700, 700]);
    expect(C.cracks(garment).n).toBe(0);
    expect(C.cracks(fill(Uint8Array.from(garment), [600, 560, 600, 600], 0)).n).toBe(1);
    expect(C.cracks(fill(Uint8Array.from(garment), [600, 600, 602, 602], 0)).n).toBe(0);
  });

  it('finds almost invisible pixels away from the garment, not its soft edge', () => {
    const garment = fill(layer(), [500, 500, 700, 700]);
    expect(C.haze(fill(Uint8Array.from(garment), [720, 500, 739, 549], 10)).n).toBe(1000);
    expect(C.haze(fill(Uint8Array.from(garment), [701, 500, 703, 549], 10)).n).toBe(0);
    expect(C.haze(fill(layer(), [500, 500, 700, 700], 90)).n).toBe(0);
  });
});

describe('shoes against the clothes over and under them', () => {
  const legsNear = C.dilate(legs(), 3);
  const boots = fill(fill(layer(), [462, 1200, 548, 1645]), [618, 1200, 704, 1645]);

  it("finds a dress's hem from its skirt, not from tights painted on the legs", () => {
    const skirt = fill(layer(), [440, 700, 730, 1000]);
    expect(C.skirtHem(skirt, legsNear)).toBe(1000);
    const withTights = fill(fill(Uint8Array.from(skirt), LEFT_LEG), RIGHT_LEG);
    expect(C.skirtHem(withTights, legsNear)).toBe(1000);
  });

  it('flags boots drawn over a long skirt, not over tights under a short one', () => {
    const long = fill(layer(), [440, 700, 730, 1450]);
    expect(C.shoesOverSkirt(boots, long, C.skirtHem(long, legsNear)).n).toBeGreaterThan(C.LIMITS.pair);
    const short = fill(fill(fill(layer(), [440, 700, 730, 1000]), LEFT_LEG), RIGHT_LEG);
    expect(C.shoesOverSkirt(boots, short, C.skirtHem(short, legsNear)).n).toBe(0);
  });

  it('flags a boot shaft wider than the trouser leg over it, not a foot under the hem', () => {
    const slim = fill(fill(layer(), [472, 870, 538, 1560]), [628, 870, 694, 1560]);
    expect(C.bootsPeek(boots, slim).n).toBeGreaterThan(C.LIMITS.pair);
    const wide = fill(fill(layer(), [450, 870, 560, 1560]), [606, 870, 716, 1560]);
    expect(C.bootsPeek(boots, wide).n).toBe(0);
    const flats = fill(fill(layer(), [455, 1540, 555, 1645]), [611, 1540, 711, 1645]);
    expect(C.bootsPeek(flats, slim).n).toBe(0);
  });

  it('counts shoes a layer above would hide, under a dress only below its hem', () => {
    expect(C.shoesHidden(boots, fill(layer(), [440, 700, 730, 1300])).n).toBe(2 * 87 * 101);
    const long = fill(layer(), [440, 700, 730, 1450]);
    expect(C.shoesHidden(boots, long, C.skirtHem(long, legsNear)).n).toBe(0);
    const tights = fill(fill(Uint8Array.from(long), LEFT_LEG), RIGHT_LEG);
    expect(C.shoesHidden(boots, tights, C.skirtHem(tights, legsNear)).n).toBe(2 * 71 * 190);
  });

  it('checks each shoe sits on its foot', () => {
    const regions = { feet: fill(fill(layer(), [480, 1530, 530, 1640], 1), [636, 1530, 686, 1640], 1) };
    const onFeet = fill(fill(layer(), [476, 1530, 534, 1644]), [632, 1530, 690, 1644]);
    for (const f of C.shoeFit(onFeet, regions)) expect(Math.abs(f.dx)).toBeLessThanOrEqual(1);
    const shifted = fill(fill(layer(), [506, 1530, 564, 1644]), [662, 1530, 720, 1644]);
    expect(C.shoeFit(shifted, regions).map((f) => f.dx)).toEqual([30, 30]);
    const short = fill(fill(layer(), [476, 1530, 534, 1600]), [632, 1530, 690, 1600]);
    expect(C.shoeFit(short, regions).map((f) => f.below)).toEqual([-40, -40]);
  });
});

describe('base regions', () => {
  it('refuse a base that no longer looks like the one the checks were tuned on', () => {
    expect(() => C.assertRegions({ tube: layer(), shorts: layer(), neckline: layer(), feet: layer() })).toThrow(/retune/);
  });
});
