/**
 * Buku cap stasiun Kereta Kenangan (capStasiun.js): tombol kecil di HUD mode
 * jalan, kilasan cap saat baru tercetak, dan buku yang bisa dibuka kapan saja.
 * Capnya SVG tinta bergaya eki stamp: nama stasiun, ornamen pulau, tahun bab.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import CatatanJelajah from '../walk/CatatanJelajah';
import { getJelajah, subscribeJelajah } from '../walk/jelajah';
import DaftarCerita from './DaftarCerita';
import KartuKenangan from './KartuKenangan';
import { KarcisDiBuku } from './KartuKarcis';
import { useAdaTeks } from './adaTeks';
import { CAPS, getCaps, subscribeCaps } from './capStasiun';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tgl = (iso) => {
  const d = new Date(iso);
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
};

/** Ornamen pulau, digambar di kotak 0..100 (tengah 50, 46). */
function Mark({ mark }) {
  switch (mark) {
    case 'kota': // atap stasiun kayu + rel
      return (
        <g>
          <path d="M26 48 L50 32 L74 48 Z" />
          <rect x="33" y="48" width="34" height="14" fill="none" strokeWidth="3" />
          <rect x="45" y="52" width="10" height="10" />
          <path d="M22 68 H78 M22 73 H78" fill="none" strokeWidth="2.5" />
          {[28, 38, 48, 58, 68].map((x) => (
            <path key={x} d={`M${x} 65 V76`} fill="none" strokeWidth="2.5" />
          ))}
        </g>
      );
    case 'bandung': // kipas tari dan dua ujung selendang
      return (
        <g>
          <path d="M50 58 L24 40 A32 32 0 0 1 76 40 Z" opacity="0.4" />
          {[-52, -26, 0, 26, 52].map((a) => (
            <path key={a} d="M50 58 V27" transform={`rotate(${a} 50 58)`} fill="none" strokeWidth="2.5" />
          ))}
          <circle cx="50" cy="59" r="4" />
          <path d="M46 62 C38 66 36 72 26 72 M54 62 C62 66 64 72 74 72" fill="none" strokeWidth="3.5" />
        </g>
      );
    case 'tunas': // tunas dua daun
      return (
        <g>
          <path d="M50 70 V46" fill="none" strokeWidth="3.5" />
          <path d="M50 50 C38 50 30 42 30 32 C42 32 50 40 50 50 Z" />
          <path d="M50 46 C60 46 70 38 70 28 C58 28 50 36 50 46 Z" />
          <path d="M34 72 Q50 66 66 72" fill="none" strokeWidth="3" />
        </g>
      );
    case 'sorot': // lampu sorot panggung
      return (
        <g>
          <path d="M50 26 L32 70 H68 Z" opacity="0.35" />
          <rect x="43" y="20" width="14" height="10" rx="2" />
          <path d="M28 72 H72" fill="none" strokeWidth="3.5" />
          <path d="M36 76 H64" fill="none" strokeWidth="2" />
        </g>
      );
    case 'langit': // awan dan mercusuar kecil
      return (
        <g>
          <path d="M26 46 a8 8 0 0 1 10 -9 a11 11 0 0 1 20 2 a7 7 0 0 1 8 7 Z" />
          <path d="M58 72 L61 50 H67 L70 72 Z" />
          <rect x="59" y="45" width="10" height="5" />
          <path d="M71 47 L82 43 M71 49 L82 53" fill="none" strokeWidth="2" />
          <path d="M24 72 H78" fill="none" strokeWidth="3" />
        </g>
      );
    case 'mimpi': // bintang dan bulan sabit
      return (
        <g>
          <path d="M46 26 a20 20 0 1 0 22 30 a16 16 0 1 1 -22 -30 Z" />
          <path d="M66 28 l2.6 6 6.4 .6 -4.8 4.3 1.4 6.3 -5.6 -3.3 -5.6 3.3 1.4 -6.3 -4.8 -4.3 6.4 -.6 Z" />
        </g>
      );
    default: // senja: matahari terbenam di atas laut
      return (
        <g>
          <path d="M30 56 a20 20 0 0 1 40 0 Z" />
          {[-60, -30, 0, 30, 60].map((a) => (
            <path key={a} d="M50 30 V24" transform={`rotate(${a} 50 56)`} fill="none" strokeWidth="3" />
          ))}
          <path d="M24 61 H76 M30 67 H70 M38 73 H62" fill="none" strokeWidth="2.5" />
        </g>
      );
  }
}

/** Warna pulau yang pastel digelapkan jadi tinta cap yang terbaca di kertas. */
const inkOf = (hex, k = 0.42) => {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c, d) => Math.round(c * (1 - k) + d * k);
  const r = mix((n >> 16) & 255, 58);
  const g = mix((n >> 8) & 255, 26);
  const b = mix(n & 255, 40);
  return `rgb(${r}, ${g}, ${b})`;
};

export function CapSvg({ cap, size = 108, tilt = 0 }) {
  const id = useId().replace(/:/g, '');
  const ink = inkOf(cap.color);
  const long = cap.name.length > 14;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ transform: `rotate(${tilt}deg)` }} aria-hidden>
      <defs>
        {/* tinta karet: tepi sedikit bergerigi, bidang tidak rata */}
        <filter id={`ink${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={cap.id.length * 7} />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.45" />
          <feComposite in="SourceGraphic" operator="in" result="speck" />
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="1" seed="3" result="warp" />
          <feDisplacementMap in="speck" in2="warp" scale="1.6" />
        </filter>
        <path id={`arc${id}`} d="M16 50 A34 34 0 0 1 84 50" />
      </defs>
      <g filter={`url(#ink${id})`} fill={ink} stroke={ink} opacity="0.9">
        <circle cx="50" cy="50" r="46" fill="none" strokeWidth="3.5" />
        <circle cx="50" cy="50" r="41" fill="none" strokeWidth="1.2" />
        <text fontSize={long ? 7 : 9.5} fontWeight="800" letterSpacing={long ? 0.3 : 1.2} stroke="none" textAnchor="middle"
          fontFamily='"Plus Jakarta Sans", system-ui, sans-serif'>
          <textPath href={`#arc${id}`} startOffset="50%">
            {cap.name.toUpperCase()}
          </textPath>
        </text>
        <g transform="translate(18 20) scale(0.64)" strokeLinecap="round" strokeLinejoin="round">
          <Mark mark={cap.mark} />
        </g>
        <text x="50" y="82" fontSize="8.5" fontWeight="700" stroke="none" textAnchor="middle"
          fontFamily='"Fraunces Variable", Georgia, serif'>
          {cap.years}
        </text>
      </g>
    </svg>
  );
}

const TILT = (id) => ((id.charCodeAt(0) * 37 + id.length * 11) % 13) - 6;

/**
 * open/onOpen/onClose dipegang TamanPeta: buku yang terbuka ikut menjeda mode
 * jalan (kursor lepas, WASD berhenti), dan tombol B membukanya.
 */
export default function CapBook({ isMobile, open, onOpen, onClose }) {
  const caps = useSyncExternalStore(subscribeCaps, getCaps);
  const [fresh, setFresh] = useState(null);
  const trigger = useRef(null);
  const closeBtn = useRef(null);
  const seen = useRef(new Set(Object.keys(caps)));
  // Cap baru → kilasan cap di layar beberapa detik.
  useEffect(() => {
    const n = Object.keys(caps).find((k) => !seen.current.has(k));
    for (const k of Object.keys(caps)) seen.current.add(k);
    if (!n) return undefined;
    setFresh(CAPS.find((c) => c.id === n));
    return undefined;
  }, [caps]);
  const teks = useAdaTeks();
  const tunda = isMobile && teks;
  useEffect(() => {
    if (!fresh || tunda) return undefined;
    const t = setTimeout(() => setFresh(null), 4200);
    return () => clearTimeout(t);
  }, [fresh, tunda]);
  // Fokus pindah ke tombol tutup saat buku dibuka, kembali ke tombol buku
  // saat ditutup; Tab tidak keluar dari buku; Esc/B menutup.
  useEffect(() => {
    if (!open) return undefined;
    const back = trigger.current;
    closeBtn.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape' || e.code === 'KeyB') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const t = [...(closeBtn.current?.closest('[role=dialog]')?.querySelectorAll('button') ?? [])];
        t[(t.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + t.length) % t.length]?.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      back?.focus?.();
    };
  }, [open, onClose]);
  const count = CAPS.filter((c) => caps[c.id]).length;
  const jelajah = useSyncExternalStore(subscribeJelajah, () => getJelajah().ketemu.size);
  if (!count && !jelajah) return null;
  return (
    <>
      <style>{`@keyframes capThunk{0%{transform:scale(1.9) rotate(-14deg);opacity:0}55%{transform:scale(.94) rotate(-4deg);opacity:1}70%{transform:scale(1.03)}100%{transform:scale(1) rotate(-4deg)}}
@keyframes capIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`}</style>
      <button
        ref={trigger}
        type="button"
        onClick={onOpen}
        aria-keyshortcuts="B"
        aria-haspopup="dialog"
        className={`absolute z-20 flex items-center gap-2 rounded-full bg-black/45 backdrop-blur-sm ring-1 ring-white/15 text-white/85 hover:bg-black/60 transition ${
          isMobile ? 'top-[108px] left-4 h-9 px-3 text-xs' : 'top-[192px] left-6 h-9 px-3.5 text-[13px]'
        }`}
        title="Buku cap dan catatan jelajah (B)"
      >
        <i className="ri-book-2-line" />
        <span>
          {count ? `Cap ${count}/${CAPS.length}` : 'Catatan'}
        </span>
      </button>

      {fresh && !open && !tunda && (
        <div role="status" className={`pointer-events-none absolute z-20 ${isMobile ? 'right-4 top-[68px]' : 'right-8 bottom-24'} flex items-center gap-3 rounded-2xl bg-[#f6ecd8]/95 px-4 py-3 shadow-xl ring-1 ring-black/10`} style={{ animation: 'capIn .35s ease-out' }}>
          <div style={{ animation: 'capThunk .55s cubic-bezier(.3,1.4,.5,1) .15s both' }}>
            <CapSvg cap={fresh} size={isMobile ? 64 : 80} />
          </div>
          <div className="text-[#3a2a20]">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] opacity-60">Cap tercetak</p>
            <p className="font-semibold leading-tight">{fresh.name}</p>
            <p className="text-xs opacity-60">Buka buku cap untuk melihatnya</p>
          </div>
        </div>
      )}

      {open && (
        <div
          className="absolute inset-0 z-[60] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Buku cap stasiun"
        >
          <div
            className="relative w-full max-w-2xl rounded-xl bg-[#f3e6cc] text-[#3a2a20] shadow-2xl ring-1 ring-black/20 p-5 md:p-7 max-h-[88vh] overflow-y-auto"
            style={{
              animation: 'capIn .3s ease-out',
              backgroundImage:
                'linear-gradient(90deg, transparent calc(50% - 1px), rgba(90,60,30,.18) 50%, transparent calc(50% + 1px)), radial-gradient(ellipse at center, rgba(255,250,240,.5), rgba(160,120,70,.15))',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-55">Kereta Kenangan</p>
                <h2 className="text-xl font-semibold" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
                  Buku Cap Stasiun
                </h2>
              </div>
              <button
                ref={closeBtn}
                type="button"
                onClick={onClose}
                className="text-2xl opacity-60 hover:opacity-100 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3a2a20]"
                aria-label="Tutup buku cap"
              >
                <i className="ri-close-line" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-5">
              {CAPS.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col items-center text-center"
                  role="img"
                  aria-label={
                    caps[c.id]
                      ? `Cap ${c.name}, ${c.years}, dicap ${tgl(caps[c.id])}`
                      : `${c.name}: belum singgah`
                  }
                >
                  {caps[c.id] ? (
                    <CapSvg cap={c} size={isMobile ? 96 : 116} tilt={TILT(c.id)} />
                  ) : (
                    <div
                      className="rounded-full border-2 border-dashed border-[#3a2a20]/20 flex items-center justify-center text-[11px] opacity-50 px-3"
                      style={{ width: isMobile ? 96 : 116, height: isMobile ? 96 : 116 }}
                    >
                      {c.name}
                    </div>
                  )}
                  <p className="mt-1.5 text-[11px] opacity-60">{caps[c.id] ? tgl(caps[c.id]) : 'belum singgah'}</p>
                </div>
              ))}
            </div>
            <KarcisDiBuku />
            <DaftarCerita />
            <KartuKenangan />
            <CatatanJelajah />
            <p className="mt-5 text-center text-[11px] opacity-50">Cap dan catatan tersimpan di perangkat ini saja.</p>
          </div>
        </div>
      )}
    </>
  );
}
