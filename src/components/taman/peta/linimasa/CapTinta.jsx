/** Cap tinta bergaya eki stamp: nama stasiun, ornamen pulau, tahun bab (capStasiun.js). */
import { useId } from 'react';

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

export default function CapSvg({ cap, size = 108, tilt = 0 }) {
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
