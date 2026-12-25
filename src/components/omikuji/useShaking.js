/**
 * Shaking the box: clicks, a long press, moving the box itself and the
 * phone's own sensor all fill the same button, and letting go never empties
 * it. Everything works without the 3D table too.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { play } from './sounds';
import { askMotion, watchShake } from './phoneShake';

const HOLD_MS = 1200; // one long press fills the button in this time
const TAPS = 5; // so do this many clicks or taps
/** What to call one press, on this device. */
export const pressWord = () => (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ? 'Klik' : 'Ketuk');

/** ready: the box may be shaken now. wake: runs with every touch. onFull: the box is shaken enough. */
export const useShaking = ({ stage, ready, wake, onFull }) => {
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState('');
  const [phone, setPhone] = useState('off'); // shaking the phone itself: off | asking | on | none
  const fill = useRef(null);
  const button = useCallback((el) => { fill.current = el; }, []); // the button shows how full it is
  const hold = useRef({ on: false, from: 0, t0: 0, prev: 0, raf: 0 });
  const power = useRef(0); // how full the shake is, 0 to 1
  const base = useRef(0); // … and how full it was when the box was picked up
  const done = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const h = hold.current;
    return () => {
      alive.current = false;
      cancelAnimationFrame(h.raf);
    };
  }, []);

  const progress = (p) => {
    power.current = p;
    fill.current?.style.setProperty('--p', p.toFixed(3));
  };
  const more = () => `${pressWord()} ${Math.max(1, Math.ceil((1 - power.current) * TAPS - 0.02))} kali lagi`;

  const finish = () => {
    if (done.current) return;
    done.current = true;
    hold.current.on = false;
    cancelAnimationFrame(hold.current.raf);
    progress(1);
    setHolding(false);
    setPhone((v) => (v === 'on' ? 'off' : v));
    setHint('');
    onFull();
  };

  /** A press is worth a fifth at least, and more the longer it lasts. */
  const settlePress = (from) => {
    progress(Math.min(1, Math.max(power.current, from + 1 / TAPS)));
    if (power.current > 0.99) finish();
    else setHint(more());
  };

  const letGo = (message) => {
    const h = hold.current;
    if (!h.on) return;
    h.on = false;
    cancelAnimationFrame(h.raf);
    setHolding(false);
    stage.current?.release();
    if (message) setHint(message);
    else settlePress(h.from);
  };

  /** The box hops at once, so a click is felt. */
  const kick = () => {
    if (stage.current?.live) stage.current.tap(power.current);
    else play('knock', 0.5 + power.current * 0.4);
  };

  /** One click on the box, or a press without a pointer (a screen reader, voice control). */
  const tap = () => {
    if (!ready || done.current || hold.current.on) return;
    wake();
    kick();
    settlePress(power.current);
  };

  const tick = (t) => {
    const h = hold.current;
    if (!h.on) return;
    // The tab was hidden mid-hold: start over. A short hitch only stops the clock.
    const gap = t - h.prev;
    if (gap > 2000 || document.hidden) {
      letGo('Tertunda sebentar. Lanjutkan, ya.');
      return;
    }
    if (gap > 120) h.t0 += gap - 16;
    h.prev = t;
    // the first fifth comes fast, then the button fills with time
    const held = t - h.t0;
    const p = Math.min(1, h.from + Math.max(held / HOLD_MS, Math.min(1, held / 120) / TAPS));
    progress(p);
    if (held > 240) {
      stage.current?.hold(p);
      if (!h.told) setHint('Terus tahan…');
      h.told = true;
    }
    if (!stage.current?.live && t - h.knock > 150) {
      play('knock', 0.5 + p * 0.4);
      h.knock = t;
    }
    if (p >= 1) {
      finish();
      return;
    }
    h.raf = requestAnimationFrame(tick);
  };

  const press = (e) => {
    const h = hold.current;
    if (!ready || h.on || done.current) return;
    if (e?.cancelable) e.preventDefault();
    wake();
    h.on = true;
    h.from = power.current;
    h.t0 = performance.now();
    h.prev = h.t0;
    h.knock = h.t0;
    h.told = false;
    setHolding(true);
    kick();
    h.raf = requestAnimationFrame(tick);
  };

  // ── The box in the visitor's hand ──
  const pickUp = () => {
    if (done.current || hold.current.on) return false;
    wake();
    base.current = power.current;
    return true;
  };
  const putDown = (clicked) => {
    stage.current?.release();
    if (done.current) return;
    if (clicked) tap();
    else setHint(more());
  };
  /** How far the box has travelled since it was picked up, 0 to 1. */
  const effort = (p) => {
    if (done.current) return;
    progress(Math.min(1, base.current + p));
    if (power.current >= 1) finish();
  };

  // ── The phone's own motion sensor, only after the visitor asks for it ──
  useEffect(() => {
    if (phone !== 'on') return undefined;
    let sum = power.current;
    return watchShake({
      onMove: (ax, ay, dt) => {
        if (done.current) return;
        const force = Math.hypot(ax, ay);
        stage.current?.jolt(ax, ay);
        sum = Math.max(0, sum + (force > 5 ? force * dt * 0.115 : -dt * 0.25));
        if (!stage.current?.live && force > 9 && Math.random() < 0.2) play('knock', Math.min(1, force / 24));
        progress(Math.min(1, sum));
        if (sum >= 1) finish();
      },
      onSilent: () => {
        setPhone('none');
        setHint('Sensor HP-nya tidak menjawab. Ketuk tombolnya saja, ya.');
      },
    });
    // finish only uses refs and setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);
  const askPhone = async () => {
    wake();
    if (phone === 'on') {
      setPhone('off');
      setHint(power.current > 0 ? more() : '');
      return;
    }
    setPhone('asking');
    const ok = await askMotion();
    if (!alive.current) return;
    setPhone(ok ? 'on' : 'none');
    setHint(ok ? '' : 'Tidak apa-apa, ketuk tombolnya saja.');
  };

  // Nobody touched anything yet: the box hops once in a while.
  useEffect(() => {
    if (!ready || holding) return undefined;
    const t = setInterval(() => stage.current?.nudge(), 6500);
    return () => clearInterval(t);
  }, [stage, ready, holding]);

  const words = phone === 'on' ? 'Sensornya menyala. Kocok HP-mu!' : hint || `${pressWord()} ${TAPS} kali, atau tahan tombolnya`;
  return { button, holding, phone, words, press, letGo, tap, pickUp, putDown, effort, askPhone };
};
