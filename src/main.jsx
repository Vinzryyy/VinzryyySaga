import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { installMotionPref } from "./lib/motionPref";
import { applySiteStyles } from "./lib/siteStyles";
import { hideSplash, homeSplash } from "./lib/splash";
import { startVisitorStats } from "./lib/visitorStats";
// Self-hosted fonts via @fontsource. Variable variants give us the full
// weight + axis range from a single woff2 each — smaller total bytes
// than loading 5+ static weights of Poppins/Playfair did, plus richer
// expressive control (Fraunces SOFT axis, opsz; Jakarta Sans weight).
//   Fraunces             — display serif for headlines
//   Plus Jakarta Sans    — body sans (Indonesian-designed, optimized
//                          for Bahasa diacritics + ng/ny ligatures)
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "./index.css";
import "./remixicon.css";

// Visitor's own "Jeda animasi" choice must be in place before any
// component asks matchMedia about reduced motion.
installMotionPref();
if (import.meta.env.PROD) startVisitorStats();

// Fades the splash out (index.html) once React has painted. The home page's own
// splash is the start of its first screen, so ApricotHero hides that one when
// it has taken over; the timer here is only for when it never does. The logo on
// the other pages stays at least LOGO_MIN_MS, so it isn't a flash.
// performance.now() counts from the start of the navigation, so the time the
// visitor has already been looking at it is included.
const LOGO_MIN_MS = 800;
const TAKEOVER_MAX_MS = 6000;
const scheduleHide = () => {
  setTimeout(hideSplash, homeSplash() ? TAKEOVER_MAX_MS : Math.max(0, LOGO_MIN_MS - performance.now()));
};

applySiteStyles().then(() => {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
  requestAnimationFrame(() => requestAnimationFrame(scheduleHide));
});
