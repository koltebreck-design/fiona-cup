import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { LogoMark } from "./components/logo-badge";
import { LiveSummary } from "./components/live-board";
import { ThemeToggle } from "./components/theme-toggle";
import { Card } from "./components/ui/card";
import { Page } from "./components/ui/page-shell";
import { boardData, loadCurrentEvent } from "@/lib/data/event";
import { joinedPlayer } from "@/lib/player-session";

const MORE = [
  { href: "/leaderboard", label: "Live leaderboard", detail: "Net scores, updated as you play" },
  { href: "/games", label: "Side games", detail: "Skins, pins, snake, Nassau and the Beer Bank" },
  { href: "/results", label: "Results", detail: "Winners, Fiona and every side game" },
  { href: "/hall", label: "Hall of Fame & Shame", detail: "Every Cup winner and Fiona carrier, by year" },
  { href: "/share", label: "Share the app", detail: "A QR code friends can scan to open Fiona Golf" },
  { href: "/players", label: "Players and handicaps", detail: "Course handicaps for today" },
  { href: "/setup", label: "Setup", detail: "New rounds, course, code and side games" },
];

export default function Home() {
  return (
    <Page>
      <div className="-mb-6 flex justify-end">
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
            className="flex min-h-tap items-center justify-between gap-3 rounded-control border border-line bg-surface-raised px-4 py-2"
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
  after,
}: {
  detail?: string;
  action?: ReactNode;
  after?: ReactNode;
}) {
  return (
    <>
      <section className="flex flex-col items-center gap-4 text-center">
        <LogoMark size={176} />
        <h1 className="wordmark-xl">Fiona</h1>
        {detail && <p className="body text-ink-muted">{detail}</p>}
      </section>
      {action}
      {after}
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
        action={loaded.state === "empty" ? <HeroAction href="/setup">New round</HeroAction> : undefined}
      />
    );
  }
  const { event } = loaded.data;
  const joined = me?.eventId === event.id;
  return (
    <Hero
      action={
        // Once a round is finished, Home starts the next one (anyone can). While one is on,
        // it takes you to your card instead, so nobody replaces a live round by accident.
        event.status === "final" ? (
          <HeroAction href="/setup?new=1">New round</HeroAction>
        ) : (
          <HeroAction href={joined ? "/score" : "/join"}>{joined ? "Keep score" : "Join the round"}</HeroAction>
        )
      }
      after={
        <Card>
          <LiveSummary {...boardData(loaded.data)} />
        </Card>
      }
    />
  );
}

/**
 * Home's main action, drawn like the wordmark: thin spaced capitals with a short line
 * under them, and no box. It belongs with the flamingo and FIONA above it.
 */
function HeroAction({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mx-auto flex min-h-tap flex-col items-center justify-center gap-2 px-6 text-ink">
      <span className="wordmark">{children}</span>
      <span aria-hidden className="w-12 border-t border-ink" />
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
