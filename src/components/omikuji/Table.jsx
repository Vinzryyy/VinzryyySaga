/**
 * The omikuji table as a visitor meets it: the scene, its title and sound
 * switch, the box to shake and the drawer to open. What lies in the drawer
 * is the page's own: `children` while it is read, `left` once it is put away.
 * The steps are in useTable.js, the shaking in useShaking.js.
 */

import React, { useEffect, useRef, useState } from 'react';
import { readSoundOn, subscribeSound, writeSoundOn } from '../../lib/gameSfx';
import { DrawerPicture } from './DrawerPhoto';
import EliSpot from './EliSpot';
import GuestSpot from './GuestSpot';
import OmikujiStage from './OmikujiStage';
import PrintSpots from './PrintSpots';
import { canShakePhone } from './phoneShake';

/** Sound + vibration, the same switch as the other games (lib/gameSfx). */
export const SoundSwitch = () => {
  const [on, setOn] = useState(readSoundOn);
  useEffect(() => subscribeSound(setOn), []);
  return (
    <button type="button" className="omk-sound" onClick={() => writeSoundOn(!on)} aria-pressed={on} aria-label={on ? 'Matikan suara dan getar' : 'Nyalakan suara dan getar'}>
      <i className={on ? 'ri-volume-up-line' : 'ri-volume-mute-line'} aria-hidden="true" />
    </button>
  );
};

export const Title = ({ children, sub, number = false }) => (
  <header className={`omk-title${number ? ' is-number' : ''}`}>
    <h1>{children}</h1>
    {sub && <p>{sub}</p>}
  </header>
);

/** The box itself: dragging moves it, and how far it travels fills the button. A click counts like one on the button. */
const BoxHandle = ({ stage, onStart, onEnd }) => {
  const down = useRef(null);
  const at = (e) => {
    const r = e.currentTarget.closest('.omk-track').querySelector('.omk-stage').getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const end = (e) => {
    const d = down.current;
    if (!d) return;
    down.current = null;
    onEnd(e.type === 'pointerup' && !d.moved);
  };
  return (
    <div
      className="omk-grab"
      aria-hidden="true"
      onPointerDown={(e) => {
        if (!stage.current?.live || !onStart()) return;
        down.current = { x: e.clientX, y: e.clientY, moved: false };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch { /* the pointer is already gone */ }
        stage.current.grab(...at(e));
      }}
      onPointerMove={(e) => {
        const d = down.current;
        if (!d) return;
        d.moved ||= Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6;
        stage.current?.drag(...at(e));
      }}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
};

/** The button under the box: click it five times, or hold it. */
const ShakeDock = ({ button, holding, words, phone, press, letGo, tap, askPhone }) => (
  <div className="omk-dock">
    <button
      type="button"
      ref={button}
      className={`omk-pill omk-hold${holding ? ' is-pressing' : ''}`}
      aria-describedby="omk-status"
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId);
        } catch {
          /* the pointer is already gone; pointerup still ends the hold */
        }
        press(e);
      }}
      onPointerUp={() => letGo()}
      onPointerCancel={() => letGo()}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press(e);
      }}
      onKeyUp={(e) => {
        if (e.key !== ' ' && e.key !== 'Enter') return;
        e.preventDefault();
        letGo();
      }}
      onClick={(e) => e.detail === 0 && tap()}
    >
      <span>Kocok kotaknya</span>
    </button>
    <p className="omk-hint" id="omk-status" aria-live="polite">{words}</p>
    {canShakePhone() && phone !== 'none' && (
      <button type="button" className="omk-link" onClick={askPhone} aria-pressed={phone === 'on'}>
        {phone === 'on' ? 'Matikan sensor' : 'Kocok pakai HP'}
      </button>
    )}
  </div>
);

/**
 * no: the number that will come out. tied, found: what the visitor did here
 * before. hour: 'dusk' or 'dawn'. line: the words under the title. guest: the
 * figure that comes by and what it has to say (GuestSpot.jsx). ahead: pictures
 * to fetch while the drawer opens.
 */
const Table = ({ stage, table, no, ribbon = false, tied = 0, found, hour, title, line, guest = null, onTake, ahead = null, left, children }) => {
  const { phase, named, hung, photos, shake } = table;
  const next = useRef(null);
  const [at] = useState(phase === 'open' ? 'open' : 'rest');
  const [keys, setKeys] = useState(false); // moving through the page with the keyboard
  const [dressed, setDressed] = useState(false); // Eli on the table wears what the visitor chose at Lemari Eli
  const [here, setHere] = useState(false); // the figure stands on the table
  const [cord, setCord] = useState(null); // how the 3D table hangs its cord, once it is there

  useEffect(() => {
    const typed = (e) => setKeys(e.type === 'keydown');
    window.addEventListener('keydown', typed);
    window.addEventListener('pointerdown', typed);
    return () => {
      window.removeEventListener('keydown', typed);
      window.removeEventListener('pointerdown', typed);
    };
  }, []);

  useEffect(() => {
    if (phase === 'drawer') next.current?.focus({ preventScroll: true });
  }, [phase]);

  const quiet = phase === 'ready' || phase === 'left';
  const atDrawer = phase === 'drawer' || (phase === 'stick' && named);
  return (
    <div className={`omk-track is-${phase}${keys ? ' by-keys' : ''}`} onPointerDown={table.hurry}>
      <OmikujiStage ref={stage} no={no} ribbon={ribbon} tied={tied} found={found} photos={photos} hour={hour} guest={guest?.id} at={at} onEffort={shake.effort} onDressed={() => setDressed(true)} onLive={setCord} onGuest={() => setHere(true)} />
      <div className="omk-front">
        {phase !== 'open' && phase !== 'away' && (
          <>
            {atDrawer ? <Title key="number" number>Kertas nomor {no}</Title> : <Title key="game" sub={line}>{title}</Title>}
            <SoundSwitch />
          </>
        )}

        {quiet && cord && <PrintSpots stage={stage} list={hung} shape={cord} line={line} />}
        {quiet && <EliSpot stage={stage} dressed={dressed} stay={phase === 'left'} />}
        {quiet && cord && here && <GuestSpot stage={stage} {...guest} back={phase === 'left'} />}
        {(phase === 'stick' || phase === 'drawer') && <div className="omk-ahead" aria-hidden="true"><DrawerPicture no={no} />{ahead}</div>}

        {phase === 'ready' && (
          <>
            <BoxHandle stage={stage} onStart={shake.pickUp} onEnd={shake.putDown} />
            <ShakeDock {...shake} />
          </>
        )}

        <p className="sr-only" aria-live="polite">{named && phase === 'stick' ? `Keluar tongkat nomor ${no}.` : ''}</p>

        {phase === 'drawer' && (
          <>
            <button type="button" className="omk-drawer" tabIndex={-1} aria-hidden="true" onClick={onTake} />
            <div className="omk-dock">
              <button ref={next} type="button" className="omk-pill" onClick={onTake}>Ambil kertasnya</button>
            </div>
          </>
        )}

        {phase === 'open' && <div className="omk-reading">{children}</div>}
        {phase === 'left' && <div className="omk-dock">{left}</div>}
      </div>
    </div>
  );
};

export default Table;
