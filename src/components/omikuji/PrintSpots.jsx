/**
 * The photos pegged to the cord of the 3D table, as buttons: each one opens
 * full screen, with the others beside it. Only the ones that hang whole and
 * clear of the title are shown; the table hears which (stage.js `room`).
 */

import React, { useLayoutEffect, useRef, useState } from 'react';
import { useLightbox } from '../../context/LightboxContext';
import { photoOf } from '../../data/omikujiPhotos';
import { viewerImage } from './DrawerPhoto';
import { printArea } from './stage/layout';

const TOUCH = 5; // this many pixels under a word do not count

const wordsOf = (title) => [...title.children].map((e) => {
  const range = document.createRange();
  range.selectNodeContents(e);
  return range.getBoundingClientRect();
});

/** shape: how the table hangs its cord (layout.js shapeOf). line: the words under the title. */
const PrintSpots = ({ stage, list, shape, line }) => {
  const { open } = useLightbox();
  const mark = useRef(null);
  const [areas, setAreas] = useState([]);
  useLayoutEffect(() => {
    const track = mark.current.closest('.omk-track');
    const table = track.querySelector('.omk-stage');
    const title = track.querySelector('.omk-title');
    const measure = () => {
      const { left, top, width, height } = table.getBoundingClientRect();
      const words = wordsOf(title);
      const next = list.map((no, i) => {
        const a = printArea(photoOf(no), i, shape, width, height);
        const whole = a.left >= 0 && a.right <= width;
        const clear = words.every((r) => r.right - left < a.left || r.left - left > a.right || r.bottom - top < a.top + TOUCH || r.top - top > a.bottom);
        return whole && clear ? a : null;
      });
      setAreas(next);
      stage.current?.room(next.map(Boolean));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(table);
    watch.observe(title);
    measure();
    return () => watch.disconnect();
  }, [stage, list, shape, line]);
  return (
    <>
      <span ref={mark} hidden />
      {list.map((no, i) => areas[i] && (
        <button
          key={no}
          type="button"
          className="omk-print"
          style={{ left: areas[i].left, top: areas[i].top, width: areas[i].right - areas[i].left, height: areas[i].bottom - areas[i].top }}
          aria-label={`Lihat foto Eli dari laci ${no}`}
          onClick={() => open(list.map(viewerImage), i)}
        />
      ))}
    </>
  );
};

export default PrintSpots;
