/**
 * Surat ketujuh: pemain menulis satu kalimat di kertas yang menyembul dari
 * amplop. Kertasnya lalu masuk, tutupnya melipat, dan segelnya menempel.
 * Kalimatnya hanya disimpan di perangkat ini (tasPos.js).
 */
import React, { useEffect, useRef, useState } from 'react';
import { isMotionOff } from '../../../lib/motionPref';
import { playSfx } from '../../../lib/townSfx';
import { TULIS } from './naskah';
import { PANJANG_TULISAN, getTas, simpanTulisan } from './tasPos';

const SERIF = { fontFamily: '"Fraunces Variable", Georgia, serif' };
const FOKUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5562f] focus-visible:ring-offset-2';
const KERTAS = { backgroundColor: '#fffaf0', backgroundImage: 'repeating-linear-gradient(transparent 0 calc(var(--b) - 1px), rgba(160,110,70,.2) calc(var(--b) - 1px) var(--b))', backgroundPosition: '0 12px' };
const LAMA = { masuk: 900, tutup: 600, segel: 1500 };

export default function TulisSurat({ onSelesai, onNanti }) {
  const [teks, setTeks] = useState(() => getTas().tulisan);
  const [contoh, setContoh] = useState(0);
  // 0 menulis, 1 kertas masuk, 2 tutup melipat, 3 bersegel
  const [tahap, setTahap] = useState(0);
  const kotak = useRef(null);
  const selesai = useRef(onSelesai);
  useEffect(() => {
    selesai.current = onSelesai;
  }, [onSelesai]);
  // Yang sudah ditulis tidak hilang walau suratnya ditutup dengan Esc.
  const terakhir = useRef(teks);
  useEffect(() => {
    terakhir.current = teks;
  }, [teks]);
  useEffect(() => {
    const k = kotak.current;
    k?.focus({ preventScroll: true });
    k?.setSelectionRange(k.value.length, k.value.length);
    return () => {
      if (getTas().tulisan !== terakhir.current) simpanTulisan(terakhir.current);
    };
  }, []);
  useEffect(() => {
    if (teks || tahap) return undefined;
    const t = setInterval(() => setContoh((k) => (k + 1) % TULIS.contoh.length), 3600);
    return () => clearInterval(t);
  }, [teks, tahap]);
  useEffect(() => {
    if (!tahap) return undefined;
    const lama = [0, LAMA.masuk, LAMA.tutup, LAMA.segel][tahap];
    const t = setTimeout(() => {
      if (tahap === 3) selesai.current(terakhir.current.trim());
      else {
        if (tahap === 2) playSfx('chime');
        setTahap(tahap + 1);
      }
    }, isMotionOff() && tahap < 3 ? 60 : lama);
    return () => clearTimeout(t);
  }, [tahap]);

  const masukkan = () => {
    if (tahap) return;
    kotak.current?.blur();
    simpanTulisan(teks);
    playSfx('paperSlide');
    setTahap(1);
  };
  const gerak = (sifat, ms) => (isMotionOff() ? undefined : `${sifat} ${ms}ms cubic-bezier(.45,.05,.3,1)`);
  const sisa = PANJANG_TULISAN - teks.length;
  return (
    <div
      data-geser
      className="absolute inset-0 flex items-center justify-center gap-8 overflow-hidden bg-[#2a1c14]/55 p-4 portrait:flex-col md:gap-14 [@media(max-height:500px)]:items-start [@media(max-height:500px)]:gap-5 [@media(max-height:500px)]:pt-3 [@media(max-height:500px)_and_(min-width:800px)]:pl-32"
    >
      <div className="tp-naik relative shrink-0" style={{ width: 'min(620px, 88vw, max(100dvh, 370px))', aspectRatio: '500 / 470' }}>
        {/* Bagian dalam amplop dan tutupnya yang terbuka. */}
        <div className="absolute inset-x-0 bottom-0 h-[52%] rounded-b-lg bg-[#c99a66]" />
        <div
          className="absolute inset-x-0 bottom-[52%] h-[27%] origin-bottom"
          style={{ transform: `perspective(1100px) rotateX(${tahap >= 2 ? -180 : 0}deg)`, transition: gerak('transform', LAMA.tutup), zIndex: tahap >= 2 ? 3 : 0 }}
        >
          <svg viewBox="0 0 500 127" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
            <path d="M0 127 L232 10 Q250 1 268 10 L500 127 Z" fill={tahap >= 2 ? '#edc995' : '#d6aa76'} stroke="#b98750" strokeWidth="1.5" />
          </svg>
        </div>
        <div
          className="absolute inset-x-[6%] top-0 z-[1] flex h-[62%] flex-col rounded-t-md px-5 pt-3 text-[#4a3022] shadow-lg [--b:26px] [@media(min-height:501px)_and_(min-width:768px)]:px-8 [@media(min-height:501px)_and_(min-width:768px)]:[--b:34px]"
          style={{ ...KERTAS, transform: tahap ? 'translateY(82%) scaleY(.76)' : 'none', transformOrigin: '50% 0', transition: gerak('transform', LAMA.masuk) }}
        >
          <label htmlFor="tulis-surat" className="text-[13px] italic leading-[var(--b)] text-[#8a5a3a] [@media(min-height:501px)_and_(min-width:768px)]:text-[15px]">{TULIS.judul}</label>
          <div className="relative h-[calc(var(--b)*4)]">
            {!teks && !tahap && (
              <p key={contoh} aria-hidden="true" className="tp-baris pointer-events-none absolute inset-x-0 top-0 text-[17px] italic leading-[var(--b)] text-[#4a3022]/40 [@media(min-height:501px)_and_(min-width:768px)]:text-[23px]" style={SERIF}>
                {TULIS.contoh[contoh]}
              </p>
            )}
            <textarea
              id="tulis-surat"
              ref={kotak}
              value={teks}
              readOnly={tahap > 0}
              maxLength={PANJANG_TULISAN}
              rows={4}
              enterKeyHint="done"
              autoComplete="off"
              onChange={(e) => setTeks(e.target.value.replace(/\s*\n\s*/g, ' '))}
              // Huruf W, A, S, D, E, dan T tidak boleh sampai ke tombol jalan dan tas.
              onKeyDown={(e) => {
                if (e.key === 'Escape') return;
                e.stopPropagation();
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  masukkan();
                }
              }}
              onKeyUp={(e) => e.stopPropagation()}
              className="absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent p-0 text-[17px] italic leading-[var(--b)] text-[#2f4a78] caret-[#b5562f] [@media(min-height:501px)_and_(min-width:768px)]:text-[23px]"
              style={{ ...SERIF, WebkitUserSelect: 'text', userSelect: 'text', outline: 'none' }}
            />
          </div>
          {sisa <= 25 && !tahap && <p aria-live="polite" className="text-right text-[12px] text-[#8a5a3a]">{sisa} huruf lagi</p>}
        </div>
        {/* Kantong depan amplop, tanpa tulisan apa-apa. */}
        <svg viewBox="0 0 500 244" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 z-[2] h-[52%] w-full drop-shadow-lg" aria-hidden="true">
          <path d="M0 0 L250 112 L500 0 V234 Q500 244 490 244 H10 Q0 244 0 234 Z" fill="#f0d0a0" />
          <path d="M3 240 L214 112 Q250 90 286 112 L497 240" fill="#f5d9ae" stroke="#cfa068" strokeWidth="1.5" />
          <path d="M0 0 L250 112 L500 0" fill="none" stroke="#cfa068" strokeWidth="1.5" />
        </svg>
        <div
          className="absolute left-1/2 z-[4] grid h-14 w-14 place-items-center rounded-full bg-[#c4523a] shadow-md"
          style={{ top: '75%', transform: `translate(-50%,-50%) scale(${tahap === 3 ? 1 : 0.6})`, opacity: tahap === 3 ? 1 : 0, transition: gerak('all', 260) }}
        >
          <i className="ri-leaf-line text-2xl text-[#ffe3c8]" />
        </div>
      </div>
      <div className="w-[min(250px,30vw)] portrait:w-[min(420px,88vw)]" style={{ visibility: tahap ? 'hidden' : 'visible' }}>
        <div className="flex flex-col gap-2.5">
          <button type="button" onClick={masukkan} className={`min-h-[48px] rounded-full bg-[#b5562f] px-5 text-[15px] font-medium text-white shadow-lg hover:bg-[#9c4624] ${FOKUS}`}>
            {TULIS.masuk}
          </button>
          <button type="button" onClick={onNanti} className={`min-h-[44px] rounded-full bg-[#fff8ea] px-5 text-[15px] text-[#4a3022] hover:bg-white ${FOKUS}`}>
            {TULIS.nanti}
          </button>
        </div>
        <p className="mt-3 text-center text-[13px] leading-snug text-[#fff3dc]">{TULIS.ket}</p>
      </div>
    </div>
  );
}
