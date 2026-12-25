/**
 * Rak Takhayul: thirty small wooden boxes on a shelf. Every opened paper
 * lets the day's figure (data/omikujiOmens.js) out of the next one; a tap on
 * it brings its superstition back, with every ending found so far.
 *
 * The shelf is one rendered picture with a closed box in every place. Where a
 * figure stands, the same spot is cut out of a second picture of the empty
 * shelf, as the lit drawers are in the Buku Omikuji.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { omenShelf } from '../../lib/omikuji';
import { OMEN_DAYS } from '../../data/omikujiOmens';
import boxes from '../../assets/omikuji/shelf-boxes.webp';
import empty from '../../assets/omikuji/shelf.webp';
import { FIGURES, SHELF } from './figures';
import { FIGURE_PICTURES } from './omenPictures';
import { isCalm } from './OmikujiStage';
import { play } from './sounds';
import { pressWord } from './useShaking';

const ALL = OMEN_DAYS.length;
const { cols, rows, cell, left, top, foot, metres, ratio } = SHELF;
const PER = cols * rows;
const UNITS = Array.from({ length: ALL / PER }, (_, u) => u);
const BIGGER = 1.12; // than on the table: a place has room to spare
const pct = (v) => `${(v * 100).toFixed(3)}%`;
const longDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const day = (d) => longDate.format(new Date(`${d}T12:00:00+07:00`));

/** Calls `then` once the element comes into view, or at once where that cannot be watched. Returns the way to stop watching. */
const whenSeen = (el, options, then) => {
  if (typeof IntersectionObserver === 'undefined') {
    then();
    return undefined;
  }
  const io = new IntersectionObserver((list) => {
    if (!list.some((e) => e.isIntersecting)) return;
    io.disconnect();
    then();
  }, options);
  io.observe(el);
  return () => io.disconnect();
};

/** Where place i of a unit is, and the same spot of the empty shelf. */
const PLACES = Array.from({ length: PER }, (_, i) => {
  const x = left[i % cols];
  const y = top[Math.floor(i / cols)];
  return {
    box: { left: pct(x), top: pct(y), width: pct(cell[0]), height: pct(cell[1]) },
    lit: {
      backgroundImage: `url(${empty})`,
      backgroundSize: `${pct(1 / cell[0])} ${pct(1 / cell[1])}`,
      backgroundPosition: `${pct(x / (1 - cell[0]))} ${pct(y / (1 - cell[1]))}`,
    },
    floor: pct((y + cell[1] - foot[Math.floor(i / cols)]) / cell[1]),
  };
});

const Figure = ({ id, floor }) => {
  const [w, h, at, base] = FIGURES[id];
  const wide = (w * BIGGER) / metres / cell[0];
  return (
    <span className="omk-figure" style={{ width: pct(wide), aspectRatio: `${w} / ${h}`, bottom: floor, '--foot': pct(at), '--base': pct(Math.max(0.42, base * 1.25)) }}>
      <img src={FIGURE_PICTURES[id]} alt="" decoding="async" />
    </span>
  );
};

/**
 * What the tapped figure was about, on a paper label over it, or under it for
 * the top board: over that one is the heading. The page moves a little when it
 * does not fit on the screen.
 */
const see = (label) => label?.scrollIntoView?.({ block: 'nearest', behavior: isCalm() ? 'auto' : 'smooth' });
const Label = ({ omen, place }) => {
  const y = top[Math.floor(place / cols)];
  const under = place < cols;
  const at = under ? { top: pct(y + cell[1] + 0.02) } : { bottom: pct(1 - y - 0.02) };
  return (
    <div ref={see} className={`omk-label${under ? ' is-under' : ''}`} style={{ '--x': `${((left[place % cols] + cell[0] / 2) * 100).toFixed(2)}cqw`, ...at }}>
      <b>{omen.sign}</b>
      <p>{omen.belief}.</p>
      {omen.ends.map((e) => <p key={e.text}><span>“{e.text}”</span> <small>{day(e.date)}</small></p>)}
    </div>
  );
};

/**
 * stats: changes whenever a paper is opened. waiting: today's paper is still
 * closed, onPlay: the way to it. fresh: the figure that was let out just now.
 */
const OmenShelf = ({ ref, stats, today, waiting, onPlay, fresh = null }) => {
  const found = useMemo(() => (stats ? omenShelf() : []), [stats]);
  const [open, setOpen] = useState(null); // the place whose label is up
  const [out, setOut] = useState(false); // the fresh one has left its box, before the visitor's eyes
  const [near, setNear] = useState(false); // close enough to load the pictures
  const list = useRef(null);
  const next = waiting && !found.some((o) => o.id === today) ? found.length : -1;

  useEffect(() => whenSeen(list.current, { rootMargin: '900px' }, () => setNear(true)), []);

  const freshAt = fresh ? found.findIndex((o) => o.id === fresh) : -1;
  useEffect(() => {
    if (freshAt < 0 || out || !near) return undefined;
    let timer = 0;
    const stop = whenSeen(list.current.querySelector(`[data-place="${freshAt}"]`), { threshold: 1, rootMargin: '-60px 0px' }, () => {
      timer = setTimeout(() => {
        setOut(true);
        play('china', isCalm() ? 0 : 0.22);
      }, isCalm() ? 0 : 450);
    });
    return () => {
      clearTimeout(timer);
      stop?.();
    };
  }, [freshAt, out, near]);

  // a tap anywhere else, also on the label itself, puts it away
  useEffect(() => {
    if (open === null) return undefined;
    const away = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !e.target.closest('.omk-place button')) setOpen(null);
    };
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', away);
    return () => {
      window.removeEventListener('pointerdown', away);
      window.removeEventListener('keydown', away);
    };
  }, [open]);

  const n = found.length;
  let line = `Tiap hari ada satu takhayul. Kertasmu yang menentukan akhirnya, lalu patungnya keluar dari kotak dan jadi milikmu.`;
  if (n) line = `${n} dari ${ALL} patung sudah keluar dari kotaknya. ${pressWord()} patungnya untuk baca takhayulnya lagi.`;
  if (n === ALL) line = `Semua ${ALL} patung sudah keluar dari kotaknya. Tiap patung punya tiga akhir, dan datang lagi tiap ${ALL} hari.`;

  return (
    <section ref={ref} className="omk-shelf" aria-labelledby="omk-shelf-title">
      <h2 id="omk-shelf-title">Rak Takhayul</h2>
      <p className="omk-book-count">{line}</p>
      <div ref={list} className="omk-units" role="list" aria-label={`${ALL} patung takhayul`}>
        {UNITS.map((u) => (
          <div key={u} className="omk-unit" style={{ aspectRatio: ratio, backgroundImage: near ? `url(${boxes})` : undefined }}>
            {near && PLACES.map(({ box, lit, floor }, i) => {
              const place = u * PER + i;
              const omen = found[place];
              const shut = !omen || (place === freshAt && !out);
              if (shut) {
                return (
                  <div key={place} role="listitem" data-place={place} className={`omk-place${place === next ? ' is-next' : ''}`} style={box} aria-label={place === next ? undefined : 'Kotak yang belum terbuka'}>
                    {place === next && <button type="button" onClick={onPlay}><span>Hari ini</span><i className="sr-only">Buka kertas hari ini</i></button>}
                  </div>
                );
              }
              return (
                <div key={place} role="listitem" data-place={place} className={`omk-place is-found${place === freshAt ? ' is-fresh' : ''}`} style={{ ...box, ...lit }}>
                  <button
                    type="button"
                    aria-label={omen.sign}
                    aria-expanded={open === place}
                    onClick={() => {
                      setOpen(open === place ? null : place);
                      play('china');
                    }}
                  >
                    <Figure id={omen.id} floor={floor} />
                  </button>
                </div>
              );
            })}
            {open !== null && Math.floor(open / PER) === u && found[open] && <Label key={open} omen={found[open]} place={open % PER} />}
          </div>
        ))}
      </div>
      <p className="sr-only" role="status">{open !== null && found[open] ? `${found[open].sign}. ${found[open].belief}. ${found[open].ends.map((e) => e.text).join(' ')}` : ''}</p>
    </section>
  );
};

export default OmenShelf;
