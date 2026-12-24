/**
 * WrappedInvite — the invitation to Eli 2026 Wrapped on the home page's first
 * screen: the mermaid from its opening page, rising behind the button. On wide
 * screens it stands at the right of the hero, on phones it follows the title.
 *
 * Shown until SITE_CONFIG.home.hero.wrapped.availableUntilIso; Home.jsx asks
 * isWrappedInviteOpen() because the text beside it makes room meanwhile.
 *
 * The picture is a still of the mermaid drawn by components/wrapped/duyung.js.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import duyungKecil from '../../assets/wrapped/undangan-420.webp';
import duyungBesar from '../../assets/wrapped/undangan-760.webp';
import { SITE_CONFIG } from '../../config/siteConfig';
import './wrappedInvite.css';

/** True while the invitation should be on the home page. */
export const isWrappedInviteOpen = (now = Date.now()) =>
  now < new Date(SITE_CONFIG.home.hero.wrapped.availableUntilIso).getTime();

/** The page's code starts downloading at the first sign of interest, so it opens sooner. */
let warmed = false;
const warm = () => {
  if (warmed) return;
  warmed = true;
  Promise.all([import('../../pages/Wrapped2026'), import('../wrapped/mesin')]).catch(() => {
    warmed = false;
  });
};

const WrappedInvite = ({ visible = true }) => (
  <Link
    to="/wrapped-2026"
    className={`wrapped-invite${visible ? ' is-visible' : ''}`}
    onPointerEnter={warm}
    onTouchStart={warm}
    onFocus={warm}
  >
    <img
      src={duyungBesar}
      srcSet={`${duyungKecil} 420w, ${duyungBesar} 760w`}
      sizes="(min-width: 1024px) 24vw, 190px"
      width="760"
      height="752"
      alt=""
    />
    <span className="wrapped-invite-button">
      <i className="ri-play-fill" aria-hidden="true" />
      <span>
        <strong>{SITE_CONFIG.home.hero.wrapped.label}</strong>{' '}
        <small>{SITE_CONFIG.home.hero.wrapped.line}</small>
      </span>
    </span>
  </Link>
);

export default WrappedInvite;
