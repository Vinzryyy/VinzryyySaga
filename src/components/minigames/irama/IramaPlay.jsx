/**
 * Irama Eli — the play screen: canvas, audio and input (docs/irama-eli.md).
 *
 * The rules (windows, scores) come from lib/irama.js; this file runs them
 * in time. The clock is the audio's own: getOutputTimestamp() tells which
 * moment of the song is being heard right now, so notes stay on the sound
 * even when frames drop, and a press is timed by its event's own timestamp,
 * not by the frame that handles it. Pausing stops the song and resuming
 * starts it again from the same moment (the AudioContext keeps running, so
 * iPhone needs no new tap).
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  JUDGEMENTS,
  LANES,
  MAX_SCORE,
  WINDOWS,
  accuracyOf,
  approachMs,
  emptyCounts,
  judge,
  judgeRelease,
  summarise,
} from '../../../lib/irama';
import CostumeFigure, { backdropOf } from './CostumeFigure';

const LEAD_IN_MS = 2400;
const KEY_LANES = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
const KEY_LABELS = ['D', 'F', 'J', 'K'];
const SERIF = "'Fraunces Variable', Fraunces, Georgia, serif";
// Outer lanes: apricot blossom pink; inner lanes: cream. Two colours make the lanes easy to tell apart.
const BLOSSOM = [
  { petal: '#f6bfcb', edge: '#c25b74' },
  { petal: '#fff4e6', edge: '#d4a574' },
];
const blossomFor = (lane) => BLOSSOM[lane === 0 || lane === LANES - 1 ? 0 : 1];

function drawBlossom(g, cx, cy, r, { petal, edge }, ring = false) {
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    g.save();
    g.translate(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45);
    g.rotate(a + Math.PI / 2);
    g.beginPath();
    g.ellipse(0, 0, r * 0.38, r * 0.52, 0, 0, Math.PI * 2);
    if (ring) {
      g.lineWidth = r * 0.08;
      g.strokeStyle = edge;
      g.stroke();
    } else {
      g.fillStyle = petal;
      g.fill();
      g.lineWidth = r * 0.07;
      g.strokeStyle = edge;
      g.stroke();
    }
    g.restore();
  }
  if (ring) return;
  g.beginPath();
  g.arc(cx, cy, r * 0.24, 0, Math.PI * 2);
  g.fillStyle = '#7c2d34';
  g.fill();
  g.fillStyle = '#e3bd6a';
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / 5;
    g.beginPath();
    g.arc(cx + Math.cos(a) * r * 0.15, cy + Math.sin(a) * r * 0.15, r * 0.045, 0, Math.PI * 2);
    g.fill();
  }
}

/** A rounded rectangle path (the canvas's own roundRect is missing before iOS 16). */
function roundedRect(g, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

/** A blossom drawn once into its own canvas, so each frame only copies it. */
function sprite(size, colors, ring) {
  const c = document.createElement('canvas');
  c.width = c.height = Math.ceil(size);
  drawBlossom(c.getContext('2d'), size / 2, size / 2, size / 2 - 1, colors, ring);
  return c;
}

const stampOf = (e) => {
  const now = performance.now();
  return e.timeStamp > 0 && Math.abs(e.timeStamp - now) < 1000 ? e.timeStamp : now;
};

function createEngine({ canvas, ctx, buffer, chart, beat, speed, offset, figure, reduceMotion, onPause, onFinish }) {
  const g = canvas.getContext('2d');
  const approach = approachMs(speed);
  // Key letters only help with a keyboard.
  const showKeys = !window.matchMedia?.('(pointer: coarse)').matches;
  const notes = chart.notes.map((n) => ({ ...n, state: 'wait' })); // wait → hold → done
  const lanes = Array.from({ length: LANES }, () => []);
  notes.forEach((n) => lanes[n.lane].push(n));
  const head = new Array(LANES).fill(0);
  const holding = new Array(LANES).fill(null);
  const down = new Array(LANES).fill(0);
  const pressedAt = new Array(LANES).fill(-Infinity);
  const counts = emptyCounts();
  const deltas = [];
  let combo = 0;
  let maxCombo = 0;
  let pop = null;
  const sparks = [];
  const lastEnd = notes.reduce((m, n) => Math.max(m, n.t + n.dur), 0);
  const songEnd = Math.max(buffer.duration * 1000, lastEnd + 600) + 300;

  // --- clock and audio
  let source = null;
  let startAt = 0;
  let frozen = null;
  let state = 'playing';
  const play = (fromMs) => {
    const when = ctx.currentTime + 0.06;
    const pos = (fromMs + offset) / 1000; // where in the song the listener is at fromMs
    startAt = when - pos;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(Math.max(when, startAt), Math.max(0, pos));
  };
  const stop = () => {
    try {
      source?.stop();
    } catch {
      // Already stopped.
    }
    source?.disconnect();
    source = null;
  };
  // Safari has no getOutputTimestamp, and its currentTime moves in steps of
  // a few ms or more, which would make the blossoms stutter: carry it on from
  // the moment it last changed, by the time passed since.
  let seenTime = -1;
  let seenAt = 0;
  const steadyTime = (perf) => {
    const now = performance.now();
    if (ctx.currentTime !== seenTime) {
      seenTime = ctx.currentTime;
      seenAt = now;
    }
    return seenTime + Math.min(0.05, Math.max(-0.05, (perf - seenAt) / 1000));
  };
  const clock = (perf) => {
    if (frozen !== null) return frozen;
    let t = steadyTime(perf) - (ctx.outputLatency || 0) - (ctx.baseLatency || 0);
    const ts = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null;
    if (ts && ts.performanceTime > 0) {
      const heard = ts.contextTime + (perf - ts.performanceTime) / 1000;
      // A stale timestamp (right after a pause) is far off currentTime: keep the plain estimate then.
      if (Math.abs(heard - ctx.currentTime) < 0.5) t = heard;
    }
    return (t - startAt) * 1000 - offset;
  };

  // --- judging
  const burst = (lane, kind, perf) => {
    if (reduceMotion) return;
    for (let i = 0; i < (kind === 'perfect' ? 7 : 4); i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const v = 0.18 + Math.random() * 0.22;
      sparks.push({ lane, at: perf, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: (Math.random() - 0.5) * 0.02, kind });
    }
    if (sparks.length > 60) sparks.splice(0, sparks.length - 60);
  };
  const apply = (kind, perf, lane, delta) => {
    counts[kind]++;
    if (kind === 'miss') combo = 0;
    else {
      combo++;
      maxCombo = Math.max(maxCombo, combo);
      if (delta !== undefined) deltas.push(delta);
    }
    pop = { kind, at: perf, hint: delta !== undefined && kind !== 'perfect' && kind !== 'miss' ? (delta < 0 ? 'cepat' : 'lambat') : null };
    if (kind === 'perfect' || kind === 'great') burst(lane, kind, perf);
  };
  const missNote = (n, perf) => {
    n.state = 'done';
    n.lost = true; // drawn grey while it passes
    apply('miss', perf, n.lane);
    if (n.dur > 0) apply('miss', perf, n.lane); // its hold is lost too
  };
  const press = (lane, perf) => {
    down[lane]++;
    pressedAt[lane] = perf;
    if (state !== 'playing' || down[lane] > 1) return;
    const now = clock(perf);
    const list = lanes[lane];
    const waiting = [];
    for (let i = head[lane]; i < list.length && waiting.length < 2; i++) {
      const n = list[i];
      if (n.state !== 'wait') continue;
      if (now - n.t > WINDOWS.miss) {
        missNote(n, perf);
        continue;
      }
      waiting.push(n);
    }
    // Of the next two notes, the one nearer the press (the earlier one stays to be hit or missed).
    const note = waiting.filter((n) => judge(now - n.t)).sort((x, y) => Math.abs(now - x.t) - Math.abs(now - y.t))[0];
    if (!note) return;
    const delta = now - note.t;
    const kind = judge(delta);
    if (kind === 'miss') {
      missNote(note, perf);
      return;
    }
    apply(kind, perf, lane, delta);
    if (note.dur > 0) {
      note.state = 'hold';
      holding[lane] = note;
    } else note.state = 'done';
  };
  const release = (lane, perf) => {
    down[lane] = Math.max(0, down[lane] - 1);
    if (down[lane] > 0 || state !== 'playing') return;
    const note = holding[lane];
    if (!note) return;
    holding[lane] = null;
    note.state = 'done';
    const kind = judgeRelease(note, clock(perf));
    if (kind === 'miss') note.lost = true;
    apply(kind, perf, lane);
  };
  const update = (now, perf) => {
    for (let l = 0; l < LANES; l++) {
      const list = lanes[l];
      while (head[l] < list.length && list[head[l]].state === 'done') head[l]++;
      for (let i = head[l]; i < list.length && list[i].t - now <= WINDOWS.miss; i++) {
        if (list[i].state === 'wait' && now - list[i].t > WINDOWS.miss) missNote(list[i], perf);
      }
      const h = holding[l];
      if (h && now >= h.t + h.dur) {
        holding[l] = null;
        h.state = 'done';
        apply('perfect', perf, l);
      }
    }
  };

  // --- drawing
  let W = 0;
  let H = 0;
  let dpr = 1;
  let sprites = null;
  let dirty = true; // while paused, only redraw when something changed
  const resize = () => {
    // 0×0: the canvas is being taken away, or isn't laid out yet (a blossom can't be drawn that small).
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    dirty = true;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const size = Math.min((W / LANES) * 0.7, 76) * dpr;
    sprites = {
      size: size / dpr,
      notes: BLOSSOM.map((c) => sprite(size, c, false)),
      rings: BLOSSOM.map((c) => sprite(size, { ...c, edge: 'rgba(253,246,227,0.55)' }, true)),
    };
  };
  resize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(canvas);
  else window.addEventListener('resize', resize);

  const draw = (now, perf) => {
    if (!sprites) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const lw = W / LANES;
    const hitY = H - Math.max(88, H * 0.16);
    const yOf = (t) => hitY - ((t - now) / approach) * hitY;
    const s = sprites.size;

    // Field and lanes.
    const field = g.createLinearGradient(0, 0, 0, H);
    field.addColorStop(0, 'rgba(26,14,16,0.25)');
    field.addColorStop(0.7, 'rgba(26,14,16,0.6)');
    field.addColorStop(1, 'rgba(26,14,16,0.85)');
    g.fillStyle = field;
    g.fillRect(0, 0, W, H);
    for (let l = 0; l < LANES; l++) {
      const glow = down[l] > 0 ? 1 : Math.max(0, 1 - (perf - pressedAt[l]) / 160);
      if (glow > 0) {
        const lg = g.createLinearGradient(0, hitY, 0, hitY - H * 0.45);
        lg.addColorStop(0, `rgba(243,201,105,${0.28 * glow})`);
        lg.addColorStop(1, 'rgba(243,201,105,0)');
        g.fillStyle = lg;
        g.fillRect(l * lw, hitY - H * 0.45, lw, H * 0.45 + (H - hitY));
      }
      if (l > 0) {
        g.fillStyle = 'rgba(212,165,116,0.22)';
        g.fillRect(Math.round(l * lw), 0, 1, H);
      }
    }
    // Beat lines, so the pulse can be seen too.
    const P = beat.periodMs;
    for (let k = Math.ceil((now - 200 - beat.phaseMs) / P); beat.phaseMs + k * P <= now + approach; k++) {
      const y = yOf(beat.phaseMs + k * P);
      if (y < 0 || y > hitY) continue;
      g.fillStyle = `rgba(253,246,227,${k % 4 === 0 ? 0.12 : 0.05})`;
      g.fillRect(0, Math.round(y), W, 1);
    }
    // Hit line and the receptors.
    g.fillStyle = 'rgba(243,201,105,0.85)';
    g.fillRect(0, hitY - 1, W, 2);
    const shine = g.createLinearGradient(0, hitY - 14, 0, hitY + 14);
    shine.addColorStop(0, 'rgba(243,201,105,0)');
    shine.addColorStop(0.5, 'rgba(243,201,105,0.18)');
    shine.addColorStop(1, 'rgba(243,201,105,0)');
    g.fillStyle = shine;
    g.fillRect(0, hitY - 14, W, 28);
    for (let l = 0; l < LANES; l++) {
      const ring = sprites.rings[blossomFor(l) === BLOSSOM[0] ? 0 : 1];
      const pressed = down[l] > 0;
      const rs = s * (pressed ? 0.92 : 1);
      g.globalAlpha = pressed ? 1 : 0.7;
      g.drawImage(ring, l * lw + lw / 2 - rs / 2, hitY - rs / 2, rs, rs);
      g.globalAlpha = 1;
    }
    g.fillStyle = 'rgba(253,246,227,0.45)';
    g.font = `600 ${Math.round(Math.min(15, lw * 0.18))}px ${SERIF}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (showKeys) for (let l = 0; l < LANES; l++) g.fillText(KEY_LABELS[l], l * lw + lw / 2, hitY + Math.min(48, (H - hitY) * 0.55));

    // Notes: hold ribbons first, then the blossoms. A finished hold is gone; a lost one passes in grey.
    const visible = [];
    for (const n of notes) {
      if (n.t - now > approach + 200) break;
      if (n.state === 'done' && (!n.dur || !n.lost || n.t + n.dur < now - 50)) continue;
      visible.push(n);
    }
    for (const n of visible) {
      if (!n.dur) continue;
      const x = n.lane * lw + lw / 2;
      const held = n.state === 'hold';
      const yHead = held ? hitY : Math.min(yOf(n.t), H + s);
      const yTail = Math.max(yOf(n.t + n.dur), -s);
      if (yHead <= yTail) continue;
      const bw = lw * 0.3;
      const rib = g.createLinearGradient(0, yHead, 0, yTail);
      const lost = Boolean(n.lost);
      rib.addColorStop(0, lost ? 'rgba(168,153,143,0.35)' : held ? 'rgba(243,201,105,0.9)' : 'rgba(199,125,155,0.8)');
      rib.addColorStop(1, lost ? 'rgba(168,153,143,0.15)' : 'rgba(246,191,203,0.45)');
      g.fillStyle = rib;
      roundedRect(g, x - bw / 2, yTail, bw, yHead - yTail, bw / 2);
      g.fill();
      if (!lost) {
        g.beginPath();
        g.arc(x, yTail, bw * 0.55, 0, Math.PI * 2);
        g.fillStyle = held ? '#f3c969' : '#c77d9b';
        g.fill();
      }
    }
    for (const n of visible) {
      if (n.state !== 'wait') continue;
      const y = yOf(n.t);
      if (y < -s || y > H + s) continue;
      g.drawImage(sprites.notes[blossomFor(n.lane) === BLOSSOM[0] ? 0 : 1], n.lane * lw + lw / 2 - s / 2, y - s / 2, s, s);
    }

    // Petals flying off a good hit.
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      const age = perf - p.at;
      if (age > 480) {
        sparks.splice(i, 1);
        continue;
      }
      const x = p.lane * lw + lw / 2 + p.vx * age;
      const y = hitY + p.vy * age + 0.0004 * age * age;
      g.save();
      g.globalAlpha = 1 - age / 480;
      g.translate(x, y);
      g.rotate(p.spin * age);
      g.beginPath();
      g.ellipse(0, 0, s * 0.09, s * 0.14, 0, 0, Math.PI * 2);
      g.fillStyle = p.kind === 'perfect' ? '#f3c969' : '#f6bfcb';
      g.fill();
      g.restore();
    }

    // Judgement and combo.
    if (pop) {
      const age = perf - pop.at;
      if (age < 650) {
        const j = JUDGEMENTS[pop.kind];
        const grow = reduceMotion ? 1 : 1 + 0.25 * Math.max(0, 1 - age / 110);
        g.globalAlpha = age < 400 ? 1 : 1 - (age - 400) / 250;
        g.fillStyle = j.color;
        g.font = `italic 700 ${Math.round(Math.min(34, W * 0.075) * grow)}px ${SERIF}`;
        g.fillText(j.label, W / 2, hitY - H * 0.24);
        if (pop.hint) {
          g.font = `600 ${Math.round(Math.min(13, W * 0.03))}px ${SERIF}`;
          g.fillStyle = 'rgba(253,246,227,0.7)';
          g.fillText(pop.hint, W / 2, hitY - H * 0.24 + Math.min(28, W * 0.06));
        }
        g.globalAlpha = 1;
      }
    }
    if (combo >= 5) {
      g.fillStyle = 'rgba(253,246,227,0.92)';
      g.font = `700 ${Math.round(Math.min(56, W * 0.12))}px ${SERIF}`;
      g.fillText(String(combo), W / 2, H * 0.3);
      g.font = `700 ${Math.round(Math.min(12, W * 0.028))}px ${SERIF}`;
      g.fillStyle = 'rgba(243,201,105,0.85)';
      g.fillText('K O M B O', W / 2, H * 0.3 + Math.min(40, W * 0.085));
    }

    // Progress and score.
    g.fillStyle = 'rgba(253,246,227,0.15)';
    g.fillRect(0, 0, W, 3);
    g.fillStyle = '#f3c969';
    g.fillRect(0, 0, W * Math.min(1, Math.max(0, now / songEnd)), 3);
    const score = Math.round(MAX_SCORE * accuracyOf(counts, chart.total));
    g.textAlign = 'left';
    g.fillStyle = 'rgba(253,246,227,0.9)';
    g.font = `700 ${Math.round(Math.min(18, W * 0.045))}px ${SERIF}`;
    g.fillText(score.toLocaleString('id-ID'), 14, 24);
    g.textAlign = 'center';

    // Lead-in countdown.
    if (now < 0) {
      const left = Math.ceil(-now / (LEAD_IN_MS / 3));
      g.fillStyle = 'rgba(253,246,227,0.95)';
      g.font = `italic 700 ${Math.round(Math.min(64, W * 0.15))}px ${SERIF}`;
      g.fillText(left > 0 && left <= 3 ? String(left) : '', W / 2, H * 0.45);
      g.font = `600 ${Math.round(Math.min(14, W * 0.032))}px ${SERIF}`;
      g.fillStyle = 'rgba(243,201,105,0.9)';
      g.fillText('Siap?', W / 2, H * 0.45 - Math.min(56, W * 0.12));
    }
  };

  // --- loop
  let raf = 0;
  let lastNow = -Infinity;
  // If the sound stops moving (a call comes in, earphones drop out, the
  // phone holds the audio), the blossoms would freeze with no word why:
  // pause instead, and "Lanjut" (a tap) wakes the sound again.
  let audioSeen = -1;
  let audioSeenAt = 0;
  const STALL_MS = 1200;
  const frame = (perf) => {
    raf = requestAnimationFrame(frame);
    const wall = performance.now();
    if (ctx.currentTime !== audioSeen) {
      audioSeen = ctx.currentTime;
      audioSeenAt = wall;
    } else if (state === 'playing' && wall - audioSeenAt > STALL_MS) {
      pause();
    }
    // Paused, the picture stands still under the menu: no need to paint it 60 times a second.
    if (state === 'paused' && !dirty) return;
    dirty = false;
    let now = clock(perf);
    // Don't let the picture step backwards by a hair when the audio clock jitters.
    if (state === 'playing' && now < lastNow && lastNow - now < 30) now = lastNow;
    lastNow = now;
    if (state === 'playing') {
      update(now, perf);
      if (now >= songEnd) {
        finish();
        return;
      }
    }
    if (figure && !reduceMotion && state === 'playing' && now > 0) {
      const phase = ((((now - beat.phaseMs) % P) + P) % P) / P;
      const kick = Math.exp(-phase * 7);
      figure.style.transform = `translateY(${(-5 * kick).toFixed(2)}px) scale(${(1 + 0.012 * kick).toFixed(4)})`;
    }
    draw(now, perf);
  };
  const P = beat.periodMs;

  const finish = () => {
    state = 'done';
    cancelAnimationFrame(raf);
    stop();
    onFinish(summarise({ counts, total: chart.total, maxCombo, deltas }));
  };
  const pause = () => {
    if (state === 'paused') {
      onPause(true); // during the 3-2-1: stop it, and the menu comes back
      return;
    }
    if (state !== 'playing') return;
    const perf = performance.now();
    frozen = clock(perf);
    state = 'paused';
    dirty = true;
    stop();
    // A hold in progress counts as held: the pause may not be the player's doing.
    for (let l = 0; l < LANES; l++) {
      const h = holding[l];
      if (h) {
        holding[l] = null;
        h.state = 'done';
        apply('perfect', perf, l);
      }
    }
    down.fill(0);
    keysDown.clear();
    onPause(true);
  };
  const resume = () => {
    if (state !== 'paused') return;
    // The 3-2-1 runs on in a hidden tab: playing there would score a round nobody saw.
    if (document.hidden) {
      onPause(true);
      return;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    const from = frozen;
    play(from);
    frozen = null;
    lastNow = -Infinity;
    audioSeenAt = performance.now();
    state = 'playing';
    onPause(false);
  };

  // --- input
  const pointerLanes = new Map();
  // Lane keys held, by code. On a Mac, Chrome and Safari send no keyup for a
  // key let go while Cmd is down: a key that comes down again while still
  // held here, or Cmd coming up, lets it go first, so the lane never sticks.
  const keysDown = new Set();
  const keyUp = (code, perf) => {
    if (keysDown.delete(code)) release(KEY_LANES[code], perf);
  };
  // Only real presses play: keys and taps a script makes (untrusted events) are ignored, so a snippet pasted in
  // the console that fires them on time can't play a round for you.
  const onKeyDown = (e) => {
    if (!e.isTrusted) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      // Held down, it repeats; and once paused, the menu has the key (IramaPlay below).
      if (!e.repeat && state === 'playing') pause();
      return;
    }
    const lane = KEY_LANES[e.code];
    if (lane === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (e.repeat) return;
    const perf = stampOf(e);
    keyUp(e.code, perf);
    keysDown.add(e.code);
    press(lane, perf);
  };
  const onKeyUp = (e) => {
    if (!e.isTrusted) return;
    if (e.key === 'Meta') {
      const perf = stampOf(e);
      [...keysDown].forEach((code) => keyUp(code, perf));
      return;
    }
    if (KEY_LANES[e.code] === undefined) return;
    e.preventDefault();
    keyUp(e.code, stampOf(e));
  };
  const onPointerDown = (e) => {
    e.preventDefault();
    if (!e.isTrusted) return;
    const rect = canvas.getBoundingClientRect();
    const lane = Math.min(LANES - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * LANES)));
    pointerLanes.set(e.pointerId, lane);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Not every pointer can be captured; the lane still works.
    }
    press(lane, stampOf(e));
  };
  const onPointerUp = (e) => {
    if (!e.isTrusted) return;
    const lane = pointerLanes.get(e.pointerId);
    if (lane === undefined) return;
    pointerLanes.delete(e.pointerId);
    release(lane, stampOf(e));
  };
  const onHide = () => {
    if (document.hidden) pause();
  };
  const onBlur = () => pause();
  // Safari's "interrupted" (a call, Siri) or any other stop of the sound: pause.
  const onAudioState = () => {
    if (ctx.state !== 'running') pause();
  };
  const noMenu = (e) => e.preventDefault();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onHide);
  ctx.addEventListener?.('statechange', onAudioState);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('contextmenu', noMenu);

  // The lead-in: notes fall for LEAD_IN_MS before the song starts. If the
  // tab was left while the song loaded, wait on the pause menu instead:
  // no visibilitychange comes for a tab that is already hidden.
  if (document.hidden) {
    frozen = -LEAD_IN_MS;
    state = 'paused';
    onPause(true);
  } else play(-LEAD_IN_MS);
  raf = requestAnimationFrame(frame);

  return {
    pause,
    resume,
    destroy() {
      state = 'done';
      cancelAnimationFrame(raf);
      stop();
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onHide);
      ctx.removeEventListener?.('statechange', onAudioState);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('contextmenu', noMenu);
    },
  };
}

const RESUME_COUNT = 3;
const HELD_NOTE = 'Suara masih ditahan browser atau aplikasi lain (telepon, alarm). Tunggu sebentar, lalu ketuk lagi.';

export default function IramaPlay({ ctx, song, difficulty, loaded, chart, options, onFinish, onRestart, onQuit }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const figureRef = useRef(null);
  const engineRef = useRef(null);
  const finishRef = useRef(onFinish);
  // Speed and timing as they were when the round began: a change mid-round would start it over.
  const [settings] = useState(() => ({ speed: options.speed, offset: options.offset }));
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState(0);
  const [blocked, setBlocked] = useState(() => ctx.state !== 'running');
  const [heldNote, setHeldNote] = useState('');

  useEffect(() => {
    if (blocked) return undefined;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const engine = createEngine({
      canvas: canvasRef.current,
      ctx,
      buffer: loaded.buffer,
      chart,
      beat: loaded.beat,
      speed: settings.speed,
      offset: settings.offset,
      figure: figureRef.current,
      reduceMotion,
      // Any pause, even one during the 3-2-1, brings the menu back.
      onPause: (p) => {
        setPaused(p);
        if (p) setCount(0);
      },
      onFinish: (r) => finishRef.current(r),
    });
    engineRef.current = engine;
    return () => engine.destroy();
  }, [blocked, ctx, loaded, chart, settings]);

  useEffect(() => {
    finishRef.current = onFinish;
  });

  // Take the focus off the page behind: Space or Enter on its Main button would start the round over.
  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  // If the browser still held the sound, start as soon as it lets go.
  useEffect(() => {
    if (!blocked) return undefined;
    const check = () => ctx.state === 'running' && setBlocked(false);
    ctx.addEventListener?.('statechange', check);
    check();
    return () => ctx.removeEventListener?.('statechange', check);
  }, [blocked, ctx]);

  // The page behind doesn't scroll while playing.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (!count) return undefined;
    const id = setTimeout(() => {
      if (count === 1) {
        setCount(0);
        engineRef.current?.resume();
      } else setCount(count - 1);
    }, 650);
    return () => clearTimeout(id);
  }, [count]);

  // Esc on the pause menu goes back to the game; Esc during the 3-2-1 stops it. A held key's repeats don't count.
  useEffect(() => {
    if (!paused) return undefined;
    const onKey = (e) => {
      if (e.code !== 'Escape' || e.repeat) return;
      e.preventDefault();
      setCount((c) => (c ? 0 : RESUME_COUNT));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  const tryUnblock = () => {
    setHeldNote('');
    let settled = false;
    const late = setTimeout(() => !settled && setHeldNote(HELD_NOTE), 1500);
    Promise.resolve(ctx.resume?.())
      .then(() => {
        settled = true;
        clearTimeout(late);
        if (ctx.state === 'running') setBlocked(false);
        else setHeldNote(HELD_NOTE);
      })
      .catch(() => {
        settled = true;
        clearTimeout(late);
        setHeldNote(HELD_NOTE);
      });
  };

  const backdrop = backdropOf(song.set);
  const credit = `${song.title} · ${song.by || 'JKT48'}`;
  const btn = 'w-full rounded-full px-6 py-3 text-sm font-black uppercase tracking-wider transition-colors';
  // A portal: the page's own layers (navbar, chat button) must not sit above the stage.
  return createPortal(
    <div
      ref={rootRef}
      tabIndex={-1}
      // A tap here plays the game: no petal bursts piling up unseen behind the stage (PetalBurst).
      data-no-petals=""
      className="fixed inset-0 z-[2147483605] select-none overflow-hidden bg-[#1a0e10] text-[color:var(--retro-cream)] outline-none"
      // No zoom or scroll gestures anywhere on the stage: quick double taps zoom on iPhone otherwise.
      style={{ touchAction: 'none', overscrollBehavior: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
    >
      {backdrop && <img src={backdrop} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-105 object-cover opacity-40 blur-[2px]" />}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/25 to-black/75" />
      {/* Phones: Eli stands faintly behind the lanes. */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex h-[78%] justify-center opacity-25 lg:hidden">
        <CostumeFigure set={song.set} className="h-full" />
      </div>

      <div className="relative mx-auto flex h-full max-w-6xl items-stretch justify-center gap-8">
        <div className="hidden w-[300px] flex-shrink-0 items-end pb-6 lg:flex">
          <CostumeFigure ref={figureRef} set={song.set} className="w-full origin-bottom will-change-transform" />
        </div>
        <canvas
          ref={canvasRef}
          className="h-full w-full max-w-[520px] touch-none"
          role="img"
          aria-label={`Irama Eli: ${song.name}, tingkat ${difficulty.name}. Tombol D, F, J, K atau ketuk jalurnya.`}
        />
        <div className="hidden w-[240px] flex-shrink-0 flex-col justify-center gap-2 lg:flex">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#f3c969]">Irama Eli · {difficulty.name}</p>
          <p className="font-header text-3xl font-black leading-tight">{song.name}</p>
          <p className="text-sm text-[color:var(--retro-cream)]/75">
            {credit} ({song.year}) · cuplikan Apple Music
          </p>
          <p className="mt-6 text-xs leading-relaxed text-[color:var(--retro-cream)]/60">
            Tekan <b>D F J K</b> saat bunga sampai di garis emas. Tahan untuk not panjang. <b>Esc</b> untuk jeda.
          </p>
        </div>
      </div>

      {/* Smaller screens have no side panel: the recording is named at the top, between the score and the pause button. Taps go through it. */}
      <p
        className="pointer-events-none absolute inset-x-0 top-0 px-28 text-center text-[10px] leading-tight text-[color:var(--retro-cream)]/55 lg:hidden"
        style={{ paddingTop: 'max(1.25rem, calc(env(safe-area-inset-top) + 0.5rem))' }}
      >
        <span className="block truncate">{credit}</span>
        <span className="block">cuplikan Apple Music</span>
      </p>

      <button
        type="button"
        onClick={() => engineRef.current?.pause()}
        aria-label="Jeda"
        className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-xl text-[color:var(--retro-cream)] ring-1 ring-white/20 backdrop-blur-sm"
        style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <i className="ri-pause-fill" aria-hidden="true" />
      </button>

      {blocked && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-6">
          <div className="flex w-full max-w-xs flex-col gap-3 text-center">
            <button type="button" className={`${btn} bg-[color:var(--retro-burgundy)] hover:bg-[color:var(--retro-burgundy-light)]`} onClick={tryUnblock}>
              <i className="ri-play-fill mr-1" aria-hidden="true" /> Ketuk untuk mulai
            </button>
            {heldNote && (
              <p className="text-sm leading-relaxed text-[color:var(--retro-cream)]/80" role="alert">
                {heldNote}
              </p>
            )}
            <button type="button" className={`${btn} bg-white/10 hover:bg-white/20`} onClick={onQuit}>
              Pilih lagu lain
            </button>
          </div>
        </div>
      )}

      {paused && !count && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/65 p-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Jeda">
          <div className="w-full max-w-xs text-center">
            <p className="font-header text-4xl font-black italic">Jeda</p>
            <p className="mt-1 text-sm text-[color:var(--retro-cream)]/70">{song.name} · {difficulty.name}</p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                autoFocus
                className={`${btn} bg-[color:var(--retro-burgundy)] hover:bg-[color:var(--retro-burgundy-light)]`}
                onClick={() => {
                  if (ctx.state !== 'running') ctx.resume().catch(() => {});
                  setCount(RESUME_COUNT);
                }}
              >
                Lanjut
              </button>
              <button type="button" className={`${btn} bg-white/10 hover:bg-white/20`} onClick={onRestart}>
                Ulangi
              </button>
              <button type="button" className={`${btn} bg-white/10 hover:bg-white/20`} onClick={onQuit}>
                Pilih lagu lain
              </button>
            </div>
            <p className="mt-6 text-[11px] leading-snug text-[color:var(--retro-cream)]/60">
              {credit} ·{' '}
              <a href={song.link} target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-dotted underline-offset-2">
                Apple Music
              </a>
            </p>
          </div>
        </div>
      )}

      {count > 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-live="assertive">
          <span className="font-header text-7xl font-black italic text-[color:var(--retro-cream)] drop-shadow-lg">{count}</span>
        </div>
      )}
    </div>,
    document.body,
  );
}
