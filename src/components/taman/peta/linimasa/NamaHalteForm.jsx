/** Kotak kecil untuk menamai halte terakhir (muter.js). Tersimpan di perangkat ini saja. */
import { useEffect, useRef, useState } from 'react';
import { NAMA_MAKS, getMuter, namaiHalte, rapikanNama, setMuter } from './muter';

const tutup = () => setMuter({ tulis: false });
export default function NamaHalteForm() {
  const [nama, setNama] = useState(() => getMuter().nama);
  const isian = useRef(null);
  useEffect(() => {
    isian.current?.focus();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      tutup();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  const rapi = rapikanNama(nama);
  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" onClick={tutup} role="dialog" aria-modal="true" aria-labelledby="halte-judul">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          namaiHalte(nama);
        }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#f3ead2] p-6 text-[#2a2420] shadow-2xl ring-1 ring-black/10"
      >
        <h2 id="halte-judul" className="text-xl font-semibold" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
          Halte terakhir
        </h2>
        <p className="mt-1 text-sm opacity-80">Bapak menyisakan papannya untuk penumpang yang belum naik. Mau dinamai apa?</p>
        <label htmlFor="halte-nama" className="mt-4 block text-sm font-semibold">
          Nama halte
        </label>
        <input
          id="halte-nama"
          ref={isian}
          value={nama}
          maxLength={NAMA_MAKS}
          autoComplete="off"
          onChange={(e) => setNama(e.target.value)}
          className="mt-1 w-full rounded-xl bg-white/80 px-3 py-2.5 text-base outline-none ring-1 ring-[#a8382c]/30 focus:ring-2 focus:ring-[#a8382c]/70"
        />
        <p className="mt-1 text-xs opacity-70">Tersimpan di perangkat ini saja. Bisa diganti kapan pun.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={tutup} className="min-h-11 rounded-full px-4 text-sm hover:bg-black/5">
            Nanti saja
          </button>
          <button type="submit" disabled={!rapi} className="min-h-11 rounded-full bg-[#a8382c] px-5 text-sm font-semibold text-white disabled:opacity-40">
            Pasang namanya
          </button>
        </div>
      </form>
    </div>
  );
}
