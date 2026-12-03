/**
 * Photostrip frames: every bingkai offered on /photostrip and /photostrip/bareng.
 *
 * A frame is an image with transparent windows. The photos are drawn first,
 * each cover-cropped into its window, and the frame goes on top. The picker,
 * the shot count buttons and Foto Bareng's frame choice all read this list.
 *
 * Each entry:
 *   id       short, lowercase (a–z, 0–9, -); Foto Bareng sends it between devices
 *   name     shown in the picker
 *   image    the frame, in public/Photobox/ (PNG or WebP with transparent
 *            windows, or SVG)
 *   thumb    optional smaller copy for the picker, so it doesn't load a big
 *            image just to show a preview
 *   size     [width, height] of the image, in px
 *   windows  { x, y, w, h } of each transparent window, in the image's px
 *   shots    the photo counts it offers, the first being the default; each must
 *            divide the window count. With fewer photos than windows, window i
 *            shows photo i % shots, so list a two-strip frame's windows column
 *            by column and 3 photos fill both strips. Foto Bareng uses frames
 *            whose shots include the number of people in the room.
 *   logos    optional: the Armeniaca logo (LOGO_SRC, white on transparent)
 *            drawn over the frame, tinted `color`, `width` px wide at x, y
 *   credit   { name, url? }: who made it. Shown under the picker, and on the
 *            result, as "Bingkai oleh …"; url must be https.
 *
 * ADDING A FAN-MADE FRAME
 *   1. Ask the maker for permission and how they want to be credited. The art
 *      must be made by people: no AI-generated images, no photos or drawings
 *      traced from photos of Eli or any member (a real person), and no official
 *      JKT48 logos.
 *   2. Export it as a PNG with transparent windows, about 1200 × 1800 px
 *      (4R / 4 × 6 in at 300 dpi) for a two-strip frame or 600 × 1800 for one
 *      strip. Convert it to lossless WebP, which keeps every pixel and is
 *      about 40 % smaller: `cwebp -lossless -exact -z 9 in.png -o out.webp`.
 *      Put it in public/Photobox/ under a lowercase name without spaces.
 *   3. Measure each window in the image's own pixels (x, y of the top-left
 *      corner, width, height), e.g. with the selection tool in any editor.
 *      All windows need the same shape (width / height): the camera preview
 *      takes that shape, so the photo shows what the camera showed.
 *   4. Add an entry below, with credit: { name: 'Nama pembuat', url: 'https://…' }.
 *   5. Run `npx vitest run src/lib/__tests__/photostripLayout.test.js`. It checks
 *      the entry and opens the image to confirm the windows are transparent
 *      where the entry says, and that the frame is opaque around them.
 *
 * The site's own frames (Aprikot, Krem Klasik, Rol Film) are hand-written
 * vector drawings, not AI art: plain shapes in the site palette, with the
 * Armeniaca logo drawn over them by the page.
 */

import { grid } from '../lib/photostripLayout.js';

/** The site palette: the --retro-* colors in src/index.css. */
export const PALETTE = {
  cream: '#FDF6E3',
  creamDark: '#F5E6C8',
  parchment: '#F0D5A0',
  sepia: '#D4A574',
  brown: '#8B6F4E',
  brownDark: '#5C4A3A',
  gold: '#C8952A',
  goldLight: '#DFAE42',
  burgundy: '#7C2D34',
  burgundyLight: '#9E3E4A',
  ink: '#3D342B',
};

/** The Armeniaca logo (white on transparent). The navbar already loads it on every page. */
export const LOGO_SRC = '/logo-armeniaca.png';
/** Its width / height. */
export const LOGO_ASPECT = 2481 / 943;

export const FRAMES = [
  {
    id: 'harmoni',
    name: 'Harmoni Kebaikan',
    image: '/Photobox/harmoni-kebaikan.webp',
    thumb: '/Photobox/harmoni-kebaikan-thumb.webp',
    size: [1180, 1770],
    // Measured from the image's alpha channel; each window has a soft 1 px edge.
    windows: grid({ xs: [41, 631], ys: [191, 597, 1003], w: 508, h: 350 }),
    shots: [3, 6],
    credit: { name: 'HarmoniKebaikan × Armeniaca' },
  },
  {
    id: 'aprikot',
    name: 'Aprikot',
    image: '/Photobox/aprikot.svg',
    size: [1200, 1800],
    windows: grid({ xs: [30, 630], ys: [80, 515, 950], w: 540, h: 405 }),
    shots: [3, 6],
    logos: [
      { x: 100, y: 1514, width: 400, color: PALETTE.cream },
      { x: 700, y: 1514, width: 400, color: PALETTE.cream },
    ],
    credit: { name: 'Armeniaca' },
  },
  {
    id: 'krem',
    name: 'Krem Klasik',
    image: '/Photobox/krem.svg',
    size: [600, 1800],
    windows: grid({ xs: [39], ys: [56, 426, 796, 1166], w: 522, h: 348 }),
    shots: [4, 2],
    logos: [{ x: 110, y: 1556, width: 380, color: PALETTE.burgundy }],
    credit: { name: 'Armeniaca' },
  },
  {
    id: 'film',
    name: 'Rol Film',
    image: '/Photobox/film.svg',
    size: [600, 1800],
    windows: grid({ xs: [57], ys: [64, 424, 784, 1144], w: 486, h: 324 }),
    shots: [4, 2],
    logos: [{ x: 125, y: 1536, width: 350, color: PALETTE.cream }],
    credit: { name: 'Armeniaca' },
  },
];

export const DEFAULT_FRAME_ID = 'harmoni';

/** The frame with this id, or the default one for an id this build doesn't know. */
export const frameById = (id) => FRAMES.find((frame) => frame.id === id) ?? FRAMES.find((frame) => frame.id === DEFAULT_FRAME_ID);
