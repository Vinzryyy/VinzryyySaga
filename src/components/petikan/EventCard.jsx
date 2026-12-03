/**
 * The face of an ArmePack event card: Arme's art over a big gold numeral
 * we draw ourselves (never an official logo), with the event label.
 * `locked` shows the empty slot for an event that wasn't won.
 */

import React from 'react';

const EventCard = ({ card, owned = true, note = null, size = 'md' }) => {
  const w = size === 'lg' ? 'w-56 sm:w-64' : 'w-36 sm:w-40';
  return (
    <figure className={`${w} shrink-0`}>
      <div
        className={`relative aspect-[5/7] overflow-hidden rounded-2xl border-2 shadow-lg ${owned ? 'border-[#c8952a]' : 'border-dashed border-[color:var(--retro-brown-dark)]/25'}`}
        style={{
          background: owned
            ? 'radial-gradient(120% 90% at 50% 20%, #fff4d6 0%, #f3cf7a 45%, #b8862a 100%)'
            : 'repeating-linear-gradient(45deg, rgba(140,100,60,0.06) 0 2px, transparent 2px 10px), #faf3e6',
        }}
      >
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-[6%] text-center leading-none select-none"
          style={{
            fontFamily: '"Fraunces Variable", Georgia, serif',
            fontWeight: 900,
            fontSize: size === 'lg' ? '9rem' : '5.5rem',
            color: owned ? 'rgba(124,45,52,0.22)' : 'rgba(92,74,58,0.12)',
            letterSpacing: '-0.04em',
          }}
        >
          {card.frame}
        </span>
        {owned ? (
          <img src={card.image} alt={`Kartu edisi ${card.title}`} loading="lazy" className="absolute inset-x-[8%] bottom-[18%] top-[16%] h-auto w-[84%] object-contain drop-shadow-md" />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-3xl text-[color:var(--retro-brown-dark)]/30" aria-hidden="true">
            <i className="ri-lock-2-line" />
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-[color:var(--retro-burgundy)]/92 px-2 py-1.5 text-center text-[9px] font-black uppercase tracking-[0.18em] text-[color:var(--retro-cream)]">
          {card.label}
        </span>
        <span className="absolute left-2 top-2 rounded-full bg-[color:var(--retro-burgundy)] px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.2em] text-[color:var(--retro-cream)]">
          Edisi event
        </span>
      </div>
      <figcaption className="mt-2 text-center">
        <span className="block font-header text-sm font-black text-[color:var(--retro-text-primary)]">{card.title}</span>
        {note && <span className="mt-0.5 block text-[11px] leading-snug text-[color:var(--retro-text-secondary)]">{note}</span>}
      </figcaption>
    </figure>
  );
};

export default EventCard;
