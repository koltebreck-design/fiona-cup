import { Suspense } from "react";
import { roundLine } from "@/lib/round-name";
import { cookies } from "next/headers";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { boardData, loadCurrentEvent } from "@/lib/data/event";
import { loadRoundPersonas } from "@/lib/data/personas";
import { GamesView } from "./games-view";

export default function GamesPage() {
  return (
    <Page>
      <Suspense
        fallback={
          <>
            <PageTitle title="Side games" />
            <Card><p className="caption text-ink-muted">Loading side games…</p></Card>
          </>
        }
      >
        <Games />
      </Suspense>
    </Page>
  );
}

async function Games() {
  await cookies(); // read on every visit
  const loaded = await loadCurrentEvent();
  if (loaded.state !== "ready") {
    return (
      <>
        <PageTitle title="Side games" />
        <Card>
          <CardTitle>{loaded.state === "empty" ? "No round yet" : "Can't load side games"}</CardTitle>
          <p className="caption text-ink-muted">{loaded.state === "empty" ? "Side games appear once a round is set up." : loaded.reason}</p>
        </Card>
      </>
    );
  }
  const { event, roster, closestToPin } = loaded.data;
  const board = boardData(loaded.data);
  const teams = new Map(roster.map((p) => [p.playerId, p.nassauTeam]));
  const personas = await loadRoundPersonas(roster.map((p) => p.playerId));
  return (
    <>
      <PageTitle title="Side games" caption={roundLine(event)} />
      <GamesView
        eventId={event.id}
        holes={board.holes}
        players={board.players.map((p) => ({ ...p, nassauTeam: teams.get(p.id) ?? null }))}
        scores={board.scores}
        beerPutts={board.beerPutts}
        closest={closestToPin.map((c) => ({ hole: c.hole_number, playerId: c.player_id, distance: c.distance }))}
        personas={personas}
        on={{
          skins: event.skins_on,
          closest: event.closest_to_pin_on,
          snake: event.snake_on,
          nassau: event.nassau_on,
          beer: event.beer_putt_on,
        }}
      />
    </>
  );
}
