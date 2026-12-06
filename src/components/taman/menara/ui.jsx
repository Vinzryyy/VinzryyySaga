/**
 * UI DOM Menara Jam (revamp, keadaan pulih): layar muat, kartu pembuka,
 * header, petunjuk bawah, dan kartu dial (hitung mundur & kalender Eli).
 * Kartu Almanak dan jam WIB dipakai ulang dari r4/Overlays.jsx.
 */
import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ELI_TIMELINE } from '../../../data/eliProfile';
import { SITE_CONFIG } from '../../../config/siteConfig';
import { BellToggle } from '../r4/Overlays';
import { daysFromWibToday, formatShortIdDate, useSeitansaiCountdown, wibTodayIso, wibTodayLong } from '../r4/utils';

export const MENARA_INTRO_STORAGE_KEY = 'taman-r4-intro-seen';
const SERIF = '"Fraunces Variable", serif';

export const SceneFallback = () => (
  <div className="absolute inset-0 grid place-items-center bg-[#2a1c1c] text-white/50 text-sm">Memuat menara jam...</div>
);

// Kartu pembuka kunjungan pertama, selama berjalan dari luar torii.
export const MenaraIntroTitle = ({ visible }) => (
  <div
    className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center transition-opacity duration-[1800ms] ease-out ${
      visible ? 'opacity-100' : 'opacity-0'
    }`}
  >
    <div className="text-center max-w-md mx-6 px-8 py-9 -translate-y-12 rounded-md border border-white/10 bg-[#1f1416]/70 backdrop-blur-md shadow-2xl">
      <div className="text-white/55 text-[10px] uppercase tracking-[0.3em] mb-4">R4 · Waktu</div>
      <h1
        className="text-white text-3xl md:text-4xl mb-4 leading-[1.1]"
        style={{ fontFamily: SERIF, fontStyle: 'italic', letterSpacing: '0.01em', textShadow: '0 0 32px rgba(255,190,120,0.2)' }}
      >
        Menara Jam
      </h1>
      <div className="mx-auto mb-4 w-10 h-px bg-white/25" />
      <p className="text-white/65 text-[12px] md:text-[13px] leading-relaxed" style={{ fontFamily: SERIF, fontStyle: 'italic', letterSpacing: '0.02em' }}>
        Waktu berjalan sama untuk semua orang.
        <br />
        Di menara ini, ia dihitung untuk Eli.
      </p>
    </div>
  </div>
);

const pill =
  'inline-block rounded-full bg-[#1f1416]/35 backdrop-blur-[3px] px-3 py-1.5 text-white/75 hover:text-white hover:bg-[#1f1416]/50 text-[10px] md:text-xs tracking-[0.15em] md:tracking-[0.2em] uppercase transition';

export const MenaraHeader = () => (
  <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 pt-20 md:px-6 md:pt-24 pb-4 md:pb-5">
    <div className="pointer-events-auto">
      <Link to="/armeniacaTown/peta" className={pill}>
        <span className="md:hidden">← Peta</span>
        <span className="hidden md:inline">← Peta Kota</span>
      </Link>
    </div>
    <div className="text-center [text-shadow:0_1px_8px_rgba(30,14,10,0.75)]">
      <div className="text-white/55 text-[10px] uppercase tracking-[0.35em] md:tracking-[0.3em] mb-0.5">Waktu</div>
      <div className="text-white/90 text-[13px] md:text-sm tracking-wide" style={{ fontFamily: SERIF, fontStyle: 'italic' }}>
        Menara Jam
      </div>
    </div>
    {/* Bel tiap jam (dimatikan secara bawaan, diingat di perangkat). */}
    <BellToggle />
  </div>
);

export const MenaraFooter = ({ hovered, isMobile }) => {
  let hint;
  if (hovered === 'bell') hint = 'Klik untuk membunyikan lonceng';
  else if (hovered) hint = 'Klik untuk melihat waktu Eli';
  else if (isMobile) hint = 'Ketuk dial depan atau lonceng';
  else hint = 'Dua dial depan menunjuk waktu Eli · seret untuk melihat · WASD untuk berjalan';
  return (
    <div
      className="pointer-events-none absolute left-1/2 -translate-x-1/2 w-max max-w-[92vw] text-white/60 text-[10px] uppercase tracking-[0.2em] text-center px-4 [text-shadow:0_1px_6px_rgba(30,14,10,0.85)]"
      // Ponsel: di atas tombol Jalan-jalan dan Arme supaya tidak bertabrakan.
      style={{ bottom: isMobile ? 'max(8.25rem, calc(env(safe-area-inset-bottom, 0px) + 7.5rem))' : '4.5rem' }}
    >
      {hint}
    </div>
  );
};

// ------------------------------------------------------------ kartu dial
const BIRTH_ISO = (SITE_CONFIG?.eli?.birthdateIso || '2000-06-15T00:00:00+07:00').substring(0, 10);

/** Tanggal penting Eli berikutnya (berulang tiap tahun), terdekat dulu. */
function useUpcomingDates(limit = 4) {
  const todayIso = wibTodayIso();
  return useMemo(() => {
    const year = parseInt(todayIso.substring(0, 4), 10);
    const items = [{ date: BIRTH_ISO, title: 'Ulang tahun Eli', birthday: true }];
    for (const e of ELI_TIMELINE) if (e.date && e.date.length >= 10) items.push({ date: e.date.substring(0, 10), title: e.title });
    const out = [];
    for (const it of items) {
      const mmdd = it.date.substring(5, 10);
      if (mmdd === '02-29') continue;
      let next = `${year}-${mmdd}`;
      let days = daysFromWibToday(next);
      if (days === null) continue;
      if (days < 0) {
        next = `${year + 1}-${mmdd}`;
        days = daysFromWibToday(next);
      }
      const years = parseInt(next.substring(0, 4), 10) - parseInt(it.date.substring(0, 4), 10);
      out.push({ ...it, next, days, years });
    }
    out.sort((a, b) => a.days - b.days);
    return out.slice(0, limit);
  }, [todayIso, limit]);
}

function CountdownBody() {
  const c = useSeitansaiCountdown();
  return (
    <>
      <div className="text-amber-200/75 text-[10px] uppercase tracking-[0.3em] mb-4">Dial kiri · Hitung mundur</div>
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-amber-50 text-5xl md:text-6xl font-medium tabular-nums">{c.daysUntil === 0 ? 'Hari ini' : c.daysUntil}</span>
        {c.daysUntil > 0 && <span className="text-white/60 text-sm italic">hari lagi</span>}
      </div>
      <div className="text-white/90 text-lg md:text-xl italic leading-snug mb-1">{c.title}</div>
      <div className="text-white/45 text-xs mb-6">{formatShortIdDate(c.targetIso)}</div>
      <p className="text-white/60 text-[13px] leading-relaxed">
        {c.daysUntil === 0
          ? c.isOverride
            ? 'Hari ini jarumnya menyentuh bintang di puncak: Eli tampil hari ini. Besok dial kembali menghitung mundur.'
            : 'Hari ini jarumnya menyentuh bintang di puncak. Selamat ulang tahun, Eli.'
          : `Bagian amber di dial adalah sisa jalan menuju hari itu. Jarumnya maju sedikit setiap hari, sampai menyentuh bintang di puncak.${
              c.isOverride
                ? ' Untuk sekarang dial ini menghitung mundur ke penampilan Eli berikutnya.'
                : ' Kalau Eli tampil dalam dua minggu ke depan, dial ini menghitung mundur ke penampilan itu.'
            }`}
      </p>
    </>
  );
}

function CalendarBody() {
  const upcoming = useUpcomingDates(4);
  return (
    <>
      <div className="text-amber-200/75 text-[10px] uppercase tracking-[0.3em] mb-4">Dial kanan · Kalender Eli</div>
      <div className="text-white/90 text-lg md:text-xl italic leading-snug mb-1 first-letter:uppercase">{wibTodayLong()}</div>
      <p className="text-white/55 text-[13px] leading-relaxed mb-5">
        Jarum menunjuk hari ini. Titik emas di lingkarannya adalah tanggal-tanggal penting Eli; bintang adalah hari ulang tahunnya.
      </p>
      <div className="text-white/40 text-[10px] uppercase tracking-[0.2em] mb-2">Yang berikutnya</div>
      <ul className="space-y-2.5">
        {upcoming.map((u) => (
          <li key={`${u.date}-${u.title}`} className="flex items-baseline justify-between gap-4 border-b border-white/8 pb-2 last:border-0">
            <div className="min-w-0">
              <div className="text-white/85 text-[13px] italic leading-snug">
                {u.birthday && <span className="text-amber-200/90 not-italic mr-1">★</span>}
                {u.title}
              </div>
              <div className="text-white/40 text-xs mt-0.5">
                {formatShortIdDate(u.next)}
                {!u.birthday && u.years > 0 ? ` · genap ${u.years} tahun` : ''}
              </div>
            </div>
            <div className="shrink-0 text-amber-100/80 text-xs tabular-nums">{u.days === 0 ? 'hari ini' : `${u.days} hari`}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

export const DialCard = ({ id, onClose }) => {
  useEffect(() => {
    if (!id) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [id, onClose]);
  if (id !== 'countdown' && id !== 'calendar') return null;
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-md"
      onClick={onClose}
      style={{ animation: 'fadeIn 300ms ease-out' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-[#1f1614]/95 border border-white/15 rounded-2xl px-7 py-8 md:px-8 md:py-9 max-w-md w-[calc(100vw-2.5rem)] max-h-[80dvh] overflow-y-auto"
        style={{ fontFamily: SERIF }}
        onClick={(e) => e.stopPropagation()}
      >
        {id === 'countdown' ? <CountdownBody /> : <CalendarBody />}
        <button
          type="button"
          onClick={onClose}
          className="mt-7 w-full px-5 py-2.5 rounded-full border border-white/30 text-white/85 text-sm hover:bg-white/10 transition"
        >
          Kembali ke halaman menara
        </button>
      </div>
    </div>
  );
};
