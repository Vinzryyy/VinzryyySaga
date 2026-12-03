/**
 * Drawing for /photostrip and /photostrip/bareng: the strip (photos, then the
 * frame, then the logo), frame previews for the picker, single photos to
 * save, and frames grabbed from the camera. Browser only (canvas); the
 * geometry is in photostripLayout.js and the frames in
 * src/data/photostripFrames.js.
 */

import { LOGO_ASPECT, LOGO_SRC } from '../data/photostripFrames.js';
import { applyFilterSteps } from './photostripFilters.js';
import { coverCrop, fitWithin, slotRects } from './photostripLayout.js';

// ─── Images: each loaded once; one that failed is tried again next time ─────
const images = new Map();

export function loadImage(src) {
  let pending = images.get(src);
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Image failed to load: ${src}`));
      img.src = src;
    }).then(async (img) => {
      // Safari can draw an SVG blank when it isn't decoded yet.
      try {
        await img.decode?.();
      } catch {
        /* decode() isn't needed to draw it; onload already fired */
      }
      return img;
    });
    pending.catch(() => images.delete(src));
    images.set(src, pending);
  }
  return pending;
}

/** The frame's art (its thumb, when asked for a preview and it has one) and the logo it needs. */
export async function loadFrameAssets(frame, { preview = false } = {}) {
  const [art, logo] = await Promise.all([
    loadImage(preview && frame.thumb ? frame.thumb : frame.image),
    frame.logos?.length ? loadImage(LOGO_SRC) : null,
  ]);
  return { art, logo };
}

// The logo is white on transparent; this paints its shape in one color, the
// way the navbar tints it with a CSS mask.
const tintedLogos = new Map();
function tintedLogo(logo, color, w, h) {
  const key = `${color}|${w}|${h}`;
  let canvas = tintedLogos.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(logo, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    if (tintedLogos.size > 12) tintedLogos.clear();
    tintedLogos.set(key, canvas);
  }
  return canvas;
}

/** The frame and its logos, at `scale` (1 = the frame's own px). */
function drawFrameArt(ctx, frame, { art, logo }, scale = 1) {
  const [W, H] = frame.size;
  ctx.drawImage(art, 0, 0, W * scale, H * scale);
  for (const mark of frame.logos ?? []) {
    const w = Math.max(1, Math.round(mark.width * scale));
    const h = Math.max(1, Math.round((mark.width / LOGO_ASPECT) * scale));
    ctx.drawImage(tintedLogo(logo, mark.color, w, h), Math.round(mark.x * scale), Math.round(mark.y * scale));
  }
}

const sizeOf = (source) => ({
  w: source.videoWidth ?? source.naturalWidth ?? source.width,
  h: source.videoHeight ?? source.naturalHeight ?? source.height,
});

/** A photo (camera canvas, image or video) cover-cropped into a box. */
function drawCover(ctx, source, { x, y, w, h }) {
  if (!source) return;
  const size = sizeOf(source);
  if (!size.w || !size.h) return;
  const { sx, sy, sw, sh } = coverCrop(size.w, size.h, w / h);
  ctx.drawImage(source, sx, sy, sw, sh, x, y, w, h);
}

/**
 * The strip on `canvas` at the frame's own size: a white page, each photo in
 * its window (shots[slotMap[i]] in window i) with the filter steps applied to
 * its pixels, then the frame and its logos on top.
 */
export function drawStrip(canvas, frame, assets, shots, steps, slotMap) {
  const [W, H] = frame.size;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  slotRects(frame).forEach((rect, i) => {
    drawCover(ctx, shots[slotMap[i]], rect);
    if (steps.length) {
      const pixels = ctx.getImageData(rect.x, rect.y, rect.w, rect.h);
      applyFilterSteps(pixels.data, steps);
      ctx.putImageData(pixels, rect.x, rect.y);
    }
  });
  drawFrameArt(ctx, frame, assets);
}

/** A preview of the frame `cssHeight` px tall (sharp at the screen's pixel ratio), its windows filled with `windowColor`. */
export function drawFramePreview(canvas, frame, assets, cssHeight, windowColor) {
  const [W, H] = frame.size;
  const scale = (cssHeight * Math.min(window.devicePixelRatio || 1, 3)) / H;
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = windowColor;
  for (const { x, y, w, h } of frame.windows) ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
  drawFrameArt(ctx, frame, assets, scale);
}

/** The canvas as a Blob. Download and share use it as is: the CSP blocks fetch() of a data: URL. */
export function canvasToBlob(canvas, type = 'image/jpeg', quality = 0.92) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas.toBlob returned nothing'))), type, quality);
  });
}

/**
 * One photo on its own, as a JPEG: cropped to the window's shape (what the
 * camera preview showed), at most `maxSide` px, with the filter applied.
 */
export async function renderShotBlob(source, aspect, steps, maxSide = 1600) {
  const size = sizeOf(source);
  const crop = coverCrop(size.w, size.h, aspect);
  const { w, h } = fitWithin(crop.sw, crop.sh, maxSide);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);
  if (steps.length) {
    const pixels = ctx.getImageData(0, 0, w, h);
    applyFilterSteps(pixels.data, steps);
    ctx.putImageData(pixels, 0, 0);
  }
  return canvasToBlob(canvas, 'image/jpeg', 0.92);
}

/** The video's current frame on a new canvas, mirrored for the front camera so it matches the mirrored preview. */
export function captureVideoFrame(video, mirror) {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0);
  return canvas;
}

/** A picture (canvas, image) as a JPEG of at most `maxSide` px, keeping its shape. */
export function encodeJpeg(source, maxSide, quality) {
  const size = sizeOf(source);
  const { w, h } = fitWithin(size.w, size.h, maxSide);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);
  return canvasToBlob(canvas, 'image/jpeg', quality);
}

/** A Blob decoded into an <img> (via an object URL, which the CSP allows), with that URL to revoke later. */
export function blobToImage(blob) {
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Photo could not be decoded'));
    };
    img.src = url;
  });
}
