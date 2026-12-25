/**
 * The steps at the omikuji table, for the daily slip (pages/Omikuji.jsx) and
 * the paper for 2027 (pages/Omikuji2027.jsx):
 *
 *   ready → stick → drawer → open → away → left
 *
 * Each step asks the 3D table to play its part and carries on without it when
 * it can't (OmikujiStage answers false).
 */

import { useEffect, useRef, useState } from 'react';
import { photoOf } from '../../data/omikujiPhotos';
import { lastDrawers } from '../../lib/omikujiCord';
import { isCalm } from './OmikujiStage';
import { play, startSea } from './sounds';
import { useShaking } from './useShaking';

const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });
const toTop = () => {
  if (window.__armeLenis) window.__armeLenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
};
const HUNG = 3; // photos on the cord
const forCord = (no) => ({ no, ...photoOf(no) });

/**
 * start: 'ready', or where a visitor who comes back picks up: 'open' or 'left'.
 * stage and slip are the page's refs to the scene and to the open paper.
 */
export const useTable = ({ start, stage, slip }) => {
  const [phase, setPhase] = useState(start);
  const [named, setNamed] = useState(false); // the number is out
  const [unfold, setUnfold] = useState(false); // the slip opens before the visitor's eyes
  const [folding, setFolding] = useState(false);
  const [hung, setHung] = useState(() => lastDrawers(HUNG));
  const [photos] = useState(() => hung.map(forCord)); // what the 3D table starts with

  const poured = useRef(0); // when the stick started to come out
  const busy = useRef(false);
  const alive = useRef(true);
  const sea = useRef(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      sea.current?.();
      sea.current = null;
    };
  }, []);

  /** The sea starts with the first touch, never by itself. */
  const wake = () => {
    sea.current ??= startSea();
  };

  /** Shaken enough: the stick comes out, then the way to its drawer. */
  const pour = async () => {
    if (busy.current) return;
    busy.current = true;
    poured.current = performance.now();
    setPhase('stick');
    const seen = await stage.current?.pour();
    if (!alive.current) return;
    if (!seen) {
      play('stick');
      stage.current?.settle('rest');
    }
    setNamed(true);
    await sleep(isCalm() ? 700 : 620);
    const there = await stage.current?.toDrawer();
    if (!alive.current) return;
    if (!there) {
      stage.current?.settle('drawer');
      await sleep(500);
    }
    if (!alive.current) return;
    setPhase('drawer');
    busy.current = false;
  };
  const shake = useShaking({ stage, ready: phase === 'ready', wake, onFull: pour });

  /** Take the paper out and read it. `record` writes it down first; `opened` runs as it unfolds. */
  const take = async (tier, record, opened) => {
    if (busy.current || phase !== 'drawer') return;
    busy.current = true;
    wake();
    record();
    const seen = await stage.current?.takePaper();
    if (!alive.current) return;
    if (!seen) play('paper');
    play('phrase', tier.id);
    opened?.();
    setUnfold(true);
    setPhase('open');
    stage.current?.mood(tier.sticker);
    stage.current?.cheer(tier.rare ? 'rare' : tier.low ? 'low' : 'good', 9);
    await sleep(650);
    if (!alive.current) return;
    slip.current?.focus({ preventScroll: true });
    stage.current?.sleep(true);
    busy.current = false;
  };

  const fold = async () => {
    setFolding(true);
    play('paper');
    await sleep(isCalm() ? 60 : 360);
    if (!alive.current) return false;
    setFolding(false);
    setUnfold(false);
    return true;
  };

  /** Fold the slip and put it away: `how` is 'tie' (on the cord) or 'keep' (in the book). `record` says no when it was done before; `done` runs once it hangs there. */
  const putAway = async (how, no, record, done) => {
    if (busy.current || !record()) return;
    busy.current = true;
    if (!await fold()) return;
    setPhase('away');
    toTop();
    stage.current?.sleep(false);
    const seen = await stage.current?.[how]();
    if (!alive.current) return;
    if (!seen) {
      play(how === 'tie' ? 'tie' : 'close');
      stage.current?.settle('rest');
    }
    done();
    setPhase('left');
    busy.current = false;
    stage.current?.hang(forCord(no));
    setHung((list) => (list.includes(no) ? list : [no, ...list].slice(0, HUNG)));
  };

  const readAgain = async () => {
    if (busy.current) return;
    busy.current = true;
    setPhase('away');
    toTop();
    stage.current?.revisit();
    await sleep(isCalm() || !stage.current?.live ? 0 : 760);
    if (!alive.current) return;
    play('paper');
    setUnfold(true);
    setPhase('open');
    await sleep(650);
    if (alive.current) stage.current?.sleep(true);
    busy.current = false;
  };

  const foldAgain = async () => {
    if (busy.current) return;
    busy.current = true;
    if (!await fold()) return;
    setPhase('left');
    toTop();
    stage.current?.sleep(false);
    await stage.current?.home();
    busy.current = false;
  };

  /** A click while something plays hurries it, except the last of the shaking clicks. */
  const hurry = () => {
    if (phase === 'away' || (phase === 'stick' && performance.now() - poured.current > 900)) stage.current?.hurry();
  };

  return { phase, named, unfold: unfold && !isCalm(), folding, leaving: folding && !isCalm(), hung, photos, shake, take, putAway, readAgain, foldAgain, hurry };
};
