/**
 * Peta — kabar kembang api tahun baru (31 Des–1 Jan) di atas layar, dengan
 * hitung mundur menjelang tengah malam. Di luar acara tidak tampil.
 */
import { useEffect, useState } from 'react';
import { eventNow, kabarTahunBaru } from '../linimasa/tahunBaru';

export const KabarTahunBaru = ({ hidden = false }) => {
  const [text, setText] = useState(() => kabarTahunBaru(eventNow()));
  useEffect(() => {
    const id = setInterval(() => setText(kabarTahunBaru(eventNow())), 1000);
    return () => clearInterval(id);
  }, []);
  if (!text || hidden) return null;
  return (
    <div className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 z-10 w-max max-w-[62vw] sm:max-w-[70vw]">
      <p className="px-4 py-1.5 rounded-full bg-black/55 backdrop-blur-sm border border-amber-200/25 text-amber-100/90 text-xs text-center tabular-nums">
        {text}
      </p>
    </div>
  );
};
