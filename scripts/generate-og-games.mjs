/**
 * Link preview images for the arcade pages (P4 of the mini-games report).
 *
 * Before this, every game page shared the homepage's og-card.jpg. Each
 * game now gets its own 1200×630 JPEG with Arme (the site's mascot, Emote
 * Labs art) and the game's name. No photos of Eli, so no credit to carry.
 * JPEG under 300 KB: WhatsApp drops preview images that are too heavy
 * (see DEFAULT_IMAGE in src/lib/pageMeta.js).
 *
 * Run: node scripts/generate-og-games.mjs            (writes public/og/<slug>.jpg)
 *      node scripts/generate-og-games.mjs omikuji    (only the slugs named)
 * Then point the page's PAGES entry at `${SITE_URL}/og/<slug>.jpg`.
 */

import sharp from 'sharp';
import { Buffer } from 'node:buffer';
import { mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
const OUT_DIR = path.join(PUBLIC, 'og');
const W = 1200;
const H = 630;
const MAX_BYTES = 300 * 1024;

const EMOTE = (f) => path.join(PUBLIC, 'EmoteLabs', f);

export const GAMES = [
  { slug: 'mini-games', eyebrow: 'ARCADE ARMENIACA', title: 'Main sambil', accent: 'mengingat.', sub: 'Mini game dari arsip penggemar Eli JKT48', emote: 'Arme_Thumb Up_2026-05-27-07-52-53.webp' },
  { slug: 'memory', eyebrow: 'MINI GAME · MEMORI', title: 'Pasangkan', accent: 'Momen', sub: 'Cocokkan foto Eli dari arsip · papan harian', emote: 'Arme_Score (10 Point)_2026-05-27-07-50-54.webp' },
  { slug: 'tebak-momen', eyebrow: 'MINI GAME · HARIAN', title: 'Tebak', accent: 'Momen', sub: 'Eli bilang ini di live hari apa? Lima soal sehari', emote: 'Arme_Lightstick 2_2026-05-27-07-49-14.webp' },
  { slug: 'kapan-ini', eyebrow: 'TEKA-TEKI HARIAN', title: 'Kapan', accent: 'Ini?', sub: 'Satu foto arsip, enam tebakan, sama untuk semua', emote: 'Arme_Sparkling_2026-05-27-07-52-00.webp' },
  { slug: 'top-lagu', eyebrow: 'EDISI 2026', title: 'Top 10', accent: 'Lagu Eli', sub: 'Pilih satu dari dua sampai jadi Top 10-mu', emote: 'Arme_Lightstick 2_2026-05-27-07-49-14.webp' },
  { slug: 'malam-lentera', eyebrow: '15 TAHUN JKT48 · 8 TAHUN ELI', title: 'Malam', accent: 'Lentera', sub: 'Setiap siraman menyalakan satu lentera', emote: 'Arme_Sparkling_2026-05-27-07-52-00.webp' },
  { slug: 'photostrip', eyebrow: 'PHOTOSTRIP', title: 'Foto', accent: 'Bareng', sub: 'Photobox Armeniaca, sendiri atau berempat', emote: 'Arme_Laugh_2026-05-27-07-49-10.webp' },
  { slug: 'omikuji', eyebrow: 'KERTAS HARIAN DARI ARME', title: 'Omikuji', accent: 'Lembayung', sub: 'Satu kertas sehari, satu fakta Eli di tiap kertas', emote: 'Arme_Question_2026-05-27-07-50-37.webp', frame: 20 },
  // One per rank, for shared slips (PAGES omikuji-*): the rank in kanji, its name below.
  ...[
    ['daidaikichi', '大大吉', 'Keberuntungan luar biasa', 'Arme_Sparkling_2026-05-27-07-52-00.webp', 48],
    ['daikichi', '大吉', 'Keberuntungan besar', 'Arme_Thumb Up_2026-05-27-07-52-53.webp', 8],
    ['kichi', '吉', 'Beruntung', 'Arme_Lightstick 2_2026-05-27-07-49-14.webp', 6],
    ['chukichi', '中吉', 'Cukup beruntung', 'Arme_Laugh_2026-05-27-07-49-10.webp', 6],
    ['shokichi', '小吉', 'Beruntung kecil', 'Arme_Pat_2026-05-27-07-50-33.webp', 9],
    ['suekichi', '末吉', 'Keberuntungan datang belakangan', 'Arme_Sleep (UU)_2026-05-27-07-51-35.webp', 60],
    ['mibun', '吉凶未分', 'Belum ditentukan', 'Arme_Question_2026-05-27-07-50-37.webp', 20],
  ].map(([slug, kanji, name, emote, frame]) => ({
    slug: `omikuji-${slug}`,
    eyebrow: 'OMIKUJI LEMBAYUNG',
    title: kanji,
    accent: name,
    sub: 'Temanmu dapat kertas ini. Tarik kertasmu sendiri.',
    emote,
    frame,
    kanji: true,
    accentSize: Math.min(72, Math.floor(640 / (0.52 * name.length))),
  })),
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const overlay = ({ eyebrow, title, accent, sub, kanji = false, accentSize = 112 }) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7C2D34"/>
      <stop offset="100%" stop-color="#4E1A20"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.78" cy="0.55" r="0.5">
      <stop offset="0%" stop-color="#DFAE42" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#DFAE42" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <rect x="28" y="28" width="${W - 56}" height="${H - 56}" rx="28" fill="none" stroke="#DFAE42" stroke-opacity="0.55" stroke-width="3"/>
  <text x="80" y="150" font-family="'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="900" fill="#DFAE42" letter-spacing="5">${esc(eyebrow)}</text>
  ${kanji
    ? `<text x="72" y="310" font-family="'Hiragino Mincho ProN', 'Noto Serif CJK JP', 'Noto Serif JP', serif" font-size="150" font-weight="800" fill="#FDF6E3" letter-spacing="6">${esc(title)}</text>`
    : `<text x="76" y="290" font-family="'Fraunces', 'Playfair Display', 'Times New Roman', serif" font-size="112" font-weight="900" fill="#FDF6E3" letter-spacing="-3">${esc(title)}</text>`}
  <text x="76" y="${kanji ? 396 : 400}" font-family="'Fraunces', 'Playfair Display', 'Times New Roman', serif" font-size="${accentSize}" font-weight="900" font-style="italic" fill="#DFAE42" letter-spacing="${kanji ? -1 : -3}">${esc(accent)}</text>
  <text x="80" y="470" font-family="'Helvetica Neue', Arial, sans-serif" font-size="27" font-weight="600" fill="#FDF6E3" fill-opacity="0.85">${esc(sub)}</text>
  <text x="80" y="560" font-family="'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="800" fill="#FDF6E3" fill-opacity="0.75" letter-spacing="1">armeniaca.online · karya penggemar</text>
</svg>`;

const run = async () => {
  mkdirSync(OUT_DIR, { recursive: true });
  const only = process.argv.slice(2);
  for (const g of GAMES.filter((x) => !only.length || only.includes(x.slug))) {
    // The emotes are animated: take frame `g.frame` (default the first; later
    // frames can carry bits of the animation, like falling sparkles).
    const { pages = 1 } = await sharp(EMOTE(g.emote)).metadata();
    const page = g.frame === 'last' ? pages - 1 : g.frame || 0;
    // Trim the transparent margin so Arme fills the space whatever the frame.
    // Frames after the first carry a faint line in their top pixel row (an
    // export artifact that trim() keeps), so that row goes first.
    const { width: ew, height: eh } = await sharp(EMOTE(g.emote), { page }).metadata();
    const framePng = await sharp(EMOTE(g.emote), { page }).extract({ left: 0, top: 3, width: ew, height: eh - 3 }).png().toBuffer();
    const emote = await sharp(framePng).trim().resize({ height: 380, width: 420, fit: 'inside' }).png().toBuffer();
    const meta = await sharp(emote).metadata();
    const out = path.join(OUT_DIR, `${g.slug}.jpg`);
    await sharp(Buffer.from(overlay(g)))
      .composite([{ input: emote, left: W - (meta.width || 380) - 90, top: Math.round((H - (meta.height || 380)) / 2) + 20 }])
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(out);
    const bytes = statSync(out).size;
    if (bytes > MAX_BYTES) throw new Error(`${g.slug}.jpg is ${bytes} bytes, over ${MAX_BYTES}`);
    console.log(`og/${g.slug}.jpg  ${Math.round(bytes / 1024)} KB`);
  }
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
