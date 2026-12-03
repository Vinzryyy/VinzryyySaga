/**
 * Is the camera picture too dark? /photostrip and /photostrip/bareng sample
 * the middle of the live video a few times a second (useLowLightHint in
 * photostripCamera.js) and show "Cahaya kurang, coba hadap ke lampu" while
 * it is.
 *
 * Phone cameras brighten a dim picture on their own, so a picture whose
 * middle still averages under ENTER (of 255) is dark enough to come out grainy.
 * The hint waits for a few dark samples in a row (the camera starts dark for
 * a moment while it adjusts) and stays until the picture is clearly brighter
 * (LEAVE), so it doesn't flicker around one value.
 */

export const LOW_LIGHT = {
  enter: 48,      // mean luma below this counts as dark
  leave: 62,      // …and above this as light again
  enterAfter: 3,  // dark samples in a row before the hint shows (~1.2 s at 400 ms)
  leaveAfter: 2,  // light samples in a row before it goes
};

export const LIGHT_START = { dark: false, streak: 0 };

/** Mean luma (Rec. 601, 0–255) of RGBA pixels, e.g. an ImageData's data; NaN for none. */
export function meanLuma(rgba) {
  let sum = 0;
  let count = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    sum += 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
    count += 1;
  }
  return count ? sum / count : NaN;
}

/** The state after one more sample: { dark, streak }, streak counting samples toward a change. */
export function nextLightState(state, luma, limits = LOW_LIGHT) {
  if (!Number.isFinite(luma)) return state;
  if (state.dark) {
    const streak = luma >= limits.leave ? state.streak + 1 : 0;
    return streak >= limits.leaveAfter ? { dark: false, streak: 0 } : { dark: true, streak };
  }
  const streak = luma < limits.enter ? state.streak + 1 : 0;
  return streak >= limits.enterAfter ? { dark: true, streak: 0 } : { dark: false, streak };
}
