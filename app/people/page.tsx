import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { Card } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { loadFriendIds, loadPeople } from "@/lib/data/people";
import { currentProfile } from "@/lib/profile-session";
import { Directory } from "./directory";

// People: everyone with a profile in the app. Search, open anyone's profile, and add
// friends with one tap (signed in). Opened from the People tile on Home and from your profile.

export default function PeoplePage() {
  return (
    <Page>
      <PageTitle title="People" caption="Everyone in the app. Add your friends, then pick them when you start a round." />
      <Suspense fallback={<Card><p className="caption text-ink-muted">Loading people…</p></Card>}>
        <PeopleBody />
      </Suspense>
    </Page>
  );
}

async function PeopleBody() {
  await cookies(); // read on every visit
  const [me, people] = await Promise.all([currentProfile(), loadPeople()]);
  const meId = me?.profile?.id ?? null;
  const friendIds = meId ? await loadFriendIds(meId) : [];
  return (
    <>
      {!meId && (
        <p className="caption text-ink-muted">
          <Link href="/profile" className="font-bold text-accent-ink underline">
            Sign in
          </Link>{" "}
          to add friends.
        </p>
      )}
      <Directory people={people} friendIds={friendIds} meId={meId} />
    </>
  );
}
