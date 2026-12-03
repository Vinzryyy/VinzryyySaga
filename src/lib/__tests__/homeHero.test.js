import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { describe, expect, it } from 'vitest';
import { SITE_CONFIG } from '../../config/siteConfig';
import { homeHeroSlides, injectHeroPreload, stripHeroPreload } from '../homeHero';

const indexHtml = readFileSync(resolve(cwd(), 'index.html'), 'utf8');
const preloads = (html) => html.match(/<link\s[^>]*data-home-hero[^>]*>/g) || [];

describe('homeHeroSlides', () => {
  it('prefers backgrounds, then background, then the portrait', () => {
    expect(homeHeroSlides({ hero: { backgrounds: ['/a.webp', '/b.webp'], background: '/c.webp' } })).toEqual(['/a.webp', '/b.webp']);
    expect(homeHeroSlides({ hero: { backgrounds: [], background: '/c.webp' } })).toEqual(['/c.webp']);
    expect(homeHeroSlides({ hero: {}, eli: { portrait: '/p.webp' } })).toEqual(['/p.webp']);
  });

  it('starts the real home page on a file that exists in public/', () => {
    // A preload of a missing file would cost a request and still miss the paint.
    const [first] = homeHeroSlides({ hero: SITE_CONFIG.home.hero, eli: SITE_CONFIG.eli });
    expect(first).toMatch(/^\/[^/]/);
    expect(existsSync(resolve(cwd(), 'public', first.slice(1)))).toBe(true);
  });
});

describe('injectHeroPreload', () => {
  it('adds one high-priority image preload to the real index.html, inside <head>', () => {
    const html = injectHeroPreload(indexHtml, '/archive/img-002.webp');
    const [tag] = preloads(html);
    expect(preloads(html)).toHaveLength(1);
    expect(tag).toContain('rel="preload"');
    expect(tag).toContain('as="image"');
    expect(tag).toContain('href="/archive/img-002.webp"');
    expect(tag).toContain('fetchpriority="high"');
    expect(html.indexOf(tag)).toBeLessThan(html.indexOf('</head>'));
  });

  it('replaces its own tag on a second run instead of adding another', () => {
    const twice = injectHeroPreload(injectHeroPreload(indexHtml, '/old.webp'), '/new.webp');
    expect(preloads(twice)).toHaveLength(1);
    expect(twice).toContain('href="/new.webp"');
  });

  it('strips back to the original HTML for the per-page copies', () => {
    expect(stripHeroPreload(injectHeroPreload(indexHtml, '/archive/img-002.webp'))).toBe(indexHtml);
  });

  it('refuses a template without exactly one </head>', () => {
    expect(() => injectHeroPreload('<html><body></body></html>', '/a.webp')).toThrow(/<\/head>/);
  });
});
