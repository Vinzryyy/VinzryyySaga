/**
 * What Vercel Web Analytics may see of a page view (no cookies, no names).
 * The admin pages are not counted, and everything after ? or # is dropped:
 * it can hold a Foto Bareng room code or what a visitor picked.
 */
export const cleanPageView = (event) => {
  const url = new URL(event.url);
  if (/^\/admin(\/|$)/.test(url.pathname)) return null;
  return { ...event, url: url.origin + url.pathname };
};

/**
 * Loads Vercel's own script, as @vercel/analytics does. That package isn't
 * used because its optional Remix peer breaks `npm install` here. The script
 * follows route changes by itself, and exists only while Web Analytics is
 * switched on in the Vercel project.
 */
export const startVisitorStats = () => {
  window.va ||= (...params) => (window.vaq ||= []).push(params);
  window.va('beforeSend', cleanPageView);
  const script = document.createElement('script');
  script.src = '/_vercel/insights/script.js';
  script.defer = true;
  document.head.appendChild(script);
};
