import { Suspense } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { adminCodeIsSet, isAdmin } from "@/lib/admin-session";
import { loadCurrentEvent, loadJoinCode, roundTitle } from "@/lib/data/event";
import { AdminUnlock } from "./admin-unlock";
import { DbStatus, DbStatusLoading } from "./db-status";
import { EventForm, type EventFormValues } from "./event-form";
import { ClearScores } from "./clear-scores";
import { FinishRound } from "./finish-round";
import { boardData, type CurrentEvent } from "@/lib/data/event";
import { unfinished } from "@/lib/results";
import { buildBoard } from "@/lib/standings";
import { LockButton } from "./lock-button";

export default function SetupPage({ searchParams }: PageProps<"/setup">) {
  return (
    <Page>
      <PageTitle title="Setup" caption="Round type, course, round code, holes and side games. Anyone in the group can set up a round." />
      <Suspense fallback={<DbStatusLoading />}>
        <DbStatus />
      </Suspense>
      <Suspense fallback={<Card><p className="caption text-ink-muted">Loading setup…</p></Card>}>
        <SetupBody searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function SetupBody({ searchParams }: { searchParams: PageProps<"/setup">["searchParams"] }) {
  await cookies(); // read on every visit
  const admin = await isAdmin();

  const loaded = await loadCurrentEvent();
  if (loaded.state === "offline") {
    return (
      <Card>
        <CardTitle>Can&apos;t load setup</CardTitle>
        <p className="caption text-ink-muted">{loaded.reason}</p>
      </Card>
    );
  }

  const current = loaded.state === "ready" ? loaded.data : null;
  const startNew = !current || (await searchParams).new === "1";

  // A new round starts from the last round's course, so a repeat course is one tap.
  const base = current?.event;
  const byNumber = new Map((current?.holes ?? []).map((h) => [h.number, h]));
  const course = {
    courseName: base?.course_name ?? "",
    tees: base?.tees ?? "",
    courseRating: base ? String(base.course_rating) : "",
    slope: base ? String(base.slope) : "",
    pars: Array.from({ length: 18 }, (_, i) => String(byNumber.get(i + 1)?.par ?? 4)),
    strokeIndexes: Array.from({ length: 18 }, (_, i) => String(byNumber.get(i + 1)?.stroke_index ?? "")),
    skinsOn: base?.skins_on ?? true,
    closestToPinOn: base?.closest_to_pin_on ?? true,
    snakeOn: base?.snake_on ?? true,
    nassauOn: base?.nassau_on ?? false,
    beerPuttOn: base?.beer_putt_on ?? true,
  };

  let initial: EventFormValues;
  if (!startNew && base) {
    initial = {
      ...course,
      eventId: base.id,
      kind: base.kind,
      playDate: base.play_date,
      firstTee: base.first_tee?.slice(0, 5) ?? "",
      joinCode: (await loadJoinCode(base.id)) ?? "",
    };
  } else {
    await io(); // read today's date on every visit
    // Today on the West Coast (the server's own clock is on UTC). "en-CA" writes dates as 2026-12-27.
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
    initial = { ...course, eventId: null, kind: "regular", playDate: date, firstTee: "", joinCode: "" };
  }

  const copyFrom =
    startNew && current && current.roster.length > 0
      ? { eventId: current.event.id, count: current.roster.length, label: `${roundTitle(current.event)}, ${current.event.course_name}` }
      : null;

  return (
    <>
      {startNew ? (
        current && (
          <Card className="flex items-center justify-between gap-3">
            <span className="flex flex-col">
              <span className="body font-bold">New round</span>
              <span className="caption text-ink-muted">
                {current.event.status === "live"
                  ? "A round is in progress. Saving a new one moves everyone over to it, so finish this one first."
                  : "Starts from the last round's course. Change what you need."}
              </span>
            </span>
            <ButtonLink href="/setup" variant="quiet">Cancel</ButtonLink>
          </Card>
        )
      ) : (
        current && (
          <>
            {/* First thing on Setup once play has started: the end-of-day button. */}
            {current.event.status !== "setup" && <Finish current={current} />}
            <Card className="flex items-center justify-between gap-3">
              <span className="flex flex-col">
                <span className="body font-bold">Players and handicaps</span>
                <span className="caption text-ink-muted">{rosterSummary(current.roster.map((p) => p.foursome))}</span>
              </span>
              <ButtonLink href="/players">Players</ButtonLink>
            </Card>
            <Card className="flex items-center justify-between gap-3">
              <span className="flex flex-col">
                <span className="body font-bold">Playing another day?</span>
                <span className="caption text-ink-muted">Start a new round. This one stays saved.</span>
              </span>
              <ButtonLink href="/setup?new=1">New round</ButtonLink>
            </Card>
          </>
        )
      )}
      <EventForm key={initial.eventId ?? "new"} initial={initial} copyFrom={copyFrom} />
      {!startNew && current && current.event.status === "setup" && <Finish current={current} />}
      {/* Wiping every score is the one thing that still needs the admin code. */}
      {!startNew && current && (admin ? (
        <>
          <ClearScores eventId={current.event.id} holesSaved={current.scores.length} />
          <LockButton />
        </>
      ) : (
        adminCodeIsSet() && <AdminUnlock />
      ))}
    </>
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
