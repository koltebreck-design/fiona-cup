import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { LogoMark } from "./components/logo-badge";
import { ProfileChip } from "./components/profile-chip";
import { Page } from "./components/ui/page-shell";
import { loadCurrentEvent } from "@/lib/data/event";
import { joinedPlayer } from "@/lib/player-session";

// The row under GOLF: three line icons with a short word, no boxes. `aria` is the full name
// a screen reader says. Icons are 24-unit line drawings in the teal accent.
const MORE = [
  { href: "/results", label: "Scorecards", aria: "Scorecards: every round played", icon: "M4 3h16v18H4zM10 16V7l5 2.5-5 2.5M7 17h10" },
  { href: "/hall", label: "Hall", aria: "Hall of Fame and Shame", icon: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6M10 17h4" },
  { href: "/people", label: "People", aria: "People: find friends and see their profiles", icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3 5.5" },
  { href: "/share", label: "Share", aria: "Share the app", icon: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2M18 14h2v2M14 18h2v2M18 18h2v2" },
];

export default function Home() {
  return (
    <Page>
      {/* Your picture sits top right, the same spot as on every other screen. */}
      <div className="-mb-6 flex min-h-tap items-center justify-end">
        <Suspense fallback={null}>
          <ProfileChip />
        </Suspense>
      </div>
      <Suspense fallback={<Hero />}>
        <RoundHero />
      </Suspense>

      {/* Centered in the space between GOLF and the menu. */}
      <div className="flex flex-1 flex-col justify-center">
        <nav aria-label="More" className="flex justify-around">
          {/* The icons' aqua gradient (mint to sky), drawn once and shared by all four. */}
          <svg aria-hidden width="0" height="0" className="absolute">
            <defs>
              <linearGradient id="home-icon-aqua" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" className="aqua-from" />
                <stop offset="1" className="aqua-to" />
              </linearGradient>
            </defs>
          </svg>
          {MORE.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              aria-label={m.aria}
              className="flex min-h-tap flex-1 flex-col items-center gap-2 rounded-control px-2 py-2"
            >
              {/* A round tile of the app's clear glass with a soft shine across the top, and the
                  line icon in the aqua gradient. */}
              <span className="glass glass-shine grid h-tap-big w-tap-big place-items-center rounded-full border border-line">
                <svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="url(#home-icon-aqua)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={m.icon} />
                </svg>
              </span>
              <span className="label whitespace-nowrap text-ink-muted">{m.label}</span>
            </Link>
          ))}
        </nav>
      </div>

    </Page>
  );
}

/**
 * The top of Home: the flamingo on the app background, then the thin wordmark:
 * FIONA in big thin capitals with GOLF under it (words, not a button).
 */
function Hero({ action }: { action?: ReactNode }) {
  return (
    <>
      <section className="flex flex-col items-center gap-4 text-center">
        <LogoMark size={176} className="float-logo" />
        <h1 className="flex flex-col items-center gap-2">
          <span className="wordmark-xl float-text">Fiona</span>
          <span className="wordmark float-text">Golf</span>
        </h1>
      </section>
      {action}
    </>
  );
}

// Home never repeats a button the menu already has: Play starts a round or opens your card.
// The one action here is joining a round that's on, which Play can't do.
async function RoundHero() {
  await cookies(); // read on every visit
  const [loaded, me] = await Promise.all([loadCurrentEvent(), joinedPlayer()]);
  if (loaded.state !== "ready") return <Hero />;
  const { event } = loaded.data;
  const joined = me?.eventId === event.id;
  return <Hero action={event.status !== "final" && !joined ? <HeroAction href="/join">Join a round</HeroAction> : undefined} />;
}

/** Home's main action, drawn like the wordmark: thin spaced capitals, no box and no line. */
function HeroAction({ href, children, label }: { href: string; children: ReactNode; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="mx-auto flex min-h-tap flex-col items-center justify-center px-6 text-ink">
      <span className="wordmark float-text">{children}</span>
    </Link>
  );
}
