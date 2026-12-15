"use client";

import { useSyncExternalStore } from "react";
import { Switch } from "./ui/switch";

type Theme = "dark" | "light";
const STORAGE_KEY = "fiona-theme";

// Watch the data-theme attribute on <html> so the switch always shows the real mode.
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

// The light/dark switch, on the Settings page (Appearance). Dark is the default; the choice
// is remembered on this phone.
export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => "dark");
  const isLight = theme === "light";

  function set(light: boolean) {
    const next: Theme = light ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private browsing can block storage; the switch still works for this visit.
    }
  }

  return <Switch on={isLight} onChange={set} label="Light mode" detail="Dark is the default. Saved on this phone." />;
}
