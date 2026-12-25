/**
 * The splash in index.html: what a visitor sees until React has painted.
 *
 * On the home page it isn't a loading screen but the beginning of the first
 * screen itself (the arch, Eli and the title), which components/home/
 * apricotHero takes over in mid-movement. Every other page shows the logo on
 * cream, once per tab. The inline script in index.html decides which, and
 * marks it on <html>: `splash-home`, and `splash-photo` once Eli's photo is in.
 */

const has = (name) => document.documentElement.classList.contains(name);

/** The home page's splash while it is up, else null. */
export const homeSplash = () => (has('splash-home') ? document.getElementById('preloader') : null);

/** Whether that splash already shows Eli's photo. */
export const splashHasPhoto = () => has('splash-photo');

/** Fades the splash out (0.3s, index.html) and takes it away. */
export const hideSplash = () => {
  const el = document.getElementById('preloader');
  if (!el) return;
  el.classList.add('is-hidden');
  try {
    sessionStorage.setItem('armeniaca-preloader-seen', '1');
  } catch {
    /* sessionStorage blocked: the logo shows again on the next visit */
  }
  setTimeout(() => el.remove(), 400);
};
