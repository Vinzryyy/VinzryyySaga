/**
 * WrappedInvite — the invitation to Eli 2026 Wrapped on the home page's first
 * screen: the mermaid from its opening page, rising behind the button. On wide
 * screens it stands at the bottom right, on phones it follows the title.
 *
 * Shown until the date in lib/wrappedInvite.js; ApricotHero asks there, because
 * its text makes room meanwhile.
 *
 * The picture is a still of the mermaid drawn by components/wrapped/duyung.js.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import duyungKecil from '../../assets/wrapped/undangan-420.webp';
import duyungBesar from '../../assets/wrapped/undangan-760.webp';
import { SITE_CONFIG } from '../../config/siteConfig';
import { warmWrapped } from '../../lib/wrappedInvite';
import './wrappedInvite.css';

const WrappedInvite = () => (
  <Link
    to="/wrapped-2026"
    className="wrapped-invite"
    onPointerEnter={warmWrapped}
    onTouchStart={warmWrapped}
    onFocus={warmWrapped}
  >
    <img
      src={duyungBesar}
      srcSet={`${duyungKecil} 420w, ${duyungBesar} 760w`}
      sizes="(min-aspect-ratio: 1/1) 20vw, 128px"
      width="760"
      height="762"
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
