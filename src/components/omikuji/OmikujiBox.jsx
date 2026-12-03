/**
 * The wooden omikuji box (SVG), for the Omikuji Lembayung page and its
 * arcade card. Gradient ids come from useId so two boxes never clash; an
 * empty label makes it decorative.
 */

import React, { useId } from 'react';

const OmikujiBox = ({ className = '', label = 'Kotak omikuji kayu' }) => {
  const uid = useId().replace(/:/g, '');
  const wood = `omk-wood-${uid}`;
  const top = `omk-top-${uid}`;
  return (
    <svg viewBox="0 0 132 160" className={className} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <defs>
        <linearGradient id={wood} x1="0" x2="1">
          <stop offset="0" stopColor="#7a4a2a" />
          <stop offset=".5" stopColor="#a86b3f" />
          <stop offset="1" stopColor="#6a3f24" />
        </linearGradient>
        <linearGradient id={top} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#c58b58" />
          <stop offset="1" stopColor="#9a6238" />
        </linearGradient>
      </defs>
      <path d="M14 22 L66 8 L118 22 L118 148 L66 160 L14 148 Z" fill={`url(#${wood})`} />
      <path d="M14 22 L66 8 L118 22 L66 34 Z" fill={`url(#${top})`} />
      <path d="M66 34 L66 160" stroke="#5a341d" strokeWidth="1.5" opacity=".6" />
      <ellipse cx="66" cy="21" rx="7" ry="3" fill="#2a160c" />
      <rect x="44" y="52" width="44" height="86" rx="3" fill="#fbf3df" opacity=".95" />
      <g
        fontFamily='"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif'
        fontWeight="800"
        fontSize="17"
        fill="#b8392a"
        textAnchor="middle"
        lang="ja"
      >
        <text x="66" y="74">お</text>
        <text x="66" y="94">み</text>
        <text x="66" y="114">く</text>
        <text x="66" y="134">じ</text>
      </g>
      <path d="M14 136 L66 148 L118 136" stroke="#b8392a" strokeWidth="6" fill="none" opacity=".9" />
    </svg>
  );
};

export default OmikujiBox;
