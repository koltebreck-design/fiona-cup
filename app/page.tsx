import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { LogoMark } from "./components/logo-badge";
import { LiveSummary } from "./components/live-board";
import { ThemeToggle } from "./components/theme-toggle";
import { Card } from "./components/ui/card";
import { Page } from "./components/ui/page-shell";
import { Tag } from "./components/ui/tag";
import { boardData, loadCurrentEvent } from "@/lib/data/event";
import { joinedPlayer } from "@/lib/player-session";

const MORE = [
  { href: "/leaderboard", label: "Live leaderboard", detail: "Net scores, updated as you play" },
  { href: "/games", label: "Side games", detail: "Skins, pins, snake, Nassau and the Beer Bank" },
  { href: "/results", label: "Results", detail: "Winners, Fiona and every side game" },
  { href: "/hall", label: "Hall of Fame & Shame", detail: "Every Cup winner and Fiona carrier, by year" },
  { href: "/share", label: "Share the app", detail: "A QR code friends can scan to open Fiona Golf" },
  { href: "/players", label: "Players and handicaps", detail: "Course handicaps for today" },
  { href: "/setup", label: "Setup", detail: "Admin only: new rounds, course, code and side games" },
];

export default function Home() {
  return (
    <Page>
      <div className="-mb-6 flex justify-end">
        <ThemeToggle />
      </div>
      <Suspense fallback={<Hero subtitle="Golf" detail="Loading the round…" />}>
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

const STATUS = {
  setup: { text: "Getting ready", tone: "neutral" },
  live: { text: "Round in progress", tone: "go" },
  final: { text: "✓ Final", tone: "neutral" },
} as const;

/**
 * The top of Home: the flamingo on the app background, then the thin wordmark.
 * FIONA is in big thin capitals; the line under it says CUP · 2026 or GOLF.
 */
function Hero({
  subtitle,
  detail,
  tag,
  action,
  after,
}: {
  subtitle: string;
  detail: string;
  tag?: ReactNode;
  action?: ReactNode;
  after?: ReactNode;
}) {
  return (
    <>
      <section className="flex flex-col items-center gap-4 text-center">
        <LogoMark size={176} />
        <h1 className="flex flex-col items-center gap-1">
          <span className="wordmark-xl">Fiona</span>
          <span className="wordmark text-ink-muted">{subtitle}</span>
        </h1>
        <p className="body text-ink-muted">{detail}</p>
        {tag}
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
        subtitle="Golf"
        detail={loaded.state === "empty" ? "No round set up yet. The organizer starts one in Setup." : loaded.reason}
      />
    );
  }
  const { event } = loaded.data;
  const date = new Date(`${event.play_date}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const joined = me?.eventId === event.id;
  const status = STATUS[event.status];
  return (
    <Hero
      subtitle={event.kind === "cup" ? `Cup · ${event.year}` : "Golf"}
      detail={`${date} · ${event.course_name}`}
      tag={
        <span className="flex flex-wrap justify-center gap-2">
          <Tag tone={event.kind === "cup" ? "accent" : "neutral"}>{event.kind === "cup" ? "Fiona Cup" : "Regular round"}</Tag>
          <Tag tone={status.tone}>{status.text}</Tag>
        </span>
      }
      action={
        event.status === "final" ? (
          <HeroAction href="/results">See the results</HeroAction>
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
 * Home's main action, drawn like the wordmark: thin spaced capitals in a thin outline,
 * with an arrow. Quieter than a filled button, so it belongs with the flamingo above it.
 */
function HeroAction({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex min-h-tap w-full items-center justify-center gap-3 rounded-control border border-ink px-6 text-ink"
    >
      <span className="wordmark-sm font-normal">{children}</span>
      <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M4 12h16m-6-6 6 6-6 6" />
      </svg>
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
