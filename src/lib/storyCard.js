/**
 * 9:16 story cards for the arcade results (P4 of the mini-games report).
 *
 * A 1080×1920 PNG drawn on a canvas, for Instagram and TikTok stories.
 * Stories drop links, so the card has to make sense on its own: the page
 * URL is printed on it, plus a "karya penggemar" line so it's never taken
 * for official JKT48 material. Text + link stays the default share for
 * WhatsApp; this card is the second button.
 *
 * Mobile browsers only allow navigator.share right after a tap, so the
 * card is drawn BEFORE the tap (useStoryCard in components/minigames) and
 * shared without any await in between. Same reason Photostrip keeps its
 * strip as a ready Blob.
 */

export const STORY_W = 1080;
export const STORY_H = 1920;

const C = {
  burgundy: '#7C2D34',
  burgundyDeep: '#5E1F26',
  cream: '#FDF6E3',
  gold: '#DFAE42',
  ink: '#3D342B',
  green: '#2F5D3F',
};

const SERIF = '"Fraunces Variable", "Fraunces", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';

/** Split `text` into lines no wider than `max` px with the ctx's current font. Pure apart from ctx.measureText. */
export const wrapLines = (ctx, text, max) => {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
};

const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

/**
 * Draw a card. spec:
 *   eyebrow  small caps line at the top ("ARCADE ARMENIACA" by default)
 *   title    the game's name
 *   sub      a line under the title (date, mode)
 *   big      the score, huge, inside the cream panel ("4/5", "0:42")
 *   marks    optional [true, false, …]: a row of squares (right/wrong)
 *   lines    optional extra lines under the score
 *   emote    optional same-origin image (an Arme emote) for the corner
 *   url      printed at the bottom (no https://)
 * → HTMLCanvasElement
 */
export const drawStoryCard = async (spec) => {
  const { eyebrow = 'ARCADE ARMENIACA', title = '', sub = '', big = '', marks = null, lines = [], emote = null, url = '' } = spec;
  try {
    await Promise.all([
      document.fonts?.load(`900 120px ${SERIF}`),
      document.fonts?.load(`800 44px ${SANS}`),
    ]);
  } catch {
    /* fall back to the system fonts */
  }
  const canvas = document.createElement('canvas');
  canvas.width = STORY_W;
  canvas.height = STORY_H;
  const ctx = canvas.getContext('2d');

  // Background: burgundy with a soft darker foot.
  const bg = ctx.createLinearGradient(0, 0, 0, STORY_H);
  bg.addColorStop(0, C.burgundy);
  bg.addColorStop(1, C.burgundyDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY_W, STORY_H);

  // Thin gold frame.
  ctx.strokeStyle = C.gold;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  roundRect(ctx, 48, 48, STORY_W - 96, STORY_H - 96, 36);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = C.gold;
  ctx.font = `800 38px ${SANS}`;
  ctx.letterSpacing = '10px';
  ctx.fillText(eyebrow.toUpperCase(), STORY_W / 2, 210);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = C.cream;
  ctx.font = `900 112px ${SERIF}`;
  let y = 340;
  for (const l of wrapLines(ctx, title, STORY_W - 200).slice(0, 2)) {
    ctx.fillText(l, STORY_W / 2, y);
    y += 120;
  }
  if (sub) {
    ctx.globalAlpha = 0.85;
    ctx.font = `700 46px ${SANS}`;
    ctx.fillText(sub, STORY_W / 2, y - 30);
    ctx.globalAlpha = 1;
  }

  // The cream score panel.
  const panelTop = 600;
  // Tall enough for the score, the marks row and the extra lines, no more.
  const panelH = Math.max(520, 450 + (Array.isArray(marks) && marks.length ? 130 : 0) + Math.min(lines.length, 3) * 70);
  ctx.fillStyle = C.cream;
  roundRect(ctx, 100, panelTop, STORY_W - 200, panelH, 48);
  ctx.fill();

  ctx.fillStyle = C.burgundy;
  ctx.font = `900 250px ${SERIF}`;
  ctx.fillText(big, STORY_W / 2, panelTop + 300);

  let py = panelTop + 390;
  if (Array.isArray(marks) && marks.length) {
    const size = 92;
    const gap = 22;
    const total = marks.length * size + (marks.length - 1) * gap;
    let x = (STORY_W - total) / 2;
    for (const ok of marks) {
      ctx.fillStyle = ok ? C.green : C.burgundy;
      roundRect(ctx, x, py, size, size, 18);
      ctx.fill();
      ctx.fillStyle = C.cream;
      ctx.font = `900 60px ${SANS}`;
      ctx.fillText(ok ? '✓' : '✕', x + size / 2, py + size / 2 + 21);
      x += size + gap;
    }
    py += size + 80;
  }
  ctx.fillStyle = C.ink;
  ctx.font = `700 50px ${SANS}`;
  for (const l of lines.slice(0, 3)) {
    ctx.fillText(l, STORY_W / 2, py);
    py += 70;
  }

  // Arme, centred between the panel and the footer.
  if (emote) {
    const img = await loadImage(emote);
    if (img) {
      const h = 280;
      const w = (img.width / img.height) * h || h;
      ctx.drawImage(img, (STORY_W - w) / 2, panelTop + panelH + 40, w, h);
    }
  }

  // The page address, shrunk until it fits inside the frame.
  ctx.fillStyle = C.cream;
  const shown = url.replace(/^https?:\/\//, '');
  let size = 46;
  ctx.font = `800 ${size}px ${SANS}`;
  while (size > 24 && ctx.measureText(shown).width > STORY_W - 200) {
    size -= 2;
    ctx.font = `800 ${size}px ${SANS}`;
  }
  ctx.fillText(shown, STORY_W / 2, STORY_H - 170);
  ctx.globalAlpha = 0.7;
  ctx.font = `600 32px ${SANS}`;
  ctx.fillText('Karya penggemar · bukan resmi JKT48', STORY_W / 2, STORY_H - 112);
  ctx.globalAlpha = 1;

  return canvas;
};

/** canvas → PNG Blob. */
export const canvasToBlob = (canvas, type = 'image/png', quality) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas.toBlob returned nothing'))), type, quality);
  });

/**
 * Share a ready Blob as a file, or download it. Call straight from a tap
 * handler with no await before it. → 'shared' | 'downloaded'.
 */
export const shareOrDownload = (blob, filename, title) => {
  const file = new File([blob], filename, { type: blob.type || 'image/png' });
  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file], title }).catch(() => {});
    return 'shared';
  }
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 4000);
  return 'downloaded';
};
