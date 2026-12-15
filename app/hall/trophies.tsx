import { FionaTrophy } from "../components/logo-badge";
import type { Hall } from "./actions";

// The Hall's trophies: a gold cup for the Hall of Fame, the flamingo on a plinth for Shame.
// Thin lines, no glow. Drawings only: the name and tags next to them carry the meaning.
export function Trophy({ hall, width }: { hall: Hall; width: number }) {
  if (hall === "shame") return <FionaTrophy width={width} />;
  return (
    <svg
      width={width}
      height={width}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={(1.6 * 64) / width}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-amber-ink"
      aria-hidden="true"
    >
      <path d="M21 12h22v11c0 7.5-4.9 13-11 13s-11-5.5-11-13V12Z" />
      <path d="M21 16h-6c0 7 3.2 10.5 7.5 11" />
      <path d="M43 16h6c0 7-3.2 10.5-7.5 11" />
      <path d="M32 36v9" />
      <path d="M25 45h14v7H25z" />
      <path d="M21 52h22" />
    </svg>
  );
}

/** The shelf the trophies stand on: a strong line with a sunken lip under it. */
export function Shelf() {
  return (
    <div aria-hidden="true">
      <div className="border-t-accent-line border-line-strong" />
      <div className="mx-2 h-2 rounded-b-tag border border-t-0 border-line bg-surface-sunken" />
    </div>
  );
}
