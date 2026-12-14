import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { LogoBadge } from "./components/logo-badge";
import { StandingRow } from "./components/standing-row";
import { ButtonLink } from "./components/ui/button";
import { Card, CardTitle } from "./components/ui/card";
import { Page } from "./components/ui/page-shell";
import { SampleNotice } from "./components/ui/page-title";
import { Tag } from "./components/ui/tag";
import { fionaId, standings } from "@/lib/fake-data";
import { loadCurrentEvent, roundTitle } from "@/lib/data/event";
import { joinedPlayer } from "@/lib/player-session";

const MORE = [
  { href: "/leaderboard", label: "Live leaderboard", detail: "Net scores, updated as you play" },
  { href: "/games", label: "Side games", detail: "Skins, pins, snake, Nassau and the Beer Bank" },
  { href: "/results", label: "Results", detail: "Winners, Fiona and every side game" },
  { href: "/hall-of-shame", label: "Hall of Shame", detail: "Every Fiona carrier, by year" },
  { href: "/players", label: "Players and handicaps", detail: "Course handicaps for today" },
  { href: "/setup", label: "Setup", detail: "Admin only: new rounds, course, code and side games" },
];

export default function Home() {
  const rows = standings(false);
  const fiona = fionaId(rows);
  const leader = rows[0];
  const fionaRow = rows.find((r) => r.player.id === fiona)!;

  return (
    <Page>
      <Suspense fallback={<Hero title="Fiona Golf" detail="Loading the round…" />}>
        <RoundHero />
      </Suspense>

      <Card>
        <CardTitle aside={<Link href="/leaderboard" className="flex min-h-tap items-center px-2 label text-accent-ink">Full board</Link>}>
          Right now
        </CardTitle>
        <ol className="flex flex-col gap-2">
          <StandingRow row={leader} position={1} isLeader isFiona={false} />
          <StandingRow row={fionaRow} position={rows.length} isLeader={false} isFiona />
        </ol>
      </Card>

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

      <SampleNotice />
    </Page>
  );
}

const STATUS = {
  setup: { text: "Getting ready", tone: "neutral" },
  live: { text: "Round in progress", tone: "go" },
  final: { text: "Final", tone: "neutral" },
} as const;

function Hero({ title, detail, tag, action }: { title: string; detail: string; tag?: ReactNode; action?: ReactNode }) {
  return (
    <>
      <section className="flex flex-col items-center gap-4 pt-4 text-center">
        <LogoBadge size={160} priority />
        <h1 className="display-xl">{title}</h1>
        <p className="body text-ink-muted">{detail}</p>
        {tag}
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
        title="Fiona Golf"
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
      title={roundTitle(event)}
      detail={`${date} · ${event.course_name}`}
      tag={
        <span className="flex flex-wrap justify-center gap-2">
          <Tag tone={event.kind === "cup" ? "accent" : "neutral"}>{event.kind === "cup" ? "Fiona Cup" : "Regular round"}</Tag>
          <Tag tone={status.tone}>{status.text}</Tag>
        </span>
      }
      action={
        <ButtonLink href={joined ? "/score" : "/join"} variant="primary" className="w-full">
          {joined ? "Keep score" : "Join the round"}
        </ButtonLink>
      }
    />
  );
}

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-accent-ink" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
