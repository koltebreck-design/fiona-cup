"use client";

import { useSyncExternalStore } from "react";

type Theme = "dark" | "light";
const STORAGE_KEY = "fiona-theme";

// Watch the data-theme attribute on <html> so the button always shows the real mode.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function readTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

// The light/dark switch: a thin outline track, a small knob and the word, all in the muted ink.
// `compact` (the header) hides the word on phones to make room for your profile picture;
// the button still says "Light mode" to screen readers.
export function ThemeToggle({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => "dark");
  const isLight = theme === "light";

  function toggle() {
    const next: Theme = isLight ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private browsing can block storage; the switch still works for this visit.
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-label="Light mode"
      aria-checked={isLight}
      onClick={toggle}
      className={`flex min-h-tap shrink-0 items-center gap-2 rounded-control px-2 caption whitespace-nowrap text-ink-muted ${className}`}
    >
      {/* A thin outline with a small knob: quiet on purpose, so it never competes with the page. */}
      <span
        aria-hidden
        className={`flex h-4 w-8 items-center rounded-tag border border-line-strong px-1 ${
          isLight ? "justify-end" : "justify-start"
        }`}
      >
        <span className="h-2 w-2 rounded-tag bg-ink-muted" />
      </span>
      <span className={`wordmark-sm text-ink-muted ${compact ? "hidden sm:inline" : ""}`}>Light</span>
    </button>
  );
}
