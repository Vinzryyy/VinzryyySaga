/** Gambar anak-anak di dinding Nenek, dilihat dari dekat satu per satu. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playSfx } from '../../../lib/townSfx';
import { gambarKrayon } from './gambarKrayon';
import { GAMBAR } from './rumahNenek';

const N = GAMBAR.length;
const BULAT = 'grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff8ea] text-xl text-[#4a3022] shadow-md transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5562f]';

export default function GaleriGambar({ awal = 0, kata, onClose }) {
  const [i, setI] = useState(awal);
  const kotak = useRef(null);
  const src = useMemo(() => gambarKrayon(i, 2).toDataURL('image/jpeg', 0.9), [i]);
  const [, , w, h] = GAMBAR[i];
  useEffect(() => {
    kotak.current?.querySelector('[data-tutup]')?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape' || e.code === 'KeyE') onClose();
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        playSfx('paperSlide');
        setI((n) => (n + (e.key === 'ArrowRight' ? 1 : N - 1)) % N);
      } else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const geser = (d) => {
    playSfx('paperSlide');
    setI((i + d + N) % N);
  };
  return (
    <div ref={kotak} role="dialog" aria-modal="true" aria-label="Gambar di dinding" className="absolute inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-[#2a1c14]/55 p-3 md:gap-5" onClick={onClose}>
      <div className="flex items-center gap-3 md:gap-6" onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-label="Gambar sebelumnya" className={BULAT} onClick={() => geser(-1)}>
          <i className="ri-arrow-left-line" />
        </button>
        <img key={i} src={src} alt={`Gambar krayon Gerbang ${i + 1} dari ${N}, dengan titik kecil di bangku`} style={{ aspectRatio: `${w} / ${h}`, height: `min(60dvh, ${(58 * h) / w}vw)`, animation: 'nenekKata .3s ease-out both' }} className="nenek-kata rounded-sm border-[10px] border-[#b98352] bg-white shadow-2xl md:border-[14px]" />
        <button type="button" aria-label="Gambar berikutnya" className={BULAT} onClick={() => geser(1)}>
          <i className="ri-arrow-right-line" />
        </button>
      </div>
      <div className="flex max-w-xl items-center gap-4 rounded-2xl bg-[#fff8ea] py-3 pl-5 pr-3 text-[#4a3022] shadow-lg" onClick={(e) => e.stopPropagation()}>
        <p className="text-[16px] leading-snug md:text-lg" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>{kata}</p>
        <span className="shrink-0 text-sm tabular-nums text-[#7a5540]">{i + 1} dari {N}</span>
        <button type="button" data-tutup aria-label="Tutup gambar" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl hover:bg-[#ffe9d2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5562f]">
          <i className="ri-close-line" />
        </button>
      </div>
    </div>
  );
}
