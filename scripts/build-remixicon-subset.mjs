/**
 * Remix Icon subset: ship only the icons the site uses.
 *
 * The full set is 3,245 icons, about 157 KB of CSS rules plus a 189 KB
 * woff2, and every page loaded all of it for the ~220 icons we show. This
 * script writes a subset instead:
 *
 *   1. collects every `ri-*` class name in src/ (JS, JSX, CSS, HTML, JSON;
 *      tests excluded), index.html and the JSON files under public/;
 *   2. looks up each name's codepoint in the installed remixicon package
 *      (node_modules/remixicon/fonts/remixicon.css);
 *   3. writes src/remixicon.css (the @font-face, the base rule and one rule
 *      per used icon) and src/assets/fonts/remixicon-subset.woff2 (only
 *      those glyphs, cut with subset-font);
 *   4. checks that the new font has a non-empty glyph for every codepoint
 *      it kept, and exits non-zero if one is missing.
 *
 * Run it again after adding or removing an icon, and commit both outputs:
 *
 *   node scripts/build-remixicon-subset.mjs
 *
 * src/lib/__tests__/remixiconSubset.test.js fails while an icon used in src/
 * is missing from the subset, so a forgotten re-run shows up in the tests.
 *
 * Write icon names out in full ('ri-heart-line'). A name assembled at
 * runtime (`ri-${name}-line`) is invisible to the scan, so its icon would
 * render blank. Names that are not in Remix Icon at all are listed as
 * warnings: they render blank too.
 */

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const OUT_CSS = 'src/remixicon.css';
export const OUT_FONT = 'src/assets/fonts/remixicon-subset.woff2';

// The generated CSS never counts as usage, or the subset could only grow.
const GENERATED = new Set([OUT_CSS]);
const SOURCE_EXT = /\.(?:jsx?|tsx?|mjs|cjs|css|html|json)$/;
const isTest = (file) => /(?:^|\/)__tests__\//.test(file) || /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file);

// `ri-` must start a token: "kiri-kanan" or a "--ri-x" CSS variable is not an icon.
const ICON_NAME = /(?<![\w-])ri-[a-z0-9]+(?:-[a-z0-9]+)*/g;

const toPosix = (p) => p.split(path.sep).join('/');
const listFiles = (dir, root) => {
  let entries;
  try {
    entries = readdirSync(path.join(root, dir), { recursive: true });
  } catch {
    return [];
  }
  return entries.map((entry) => toPosix(path.join(dir, String(entry))));
};

/** The files whose `ri-*` names count as usage, relative to `root`. */
export const usageFiles = (root = ROOT) => [
  ...listFiles('src', root).filter((f) => SOURCE_EXT.test(f) && !isTest(f) && !GENERATED.has(f)),
  'index.html',
  ...listFiles('public', root).filter((f) => f.endsWith('.json')),
];

/** Map of every `ri-*` name used on the site → the files it appears in. */
export const findUsedNames = (root = ROOT) => {
  const used = new Map();
  for (const file of usageFiles(root)) {
    let text;
    try {
      text = readFileSync(path.join(root, file), 'utf8');
    } catch {
      continue; // a directory named like a file, or deleted mid-scan
    }
    for (const [name] of text.matchAll(ICON_NAME)) {
      if (!used.has(name)) used.set(name, new Set());
      used.get(name).add(file);
    }
  }
  return used;
};

const UPSTREAM_CSS = () => require.resolve('remixicon/fonts/remixicon.css');
const UPSTREAM_FONT = () => require.resolve('remixicon/fonts/remixicon.woff2');

/**
 * Parses the upstream remixicon.css: `glyphs` maps icon name → codepoint,
 * `helpers` maps a sizing class (ri-lg, ri-2x, ri-fw…) → its declarations.
 */
export const parseUpstreamCss = (css) => {
  const glyphs = new Map();
  for (const [, name, hex] of css.matchAll(/\.(ri-[a-z0-9-]+):before\s*\{\s*content:\s*"\\([0-9a-f]+)";?\s*\}/gi)) {
    glyphs.set(name, parseInt(hex, 16));
  }
  const helpers = new Map();
  for (const [, name, body] of css.matchAll(/^\.(ri-[a-z0-9-]+)\s*\{([^}]*)\}/gim)) {
    helpers.set(name, body.trim());
  }
  const version = css.match(/Remix Icon v([\d.]+)/)?.[1] ?? 'unknown';
  return { glyphs, helpers, version };
};

export const readUpstream = () => parseUpstreamCss(readFileSync(UPSTREAM_CSS(), 'utf8'));

/** Icon name → codepoint for each icon rule in a subset CSS file. */
export const parseSubsetCss = (css) => parseUpstreamCss(css).glyphs;

/**
 * Codepoint → whether the font has a real (non-empty) glyph for it.
 * Accepts woff2/woff/ttf bytes. Loads HarfBuzz lazily: it is WebAssembly
 * and only this check needs it.
 */
export const glyphCoverage = async (fontBytes, codepoints) => {
  const fontverter = require('fontverter');
  const hb = await import('harfbuzzjs');
  const sfnt = await fontverter.convert(Buffer.from(fontBytes), 'sfnt');
  const font = new hb.Font(new hb.Face(new hb.Blob(new Uint8Array(sfnt))));
  const result = new Map();
  for (const cp of codepoints) {
    const gid = font.nominalGlyph(cp);
    result.set(cp, gid !== undefined && gid > 0 && font.glyphToPath(gid).length > 0);
  }
  return result;
};

const hex = (cp) => cp.toString(16);

const buildCss = ({ icons, helpers, version, total }) => `/*
 * Remix Icon v${version} (https://remixicon.com), subset to the icons this
 * site uses: ${icons.length} of ${total}.
 * Copyright RemixIcon.com, released under the Remix Icon License 1.0.
 *
 * GENERATED by scripts/build-remixicon-subset.mjs, along with the font
 *   ${OUT_FONT}
 * Don't edit by hand: use the icon in a component, then re-run the
 * script. Only the woff2 is declared because every browser we support
 * reads it, and Vite would bundle any other url() it saw.
 */
@font-face {
  font-family: "remixicon";
  src: url("./${path.posix.relative('src', OUT_FONT)}") format("woff2");
  font-display: swap;
}

[class^="ri-"], [class*=" ri-"] {
  font-family: 'remixicon' !important;
  font-style: normal;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
${helpers.length ? `\n${helpers.map(([name, body]) => `.${name} { ${body} }`).join('\n')}\n` : ''}
${icons.map(([name, cp]) => `.${name}:before { content: "\\${hex(cp)}"; }`).join('\n')}
`;

const formatKB = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

export const main = async () => {
  const subsetFont = require('subset-font');
  const upstream = readUpstream();
  const used = findUsedNames();

  const icons = [];
  const helpers = [];
  const unknown = [];
  for (const name of [...used.keys()].sort()) {
    if (upstream.glyphs.has(name)) icons.push([name, upstream.glyphs.get(name)]);
    else if (upstream.helpers.has(name)) helpers.push([name, upstream.helpers.get(name)]);
    else unknown.push(name);
  }

  const codepoints = [...new Set(icons.map(([, cp]) => cp))].sort((a, b) => a - b);
  const upstreamFont = readFileSync(UPSTREAM_FONT());
  const inUpstream = await glyphCoverage(upstreamFont, codepoints);
  const blankUpstream = icons.filter(([, cp]) => !inUpstream.get(cp));

  const subset = await subsetFont(upstreamFont, String.fromCodePoint(...codepoints), { targetFormat: 'woff2' });
  const inSubset = await glyphCoverage(subset, codepoints);
  const lost = icons.filter(([, cp]) => inUpstream.get(cp) && !inSubset.get(cp));
  if (lost.length) {
    console.error(`remixicon subset: the new font has no glyph for ${lost.map(([n, cp]) => `${n} (U+${hex(cp)})`).join(', ')}; nothing written`);
    process.exit(1);
  }

  const css = buildCss({ icons, helpers, version: upstream.version, total: upstream.glyphs.size });
  mkdirSync(path.dirname(path.join(ROOT, OUT_FONT)), { recursive: true });
  writeFileSync(path.join(ROOT, OUT_FONT), subset);
  writeFileSync(path.join(ROOT, OUT_CSS), css);

  console.log(`remixicon subset: ${icons.length} icons (${codepoints.length} glyphs) of ${upstream.glyphs.size}`);
  console.log(`  ${OUT_CSS}: ${formatKB(Buffer.byteLength(css))} (full set ${formatKB(readFileSync(UPSTREAM_CSS()).length)})`);
  console.log(`  ${OUT_FONT}: ${formatKB(subset.length)} (full set ${formatKB(upstreamFont.length)})`);
  console.log(`  every kept codepoint has a glyph in the new font`);
  for (const [name] of blankUpstream) {
    console.warn(`  warning: ${name} has no glyph in Remix Icon ${upstream.version} itself, so it renders blank`);
  }
  for (const name of unknown) {
    console.warn(`  warning: ${name} is not a Remix Icon ${upstream.version} name (renders blank), used in ${[...used.get(name)].join(', ')}`);
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((e) => {
    console.error(`remixicon subset: ${e.stack || e.message}`);
    process.exit(1);
  });
}
