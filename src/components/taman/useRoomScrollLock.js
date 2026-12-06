/**
 * Ruang imersif (kanvas setinggi layar) tidak boleh ikut tergulir ke
 * footer situs saat pengunjung memutar roda untuk zoom atau menekan
 * spasi/PageDown. Lenis (smooth scroll situs) tidak peduli preventDefault,
 * jadi akar ruang diberi atribut data-lenis-prevent, lalu gulir bawaan
 * peramban dicegah di sini. Panel yang memang bisa digulir (overflow
 * auto/scroll yang isinya lebih panjang) tetap bisa digulir.
 */
import { useEffect } from 'react';

const SCROLL_KEYS = new Set([' ', 'PageDown', 'PageUp', 'End', 'Home']);
const INTERACTIVE = 'button, a, input, textarea, select, [contenteditable="true"], [role="button"]';

function scrollableBetween(el, root) {
  for (let n = el; n && n !== root && n.nodeType === 1; n = n.parentElement) {
    const oy = getComputedStyle(n).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) return true;
  }
  return false;
}

export default function useRoomScrollLock(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    root.setAttribute('data-lenis-prevent', '');
    // Ruang selalu dibuka dari atas: muat ulang tidak memulihkan posisi
    // gulir lama (yang menyisakan secuil footer di bawah layar).
    const prevRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    const toTop = () => {
      const lenis = window.__armeLenis;
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
    };
    toTop();
    const late = setTimeout(toTop, 400);
    const onWheel = (e) => {
      if (!scrollableBetween(e.target, root)) e.preventDefault();
    };
    const onKey = (e) => {
      if (!SCROLL_KEYS.has(e.key) || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      const onPage = t === document.body || t === document.documentElement || root.contains(t);
      // Spasi pada tombol dan isian tetap bekerja seperti biasa.
      if (!onPage || t.closest?.(INTERACTIVE)) return;
      e.preventDefault();
    };
    root.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(late);
      history.scrollRestoration = prevRestoration;
      root.removeAttribute('data-lenis-prevent');
      root.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [rootRef]);
}
