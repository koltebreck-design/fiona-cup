"use client";

import { useSyncExternalStore } from "react";
import { SwitchTrack } from "./ui/switch";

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
      <SwitchTrack on={isLight} />
      Light mode
    </button>
  );
}
