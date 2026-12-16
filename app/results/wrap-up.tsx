"use client";

import { useCallback, useEffect, useState } from "react";
import type { Slide } from "@/lib/wrap-up";
import { GlowIcon, type GlowIconName } from "../components/glow-icons";
import { LogoMark } from "../components/logo-badge";
import { Button } from "../components/ui/button";
import { RowTags } from "../components/ui/tag";

const SLIDE_MS = 3800;

/**
 * The end-of-round wrap-up: a full-screen story of slides that play by themselves.
 * Tap the right side for the next slide, the left side to go back. It plays once by
 * itself the first time this phone opens the final results; "Play the wrap-up" replays it.
 */
export function WrapUp({ slides, eventId }: { slides: Slide[]; eventId: string }) {
  const [open, setOpen] = useState(false);
  const seenKey = `fiona-wrap-${eventId}`;

  useEffect(() => {
    try {
      if (localStorage.getItem(seenKey)) return;
      localStorage.setItem(seenKey, "1");
    } catch {
      return; // no storage: just offer the button
    }
    const t = setTimeout(() => setOpen(true), 300);
    return () => clearTimeout(t);
  }, [seenKey]);

  return (
    <>
      <Button className="w-full" onClick={() => setOpen(true)}>
        ▶ Play the wrap-up
      </Button>
      {open && <Story slides={slides} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Each slide's glowing icon. Intro and outro show the flamingo instead. */
const ICON: Partial<Record<string, GlowIconName>> = {
  winner: "cup",
  fiona: "fiona",
  last: "last",
  skins: "skins",
  sniper: "pin",
  snake: "snake",
  nassau: "nassau",
  beer: "beer",
  birdies: "birdie",
  moment: "fire",
};

/** How long the old slide takes to melt away while the new one sharpens in. */
const MORPH_MS = 650;

function Story({ slides, onClose }: { slides: Slide[]; onClose: () => void }) {
  // The slide showing, and the one melting away behind it (for the morph).
  const [view, setView] = useState<{ at: number; prev: number | null }>({ at: 0, prev: null });
  const at = view.at;
  const last = at === slides.length - 1;
  const move = useCallback(
    (by: number) =>
      setView((v) => {
        const to = Math.min(Math.max(v.at + by, 0), slides.length - 1);
        return to === v.at ? v : { at: to, prev: v.at };
      }),
    [slides.length],
  );
  const next = useCallback(() => move(1), [move]);
  const back = useCallback(() => move(-1), [move]);

  // Once the morph is over, drop the old slide.
  useEffect(() => {
    if (view.prev === null) return;
    const t = setTimeout(() => setView((v) => ({ ...v, prev: null })), MORPH_MS);
    return () => clearTimeout(t);
  }, [view]);

  // Play by itself, one slide every few seconds, stopping on the last one.
  useEffect(() => {
    if (last) return;
    const t = setTimeout(next, SLIDE_MS);
    return () => clearTimeout(t);
  }, [at, last, next]);

  // Keyboard: arrows move, Escape closes.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") back();
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [next, back, onClose]);

  const s = slides[at];
  return (
    <div role="dialog" aria-modal="true" aria-label="Round wrap-up" data-theme="dark" className="fixed inset-0 z-50 flex flex-col bg-surface text-ink">
      {/* Progress: one segment per slide; the current one fills up as it plays. */}
      <div className="flex gap-1 px-4 pt-4" aria-hidden>
        {slides.map((x, i) => (
          <span key={x.id} className="h-1 flex-1 overflow-hidden rounded-tag bg-line">
            <span
              key={i === at ? `on-${at}` : "off"}
              className="block h-full bg-ink"
              style={
                i < at
                  ? { width: "100%" }
                  : i === at
                    ? { width: last ? "100%" : "0%", animation: last ? undefined : `grow ${SLIDE_MS}ms linear forwards` }
                    : { width: "0%" }
              }
            />
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between px-2">
        <span className="caption px-2 text-ink-muted">
          {at + 1} of {slides.length}
        </span>
        <button type="button" onClick={onClose} className="flex min-h-tap items-center gap-2 rounded-control px-3 body font-semibold text-ink">
          ✕ Close
        </button>
      </div>

      {/* The old slide melts away while the new one sharpens in, in the same spot.
          Tap areas on top: left third goes back, the rest goes forward. */}
      <div className="relative grid flex-1 place-items-center px-6 text-center">
        {view.prev !== null && (
          <SlideBody key={`away-${slides[view.prev].id}`} s={slides[view.prev]} className="animate-morph-away" />
        )}
        <SlideBody key={s.id} s={s} className="animate-morph-in" live />
        <button type="button" aria-label="Previous" onClick={back} className="absolute inset-y-0 left-0 w-1/3" />
        <button type="button" aria-label="Next" onClick={next} className="absolute inset-y-0 right-0 w-2/3" />
      </div>

      <div className="px-4 pb-6">
        {last ? (
          <Button variant="primary" className="w-full" onClick={onClose}>
            See the full results
          </Button>
        ) : (
          <p className="caption text-center text-ink-muted">Tap to skip ahead · tap the left side to go back</p>
        )}
      </div>
    </div>
  );
}

function SlideBody({ s, className, live = false }: { s: Slide; className: string; live?: boolean }) {
  const icon = ICON[s.id];
  return (
    <div
      className={`pointer-events-none col-start-1 row-start-1 flex flex-col items-center gap-4 ${className}`}
      aria-live={live ? "polite" : undefined}
      aria-hidden={live ? undefined : true}
    >
      {icon ? <GlowIcon name={icon} size={104} draw /> : <LogoMark size={104} decorative draw />}
      <span className="wordmark text-ink-muted">{s.kicker}</span>
      <span
        className={`${s.title.length > 16 ? "title" : "display-xl"} ${s.glow ? "rounded-card bg-surface-raised px-4 py-2 shadow-glow" : ""}`}
      >
        {s.title}
      </span>
      {s.tag && (
        <span className="animate-rise flex" style={{ animationDelay: "250ms" }}>
          <RowTags tags={[s.tag]} />
        </span>
      )}
      <span className="animate-rise body text-ink-muted" style={{ animationDelay: "350ms" }}>
        {s.detail}
      </span>
    </div>
  );
}
