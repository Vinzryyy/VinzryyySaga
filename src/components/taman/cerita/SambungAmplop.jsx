/**
 * Amplop yang sobek di tengah. Kedua potongan digeser sampai kalimatnya bertemu:
 * seret dengan jari atau tetikus, tombol panah, atau Enter untuk mendekatkannya.
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { playSfx } from '../../../lib/townSfx';

const W = 640;
const H = 350;
const X0 = 60;
const Y0 = 50;
const L = 520;
const T = 250;
const TENGAH = 326;
/** Garis sobekan dari atas ke bawah; dipakai kedua potongan. */
const SOBEK = Array.from({ length: 15 }, (_, i) => [TENGAH + 13 * Math.sin(i * 2.3) + 7 * Math.sin(i * 5.1), Y0 + (T * i) / 14]);
const jalur = (p) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
const BENTUK = [jalur([[X0, Y0], ...SOBEK, [X0, Y0 + T]]), jalur([[X0 + L, Y0], ...SOBEK, [X0 + L, Y0 + T]])];
const AWAL = [{ x: -40, y: -22 }, { x: 42, y: 30 }];
const DEKAT = 15;
const batas = (v, m) => Math.max(-m, Math.min(m, v));

export default function SambungAmplop({ teks, tersambung, onSambung, onBuka }) {
  const uid = useId().replace(/:/g, '');
  const [pos, setPos] = useState(AWAL);
  const svg = useRef(null);
  const seret = useRef(null);
  const tombol = useRef(null);
  const kata = teks.split(' ');
  const tengah = Math.ceil(kata.length / 2);
  const baris = [kata.slice(0, tengah).join(' '), kata.slice(tengah).join(' ')];

  const pindah = (i, x, y) => {
    if (tersambung) return;
    const p = pos.map((q, k) => (k === i ? { x: batas(x, 58), y: batas(y, 48) } : q));
    if (Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) < DEKAT) {
      seret.current = null;
      setPos([{ x: 0, y: 0 }, { x: 0, y: 0 }]);
      onSambung();
    } else setPos(p);
  };
  const dekatkan = (i) => {
    playSfx('paperSlide');
    const o = pos[1 - i];
    pindah(i, pos[i].x + (o.x - pos[i].x) * 0.5, pos[i].y + (o.y - pos[i].y) * 0.5);
  };
  // Seretan diukur dalam satuan gambar, jadi sama di semua ukuran layar.
  const skala = () => W / svg.current.getBoundingClientRect().width;
  const turun = (i) => (e) => {
    if (tersambung) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    seret.current = { i, x: e.clientX, y: e.clientY, p: pos[i] };
    playSfx('paperSlide');
  };
  const gerak = (e) => {
    const s = seret.current;
    if (s) pindah(s.i, s.p.x + (e.clientX - s.x) * skala(), s.p.y + (e.clientY - s.y) * skala());
  };
  const lepas = () => {
    seret.current = null;
  };
  const panah = (i) => (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) pindah(i, pos[i].x + d[0] * 6, pos[i].y + d[1] * 6);
    else if (e.key === 'Enter' || e.key === ' ') dekatkan(i);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  useEffect(() => {
    if (tersambung) tombol.current?.focus({ preventScroll: true });
    else svg.current?.querySelector('[data-geser]')?.focus({ preventScroll: true });
  }, [tersambung]);

  const miring = Math.min(1, Math.hypot(pos[0].x - pos[1].x, pos[0].y - pos[1].y) / 90);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#2a1c14]/50 p-3 md:gap-4">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="tp-naik w-full max-w-[760px] overflow-visible" style={{ maxHeight: '64dvh', touchAction: 'none' }} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas}>
        <defs>
          {BENTUK.map((d, i) => (
            <clipPath key={d} id={`${uid}${i}`}>
              <path d={d} />
            </clipPath>
          ))}
        </defs>
        {BENTUK.map((d, i) => (
          <g
            key={d}
            data-geser
            role="button"
            tabIndex={tersambung ? -1 : 0}
            aria-label={`Potongan ${i ? 'kanan' : 'kiri'}: tombol panah menggeser, Enter mendekatkan`}
            className="group outline-none"
            style={{ outline: 'none', transform: `translate(${pos[i].x}px, ${pos[i].y}px) rotate(${(i ? 5 : -4) * miring}deg)`, transformOrigin: `${i ? 460 : 190}px 175px`, transition: tersambung ? 'transform .25s ease-out' : 'none', cursor: tersambung ? 'default' : 'grab', filter: 'drop-shadow(0 7px 9px rgba(30,16,8,.35))' }}
            onPointerDown={turun(i)}
            onKeyDown={panah(i)}
          >
            <g clipPath={`url(#${uid}${i})`}>
              <rect x={X0} y={Y0} width={L} height={T} fill="#fbeed2" />
              <path d={`M${X0} ${Y0}L320 172L${X0 + L} ${Y0}`} fill="none" stroke="#dcc295" strokeWidth="2.5" />
              <path d={`M${X0} ${Y0 + T}L262 150M${X0 + L} ${Y0 + T}L378 150`} fill="none" stroke="#e9d5ac" strokeWidth="2" />
              <rect x="496" y="68" width="62" height="72" fill="#fff8e8" stroke="#c96f4e" strokeWidth="3" strokeDasharray="5 4" />
              <path d="M510 128V96M544 128V96M503 98Q527 90 551 98M508 108H546" stroke="#c94f3a" strokeWidth="6" fill="none" />
              <g fill="none" stroke="#7a86a8" strokeWidth="3" opacity=".55">
                <circle cx="474" cy="112" r="30" />
                <path d="M404 100q10-7 20 0t20 0M404 114q10-7 20 0t20 0" />
              </g>
              <g textAnchor="middle" fontSize="33" fontStyle="italic" fill="#4a3022" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
                <text x="320" y="206">{baris[0]}</text>
                <text x="320" y="252">{baris[1]}</text>
              </g>
            </g>
            <path d={d} fill="none" stroke="#d2b685" strokeWidth="1.5" opacity={tersambung ? 0.4 : 1} />
            <path d={d} fill="none" stroke="#b5562f" strokeWidth="4" className="opacity-0 group-focus-visible:opacity-100" />
          </g>
        ))}
      </svg>
      <div className="flex min-h-[52px] items-center gap-4 rounded-full bg-[#fff8ea] py-1.5 pl-5 pr-2 text-[#4a3022] shadow-lg">
        <p aria-live="polite" className="py-1.5 pr-3 text-[15px] md:text-base">{tersambung ? 'Kalimatnya sudah bertemu.' : 'Geser kedua potongan sampai kalimatnya bertemu.'}</p>
        {tersambung && (
          <button ref={tombol} type="button" data-jawab onClick={onBuka} className="min-h-[44px] rounded-full bg-[#b5562f] px-5 text-sm font-medium text-white hover:bg-[#9c4624] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5562f] focus-visible:ring-offset-2">
            Buka suratnya
          </button>
        )}
      </div>
    </div>
  );
}
