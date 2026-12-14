"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/** Real drone footage, framed in landscape and softly blended into the hero. */
type HeroMediaProps = {
  videoSrc?: string;
  imageSrc?: string;
  imageAlt?: string;
};

export default function HeroMedia({
  videoSrc = "/venue/drone-hero-green.mp4",
  imageSrc = "/venue/drone-hero-clean.webp",
  imageAlt = "Club 7's floodlit turf complex at night, Sector 89, Faridabad",
}: HeroMediaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Pause offscreen/background playback to avoid spending a phone's
  // battery decoding a video the visitor can no longer see.
  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    let ready = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const saveData = (navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData;
    const syncPlayback = () => {
      if (ready && !saveData && !reducedMotion.matches && !document.hidden && inView) video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(container);
    // Keep the poster/text network path clear before starting decorative video.
    const enablePlayback = () => { timer = setTimeout(() => { ready = true; syncPlayback(); }, 1000); };
    if (document.readyState === "complete") enablePlayback();
    else window.addEventListener("load", enablePlayback, {once:true});
    document.addEventListener("visibilitychange", syncPlayback);
    reducedMotion.addEventListener("change", syncPlayback);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      window.removeEventListener("load", enablePlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      reducedMotion.removeEventListener("change", syncPlayback);
      video.pause();
    };
  }, []);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    const container = containerRef.current;
    const spot = spotlightRef.current;
    if (!container || !spot) return;

    function handleMove(e: MouseEvent) {
      const rect = container!.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      spot!.style.setProperty("--spot-x", `${x}%`);
      spot!.style.setProperty("--spot-y", `${y}%`);
      spot!.style.opacity = "1";
    }
    function handleLeave() {
      spot!.style.opacity = "0";
    }

    container.addEventListener("mousemove", handleMove);
    container.addEventListener("mouseleave", handleLeave);
    return () => {
      container.removeEventListener("mousemove", handleMove);
      container.removeEventListener("mouseleave", handleLeave);
    };
  }, []);

  return (
    <div ref={containerRef} className="home-hero-media absolute inset-0 overflow-hidden bg-c7-bg-1">
      <Image src={imageSrc} alt={imageAlt} fill preload sizes="100vw" quality={75} className="absolute inset-0 h-full w-full object-cover object-[65%_center] md:object-center" />
      <video
        ref={videoRef}
        src={videoSrc}
        aria-hidden="true"
        muted
        loop
        playsInline
        preload="none"
        className="home-hero-video absolute inset-0 h-full w-full object-cover object-[65%_center] md:object-center c7-anim-photo-expose"
      />

      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(180deg, var(--color-c7-bg-1) 0%, transparent 22%, transparent 70%, var(--color-c7-bg-1) 100%)" }}
      />
      <div
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{ background: "linear-gradient(90deg, var(--color-c7-bg-1) 0%, rgba(6,17,11,.92) 22%, rgba(6,17,11,.45) 48%, rgba(6,17,11,.12) 76%, var(--color-c7-bg-1) 100%)" }}
      />
      <div
        className="home-hero-mobile-shade pointer-events-none absolute inset-0 md:hidden"
        style={{ background: "linear-gradient(180deg, rgba(6,17,11,.18) 0%, rgba(6,17,11,.12) 28%, rgba(6,17,11,.8) 57%, var(--color-c7-bg-1) 88%)" }}
      />

      {/* Cursor spotlight — desktop, fine-pointer only; see effect above */}
      <div
        ref={spotlightRef}
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 mix-blend-overlay"
        style={{
          backgroundImage:
            "radial-gradient(320px circle at var(--spot-x, 50%) var(--spot-y, 50%), color-mix(in srgb, var(--color-c7-ink) 10%, transparent), transparent 60%)",
        }}
      />
    </div>
  );
}
