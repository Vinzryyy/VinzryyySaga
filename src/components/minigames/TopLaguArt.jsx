/**
 * Hub card art for Top 10 Lagu Eli: two song cards facing off, drawn in
 * the arcade's palette. Deliberately no titles, so the card never reads
 * like a ranking the site made.
 */
import React from 'react';

const Card = ({ x, tilt, lines }) => (
  <g transform={`rotate(${tilt} ${x + 46} 62)`}>
    <rect x={x} y="24" width="92" height="78" rx="10" fill="#fffaf0" stroke="#5c4a3a" strokeWidth="2" />
    <rect x={x + 12} y="40" width="40" height="5" rx="2.5" fill="#c8b39a" />
    <rect x={x + 12} y="54" width={lines[0]} height="10" rx="5" fill="#7c2d34" />
    <rect x={x + 12} y="70" width={lines[1]} height="10" rx="5" fill="#7c2d34" opacity="0.85" />
    <circle cx={x + 76} cy="88" r="5" fill="#c8952a" />
  </g>
);

const TopLaguArt = () => (
  <svg viewBox="0 0 240 120" role="presentation" className="h-full w-full">
    <rect width="240" height="120" rx="10" fill="#f5e6c8" />
    <Card x={18} tilt={-6} lines={[62, 44]} />
    <Card x={130} tilt={6} lines={[54, 66]} />
    <circle cx="120" cy="62" r="17" fill="#7c2d34" />
    <text x="120" y="68" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fdf6e3" fontFamily="Fraunces Variable, Georgia, serif">vs</text>
    <text x="120" y="114" textAnchor="middle" fontSize="9" fontWeight="800" letterSpacing="2.5" fill="#7c2d34" fontFamily="Plus Jakarta Sans Variable, system-ui, sans-serif">TOP 10 · 2026</text>
  </svg>
);

export default TopLaguArt;
