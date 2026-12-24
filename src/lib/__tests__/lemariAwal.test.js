import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hitungVersi } from '../../../scripts/lemari-versi.mjs';
import { BASE_LAYERS, fullSrc } from '../../data/lemari';
import { LEMARI_VERSI } from '../../data/lemariVersi';
import { SKRIP_AWAL, gambarAwal, injectLemariAwal } from '../lemariAwal';

const html = readFileSync(resolve(cwd(), 'index.html'), 'utf8');
const build = { files: ['Lemari-abcd1234.js', 'lemari-zzzz9999.js', 'index-x.js'], read: () => 'import{a}from"./react-vendor-1.js";import"./seo-2.js";const p=()=>import("./later-3.js")' };

describe('opening pictures of Lemari Eli', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    document.head.innerHTML = '';
    window.history.replaceState(null, '', '/');
  });

  it('names pictures that exist', () => {
    const list = [...gambarAwal(), fullSrc(BASE_LAYERS.body)];
    expect(list.length).toBeGreaterThan(2);
    for (const src of list) expect(existsSync(resolve(cwd(), `public${src.split('?')[0]}`)), src).toBe(true);
  });

  it('puts them and the page scripts in <head>, leaving out lazy ones', () => {
    const out = injectLemariAwal(html, build);
    expect(out).toContain(`href="${fullSrc(BASE_LAYERS.body)}"`);
    expect(out).toContain('href="/assets/Lemari-abcd1234.js"');
    expect(out).toContain('href="/assets/seo-2.js"');
    expect(out).not.toContain('later-3.js');
    expect(out).toContain(`<script>${SKRIP_AWAL}</script>`);
    expect(() => injectLemariAwal(html, { ...build, files: [] })).toThrow(/expected one/);
  });

  it('fetches the opening costume only for a visitor without a look of their own', () => {
    const jalan = (url, saved) => {
      document.head.innerHTML = '<meta name="lemari-awal" content="/a.webp /b.webp">';
      localStorage.clear();
      if (saved) localStorage.setItem('armeniaca_lemari', '{}');
      window.history.replaceState(null, '', url);
      new Function(SKRIP_AWAL)();
      return document.head.querySelectorAll('link[rel="preload"]').length;
    };
    expect(jalan('/mini-games/lemari')).toBe(2);
    expect(jalan('/mini-games/lemari?o=bg-konser')).toBe(0);
    expect(jalan('/mini-games/lemari', true)).toBe(0);
  });

  it('the version in the addresses fits the built pictures (node scripts/lemari-versi.mjs)', () => {
    expect(LEMARI_VERSI).toBe(hitungVersi());
  });
});
