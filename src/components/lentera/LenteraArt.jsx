/**
 * Lantern art for Malam Lentera, shared by the tree on /26 and the
 * /malam-lentera page. Shapes come from lenteraShapes.js; this file turns
 * them into SVG.
 *
 * A lantern is 'lit' (its milestone is open), 'waiting' (its count is
 * reached but it waits for the anniversary night) or 'dark'. The tone
 * follows the background behind it: 'day' on the cream page, 'night' on a
 * night sky.
 */

import React, { useId, useMemo } from 'react';
import {
  FIFTEEN_POINTS,
  FIFTEEN_STROKES,
  LANTERN_BODY,
  LANTERN_COLORS as LC,
  LANTERN_RIBS,
  seededRandom,
} from './lenteraShapes';
import './lentera.css';

const UNLIT = {
  day: { fill: '#F3E9D8', stroke: '#C9B596', cap: '#B8A487' },
  night: { fill: '#2E2A46', stroke: '#7D769A', cap: '#5D5778' },
};

/** Gradient ids unique to one SVG (useId's characters aren't all safe inside url(#…)). */
export const useLanternIds = () => {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return { paper: `lp${base}`, halo: `lh${base}`, glow: `lg${base}`, sky: `ls${base}` };
};

/** The gradients every lantern in one SVG uses. */
export const LanternDefs = ({ ids }) => (
  <defs>
    <radialGradient id={ids.paper} cx="50%" cy="60%" r="65%">
      <stop offset="0" stopColor={LC.paper[0]} />
      <stop offset="0.55" stopColor={LC.paper[1]} />
      <stop offset="1" stopColor={LC.paper[2]} />
    </radialGradient>
    <radialGradient id={ids.halo}>
      <stop offset="0" stopColor={LC.halo} stopOpacity="0.6" />
      <stop offset="1" stopColor={LC.halo} stopOpacity="0" />
    </radialGradient>
    <radialGradient id={ids.glow}>
      <stop offset="0" stopColor="#FFC861" stopOpacity="0.26" />
      <stop offset="1" stopColor="#FFC861" stopOpacity="0" />
    </radialGradient>
  </defs>
);

const stateOf = (s) => (s?.lit ? 'lit' : s?.waiting ? 'waiting' : 'dark');

/** One paper lantern centred on (x, y). `still` skips the gentle bob; icons also drop the halo. */
export const Lantern = ({ x = 0, y = 0, scale = 1, state = 'dark', tone = 'day', ids, bob = 0, still = false, halo = true }) => {
  const lit = state === 'lit';
  const unlit = UNLIT[tone] || UNLIT.day;
  const cap = lit ? LC.cap : unlit.cap;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* CSS moves this inner group; the outer one keeps its transform attribute. */}
      <g className={lit && !still ? 'lentera-bob' : undefined} style={lit && !still ? { animationDelay: `${-bob}s` } : undefined}>
        {lit && halo && <circle cy="1" r="17" fill={`url(#${ids.halo})`} />}
        {state === 'waiting' && <circle cy="1" r="15" fill={`url(#${ids.halo})`} className="lentera-ready" />}
        <rect x="-4.5" y="-12" width="9" height="2.8" rx="1.2" fill={cap} />
        <path
          d={LANTERN_BODY}
          fill={lit ? `url(#${ids.paper})` : unlit.fill}
          stroke={lit ? LC.stroke : state === 'waiting' ? '#E2A54A' : unlit.stroke}
          strokeWidth="0.8"
        />
        <path d={LANTERN_RIBS} fill="none" stroke={lit ? LC.rib : unlit.stroke} strokeWidth="0.6" opacity={lit ? 0.7 : 0.55} />
        <rect x="-5" y="8.2" width="10" height="2.2" rx="1" fill={cap} />
        {lit && <ellipse cy="12.6" rx="1.5" ry="2.3" fill={LC.flame} className={still ? undefined : 'lentera-flame'} />}
      </g>
    </g>
  );
};

/**
 * The drawn "15": its thread and fifteen lanterns, in the 240 × 200 box.
 * `states[i]` is milestone i ({ lit, waiting }). Once the night has come
 * (`litUp`) the thread glows and a warm aura sits behind the numeral.
 */
export const FifteenLanterns = ({ states = [], tone = 'night', litUp = false, ids, lanternScale = 1.1, threadWidth = 1.3 }) => {
  const threadColor = litUp ? LC.halo : tone === 'night' ? '#8A82A3' : '#B79B74';
  return (
    <g>
      {litUp && <ellipse cx="120" cy="103" rx="118" ry="100" fill={`url(#${ids.glow})`} />}
      {FIFTEEN_STROKES.map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke={threadColor}
          strokeOpacity={litUp ? 0.6 : 0.5}
          strokeWidth={threadWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {FIFTEEN_POINTS.map(([x, y], i) => (
        <Lantern key={i} x={x} y={y} scale={lanternScale} state={stateOf(states[i])} tone={tone} ids={ids} bob={i * 0.37} />
      ))}
    </g>
  );
};

/** Small stars in a box, the same ones every render for a given seed. */
export const SkyStars = ({ seed = 7, count = 40, x0 = 0, x1 = 400, y0 = 0, y1 = 200, twinkle = 0.3 }) => {
  const stars = useMemo(() => {
    const rand = seededRandom(seed);
    return Array.from({ length: count }, () => ({
      x: x0 + rand() * (x1 - x0),
      y: y0 + rand() * (y1 - y0),
      r: 0.45 + rand() * 0.9,
      o: 0.35 + rand() * 0.55,
      tw: rand() < twinkle,
      delay: rand() * 4,
    }));
  }, [seed, count, x0, x1, y0, y1, twinkle]);
  return (
    <g fill="#FFF6DA">
      {stars.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          opacity={s.o}
          className={s.tw ? 'lentera-twinkle' : undefined}
          style={s.tw ? { animationDelay: `${-s.delay}s` } : undefined}
        />
      ))}
    </g>
  );
};

/** A crescent moon of radius `r` centred on (x, y). */
export const Moon = ({ x, y, r = 12 }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 12})`}>
    <circle r="17" fill="#FFF3CF" opacity="0.08" />
    <path d="M0 -12 A12 12 0 0 0 0 12 A7 12 0 0 1 0 -12 Z" fill="#FFF3CF" opacity="0.92" />
  </g>
);

// ── On the tree (TreeArt in EliTree.jsx, viewBox 0 -260 400 660) ─────────

// The "15" floats above the canopy of the full-grown tree (its top is near
// y = -119), clear of the wish cards that hang below the canopy.
const TREE_FIFTEEN = 'translate(113.6 -264.2) scale(0.72)';

/** The night behind the tree from the anniversary night on; drawn first, under everything. */
export const TreeNightSky = () => {
  const ids = useLanternIds();
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id={ids.sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0E1433" />
          <stop offset="0.55" stopColor="#1D1C44" />
          <stop offset="0.85" stopColor="#3A2A4F" stopOpacity="0.9" />
          <stop offset="1" stopColor="#3A2A4F" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="0" y="-260" width="400" height="600" rx="28" fill={`url(#${ids.sky})`} />
      <SkyStars seed={17} count={46} x0={10} x1={390} y0={-250} y1={150} />
      <Moon x={50} y={-208} r={13} />
    </g>
  );
};

/** The fifteen lanterns over the tree, plus the one that rises after a watering. */
export const TreeLanterns = ({ states, litUp = false, rising = false }) => {
  const ids = useLanternIds();
  return (
    <g aria-hidden="true">
      <LanternDefs ids={ids} />
      <g transform={TREE_FIFTEEN}>
        <FifteenLanterns states={states} tone={litUp ? 'night' : 'day'} litUp={litUp} ids={ids} lanternScale={1.2} threadWidth={1.4} />
      </g>
      {rising && (
        <g transform="translate(200 -92)">
          <g className="lentera-rise">
            <Lantern state="lit" tone={litUp ? 'night' : 'day'} ids={ids} scale={0.95} still />
          </g>
        </g>
      )}
    </g>
  );
};

/** A lit lantern the size of the text around it, for buttons and labels. */
export const LanternIcon = ({ className = '' }) => {
  const ids = useLanternIds();
  return (
    <svg viewBox="-11 -13 22 29" width="0.9em" height="1.2em" className={className} aria-hidden="true" focusable="false">
      <LanternDefs ids={ids} />
      <Lantern state="lit" ids={ids} still halo={false} />
    </svg>
  );
};
