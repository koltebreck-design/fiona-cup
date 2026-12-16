import { Suspense } from "react";
import { InfoNote } from "../components/ui/info-note";
import { cookies } from "next/headers";
import { LiveBoard } from "../components/live-board";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { boardData, loadCurrentEvent, roundTitle } from "@/lib/data/event";
import { joinedPlayer } from "@/lib/player-session";

export default function LeaderboardPage() {
  return (
    <Page>
      <Suspense
        fallback={
          <>
            <PageTitle title="Leaderboard" />
            <Card><p className="caption text-ink-muted">Loading the board…</p></Card>
          </>
        }
      >
        <Board />
      </Suspense>
    </Page>
  );
}

async function Board() {
  await cookies(); // read on every visit
  const [loaded, me] = await Promise.all([loadCurrentEvent(), joinedPlayer()]);
  if (loaded.state !== "ready") {
    return (
      <>
        <PageTitle title="Leaderboard" />
        <Card>
          <CardTitle>{loaded.state === "empty" ? "No round yet" : "Can't load the board"}</CardTitle>
          <p className="caption text-ink-muted">
            {loaded.state === "empty" ? "The board appears once a round is set up." : loaded.reason}
          </p>
        </Card>
      </>
    );
  }
  const { event } = loaded.data;
  // The board only shows a round that's in play. Before the first score, or once the round is
  // finished, it says so instead (a finished round's final board lives in Scorecards).
  if (event.status !== "live") {
    const done = event.status === "final";
    return (
      <>
        <PageTitle title="Leaderboard" />
        <Card className="flex flex-col gap-4">
          <CardTitle>{done ? "No round in play" : "Not teed off yet"}</CardTitle>
          <p className="caption text-ink-muted">
            {done
              ? `${roundTitle(event)} at ${event.course_name} is finished. Its final standings are in Scorecards. The board comes back when the next round tees off.`
              : `${roundTitle(event)} at ${event.course_name} is getting ready. The board goes live with the first score.`}
          </p>
          {done ? (
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`/results?round=${event.id}`} variant="primary">See scorecards</ButtonLink>
              <ButtonLink href="/join">Join a round</ButtonLink>
            </div>
          ) : (
            <ButtonLink href={me?.eventId === event.id ? "/score" : "/join"} variant="primary">
              {me?.eventId === event.id ? "Keep score" : "Join the round"}
            </ButtonLink>
          )}
        </Card>
      </>
    );
  }
  const isCup = event.kind === "cup";
  return (
    <>
      <PageTitle title="Leaderboard" caption={`${roundTitle(event)} · ${event.course_name}`} />
      <LiveBoard {...boardData(loaded.data)} />
      <InfoNote title="How the board works">
        <p>
          {isCup
            ? "Lowest net wins the Cup. Highest net carries Fiona home for the year. "
            : "Lowest net wins. "}
          Ties at the end go to the back 9, then the last 6, last 3 and the 18th. No hole counts worse than net double
          bogey.
          {event.beer_putt_on && " BAR TAB marks whoever owes the most Beer Putt beers."}
        </p>
      </InfoNote>
    </>
  );
}
