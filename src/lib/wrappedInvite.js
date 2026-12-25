/**
 * The home page's invitations to Eli 2026 Wrapped: the welcome that opens with
 * the page (components/home/WrappedWelcome.jsx) and the button in the hero
 * (components/home/WrappedInvite.jsx). Both end on the same date, in
 * SITE_CONFIG.home.hero.wrapped.availableUntilIso.
 */

import { SITE_CONFIG } from '../config/siteConfig';

/** Set once the visitor has answered the welcome, or has opened Wrapped some other way. */
export const WELCOME_KEY = 'armeniaca-popup-wrapped-2026';

/** True while Wrapped should be on the home page. */
export const isWrappedInviteOpen = (now = Date.now()) =>
  now < new Date(SITE_CONFIG.home.hero.wrapped.availableUntilIso).getTime();

/**
 * Whether this visit starts with the welcome. Not for a link to a part of the
 * page, and not when the browser keeps nothing: there it would come back on
 * every visit.
 */
export const shouldWelcome = (now = Date.now()) => {
  if (!isWrappedInviteOpen(now) || window.location.hash) return false;
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return false;
  try {
    return localStorage.getItem(WELCOME_KEY) !== 'dismissed';
  } catch {
    return false;
  }
};

export const rememberWelcome = () => {
  try {
    localStorage.setItem(WELCOME_KEY, 'dismissed');
  } catch {
    /* storage is closed: shouldWelcome() already answers no */
  }
};

/** Downloads the page's code ahead, so it opens sooner. Resolves either way. */
let code = null;
export const warmWrapped = () => {
  code ??= Promise.all([import('../pages/Wrapped2026'), import('../components/wrapped/mesin')]).catch(() => {
    code = null;
  });
  return code;
};
