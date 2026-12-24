/**
 * Eli on the table, as something to touch: a tap makes her smile and offers
 * the wardrobe she is dressed in (Lemari Eli). A small tag above her says it.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

/** dressed: she wears the visitor's own outfit. stay: keep the tag up, once there is nothing else to do today. */
const EliSpot = ({ stage, dressed, stay = false }) => {
  const [tag, setTag] = useState(null); // 'mine': "you chose this" | 'go': the way to the wardrobe
  const timer = useRef(0);
  const show = useCallback((what, ms) => {
    clearTimeout(timer.current);
    setTag(what);
    timer.current = setTimeout(setTag, ms, null);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (dressed) show('mine', 5200);
  }, [dressed, show]);
  const what = tag || (stay ? 'go' : null);
  return (
    <>
      <div
        className="omk-eli"
        aria-hidden="true"
        onClick={() => {
          stage.current?.poke();
          show('go', 8000);
        }}
      />
      {what === 'mine' && <p key="mine" className="omk-tag">Baju pilihanmu</p>}
      {what === 'go' && (
        <Link key="go" className="omk-tag" to="/mini-games/lemari">
          <i className="ri-t-shirt-line" aria-hidden="true" />
          {dressed ? 'Ganti bajunya' : 'Dandani Eli'}
        </Link>
      )}
    </>
  );
};

export default EliSpot;
