"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Home", icon: "M3 11 12 4l9 7v9h-6v-6H9v6H3z" },
  { href: "/score", label: "Score", icon: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3" },
  {
    href: "/leaderboard",
    label: "Board",
    icon: "M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7",
  },
  {
    href: "/games",
    label: "Games",
    icon: "M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z",
  },
];

// Settings: a gear with a golf ball in the middle, in its own round button beside the tile.
const GEAR =
  "M12.0 3.7L14.0 1.7L16.0 2.3L16.6 5.1L17.9 6.1L20.7 6.2L21.7 8.0L20.1 10.4L20.3 12.0L22.3 14.0L21.7 16.0L18.9 16.6L17.9 17.9L17.8 20.7L16.0 21.7L13.6 20.1L12.0 20.3L10.0 22.3L8.0 21.7L7.4 18.9L6.1 17.9L3.3 17.8L2.3 16.0L3.9 13.6L3.7 12.0L1.7 10.0L2.3 8.0L5.1 7.4L6.1 6.1L6.2 3.3L8.0 2.3L10.4 3.9Z";
const SETTINGS_PAGES = ["/settings", "/setup", "/players"];

// Bottom navigation: one tile with round ends that floats above the bottom of the screen,
// and the round Settings button to its right (a teal ring; solid teal when you're on it).
// The page you're on gets a white circle behind its icon (dark icon inside) and a bold
// white label; the others stay grey. Shape and word, not just color. On Home it floats
// over the grass like everything else there.
export function TabBar() {
  const pathname = usePathname();
  const float = pathname === "/" ? "float-card" : "";
  const inSettings = SETTINGS_PAGES.some((p) => pathname.startsWith(p));
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-10 px-4 pb-4">
      <div className="mx-auto flex max-w-xl items-center gap-2">
        <ul
          className={`flex min-w-0 flex-1 gap-1 rounded-full border border-line bg-surface-raised px-3 py-2 ${float}`}
        >
          {TABS.map((t) => {
            const active =
              t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
            return (
              <li key={t.href} className="flex-1">
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-tap flex-col items-center justify-center caption ${
                    active ? "font-bold text-ink" : "text-ink-muted"
                  }`}
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full ${
                      active ? "bg-primary text-on-primary" : ""
                    }`}
                  >
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      className="h-6 w-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    >
                      <path d={t.icon} />
                    </svg>
                  </span>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <Link
          href="/settings"
          aria-current={inSettings ? "page" : undefined}
          className={`flex h-tap-big w-tap-big shrink-0 flex-col items-center justify-center rounded-full border-accent-line border-accent caption font-bold ${
            inSettings
              ? "bg-accent text-on-accent"
              : "bg-surface-raised text-accent-ink"
          } ${float}`}
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          >
            <path d={GEAR} />
            <circle cx="12" cy="12" r="4.5" />
            <circle
              cx="10.6"
              cy="10.8"
              r="0.7"
              fill="currentColor"
              stroke="none"
            />
            <circle
              cx="13.2"
              cy="10.6"
              r="0.7"
              fill="currentColor"
              stroke="none"
            />
            <circle
              cx="12"
              cy="13.2"
              r="0.7"
              fill="currentColor"
              stroke="none"
            />
          </svg>
          Settings
        </Link>
      </div>
    </nav>
  );
}
