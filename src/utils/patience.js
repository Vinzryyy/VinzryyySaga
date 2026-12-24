/**
 * For extra data that must not hold a page back: resolves with the promise's
 * result, or with null when it fails or takes longer than `ms`.
 */
export const orNull = (promise, ms) =>
  Promise.race([promise, new Promise((done) => { setTimeout(done, ms, null); })]).catch(() => null);
