/**
 * The black cat on the 2027 table, as something to stroke. It says that it is
 * passing when it arrives, and something else after every stroke.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';

/** lines: { comes, stays, strokes } (data/omikujiOmens.js CAT_LINES). back: the visitor has read the paper and returns to the table. */
const CatSpot = ({ stage, lines, back = false }) => {
  const [line, setLine] = useState(null);
  const strokes = useRef(0);
  const timer = useRef(0);
  const say = useCallback((words, ms = 3800) => {
    clearTimeout(timer.current);
    setLine(words);
    timer.current = setTimeout(setLine, ms, null);
  }, []);
  useEffect(() => {
    if (back) say(lines.stays, 4600); // is-late: it waits for the camera
    else say(lines.comes);
    return () => clearTimeout(timer.current);
  }, [say, lines, back]);
  return (
    <>
      <button
        type="button"
        className="omk-cat"
        aria-label="Elus kucing hitamnya"
        onClick={() => {
          stage.current?.pet();
          say(lines.strokes[strokes.current++ % lines.strokes.length]);
        }}
      />
      <div role="status">{line && <p key={line} className={`omk-tag is-cat${line === lines.stays ? ' is-late' : ''}`}>{line}</p>}</div>
    </>
  );
};

export default CatSpot;
