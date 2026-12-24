/**
 * Ajakan kecil setelah kartu tersimpan: Eli di meja Omikuji Lembayung memakai
 * baju yang dipilih di lemari ini (components/omikuji/eliLook.js). Hanya
 * muncul kalau kertas hari ini belum diambil, dan datanya baru dimuat di sini.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gayaPilihan } from '../../lib/lemari';
import { btnGhost } from '../minigames/shared';

/** sama: kartunya memang baju pilihan pengunjung, bukan baju dari hari yang sedang dilihat. */
const AjakOmikuji = ({ sama = true }) => {
  const [buka, setBuka] = useState(false);
  const kotak = useRef(null);
  useEffect(() => {
    let hidup = true;
    import('../../lib/omikuji')
      .then(({ todayState }) => {
        const hariIni = todayState();
        if (hidup) setBuka(hariIni.live && !hariIni.opened);
      })
      .catch(() => {}); // tanpa data omikuji, ajakannya tidak muncul
    return () => {
      hidup = false;
    };
  }, []);
  useEffect(() => {
    if (buka) kotak.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [buka]);
  if (!buka) return null;
  return (
    <div ref={kotak} role="status" className="mt-4 flex scroll-mb-8 flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-[color:var(--retro-burgundy)]/[0.07] px-4 py-3.5 text-sm leading-snug text-[color:var(--retro-text-primary)]">
      <p className="min-w-[180px] flex-1 text-balance">{sama && gayaPilihan() ? 'Eli di meja Omikuji sekarang memakai baju ini juga.' : 'Eli juga berdiri di meja Omikuji.'}</p>
      <Link to="/mini-games/omikuji" className={`${btnGhost} inline-flex items-center gap-1.5 bg-white/70`}>
        <i className="ri-sticky-note-line text-base text-[color:var(--retro-burgundy)]" aria-hidden="true" /> Ambil kertas hari ini
      </Link>
    </div>
  );
};

export default AjakOmikuji;
