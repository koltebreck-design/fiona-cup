"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoMark } from "./logo-badge";

// The header on every screen except Home, docked at the top (fixed, so it never moves, even
// when you pull the page down) with a solid background so nothing scrolls behind it. The
// flamingo sits on a round 3D button (`.logo-button`). Home has the big flamingo and wordmark
// instead (with your picture in the same top-right spot). The light/dark switch is in
// Settings. `profile` is your picture (or "Sign in"), drawn by the server.
export function SiteHeader({ profile }: { profile?: ReactNode }) {
  if (usePathname() === "/") return null;
  return <SiteHeaderView profile={profile} />;
}

/** The header itself. app/layout.tsx also shows it while a page like /people/<id> loads. */
export function SiteHeaderView({ profile }: { profile?: ReactNode }) {
  return (
    <>
      {/* Fixed, not sticky: a sticky header slides down with the page when you pull past the top
          on an iPhone. The empty block below keeps the page from starting under it. */}
      <header className="fixed inset-x-0 top-0 z-20 flex h-tap-big items-center justify-between gap-4 border-b border-line bg-surface px-4">
        <Link
          href="/"
          className="flex min-h-tap items-center gap-3 rounded-control"
          aria-label="Fiona Golf home"
        >
          <span className="logo-button grid h-12 w-12 place-items-center rounded-full">
            <LogoMark size={40} decorative />
          </span>
          <span className="wordmark-sm whitespace-nowrap text-ink">Fiona Golf</span>
        </Link>
        <div className="flex items-center">{profile}</div>
      </header>
      <div aria-hidden className="h-tap-big shrink-0" />
    </>
  );
}
