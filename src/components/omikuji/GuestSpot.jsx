/**
 * The ceramic figure on the table, as something to tap. It says what it is
 * when it arrives, how it ended once the paper has been read, and something
 * else after every tap.
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FIGURES } from './figures';

/** How long a line stays up, by how much there is to read. */
const time = (line) => 2600 + 62 * Object.values(line).join(' ').length;

/** What it says never covers the buttons: how high those reach, and how far from the middle of the box. */
const measure = (spot) => {
  const front = spot.parentElement;
  const dock = front.querySelector('.omk-dock');
  const pill = dock?.querySelector('.omk-pill');
  if (!pill) return;
  const right = Math.max(...[...dock.children].map((e) => e.offsetLeft + e.offsetWidth)) - dock.offsetWidth / 2;
  spot.style.setProperty('--over', `${front.offsetHeight - dock.offsetTop - pill.offsetTop + 11}px`);
  spot.style.setProperty('--aside', `${Math.ceil(right) + 13}px`);
};

/**
 * id: the figure (figures.js). name: what a tap does, for a screen reader.
 * lines: { comes, stays, taps: [...] }, each { b: the headline, t: the words,
 * go: the words of a link }, all optional. onGo: where that link leads. back:
 * the visitor has read the paper and returns to the table.
 */
const GuestSpot = ({ stage, id, name, lines, onGo, back = false }) => {
  const [line, setLine] = useState(null);
  const spot = useRef(null);
  const taps = useRef(0);
  const timer = useRef(0);
  const { comes, stays } = lines;
  const say = useCallback((words, late = 0) => {
    clearTimeout(timer.current);
    setLine(words);
    timer.current = setTimeout(setLine, time(words) + late, null);
  }, []);
  // the paper is folded, or this visitor comes back later: the ending
  useEffect(() => {
    if (back) say(stays, 800); // is-late: it waits for the camera
    else say(comes);
    return () => clearTimeout(timer.current);
  }, [say, comes, stays, back]);
  useLayoutEffect(() => {
    if (!line) return undefined;
    const again = () => measure(spot.current);
    again();
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [line]);
  return (
    <div ref={spot} className="omk-guest" style={{ '--wide': FIGURES[id][0], '--tall': FIGURES[id][1] }}>
      <button
        type="button"
        aria-label={name}
        onClick={() => {
          stage.current?.tapGuest();
          say(lines.taps[taps.current++ % lines.taps.length]);
        }}
      />
      <div role="status">
        {line && (
          <p key={`${line.b}${line.t}`} className={`omk-tag is-guest${line === stays ? ' is-late' : ''}`}>
            {line.b && <b>{line.b}</b>}
            {line.t}
            {line.go && <button type="button" onClick={onGo}><span>{line.go}</span><i className="ri-arrow-down-s-line" aria-hidden="true" /></button>}
          </p>
        )}
      </div>
    </div>
  );
};

export default GuestSpot;
