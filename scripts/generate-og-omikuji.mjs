/**
 * Link preview images for Omikuji Lembayung: the game itself, the paper for
 * 2027, and one per rank for shared slips (PAGES omikuji-* in
 * src/lib/pageMeta.js).
 *
 * The other games' previews come from generate-og-games.mjs. These show the
 * game's own table: its opening picture, the washi paper and the rank glyphs
 * in src/assets/omikuji, set in the site's fonts. sharp cannot load those
 * fonts, so a headless Chromium takes the picture and sharp only packs it.
 * JPEG under 300 KB: WhatsApp drops preview images that are too heavy.
 *
 * Run: CHROME=/path/to/chrome node scripts/generate-og-omikuji.mjs             (all nine)
 *      CHROME=/path/to/chrome node scripts/generate-og-omikuji.mjs daikichi    (only the ones named; "omikuji" is the game's own, "2027" the year's)
 */

import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OMIKUJI_RANKS } from '../src/lib/pageMeta.js';
import { SPOT, SPOTS, STEPS, stepOf } from '../src/components/omikuji/branchSpots.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'og');
const MAX_BYTES = 300 * 1024;
const GLYPHS = '大吉中小末凶未分'; // the order in kanji.webp (RANK_GLYPHS in src/lib/omikujiCard.js)
const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((f) => f && existsSync(f));

const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const art = (name) => url('src', 'assets', 'omikuji', name);
const font = (dir, file) => url('node_modules', '@fontsource-variable', dir, 'files', file);

const PAGE = (body, dawn = false) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: F; src: url("${font('fraunces', 'fraunces-latin-wght-normal.woff2')}"); font-weight: 100 900; }
@font-face { font-family: J; src: url("${font('plus-jakarta-sans', 'plus-jakarta-sans-latin-wght-normal.woff2')}"); font-weight: 200 800; }
* { box-sizing: border-box; margin: 0; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #4a2038; color: #fdf6e3; font: 500 29px/1.4 J; }
.table { position: absolute; width: 1940px; left: -126px; top: -139px; }
.shade { position: absolute; inset: 0; }
h1 { font: 600 80px/1.03 F; letter-spacing: -0.02em; }
.title { position: absolute; left: 66px; top: 214px; width: 480px; text-shadow: 0 2px 26px rgba(48, 10, 36, 0.7); }
.title p { margin-top: 20px; font-size: 31px; width: 420px; }
.foot { position: absolute; right: 60px; bottom: 34px; text-align: right; text-shadow: 0 1px 12px rgba(24, 4, 16, 0.9); }
.foot b { display: block; font: 600 40px/1.2 F; }
.slip {
  --line: #a82f20; position: absolute; left: 66px; top: 34px; width: 372px; height: 562px; padding: 40px 38px; rotate: -2.4deg; color: #2a1b1d;
  background: #f6ecd3 url("${art('washi.webp')}") 0 0 / 430px; box-shadow: 0 26px 60px rgba(18, 4, 14, 0.6);
}
.slip::before, .slip::after { content: ""; position: absolute; border: solid var(--line); inset: 12px; border-width: 3px; }
.slip::after { inset: 19px; border-width: 1.2px; }
.glyphs { margin-left: -4px; }
.glyphs i { display: block; width: 1em; height: 1em; background: var(--line); mask: url("${art('kanji.webp')}") calc(var(--g) * 100% / 7) 0 / 800% 100%; }
.slip p { position: absolute; left: 40px; right: 26px; bottom: 40px; font: 640 33px/1.14 F; letter-spacing: -0.012em; text-wrap: balance; }
.branch { position: relative; width: 560px; height: 280px; }
.branch img { position: absolute; width: 100%; }
.branch i { position: absolute; width: ${SPOT}%; height: ${SPOT * 2}%; background: url("${art('kembang.webp')}") 0 0 / ${STEPS * 100}% 1200%; }
.branch b { position: absolute; translate: -50% 0; font: 700 21px/1 J; color: #6d5148; }
.branch b.on { color: #a82f20; font-weight: 800; }
</style><body><img class="table" src="${art(`poster-wide${dawn ? '-dawn' : ''}.webp`)}">${body}`;

const GAME = `<div class="shade" style="background: linear-gradient(90deg, rgba(58, 14, 44, 0.8), rgba(58, 14, 44, 0.42) 32%, transparent 50%)"></div>
<div class="title"><h1>Omikuji Lembayung</h1><p>Satu kertas sehari dari Arme, satu foto Eli di tiap laci</p></div>`;

/** The year's paper, with a branch in good health: no one's in particular. */
const BLOOMS = [2, 1, 2, 2, 0, 1, 2, 2, 1, 2, 2, 1];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const YEAR = `<style>.table { left: 0; width: 1812px; top: -100px; }</style>
<div class="shade" style="background: linear-gradient(180deg, rgba(70, 20, 50, 0.72), rgba(70, 20, 50, 0.4) 26%, transparent 44%)"></div>
<div class="title" style="left: 56px; top: 34px; width: 1000px"><h1 style="font-size: 84px">Keberuntungan 2027</h1><p style="width: auto; margin-top: 8px; font-size: 34px">Bulan mana yang terbaik buatmu?</p></div>
<div class="slip" style="left: 44px; top: 214px; width: 628px; height: 372px; padding: 46px 34px; rotate: -1.8deg; background-size: 384px">
<div class="branch"><img src="${art('ranting.webp')}">${BLOOMS.map((b, m) => {
    const [x, y] = SPOTS[m];
    return `<i style="left: ${x}%; top: ${y * 2}%; background-position: ${(stepOf(b) * 100) / (STEPS - 1)}% ${(m * 100) / 11}%"></i>`
      + `<b class="${b === 2 ? 'on' : ''}" style="left: ${x + SPOT / 2}%; ${m % 2 ? 'bottom' : 'top'}: -6px">${MONTHS[m]}</b>`;
  }).join('')}</div></div>`;

const RANK = (kanji, name) => {
  const size = [262, 184, 126, 94][[...kanji].length - 1];
  const glyphs = [...kanji].map((c) => `<i style="--g: ${GLYPHS.indexOf(c)}"></i>`).join('');
  return `<div class="shade" style="background: linear-gradient(0deg, rgba(27, 8, 20, 0.86), rgba(27, 8, 20, 0.5) 16%, transparent 32%)"></div>
<div class="slip"><div class="glyphs" style="font-size: ${size}px">${glyphs}</div><p>${name}</p></div>
<div class="foot"><b>Temanmu dapat kertas ini</b>Tarik kertasmu sendiri di Omikuji Lembayung</div>`;
};

const run = async () => {
  if (!CHROME) throw new Error('No Chromium found: set CHROME to its path.');
  const only = process.argv.slice(2);
  const jobs = [['omikuji', GAME], ['omikuji-2027', YEAR, true], ...OMIKUJI_RANKS.map(([slug, kanji, name]) => [`omikuji-${slug}`, RANK(kanji, name)])];
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'og-omikuji-'));
  try {
    for (const [name, body, dawn] of jobs.filter(([n]) => !only.length || only.includes(n) || only.includes(n.replace('omikuji-', '')))) {
      const page = path.join(tmp, `${name}.html`);
      const shot = path.join(tmp, `${name}.png`);
      writeFileSync(page, PAGE(body, dawn));
      execFileSync(CHROME, [
        '--headless', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1', '--window-size=1200,630',
        `--user-data-dir=${path.join(tmp, 'profile')}`, '--virtual-time-budget=4000', `--screenshot=${shot}`, pathToFileURL(page).href,
      ], { stdio: 'ignore', timeout: 40000 });
      const out = path.join(OUT, `${name}.jpg`);
      await sharp(shot).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
      const { size } = statSync(out);
      if (size > MAX_BYTES) throw new Error(`${name}.jpg is ${size} bytes, over ${MAX_BYTES}`);
      console.log(`og/${name}.jpg  ${Math.round(size / 1024)} KB`);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
