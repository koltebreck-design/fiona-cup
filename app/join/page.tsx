import { Suspense } from "react";
import { roundLine } from "@/lib/round-name";
import { cookies } from "next/headers";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { loadCurrentEvent } from "@/lib/data/event";
import { joinedPlayer } from "@/lib/player-session";
import { JoinForm } from "./join-form";
import { LeaveButton } from "./leave-button";

export default function JoinPage() {
  return (
    <Page>
      <Suspense
        fallback={
          <>
            <PageTitle title="Join the round" />
            <Card><p className="caption text-ink-muted">Loading…</p></Card>
          </>
        }
      >
        <JoinBody />
      </Suspense>
    </Page>
  );
}

async function JoinBody() {
  await cookies(); // read on every visit
  const [loaded, me] = await Promise.all([loadCurrentEvent(), joinedPlayer()]);

  if (loaded.state !== "ready") {
    return (
      <>
        <PageTitle title="Join the round" />
        <Card>
          <CardTitle>{loaded.state === "empty" ? "No round yet" : "Can't load the round"}</CardTitle>
          <p className="caption text-ink-muted">
            {loaded.state === "empty" ? "The organizer sets up the round first. Check back soon." : loaded.reason}
          </p>
        </Card>
      </>
    );
  }

  const { event, roster } = loaded.data;
  const caption = roundLine(event);
  const you = me && me.eventId === event.id ? roster.find((p) => p.playerId === me.playerId) : undefined;

  if (you) {
    return (
      <>
        <PageTitle title="You're in" caption={caption} />
        <Card className="flex flex-col gap-4">
          <p className="body">
            This phone keeps score as <b className="heading">{you.name}</b>, for foursome {you.foursome}.
          </p>
          <ButtonLink href="/score" variant="primary">Keep score</ButtonLink>
          <LeaveButton />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageTitle title="Join a round" caption="Enter the round's 4-digit code, then tap your name." />
      <JoinForm />
    </>
  );
}
