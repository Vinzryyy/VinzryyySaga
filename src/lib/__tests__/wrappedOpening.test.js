// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAMBAR_PEMBUKA, LAYAR_HP } from '../../components/wrapped/pembuka';
import { PAGES } from '../pageMeta';
import { injectMeta } from '../prerender';
import { SEA, injectWrappedOpening } from '../wrappedOpening';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const CSS = read('../../components/wrapped/pembuka.css');
const files = ['index-AbCd1234.css', 'laut-Ab_-1234.mp3', ...Object.values(GAMBAR_PEMBUKA).map((name) => `${name}-Ab_-1234.webp`)];
// What Vite adds to index.html in a build.
const SHEET = '<link rel="stylesheet" crossorigin href="/assets/index-AbCd1234.css">';
const TEMPLATE = injectMeta(read('../../../index.html'), PAGES.wrapped2026).replace('</head>', `  ${SHEET}\n  </head>`);
const page = (build) => injectWrappedOpening(TEMPLATE, { css: CSS, files, ...build });
const count = (html, text) => html.split(text).length - 1;

describe('injectWrappedOpening', () => {
  it("swaps the site's splash for the page's own screen, right before the app", () => {
    const html = page();
    expect(html).not.toContain('id="preloader"');
    expect(count(html, 'id="pembuka-wrapped"')).toBe(1);
    expect(html.indexOf('id="pembuka-wrapped"')).toBeLessThan(html.indexOf('<div id="root">'));
    expect(html.indexOf('id="pembuka-wrapped"')).toBeGreaterThan(html.indexOf('<body>'));
    for (const name of Object.values(GAMBAR_PEMBUKA)) expect(html).toContain(`/assets/${name}-Ab_-1234.webp`);
  });

  it('styles it in the page itself, and lets the site CSS load behind it', () => {
    const html = page();
    const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
    expect(style).toContain('#pembuka-wrapped .duyung');
    expect(style).not.toContain('/*');
    expect(style).not.toContain('#preloader');
    expect(count(html, SHEET)).toBe(1);
    expect(html.indexOf(SHEET)).toBeGreaterThan(html.indexOf('id="pembuka-wrapped"'));
    expect(html).not.toMatch(/<link rel="preload" as="(?:font|image)"/);
  });

  it("keeps the page's meta and the inline script the CSP allows", () => {
    const html = page();
    const scripts = (s) => s.match(/<script[\s\S]*?<\/script>/g);
    expect(scripts(html)).toEqual(scripts(TEMPLATE));
    expect(html.match(/<title>.*<\/title>/)[0]).toBe(TEMPLATE.match(/<title>.*<\/title>/)[0]);
    expect(count(html, 'property="og:')).toBe(count(TEMPLATE, 'property="og:'));
  });

  it("colours the address bar like the sea and remembers the site's own colour", () => {
    const own = TEMPLATE.match(/<meta name="theme-color" content="([^"]*)"/)[1];
    expect(page()).toContain(`<meta name="theme-color" content="${SEA}" data-asal="${own}" />`);
  });

  it('refuses to make half a screen', () => {
    expect(() => page({ files: files.filter((f) => !f.startsWith('pembuka-judul')) })).toThrow('pembuka-judul');
    expect(() => injectWrappedOpening(TEMPLATE.replace('id="preloader"', 'id="splash"'), { css: CSS, files })).toThrow('#preloader');
  });
});

it('the picture and its place change at the same screen size', () => {
  expect(CSS).toContain(`@media ${LAYAR_HP} {`);
});
