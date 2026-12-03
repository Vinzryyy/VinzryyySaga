/**
 * Arme's stickers for Omikuji Lembayung (one per rank, src/data/omikuji.js
 * TIERS[].sticker), made from the Emote Labs emotes in public/EmoteLabs.
 *
 *   public/omikuji/arme/<name>.webp        240×240 animated, on the page
 *   public/omikuji/arme/still/<name>.webp  240×240 single frame, for the
 *                                          story card (a canvas draws only
 *                                          one frame, and which one varies
 *                                          by browser)
 *
 * Each still frame was picked by eye from a contact sheet: eyes open, the
 * emote's idea visible (sparkles, the "Z", the question marks, the hearts).
 *
 * Every frame after the first of these emotes carries a stray half-
 * transparent line in its top pixel row (an export artifact; trim() keeps
 * it because it isn't fully transparent), so the top rows are cut first.
 *
 * Long emotes (over 40 frames: sparkling, sleep) keep every other frame at
 * twice the delay: the same motion at 12.5 fps, about half the bytes. The
 * 末吉 sticker comes up on one slip in five, so its weight matters.
 *
 * Run: node scripts/build-omikuji-stickers.mjs           (stills; animated only if missing)
 *      node scripts/build-omikuji-stickers.mjs --force   (rebuild the animated ones too)
 */

import sharp from 'sharp';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = (f) => path.join(ROOT, 'public', 'EmoteLabs', f);
const OUT = path.join(ROOT, 'public', 'omikuji', 'arme');
const SIZE = 240;
const TOP_CUT = 3;
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

const STICKERS = {
  sparkling: { emote: 'Arme_Sparkling_2026-05-27-07-52-00.webp', still: 48 },
  thumbup: { emote: 'Arme_Thumb Up_2026-05-27-07-52-53.webp', still: 8 },
  lightstick: { emote: 'Arme_Lightstick 2_2026-05-27-07-49-14.webp', still: 6 },
  laugh: { emote: 'Arme_Laugh_2026-05-27-07-49-10.webp', still: 6 },
  pat: { emote: 'Arme_Pat_2026-05-27-07-50-33.webp', still: 9 },
  sleep: { emote: 'Arme_Sleep (UU)_2026-05-27-07-51-35.webp', still: 60 },
  question: { emote: 'Arme_Question_2026-05-27-07-50-37.webp', still: 20 },
};

const force = process.argv.includes('--force');

const run = async () => {
  mkdirSync(path.join(OUT, 'still'), { recursive: true });
  for (const [name, { emote, still }] of Object.entries(STICKERS)) {
    const anim = path.join(OUT, `${name}.webp`);
    const { width, pageHeight, pages, delay = [] } = await sharp(SRC(emote), { animated: true }).metadata();
    const cut = { left: 0, top: TOP_CUT, width, height: pageHeight - TOP_CUT };
    const fit = { fit: 'contain', background: TRANSPARENT };
    if (force || !existsSync(anim)) {
      const step = pages > 40 ? 2 : 1;
      const frames = [];
      for (let i = 0; i < pages; i += step) {
        frames.push(await sharp(SRC(emote), { page: i }).extract(cut).resize(SIZE, SIZE, fit).png().toBuffer());
      }
      const frameDelay = (delay[0] || 40) * step;
      await sharp(frames, { join: { animated: true } })
        .webp({ quality: 60, effort: 4, loop: 0, delay: frames.map(() => frameDelay) })
        .toFile(anim);
    }
    const stillOut = path.join(OUT, 'still', `${name}.webp`);
    await sharp(SRC(emote), { page: still }).extract(cut).resize(SIZE, SIZE, fit).webp({ quality: 82 }).toFile(stillOut);
    console.log(`${name.padEnd(11)} ${Math.round(statSync(anim).size / 1024)} KB animated · ${Math.round(statSync(stillOut).size / 1024)} KB still (frame ${still})`);
  }
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
