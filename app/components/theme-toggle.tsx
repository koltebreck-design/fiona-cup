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

export function ThemeToggle() {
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
      aria-checked={isLight}
      onClick={toggle}
      className="flex min-h-tap items-center gap-3 rounded-control px-3 label text-ink"
    >
      {/* Track + knob: position and the word both say the state, not just color */}
      <span
        aria-hidden
        className={`flex h-6 w-12 items-center rounded-control border-accent-line border-accent p-1 ${
          isLight ? "justify-end bg-accent" : "justify-start bg-surface-sunken"
        }`}
      >
        <span
          className={`h-3 w-3 rounded-tag ${isLight ? "bg-on-accent" : "bg-accent"}`}
        />
      </span>
      Light mode
    </button>
  );
}
