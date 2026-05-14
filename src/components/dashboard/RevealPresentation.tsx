"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";

export type SlideData = {
  title: string;
  bulletPoints: string[];
};

type Props = {
  slides: SlideData[];
  currentSlide?: number;
  setCurrentSlide?: React.Dispatch<React.SetStateAction<number>>;
};

export default function RevealPresentation({ slides, currentSlide, setCurrentSlide }: Props) {
  const [current, setCurrent] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (setCurrentSlide) {
      setCurrentSlide(current);
    }
  }, [current, setCurrentSlide]);

  const total = slides?.length ?? 0;

  const prev = useCallback(() => setCurrent((c) => (c - 1 + total) % total), [total]);
  const next = useCallback(() => setCurrent((c) => (c + 1) % total), [total]);

  // Keyboard navigation in fullscreen
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next();
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") prev();
      else if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFullscreen, next, prev]);

  // Lock body scroll in fullscreen
  useEffect(() => {
    document.body.style.overflow = isFullscreen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isFullscreen]);

  if (!slides || total === 0) {
    return <div className="p-4 text-center text-muted-foreground">No slides to display.</div>;
  }

  const slide = slides[current];



  return (
    <>
      {/* ── Embedded card viewer ── */}
      <div
        ref={containerRef}
        className="w-full h-full flex flex-col rounded-xl overflow-hidden border border-border shadow-lg"
      >
        {/* Slide body — flex-1 so it fills all remaining height, pushing footer to bottom */}
        <div
          className="relative flex-1 flex flex-col justify-start px-8 pt-10 pb-6 bg-card overflow-y-auto"
        >
          {/* Slide number badge */}
          <span className="absolute top-3 right-4 text-xs font-semibold text-muted-foreground select-none">
            {current + 1} / {total}
          </span>

          <h2 className="text-foreground font-bold text-xl sm:text-2xl leading-snug mb-5 pr-10">
            {slide.title}
          </h2>

          <ul className="space-y-2">
            {slide.bulletPoints.map((pt, i) => (
              <li key={i} className="flex items-start gap-2 text-muted-foreground text-sm sm:text-base">
                <span className="mt-1 shrink-0 w-2 h-2 rounded-full bg-primary/60" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Controls bar — always pinned at bottom */}
        <div className="flex items-center justify-between px-4 py-2 bg-card border-t border-border shrink-0">
          <button
            onClick={prev}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-secondary hover:bg-secondary/80 transition-colors disabled:opacity-40"
            disabled={total <= 1}
          >
            ← Prev
          </button>

          {/* Dot indicators */}
          <div className="flex gap-1.5 flex-wrap justify-center max-w-[60%]">
            {Array.from({ length: total }).map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === current ? "bg-primary scale-125" : "bg-muted-foreground/40"
                }`}
              />
            ))}
          </div>

          <button
            onClick={next}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-secondary hover:bg-secondary/80 transition-colors disabled:opacity-40"
            disabled={total <= 1}
          >
            Next →
          </button>
        </div>

        {/* Present button — always pinned at bottom */}
        <div className="flex justify-center pb-3 pt-2 bg-card shrink-0">
          <button
            onClick={() => setIsFullscreen(true)}
            className="px-4 py-1.5 text-sm font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow"
          >
            ▶ Present Fullscreen
          </button>
        </div>
      </div>

      {/* ── Fullscreen overlay ── */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-[9999] flex flex-col"
          style={{ background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)" }}
        >
          {/* Header bar */}
          <div className="flex items-center justify-between px-8 py-4 shrink-0">
            <span className="text-white/50 text-sm font-mono">
              Slide {current + 1} of {total}
            </span>
            <button
              onClick={() => setIsFullscreen(false)}
              className="px-4 py-1.5 rounded-lg text-sm font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              ✕ Exit
            </button>
          </div>

          {/* Slide content */}
          <div className="flex-1 flex items-center justify-center px-8 sm:px-16 overflow-hidden">
            <div className="w-full max-w-4xl">
              <h1 className="text-white font-extrabold text-3xl sm:text-5xl leading-tight mb-8">
                {slide.title}
              </h1>
              <ul className="space-y-4">
                {slide.bulletPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-3 text-white/80 text-lg sm:text-2xl">
                    <span className="mt-2 shrink-0 w-3 h-3 rounded-full bg-white/50" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Navigation footer */}
          <div className="flex items-center justify-between px-8 py-6 shrink-0">
            <button
              onClick={prev}
              className="px-6 py-2 rounded-xl text-base font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors disabled:opacity-30"
              disabled={total <= 1}
            >
              ← Prev
            </button>

            <span className="text-white/70 text-sm font-medium">
              Slide {current + 1} of {total}
            </span>

            <button
              onClick={next}
              className="px-6 py-2 rounded-xl text-base font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors disabled:opacity-30"
              disabled={total <= 1}
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </>
  );
}
