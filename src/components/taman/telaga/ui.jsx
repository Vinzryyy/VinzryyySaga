/**
 * UI DOM Telaga Harapan: layar muat, kartu pembuka, header, petunjuk
 * bawah, dan kartu harapan. Teks dan gaya dipertahankan dari versi
 * lama; petunjuk disesuaikan dengan kamera setinggi mata.
 */
import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from '../r3/utils';

export const SceneFallback = () => (
  <div className="absolute inset-0 grid place-items-center bg-[#2a1f18] text-white/50 text-sm">
    Memuat telaga harapan...
  </div>
);

// Kartu pembuka kunjungan pertama, selaras dengan jalan masuk ke dermaga.
// R3 dibingkai sebagai kenangan (masa lalu kebaikan), bukan masa kini.
export const TelagaIntroTitle = ({ visible }) => (
  <div
    className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center transition-opacity duration-[1800ms] ease-out ${
      visible ? 'opacity-100' : 'opacity-0'
    }`}
  >
    <div className="text-center max-w-md mx-6 px-8 py-9 -translate-y-12 rounded-md border border-white/10 bg-[#1d140d]/70 backdrop-blur-md shadow-2xl">
      <div className="text-white/55 text-[10px] uppercase tracking-[0.3em] mb-4">R3 · Kenangan</div>
      <h1
        className="text-white text-3xl md:text-4xl mb-4 leading-[1.1]"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
          letterSpacing: '0.01em',
          textShadow: '0 0 32px rgba(244,168,192,0.18)',
        }}
      >
        Telaga Harapan
      </h1>
      <div className="mx-auto mb-4 w-10 h-px bg-white/25" />
      <p
        className="text-white/65 text-[12px] md:text-[13px] leading-relaxed"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
          letterSpacing: '0.02em',
        }}
      >
        Sebelum padang kering, di sini ada air.
        <br />
        Setiap teratai adalah harapan yang pernah hidup.
      </p>
    </div>
  </div>
);

export const TelagaHeader = () => (
  <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 pt-20 md:px-6 md:pt-24 pb-4 md:pb-5">
    <div className="pointer-events-auto">
      <Link
        to="/armeniacaTown/peta"
        className="inline-block rounded-full bg-[#1d140d]/35 backdrop-blur-[3px] px-3 py-1.5 text-white/75 hover:text-white hover:bg-[#1d140d]/50 text-[10px] md:text-xs tracking-[0.15em] md:tracking-[0.2em] uppercase transition"
      >
        <span className="md:hidden">← Peta</span>
        <span className="hidden md:inline">← Peta Kota</span>
      </Link>
    </div>
    <div className="text-center [text-shadow:0_1px_8px_rgba(30,18,8,0.75)]">
      <div className="text-white/55 text-[10px] md:text-[10px] uppercase tracking-[0.35em] md:tracking-[0.3em] mb-0.5">Kenangan</div>
      <div
        className="text-white/90 text-[13px] md:text-sm tracking-wide"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
        }}
      >
        Telaga Harapan
      </div>
    </div>
    <div className="pointer-events-auto">
      <Link
        to="/wishes"
        className="inline-block rounded-full bg-[#1d140d]/35 backdrop-blur-[3px] px-3 py-1.5 text-white/75 hover:text-white hover:bg-[#1d140d]/50 text-[10px] md:text-xs tracking-[0.15em] md:tracking-[0.2em] uppercase transition"
      >
        <span className="md:hidden">Wish →</span>
        <span className="hidden md:inline">Tinggalkan wish →</span>
      </Link>
    </div>
  </div>
);

export const TelagaFooter = ({ hoveredPadId, totalPads, isMobile }) => {
  let hint;
  if (hoveredPadId) hint = 'Klik teratai untuk baca harapan';
  else if (isMobile) hint = `Ketuk teratai untuk baca harapan · ${totalPads} harapan di telaga`;
  else hint = `${totalPads} teratai harapan di telaga · seret untuk melihat · WASD untuk berjalan`;
  return (
    <div
      className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-white/55 text-[10px] uppercase tracking-[0.2em] text-center px-4 [text-shadow:0_1px_6px_rgba(30,18,8,0.8)]"
      style={{ bottom: isMobile ? 'max(5.25rem, calc(env(safe-area-inset-bottom, 0px) + 4.5rem))' : '4.5rem' }}
    >
      {hint}
    </div>
  );
};

export const WishOverlay = ({ pad, onClose }) => {
  useEffect(() => {
    if (!pad) return undefined;
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = orig;
      window.removeEventListener('keydown', onKey);
    };
  }, [pad, onClose]);

  if (!pad) return null;
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-md"
      onClick={onClose}
      style={{ animation: 'fadeIn 300ms ease-out' }}
    >
      <div className="bg-[#1f1712]/95 border border-white/15 rounded-2xl px-8 py-10 max-w-lg mx-6" onClick={(e) => e.stopPropagation()}>
        <div className="text-pink-200/70 text-3xl leading-none mb-2">“</div>
        <p
          className="text-white text-lg md:text-xl leading-relaxed mb-7"
          style={{
            fontFamily: '"Fraunces Variable", serif',
            fontStyle: 'italic',
          }}
        >
          {pad.message}
        </p>
        <div className="flex items-end justify-between mb-7">
          <div>
            <div className="text-white/85 text-base font-medium">{pad.name}</div>
            {pad.handle && <div className="text-white/45 text-xs mt-0.5">{pad.handle}</div>}
          </div>
          {pad.date && <div className="text-white/40 text-[10px] uppercase tracking-[0.2em]">{formatDate(pad.date)}</div>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full px-5 py-2.5 rounded-full border border-white/30 text-white/85 text-sm hover:bg-white/10 transition"
        >
          Kembali ke telaga
        </button>
      </div>
    </div>
  );
};
