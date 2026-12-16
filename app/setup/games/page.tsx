import { Suspense } from "react";
import { roundLine } from "@/lib/round-name";
import { cookies } from "next/headers";
import { ButtonLink } from "../../components/ui/button";
import { Card, CardTitle } from "../../components/ui/card";
import { Page } from "../../components/ui/page-shell";
import { PageTitle } from "../../components/ui/page-title";
import { loadCurrentEvent } from "@/lib/data/event";
import { currentProfile } from "@/lib/profile-session";
import { RoundSteps } from "../round-steps";
import { SideGamesForm } from "./side-games-form";

// Side games: step 3 of a new round (?new=1), or changed mid-round from Settings.
export default function SideGamesPage({ searchParams }: PageProps<"/setup/games">) {
  return (
    <Page>
      <Suspense fallback={<Card><p className="caption text-ink-muted">Loading side games…</p></Card>}>
        <SideGamesBody searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function SideGamesBody({ searchParams }: { searchParams: PageProps<"/setup/games">["searchParams"] }) {
  await cookies(); // read on every visit
  const isNew = (await searchParams).new === "1";
  const loaded = await loadCurrentEvent();
  if (loaded.state !== "ready") {
    return (
      <>
        <PageTitle title="Side games" />
        <Card>
          <CardTitle>{loaded.state === "empty" ? "No round yet" : "Can't load the round"}</CardTitle>
          <p className="caption mb-4 text-ink-muted">{loaded.state === "empty" ? "Start a round first." : loaded.reason}</p>
          <ButtonLink href="/setup" variant="primary">Start a round</ButtonLink>
        </Card>
      </>
    );
  }
  const { event, roster } = loaded.data;
  const myPlayer = (await currentProfile())?.profile?.playerId ?? null;
  const me = roster.some((p) => p.playerId === myPlayer) ? myPlayer! : "";
  return (
    <>
      {isNew ? (
        <>
          <PageTitle title="New round" caption="Last step. You can change these any time in Settings." />
          <RoundSteps current={3} />
        </>
      ) : (
        <PageTitle
          title="Side games"
          caption={`${roundLine(event)}. Changes show on everyone's phone.`}
          aside={<ButtonLink href="/settings" variant="quiet">Done</ButtonLink>}
        />
      )}
      <SideGamesForm
        eventId={event.id}
        startRound={isNew}
        nine={event.holes_played !== "all"}
        me={me}
        players={loaded.data.roster.map((p) => ({ id: p.playerId, name: p.name }))}
        initial={{
          skinsOn: event.skins_on,
          closestToPinOn: event.closest_to_pin_on,
          snakeOn: event.snake_on,
          nassauOn: event.nassau_on,
          beerPuttOn: event.beer_putt_on,
        }}
      />
    </>
  );
}
