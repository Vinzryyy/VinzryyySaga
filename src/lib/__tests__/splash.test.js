import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SITE_CONFIG } from '../../config/siteConfig';
import { hideSplash, homeSplash } from '../splash';

const html = readFileSync(resolve(cwd(), 'index.html'), 'utf8');
const frame = readFileSync(resolve(cwd(), 'src/components/home/apricotHero/frame.css'), 'utf8');
const { titleLines, photo } = SITE_CONFIG.home.hero;

describe('the splash in index.html', () => {
  // On the home page it is the beginning of the first screen, which React then
  // continues: any difference between the two would show as a jump.
  const splash = new DOMParser().parseFromString(html, 'text/html').getElementById('preloader');

  it("has the first screen's own title", () => {
    expect([...splash.querySelectorAll('.apricot-title span')].map((line) => line.textContent)).toEqual(titleLines);
  });

  // vite.config.js writes frame.css there, so both stand on the same frame.
  it("has the first screen's own frame", () => {
    expect(html.match(/<style>[\s\S]*?<\/style>/)[0].split('@apricot-frame;')).toHaveLength(2);
  });

  it("has the first screen's own photo, which exists", () => {
    expect(html).toContain(`photo.src = "${photo.src}"`);
    expect(html).toContain(`background: url("${photo.src}")`);
    expect(frame).toContain(`aspect-ratio: ${photo.width} / ${photo.height}`);
    expect(existsSync(resolve(cwd(), 'public', photo.src.slice(1)))).toBe(true);
  });
});

describe('the inline script in index.html', () => {
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const page = document.documentElement;
  const loaded = [];
  class FakeImage {
    set src(src) { loaded.push(src); }
    decode() { return Promise.resolve(); }
  }
  const visit = async (path) => {
    window.history.replaceState(null, '', path);
    new Function('Image', script)(FakeImage);
    await Promise.resolve();
    return [...page.classList];
  };

  beforeEach(() => {
    page.className = '';
    loaded.length = 0;
    sessionStorage.clear();
    localStorage.clear();
    document.body.innerHTML = '<div id="preloader"></div>';
  });
  afterEach(() => {
    page.className = '';
    delete page.dataset.motion;
    document.body.innerHTML = '';
    window.history.replaceState(null, '', '/');
  });

  it('starts the entrance on the home page, every time', async () => {
    expect(await visit('/?utm_source=x')).toEqual(['splash-home', 'splash-photo']);
    expect(homeSplash()).toBe(document.getElementById('preloader'));
    hideSplash();
    page.className = '';
    expect(await visit('/')).toContain('splash-home');
  });

  it('loads the photo on no other page, nor on the way to a section further down', async () => {
    for (const path of ['/gallery', '/#data', '/tidak-ada']) expect(await visit(path)).toEqual([]);
    expect(loaded).toEqual([]);
    expect(homeSplash()).toBeNull();
  });

  it('shows the logo once per tab', async () => {
    await visit('/gallery');
    hideSplash();
    expect(await visit('/gallery')).toEqual(['preloader-skip']);
  });

  it('keeps still for a visitor who paused the animations', async () => {
    localStorage.setItem('armeniaca_motion', 'off');
    await visit('/');
    expect(page.dataset.motion).toBe('off');
  });
});
