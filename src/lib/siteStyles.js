/**
 * Turns the site's stylesheet on. The build loads it as one for print
 * (splashBeforeStyles in vite.config.js), so that the splash needn't wait for
 * it. Resolves once it applies, or has failed to load; right away on the dev
 * server, where there is no such stylesheet.
 */
export const applySiteStyles = () =>
  Promise.all(
    [...document.querySelectorAll('link[rel="stylesheet"][media="print"]')].map((link) => new Promise((done) => {
      const turnOn = () => {
        link.media = 'all';
        done();
      };
      if (link.sheet) {
        turnOn();
        return;
      }
      link.addEventListener('load', turnOn, { once: true });
      link.addEventListener('error', turnOn, { once: true });
    })),
  );
