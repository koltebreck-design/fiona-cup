import { Suspense } from "react";
import { InfoNote } from "../components/ui/info-note";
import { roundCourse } from "@/lib/setup-rules";
import { holesLabel } from "@/lib/round-holes";
import { cookies } from "next/headers";
import { ButtonLink } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SectionLabel } from "../components/ui/page-title";
import { loadCurrentEvent } from "@/lib/data/event";
import { loadFriends } from "@/lib/data/people";
import { friendsToAdd } from "@/lib/people";
import { currentProfile } from "@/lib/profile-session";
import Link from "next/link";
import { FriendPicker } from "./friend-picker";
import { NEW_PLAYER, PlayerEditor } from "./player-editor";
import { PlayerRow } from "./player-row";
import { RoundSteps } from "../setup/round-steps";

export default function PlayersPage({ searchParams }: PageProps<"/players">) {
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
        <PlayersBody searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function PlayersBody({ searchParams }: { searchParams: PageProps<"/players">["searchParams"] }) {
  await cookies(); // read on every visit
  // ?new=1: step 2 of starting a round. Otherwise opened from Settings mid-round.
  const isNew = (await searchParams).new === "1";
  const [loaded, me] = await Promise.all([loadCurrentEvent(), currentProfile()]);

  if (loaded.state !== "ready") {
    return (
      <>
        <PageTitle title="Players" />
        <Card>
          <CardTitle>{loaded.state === "empty" ? "No round yet" : "Can't load players"}</CardTitle>
          <p className="caption mb-4 text-ink-muted">
            {loaded.state === "empty" ? "Set up the round first, then add the players." : loaded.reason}
          </p>
          <ButtonLink href="/setup" variant="primary">Start a round</ButtonLink>
        </Card>
      </>
    );
  }

  const { event, roster, allHoles } = loaded.data;
  const course = roundCourse({ slope: event.slope, courseRating: event.course_rating, par: event.par }, event.holes_played, allHoles);
  const nine = course.nine;
  const groups = [...new Set(roster.map((p) => p.foursome))].sort((a, b) => a - b);
  const places = roster.map((p) => ({ playerId: p.playerId, foursome: p.foursome }));
  const meId = me?.profile?.id ?? null;
  const allFriends = meId ? await loadFriends(meId) : null;
  const friends = allFriends && friendsToAdd(allFriends, roster.map((p) => p.playerId), meId);

  return (
    <>
      <PageTitle
        title={isNew ? "New round" : "Players"}
        caption={`${event.course_name}, ${event.tees} tees · Rating ${event.course_rating} · Slope ${event.slope} · Par ${nine ? `${nine.par} (${holesLabel(event.holes_played, event.start_hole)})` : event.par}`}
        aside={isNew ? undefined : <ButtonLink href="/settings" variant="quiet">Done</ButtonLink>}
      />
      {isNew && <RoundSteps current={2} />}

      <InfoNote title="How course handicaps work">
        <p>
          {nine
            ? "9-hole course handicap = half the Index × (Slope ÷ 113) + (half the Rating − Par of the nine), rounded. No index? Half of 90% of their usual 18-hole score over par."
            : "Course handicap = Index × (Slope ÷ 113) + (Rating − Par), rounded. No index? 90% of their usual score over par, capped at 36."}
        </p>
      </InfoNote>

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
                  admin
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

      {/* Your friends, ready to tick: their name and index fill in from their profile. */}
      <Card>
        <CardTitle>Add friends</CardTitle>
        {friends === null ? (
          <p className="caption text-ink-muted">
            <Link href="/profile" className="font-bold text-accent-ink underline">Sign in</Link> to pick from your
            friends, with their handicaps filled in.
          </p>
        ) : (
          <FriendPicker
            key={friends.map((f) => f.id).join()}
            eventId={event.id}
            friends={friends}
            hasFriends={(allFriends ?? []).length > 0}
          />
        )}
      </Card>

      <Card>
        <CardTitle>Add a player</CardTitle>
        <PlayerEditor
          eventId={event.id}
          course={course}
          nassauOn={event.nassau_on}
          initial={NEW_PLAYER}
          roster={places}
          addIsPrimary={!isNew || roster.length === 0}
        />
      </Card>
      {isNew && (
        <ButtonLink href="/setup/games?new=1" variant={roster.length > 0 ? "primary" : "secondary"}>
          Next: side games
        </ButtonLink>
      )}
    </>
  );
}
