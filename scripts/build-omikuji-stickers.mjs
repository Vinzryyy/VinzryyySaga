/**
 * Small versions of the Emote Labs emotes in public/EmoteLabs (800×800, up
 * to 1.6 MB each): Arme's stickers for Omikuji Lembayung (one per rank,
 * src/data/omikuji.js TIERS[].sticker) and for the arcade pages.
 *
 *   public/omikuji/arme/<name>.webp        240×240 animated, on the page
 *   public/omikuji/arme/still/<name>.webp  360×360 single frame, for the
 *                                          story card (a canvas draws only
 *                                          one frame, and which one varies
 *                                          by browser)
 *   public/minigames/arme/<name>.webp      animated, for Kapan Ini? (56 px
 *                                          on screen) and the /mini-games
 *                                          hub (up to 170 px)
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
const ARCADE_OUT = path.join(ROOT, 'public', 'minigames', 'arme');
const SIZE = 240;
const STILL = 360;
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

const ARCADE = {
  noted: { emote: 'Arme_Noted 1_2026-05-27-07-50-32.webp', size: SIZE },
  surprise: { emote: 'Arme_Surprise_2026-05-27-07-52-23.webp', size: SIZE },
  star: { emote: 'Arme_Alert Star_2026-05-27-07-47-57.webp', size: SIZE },
  nervous: { emote: 'Arme_Nervous 1_2026-05-27-07-50-27.webp', size: SIZE },
  score10: { emote: 'Arme_Score (10 Point)_2026-05-27-07-50-54.webp', size: 360 },
  lightstick: { emote: 'Arme_Lightstick 2_2026-05-27-07-49-14.webp', size: 360 },
  sparkling: { emote: 'Arme_Sparkling_2026-05-27-07-52-00.webp', size: 360 },
  arrive: { emote: 'Arme_Arrive_2026-05-27-07-48-05.webp', size: 360 },
};

const force = process.argv.includes('--force');
const kb = (file) => Math.round(statSync(file).size / 1024);

/** The whole emote at size×size → { cut, fit } for a still from the same art. */
const animate = async (emote, size, out) => {
  const { width, pageHeight, pages, delay = [] } = await sharp(SRC(emote), { animated: true }).metadata();
  const cut = { left: 0, top: TOP_CUT, width, height: pageHeight - TOP_CUT };
  const fit = { fit: 'contain', background: TRANSPARENT };
  if (force || !existsSync(out)) {
    const step = pages > 40 ? 2 : 1;
    const frames = [];
    for (let i = 0; i < pages; i += step) {
      frames.push(await sharp(SRC(emote), { page: i }).extract(cut).resize(size, size, fit).png().toBuffer());
    }
    const frameDelay = (delay[0] || 40) * step;
    await sharp(frames, { join: { animated: true } })
      .webp({ quality: 60, effort: 4, loop: 0, delay: frames.map(() => frameDelay) })
      .toFile(out);
  }
  return { cut, fit };
};

const run = async () => {
  mkdirSync(path.join(OUT, 'still'), { recursive: true });
  for (const [name, { emote, still }] of Object.entries(STICKERS)) {
    const anim = path.join(OUT, `${name}.webp`);
    const { cut, fit } = await animate(emote, SIZE, anim);
    const stillOut = path.join(OUT, 'still', `${name}.webp`);
    await sharp(SRC(emote), { page: still }).extract(cut).resize(STILL, STILL, fit).webp({ quality: 82 }).toFile(stillOut);
    console.log(`${name.padEnd(11)} ${kb(anim)} KB animated · ${kb(stillOut)} KB still (frame ${still})`);
  }
  mkdirSync(ARCADE_OUT, { recursive: true });
  for (const [name, { emote, size }] of Object.entries(ARCADE)) {
    const anim = path.join(ARCADE_OUT, `${name}.webp`);
    await animate(emote, size, anim);
    console.log(`${name.padEnd(11)} ${kb(SRC(emote))} KB → ${kb(anim)} KB, arcade ${size} px`);
  }
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
