/**
 * ApricotHero: the home page's first screen. An arch of apricot light rises,
 * Eli steps into it, a branch grows around the arch and breaks into blossom.
 *
 * There is no loading screen before it: index.html already shows the arch,
 * Eli and the title while the scripts arrive, with the same class names and
 * the same styles (frame.css). Once this component can be painted it continues
 * their movement where it is and fades that copy out.
 *
 * Layers from back to front: petals, arch, branch, Eli, a few flowers over the
 * sleeve, text. Nothing ever passes in front of Eli's face.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../../../config/siteConfig';
import { hideSplash, homeSplash, splashHasPhoto } from '../../../lib/splash';
import { isWrappedInviteOpen } from '../../../lib/wrappedInvite';
import { hashToHref } from '../../../utils/routes';
import { useMotionOff } from '../../ui/MotionToggle';
import WrappedInvite from '../WrappedInvite';
import { startScene } from './scene';
import './frame.css';
import './apricotHero.css';

// Coming back by a link: PageBlossomTransition covers the page this long.
const CURTAIN_MS = 850;
// The branch sets off a moment after the arch.
const BRANCH_MS = 250;

/**
 * Continues each movement of the splash at the point it has reached, so the
 * change from one to the other can't be seen. Returns the ms since they began.
 */
const continueSplash = (splash, section) => {
  let elapsed = 0;
  for (const part of ['.apricot-arch > *', '.apricot-eli', '.apricot-title > :first-child', '.apricot-title > :last-child']) {
    const [before] = splash.querySelector(part)?.getAnimations?.() ?? [];
    const [after] = section.querySelector(part)?.getAnimations?.() ?? [];
    if (!before) after?.finish();
    // The same start and not only the same position: a new animation waits for
    // the next frame, and by then the splash has moved on.
    else if (after && before.startTime !== null) after.startTime = before.startTime;
    else if (after) after.currentTime = before.currentTime;
    // The last line of the title is the last to arrive: once it is there, all is.
    elapsed = before ? before.currentTime : 10_000;
  }
  return elapsed;
};

/**
 * held: the sea of WrappedWelcome is over the page. The arch, Eli and the
 * title are there meanwhile; the branch grows and the rest arrives when the
 * water has run out, so that no visitor misses it.
 */
const ApricotHero = ({ nextShow = null, held = false }) => {
  const { titleLines, subtitle, photo, primaryCta, secondaryCta } = SITE_CONFIG.home.hero;
  const [wrappedOpen] = useState(() => isWrappedInviteOpen());
  const [start] = useState(() => (homeSplash() ? 0 : CURTAIN_MS));
  const [wasHeld] = useState(held);
  const [shown, setShown] = useState({ stage: false, photo: false });
  const sectionRef = useRef(null);
  const photoRef = useRef(null);
  const elapsedRef = useRef(0);
  const grownRef = useRef(false);
  const motionOff = useMotionOff();
  const open = shown.stage && !held;

  useEffect(() => {
    let left = false;
    const show = (hasPhoto) => {
      if (!left) setShown({ stage: true, photo: hasPhoto });
    };
    // While the splash is still waiting for the photo, the rest needn't.
    if (!splashHasPhoto()) show(false);
    (photoRef.current.decode?.() ?? Promise.resolve()).then(() => show(true), () => show(false));
    return () => {
      left = true;
    };
  }, []);

  useLayoutEffect(() => {
    if (!shown.stage) return;
    const splash = homeSplash();
    if (!splash) return;
    elapsedRef.current = continueSplash(splash, sectionRef.current);
    if (!wasHeld) sectionRef.current.style.setProperty('--elapsed', `${elapsedRef.current}ms`);
    hideSplash();
  }, [shown.stage, wasHeld]);

  useEffect(() => {
    if (!open) return undefined;
    const section = sectionRef.current;
    return startScene(section, {
      wait: wasHeld ? 0 : Math.max(0, start + BRANCH_MS - elapsedRef.current),
      still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      grown: grownRef.current,
      onGrown: () => {
        grownRef.current = true;
        section.dataset.grown = '';
      },
    });
  }, [open, wasHeld, start, motionOff]);

  return (
    <section
      id="home"
      ref={sectionRef}
      className={`apricot${shown.stage ? ' is-on' : ''}${open ? ' is-open' : ''}${shown.photo ? ' has-photo' : ''}${wrappedOpen ? '' : ' without-wrapped'}`}
      style={{ '--start': `${start}ms`, '--elapsed': wasHeld ? '60s' : undefined }}
    >
      <div className="apricot-stage">
        <div className="apricot-arch"><div /></div>
        <div className="apricot-branch" aria-hidden="true"><canvas /><canvas /></div>
        <div className="apricot-photo">
          <img ref={photoRef} className="apricot-eli" src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} fetchPriority="high" decoding="sync" />
        </div>
        <div className="apricot-branch is-front" aria-hidden="true"><canvas /></div>
        <div className="apricot-text">
          <h1 className="apricot-title"><span>{titleLines[0]}</span> <span>{titleLines[1]}</span></h1>
          <p className="apricot-line">{subtitle}</p>
          {wrappedOpen && <WrappedInvite />}
          <div className="apricot-links">
            <Link to={hashToHref(primaryCta.hash)}>{primaryCta.label}<i className={primaryCta.icon} aria-hidden="true" /></Link>
            <Link to={hashToHref(secondaryCta.hash)}>{secondaryCta.label}</Link>
          </div>
          {nextShow && (
            <Link to="/schedule" className="apricot-show" title={nextShow.title}>
              <i className="ri-calendar-event-line" aria-hidden="true" />
              <span>{nextShow.title}</span> <strong>{nextShow.when}</strong>
            </Link>
          )}
        </div>
      </div>
      <canvas className="apricot-petals" aria-hidden="true" />
      <div className="apricot-edge" aria-hidden="true"><canvas /><canvas /></div>
    </section>
  );
};

export default ApricotHero;
