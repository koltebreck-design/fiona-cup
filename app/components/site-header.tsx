import Link from "next/link";
import { LogoMark } from "./logo-badge";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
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
      <ThemeToggle />
    </header>
  );
}
