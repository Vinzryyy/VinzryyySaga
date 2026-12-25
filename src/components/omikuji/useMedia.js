import { useEffect, useState } from 'react';

/** Does this media query match now? Follows it when the window changes. */
export const useMedia = (query) => {
  const [yes, setYes] = useState(() => Boolean(window.matchMedia?.(query).matches));
  useEffect(() => {
    const m = window.matchMedia?.(query);
    const change = () => setYes(m.matches);
    m?.addEventListener?.('change', change);
    return () => m?.removeEventListener?.('change', change);
  }, [query]);
  return yes;
};
