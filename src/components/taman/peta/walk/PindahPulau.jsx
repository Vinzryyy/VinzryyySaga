/**
 * Naik Kereta Kenangan dari mana saja di mode jalan: pilih tujuannya, duduk
 * di gerbong, kereta berangkat tanpa singgah, lalu turun sendiri di sana.
 * Dibuka lewat tombolnya, M, atau E di peron stasiun mana pun.
 */
import { useEffect, useRef, useState } from 'react';
import { PENJAGA_STASIUN } from '../linimasa/daftarWargaPulau';
import { punyaBuku } from '../linimasa/buku';
import { berikutnya } from '../linimasa/isiBuku';
import { STATIONS } from '../linimasa/layout';
import { TUJUAN, stasiunTerdekat } from './tujuan';
import { pill } from './hudStyle';

export default function PindahPulau({ isMobile, open, penjaga = null, bus, onOpen, onClose }) {
  const kotak = useRef(null);
  const [di, setDi] = useState(null);
  // Dibuka lewat penjaga stasiun: keretanya sedang datang, terlihat di belakang daftar.
  const [tiba, setTiba] = useState(false);
  useEffect(() => {
    if (!open || !penjaga) return undefined;
    setTiba(false);
    const id = setInterval(() => setTiba(Boolean(bus.keretaTiba?.())), 250);
    return () => clearInterval(id);
  }, [open, penjaga, bus]);

  const pilih = (id) => {
    onClose();
    bus.pergi?.(id);
  };
  const terbaru = useRef(null);
  useEffect(() => {
    terbaru.current = { pilih, onClose };
  });

  useEffect(() => {
    if (!open) return undefined;
    const s = bus.jalan;
    const kini = s && !s.ride ? stasiunTerdekat(s.x, s.z) : null;
    setDi(kini);
    const tombol = () => [...(kotak.current?.querySelectorAll('button:not(:disabled)') ?? [])];
    // Fokus ke pulau sesudah tempat sekarang: Enter langsung melanjutkan perjalanan.
    const i = Math.max(0, STATIONS.findIndex((q) => q.id === kini));
    const f = requestAnimationFrame(() => kotak.current?.querySelector(`[data-ke="${(STATIONS[i + 1] ?? STATIONS[0]).id}"]`)?.focus());
    const onKey = (e) => {
      const angka = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      const arah = { ArrowDown: 1, ArrowUp: -1 }[e.key] ?? (e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : 0);
      if (e.key === 'Escape' || e.code === 'KeyM') terbaru.current.onClose();
      else if (angka && STATIONS[angka[1] - 1]) {
        if (STATIONS[angka[1] - 1].id !== kini) terbaru.current.pilih(STATIONS[angka[1] - 1].id);
      } else if (arah) {
        const t = tombol();
        t[(t.indexOf(document.activeElement) + arah + t.length) % t.length]?.focus();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      cancelAnimationFrame(f);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open, bus]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-keyshortcuts="M"
        aria-haspopup="dialog"
        title="Naik kereta ke pulau lain (M)"
        className={`${pill} absolute z-20 flex items-center gap-2 ${isMobile ? 'top-4 left-[68px] h-11 px-4 text-sm' : 'top-6 left-[196px] h-10 px-4 text-sm'}`}
      >
        <i className="ri-train-line text-base" />
        <span>Naik kereta</span>
        {!isMobile && <span className="rounded bg-white/15 px-1.5 text-xs leading-5">M</span>}
      </button>
    );
  }

  // Pulau yang diminta Buku Perjalanan sekarang.
  const lanjut = punyaBuku() ? berikutnya() : null;
  return (
    <div
      className={`absolute inset-0 z-[60] flex items-center p-3 ${penjaga ? 'justify-end bg-black/15 md:pr-12' : 'justify-center bg-black/55 backdrop-blur-sm'}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Naik kereta"
    >
      <div
        ref={kotak}
        className={`w-full rounded-xl bg-[#1f2a33] text-[#f4efe4] shadow-2xl ring-1 ring-white/10 max-h-[94dvh] overflow-y-auto overscroll-contain ${isMobile ? `${penjaga ? 'max-w-[520px]' : 'max-w-2xl'} p-4` : penjaga ? 'max-w-md p-6' : 'max-w-lg p-6'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between pl-2">
          <div>
            <h2 className="font-header text-xl">{penjaga ? 'Mau naik kereta?' : 'Naik kereta ke mana?'}</h2>
            {penjaga && (
              <p role="status" className="mt-0.5 text-sm text-white/80">
                Penjaga stasiun: “{tiba ? 'Keretanya sudah di sini. Mau ke mana?' : PENJAGA_STASIUN.find((q) => q.stasiun === penjaga)?.kata[0] ?? 'Sebentar, keretanya kupanggil kembali.'}”
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="h-10 w-10 rounded-full text-2xl text-white/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            <i className="ri-close-line" />
          </button>
        </div>
        <ol className={isMobile ? 'grid grid-cols-2 gap-x-3' : ''}>
          {TUJUAN.map((T, i) => {
            const sini = T.id === di;
            return (
              <li key={T.id} className="relative">
                {/* Rel jalur: menyambung antar perhentian (satu kolom saja) */}
                {!isMobile && i < TUJUAN.length - 1 && <span aria-hidden="true" className="absolute left-[19px] top-1/2 h-full w-[3px] bg-white/20" />}
                <button
                  type="button"
                  data-ke={T.id}
                  disabled={sini}
                  onClick={() => pilih(T.id)}
                  className="relative flex w-full items-center gap-4 rounded-lg px-3 py-2 text-left enabled:hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70"
                >
                  <span aria-hidden="true" className="h-[17px] w-[17px] shrink-0 rounded-full border-[3px] border-[#1f2a33]" style={{ background: T.warna, boxShadow: `0 0 0 2px ${sini ? '#fff' : T.warna}` }} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-tight">{T.nama}</span>
                    <span className="block text-[13px] leading-snug text-white/70">{sini ? 'Kamu di sini' : T.isi}</span>
                    {!sini && lanjut?.id === T.id && <span className="block text-[13px] leading-snug text-[#ffd98a]">Berikutnya di bukumu</span>}
                  </span>
                  {!isMobile && <span className="text-sm tabular-nums text-white/50">{i + 1}</span>}
                </button>
              </li>
            );
          })}
        </ol>
        {!(isMobile && penjaga) && (
          <p className="mt-2 pl-2 text-[13px] text-white/60">Duduk saja, nanti turun sendiri di tujuan. Di jalan, {isMobile ? 'ketuk “Langsung sampai”' : 'tekan E'} kalau ingin langsung sampai.</p>
        )}
      </div>
    </div>
  );
}
