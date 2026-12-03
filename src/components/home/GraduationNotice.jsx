/**
 * GraduationNotice — Eli's graduation news, shown above Status Eli.
 *
 * Eli announced her graduation at the theater show "Cara Meminum Ramune"
 * on 3 Dec 2026. This card says only what is confirmed: the date and the
 * show. The graduation show date hasn't been announced yet; when JKT48
 * announces it, update this card and the 'eli-umumkan-kelulusan' article
 * in data/newsArticles.js.
 */

import React from 'react';
import { Link } from 'react-router-dom';

const GraduationNotice = () => (
  <section aria-labelledby="graduation-notice-title" className="px-5 sm:px-6 md:px-12 lg:px-20 pt-8">
    <div className="max-w-7xl mx-auto rounded-3xl border border-[color:var(--retro-burgundy)]/20 bg-[color:var(--retro-cream)] px-6 py-6 md:px-10 md:py-8 shadow-sm">
      <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] mb-3">
        <i className="ri-graduation-cap-line text-base" aria-hidden="true" />
        Kabar dari theater · 3 Desember 2026
      </p>
      <h2
        id="graduation-notice-title"
        className="font-header text-3xl md:text-4xl font-black tracking-tighter leading-tight text-[color:var(--retro-text-primary)] mb-3"
      >
        Eli mengumumkan kelulusannya dari JKT48.
      </h2>
      <p className="max-w-3xl text-sm md:text-base leading-relaxed text-[color:var(--retro-text-secondary)] mb-5">
        Kabar ini Eli sampaikan di pertunjukan{' '}
        <span className="font-bold text-[color:var(--retro-text-primary)]">Cara Meminum Ramune</span>, setlist yang
        sama dengan show ke-300 dan ke-400-nya. Tanggal graduation show belum diumumkan. Armeniaca akan
        mengabarkannya begitu info resmi keluar.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/news/eli-umumkan-kelulusan"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[color:var(--retro-burgundy)] hover:bg-[color:var(--retro-brown-dark)] text-[color:var(--retro-cream)] font-bold text-xs uppercase tracking-widest transition-colors"
        >
          Baca kabarnya <i className="ri-arrow-right-line" aria-hidden="true" />
        </Link>
        <a
          href="#timeline-preview"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[color:var(--retro-burgundy)]/30 text-[color:var(--retro-burgundy)] hover:bg-[color:var(--retro-burgundy)]/8 font-bold text-xs uppercase tracking-widest transition-colors"
        >
          Perjalanan Eli
        </a>
      </div>
    </div>
  </section>
);

export default GraduationNotice;
