// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  OUT_CSS,
  OUT_FONT,
  ROOT,
  findUsedNames,
  glyphCoverage,
  parseSubsetCss,
  readUpstream,
} from '../../../scripts/build-remixicon-subset.mjs';

// The site ships only the Remix Icons it uses (src/remixicon.css plus a
// subset woff2, both written by scripts/build-remixicon-subset.mjs). An
// icon added to a page without re-running that script renders as an empty
// box, and nothing else would notice, so these tests do.

// Names used in src/ that are not in Remix Icon at all render blank with
// or without the subset. None left (the last three were swapped on 2 Dec
// 2026); if one is ever needed temporarily, list it here.
const KNOWN_BLANK = new Set();

const RERUN = 'run `node scripts/build-remixicon-subset.mjs` and commit src/remixicon.css and the woff2';

const used = findUsedNames();
const upstream = readUpstream();
const subsetCss = readFileSync(path.join(ROOT, OUT_CSS), 'utf8');
const subset = parseSubsetCss(subsetCss);
const where = (name) => `${name} (${[...used.get(name)].join(', ')})`;

describe('Remix Icon subset', () => {
  it('finds the icons the site uses', () => {
    // Guards the scan itself: an empty result would pass every check below.
    expect(used.size).toBeGreaterThan(100);
  });

  it('has a rule for every icon used in src/, index.html and public JSON', () => {
    const missing = [...used.keys()].filter(
      (name) => upstream.glyphs.has(name) && !subset.has(name),
    );
    expect(missing.map(where), `missing from the subset: ${RERUN}`).toEqual([]);
  });

  it('keeps the sizing helpers (ri-lg, ri-2x, ri-fw…) that are used', () => {
    const missing = [...used.keys()].filter(
      (name) => upstream.helpers.has(name) && !subsetCss.includes(`.${name} {`),
    );
    expect(missing.map(where), RERUN).toEqual([]);
  });

  it('uses only names that exist in Remix Icon', () => {
    const unknown = [...used.keys()].filter(
      (name) => !upstream.glyphs.has(name) && !upstream.helpers.has(name) && !KNOWN_BLANK.has(name),
    );
    expect(unknown.map(where), `not Remix Icon ${upstream.version} names, they render blank; see remixicon.com`).toEqual([]);
  });

  it('maps each icon to the codepoint of the installed remixicon package', () => {
    // After a remixicon upgrade that renumbers glyphs, a stale subset would
    // draw the wrong icons.
    const stale = [...subset].filter(([name, cp]) => upstream.glyphs.get(name) !== cp).map(([name]) => name);
    expect(stale, RERUN).toEqual([]);
  });

  it('has a glyph in the subset font for every icon rule', async () => {
    const coverage = await glyphCoverage(readFileSync(path.join(ROOT, OUT_FONT)), [...subset.values()]);
    const blank = [...subset].filter(([, cp]) => !coverage.get(cp)).map(([name]) => name);
    expect(blank, RERUN).toEqual([]);
  });
});
