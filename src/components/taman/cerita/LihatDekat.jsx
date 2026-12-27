/** Satu benda dilihat dari dekat: gambarnya besar, kalimatnya di bawah. */
import React, { useEffect, useMemo, useRef } from 'react';

export default function LihatDekat({ buat, alt, kata, bulat = false, onClose }) {
  const kotak = useRef(null);
  const src = useMemo(() => buat().toDataURL('image/png'), [buat]);
  useEffect(() => {
    kotak.current?.querySelector('button')?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (!['Escape', 'Enter', ' '].includes(e.key) && e.code !== 'KeyE') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return (
    <div ref={kotak} role="dialog" aria-modal="true" aria-label={alt} className="absolute inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-[#2a1c14]/55 p-3 md:gap-5" onClick={onClose}>
      <img src={src} alt={alt} style={{ maxHeight: bulat ? '46dvh' : '60dvh', maxWidth: '88vw', rotate: bulat ? '0deg' : '-1.2deg', animation: 'nenekKata .3s ease-out both' }} className={`nenek-kata shadow-2xl ${bulat ? 'rounded-full' : 'rounded-sm'}`} />
      <div className="flex max-w-xl items-center gap-4 rounded-2xl bg-[#fff8ea] py-3 pl-5 pr-3 text-[#4a3022] shadow-lg" onClick={(e) => e.stopPropagation()}>
        <p className="text-[16px] leading-snug md:text-lg" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>{kata}</p>
        <button type="button" aria-label="Tutup" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl hover:bg-[#ffe9d2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5562f]">
          <i className="ri-close-line" />
        </button>
      </div>
    </div>
  );
}
