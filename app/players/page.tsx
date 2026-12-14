import { Suspense } from "react";
import { cookies } from "next/headers";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SectionLabel } from "../components/ui/page-title";
import { isAdmin } from "@/lib/admin-session";
import { loadCurrentEvent } from "@/lib/data/event";
import { NEW_PLAYER, PlayerEditor } from "./player-editor";
import { PlayerRow } from "./player-row";

export default function PlayersPage() {
  return (
    <Page>
      <Suspense
        fallback={
          <>
            <PageTitle title="Players" />
            <Card><p className="caption text-ink-muted">Loading players…</p></Card>
          </>
        }
      >
        <PlayersBody />
      </Suspense>
    </Page>
  );
}

async function PlayersBody() {
  await cookies(); // read on every visit
  const [loaded, admin] = await Promise.all([loadCurrentEvent(), isAdmin()]);

  if (loaded.state !== "ready") {
    return (
      <>
        <PageTitle title="Players" />
        <Card>
          <CardTitle>{loaded.state === "empty" ? "No round yet" : "Can't load players"}</CardTitle>
          <p className="caption mb-4 text-ink-muted">
            {loaded.state === "empty" ? "Set up the round first, then add the players." : loaded.reason}
          </p>
          <ButtonLink href="/setup" variant="primary">Go to Setup</ButtonLink>
        </Card>
      </>
    );
  }

  const { event, roster } = loaded.data;
  const course = { slope: event.slope, courseRating: event.course_rating, par: event.par };
  const groups = [...new Set(roster.map((p) => p.foursome))].sort((a, b) => a - b);
  const places = roster.map((p) => ({ playerId: p.playerId, foursome: p.foursome }));

  return (
    <>
      <PageTitle
        title="Players"
        caption={`${event.course_name}, ${event.tees} tees · Rating ${event.course_rating} · Slope ${event.slope} · Par ${event.par}`}
      />

      <Card>
        <p className="caption text-ink-muted">
          Course handicap = Index × (Slope ÷ 113) + (Rating − Par), rounded. No index? 90% of their usual score over
          par, capped at 36.
        </p>
      </Card>

      {roster.length === 0 && (
        <p className="caption rounded-control border border-dashed border-line-strong px-4 py-3 text-ink-muted">
          Nobody yet. Add as many players as you like, 4 to a foursome.
        </p>
      )}

      {groups.map((f) => {
        const four = roster.filter((p) => p.foursome === f);
        return (
          <section key={f} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <SectionLabel>Foursome {f}</SectionLabel>
              <span className="caption text-ink-muted">{four.length} of 4</span>
            </div>
            <ul className="flex flex-col gap-2">
              {four.map((p) => (
                <PlayerRow
                  key={p.playerId}
                  player={{
                    playerId: p.playerId,
                    name: p.name,
                    foursome: p.foursome,
                    handicapIndex: p.handicapIndex,
                    usualScore: p.usualScore,
                    courseHandicap: p.courseHandicap,
                    nassauTeam: p.nassauTeam,
                  }}
                  admin={admin}
                  eventId={event.id}
                  course={course}
                  nassauOn={event.nassau_on}
                  roster={places}
                />
              ))}
            </ul>
          </section>
        );
      })}

      {admin ? (
        <Card>
          <CardTitle>Add a player</CardTitle>
          <PlayerEditor eventId={event.id} course={course} nassauOn={event.nassau_on} initial={NEW_PLAYER} roster={places} />
        </Card>
      ) : (
        <p className="caption text-center text-ink-muted">To add or change players, unlock Setup with the admin code.</p>
      )}
    </>
  );
}
