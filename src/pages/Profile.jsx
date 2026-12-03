/**
 * Profile Page — full archive of Eli's career, discography, JKT48
 * Fight 2026 placement, and trivia. Four anchored sections share one
 * page so the navbar stays compact. Theater setlist data lives on
 * /schedule (live from the jkt48.com API).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Section from '../components/layout/Section';
import { useGallery } from '../context';
import Seo from '../components/Seo';
import { PAGES } from '../lib/pageMeta';
import MotifBackdrop from '../components/about/MotifBackdrop';
import MemberCard from '../components/profile/MemberCard';
import { SITE_CONFIG } from '../config/siteConfig';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { useCountUp } from '../hooks/useCountUp';
import { useParallax } from '../hooks/useParallax';
import {
  ELI_PROFILE_SECTIONS,
  ELI_TIMELINE,
  ELI_DISCOGRAPHY,
  ELI_ALBUMS,
  ELI_PROJECTS,
  ELI_FIGHT_2026,
  ELI_TRIVIA,
  ELI_FUN_FACTS,
  ELI_FAVORITE_FOODS,
  ELI_TAGLINES,
} from '../data/eliProfile';

// Stagger reveal helpers — wire useScrollReveal on a list container, then
// compose these on each child so they cascade in once the container hits view.
const STAGGER_STEP_MS = 60;
const staggerStyle = (index, baseDelay = 0) => ({
  transitionDelay: `${baseDelay + index * STAGGER_STEP_MS}ms`,
});
const staggerClass = (visible) =>
  `transition-all duration-700 ease-out ${
    visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
  }`;

// Splits a stat value like "350+", "6+ Tahun", "Dream" into a number to
// animate plus the surrounding text. Pure-text values are passed through
// without animation.
const parseStatValue = (raw) => {
  const match = String(raw).match(/^(\D*)(\d+)(.*)$/);
  if (!match) return { number: null, prefix: '', suffix: String(raw) };
  return { number: parseInt(match[2], 10), prefix: match[1], suffix: match[3] };
};

const AnimatedStat = ({ value, start, duration = 1400 }) => {
  const { number, prefix, suffix } = parseStatValue(value);
  const animated = useCountUp(number ?? 0, { start: start && number !== null, duration });
  if (number === null) return <>{value}</>;
  return (
    <>
      {prefix}
      {animated.toLocaleString('id-ID')}
      {suffix}
    </>
  );
};

const ProfilePage = () => {
  const eli = SITE_CONFIG.eli;
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef(null);
  const tabScrollRef = useRef(null);
  // Right-edge chevron cue — auto-hide saat tab strip udah di-scroll ke end
  // (chevron pointing right loses meaning kalau gak ada lagi tab kanan).
  const [canScrollRight, setCanScrollRight] = useState(false);
  // First-visit swipe pill — sekali show per device, dismiss otomatis setelah
  // 3 detik ATAU first scroll movement. LocalStorage flag persist.
  const [showSwipeHint, setShowSwipeHint] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      if (localStorage.getItem('armeniaca.profile.swipe-hint-dismissed') === '1') {
        return false;
      }
    } catch {
      /* noop */
    }
    return window.matchMedia('(max-width: 767px)').matches;
  });

  // Tab state driven by URL hash. Sebelumnya scroll-anchor + IntersectionObserver
  // (semua section render & scroll continous). Sekarang true tabs: cuma 1 section
  // visible, sisanya display:none. Hash di URL jadi source of truth — direct
  // deep-link (/profile#discography) atau browser back/forward auto-buka tab yg
  // benar via useEffect sync.
  const validIds = useMemo(
    () => new Set(ELI_PROFILE_SECTIONS.map((s) => s.id)),
    []
  );
  const initialHash = (location.hash || '').replace('#', '');
  const [activeSection, setActiveSection] = useState(
    validIds.has(initialHash) ? initialHash : ELI_PROFILE_SECTIONS[0].id
  );

  // Sync URL hash → active tab (handle browser back/forward, also handles
  // first-mount deep-link). A hash naming something inside a tab
  // (/profile#project-revoice, from "Baru di Armeniaca") opens that tab and
  // scrolls to it: every panel is rendered, only hidden, so the element is
  // there to find. Invalid/empty hash defaults ke first section.
  useEffect(() => {
    const cleanHash = (location.hash || '').replace('#', '');
    const anchorTab = cleanHash && !validIds.has(cleanHash)
      ? document.getElementById(cleanHash)?.closest('[role="tabpanel"]')?.id.replace(/^section-/, '')
      : null;
    const next = validIds.has(cleanHash)
      ? cleanHash
      : validIds.has(anchorTab) ? anchorTab : ELI_PROFILE_SECTIONS[0].id;
    if (next !== activeSection) {
      setActiveSection(next);
    } else if (next === anchorTab) {
      // Runs again once the tab is showing (activeSection changed).
      document.getElementById(cleanHash)?.scrollIntoView({ block: 'start' });
    }
  }, [location.hash, validIds, activeSection]);

  // Track tab strip scroll position — hide right chevron saat user udah scroll
  // ke ujung kanan (gak ada lagi tab di kanan). Update on scroll + resize.
  useEffect(() => {
    const scroller = tabScrollRef.current;
    if (!scroller) return undefined;
    const update = () => {
      const { scrollLeft, scrollWidth, clientWidth } = scroller;
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
    };
    update();
    scroller.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      scroller.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  // Dismiss swipe hint after 3s ATAU first scroll movement, persist flag.
  useEffect(() => {
    if (!showSwipeHint) return undefined;
    const persistDismiss = () => {
      try {
        localStorage.setItem('armeniaca.profile.swipe-hint-dismissed', '1');
      } catch {
        /* noop */
      }
    };
    const timer = setTimeout(() => {
      setShowSwipeHint(false);
      persistDismiss();
    }, 3000);
    const scroller = tabScrollRef.current;
    const onScroll = () => {
      setShowSwipeHint(false);
      persistDismiss();
      clearTimeout(timer);
    };
    if (scroller) {
      scroller.addEventListener('scroll', onScroll, { once: true, passive: true });
    }
    return () => {
      clearTimeout(timer);
      if (scroller) scroller.removeEventListener('scroll', onScroll);
    };
  }, [showSwipeHint]);

  // Tab click: update hash via replace (gak nambah history entry per click),
  // scroll nav strip ke top supaya content section langsung visible di bawahnya.
  // Navbar fixed top (~80px) jadi target scroll = navRef.offsetTop - navbar.
  const handleTabClick = (e, id) => {
    e.preventDefault();
    if (id === activeSection) return;
    setActiveSection(id);
    navigate({ hash: id }, { replace: true });
    if (navRef.current) {
      const navTop =
        navRef.current.getBoundingClientRect().top + window.scrollY;
      const navbarOffset = 80;
      window.scrollTo({ top: navTop - navbarOffset, behavior: 'smooth' });
    }
  };

  const profile = SITE_CONFIG.profile;
  const { images } = useGallery();
  // "Frame Arsip" follows the real archive size instead of a hard-coded number.
  const quickStats = useMemo(
    () =>
      profile.quickStats.map((stat) =>
        stat.label === 'Frame Arsip' && images?.length ? { ...stat, value: `${images.length}+` } : stat,
      ),
    [profile.quickStats, images],
  );
  const { elementRef: statsRef, isVisible: statsVisible } = useScrollReveal({
    threshold: 0.2,
    rootMargin: '0px',
  });
  // Three different parallax rates so the portraits visually decouple as the
  // user scrolls — front frame moves fastest, back frames trail behind.
  const collageOffsetA = useParallax(-0.12);
  const collageOffsetB = useParallax(-0.22);
  const collageOffsetC = useParallax(-0.08);

  return (
    <main className="relative bg-[color:var(--retro-bg-primary)]">
      <Seo
        {...PAGES.profile}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: 'Helisma Putri Kurnia',
          alternateName: 'Eli',
          birthDate: '2000-06-15',
          birthPlace: { '@type': 'Place', name: 'Bandung, Jawa Barat, Indonesia' },
          memberOf: { '@type': 'MusicGroup', name: 'JKT48' },
          image: 'https://www.armeniaca.online/archive/img-364.webp',
          url: 'https://www.armeniaca.online/profile',
          sameAs: [
            'https://www.instagram.com/jkt48.eli/',
            'https://x.com/H_EliJKT48',
            'https://www.tiktok.com/@elijkt48',
          ],
        }}
      />
      {/* Ambient motif backdrop — 20 themed glyphs (apricot, blossom, butterfly,
          ribbon, leaf, bug, ice, star, split apricot) drifting softly behind
          the page content. Decorative only; aria-hidden + pointer-events-none. */}
      <MotifBackdrop count={150} seed="profile-2026" />

      {/* Editorial hero — full-bleed photo background + gradient
          overlay, title block left, layered portrait collage right.
          The background photo (img-119) gives the page atmosphere
          without fighting the collage on the right since the gradient
          fades the right side darker behind the collage anchors. */}
      <header
        className="relative pt-32 pb-16 md:pt-40 md:pb-24 px-6 md:px-12 lg:px-20 overflow-hidden"
        style={{
          background:
            'linear-gradient(180deg, var(--retro-brown-dark) 0%, var(--retro-brown-dark) 60%, var(--retro-bg-primary) 100%)',
        }}
      >
        <div className="relative max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 lg:gap-16 items-end">
          <div className="lg:col-span-7">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy-light)] mb-3">
              {profile.edition}
            </p>
            <h1 className="font-header text-4xl sm:text-6xl md:text-7xl lg:text-[110px] font-black tracking-tighter text-[color:var(--retro-cream)] leading-[0.9]">
              {profile.title}
              <br />
              <span className="text-[color:var(--retro-burgundy-light)]">{profile.titleAccent}</span>
            </h1>
            <p className="mt-8 text-base md:text-lg text-[color:var(--retro-cream)]/80 leading-relaxed max-w-2xl">
              {profile.lead.replace('Eli', eli.stageName)}
            </p>

            {/* Stat strip — numeric values count up when the strip enters view */}
            <dl ref={statsRef} className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl">
              {quickStats.map((stat, idx) => (
                <div
                  key={stat.label}
                  style={staggerStyle(idx)}
                  className={`border-l-2 border-[color:var(--retro-burgundy)] pl-3 ${staggerClass(statsVisible)}`}
                >
                  <dd className="font-header text-2xl md:text-3xl font-black text-[color:var(--retro-text-primary)] leading-tight tabular-nums">
                    <AnimatedStat value={stat.value} start={statsVisible} />
                  </dd>
                  <dt className="text-[10px] font-black uppercase tracking-[0.35em] text-[color:var(--retro-text-muted)] mt-1">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Portrait collage — three frames with independent parallax so they
              shift at different rates as the user scrolls (front fastest). */}
          <div className="lg:col-span-5 relative h-[420px] sm:h-[520px] lg:h-[600px] hidden md:block">
            {profile.heroCollage[0] && (
              <div
                style={{ transform: `translate3d(0, ${collageOffsetA}px, 0) rotate(-3deg)` }}
                className="absolute top-0 right-12 w-[55%] aspect-[3/4] rounded-sm overflow-hidden shadow-xl z-10 will-change-transform"
              >
                <img src={profile.heroCollage[0]} alt="Eli JKT48" loading="lazy" className="w-full h-full object-cover" />
              </div>
            )}
            {profile.heroCollage[1] && (
              <div
                style={{ transform: `translate3d(0, ${collageOffsetB}px, 0) rotate(2deg)` }}
                className="absolute top-32 left-0 w-[50%] aspect-[3/4] rounded-sm overflow-hidden shadow-2xl z-20 will-change-transform"
              >
                <img src={profile.heroCollage[1]} alt="Eli JKT48" loading="lazy" className="w-full h-full object-cover" />
              </div>
            )}
            {profile.heroCollage[2] && (
              <div
                style={{ transform: `translate3d(0, ${collageOffsetC}px, 0) rotate(-1deg)` }}
                className="absolute bottom-0 right-0 w-[45%] aspect-[3/4] rounded-sm overflow-hidden shadow-xl z-10 will-change-transform"
              >
                <img src={profile.heroCollage[2]} alt="Eli JKT48" loading="lazy" className="w-full h-full object-cover" />
              </div>
            )}
            {/* Decorative tag */}
            <div className="absolute bottom-2 left-4 z-30 px-3 py-1.5 rounded-full bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] text-[10px] font-black uppercase tracking-[0.3em] shadow-lg">
              Helisma · 2018 — 2026
            </div>
          </div>

          {/* Mobile portrait — single image strip */}
          {profile.heroCollage[0] && (
            <div className="md:hidden relative aspect-[16/10] -mx-6 overflow-hidden">
              <img src={profile.heroCollage[0]} alt="Eli JKT48" loading="lazy" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[color:var(--retro-brown-dark)]/40 to-transparent" />
            </div>
          )}
        </div>
      </header>

      {/* Live profile data from jkt48.com API — official photo,
          team, bio facts, and social links. Updates with the
          schedule scrape (every 6h via GitHub Actions). */}
      <MemberCard />

      {/* Sticky sub-navigation — tab strip, true-tabs mode. Click switches
          active section (not smooth-scroll); inactive sections kept di DOM
          via display:none supaya Googlebot tetep crawl all content. */}
      <nav
        ref={navRef}
        className="sticky top-20 z-30 bg-[color:var(--retro-bg-primary)]/90 backdrop-blur-md border-y border-[color:var(--retro-brown-dark)]/10"
      >
        {/* Edge fades — hint at horizontal scroll on mobile where the
            pills overflow the viewport. Hidden at md+ where every pill
            fits without scrolling. */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[color:var(--retro-bg-primary)] to-transparent md:hidden z-10" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[color:var(--retro-bg-primary)] to-transparent md:hidden z-10" />
        {/* Always-on chevron cue — mobile only, ke-hide auto saat tab strip
            udah di-scroll ke ujung kanan (canScrollRight=false). Pulse subtle. */}
        {canScrollRight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 z-20 md:hidden"
          >
            <i className="ri-arrow-right-s-line text-xl text-[color:var(--retro-burgundy)] animate-pulse" />
          </div>
        )}
        <div ref={tabScrollRef} className="max-w-7xl mx-auto px-4 md:px-12 lg:px-20 overflow-x-auto">
          <ul className="flex items-center gap-1 py-3 min-w-max">
            <li className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)] pr-3 hidden md:block">
              Table of Contents
            </li>
            {ELI_PROFILE_SECTIONS.map((section, idx) => {
              const isActive = activeSection === section.id;
              return (
                <li key={section.id}>
                  <a
                    id={`tab-${section.id}`}
                    href={`#${section.id}`}
                    onClick={(e) => handleTabClick(e, section.id)}
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`section-${section.id}`}
                    className={`
                      inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.22em] transition-all
                      ${
                        isActive
                          ? 'bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] shadow-md'
                          : 'text-[color:var(--retro-text-muted)] hover:text-[color:var(--retro-burgundy)] hover:bg-[color:var(--retro-burgundy)]/5'
                      }
                    `}
                  >
                    <span
                      className={`text-xs font-black ${
                        isActive ? 'text-[color:var(--retro-cream)]/70' : 'text-[color:var(--retro-burgundy)]/60'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <i className={`${section.icon} text-base`} />
                    <span>{section.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        {/* First-visit hint pill — mobile only, auto-dismiss 3s atau on first
            scroll. Positioned absolute below nav (top-full + mt-2). Pointer
            events none supaya gak block tab clicks. */}
        {showSwipeHint && (
          <div
            aria-hidden="true"
            className="md:hidden absolute top-full left-1/2 -translate-x-1/2 mt-2 z-40 pointer-events-none"
          >
            <div className="px-3 py-1.5 rounded-full bg-[color:var(--retro-burgundy)]/90 text-[color:var(--retro-cream)] text-xs font-medium tracking-wide shadow-lg backdrop-blur-sm animate-bounce whitespace-nowrap">
              ← geser untuk lihat semua tab →
            </div>
          </div>
        )}
      </nav>

      {ELI_PROFILE_SECTIONS.map((section) => {
        const useGradient = section.id === 'fight';
        const isActive = section.id === activeSection;
        return (
          // Wrap dgn div + display:none non-active. Render all = SEO friendly
          // (Googlebot tetep liat semua section), tapi user cuma lihat satu.
          // role/aria-* sesuai WAI-ARIA tabpanel pattern.
          <div
            key={section.id}
            id={`section-${section.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${section.id}`}
            hidden={!isActive}
          >
            <Section
              id={section.id}
              padding="lg"
              // Transparent (vs `default`) so the MotifBackdrop shows through
              // — main already paints the cream bg, so this is visually
              // identical except motifs are now visible. Section is left
              // non-positioned so the absolute MotifBackdrop (later sibling
              // in main) paints on top per CSS stacking order.
              background={useGradient ? 'gradient' : 'transparent'}
            >
              <SectionRouter id={section.id} section={section} />
            </Section>
          </div>
        );
      })}
    </main>
  );
};

const SectionRouter = ({ id, section }) => {
  switch (id) {
    case 'timeline':
      return <TimelineSection />;
    case 'fight':
      return <FightSection />;
    case 'discography':
      return <DiscographySection />;
    case 'trivia':
      return <TriviaSection />;
    default:
      return <SectionPlaceholder section={section} />;
  }
};


const SectionOpener = ({ id, title, lead, kicker }) => {
  const idx = ELI_PROFILE_SECTIONS.findIndex((s) => s.id === id);
  const eyebrow = ELI_PROFILE_SECTIONS[idx]?.label || '';
  const { elementRef, isVisible } = useScrollReveal({ threshold: 0.2, rootMargin: '-50px' });
  return (
    <header ref={elementRef} className="relative mb-10 md:mb-14">
      <div className="relative flex items-baseline gap-3 mb-4">
        <span
          className={`text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]/70 tabular-nums transition-all duration-700 ease-out ${
            isVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {String(idx + 1).padStart(2, '0')} · {eyebrow}
        </span>
        {kicker && (
          <span
            style={{ transitionDelay: '200ms' }}
            className={`ml-auto text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)] hidden sm:inline-block transition-all duration-700 ease-out ${
              isVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {kicker}
          </span>
        )}
      </div>
      <h2
        style={{ transitionDelay: '100ms' }}
        className={`font-header text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter text-[color:var(--retro-text-primary)] leading-[0.95] max-w-3xl transition-all duration-1000 ease-out ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        {title}
      </h2>
      {lead && (
        <p
          style={{ transitionDelay: '200ms' }}
          className={`mt-4 text-sm md:text-base text-[color:var(--retro-text-secondary)] leading-relaxed max-w-2xl transition-all duration-1000 ease-out ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
        >
          {lead}
        </p>
      )}
    </header>
  );
};

const TimelineSection = () => {
  // Entry tanpa date pasti (e.g. show-400 belum tercapai) tampilin
  // ellipsis di kolom tahun, bukan "1970" hasil new Date(null).
  const formatYear = (iso) => (iso ? new Date(iso).getFullYear() : '···');
  const { elementRef, isVisible } = useScrollReveal({ threshold: 0.05, rootMargin: '-50px' });
  return (
    <>
      <SectionOpener
        id="timeline"
        title="Dari Gen 7 ke Team Dream."
        lead="Linimasa milestone Eli sejak audisi 2018 hingga penempatan di Team Dream dalam format kompetisi JKT48 Fight 2026."
        kicker={`${ELI_TIMELINE.length} milestones`}
      />

      <ol ref={elementRef} className="space-y-8 md:space-y-0">
        {ELI_TIMELINE.map((event, idx) => {
          const isLast = idx === ELI_TIMELINE.length - 1;
          return (
            <li
              key={event.id}
              style={staggerStyle(idx)}
              className={`grid grid-cols-[80px_1fr] md:grid-cols-[200px_24px_1fr] gap-4 md:gap-0 relative pb-8 md:pb-12 ${staggerClass(isVisible)}`}
            >
              {/* Year column */}
              <div className="md:pr-8 md:text-right md:pt-1">
                <p className="font-header text-3xl md:text-5xl lg:text-6xl font-black text-[color:var(--retro-burgundy)] leading-none tracking-tighter">
                  {formatYear(event.date)}
                </p>
                <p className="text-[10px] md:text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)] mt-2">
                  {event.period}
                </p>
              </div>

              {/* Center rail (desktop only) */}
              <div className="hidden md:flex justify-center relative">
                <span className="absolute top-3 w-3 h-3 rounded-full bg-[color:var(--retro-burgundy)] ring-4 ring-[color:var(--retro-bg-primary)] z-10" />
                {!isLast && (
                  <span className="absolute top-3 bottom-[-3rem] w-px bg-[color:var(--retro-burgundy)]/20" />
                )}
              </div>

              {/* Content card */}
              <div className="md:pl-8">
                {event.badge && (
                  <span className="inline-block px-3 py-1 rounded-full bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)] text-[10px] font-black uppercase tracking-[0.3em] mb-3">
                    {event.badge}
                  </span>
                )}
                <h3 className="font-header text-xl md:text-2xl font-black text-[color:var(--retro-text-primary)] leading-tight mb-2">
                  {event.title}
                </h3>
                <p className="text-sm md:text-base text-[color:var(--retro-text-secondary)] leading-relaxed max-w-xl">
                  {event.body}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
};

const FightSection = () => {
  const { tagline, anniversary, effective, format, team, rivals } = ELI_FIGHT_2026;
  const { elementRef: rosterRef, isVisible: rosterVisible } = useScrollReveal({ threshold: 0.05, rootMargin: '-40px' });
  return (
    <>
      <SectionOpener
        id="fight"
        title={`Team Dream — “${tagline}”`}
        lead={format}
        kicker={`${team.members.length} member · effective ${effective}`}
      />

      {/* Hero card — team summary */}
      <div className="relative overflow-hidden rounded-3xl bg-[color:var(--retro-brown-dark)] text-[color:var(--retro-cream)] p-8 md:p-12 mb-10">
        <div className="relative grid lg:grid-cols-3 gap-8 lg:gap-12">
          <div className="lg:col-span-2">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-gold-light)] mb-3">
              Format Tahun 2026
            </p>
            <h3 className="font-header text-4xl md:text-6xl font-black leading-[0.95] tracking-tighter mb-4">
              {team.name}.
            </h3>
            <p className="text-base md:text-lg text-[color:var(--retro-cream)]/75 leading-relaxed max-w-2xl">
              Eli ditempatkan di {team.name} bersama {team.members.length - 1} member lain. Tim ini diumumkan saat {anniversary} dan resmi berlaku per {effective}.
            </p>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl bg-[color:var(--retro-cream)]/5 border border-[color:var(--retro-cream)]/10 p-5">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-gold-light)] mb-2">
                {team.captainTitle || 'Captain'}
              </p>
              <p className="font-header text-2xl font-black leading-tight mb-1">{team.captain}</p>
              <p className="text-xs text-[color:var(--retro-cream)]/60 leading-relaxed">{team.captainNote}</p>
            </div>
            <div className="rounded-2xl bg-[color:var(--retro-cream)]/5 border border-[color:var(--retro-cream)]/10 p-5">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-gold-light)] mb-2">
                Total Member
              </p>
              <p className="font-header text-2xl font-black leading-tight">
                {team.members.length} <span className="text-sm text-[color:var(--retro-cream)]/60 font-bold">members</span>
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Roster */}
      <div className="mb-10">
        <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)] mb-4">
          Roster Team Dream
        </h3>
        <div ref={rosterRef} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {team.members.map((member, idx) => {
            const isCaptain = member === team.captain;
            const isEli = member === 'Eli';
            return (
              <div
                key={member}
                style={staggerStyle(idx, 0)}
                className={`relative p-4 rounded-xl border text-center ${
                  isEli
                    ? 'bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] border-[color:var(--retro-burgundy)] shadow-lg shadow-[color:var(--retro-burgundy)]/30'
                    : isCaptain
                    ? 'bg-[color:var(--retro-gold-light)]/15 border-[color:var(--retro-gold)]/40 text-[color:var(--retro-text-primary)]'
                    : 'bg-[color:var(--retro-bg-primary)] border-[color:var(--retro-brown-dark)]/15 text-[color:var(--retro-text-primary)] hover:border-[color:var(--retro-burgundy)]/40'
                } ${staggerClass(rosterVisible)}`}
              >
                <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60 mb-1">
                  {String(idx + 1).padStart(2, '0')}
                </p>
                <p className="font-bold text-sm leading-tight">{member}</p>
                {isCaptain && (
                  <span className="mt-2 inline-block text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]">
                    {team.captainTitle || 'Captain'}
                  </span>
                )}
                {isEli && (
                  <span className="mt-2 inline-block text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-cream)]/80">
                    Eli — focus
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Rival teams */}
      <div>
        <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)] mb-4">
          Tim Rival
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {rivals.map((rival) => (
            <div
              key={rival.name}
              className="p-5 rounded-2xl border-2 border-dashed border-[color:var(--retro-brown-dark)]/15 bg-[color:var(--retro-bg-primary)]"
            >
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] mb-2">
                Rival
              </p>
              <p className="font-header text-2xl font-black text-[color:var(--retro-text-primary)] tracking-tight mb-1">
                {rival.name}
              </p>
              <p className="text-sm text-[color:var(--retro-text-secondary)]">{rival.note}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

const DiscographySection = () => {
  const confirmed = ELI_DISCOGRAPHY.filter((entry) => !entry.placeholder);
  const placeholders = ELI_DISCOGRAPHY.filter((entry) => entry.placeholder);
  const totalAlbumTracks = ELI_ALBUMS.reduce((sum, album) => sum + album.tracks.length, 0);
  const { elementRef: singlesRef, isVisible: singlesVisible } = useScrollReveal({ threshold: 0.05, rootMargin: '-40px' });
  const { elementRef: albumsRef, isVisible: albumsVisible } = useScrollReveal({ threshold: 0.05, rootMargin: '-40px' });
  // Only one roster open at a time. null = all closed.
  const [openSingleKey, setOpenSingleKey] = useState(null);
  const toggleSingle = (key) =>
    setOpenSingleKey((prev) => (prev === key ? null : key));
  return (
    <>
      <SectionOpener
        id="discography"
        title="Single, Album, & Momen Senbatsu."
        lead="Single JKT48 yang melibatkan Eli, proyek vokal REVOICE, dan track-nya di album JKT48. Single masih dalam kurasi; album sudah lengkap berdasarkan participation list."
        kicker={`${confirmed.length} single · ${ELI_PROJECTS.length} proyek · ${ELI_ALBUMS.length} album · ${totalAlbumTracks} track`}
      />

      {/* SINGLES */}
      <div ref={singlesRef} className="space-y-4 mb-12">
        <div className="flex items-baseline gap-3 mb-4">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
            Singles
          </p>
          <span className="flex-1 h-px bg-[color:var(--retro-brown-dark)]/10" />
        </div>

        {confirmed.map((entry, idx) => {
          const key = `${entry.title}-${entry.year}`;
          const hasRoster = Boolean(entry.members);
          const isOpen = openSingleKey === key;
          return (
            <article
              key={key}
              style={staggerStyle(idx)}
              className={`relative rounded-2xl border border-[color:var(--retro-brown-dark)]/12 bg-[color:var(--retro-bg-primary)] p-5 md:p-6 ${
                entry.highlight
                  ? 'border-l-4 border-l-[color:var(--retro-burgundy)]'
                  : ''
              } ${staggerClass(singlesVisible)}`}
            >
              {entry.highlight && (
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] mb-3">
                  First Senbatsu
                </p>
              )}
              <div className="flex flex-col gap-3 md:grid md:grid-cols-[120px_1fr_auto] md:gap-6 md:items-center">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
                    {entry.type}
                  </p>
                  <p className="font-header text-2xl font-black text-[color:var(--retro-burgundy)] tracking-tight">
                    {entry.year}
                  </p>
                </div>
                <div className="min-w-0">
                  <h3 className="font-header text-xl md:text-2xl font-black text-[color:var(--retro-text-primary)] leading-tight">
                    {entry.title}
                  </h3>
                  {entry.campaignTagline && (
                    <span className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)] text-[10px] font-black uppercase tracking-[0.3em]">
                      <i className="ri-megaphone-line text-sm" />
                      Tagline Kampanye · {entry.campaignTagline}
                    </span>
                  )}
                  {entry.note && (
                    <p className="mt-2 text-sm text-[color:var(--retro-text-secondary)]">
                      {entry.note}
                    </p>
                  )}
                </div>
                <div className="md:text-right">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)] mb-1">
                    Posisi
                  </p>
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)] text-xs font-bold uppercase tracking-widest">
                    {entry.position}
                  </span>
                </div>
              </div>
              {hasRoster && (
                <>
                  <button
                    type="button"
                    onClick={() => toggleSingle(key)}
                    aria-expanded={isOpen}
                    aria-controls={`roster-${key}`}
                    className="mt-4 w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[color:var(--retro-burgundy)]/[0.06] hover:bg-[color:var(--retro-burgundy)]/15 border border-[color:var(--retro-burgundy)]/20 transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--retro-burgundy)]/60"
                  >
                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]">
                      {isOpen ? `Tutup ${entry.rosterLabel}` : `Lihat ${entry.rosterLabel}`}
                      <span className="ml-2 text-[color:var(--retro-text-muted)]">
                        · {entry.members.length} member
                      </span>
                    </span>
                    <i
                      className={`ri-arrow-down-s-line text-xl text-[color:var(--retro-burgundy)] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div id={`roster-${key}`}>
                      <MemberRoster members={entry.members} label={entry.rosterLabel} />
                    </div>
                  )}
                </>
              )}
            </article>
          );
        })}

        {placeholders.length > 0 && (
          <div className="mt-6 rounded-2xl border-2 border-dashed border-[color:var(--retro-brown-dark)]/15 bg-[color:var(--retro-burgundy)]/[0.02] p-6 md:p-8">
            <div className="flex flex-col md:flex-row md:items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)] flex items-center justify-center flex-shrink-0">
                <i className="ri-book-open-line text-2xl" />
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] mb-1">
                  Data Single Sedang Dikurasi
                </p>
                <p className="font-bold text-[color:var(--retro-text-primary)] mb-1">
                  Single JKT48 lainnya yang melibatkan Eli akan ditambah secara bertahap.
                </p>
                <p className="text-sm text-[color:var(--retro-text-secondary)]">
                  {placeholders.map((p) => p.year).join(' · ')} — entri akan dilengkapi setelah posisi per single terverifikasi.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PROJECTS — REVOICE vocal project */}
      {ELI_PROJECTS.map((project) => (
        <section key={project.id} id={`project-${project.id}`} aria-labelledby={`project-${project.id}-title`} className="mb-12 scroll-mt-40">
          <div className="flex items-baseline gap-3 mb-4">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
              Vocal Project
            </p>
            <span className="flex-1 h-px bg-[color:var(--retro-brown-dark)]/10" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]">
              Eli di {project.eliCount} dari {project.totalEpisodes} episode
            </span>
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="rounded-2xl bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] p-6 md:p-7 flex flex-col">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-gold-light)] inline-flex items-center gap-2">
                <i className="ri-mic-2-line text-sm" aria-hidden="true" /> Tentang {project.title}
              </p>
              <h3 id={`project-${project.id}-title`} className="mt-2 font-header text-3xl md:text-4xl font-black tracking-tighter leading-none">
                {project.title}
              </h3>
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-[color:var(--retro-cream)]/70">
                {project.subtitle} · {project.year}
              </p>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[color:var(--retro-cream)]/85">
                {project.about.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
              </div>
              <a
                href={project.source}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto pt-5 text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-gold-light)] hover:underline"
              >
                Pengumuman resmi JKT48 ↗
              </a>
            </div>
            <ol className="grid gap-3">
              {project.episodes.map((ep, idx) => (
                <li key={ep.url}>
                  <a
                    href={ep.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-4 rounded-2xl border border-[color:var(--retro-brown-dark)]/12 bg-[color:var(--retro-bg-primary)] p-4 md:p-5 hover:border-[color:var(--retro-burgundy)]/40 transition-colors"
                  >
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)] group-hover:bg-[color:var(--retro-burgundy)] group-hover:text-[color:var(--retro-cream)] transition-colors">
                      <i className="ri-play-fill text-xl" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
                        Episode Eli #{idx + 1} · {formatRevoiceDate(ep.date)}
                      </span>
                      <span className="mt-1 block font-header text-lg md:text-xl font-black leading-tight text-[color:var(--retro-text-primary)]">
                        {ep.song}
                      </span>
                      <span className="mt-1.5 flex flex-wrap gap-1.5">
                        {ep.members.map((m) => (
                          <span
                            key={m}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              m === 'Helisma Putri'
                                ? 'bg-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)]'
                                : 'bg-[color:var(--retro-brown-dark)]/[0.06] text-[color:var(--retro-text-secondary)]'
                            }`}
                          >
                            {m}
                          </span>
                        ))}
                      </span>
                    </span>
                    <span className="sr-only">(tonton di YouTube, tab baru)</span>
                  </a>
                </li>
              ))}
              <li className="text-[10px] font-bold uppercase tracking-[0.2em] text-[color:var(--retro-text-muted)]">
                Data per {formatRevoiceDate(project.asOf)} · dari deskripsi video resmi JKT48
              </li>
            </ol>
          </div>
        </section>
      ))}

      {/* ALBUMS */}
      <div ref={albumsRef}>
        <div className="flex items-baseline gap-3 mb-5">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
            Album Participations
          </p>
          <span className="flex-1 h-px bg-[color:var(--retro-brown-dark)]/10" />
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]">
            {totalAlbumTracks} tracks
          </span>
        </div>

        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 -mx-4 sm:mx-0 px-4 sm:px-0 overflow-x-auto sm:overflow-visible snap-x snap-mandatory sm:snap-none">
          {ELI_ALBUMS.map((album, idx) => (
            <article
              key={album.title}
              style={staggerStyle(idx, 100)}
              className={`group relative rounded-2xl border border-[color:var(--retro-brown-dark)]/15 bg-[color:var(--retro-bg-primary)] p-6 hover:border-[color:var(--retro-burgundy)]/40 flex flex-col flex-shrink-0 w-[80%] sm:w-auto snap-center ${staggerClass(albumsVisible)}`}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <span className="px-2.5 py-1 rounded-full bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)] text-[10px] font-black uppercase tracking-[0.3em]">
                  Album Participation
                </span>
                {album.year && (
                  <span className="font-header text-xl font-black text-[color:var(--retro-burgundy)]">
                    {album.year}
                  </span>
                )}
              </div>
              <h3 className="font-header text-xl md:text-2xl font-black text-[color:var(--retro-text-primary)] leading-tight tracking-tight mb-1">
                {album.title}
              </h3>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)] mb-4">
                {album.tracks.length} track{album.tracks.length === 1 ? '' : 's'} dengan Eli
              </p>
              <ul className="space-y-2 mt-auto pt-4 border-t border-[color:var(--retro-brown-dark)]/10">
                {album.tracks.map((track, idx) => (
                  <li
                    key={track.song}
                    className="flex items-baseline gap-3 text-sm font-bold text-[color:var(--retro-text-primary)] leading-snug"
                  >
                    <span className="flex-shrink-0 text-xs font-black text-[color:var(--retro-burgundy)]/60 tracking-widest pt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{track.song}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </>
  );
};

const revoiceDateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const formatRevoiceDate = (ymd) => revoiceDateFmt.format(new Date(`${ymd}T00:00:00Z`));

const MemberRoster = ({ members, label = 'Roster' }) => {
  const eli = members.find((m) => m.isEli);
  const fmt = (n) => n.toLocaleString('id-ID');
  return (
    <div className="mt-5 pt-5 border-t border-[color:var(--retro-brown-dark)]/10">
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
          {label} ({members.length} member)
        </p>
        {eli && (
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-[color:var(--retro-burgundy)]">
            Eli #{eli.rank} · {fmt(eli.votes)} votes · {eli.status}
          </p>
        )}
      </div>
      <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {members.map((m) => (
          <li
            key={m.name}
            className={`flex items-center gap-3 p-2.5 rounded-lg border ${
              m.isEli
                ? 'bg-[color:var(--retro-burgundy)] border-[color:var(--retro-burgundy)] text-[color:var(--retro-cream)] shadow-md shadow-[color:var(--retro-burgundy)]/20'
                : 'bg-[color:var(--retro-bg-primary)] border-[color:var(--retro-brown-dark)]/10'
            }`}
          >
            <span
              className={`flex-shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-xs font-black tabular-nums ${
                m.isEli
                  ? 'bg-[color:var(--retro-cream)]/20 text-[color:var(--retro-cream)]'
                  : 'bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)]'
              }`}
            >
              {String(m.rank).padStart(2, '0')}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-bold leading-tight truncate ${m.isEli ? '' : 'text-[color:var(--retro-text-primary)]'}`}>
                {m.name}
              </p>
              <p className={`text-[10px] font-black uppercase tracking-[0.25em] mt-0.5 ${
                m.isEli ? 'text-[color:var(--retro-cream)]/70' : 'text-[color:var(--retro-text-muted)]'
              }`}>
                {m.group} · {fmt(m.votes)}
                {m.position ? ` · ${m.position}` : ''}
              </p>
            </div>
            <span
              className={`flex-shrink-0 text-[10px] font-black uppercase tracking-[0.2em] px-1.5 py-0.5 rounded ${
                m.status === 'NEW'
                  ? m.isEli
                    ? 'bg-[color:var(--retro-cream)]/15 text-[color:var(--retro-cream)]'
                    : 'bg-[color:var(--retro-gold-light)]/30 text-[color:var(--retro-burgundy)]'
                  : m.isEli
                    ? 'bg-[color:var(--retro-cream)]/15 text-[color:var(--retro-cream)]'
                    : 'bg-[color:var(--retro-brown-dark)]/10 text-[color:var(--retro-text-muted)]'
              }`}
            >
              {m.status}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
};

const TriviaSection = () => {
  const eli = SITE_CONFIG.eli;
  // Catchphrase tile portrait — face is upper-left in the source frame, so
  // object-position is biased to keep it visible above the gradient overlay
  // both in the square (mobile) and 2:1 (lg) crops.
  // Feature photo dgn picture element fallback (avif → webp → jpg).
  // Sebelumnya pakai img-019.jpg langsung, kadang gak ke-load (mungkin
  // path/cache). Picture fallback lebih robust + smaller modern format.
  const featurePhotoBase = '/archive/img-019';
  const { elementRef: idRef, isVisible: idVisible } = useScrollReveal({ threshold: 0.05, rootMargin: '-40px' });
  const { elementRef: funRef, isVisible: funVisible } = useScrollReveal({ threshold: 0.05, rootMargin: '-40px' });
  return (
    <>
      <SectionOpener
        id="trivia"
        title="Yang Sering Ditanyakan."
        lead="Data ringan tentang Eli yang sering muncul di kolom komentar — dari makanan favorit, hewan peliharaan, sampai keluarga roleplay Cangcorang."
        kicker={`${ELI_TRIVIA.length + ELI_FUN_FACTS.length} facts`}
      />

      <div className="space-y-4">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
          Identitas
        </p>
        <div ref={idRef} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 auto-rows-fr">
          {/* Feature catchphrase tile — 2x2 on lg, full-width on smaller */}
          <div
            style={staggerStyle(0)}
            className={`col-span-2 row-span-2 relative aspect-square lg:aspect-auto rounded-2xl overflow-hidden bg-[color:var(--retro-brown-dark)] group ${staggerClass(idVisible)}`}
          >
            <picture>
              <source srcSet={`${featurePhotoBase}.avif`} type="image/avif" />
              <source srcSet={`${featurePhotoBase}.webp`} type="image/webp" />
              <img
                src={`${featurePhotoBase}.jpg`}
                alt={eli.stageName || 'Eli'}
                loading="lazy"
                onError={(e) => {
                  // Fallback chain — kalau img-019 fail, coba img-015
                  if (!e.target.dataset.fallback) {
                    e.target.dataset.fallback = '1';
                    e.target.src = '/archive/img-015.webp';
                  }
                }}
                className="absolute inset-0 w-full h-full object-cover object-[35%_25%] transition-transform duration-700 group-hover:scale-105"
              />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-t from-[color:var(--retro-brown-dark)]/95 via-[color:var(--retro-brown-dark)]/35 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-7 text-[color:var(--retro-cream)]">
              <p className="font-header text-base md:text-lg leading-snug font-medium">
                “{eli.catchphrase}”
              </p>
              <p className="mt-3 text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-gold-light)]/80">
                — {eli.nickname || eli.stageName}
              </p>
            </div>
          </div>
          {ELI_TRIVIA.map((fact, idx) => (
            <div
              key={fact.label}
              style={staggerStyle(idx + 1, 80)}
              className={staggerClass(idVisible)}
            >
              <TriviaCard fact={fact} />
            </div>
          ))}
        </div>
      </div>

      {ELI_TAGLINES.length > 0 && (
        <div className="space-y-4 mt-10">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
              Tagline per Tahun
            </p>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]">
              {ELI_TAGLINES.length} tag
            </p>
          </div>
          <ol className="flex flex-wrap gap-3">
            {ELI_TAGLINES.map((item, idx) => (
              <li
                key={item.year}
                style={staggerStyle(idx)}
                className="px-5 py-3 rounded-2xl border border-[color:var(--retro-brown-dark)]/10 bg-[color:var(--retro-bg-primary)] hover:border-[color:var(--retro-burgundy)]/40 transition-colors"
              >
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)] mb-0.5 tabular-nums">
                  {item.year}
                </p>
                <p className="font-header text-xl md:text-2xl font-black text-[color:var(--retro-burgundy)] tracking-tight leading-tight">
                  {item.tag}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="space-y-4 mt-10">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
          Yang Disukai
        </p>
        <div ref={funRef} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {ELI_FUN_FACTS.map((fact, idx) => (
            <div
              key={fact.label}
              style={staggerStyle(idx)}
              className={staggerClass(funVisible)}
            >
              <TriviaCard fact={fact} accent />
            </div>
          ))}
        </div>
      </div>

      {/* Makanan Favorit section sendiri — pindah dari grid yang
          disukai supaya kerasa featured + chip layout. */}
      <div className="space-y-4 mt-10">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
            Makanan Favorit
          </p>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)]">
            {ELI_FAVORITE_FOODS.items.length} item
          </p>
        </div>
        <div className="rounded-2xl border border-[color:var(--retro-burgundy)]/15 bg-[color:var(--retro-burgundy)]/5 p-5 md:p-6">
          <p
            className="font-header italic text-base md:text-lg text-[color:var(--retro-text-primary)] mb-4 leading-snug"
          >
            <i className="ri-restaurant-line text-[color:var(--retro-burgundy)] mr-2" />
            {ELI_FAVORITE_FOODS.intro}
          </p>
          <ul className="flex flex-wrap gap-2">
            {ELI_FAVORITE_FOODS.items.map((food) => (
              <li
                key={food.name}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[color:var(--retro-bg-primary)] border border-[color:var(--retro-brown-dark)]/15 text-[color:var(--retro-text-primary)] text-xs md:text-sm font-bold hover:border-[color:var(--retro-burgundy)]/45 hover:bg-[color:var(--retro-burgundy)]/5 transition-colors"
              >
                <i className={`${food.icon} text-[color:var(--retro-burgundy)]`} />
                <span>{food.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
};

const TriviaCard = ({ fact, accent = false }) => (
  <div
    className={`group p-5 rounded-2xl border transition-all hover:-translate-y-0.5 ${
      accent
        ? 'bg-[color:var(--retro-burgundy)]/5 border-[color:var(--retro-burgundy)]/15 hover:border-[color:var(--retro-burgundy)]/40'
        : 'bg-[color:var(--retro-bg-primary)] border-[color:var(--retro-brown-dark)]/10 hover:border-[color:var(--retro-burgundy)]/40'
    }`}
  >
    <div className="flex items-start gap-3">
      <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)] flex items-center justify-center group-hover:bg-[color:var(--retro-burgundy)] group-hover:text-[color:var(--retro-cream)] transition-colors">
        <i className={`${fact.icon} text-lg`} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-[color:var(--retro-text-muted)] mb-1">
          {fact.label}
        </p>
        <p className="text-sm font-bold text-[color:var(--retro-text-primary)] leading-snug">
          {fact.value}
        </p>
        {/* iconList — render small icon row di bawah value (e.g.,
            Hobi Utama: dance / ngemil / baca / tidur). */}
        {Array.isArray(fact.iconList) && fact.iconList.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {fact.iconList.map((item, j) => (
              <span
                key={`${fact.label}-icon-${j}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[color:var(--retro-burgundy)]/8 text-[color:var(--retro-burgundy)] text-xs font-bold"
                title={item.name}
              >
                <i className={`${item.icon} text-xs`} />
                <span>{item.name}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
);

const SectionPlaceholder = ({ section }) => (
  <div className="text-center py-16">
    <i className={`${section.icon} text-5xl text-[color:var(--retro-burgundy)]/30 mb-4 inline-block`} />
    <h2 className="font-header text-3xl md:text-4xl font-black tracking-tighter text-[color:var(--retro-text-primary)]">
      {section.label}
    </h2>
    <p className="mt-2 text-sm text-[color:var(--retro-text-muted)]">
      Section dalam pembangunan.
    </p>
  </div>
);

export default ProfilePage;
