"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Settings: a gear with a golf ball in the middle.
const GEAR =
  "M12.0 3.7L14.0 1.7L16.0 2.3L16.6 5.1L17.9 6.1L20.7 6.2L21.7 8.0L20.1 10.4L20.3 12.0L22.3 14.0L21.7 16.0L18.9 16.6L17.9 17.9L17.8 20.7L16.0 21.7L13.6 20.1L12.0 20.3L10.0 22.3L8.0 21.7L7.4 18.9L6.1 17.9L3.3 17.8L2.3 16.0L3.9 13.6L3.7 12.0L1.7 10.0L2.3 8.0L5.1 7.4L6.1 6.1L6.2 3.3L8.0 2.3L10.4 3.9Z";

const LEFT = [
  { href: "/score", label: "Score", icon: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3", match: ["/score"] },
  { href: "/leaderboard", label: "Board", icon: "M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7", match: ["/leaderboard"] },
];
const RIGHT = [
  { href: "/games", label: "Games", icon: "M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z", match: ["/games"] },
  { href: "/settings", label: "Settings", icon: "gear", match: ["/settings", "/setup", "/players"] },
];

// Bottom navigation: one tile with round ends that floats above the bottom of the screen.
// Score, Board, then the big solid white Play button in the middle (it rises above the tile), then
// Games and Settings. The page you're on gets a white icon, a bold white label and a short
// line under it (like the tabs inside the screens); the others stay grey. Shape and word, not
// just color. Play is the only circle, so it never looks like the page marker. No Home tab: the
// logo at the top of every screen takes you home. It's clear glass, like every tile.
// `play` is the Play button, drawn by the server (PlayTarget) because where it goes
// depends on whether you're in a round.
// The Install page (/install) has no menu: it's the page a friend lands on from a texted link,
// and the menu only got in the way of the video. The logo at the top still goes home.
export function TabBar({ play }: { play: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/install") return null;
  return <TabBarView play={play} pathname={pathname} />;
}

/**
 * The menu drawn for a given page. app/layout.tsx shows it with no page lit while a page
 * whose address is only known on request (like /people/<id>) loads, then TabBar takes over.
 */
export function TabBarView({ play, pathname }: { play: ReactNode; pathname: string }) {
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-10 px-4 pb-4">
      <ul
        className={`mx-auto flex max-w-xl items-center gap-1 rounded-full border px-3 py-2 glass-bar ${pathname === "/" ? "home-float" : ""}`}
      >
        {LEFT.map((t) => (
          <Tab key={t.href} {...t} active={t.match.some((p) => pathname.startsWith(p))} />
        ))}
        <li className="flex flex-1 justify-center">{play}</li>
        {RIGHT.map((t) => (
          <Tab key={t.href} {...t} active={t.match.some((p) => pathname.startsWith(p))} />
        ))}
      </ul>
    </nav>
  );
}

function Tab({ href, label, icon, active }: { href: string; label: string; icon: string; active: boolean }) {
  return (
    <li className="flex-1">
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`relative flex min-h-tap flex-col items-center justify-center caption ${active ? "font-bold text-ink" : "text-ink-muted"}`}
      >
        <span className="flex h-12 w-12 items-center justify-center">
          <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
            {icon === "gear" ? (
              <>
                <path d={GEAR} strokeWidth="1.6" />
                <circle cx="12" cy="12" r="4.5" strokeWidth="1.6" />
                <circle cx="10.6" cy="10.8" r="0.7" fill="currentColor" stroke="none" />
                <circle cx="13.2" cy="10.6" r="0.7" fill="currentColor" stroke="none" />
                <circle cx="12" cy="13.2" r="0.7" fill="currentColor" stroke="none" />
              </>
            ) : (
              <path d={icon} />
            )}
          </svg>
        </span>
        {label}
        {active && <span aria-hidden className="absolute -bottom-1 w-4 rounded-tag border-t-accent-line border-ink" />}
      </Link>
    </li>
  );
}

/** The big Play button in the middle of the menu: a solid teal circle with a flag, "Play" under it. */
export function PlayButton({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label={href === "/score" ? "Play: your scorecard" : "Play: start a new round"}
      className="-mt-8 flex flex-col items-center gap-1 caption font-bold text-ink"
    >
      <span className="flex h-tap-big w-tap-big items-center justify-center rounded-full border-accent-line border-surface text-on-primary play-disc">
        <svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M8 20V3l10 4.5L8 12" />
          <path d="M4 20.5c2-1 14-1 16 0" />
        </svg>
      </span>
      Play
    </Link>
  );
}
