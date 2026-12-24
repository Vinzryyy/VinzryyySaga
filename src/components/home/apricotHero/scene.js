/**
 * The drawn part of the home page's first screen: the apricot branch that
 * grows around the arch, its other arm down the edge of the page, and the
 * petals in the air. ApricotHero.jsx starts it and stops it.
 */

import { growBranch } from './branch';
import { createPetals } from './petals';

const UPRIGHT = '(max-aspect-ratio: 1/1)';
// From here the page's margin has room for the branch to go on down its edge.
const WIDE_MARGIN = '(min-width: 1424px) and (min-aspect-ratio: 1/1)';
const GROWN = 99; // seconds: later than the last flower of any branch
const EDGE_SECONDS = 10;
const EDGE_HEIGHT = 3600;

const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));

/** The branch around the arch, planned from where the page has put things. */
const planBranch = (section) => {
  const upright = window.matchMedia(UPRIGHT).matches;
  const stage = section.querySelector('.apricot-stage').getBoundingClientRect();
  const arch = section.querySelector('.apricot-arch').getBoundingClientRect();
  const text = section.querySelector('.apricot-text').getBoundingClientRect();
  const W = stage.width;
  const H = stage.height;
  const { left, right, width } = arch;
  const top = arch.top - stage.top;
  const bottom = arch.bottom - stage.top;
  const height = bottom - top;

  const foot = window.matchMedia(WIDE_MARGIN).matches
    ? [[left * 0.28, H + 30], [left * 0.42, H * 0.78]]
    : [[-16, H * 0.86], [left * 0.36, H * 0.72]];
  const path = upright
    ? [[-14, bottom + 6], [left * 0.3, bottom - height * 0.3], [left + width * 0.02, top + height * 0.32], [left + width * 0.2, top - 6], [left + width * 0.55, top - H * 0.035], [right - width * 0.02, top + height * 0.08], [W * 0.985, top + height * 0.24]]
    : [...foot, [left * 0.62, H * 0.5], [left + width * 0.1, H * (H < 500 ? 0.34 : 0.25)], [left + width * 0.45, top - H * 0.045], [right - width * 0.04, H * 0.15], [right + width * 0.17, H * 0.27], [right + width * 0.235, H * 0.44]];

  // The navbar's logo and menu, with a little air around them.
  const bars = [...document.querySelectorAll('[data-keep-clear]')].map((el) => el.getBoundingClientRect()).filter((bar) => bar.width);
  const nearBar = (x, y) => bars.some((bar) => y < bar.bottom + 16 && x > bar.left - 26 && x < bar.right + 26);

  const [wood, blossoms, front] = section.querySelectorAll('.apricot-branch canvas');
  return growBranch({
    canvases: { wood, blossoms, front },
    path,
    thickness: upright ? Math.max(9, W * 0.03) : Math.max(14, W * 0.0125),
    bloom: upright ? clamp(W * 0.088, 24, 60) : clamp(W * 0.027, 30, 58),
    density: upright ? 1 : 1.15,
    side: -1,
    seed: upright ? 29 : 17,
    avoid: (x, y) => (!upright && x > text.left - 46) || nearBar(x, y),
    // Only the flowers at the lower left lie over Eli's sleeve, never over the face.
    inFront: (x, y) => x < left + width * 0.1 && y > top + height * 0.42,
  });
};

/** The arm down the page's left edge, or null where the margin is too narrow. */
const planEdge = (section) => {
  const edge = section.querySelector('.apricot-edge');
  const height = Math.min(EDGE_HEIGHT, section.parentElement.scrollHeight - section.offsetHeight);
  edge.hidden = !window.matchMedia(WIDE_MARGIN).matches || height < 1200;
  if (edge.hidden) return null;
  edge.style.height = `${height}px`;
  const [wood, blossoms] = edge.querySelectorAll('canvas');
  const x0 = section.querySelector('.apricot-arch').getBoundingClientRect().left * 0.28;
  const count = Math.round(height / 230);
  const path = Array.from({ length: count }, (_, i) =>
    i === 0 ? [x0, -8] : [30 + (i % 2 ? 18 : -8), (i / (count - 1)) * (height - 60)]);
  const branch = growBranch({
    canvases: { wood, blossoms }, path, thickness: Math.max(14, window.innerWidth * 0.0125), bloom: 36, duration: EDGE_SECONDS, density: 0.72, seed: 5,
  });
  return { branch, height, reached: 0 };
};

/**
 * @param wait    ms until the branch starts to grow
 * @param still   the visitor asked for less motion: everything is in place at once
 * @param grown   the branch has grown before on this visit, so it is just there
 * @param onGrown called when the last flower is open
 * @returns a function that stops everything
 */
export const startScene = (section, { wait = 0, still = false, grown = false, onGrown = () => {} } = {}) => {
  const canvas = section.querySelector('.apricot-petals');
  // Phones out of memory give no context; the page is complete without the drawings.
  if (!canvas.getContext('2d')) return () => {};

  const stage = section.querySelector('.apricot-stage');
  const petals = createPetals({ canvas, count: window.innerWidth < 700 ? 7 : 13 });
  const begin = performance.now() + wait;
  let done = still || grown;
  let branch = planBranch(section);
  let edge = planEdge(section);
  let frame = 0;
  let scrolling = 0;
  let size = `${stage.clientWidth}x${stage.clientHeight}`;

  const drawEdge = () => {
    scrolling = 0;
    if (!edge) return;
    const seen = still ? 1 : clamp((window.scrollY + window.innerHeight * 0.18) / (edge.height - window.innerHeight * 0.2));
    if (seen <= edge.reached) return;
    edge.reached = seen;
    edge.branch.draw((1 - (1 - seen) ** (1 / 1.7)) * EDGE_SECONDS + seen * 0.6);
  };

  const grow = (now) => {
    if (branch.draw((now - begin) / 1000)) {
      frame = requestAnimationFrame(grow);
      return;
    }
    done = true;
    onGrown();
  };

  if (done) {
    branch.draw(GROWN);
    onGrown();
  } else {
    frame = requestAnimationFrame(grow);
  }
  if (still) petals.still();
  drawEdge();

  // Only a change of the stage itself: phones also resize when their toolbar hides.
  const resized = new ResizeObserver(() => {
    const now = `${stage.clientWidth}x${stage.clientHeight}`;
    if (now === size) return;
    size = now;
    branch = planBranch(section);
    if (done) branch.draw(GROWN);
    edge = planEdge(section);
    drawEdge();
    petals.resize();
    if (still) petals.still();
  });
  resized.observe(stage);

  const seen = new IntersectionObserver(([entry]) => {
    section.toggleAttribute('data-away', !entry.isIntersecting);
    if (still) return;
    if (entry.isIntersecting) petals.start();
    else petals.stop();
  });
  seen.observe(canvas);

  const onScroll = () => {
    scrolling ||= requestAnimationFrame(drawEdge);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  let last = { x: 0, y: 0, at: 0 };
  const onMove = (e) => {
    const box = section.getBoundingClientRect();
    const dt = Math.max(8, e.timeStamp - last.at);
    if (dt < 120) petals.blow(e.clientX - box.left, e.clientY - box.top, ((e.clientX - last.x) / dt) * 700, ((e.clientY - last.y) / dt) * 700);
    last = { x: e.clientX, y: e.clientY, at: e.timeStamp };
  };
  if (!still) section.addEventListener('pointermove', onMove, { passive: true });

  return () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(scrolling);
    petals.stop();
    resized.disconnect();
    seen.disconnect();
    window.removeEventListener('scroll', onScroll);
    section.removeEventListener('pointermove', onMove);
  };
};
