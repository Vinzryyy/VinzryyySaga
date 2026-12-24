/**
 * The opening screen of /wrapped-2026, written into that page's own HTML by
 * scripts/prerender-meta.js. Without it a visitor from a shared link first
 * sees the site's brown splash, and Eli only once the 3D has loaded: about
 * 4 seconds on 4G and 14 on a bad signal.
 *
 * What it shows and how it is laid out live with the page
 * (components/wrapped/pembuka.js and pembuka.css), because the page puts up
 * the same screen when it is opened from inside the site. The page also takes
 * it away again: src/main.jsx only knows #preloader, which this replaces.
 *
 * Pure and Node-safe (no React, no DOM).
 */

import { GAMBAR_PEMBUKA, ID_PEMBUKA, isiPembuka } from '../components/wrapped/pembuka.js';

/** The sea of the first section, for the browser's address bar. */
export const SEA = '#0a7596';

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Vite adds an 8-character hash: 'laut-tegak' → 'laut-tegak-D7x9Max9.webp'. */
const findPicture = (files, name) => {
  const re = new RegExp(`^${name}-[\\w-]{8}\\.webp$`);
  const found = files.filter((f) => re.test(f));
  if (found.length !== 1) throw new Error(`expected one ${name}-[hash].webp in assets/, found ${found.length}`);
  return `/assets/${found[0]}`;
};

// Replaces the one match of `re`, and throws when index.html no longer has exactly one.
const swap = (html, label, re, by) => {
  const found = html.match(new RegExp(re.source, 'g')) || [];
  if (found.length !== 1) throw new Error(`index.html should have exactly one ${label}, found ${found.length}`);
  return html.replace(re, () => by);
};

/**
 * The page's HTML with the splash swapped for its own opening screen.
 *
 * @param {string} html index.html, with the page's meta already in it
 * @param {{ css: string, files: string[] }} build the text of pembuka.css and the file names in dist/assets
 */
export const injectWrappedOpening = (html, { css, files }) => {
  const pictures = Object.fromEntries(Object.entries(GAMBAR_PEMBUKA).map(([key, name]) => [key, escapeAttr(findPicture(files, name))]));
  const theme = html.match(/<meta name="theme-color" content="([^"]*)"/)?.[1] ?? '';

  // The splash's logo and the site's own fonts are not on this screen: they would only slow Eli down.
  let out = html.replace(/\s*<link rel="preload" as="(?:font|image)"[^>]*>/g, '');
  // data-asal: what the page puts back when the visitor goes on to the rest of the site
  out = swap(out, 'theme-color', /<meta name="theme-color"[^>]*>/, `<meta name="theme-color" content="${SEA}" data-asal="${theme}" />`);
  out = swap(out, 'inline <style>', /<style>[\s\S]*?<\/style>/, `<style>\n${css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*\n/g, '\n').trim()}\n    </style>`);
  // The site's own CSS moves behind the screen: a browser paints what comes before a stylesheet without waiting for it.
  const sheets = out.match(/<link rel="stylesheet"[^>]*>/g) || [];
  out = out.replace(/\s*<link rel="stylesheet"[^>]*>/g, '');
  const screen = `<div id="${ID_PEMBUKA}" role="status" aria-label="Memuat Eli 2026 Wrapped">${isiPembuka(pictures)}</div>`;
  return swap(out, '#preloader', /<div id="preloader"[\s\S]*?(?=\s*<div id="root">)/, [screen, ...sheets].join('\n    '));
};
