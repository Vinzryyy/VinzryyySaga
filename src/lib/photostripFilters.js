/**
 * The looks offered on /photostrip, each a list of steps. The previews show
 * the steps as a CSS filter, and the strip applies the same steps to its own
 * pixels.
 *
 * The strip can't use the canvas `filter` property for this. Safari, and so
 * every browser on iPhone and iPad, ignores it unless a developer flag is on,
 * so a strip saved there came out without the filter its preview showed.
 *
 * The math follows the Filter Effects spec, works on sRGB values and clamps
 * after every step, the way browsers draw the CSS filter. In Chrome it matches
 * the canvas `filter` result to within 3 of 255 levels.
 */

const LOOKS = {
  none:      { label: 'Normal',    steps: [] },
  grayscale: { label: 'Grayscale', steps: [['grayscale', 1]] },
  warm:      { label: 'Warm',      steps: [['sepia', 0.4], ['saturate', 1.3], ['brightness', 1.08]] },
  vintage:   { label: 'Vintage',   steps: [['sepia', 0.6], ['contrast', 0.88], ['brightness', 0.96]] },
};

/** The CSS `filter` value for some steps, e.g. 'sepia(40%) brightness(108%)'. */
export function filterCss(steps) {
  if (!steps.length) return 'none';
  return steps.map(([fn, amount]) => `${fn}(${Math.round(amount * 100)}%)`).join(' ');
}

/** Each look's label, its steps, and the CSS filter its previews use. */
export const FILTERS = Object.fromEntries(
  Object.entries(LOOKS).map(([key, look]) => [key, { ...look, css: filterCss(look.steps) }]),
);

// One step as either a 3×3 colour matrix or a per-channel scale and offset.
function toOperation([fn, amount]) {
  const k = 1 - amount;
  switch (fn) {
    case 'grayscale':
      return { matrix: [
        0.2126 + 0.7874 * k, 0.7152 - 0.7152 * k, 0.0722 - 0.0722 * k,
        0.2126 - 0.2126 * k, 0.7152 + 0.2848 * k, 0.0722 - 0.0722 * k,
        0.2126 - 0.2126 * k, 0.7152 - 0.7152 * k, 0.0722 + 0.9278 * k,
      ] };
    case 'sepia':
      return { matrix: [
        0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k,
        0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k,
        0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k,
      ] };
    case 'saturate':
      return { matrix: [
        0.213 + 0.787 * amount, 0.715 - 0.715 * amount, 0.072 - 0.072 * amount,
        0.213 - 0.213 * amount, 0.715 + 0.285 * amount, 0.072 - 0.072 * amount,
        0.213 - 0.213 * amount, 0.715 - 0.715 * amount, 0.072 + 0.928 * amount,
      ] };
    case 'brightness':
      return { scale: amount, offset: 0 };
    case 'contrast':
      return { scale: amount, offset: 127.5 * (1 - amount) };
    default:
      throw new Error(`Unknown filter step: ${fn}`);
  }
}

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

/**
 * Applies the steps to RGBA pixels (an ImageData's data) in place.
 * Alpha is left as it is.
 */
export function applyFilterSteps(data, steps) {
  if (!steps.length) return;
  const operations = steps.map(toOperation);
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];
    for (const op of operations) {
      if (op.matrix) {
        const m = op.matrix;
        const nr = m[0] * r + m[1] * g + m[2] * b;
        const ng = m[3] * r + m[4] * g + m[5] * b;
        const nb = m[6] * r + m[7] * g + m[8] * b;
        r = clamp(nr);
        g = clamp(ng);
        b = clamp(nb);
      } else {
        r = clamp(op.scale * r + op.offset);
        g = clamp(op.scale * g + op.offset);
        b = clamp(op.scale * b + op.offset);
      }
    }
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
}
