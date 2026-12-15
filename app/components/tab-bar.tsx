"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Home", icon: "M3 11 12 4l9 7v9h-6v-6H9v6H3z" },
  { href: "/score", label: "Score", icon: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3" },
  { href: "/leaderboard", label: "Board", icon: "M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7" },
  { href: "/games", label: "Games", icon: "M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z" },
];

// Bottom navigation: one tile with round ends that floats above the bottom of the screen.
// The page you're on gets a white circle behind its icon (dark icon inside) and a bold
// white label; the others stay grey. Shape and word, not just color. On Home it floats
// over the grass like everything else there.
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-10 px-4 pb-4">
      <ul
        className={`mx-auto flex max-w-xl gap-1 rounded-full border border-line bg-surface-raised px-3 py-2 ${
          pathname === "/" ? "float-card" : ""
        }`}
      >
        {TABS.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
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
                  <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
                    <path d={t.icon} />
                  </svg>
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
