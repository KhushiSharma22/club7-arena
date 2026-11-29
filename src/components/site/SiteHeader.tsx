"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import FixtureOverlay from "./FixtureOverlay";

/**
 * The journeys the site actually offers, visible directly rather than
 * hidden inside one "Play" dropdown that used to bundle sports,
 * academy and events together under a label that didn't describe half
 * of what was in it.
 */
const NAV_LINKS = [
  { label: "Coaching", href: "/academy" },
  { label: "Find Us", href: "/location" },
];

/** Group Events has no hub page of its own — every occasion is its own
 * page, so the nav link is a menu straight to the three of them rather
 * than a stop-off page that just repeats these same three links. */
const EVENTS_LINKS = [
  { label: "All Events", href: "/events" },
  { label: "Birthday Scenes", href: "/events/birthday" },
  { label: "Team Days", href: "/events/corporate" },
  { label: "Tournaments", href: "/events/tournament" },
];

function GroupEventsMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isEventsPage = pathname.startsWith("/events");

  // The dropdown sits a few pixels below the button (top-full + mt-3),
  // so moving the cursor from one to the other briefly crosses empty
  // space outside the menu's own box — an instant close-on-leave reads
  // that as the cursor having left for good. A short delay survives
  // that crossing; it's cancelled the moment the cursor lands back
  // anywhere in the menu.
  function openMenu() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setOpen(true);
  }

  function scheduleClose() {
    closeTimer.current = setTimeout(() => setOpen(false), 250);
  }

  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative" onMouseEnter={openMenu} onMouseLeave={scheduleClose}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-haspopup="menu"
        aria-controls="group-events-menu"
        aria-expanded={open}
        aria-current={isEventsPage ? "page" : undefined}
        className="site-nav-link flex items-center gap-1.5 font-body text-body-sm font-medium uppercase tracking-[0.08em] text-c7-ink-dim transition-colors hover:text-c7-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-c7-red"
      >
        Squad Plans
        <span aria-hidden="true" className={`text-[9px] transition-transform duration-200 ${open ? "-rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      <div
        id="group-events-menu"
        role="menu"
        inert={!open}
        className={`absolute left-0 top-full mt-3 w-56 border border-c7-line/15 bg-c7-bg-1 py-2 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.6)] transition-[opacity,transform] duration-150 ${
          open ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
        }`}
      >
        {EVENTS_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            role="menuitem"
            aria-current={pathname === link.href ? "page" : undefined}
            className="block px-4 py-2.5 font-body text-body-sm text-c7-ink-dim transition-colors hover:bg-c7-bg-3 hover:text-c7-ink"
          >
            {link.label}
          </a>
        ))}
      </div>
    </div>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const closeMenu = useCallback(() => setOpen(false), []);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1100px)");
    const handleChange = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", handleChange);
    return () => desktop.removeEventListener("change", handleChange);
  }, []);

  /* The header's height is purely content-driven (no fixed h-*) — it
     changes with breakpoint, font-metric swaps, and copy edits. Any
     page that needs to clear it should never hardcode a guessed
     padding value; it should read this measured number instead. Kept
     on :root (not component state) so plain CSS elsewhere — including
     `scroll-padding-top` in globals.css — can consume it too. */
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    function applyHeight() {
      document.documentElement.style.setProperty("--header-height", `${header!.offsetHeight}px`);
    }

    applyHeight();
    const observer = new ResizeObserver(applyHeight);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Environmental scrim, not a navbar container — keeps nav text
          readable over whichever photo happens to be scrolled beneath
          it, without ever reading as a boxed bar. A touch of backdrop
          blur (not just a colour tint) is what keeps the nav legible
          once light-background sections like "Off the Pitch" scroll
          underneath it — blur softens the content behind it either
          way, tint alone only works reliably over dark photography. */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-40 backdrop-blur-sm"
        style={{
          height: "var(--header-height, 90px)",
          background: "color-mix(in srgb, var(--color-c7-bg-1) 88%, transparent)",
        }}
        aria-hidden="true"
      />
      {/* Same bounded content grid as the hero (max-w-[1600px] + the
          shared px-edge gutter) so the two share one consistent frame
          instead of the header running edge-to-edge against a hero
          that's deliberately composed within a margin. */}
      <header
        ref={headerRef}
        className="site-header fixed inset-x-0 top-0 z-50 mx-auto flex w-full max-w-[1600px] items-center justify-between px-edge py-5 md:py-7"
      >
        <div className="flex items-baseline gap-3">
          <Link href="/" className="font-display text-3xl md:text-4xl uppercase tracking-tight text-c7-ink leading-none">
            Club<span className="text-c7-red">7</span>
          </Link>
          <span className="hidden min-[1400px]:inline font-body text-tag tracking-[0.24em] uppercase text-c7-ink-dim">
            Sector 89 / FBD
          </span>
        </div>

        <nav aria-label="Main navigation" className="hidden items-center gap-4 min-[1100px]:flex lg:gap-5">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className="site-nav-link flex items-center gap-1.5 font-body text-body-sm font-medium uppercase tracking-[0.08em] text-c7-ink-dim hover:text-c7-ink">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m3 10 9-7 9 7v11h-6v-7H9v7H3Z" /></svg>
            Home
          </Link>
          <a
            href="/play"
            aria-current={pathname === "/play" ? "page" : undefined}
            className="site-nav-link font-body text-body-sm font-medium uppercase tracking-[0.08em] text-c7-ink-dim transition-colors hover:text-c7-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-c7-red"
          >
            Game On
          </a>
          <GroupEventsMenu pathname={pathname} />
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className="site-nav-link font-body text-body-sm font-medium uppercase tracking-[0.08em] text-c7-ink-dim transition-colors hover:text-c7-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-c7-red"
            >
              {link.label}
            </a>
          ))}
          <a
            href="/socials"
            aria-label="Club 7 Instagram and socials"
            aria-current={pathname === "/socials" ? "page" : undefined}
            className="site-nav-link flex items-center gap-2 font-body text-body-sm font-medium uppercase tracking-[0.08em] text-c7-ink-dim transition-colors hover:text-c7-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-c7-red"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2.5" y="2.5" width="19" height="19" rx="5" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="12" cy="12" r="4.6" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" />
            </svg>
            <span>Insta Vibes</span>
          </a>
        </nav>

        <div className="flex items-center gap-3 md:gap-6">
          <a
            href="/play#book-enquiry"
            className="hidden items-center gap-1.5 border border-c7-line/40 px-4 py-2 font-body text-body-sm font-medium uppercase tracking-[0.08em] text-c7-ink transition-colors hover:border-c7-red hover:text-c7-red min-[1100px]:inline-flex focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-c7-red"
          >
            Find a Slot <span aria-hidden="true">↗</span>
          </a>
          <a
            href="/play#book-enquiry"
            className="min-[1100px]:hidden inline-flex items-center font-body text-body-sm font-medium uppercase tracking-[0.06em] text-c7-ink-dim"
          >
            Find a Slot
          </a>

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls="fixture-overlay"
            aria-label="Open menu"
            className="min-[1100px]:hidden flex h-11 w-11 flex-col items-center justify-center gap-1.5 border border-c7-line/30"
          >
            <span className="block h-px w-4 bg-c7-ink" />
            <span className="block h-px w-2.5 self-start ml-[11px] bg-c7-ink" />
          </button>
        </div>
      </header>

      <FixtureOverlay open={open} onClose={closeMenu} />
    </>
  );
}
