import { useEffect, useMemo, useRef, useState } from "react";
import { useTownLockActive } from '../lib/townLock';
import { useLocation, useNavigate } from "react-router-dom";
import { SITE_CONFIG } from "../config/siteConfig";

import { hashToHref, hrefToActiveId } from "../utils/routes";
import { useSolidNavRequested } from "../lib/navTone";

const NAVBAR_HIDDEN_KEY = 'navbar-hidden';

// Pages whose top is light, with no dark hero behind the navbar. The
// transparent navbar (white text and logo, made for dark heroes) can't be
// seen there, so these pages get the solid navbar from the top, as if
// already scrolled.
const LIGHT_TOP_PAGES = [
  /^\/photostrip(\/bareng)?\/?$/,
  /^\/armepack\/?$/,
  /^\/mini-games\/(tebak-momen|irama|lemari|top-lagu|kapan-ini)\/?$/,
  /^\/news\/[^/]+\/?$/,
];

function Navbar() {
  // Mode kunci kota di HP (MobileTownLock): navbar tidak boleh membawa keluar kota.
  const townLock = useTownLockActive();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileExpanded, setMobileExpanded] = useState(null);
  const dropdownRef     = useRef(null);
  const navWrapperRef   = useRef(null);
  const indicatorRef    = useRef(null);
  const itemRefsMap     = useRef({});
  const isFirstIndicator = useRef(true);

  const location = useLocation();
  const navigate = useNavigate();
  // Hide/show navbar manual toggle, persist localStorage. Saat hidden,
  // navbar slide ke atas leaving small tab buat re-show.
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(NAVBAR_HIDDEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggleHidden = () => {
    setHidden((v) => {
      const next = !v;
      try {
        localStorage.setItem(NAVBAR_HIDDEN_KEY, next ? '1' : '0');
      } catch {
        /* storage blocked */
      }
      return next;
    });
  };
  // ArmeniacaTown routes default to navbar-hidden — peta UI udah punya
  // header sendiri (Keluar / Peta Kota / Ulangi gerbang) jadi nav global
  // cuma bikin clutter. User masih bisa re-open via ▾ menu tab.
  const isArmeniacaTownRoute = location.pathname.startsWith('/armeniacaTown');
  const prevWasTownRef = useRef(false);
  useEffect(() => {
    if (isArmeniacaTownRoute && !prevWasTownRef.current) {
      setHidden(true);
    }
    prevWasTownRef.current = isArmeniacaTownRoute;
  }, [isArmeniacaTownRoute]);
  // Lemari Eli = ruang ganti layar penuh dengan header sendiri: nav
  // disembunyikan selama di sana, lalu kembali seperti semula saat keluar.
  const isLemariRoute = location.pathname === '/mini-games/lemari';
  const navBeforeLemariRef = useRef(null);
  useEffect(() => {
    if (isLemariRoute) {
      setHidden((v) => {
        // Hanya keadaan sebelum masuk yang dicatat (efek bisa jalan dua kali).
        if (navBeforeLemariRef.current === null) navBeforeLemariRef.current = v;
        return true;
      });
    } else if (navBeforeLemariRef.current !== null) {
      setHidden(navBeforeLemariRef.current);
      navBeforeLemariRef.current = null;
    }
  }, [isLemariRoute]);
  const activeHash = useMemo(
    () => hrefToActiveId(location.pathname, location.hash),
    [location.pathname, location.hash]
  );

  // Inject era items as children of the Archive dropdown; also drop
  // any child whose availableFromIso hasn't been reached yet so the
  // Photo Frame entry (and any future scheduled entry) stays hidden
  // until launch. mountTimeMs is captured once via useState init so
  // navItems stays memoized across re-renders; if the page sits open
  // across a launch moment, a refresh reveals the entry.
  const [mountTimeMs] = useState(() => Date.now());
  const navItems = useMemo(() => {
    const isAvailable = (child) => {
      if (child.availableFromIso) {
        const launch = new Date(child.availableFromIso).getTime();
        if (Number.isFinite(launch) && mountTimeMs < launch) return false;
      }
      if (child.availableUntilIso) {
        const end = new Date(child.availableUntilIso).getTime();
        if (Number.isFinite(end) && mountTimeMs >= end) return false;
      }
      return true;
    };
    return SITE_CONFIG.navigation.main.map((item) => {
      if (Array.isArray(item.children)) {
        return { ...item, children: item.children.filter(isAvailable) };
      }
      return item;
    });
  }, [mountTimeMs]);

  // Scroll state + progress bar
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(1, y / docHeight) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Auto-expand the section containing the active page when the mobile menu opens
  useEffect(() => {
    if (!open) return;
    const parent = navItems.find(
      (item) =>
        Array.isArray(item.children) &&
        item.children.some((child) => child.hash === activeHash)
    );
    setMobileExpanded(parent?.label ?? null);
  }, [open, activeHash, navItems]);

  // Click-away to close dropdowns
  useEffect(() => {
    if (!openDropdown) return undefined;
    const onDocClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
    };
    const onEsc = (event) => {
      if (event.key === "Escape") setOpenDropdown(null);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, [openDropdown]);

  // Slide the indicator pill to the active desktop nav item
  useEffect(() => {
    const wrapper   = navWrapperRef.current;
    const indicator = indicatorRef.current;
    if (!wrapper || !indicator) return undefined;

    const activeItem = navItems.find((item) => isItemActive(item));
    if (!activeItem) return undefined;

    const li  = itemRefsMap.current[activeItem.label];
    const btn = li?.querySelector('button');
    if (!li || !btn) return undefined;

    const wrapperRect = wrapper.getBoundingClientRect();
    const btnRect     = btn.getBoundingClientRect();
    const props = {
      opacity : 1,
      left    : btnRect.left   - wrapperRect.left,
      top     : btnRect.top    - wrapperRect.top,
      width   : btnRect.width,
      height  : btnRect.height,
    };

    let cancelled = false;
    (async () => {
      const { gsap } = await import('gsap');
      if (cancelled) return;
      if (isFirstIndicator.current) {
        isFirstIndicator.current = false;
        gsap.set(indicator, props);
      } else {
        gsap.to(indicator, { ...props, duration: 0.35, ease: 'power2.inOut' });
      }
    })();
    return () => { cancelled = true; };
  }, [activeHash, navItems, scrolled]);

  // Keyboard navigation for dropdown menus (arrow keys + Home/End).
  const handleMenuKeyDown = (e) => {
    const menu = e.currentTarget.closest('[role="menu"]');
    if (!menu) return;
    const items = [...menu.querySelectorAll('[role="menuitem"]')];
    const idx = items.indexOf(document.activeElement);
    let next = -1;
    if (e.key === 'ArrowDown') next = idx < items.length - 1 ? idx + 1 : 0;
    else if (e.key === 'ArrowUp') next = idx > 0 ? idx - 1 : items.length - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else return;
    e.preventDefault();
    items[next]?.focus();
  };

  const navigateTo = (hash) => {
    // Sentinel hashes that re-open popup modals instead of navigating
    // to a route. Keeps siteConfig data-driven without special-case props.
    const popupEvents = {
      'photo-frame-popup': 'announcement:open',
      'videotron-popup': 'videotron:open',
    };
    if (hash in popupEvents) {
      window.dispatchEvent(new CustomEvent(popupEvents[hash]));
      setOpen(false);
      setOpenDropdown(null);
      return;
    }
    const href = hashToHref(hash);
    const currentHref = `${location.pathname}${location.hash}`;
    if (href === currentHref) {
      // Same target — re-scroll to the element (or top) instead of a no-op nav.
      const id = (location.hash || "").replace("#", "");
      const el = id ? document.getElementById(id) : null;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else {
      navigate(href);
    }
    setOpen(false);
    setOpenDropdown(null);
  };

  const isItemActive = (item) => {
    if (item.hash && item.hash === activeHash) return true;
    if (Array.isArray(item.children)) {
      return item.children.some((child) => child.hash === activeHash);
    }
    return false;
  };

  const solidRequested = useSolidNavRequested();
  const solid = scrolled || solidRequested || LIGHT_TOP_PAGES.some((page) => page.test(location.pathname));
  // The home page opens on cream, with room for a transparent navbar in maroon.
  const onCream = !solid && location.pathname === '/';
  const palette = solid
    ? {
        text: "text-[color:var(--retro-text-primary)]",
        textMuted: "text-[color:var(--retro-text-secondary)]",
        border: "border-[color:var(--retro-brown-dark)]/10",
        pill: "bg-white/85 backdrop-blur-2xl shadow-[0_8px_32px_rgba(61,52,43,0.12)] border-white/40",
        hoverBg: "hover:bg-[color:var(--retro-burgundy)]/10",
        accentText: "text-[color:var(--retro-burgundy)]",
        activeText: "text-white",
        indicator: "var(--retro-burgundy)",
        logo: "var(--retro-text-primary)",
      }
    : onCream
    ? {
        text: "text-[#6d1f2c]",
        textMuted: "text-[#6d1f2c]",
        border: "border-[#6d1f2c]/15",
        pill: "bg-transparent border-transparent",
        hoverBg: "hover:bg-[#6d1f2c]/10",
        accentText: "text-[#6d1f2c]",
        activeText: "text-[#6d1f2c]",
        indicator: "rgba(109, 31, 44, 0.09)",
        logo: "#6d1f2c",
      }
    : {
        text: "text-white",
        textMuted: "text-white/70",
        border: "border-white/15",
        pill: "bg-transparent border-transparent",
        hoverBg: "hover:bg-white/10",
        accentText: "text-white",
        activeText: "text-white",
        indicator: "rgba(255,255,255,0.15)",
        logo: "white",
      };

  // Wrapped menutup satu layar penuh dan punya tombol tutup sendiri.
  if (townLock || location.pathname === '/wrapped-2026') return null;
  return (
    <>
      {/* Re-show tab — render saat navbar hidden. Small clickable strip
          di top-center. */}
      {hidden && (
        <button
          type="button"
          onClick={toggleHidden}
          className="fixed top-0 left-1/2 -translate-x-1/2 z-[101] px-4 py-1 rounded-b-lg bg-black/60 backdrop-blur-sm border-x border-b border-white/15 text-white/65 hover:text-white hover:bg-black/80 text-[10px] tracking-[0.3em] uppercase transition"
          aria-label="Tampilkan menu"
          title="Tampilkan menu"
        >
          <i className="ri-arrow-down-s-line align-middle" /> menu
        </button>
      )}
      <nav
        className={`fixed top-0 z-[100] w-full transition-transform duration-300 ease-out ${
          scrolled ? "py-3" : "py-5"
        } ${hidden ? "-translate-y-full" : "translate-y-0"}`}
        style={{
          transitionProperty: 'transform, padding',
          transitionDuration: '300ms, 500ms',
        }}
      >
        <div className={`container-custom transition-[max-width,padding] duration-500 ${onCream ? 'is-screen-wide' : ''}`}>
          <div
            ref={dropdownRef}
            className={`relative flex items-center justify-between gap-4 px-5 py-2.5 rounded-full border transition-all duration-500 ${palette.pill}`}
          >
            {/* Logo — CSS mask renders the white wordmark in any color so it
                adapts to the solid (cream bg) vs transparent (dark hero)
                navbar states. The PNG provides the shape; backgroundColor
                provides the tint. data-keep-clear, here and on the menu:
                the home page's blossoms stay off these (apricotHero). */}
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault();
                navigateTo("home");
              }}
              aria-label="Armeniaca — Home"
              className="group flex items-center gap-3 flex-shrink-0"
              data-keep-clear
            >
              <div
                role="img"
                aria-label="Armeniaca wordmark"
                className="h-8 md:h-10 transition-colors duration-500"
                style={{
                  aspectRatio: "2481 / 943",
                  maskImage: "url(/logo-armeniaca-760.webp)",
                  WebkitMaskImage: "url(/logo-armeniaca-760.webp)",
                  maskSize: "contain",
                  WebkitMaskSize: "contain",
                  maskRepeat: "no-repeat",
                  WebkitMaskRepeat: "no-repeat",
                  maskPosition: "center",
                  WebkitMaskPosition: "center",
                  backgroundColor: palette.logo,
                }}
              />
              {/* Tagline only on mid-size screens; on lg+ the six menu
                  items need the room (it's already in the logo + footer).
                  On a phone held sideways it would lie over Eli on the home page. */}
              <span
                className={`hidden md:inline-block lg:hidden ${onCream ? 'landscape:hidden' : ''} text-[10px] font-black uppercase tracking-[0.3em] opacity-60 ${palette.text}`}
              >
                {SITE_CONFIG.branding.tagline}
              </span>
            </a>

            {/* Desktop menu */}
            <div ref={navWrapperRef} className="hidden lg:flex items-center gap-1 relative" data-keep-clear>
              {/* Sliding active indicator — GSAP positions this behind the active button */}
              <div
                ref={indicatorRef}
                aria-hidden="true"
                className={`absolute rounded-full pointer-events-none z-0 ${onCream ? '' : 'shadow-md'}`}
                style={{
                  backgroundColor: palette.indicator,
                  opacity: 0, top: 0, left: 0, width: 0, height: 0,
                }}
              />
              <ul className="flex items-center gap-1 relative z-10">
              {navItems.map((item) => {
                const hasChildren = Array.isArray(item.children) && item.children.length > 0;
                const active = isItemActive(item);
                const dropOpen = openDropdown === item.label;

                if (!hasChildren) {
                  return (
                    <li key={item.label} ref={(el) => { itemRefsMap.current[item.label] = el; }}>
                      <button
                        type="button"
                        onClick={() => navigateTo(item.hash)}
                        className={`
                          relative z-10 inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-black uppercase tracking-[0.18em] transition-all
                          ${active
                            ? palette.activeText
                            : `${palette.textMuted} ${palette.hoverBg} hover:${palette.text}`}
                        `}
                      >
                        {item.label}
                      </button>
                    </li>
                  );
                }

                return (
                  <li key={item.label} className="relative" ref={(el) => { itemRefsMap.current[item.label] = el; }}>
                    <button
                      type="button"
                      aria-expanded={dropOpen}
                      aria-haspopup="menu"
                      onClick={() =>
                        setOpenDropdown((current) => (current === item.label ? null : item.label))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowDown' && !dropOpen) {
                          e.preventDefault();
                          setOpenDropdown(item.label);
                          requestAnimationFrame(() => {
                            const menu = e.currentTarget.parentElement?.querySelector('[role="menu"]');
                            menu?.querySelector('[role="menuitem"]')?.focus();
                          });
                        }
                      }}
                      className={`
                        relative z-10 inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-black uppercase tracking-[0.18em] transition-all
                        ${active
                          ? palette.activeText
                          : dropOpen
                            ? "bg-[color:var(--retro-burgundy)] text-white shadow-md"
                            : `${palette.textMuted} ${palette.hoverBg} hover:${palette.text}`}
                      `}
                    >
                      {item.label}
                      <i
                        className={`ri-arrow-down-s-line text-base transition-transform ${
                          dropOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {dropOpen && (
                      <div
                        role="menu"
                        className="absolute left-1/2 top-full mt-3 -translate-x-1/2 w-[320px] rounded-2xl bg-white shadow-[0_24px_64px_rgba(61,52,43,0.18)] border border-[color:var(--retro-brown-dark)]/10 p-2 origin-top animate-[fadeIn_0.18s_ease-out]"
                      >
                        {item.hash && (
                          <button
                            type="button"
                            role="menuitem"
                            tabIndex={0}
                            onKeyDown={handleMenuKeyDown}
                            onClick={() => navigateTo(item.hash)}
                            className="w-full flex items-center justify-between gap-3 px-3 py-2 mb-1 rounded-xl text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] hover:bg-[color:var(--retro-burgundy)]/5"
                          >
                            <span>Buka {item.label}</span>
                            <i className="ri-arrow-right-up-line text-base" />
                          </button>
                        )}
                        <div className="grid gap-1 max-h-[60vh] overflow-y-auto">
                          {item.children.map((child) => (
                            <button
                              key={`${item.label}-${child.hash}`}
                              type="button"
                              role="menuitem"
                              tabIndex={0}
                              onKeyDown={handleMenuKeyDown}
                              onClick={() => navigateTo(child.hash)}
                              className={`
                                group flex items-start gap-3 px-3 py-3 rounded-xl text-left transition-colors
                                ${child.hash === activeHash
                                  ? "bg-[color:var(--retro-burgundy)]/10"
                                  : "hover:bg-[color:var(--retro-burgundy)]/5"}
                              `}
                            >
                              {child.icon && (
                                <span className="flex-shrink-0 w-9 h-9 rounded-lg bg-[color:var(--retro-burgundy)]/10 text-[color:var(--retro-burgundy)] flex items-center justify-center group-hover:bg-[color:var(--retro-burgundy)] group-hover:text-white transition-colors">
                                  <i className={`${child.icon} text-base`} />
                                </span>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="font-bold text-sm text-[color:var(--retro-text-primary)] leading-tight">
                                  {child.label}
                                </p>
                                {child.description && (
                                  <p className="text-xs text-[color:var(--retro-text-muted)] mt-0.5 leading-snug">
                                    {child.description}
                                  </p>
                                )}
                              </div>
                              {child.hash === activeHash && (
                                <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-[color:var(--retro-burgundy)] mt-2" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
              </ul>
            </div>

            {/* Hide navbar toggle — desktop only (on phones it sat in the
                middle of the header and read as a glitch). Re-show via the
                "▾ menu" tab. */}
            <button
              type="button"
              onClick={toggleHidden}
              className={`hidden lg:flex flex-shrink-0 w-8 h-8 rounded-full items-center justify-center opacity-60 hover:opacity-100 ${palette.text} ${palette.hoverBg} transition`}
              data-keep-clear
              aria-label="Sembunyikan menu"
              title="Sembunyikan menu"
            >
              <i className="ri-arrow-up-s-line text-lg leading-none" />
            </button>
            {/* Mobile hamburger */}
            <button
              type="button"
              className={`lg:hidden text-2xl ${palette.text} transition-colors`}
              data-keep-clear
              onClick={() => setOpen((current) => !current)}
              aria-label={open ? "Tutup menu" : "Buka menu"}
              aria-expanded={open}
            >
              <i className={open ? "ri-close-fill" : "ri-menu-4-fill"} />
            </button>
          </div>
        </div>

        {/* Scroll progress bar — scaleX instead of width for GPU-composited
             animation; gradient burgundy→gold matches retro palette. Fades
             in/out with the scrolled state instead of mount/unmount. */}
        <div
          className="absolute bottom-0 left-0 right-0 h-[2px] transition-opacity duration-300"
          style={{ opacity: scrolled ? 1 : 0 }}
        >
          <div
            className="h-full w-full origin-left"
            style={{
              transform: `scaleX(${progress})`,
              transition: 'transform 200ms cubic-bezier(0.25, 1, 0.5, 1)',
              background: 'linear-gradient(90deg, var(--retro-burgundy), var(--retro-gold))',
            }}
          />
        </div>
      </nav>

      {/* Mobile menu — only mounted when open, slides in from the right */}
      {open && (
        <>
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[110] bg-[color:var(--retro-brown-dark)]/60 backdrop-blur-sm lg:hidden animate-[fadeIn_0.25s_ease-out]"
          />
          {/* Panel */}
          <aside
            className="fixed top-0 right-0 bottom-0 z-[120] w-[min(92vw,400px)] bg-[color:var(--retro-bg-primary)] shadow-2xl lg:hidden flex flex-col animate-[slideInRight_0.3s_ease-out]"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[color:var(--retro-brown-dark)]/10">
              <span className="font-header text-lg font-black tracking-tighter text-[color:var(--retro-text-primary)]">
                {SITE_CONFIG.branding.fullName}
                <span className="text-[color:var(--retro-burgundy)]">.</span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup menu"
                className="w-9 h-9 rounded-full bg-[color:var(--retro-brown-dark)]/5 hover:bg-[color:var(--retro-brown-dark)]/10 flex items-center justify-center text-[color:var(--retro-text-primary)] text-xl"
              >
                <i className="ri-close-line" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-6">
              <ul className="space-y-1">
                {navItems.map((item) => {
                  const hasChildren = Array.isArray(item.children) && item.children.length > 0;
                  const expanded = mobileExpanded === item.label;
                  const active = isItemActive(item);
                  return (
                    <li key={item.label}>
                      {hasChildren ? (
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() =>
                            setMobileExpanded((current) =>
                              current === item.label ? null : item.label
                            )
                          }
                          className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-left transition-colors ${
                            active
                              ? "bg-[color:var(--retro-burgundy)] text-white"
                              : "text-[color:var(--retro-text-primary)] hover:bg-[color:var(--retro-burgundy)]/5"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            {item.icon && (
                              <i
                                className={`${item.icon} text-lg ${
                                  active ? "opacity-90" : "opacity-70"
                                }`}
                              />
                            )}
                            <span className="font-header text-base font-black tracking-tight">
                              {item.label}
                            </span>
                          </span>
                          <i
                            className={`ri-arrow-down-s-line text-base transition-transform ${
                              expanded ? "rotate-180" : ""
                            } ${active ? "opacity-90" : "opacity-50"}`}
                          />
                        </button>
                      ) : (
                        item.hash && (
                          <button
                            type="button"
                            onClick={() => navigateTo(item.hash)}
                            className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-left transition-colors ${
                              item.hash === activeHash
                                ? "bg-[color:var(--retro-burgundy)] text-white"
                                : "text-[color:var(--retro-text-primary)] hover:bg-[color:var(--retro-burgundy)]/5"
                            }`}
                          >
                            <span className="flex items-center gap-3">
                              {item.icon && <i className={`${item.icon} text-lg opacity-70`} />}
                              <span className="font-header text-base font-black tracking-tight">
                                {item.label}
                              </span>
                            </span>
                            <i className="ri-arrow-right-line text-base opacity-50" />
                          </button>
                        )
                      )}
                      {hasChildren && expanded && (
                        <ul className="mt-1 ml-3 pl-3 border-l border-[color:var(--retro-brown-dark)]/10 space-y-1 animate-[fadeIn_0.18s_ease-out]">
                          {item.hash && (
                            <li>
                              <button
                                type="button"
                                onClick={() => navigateTo(item.hash)}
                                className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-burgundy)] hover:bg-[color:var(--retro-burgundy)]/5"
                              >
                                <span>Buka {item.label}</span>
                                <i className="ri-arrow-right-up-line text-base" />
                              </button>
                            </li>
                          )}
                          {item.children.map((child) => (
                            <li key={`m-${item.label}-${child.hash}`}>
                              <button
                                type="button"
                                onClick={() => navigateTo(child.hash)}
                                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                                  child.hash === activeHash
                                    ? "bg-[color:var(--retro-burgundy)]/15 text-[color:var(--retro-burgundy)] font-bold"
                                    : "text-[color:var(--retro-text-secondary)] hover:bg-[color:var(--retro-burgundy)]/5 hover:text-[color:var(--retro-burgundy)]"
                                }`}
                              >
                                <p className="font-bold leading-tight">{child.label}</p>
                                {child.description && (
                                  <p className="text-xs text-[color:var(--retro-text-muted)] mt-0.5">
                                    {child.description}
                                  </p>
                                )}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>

            <footer className="px-6 py-5 border-t border-[color:var(--retro-brown-dark)]/10">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--retro-text-muted)]">
                {SITE_CONFIG.branding.name} · {SITE_CONFIG.branding.tagline}
              </p>
            </footer>
          </aside>
        </>
      )}
    </>
  );
}

export default Navbar;
