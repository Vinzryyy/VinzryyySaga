import { useEffect, useRef } from 'react';

const BISA_FOKUS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, audio[controls], video[controls], [tabindex]:not([tabindex="-1"])';

const daftar = (el) =>
  [...el.querySelectorAll(BISA_FOKUS)].filter(
    (n) => n.tabIndex >= 0 && !n.closest('[inert]') && (n.checkVisibility?.({ visibilityProperty: true }) ?? true) && !(n.type === 'radio' && !n.checked && el.querySelector(`input[type="radio"][name="${n.name}"]:checked`)),
  );

/**
 * Keyboard focus for a modal sheet: goes to its first control when it opens,
 * stays inside while it is open, and returns to the control that opened it.
 * `isi` names what the sheet shows (null = closed).
 */
export const useKunciFokus = (ref, isi) => {
  const buka = Boolean(isi);
  const asal = useRef(null);

  useEffect(() => {
    if (!buka) return undefined;
    asal.current = document.activeElement;
    const pertama = () => ref.current && daftar(ref.current)[0]?.focus();
    const onKey = (e) => {
      if (e.key !== 'Tab' || !ref.current) return;
      const semua = daftar(ref.current);
      if (!semua.length) return;
      const di = document.activeElement;
      const luar = !ref.current.contains(di);
      if (e.shiftKey ? luar || di === semua[0] : luar || di === semua.at(-1)) {
        e.preventDefault();
        (e.shiftKey ? semua.at(-1) : semua[0]).focus();
      }
    };
    // Leaving an embedded player by keyboard gives no Tab event here.
    const onFocus = (e) => ref.current && !ref.current.contains(e.target) && !e.target.closest?.('[aria-modal="true"]') && pertama();
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
      if (asal.current?.isConnected) asal.current.focus({ preventScroll: true });
    };
  }, [buka, ref]);

  // Opened, or showing something else now: the focused control may be gone.
  useEffect(() => {
    if (isi && ref.current && !ref.current.contains(document.activeElement)) daftar(ref.current)[0]?.focus();
  }, [isi, ref]);
};
