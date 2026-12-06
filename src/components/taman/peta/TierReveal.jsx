/**
 * Peta — Kemunculan bertahap per tingkat pemulihan (TierReveal, StaggeredItem).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';

// TierReveal — wrapper animate scale 0→1 + Y emerge from below ground
// saat unlocked CROSSED during user session. Back-easing slight
// overshoot then settle. Default 1.6s duration.
//
// IMPORTANT: animation HANYA play untuk runtime crossings, BUKAN saat
// page-load. Kalau unlocked=true di first mount (user reload past
// threshold), snap langsung scale 1 + y 0 — gak ada zoom-out competing
// sama FlyInCamera. Capture initial unlock state via useRef sekali,
// stays untuk lifetime component.
// StaggeredItem — single-child wrapper handling scale grow + Y emerge
// dengan optional delay. Dipake di-internal sama TierReveal untuk
// stagger per child.
const StaggeredItem = ({
  delay = 0,
  duration = 1.6,
  emergeY = 0.3,
  skipAnimation = false,
  children,
}) => {
  const groupRef = useRef();
  const startRef = useRef(null);
  useFrame((state) => {
    if (!groupRef.current) return;
    if (skipAnimation) {
      groupRef.current.scale.setScalar(1);
      groupRef.current.position.y = 0;
      return;
    }
    if (startRef.current === null) {
      startRef.current = state.clock.elapsedTime;
    }
    const elapsed = state.clock.elapsedTime - startRef.current;
    if (elapsed < delay) {
      // Pre-delay: stay hidden di scale 0.001 + below ground
      groupRef.current.scale.setScalar(0.001);
      groupRef.current.position.y = -emergeY;
      return;
    }
    const t = Math.min(1, (elapsed - delay) / duration);
    const s = 1.4;
    const eased = 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
    groupRef.current.scale.setScalar(Math.max(0.001, eased));
    const yEased = 1 - Math.pow(1 - t, 3);
    groupRef.current.position.y = -emergeY * (1 - yEased);
  });
  return (
    <group
      ref={groupRef}
      scale={skipAnimation ? [1, 1, 1] : [0.001, 0.001, 0.001]}
      position={[0, skipAnimation ? 0 : -emergeY, 0]}
    >
      {children}
    </group>
  );
};

// TierReveal — wrapper untuk milestone reveals. Animate scale 0→1 + Y
// emerge from below ground saat unlocked. Children dapet stagger delay
// (0.1s default antara tiap child) — group reveal kerasa organik
// satu-per-satu, bukan semua bareng.
//
// Skip animation kalau initially unlocked (page reload past threshold)
// — capture via useState [initialUnlocked].
export const TierReveal = ({
  unlocked,
  duration = 1.6,
  emergeY = 0.3,
  stagger = 0.1,
  children,
}) => {
  const [initialUnlocked] = useState(unlocked);
  if (!unlocked) return null;
  return (
    <>
      {React.Children.map(children, (child, i) => (
        <StaggeredItem
          key={`stagger-${i}`}
          delay={initialUnlocked ? 0 : i * stagger}
          duration={duration}
          emergeY={emergeY}
          skipAnimation={initialUnlocked}
        >
          {child}
        </StaggeredItem>
      ))}
    </>
  );
};
