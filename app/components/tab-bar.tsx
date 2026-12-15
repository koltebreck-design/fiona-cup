"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Home", icon: "M3 11 12 4l9 7v9h-6v-6H9v6H3z" },
  { href: "/score", label: "Score", icon: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3" },
  { href: "/leaderboard", label: "Board", icon: "M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7" },
  { href: "/games", label: "Games", icon: "M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z" },
];

// Bottom navigation. The current tab is pink (active state) with a bar on top and bold text.
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-10 border-t border-line bg-surface">
      <ul className="mx-auto grid max-w-xl grid-cols-4">
        {TABS.map((t) => {
          const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-tap flex-col items-center justify-center gap-1 border-t-accent-line pt-2 pb-2 caption ${
                  active ? "border-primary font-bold text-primary-ink" : "border-transparent text-ink-muted"
                }`}
              >
                <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
                  <path d={t.icon} />
                </svg>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
