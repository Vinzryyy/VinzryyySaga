import { useState, useEffect } from "react";

export const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);

    const handler = (event) => setMatches(event.matches);
    mediaQuery.addEventListener("change", handler);

    return () => {
      mediaQuery.removeEventListener("change", handler);
    };
  }, [query]);

  return matches;
};

/**
 * useIsMobile — phone+phablet detection untuk 3D perf tier decisions.
 * Threshold 767px = Tailwind md breakpoint. Beda dari layout breakpoints
 * (640px / sm) — useIsMobile lebih lebar karena intent-nya "device class
 * yang gak boleh dapet full quality 3D".
 */
export const useIsMobile = () => useMediaQuery("(max-width: 767px)");

/**
 * useIsTouchDevice — alat yang dimainkan dengan jari: HP (tegak maupun
 * rebah) dan tablet. HP rebah lebarnya > 767 px, jadi useIsMobile saja
 * menganggapnya komputer dan pemain tidak mendapat joystick. Laptop
 * berlayar sentuh tidak ikut: penunjuk utamanya tetap mouse.
 */
export const useIsTouchDevice = () => useMediaQuery("(max-width: 767px), (hover: none) and (pointer: coarse)");
