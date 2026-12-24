/**
 * Shaking the phone itself, only ever after a tap on "Kocok pakai HP".
 * iPhones ask for permission first; some phones say yes and then stay
 * silent, so a watch without any event within a second gives up.
 */

const hasSensor = () => typeof window !== 'undefined' && 'DeviceMotionEvent' in window && Boolean(window.matchMedia?.('(pointer: coarse)').matches);

/** Only on touch screens with a motion sensor, in a secure page. */
export const canShakePhone = () => hasSensor() && window.isSecureContext;

/** Must run inside the tap. */
export const askMotion = async () => {
  if (!canShakePhone()) return false;
  if (typeof DeviceMotionEvent.requestPermission !== 'function') return true;
  try {
    return (await DeviceMotionEvent.requestPermission()) === 'granted';
  } catch {
    return false;
  }
};

/** onMove(x, y, seconds) in m/s² without gravity; onSilent() when the sensor never speaks. Returns stop(). */
export const watchShake = ({ onMove, onSilent }) => {
  let last = 0;
  let heard = false;
  const slow = { x: 0, y: 0 };
  const listen = (e) => {
    const g = e.accelerationIncludingGravity;
    const a = e.acceleration;
    if (a?.x == null && g?.x == null) return;
    heard = true;
    const t = performance.now();
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0.016;
    last = t;
    if (a?.x != null) {
      onMove(a.x, a.y, dt);
      return;
    }
    // no gyroscope: take the slow part (gravity) out ourselves
    slow.x += (g.x - slow.x) * 0.08;
    slow.y += (g.y - slow.y) * 0.08;
    onMove(g.x - slow.x, g.y - slow.y, dt);
  };
  window.addEventListener('devicemotion', listen);
  const t = setTimeout(() => !heard && onSilent?.(), 1200);
  return () => {
    clearTimeout(t);
    window.removeEventListener('devicemotion', listen);
  };
};
