/**
 * The time Malam Lentera runs on: Date.now(), refreshed exactly when
 * something changes on its own (the start, the anniversary night, the end)
 * instead of on a ticking interval, and again whenever the tab comes back
 * (timers sleep with it). A page left open across midnight on the 17th
 * lights up without a reload.
 *
 * Dev only, for checking each state without waiting for the date:
 *   ?lentera=sebelum | berjalan | malam | usai   previews a phase
 *   &lenteraCount=28640                          previews a lantern total
 *                                                (local dev has no Firebase)
 */

import { useEffect, useState } from 'react';
import { LENTERA, nextLenteraChange } from '../lib/malamLentera';

const DAY = 86_400_000;
const PREVIEW_AT = {
  sebelum: LENTERA.startsAt - DAY,
  berjalan: LENTERA.startsAt + 2 * DAY,
  malam: LENTERA.lightsUpAt + 3_600_000,
  usai: LENTERA.endsAt + DAY,
};
// setTimeout holds at most 2^31 - 1 ms (~24.8 days); a later change is re-checked then.
const MAX_TIMEOUT = 2_147_000_000;

const devParam = (name) => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
};

/** Dev preview of the lantern total (?lenteraCount=…), else null. */
export const lenteraPreviewCount = () => {
  const raw = devParam('lenteraCount');
  return raw && /^\d{1,9}$/.test(raw) ? Number(raw) : null;
};

export function useLenteraClock() {
  const [preview] = useState(() => {
    const key = devParam('lentera');
    return key && Object.hasOwn(PREVIEW_AT, key) ? PREVIEW_AT[key] : null;
  });
  const [now, setNow] = useState(() => preview ?? Date.now());

  useEffect(() => {
    if (preview != null) return undefined;
    let timer;
    const look = () => {
      clearTimeout(timer);
      const t = Date.now();
      setNow(t);
      const next = nextLenteraChange(t);
      if (next != null) timer = setTimeout(look, Math.min(next - t + 250, MAX_TIMEOUT));
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') look();
    };
    look();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [preview]);

  return now;
}
