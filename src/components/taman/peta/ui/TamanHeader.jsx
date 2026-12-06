/**
 * Peta — Judul halaman Peta.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { Link } from 'react-router-dom';

export const TamanHeader = ({ modalOpen = false }) => {
  if (modalOpen) return null;
  return (
  <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 pt-20 md:px-6 md:pt-24 pb-4 md:pb-5">
    <div className="pointer-events-auto">
      <Link
        to="/"
        className="inline-flex items-center min-h-[44px] px-2 -mx-2 text-white/50 hover:text-white/85 text-[11px] md:text-xs tracking-[0.15em] md:tracking-[0.2em] uppercase transition"
      >
        ← Keluar
      </Link>
    </div>
    <div className="text-center">
      <div className="text-white/45 text-[10px] md:text-[10px] uppercase tracking-[0.25em] md:tracking-[0.3em] mb-0.5">
        ArmeniacaTown
      </div>
      <div
        className="text-white/85 text-[13px] md:text-sm tracking-wide"
        style={{
          fontFamily: '"Fraunces Variable", serif',
          fontStyle: 'italic',
        }}
      >
        Peta Kota
      </div>
    </div>
    <div className="pointer-events-auto">
      <Link
        to="/armeniacaTown"
        className="inline-flex items-center min-h-[44px] px-2 -mx-2 text-white/50 hover:text-white/85 text-[11px] md:text-xs tracking-[0.15em] md:tracking-[0.2em] uppercase transition"
      >
        <span className="md:hidden">Gerbang →</span>
        <span className="hidden md:inline">Ulangi gerbang →</span>
      </Link>
    </div>
  </div>
  );
};
