import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { LogoMark } from "./components/logo-badge";
import { ThemeToggle } from "./components/theme-toggle";
import { GrassTexture } from "./components/grass-texture";
import { ProfileChip } from "./components/profile-chip";
import { Page } from "./components/ui/page-shell";
import { loadCurrentEvent } from "@/lib/data/event";
import { joinedPlayer } from "@/lib/player-session";

const MORE = [
  { href: "/results", label: "Results", detail: "Every round played, with its winners and side games" },
  { href: "/hall", label: "Hall of Fame & Shame", detail: "Every Cup winner and Fiona carrier, by year" },
  { href: "/share", label: "Share the app", detail: "A QR code friends can scan to open Fiona Golf" },
];

export default function Home() {
  return (
    <Page>
      <GrassTexture />
      <div className="-mb-6 flex items-center justify-between">
        <Suspense fallback={<span />}>
          <ProfileChip />
        </Suspense>
        <ThemeToggle />
      </div>
      <Suspense fallback={<Hero />}>
        <RoundHero />
      </Suspense>

      <nav aria-label="More" className="flex flex-col gap-2">
        {MORE.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="float-card flex min-h-tap items-center justify-between gap-3 rounded-control border border-line bg-surface-raised px-4 py-2"
          >
            <span className="flex flex-col">
              <span className="body font-bold">{m.label}</span>
              <span className="caption text-ink-muted">{m.detail}</span>
            </span>
            <Chevron />
          </Link>
        ))}
      </nav>

    </Page>
  );
}

/**
 * The top of Home: the flamingo on the app background, then the thin wordmark.
 * FIONA in big thin capitals. A line under it only when there is no round to show.
 */
function Hero({
  detail,
  action,
}: {
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <>
      <section className="flex flex-col items-center gap-4 text-center">
        <LogoMark size={176} className="float-logo" />
        <h1 className="wordmark-xl float-text">Fiona</h1>
        {detail && <p className="body text-ink-muted">{detail}</p>}
      </section>
      {action}
    </>
  );
}

async function RoundHero() {
  await cookies(); // read on every visit
  const [loaded, me] = await Promise.all([loadCurrentEvent(), joinedPlayer()]);
  if (loaded.state !== "ready") {
    return (
      <Hero
        detail={loaded.state === "empty" ? "No round set up yet." : loaded.reason}
        action={loaded.state === "empty" ? <HeroAction href="/setup" plus>Golf</HeroAction> : undefined}
      />
    );
  }
  const { event } = loaded.data;
  const joined = me?.eventId === event.id;
  return (
    <Hero
      action={
        // Once a round is finished, Home starts the next one (anyone can). While one is on,
        // it takes you to your card instead (or to Join, with a link to start your own round).
        event.status === "final" ? (
          <HeroAction href="/setup?new=1" plus label="Golf: start a new round">Golf</HeroAction>
        ) : (
          <>
            <HeroAction href={joined ? "/score" : "/join"}>{joined ? "Keep score" : "Join a round"}</HeroAction>
            {/* Each phone has its own current round, so starting your own never moves anyone else. */}
            {!joined && (
              <Link href="/setup?new=1" className="float-text -mt-4 mx-auto flex min-h-tap items-center px-4 caption font-bold text-accent-ink">
                Or start your own round
              </Link>
            )}
          </>
        )
      }
    />
  );
}

/**
 * Home's main action, drawn like the wordmark: thin spaced capitals over a short pink line
 * that fades out at both ends, and no box. To start a round it reads GOLF with a small
 * plus in a circle beside it.
 */
function HeroAction({ href, children, plus = false, label }: { href: string; children: ReactNode; plus?: boolean; label?: string }) {
  return (
    <Link href={href} aria-label={label} className="mx-auto flex min-h-tap items-center justify-center gap-3 px-6 text-ink">
      <span className="flex flex-col items-center gap-2">
        <span className="wordmark float-text">{children}</span>
        <span aria-hidden className="hero-line" />
      </span>
      {plus && (
        <span aria-hidden className="float-shape flex h-8 w-8 items-center justify-center rounded-full border border-ink">
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <path d="M6 1v10M1 6h10" />
          </svg>
        </span>
      )}
    </Link>
  );
}

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-accent-ink" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
