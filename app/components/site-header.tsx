"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoMark } from "./logo-badge";

// The header on every screen except Home: Home has the big flamingo and wordmark instead
// (with your picture in the same top-right spot). The light/dark switch is in Settings. `profile` is your picture (or "Sign in"), drawn by the server.
export function SiteHeader({ profile }: { profile?: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line px-4 py-2">
      <Link
        href="/"
        className="flex min-h-tap items-center gap-3 rounded-control"
        aria-label="Fiona Golf home"
      >
        <LogoMark size={44} decorative />
        <span className="wordmark-sm whitespace-nowrap text-ink">Fiona Golf</span>
      </Link>
      <div className="flex items-center">{profile}</div>
    </header>
  );
}
