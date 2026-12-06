/**
 * Peta — Indikator pemulihan kota (hitungan pohon dan tahap).
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { MAP_THRESHOLDS } from '../constants';

// PetaRestorationIndicator — bottom-center pill yg live-update dari
// RTDB tree_support. Show count, threshold next, percent pulih. Bikin
// user yang udah masuk peta tetep aware sama progress restorasi.
export const PetaRestorationIndicator = ({ count, loaded, modalOpen = false }) => {
  const prevCountRef = useRef(count);
  const [bump, setBump] = useState(null); // { delta, key } | null
  const bumpRef = useRef(null);

  // Detect count increase and trigger the float animation.
  useEffect(() => {
    if (!loaded) { prevCountRef.current = count; return; }
    const prev = prevCountRef.current;
    if (count > prev) setBump({ delta: count - prev, key: Date.now() });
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
  const fullRestore = MAP_THRESHOLDS.fullRestore;
  const pct = Math.min(100, (count / fullRestore) * 100);
  const restored = count >= fullRestore;
  // Tiered milestone narrative — kasih konteks naratif per tahap progress
  // restorasi, bukan cuma "X dari Y". Tone match intro/petak (cerita-
  // rakyat omniscient, simple casual Indonesian).
  const nextLabel = (() => {
    if (count >= MAP_THRESHOLDS.legacy)
      return 'Kota legacy — golden hour permanen, monumen berdiri.';
    if (count >= MAP_THRESHOLDS.festivalPeak)
      return 'Festival puncak. Lanjut ke 10.000 untuk legacy phase.';
    if (count >= MAP_THRESHOLDS.festivalPrep)
      return 'Festival prep — lentera hias gantung. Lanjut ke 9.000 untuk peak.';
    if (count >= fullRestore)
      return 'Kota pulih sepenuhnya. Lanjut ke 8.000 untuk festival prep.';
    if (count >= MAP_THRESHOLDS.r3Restore)
      return 'Telaga terisi air, teratai mekar. Lanjut ke 7.000 untuk perpustakaan pulih.';
    if (count >= MAP_THRESHOLDS.r2Unlock)
      return 'Menara jam pulih, perpustakaan terbuka. Lanjut ke 6.000 untuk telaga pulih.';
    if (count >= MAP_THRESHOLDS.r3Unlock)
      return 'Lorong terisi cahaya, telaga terbuka. Lanjut ke 5.000 untuk perpustakaan buka & menara pulih.';
    if (count >= MAP_THRESHOLDS.r4Unlock)
      return 'Jam kota mulai jalan — separuh. Lanjut ke 4.000 untuk lorong & telaga buka.';
    if (count >= MAP_THRESHOLDS.mapUnlock)
      return 'Peta terbuka — kota mulai inget bentuknya. Lanjut ke 3.000 untuk menara jam buka.';
    return `Pulih sepenuhnya di ${fullRestore.toLocaleString('id-ID')}`;
  })();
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
            <span className="text-white/45"> / {fullRestore.toLocaleString('id-ID')} siraman</span>
          </span>
          <span className="text-amber-200/80 font-medium hidden sm:inline">
            · {Math.round(pct)}% pulih
          </span>
        </div>
        <div className="w-40 sm:w-56 h-px bg-white/15 overflow-hidden rounded-full">
          <div
            className={`h-full transition-all duration-700 ease-out ${
              restored ? 'bg-emerald-300/75' : 'bg-amber-200/65'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {/* Milestone tier dots — visible progress feedback. 9 dots
            represent unlocks: m3 m4 m5 m6 m65 m7 m8 m9 m10. Filled =
            reached, pulse = next target, empty = ahead. */}
        <div className="flex items-center gap-1.5">
          {[
            { threshold: MAP_THRESHOLDS.r4Unlock, label: '3k' },
            { threshold: MAP_THRESHOLDS.r1Restore, label: '4k' },
            { threshold: MAP_THRESHOLDS.r4Restore, label: '5k' },
            { threshold: MAP_THRESHOLDS.r3Restore, label: '6k' },
            { threshold: MAP_THRESHOLDS.r5Restore, label: '6.5k' },
            { threshold: MAP_THRESHOLDS.fullRestore, label: '7k' },
            { threshold: MAP_THRESHOLDS.festivalPrep, label: '8k' },
            { threshold: MAP_THRESHOLDS.festivalPeak, label: '9k' },
            { threshold: MAP_THRESHOLDS.legacy, label: '10k' },
          ].map((m, i, arr) => {
            const reached = count >= m.threshold;
            // Next-target: smallest unreached threshold
            const prevReached = i === 0 || count >= arr[i - 1].threshold;
            const isNext = !reached && prevReached;
            return (
              <div
                key={`tier-dot-${i}`}
                className="flex flex-col items-center gap-0.5"
              >
                <div
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-500 ${
                    reached
                      ? 'bg-emerald-300/90 shadow-[0_0_4px_rgba(110,231,183,0.6)]'
                      : isNext
                      ? 'bg-amber-200/85 animate-pulse'
                      : 'bg-white/20'
                  }`}
                  aria-label={`Milestone ${m.label} ${reached ? 'tercapai' : 'belum'}`}
                />
                <span
                  className={`text-[7px] tracking-[0.1em] tabular-nums transition-colors ${
                    reached
                      ? 'text-emerald-300/70'
                      : isNext
                      ? 'text-amber-200/75'
                      : 'text-white/25'
                  }`}
                >
                  {m.label}
                </span>
              </div>
            );
          })}
        </div>
        <p className="text-white/45 text-xs sm:text-[10px] tracking-wide italic">
          {nextLabel}
        </p>
      </div>
    </div>
  );
};
