/**
 * The home hero's backdrop slides. Shared by the home page, which paints
 * them, and scripts/prerender-meta.js, which preloads the first one, so the
 * preload always names the image the page paints first.
 *
 * That first slide is the home page's largest paint, but the browser only
 * learns its URL once the JS bundle, then the lazy Home chunk, have loaded
 * and rendered. A <link rel="preload"> in the HTML starts the download
 * while the scripts are still arriving. Only the home page's HTML gets it:
 * the per-page copies that prerender-meta.js writes are left without it.
 *
 * Pure and Node-safe (no React, no DOM).
 */

/** Slide URLs from SITE_CONFIG: home.hero.backgrounds, else home.hero.background, else eli.portrait. */
export const homeHeroSlides = ({ hero = {}, eli = {} } = {}) => {
  if (Array.isArray(hero.backgrounds) && hero.backgrounds.length > 0) return hero.backgrounds;
  if (hero.background) return [hero.background];
  return [eli.portrait];
};

// Marks the tag so a second build run replaces it instead of adding another.
const MARK = 'data-home-hero';
const TAG_RE = new RegExp(`\\s*<link\\s[^>]*\\b${MARK}\\b[^>]*>`, 'g');

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The HTML without the home hero preload (for every page but the home page). */
export const stripHeroPreload = (html) => html.replace(TAG_RE, '');

/**
 * The HTML with a high-priority preload of `href` just before </head>.
 * Throws when there isn't exactly one </head>, so a template change fails
 * the build instead of shipping a page without the preload.
 */
export const injectHeroPreload = (html, href) => {
  const clean = stripHeroPreload(html);
  const heads = clean.match(/<\/head>/g) || [];
  if (heads.length !== 1) throw new Error(`index.html should have exactly one </head>, found ${heads.length}`);
  const tag = `<link rel="preload" as="image" href="${escapeAttr(href)}" fetchpriority="high" ${MARK} />`;
  return clean.replace('</head>', () => `  ${tag}\n  </head>`);
};
