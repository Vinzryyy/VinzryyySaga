/**
 * WrappedWelcome — what the home page opens with: the sea rises over the lower
 * part of the page and the mermaid of Eli 2026 Wrapped surfaces, with two
 * choices. "Lihat Wrapped 2026" dives: the water closes over the screen and
 * the page opens under it. "Masuk ke Armeniaca" lets the water run out again.
 *
 * Once per browser, until the invitation's end date (lib/wrappedInvite.js).
 * Home.jsx mounts it, and holds back the hero's branch, its links and the
 * Wrapped button meanwhile.
 *
 * The sea and the mermaid are stills from the page's own 3D engine.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import lautLebar from '../../assets/wrapped/laut-lebar.webp';
import lautTegak from '../../assets/wrapped/laut-tegak.webp';
import duyungBesar from '../../assets/wrapped/rata-laut.webp';
import duyungKecil from '../../assets/wrapped/undangan-760.webp';
import { SITE_CONFIG } from '../../config/siteConfig';
import { homeSplash } from '../../lib/splash';
import { rememberWelcome, warmWrapped } from '../../lib/wrappedInvite';
import './wrappedWelcome.css';

const { label } = SITE_CONFIG.home.hero.wrapped;

/** The splash starts to clear, the arch, Eli and the title have arrived (apricotHero), then the water comes. */
const AFTER_SPLASH = 850;
/** The same after the petal curtain of a route change (layout/PageBlossomTransition.jsx). */
const AFTER_CURTAIN = 2100;
/** Never wait longer than this for an animation or a download that doesn't finish. */
const PATIENCE = { move: 1500, code: 8000 };

const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });

/** Calls open() when nothing covers the page any more. Returns the cleanup. */
const whenVisible = (open) => {
  const splash = document.getElementById('preloader');
  const root = document.documentElement;
  const clearing = splash?.classList.contains('is-hidden') || (root.classList.contains('preloader-skip') && !homeSplash());
  if (!splash || clearing) {
    const id = setTimeout(open, splash ? AFTER_SPLASH : AFTER_CURTAIN);
    return () => clearTimeout(id);
  }
  let id = 0;
  const watch = new MutationObserver(() => {
    watch.disconnect();
    id = setTimeout(open, AFTER_SPLASH);
  });
  watch.observe(splash, { attributes: true, attributeFilter: ['class'] });
  return () => {
    watch.disconnect();
    clearTimeout(id);
  };
};

const WrappedWelcome = ({ onLeave }) => {
  const dialog = useRef(null);
  const sea = useRef(null);
  const text = useRef(null);
  const [leaving, setLeaving] = useState(''); // 'dive' into Wrapped, or 'drain' to the home page
  const navigate = useNavigate();

  useEffect(() => {
    const box = dialog.current;
    const { style } = document.documentElement;
    const before = style.overflow;
    let gone = false;
    const cancel = whenVisible(() => {
      style.overflow = 'hidden';
      box.showModal();
      // showModal() focuses the first link, which would open with a focus ring
      text.current.focus({ preventScroll: true });
      // Wrapped brings the 3D library, over half a megabyte that no other part of
      // this page needs. Fetched while the visitor reads, after the pictures here,
      // so that the dive doesn't have to wait for it.
      Promise.allSettled([...box.querySelectorAll('img')].map((img) => img.decode?.())).then(() => {
        if (!gone) warmWrapped();
      });
    });
    return () => {
      gone = true;
      cancel();
      style.overflow = before;
      if (box.open) box.close();
    };
  }, []);

  useEffect(() => {
    if (!leaving) return undefined;
    let gone = false;
    const moves = sea.current.getAnimations?.() ?? [];
    const waits = [Promise.race([Promise.allSettled(moves.map((a) => a.finished)), pause(PATIENCE.move)])];
    if (leaving === 'dive') waits.push(Promise.race([warmWrapped(), pause(PATIENCE.code)]));
    Promise.all(waits).then(() => {
      if (gone) return;
      if (leaving === 'dive') navigate('/wrapped-2026', { state: { dive: true } });
      else onLeave();
    });
    return () => { gone = true; };
  }, [leaving, navigate, onLeave]);

  const dive = (e) => {
    rememberWelcome();
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab or window: leave it to the browser
    e.preventDefault();
    setLeaving((now) => now || 'dive');
  };
  const drain = () => {
    rememberWelcome();
    setLeaving((now) => now || 'drain');
  };

  return (
    <dialog
      ref={dialog}
      className="wrapped-welcome"
      data-leaving={leaving || undefined}
      data-lenis-prevent
      aria-labelledby="wrapped-welcome-title"
      aria-describedby="wrapped-welcome-line"
      onCancel={(e) => { e.preventDefault(); drain(); }}
      onClose={drain}
    >
      <div className="ww-stage">
        {/* the part of the page above the water: pressing it is choosing the page */}
        <div className="ww-page" onClick={drain} aria-hidden="true" />
        <div ref={sea} className="ww-sea" aria-hidden="true">
          <i className="ww-wave ww-wave-far" />
          <i className="ww-wave" />
          <picture>
            <source media="(min-aspect-ratio: 1/1)" srcSet={lautLebar} />
            <img src={lautTegak} width="900" height="1600" alt="" />
          </picture>
          <i className="ww-depth" />
          {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="ww-bubble" />)}
        </div>
        <Link to="/wrapped-2026" className="ww-mermaid" onClick={dive} onPointerDown={warmWrapped} tabIndex={-1} aria-hidden="true">
          <img
            src={duyungBesar}
            srcSet={`${duyungKecil} 760w, ${duyungBesar} 1100w`}
            sizes="(min-aspect-ratio: 1/1) min(49vw, 82vh, 760px), min(94vw, 58vh, 600px)"
            width="1100"
            height="1103"
            alt=""
          />
        </Link>
        <div className="ww-near" aria-hidden="true"><i className="ww-wave ww-wave-near" /></div>
      </div>
      <div ref={text} className="ww-text" tabIndex={-1}>
        <h2 id="wrapped-welcome-title">{label}</h2>
        <p id="wrapped-welcome-line">
          Ayo menyelam ke setahun Eli: panggungnya, <span className="whitespace-nowrap">live-nya</span>, dan lagunya.
          {' '}
          <span className="ww-more">Di akhir ada gambar untuk <span className="whitespace-nowrap">story-mu.</span></span>
        </p>
        <div className="ww-choices">
          <Link to="/wrapped-2026" className="ww-see" onClick={dive} onPointerDown={warmWrapped} onFocus={warmWrapped}>
            <i className="ri-play-fill" aria-hidden="true" />
            Lihat Wrapped 2026
          </Link>
          <button type="button" className="ww-enter" onClick={drain}>Masuk ke Armeniaca</button>
        </div>
        <p className="ww-credit">Foto Armeniaca, Juni 2026</p>
      </div>
    </dialog>
  );
};

export default WrappedWelcome;
