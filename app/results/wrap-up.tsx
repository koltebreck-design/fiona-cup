"use client";

import { useCallback, useEffect, useState } from "react";
import type { Slide } from "@/lib/wrap-up";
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

function Story({ slides, onClose }: { slides: Slide[]; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const last = at === slides.length - 1;
  const next = useCallback(() => setAt((i) => Math.min(i + 1, slides.length - 1)), [slides.length]);
  const back = () => setAt((i) => Math.max(i - 1, 0));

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
  }, [next, onClose]);

  const s = slides[at];
  return (
    <div role="dialog" aria-modal="true" aria-label="Round wrap-up" className="fixed inset-0 z-50 flex flex-col bg-surface">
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
        <button type="button" onClick={onClose} className="flex min-h-tap items-center gap-2 rounded-control px-3 label text-ink">
          ✕ Close
        </button>
      </div>

      {/* Tap areas: left third goes back, the rest goes forward. */}
      <div className="relative flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <button type="button" aria-label="Previous" onClick={back} className="absolute inset-y-0 left-0 w-1/3" />
        <button type="button" aria-label="Next" onClick={next} className="absolute inset-y-0 right-0 w-2/3" />
        <div key={s.id} className="pointer-events-none flex flex-col items-center gap-4" aria-live="polite">
          {(s.id === "intro" || s.id === "outro") && (
            <span className="animate-rise">
              <LogoMark size={96} decorative />
            </span>
          )}
          <span className="animate-rise wordmark text-ink-muted">{s.kicker}</span>
          <span
            className={`animate-rise ${s.title.length > 16 ? "title" : "display-xl"} ${s.glow ? "rounded-card bg-surface-raised px-4 py-2 shadow-glow" : ""}`}
            style={{ animationDelay: "150ms" }}
          >
            {s.title}
          </span>
          {s.tag && (
            <span className="animate-rise flex" style={{ animationDelay: "300ms" }}>
              <RowTags tags={[s.tag]} />
            </span>
          )}
          <span className="animate-rise body text-ink-muted" style={{ animationDelay: "400ms" }}>
            {s.detail}
          </span>
        </div>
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
