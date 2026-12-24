import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TIERS } from '../../data/omikuji';
import { photoOf } from '../../data/omikujiPhotos';
import { RANK_GLYPHS } from '../omikujiCard';

const file = (url) => path.resolve('public', url.slice(1));

describe('the photos in the drawers', () => {
  const all = Array.from({ length: 100 }, (_, i) => ({ no: i + 1, ...photoOf(i + 1) }));

  it('has one for every number, never the same one twice', () => {
    expect(all.every((p) => p.url)).toBe(true);
    expect(new Set(all.map((p) => p.url)).size).toBe(100);
    expect(photoOf(0)).toBe(null);
    expect(photoOf(101)).toBe(null);
  });

  it('points at files that exist, in every size it names', () => {
    for (const p of all) {
      const urls = [p.url, p.thumb, ...(p.sets || []).flatMap((set) => set.split(', ').map((s) => s.split(' ')[0]))];
      for (const url of urls) expect(existsSync(file(url)), `number ${p.no}: ${url}`).toBe(true);
    }
  });

  it('carries a real date and a size for each', () => {
    for (const p of all) {
      expect(p.date, `number ${p.no}`).toMatch(/^20(1[89]|2\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
      expect(p.w).toBeGreaterThan(600);
      expect(p.h).toBeGreaterThan(600);
      expect(p.flat).toBe(p.w > p.h);
      expect(p.event).not.toMatch(/·/);
    }
  });
});

it('draws every rank with the glyphs in kanji.webp', () => {
  for (const t of Object.values(TIERS)) for (const c of t.kanji) expect(RANK_GLYPHS.includes(c), `${c} in ${t.kanji}`).toBe(true);
});
