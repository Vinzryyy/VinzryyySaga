/**
 * A faster first look at /mini-games/lemari: scripts/prerender-meta.js puts
 * this in that page's own HTML. Without it the browser only learns which
 * pictures it needs after three rounds of scripts (the site, the page, then
 * React), which kept Eli away for about 7 seconds on slow 4G.
 *
 * Eli's own drawing is always needed. The opening costume and its background
 * are only for visitors without a shared look (`?o=`) or a saved one, so a
 * small inline script decides. It is the same text on every build (the
 * addresses sit in a <meta>), because the CSP in vercel.json allows it by
 * its hash: src/lib/__tests__/csp.test.js prints the new one after a change.
 *
 * Pure and Node-safe (no React, no DOM).
 */
import { BASE_LAYERS, LEMARI_ITEMS, fullSrc, wideSrc } from '../data/lemari.js';
import { startingOutfit, wornEntries } from './lemari.js';

export const SKRIP_AWAL = `(function () {
  try {
    if (/[?&](o|show)=/.test(location.search) || localStorage.getItem("armeniaca_lemari")) return;
  } catch (_) {
    // Storage blocked: the page opens with the opening costume too.
  }
  document.querySelector('meta[name="lemari-awal"]').content.split(" ").forEach(function (src) {
    var link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.fetchPriority = "high";
    link.href = src;
    document.head.appendChild(link);
  });
})();`;

/** The pictures of the opening costume, background first. */
export const gambarAwal = () => {
  const outfit = startingOutfit();
  const items = new Map(LEMARI_ITEMS.map((i) => [i.id, i]));
  const bg = items.get(outfit.bg);
  const baju = wornEntries(outfit).filter(([slot]) => slot !== 'bg').map(([, id]) => items.get(id)?.file).filter(Boolean);
  return [...(bg?.file ? [bg.wide ? wideSrc(bg.file) : fullSrc(bg.file)] : []), ...baju.map(fullSrc)];
};

/** The page's script and the scripts it imports, minus those the HTML already has. */
export const skripHalaman = (html, files, read) => {
  const found = files.filter((f) => /^Lemari-[\w-]{8}\.js$/.test(f));
  if (found.length !== 1) throw new Error(`expected one Lemari-[hash].js in assets/, found ${found.length}`);
  const imports = [...read(found[0]).matchAll(/(?:from|import)\s*["']\.\/([\w.-]+\.js)["']/g)].map((m) => m[1]);
  return [...new Set([found[0], ...imports])].filter((f) => !html.includes(`/assets/${f}`));
};

export const injectLemariAwal = (html, { files, read }) => {
  if ((html.match(/<\/head>/g) || []).length !== 1) throw new Error('index.html should have exactly one </head>');
  const tags = [
    `<link rel="preload" as="image" href="${fullSrc(BASE_LAYERS.body)}" fetchpriority="high" />`,
    `<meta name="lemari-awal" content="${gambarAwal().join(' ')}" />`,
    `<script>${SKRIP_AWAL}</script>`,
    ...skripHalaman(html, files, read).map((f) => `<link rel="modulepreload" crossorigin href="/assets/${f}">`),
  ];
  return html.replace('</head>', () => `  ${tags.join('\n    ')}\n  </head>`);
};
