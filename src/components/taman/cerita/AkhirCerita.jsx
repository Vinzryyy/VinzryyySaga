/** Layar penutup: tirai di awal, lalu tulisan terakhir saat kamera naik di atas kampung. */
import React, { useEffect, useRef, useState } from 'react';
import { isMotionOff } from '../../../lib/motionPref';
import { denting } from './bunyiRumah';
import { AKHIR } from './naskah';
import { faseSinema, mulaiSinema } from './sinema';
import { getTas } from './tasPos';

const SERIF = { fontFamily: '"Fraunces Variable", Georgia, serif' };

/** Layar menggelap, panggungnya disiapkan, lalu terang lagi. */
export function TiraiPenutup({ onSelesai }) {
  const [gelap, setGelap] = useState(false);
  const selesai = useRef(onSelesai);
  useEffect(() => {
    selesai.current = onSelesai;
  }, [onSelesai]);
  useEffect(() => {
    const T = [[30, () => setGelap(true)], [620, mulaiSinema], [1700, () => setGelap(false)], [2600, () => selesai.current()]].map(([ms, f]) => setTimeout(f, ms));
    return () => T.forEach(clearTimeout);
  }, []);
  return <div className="absolute inset-0 bg-[#1d1310]" style={{ opacity: gelap ? 1 : 0, transition: 'opacity .55s ease' }} />;
}

/** Semua menggeser duduk; kursi pemain keluar dari kolong meja. */
export function GeserDuduk({ onSelesai }) {
  const selesai = useRef(onSelesai);
  useEffect(() => {
    selesai.current = onSelesai;
  }, [onSelesai]);
  useEffect(() => {
    faseSinema('geser');
    const t = setTimeout(() => selesai.current(), 2100);
    return () => clearTimeout(t);
  }, []);
  return null;
}

// Detik munculnya tiap bagian sejak pemain duduk.
const WAKTU = [6, 10.5, 15, 20];
export default function AkhirCerita({ onSelesai }) {
  const [tahap, setTahap] = useState(() => (isMotionOff() ? 4 : 0));
  const [tutup, setTutup] = useState(false);
  const tombol = useRef(null);
  const { tulisan } = getTas();
  useEffect(() => {
    faseSinema('naik');
    if (isMotionOff()) return undefined;
    const T = WAKTU.map((d, i) =>
      setTimeout(() => {
        setTahap((n) => Math.max(n, i + 1));
        denting(i, 0.4);
      }, d * 1000),
    );
    return () => T.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (tahap >= 4) tombol.current?.focus({ preventScroll: true });
  }, [tahap]);
  const selesai = () => {
    if (tahap < 4) {
      faseSinema('usai');
      setTahap(4);
      return;
    }
    if (tutup) return;
    setTutup(true);
    setTimeout(onSelesai, 650);
  };
  const muncul = (n) => ({ opacity: tahap >= n ? 1 : 0, transform: tahap >= n ? 'none' : 'translateY(10px)', transition: 'opacity 1.4s ease, transform 1.4s ease' });
  return (
    <div data-geser className="absolute inset-0 flex flex-col items-center justify-between px-6 pb-6 pt-14 text-center text-[#fff6e2] md:pb-10 md:pt-24 [@media(max-height:500px)]:pt-9" style={{ background: 'linear-gradient(rgba(24,16,20,.55), rgba(24,16,20,0) 42%, rgba(24,16,20,0) 62%, rgba(24,16,20,.55))' }}>
      <div aria-live="polite" className="text-[21px] leading-snug drop-shadow-md md:text-[30px] [@media(max-height:500px)]:text-[19px]" style={SERIF}>
        <p style={muncul(1)}>{AKHIR[0]}</p>
        <p style={muncul(2)}>{AKHIR[1]}</p>
      </div>
      <div className="flex w-full flex-col items-center gap-4 [@media(max-height:500px)]:gap-2">
        <div style={muncul(3)}>
          {tulisan ? (
            <p className="max-w-[min(560px,80vw)] rounded-[3px] bg-[#fffaf0] px-7 py-4 text-[19px] italic leading-snug text-[#2f4a78] shadow-2xl md:text-[25px] [@media(max-height:500px)]:py-2.5 [@media(max-height:500px)]:text-[17px]" style={{ ...SERIF, rotate: '-1.2deg', overflowWrap: 'anywhere' }}>
              {tulisan}
            </p>
          ) : (
            <svg viewBox="0 0 200 110" className="h-24 drop-shadow-xl [@media(max-height:500px)]:h-16" role="img" aria-label="Amplop kosong">
              <rect width="200" height="110" rx="5" fill="#f5d9ae" />
              <path d="M2 108 L88 50 Q100 42 112 50 L198 108 M2 2 L100 62 L198 2" fill="none" stroke="#cfa068" strokeWidth="2" />
              <circle cx="100" cy="60" r="13" fill="#c4523a" />
            </svg>
          )}
        </div>
        <p className="text-[12px] opacity-80" style={muncul(4)}>cerita &amp; tokoh fiktif · konten fans</p>
        <button ref={tombol} type="button" onClick={selesai} className={`min-h-[44px] rounded-full px-5 text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe3c8] ${tahap >= 4 ? 'bg-[#b5562f] font-medium text-white shadow-lg hover:bg-[#9c4624]' : 'bg-black/25 text-white/85 hover:bg-black/40'}`}>
          {tahap >= 4 ? 'Kembali ke kota' : 'Lewati'}
        </button>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[#1d1310]" style={{ opacity: tutup ? 1 : 0, transition: 'opacity .55s ease' }} />
    </div>
  );
}
