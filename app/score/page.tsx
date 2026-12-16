import { Suspense } from "react";
import { roundLine } from "@/lib/round-name";
import { holeCount } from "@/lib/round-holes";
import { cookies } from "next/headers";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { loadCurrentEvent } from "@/lib/data/event";
import { joinedPlayer } from "@/lib/player-session";
import { LeaveButton } from "../join/leave-button";
import { ScoreEntry, type Saved } from "./score-entry";
import { supabaseServer } from "@/lib/supabase/server";
import { isOrderOf } from "@/lib/tee-order";

export default function ScorePage() {
  return (
    <Page>
      <Suspense
        fallback={
          <>
            <PageTitle title="Score" />
            <Card><p className="caption text-ink-muted">Loading your scorecard…</p></Card>
          </>
        }
      >
        <ScoreBody />
      </Suspense>
    </Page>
  );
}

async function ScoreBody() {
  await cookies(); // read on every visit
  const [loaded, me] = await Promise.all([loadCurrentEvent(), joinedPlayer()]);

  if (loaded.state !== "ready") {
    return (
      <>
        <PageTitle title="Score" />
        <Card>
          <CardTitle>{loaded.state === "empty" ? "No round yet" : "Can't load the round"}</CardTitle>
          <p className="caption text-ink-muted">
            {loaded.state === "empty" ? "The organizer sets up the round first." : loaded.reason}
          </p>
        </Card>
      </>
    );
  }

  const { event, holes, roster, scores, beerPutts, closestToPin } = loaded.data;
  const you = me && me.eventId === event.id ? roster.find((p) => p.playerId === me.playerId) : undefined;

  if (!you) {
    return (
      <>
        <PageTitle title="Score" caption={roundLine(event)} />
        {/* Nothing to score yet: the card sits in the middle of the open space under a thin scorecard
            line (the menu's own Score icon, drawn big), so the screen looks deliberate, not empty. */}
        <div className="flex flex-1 flex-col justify-center gap-4 pb-12">
          <svg aria-hidden viewBox="0 0 24 24" className="mx-auto h-12 w-12 text-ink" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3" />
          </svg>
          <Card className="flex flex-col gap-4">
            <CardTitle>Join to keep score</CardTitle>
            <p className="caption text-ink-muted">Enter the round code and pick your name. Then you can score for your foursome.</p>
            <ButtonLink href="/join" variant="primary">Join the round</ButtonLink>
          </Card>
        </div>
      </>
    );
  }

  if (holes.length !== holeCount(event.holes_played)) {
    return (
      <Card>
        <CardTitle>Holes not set up</CardTitle>
        <p className="caption text-ink-muted">Anyone can finish the holes in Settings, under Round and course.</p>
      </Card>
    );
  }

  const group = roster
    .filter((p) => p.foursome === you.foursome)
    .map((p) => ({ id: p.playerId, name: p.name, courseHcp: p.courseHandicap }));
  const ids = new Set(group.map((p) => p.id));
  const saved: Saved = {};
  for (const s of scores) {
    if (!ids.has(s.player_id)) continue;
    (saved[s.hole_number] ??= {})[s.player_id] = { gross: s.gross, putts: s.putts };
  }

  const tee = await supabaseServer()
    .from("tee_orders")
    .select("player_ids")
    .eq("event_id", event.id)
    .eq("foursome", you.foursome)
    .maybeSingle();

  return (
    <>
      <ScoreEntry
        eventId={event.id}
        foursome={you.foursome}
        courseName={event.course_name}
        tees={event.tees}
        holes={holes.map((h) => ({
          number: h.number,
          par: h.par,
          strokeIndex: h.stroke_index,
          alloc: h.alloc_index,
          of: holes.length,
          yards: h.yards ?? null,
        }))}
        // A saved order only counts while the foursome is the same players.
        teeOrder={tee.data && isOrderOf(tee.data.player_ids, [...ids]) ? tee.data.player_ids : null}
        players={group}
        saved={saved}
        snakeOn={event.snake_on}
        locked={event.status === "final"}
        names={Object.fromEntries(roster.map((p) => [p.playerId, p.name]))}
        closest={
          event.closest_to_pin_on
            ? Object.fromEntries(
                closestToPin.filter((c) => c.player_id).map((c) => [c.hole_number, { playerId: c.player_id!, distance: c.distance ?? "" }]),
              )
            : null
        }
        beerPutts={
          event.beer_putt_on
            ? beerPutts
                .filter((b) => ids.has(b.putterId))
                .map((b) => ({ id: b.id, holeNumber: b.holeNumber, putterId: b.putterId, callerIds: b.callerIds }))
            : null
        }
      />
      <div className="flex items-center justify-between gap-3">
        <span className="caption text-ink-muted">Scoring as {you.name}</span>
        <LeaveButton />
      </div>
    </>
  );
}
