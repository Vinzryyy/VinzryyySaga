/**
 * Peta — Penghitung siraman kota.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';

// PetaRestorationIndicator — pill di bawah tengah: jumlah siraman langsung
// dari RTDB, dengan "+N" melayang saat bertambah. Target dan titik tahap
// (3k–10k) dilepas 22 Des 2026: semuanya sudah lama tercapai.
export const PetaRestorationIndicator = ({ count, loaded, modalOpen = false }) => {
  const prevCountRef = useRef(null); // the last real count, null until one lands
  const [bump, setBump] = useState(null); // { delta, key } | null
  const bumpRef = useRef(null);

  // Detect count increase and trigger the float animation.
  useEffect(() => {
    if (!loaded) return;
    const prev = prevCountRef.current;
    if (prev !== null && count > prev) setBump({ delta: count - prev, key: Date.now() });
    prevCountRef.current = count;
  }, [count, loaded]);

  // GSAP float: "+N" rises and fades when bump is set.
  useEffect(() => {
    if (!bump || !bumpRef.current) return undefined;
    const el = bumpRef.current;
    const tween = gsap.fromTo(
      el,
      { opacity: 1, y: 0 },
      { opacity: 0, y: -22, duration: 1.4, ease: 'power2.out', onComplete: () => setBump(null) },
    );
    return () => tween.kill();
  }, [bump]);

  if (modalOpen || !loaded) return null;
  return (
    <div className="pointer-events-none absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-10 max-w-[92vw]">
      <div className="flex flex-col items-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/15 shadow-lg">
        <div className="flex items-center gap-2.5 sm:gap-3 text-xs sm:text-[11px] tracking-wider">
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            className="text-emerald-300/85 flex-shrink-0"
          >
            <path
              d="M12 3C9 6 7 9 7 13a5 5 0 0010 0c0-4-2-7-5-10z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
          <span className="relative text-white/85">
            {bump && (
              <span
                ref={bumpRef}
                key={bump.key}
                className="pointer-events-none absolute -top-4 left-0 text-emerald-300/90 text-xs font-black whitespace-nowrap"
                aria-hidden="true"
              >
                +{bump.delta.toLocaleString('id-ID')}
              </span>
            )}
            {count.toLocaleString('id-ID')}
            <span className="text-white/45"> siraman</span>
          </span>
        </div>
        <p className="text-white/45 text-xs sm:text-[10px] tracking-wide italic">
          Kota sudah pulih, berkat siraman kalian semua.
        </p>
      </div>
    </div>
  );
};
