/** Hitungan kelopak di pojok ruangan. Ditekan: koleksi ruang ini, dengan petunjuk untuk yang belum ketemu. */
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import BungaKelopak from './BungaKelopak';
import { RUANG_KELOPAK, getKelopak, jumlahKelopak, subscribeKelopak, totalKelopak } from './kelopakRuang';

const SERIF = '"Fraunces Variable", Georgia, serif';

function Koleksi({ ruang, s, onTutup }) {
  const R = RUANG_KELOPAK[ruang];
  const n = jumlahKelopak(ruang, s);
  const tutup = useRef(null);
  useEffect(() => {
    const asal = document.activeElement;
    tutup.current?.focus();
    const onKey = (e) => {
      if (e.code === 'Escape' || e.code === 'KeyK') onTutup();
      // Selama koleksi terbuka, tombol tidak menggerakkan ruangan di belakangnya.
      if (e.code !== 'Tab' && e.code !== 'Enter' && e.code !== 'Space') e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      asal?.focus?.();
    };
  }, [onTutup]);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="judul-koleksi" className="pointer-events-auto fixed inset-0 z-[2147483640] grid place-items-center overflow-y-auto bg-black/60 px-4 pb-6 pt-24 text-left" onClick={onTutup}>
      <div className="w-full max-w-md rounded-2xl bg-[#fbf1de] p-5 text-[#3b2418] shadow-2xl md:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-4">
          <BungaKelopak ruang={ruang} ada={s} garis="#7a5138" className="h-24 w-24 shrink-0" />
          <div>
            <h2 id="judul-koleksi" className="text-2xl leading-tight" style={{ fontFamily: SERIF }}>{R.bunga}</h2>
            <p className="mt-1 text-sm">{n === R.isi.length ? R.penutup : `${n} dari ${R.isi.length} kelopak ketemu. ${R.ajakan ?? 'Sentuh benda di ruangan untuk mencari sisanya.'}`}</p>
          </div>
        </div>
        <ul className="mt-4 space-y-3 text-sm leading-snug">
          {R.isi.map((k) => {
            const ada = s.has(`${ruang}:${k.id}`);
            return (
              <li key={k.id} className="flex gap-3">
                <span aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 border-[#7a5138]" style={{ background: ada ? R.warna : 'transparent' }} />
                <span>
                  <b className="block">{ada ? k.nama : 'Belum ketemu'}</b>
                  {ada ? k.kata : k.petunjuk}
                </span>
              </li>
            );
          })}
        </ul>
        <button ref={tutup} type="button" onClick={onTutup} className="mt-5 w-full rounded-full bg-[#3b2418] py-3 text-sm text-[#fbf1de] transition active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b2418] focus-visible:ring-offset-2">
          {n === R.isi.length ? 'Tutup' : 'Lanjut mencari'}
        </button>
      </div>
    </div>
  );
}

export default function HitungKelopak({ ruang, tampil }) {
  const s = useSyncExternalStore(subscribeKelopak, getKelopak);
  const [buka, setBuka] = useState(false);
  const tutup = useCallback(() => setBuka(false), []);
  // K: di peta, kursor sedang terkunci sehingga tombolnya tidak bisa diklik.
  useEffect(() => {
    if (!tampil) return undefined;
    const onKey = (e) => {
      if (e.code !== 'KeyK' || e.repeat || e.metaKey || e.ctrlKey || e.target.closest?.('input,textarea,[contenteditable]')) return;
      document.exitPointerLock?.();
      setBuka((b) => !b);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tampil]);
  const n = jumlahKelopak(ruang, s);
  const total = totalKelopak(ruang);
  return (
    <>
      <style>{'@keyframes kelopakDapat{35%{transform:scale(1.45) rotate(14deg)}}@media (prefers-reduced-motion:reduce){.kelopak-dapat{animation:none!important}}'}</style>
      <button
        type="button"
        onClick={() => setBuka(true)}
        disabled={!tampil}
        aria-label={`Koleksi kelopak, ${n} dari ${total}. Buka petunjuk`}
        aria-keyshortcuts="K"
        title="Koleksi kelopak (K)"
        className={`mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-black/40 pl-2 pr-4 text-sm text-white tabular-nums transition hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${tampil ? 'pointer-events-auto opacity-100' : 'opacity-0'}`}
      >
        <span key={n} className="kelopak-dapat" style={{ animation: n ? 'kelopakDapat 600ms ease-out' : undefined }}>
          <BungaKelopak ruang={ruang} ada={s} className="h-8 w-8" />
        </span>
        {n} dari {total}
      </button>
      {/* Di luar tumpukan halaman, supaya tidak tertutup tombol ruangan; ikut layar penuh bila sedang aktif. */}
      {buka && tampil && createPortal(<Koleksi ruang={ruang} s={s} onTutup={tutup} />, document.fullscreenElement ?? document.body)}
    </>
  );
}
