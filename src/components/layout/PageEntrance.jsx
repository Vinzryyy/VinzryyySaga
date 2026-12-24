/**
 * PageEntrance — consistent fade-up entrance for every page.
 *
 * Wraps the current route's element and plays a single CSS animation
 * on mount (no JS, no GSAP). Works in tandem with PageBlossomTransition:
 * the blossom curtain hides the swap; PageEntrance reveals the new page
 * with a gentle 400ms fade-up after it mounts.
 *
 * Uses `key={pathname}` from the parent to remount on navigation,
 * retriggering the animation.
 *
 * The home page goes without: its first screen has an entrance of its own
 * (components/home/apricotHero), already under way in the splash.
 */

import { useLocation } from 'react-router-dom';

const PageEntrance = ({ children }) => {
  const { pathname } = useLocation();

  return (
    <div
      key={pathname}
      className={pathname === '/' ? undefined : 'animate-page-entrance'}
    >
      {children}
    </div>
  );
};

export default PageEntrance;
