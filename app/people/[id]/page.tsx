import { Suspense } from "react";
import { cookies } from "next/headers";
import { ButtonLink } from "../../components/ui/button";
import { Card, CardTitle } from "../../components/ui/card";
import { Page } from "../../components/ui/page-shell";
import { loadHistory } from "@/lib/data/history";
import { loadFriendIds, loadFriends, loadPerson, loadRecords } from "@/lib/data/people";
import { personStats } from "@/lib/people";
import { currentProfile } from "@/lib/profile-session";
import { PublicProfile } from "../public-profile";

// /people/<id>: anyone's public profile (see public-profile.tsx).
export default function PersonPage({ params }: PageProps<"/people/[id]">) {
  return (
    <Page>
      <Suspense fallback={<Card><p className="caption text-ink-muted">Loading profile…</p></Card>}>
        <PersonBody params={params} />
      </Suspense>
    </Page>
  );
}

async function PersonBody({ params }: { params: PageProps<"/people/[id]">["params"] }) {
  await cookies(); // read on every visit
  const { id } = await params;
  const [person, me] = await Promise.all([loadPerson(id), currentProfile()]);
  if (!person) {
    return (
      <Card>
        <CardTitle>Can&apos;t find that person</CardTitle>
        <p className="caption mb-4 text-ink-muted">They may have left the app.</p>
        <ButtonLink href="/people">All people</ButtonLink>
      </Card>
    );
  }
  const meId = me?.profile?.id ?? null;
  const [history, records, friends, myFriends] = await Promise.all([
    person.playerId ? loadHistory(person.playerId) : Promise.resolve([]),
    person.playerId ? loadRecords(person.playerId) : Promise.resolve({ cupWins: [], fionaYears: [] }),
    loadFriends(person.id),
    meId ? loadFriendIds(meId) : Promise.resolve([]),
  ]);
  return (
    <PublicProfile
      person={person}
      stats={personStats(history, records.cupWins, records.fionaYears)}
      history={history}
      friends={friends}
      friend={meId === null ? null : meId === person.id ? "me" : myFriends.includes(person.id)}
    />
  );
}
