/**
 * Link previews. Runs after `vite build` (see "build" in package.json) and
 * writes dist/<page>/index.html for every public page and every Eli Note,
 * Rekap Live, weekly summary, Album Momen and news article: a copy of
 * dist/index.html with that page's title, description, URL and share image
 * already in <head>.
 *
 * WhatsApp, X, Discord, LINE and Telegram build previews from the raw HTML
 * without running JavaScript, so before this every shared link showed the
 * homepage's preview. Vercel serves these files ahead of the SPA rewrite in
 * vercel.json, and the app boots from them exactly as from index.html.
 *
 * Meta comes from src/lib/pageMeta.js, the same source as each page's <Seo>.
 * Data comes from public/data/, so every EliRecorder publish (which triggers
 * a deploy) gets previews for its new notes and recaps.
 *
 * /wrapped-2026 also gets its own opening screen in place of the site's splash
 * (src/lib/wrappedOpening.js explains why). If that can't be made, the page
 * keeps the splash and the build goes on.
 * /mini-games/lemari gets its opening pictures and scripts named in <head>
 * (src/lib/lemariAwal.js), with the same fallback.
 *
 * Usage: node scripts/prerender-meta.js [buildDir], buildDir defaulting to
 * dist/ (pass another one to try it on a scratch build).
 */

import { readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { publishedNotes } from '../src/lib/eliNotes.js';
import { publicRecaps } from '../src/lib/liveRecaps.js';
import { mergeEnrichments } from '../src/lib/galleryEnrichments.js';
import { injectMeta, prerenderRoutes, routeFile } from '../src/lib/prerender.js';
import { injectWrappedOpening } from '../src/lib/wrappedOpening.js';
import { injectLemariAwal } from '../src/lib/lemariAwal.js';
import { PAGES } from '../src/lib/pageMeta.js';
import { GALLERY_IMAGES } from '../src/data/galleryData.js';
import NEWS_ARTICLES from '../src/data/newsArticles.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.resolve(root, process.argv[2] || 'dist');
const publicDir = path.join(root, 'public');

const readData = async (file) => {
  try {
    return JSON.parse(await fs.readFile(path.join(publicDir, 'data', file), 'utf8'));
  } catch (e) {
    console.warn(`prerender-meta: could not read public/data/${file} (${e.message}); its pages keep the default preview`);
    return null;
  }
};
const exists = (p) => fs.access(p).then(() => true, () => false);

const withOpening = async (html) => {
  try {
    const [css, files] = await Promise.all([fs.readFile(path.join(root, 'src/components/wrapped/pembuka.css'), 'utf8'), fs.readdir(path.join(dist, 'assets'))]);
    return injectWrappedOpening(html, { css, files });
  } catch (e) {
    console.warn(`prerender-meta: ${PAGES.wrapped2026.path} keeps the site's splash: ${e.message}`);
    return html;
  }
};

const withLemariAwal = async (html) => {
  try {
    const assets = path.join(dist, 'assets');
    return injectLemariAwal(html, { files: await fs.readdir(assets), read: (f) => readFileSync(path.join(assets, f), 'utf8') });
  } catch (e) {
    console.warn(`prerender-meta: ${PAGES.lemari.path} loads its pictures late: ${e.message}`);
    return html;
  }
};
const OWN_HEAD = { [PAGES.wrapped2026.path]: withOpening, [PAGES.lemari.path]: withLemariAwal };

try {
  const template = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
  const [notes, recaps, enrichments] = await Promise.all(['eli-notes.json', 'live-recaps.json', 'gallery-enrichments.json'].map(readData));
  const { routes, skipped } = prerenderRoutes({
    notes: publishedNotes(notes),
    recaps: publicRecaps(recaps),
    images: mergeEnrichments(GALLERY_IMAGES, enrichments),
    articles: NEWS_ARTICLES,
  });

  let written = 0;
  for (const route of routes) {
    const file = routeFile(route.path);
    // Never shadow a real file from public/ that answers the same URL.
    if (await exists(path.join(publicDir, file))) {
      skipped.push({ path: route.path, reason: `public/${file} already exists` });
      continue;
    }
    const out = path.join(dist, file);
    await fs.mkdir(path.dirname(out), { recursive: true });
    const html = injectMeta(template, route.meta);
    await fs.writeFile(out, (await OWN_HEAD[route.path]?.(html)) ?? html);
    written += 1;
  }
  for (const s of skipped) console.warn(`prerender-meta: skipped ${s.path}: ${s.reason}`);
  console.log(`prerender-meta: wrote ${written} pages with their own link preview`);
} catch (e) {
  console.error(`prerender-meta: ${e.message}`);
  process.exit(1);
}
