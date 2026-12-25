/**
 * The omikuji table: a still picture straight away, the live 3D scene
 * (stage/stage.js) over it once that has loaded. Both use the same framing,
 * so nothing jumps when one replaces the other.
 *
 * The page talks to it through `ref`. Every call is safe without the scene
 * (no WebGL, data saver, a lost context) and answers false when it could not
 * play, so the page never waits for a picture that isn't there.
 */

import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { isMotionOff, subscribeMotion } from '../../lib/motionPref';
import { play } from './sounds';

/** The scene's own first frame, per hour and screen shape (sizes: omikuji.css). */
const FILES = import.meta.glob('../../assets/omikuji/poster-*.{avif,webp}', { eager: true, query: '?url', import: 'default' });
const poster = (shape, hour, type) => FILES[`../../assets/omikuji/poster-${shape}${hour === 'dusk' ? '' : `-${hour}`}.${type}`];

const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });
export const isCalm = () => isMotionOff() || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
/** Eli was dressed at Lemari Eli in this browser (lib/lemari's own key: that file is too big to load for a look). */
const hasLook = () => {
  try {
    return Boolean(localStorage.getItem('armeniaca_lemari'));
  } catch {
    return false;
  }
};
const worthLoading = () => !navigator.connection?.saveData && typeof WebGL2RenderingContext !== 'undefined';

/** The steps the page can ask for, and how long it waits before carrying on without them. */
const STEPS = { pour: 4200, toDrawer: 6500, takePaper: 3600, tie: 6000, keep: 6500, home: 2600, revisit: 4000, settle: 6000 };
const CALLS = ['hold', 'release', 'tap', 'grab', 'drag', 'jolt', 'nudge', 'look', 'hurry', 'sleep', 'mood', 'markFound', 'cheer', 'poke', 'tapGuest', 'hang', 'room'];

/** guest: the ceramic figure that comes by (figures.js), onGuest: it is there. onLive: which arrangement the scene has (layout.js shapeOf) once it is there, null without it. */
const OmikujiStage = ({ ref, no = null, ribbon = false, tied = 0, found, photos, hour = 'dusk', guest = null, at = 'rest', onEffort, onDressed, onLive, onGuest }) => {
  const holder = useRef(null);
  const stage = useRef(null);
  const [live, setLive] = useState(false);
  const [shape, setShape] = useState(null);
  const effort = useRef(onEffort);
  const dressed = useRef(onDressed);
  const arrived = useRef(onGuest);
  const first = useRef({ no, ribbon, tied, found, photos, hour, guest, at });
  useEffect(() => {
    effort.current = onEffort;
    dressed.current = onDressed;
    arrived.current = onGuest;
  });

  useEffect(() => {
    onLive?.(live ? shape : null);
  }, [live, shape, onLive]);

  useImperativeHandle(ref, () => {
    const h = { get live() { return Boolean(stage.current); } };
    Object.entries(STEPS).forEach(([name, ms]) => {
      h[name] = async (...args) => {
        const s = stage.current;
        if (!s) return false;
        return Promise.race([s[name](...args).then(() => true, () => false), sleep(ms).then(() => false)]);
      };
    });
    CALLS.forEach((name) => {
      h[name] = (...args) => stage.current?.[name](...args);
    });
    return h;
  }, []);

  useEffect(() => {
    if (!worthLoading()) return undefined;
    const el = holder.current;
    const gone = new AbortController();
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    el.append(canvas);
    let s = null;
    let seen = true;
    const drop = () => {
      stage.current = null;
      setLive(false);
    };
    import('./stage/stage.js')
      .then(({ createStage }) => createStage({
        canvas, width: el.clientWidth, height: el.clientHeight, calm: isCalm(), signal: gone.signal, ...first.current,
        on: { sound: play, effort: (p) => effort.current?.(p), shown: () => !gone.signal.aborted && setLive(true), guest: () => arrived.current?.(), lost: drop },
      }))
      .then((made) => {
        if (!made) return;
        if (gone.signal.aborted) {
          made.dispose();
          return;
        }
        s = made;
        s.resize(el.clientWidth, el.clientHeight);
        stage.current = s;
        setShape(s.shape);
        s.pause(!seen);
        wearLook(s);
      })
      .catch(drop); // the still picture stays
    // She starts in her yukata, like the still picture, then changes into what the visitor chose for her.
    const wearLook = async (on) => {
      if (!hasLook()) return;
      try {
        const [{ drawSavedLook }] = await Promise.all([import('./eliLook.js'), sleep(first.current.at === 'rest' ? 700 : 0)]);
        const look = await drawSavedLook();
        if (!look || gone.signal.aborted) return;
        on.dress(look);
        dressed.current?.();
      } catch { /* a picture of the wardrobe did not arrive: the yukata it is */ }
    };
    const size = new ResizeObserver(() => s?.resize(el.clientWidth, el.clientHeight));
    size.observe(el);
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      s?.pause(!seen);
    });
    watch.observe(el);
    const off = subscribeMotion(() => s?.calm(isCalm()));
    return () => {
      gone.abort();
      size.disconnect();
      watch.disconnect();
      off();
      stage.current = null;
      s?.dispose();
      canvas.remove();
    };
  }, []);

  return (
    <div
      ref={holder}
      className={`omk-stage${live ? ' is-live' : ''}`}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = holder.current.getBoundingClientRect();
        stage.current?.look(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      }}
    >
      <picture aria-hidden="true">
        <source media="(max-aspect-ratio: 4/5)" type="image/avif" srcSet={poster('tall', hour, 'avif')} />
        <source media="(max-aspect-ratio: 4/5)" srcSet={poster('tall', hour, 'webp')} />
        <source type="image/avif" srcSet={poster('wide', hour, 'avif')} />
        <img className="omk-poster" src={poster('wide', hour, 'webp')} alt="" decoding="async" fetchPriority="high" />
      </picture>
    </div>
  );
};

export default OmikujiStage;
