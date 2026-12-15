import { Suspense } from "react";
import { cookies } from "next/headers";
import { LiveBoard } from "../components/live-board";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { boardData, loadCurrentEvent, roundTitle } from "@/lib/data/event";
import { joinedPlayer } from "@/lib/player-session";
import type { ReactionRow } from "@/lib/reactions";
import { supabaseServer } from "@/lib/supabase/server";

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
  const isCup = event.kind === "cup";
  // Reactions on the Feed (none yet if the table isn't there: the Feed still shows the moments).
  const saved = await supabaseServer().from("reactions").select("moment_key, player_id, emoji").eq("event_id", event.id);
  const reactions: ReactionRow[] = (saved.data ?? []).map((r) => ({ momentKey: r.moment_key, playerId: r.player_id, emoji: r.emoji }));
  const mine = me?.eventId === event.id && loaded.data.roster.some((p) => p.playerId === me.playerId) ? me.playerId : null;
  return (
    <>
      <PageTitle title="Leaderboard" caption={`${roundTitle(event)} · ${event.course_name}`} />
      <LiveBoard {...boardData(loaded.data)} feed={{ reactions, me: mine }} />
      <p className="caption text-ink-muted">
        {isCup
          ? "Lowest net wins the Cup. Highest net carries Fiona home for the year. "
          : "Lowest net wins. "}
        Ties at the end go to the back 9, then the last 6, last 3 and the 18th. No hole counts worse than net double
        bogey.
        {event.beer_putt_on && " BAR TAB marks whoever owes the most Beer Putt beers."}
      </p>
    </>
  );
}
