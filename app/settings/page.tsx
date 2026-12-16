import Link from "next/link";
import { holesLabel, playedPar } from "@/lib/round-holes";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SectionLabel } from "../components/ui/page-title";
import { adminCodeIsSet, isAdmin } from "@/lib/admin-session";
import { boardData, loadCurrentEvent, loadJoinCode, roundTitle, type CurrentEvent } from "@/lib/data/event";
import { unfinished } from "@/lib/results";
import { buildBoard } from "@/lib/standings";
import { AdminUnlock } from "../setup/admin-unlock";
import { ClearScores } from "../setup/clear-scores";
import { DeleteRound } from "../setup/delete-round";
import { signedInUserId } from "@/lib/profile-session";
import { canDeleteRound } from "@/lib/starter-pass";
import { roundsStartedHere } from "@/lib/starter-session";
import { DbStatus, DbStatusLoading } from "../setup/db-status";
import { FinishRound } from "../setup/finish-round";
import { ThemeToggle } from "../components/theme-toggle";
import { LockButton } from "../setup/lock-button";

// Settings (the round button beside the menu): everything about the current round in one
// place, so anyone can fix the course, players or side games mid-round, finish the round,
// or start the next one.
export default function SettingsPage() {
  return (
    <Page>
      <Suspense
        fallback={
          <>
            <PageTitle title="Round settings" />
            <Card><p className="caption text-ink-muted">Loading the round…</p></Card>
          </>
        }
      >
        <SettingsBody />
      </Suspense>
      <section className="flex flex-col gap-2">
        <SectionLabel>Appearance</SectionLabel>
        <Card>
          <ThemeToggle />
        </Card>
      </section>
      <Suspense fallback={<DbStatusLoading />}>
        <DbStatus />
      </Suspense>
    </Page>
  );
}

async function SettingsBody() {
  await cookies(); // read on every visit
  const loaded = await loadCurrentEvent();
  if (loaded.state !== "ready") {
    return (
      <>
        <PageTitle title="Round settings" />
        <Card>
          <CardTitle>{loaded.state === "empty" ? "No round yet" : "Can't load the round"}</CardTitle>
          <p className="caption mb-4 text-ink-muted">
            {loaded.state === "empty" ? "Start one: pick the course, the players and the side games." : loaded.reason}
          </p>
          {loaded.state === "empty" && <ButtonLink href="/setup" variant="primary">Start a round</ButtonLink>}
        </Card>
      </>
    );
  }
  const current = loaded.data;
  const { event, roster } = current;
  const [code, admin, startedHere, userId] = await Promise.all([loadJoinCode(event.id), isAdmin(), roundsStartedHere(), signedInUserId()]);
  const mayDelete = canDeleteRound(
    { id: event.id, status: event.status, createdBy: event.created_by ?? null },
    { admin, startedHere, userId },
  ).ok;
  const games = [
    event.skins_on && "Skins",
    event.closest_to_pin_on && "Closest to the Pin",
    event.snake_on && "Snake",
    event.nassau_on && "Nassau",
    event.beer_putt_on && "Beer Putt",
  ].filter(Boolean);

  return (
    <>
      <PageTitle title="Round settings" caption={`${roundTitle(event)} · ${event.course_name}`} />
      {/* Once play has started, finishing is the thing people come here for. */}
      {event.status !== "setup" && <Finish current={current} />}
      <section className="flex flex-col gap-2">
        <SectionLabel>This round</SectionLabel>
        <SettingsRow href="/setup" title="Round and course" detail={`${event.course_name}, ${event.tees} tees · ${holesLabel(event.holes_played, event.start_hole)}, par ${playedPar(current.allHoles, event.holes_played)}`} />
        <SettingsRow href="/players" title="Players and handicaps" detail={rosterSummary(roster.map((p) => p.foursome))} />
        <SettingsRow href="/setup/games" title="Side games" detail={games.length > 0 ? games.join(", ") : "None switched on"} />
        {code && (
          <div className="flex min-h-tap items-center justify-between gap-3 rounded-control border border-line glass px-4 py-3">
            <span className="flex flex-col">
              <span className="body font-bold">Round code</span>
              <span className="caption text-ink-muted">Friends type it on Join</span>
            </span>
            <span className="score">{code}</span>
          </div>
        )}
      </section>
      {event.status === "setup" && <Finish current={current} />}
      <section className="flex flex-col gap-2">
        <SectionLabel>Next round</SectionLabel>
        <SettingsRow
          href="/setup?new=1"
          title="Start a new round"
          detail={event.status === "live" ? "A separate round. This one stays on for everyone in it." : "Starts from this course. This round stays saved."}
        />
      </section>
      {mayDelete && (
        <DeleteRound eventId={event.id} title={`${roundTitle(event)} at ${event.course_name}`} players={roster.length} holesSaved={current.scores.length} />
      )}
      {/* Wiping every score is the one thing that still needs the admin code. */}
      {admin ? (
        <>
          <ClearScores eventId={event.id} holesSaved={current.scores.length} />
          <LockButton />
        </>
      ) : (
        adminCodeIsSet() && <AdminUnlock />
      )}
    </>
  );
}

function SettingsRow({ href, title, detail }: { href: string; title: string; detail: string }) {
  return (
    <Link href={href} className="flex min-h-tap items-center justify-between gap-3 rounded-control border border-line glass px-4 py-3">
      <span className="flex min-w-0 flex-col">
        <span className="body font-bold">{title}</span>
        <span className="caption text-ink-muted">{detail}</span>
      </span>
      <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-accent-ink" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
  );
}

function rosterSummary(foursomes: number[]): string {
  if (foursomes.length === 0) return "Nobody added yet";
  const groups = new Set(foursomes).size;
  return `${foursomes.length} player${foursomes.length === 1 ? "" : "s"} in ${groups} foursome${groups === 1 ? "" : "s"}`;
}

function Finish({ current }: { current: CurrentEvent }) {
  const data = boardData(current);
  const board = buildBoard(data.holes, data.players, data.scores, data.isCup);
  return (
    <FinishRound
      eventId={current.event.id}
      isCup={data.isCup}
      final={current.event.status === "final"}
      anyScores={current.scores.length > 0}
      notDone={unfinished(board.rows).map((p) => `${p.name} (${p.thru === 0 ? "no scores" : `thru ${p.thru}`})`)}
    />
  );
}
