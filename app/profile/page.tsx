import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { Avatar } from "../components/avatar";
import { Card, CardTitle } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SectionLabel } from "../components/ui/page-title";
import { loadHistory, unclaimedPlayers } from "@/lib/data/history";
import { currentProfile, type Profile } from "@/lib/profile-session";
import { COLOR_NAMES, formatIndex } from "@/lib/profile-rules";
import { PERSONAS } from "@/lib/personas";
import { ClaimPlayer } from "./claim-player";
import { RoundRow } from "./round-row";
import { ButtonLink } from "../components/ui/button";
import { FriendsStrip } from "../people/friends-strip";
import { loadFriends } from "@/lib/data/people";
import { PersonaPicker } from "./persona-picker";
import { PhotoPicker } from "./photo-picker";
import { ProfileForm } from "./profile-form";
import { SignInForm } from "./sign-in-form";
import { SignOutButton, UnlinkButton } from "./sign-out";

// Your profile: sign in with your email, then your photo, name, nickname, handicap
// index, color and every round you've played in the app.

export default function ProfilePage() {
  return (
    <Page>
      <Suspense fallback={<Card><p className="caption text-ink-muted">Loading your profile…</p></Card>}>
        <ProfileBody />
      </Suspense>
    </Page>
  );
}

async function ProfileBody() {
  await cookies(); // read on every visit
  const me = await currentProfile();

  if (!me) {
    return (
      <>
        <PageTitle title="Your profile" caption="Your rounds, photo and handicap, on any phone. Sign in with your email." />
        <Card>
          <SignInForm />
        </Card>
      </>
    );
  }

  if (!me.profile) {
    return (
      <>
        <PageTitle title="Set up your profile" caption="Friends see your name, nickname, color and photo next to your scores." />
        <Card>
          <ProfileForm isNew initial={{ displayName: "", nickname: null, handicapIndex: null, color: "teal" }} />
        </Card>
        <div className="flex justify-center">
          <SignOutButton />
        </div>
      </>
    );
  }

  const p = me.profile;
  const [history, claimable, friends] = await Promise.all([
    p.playerId ? loadHistory(p.playerId) : Promise.resolve([]),
    p.playerId ? Promise.resolve([]) : unclaimedPlayers(),
    loadFriends(p.id),
  ]);
  const last = history.find((r) => r.holesPlayed > 0);

  return (
    <>
      <ProfileHeader profile={p} rounds={history.filter((r) => r.holesPlayed > 0).length} />

      {/* Your friends: pick them on Players when you start a round. */}
      <Card>
        <CardTitle aside={<Link href={`/people/${p.id}`} className="caption font-bold text-accent-ink underline">See your public profile</Link>}>
          Friends{friends.length > 0 ? ` · ${friends.length}` : ""}
        </CardTitle>
        {friends.length > 0 ? (
          <div className="mb-4">
            <FriendsStrip friends={friends} />
          </div>
        ) : (
          <p className="caption mb-4 text-ink-muted">
            Add your friends and they&apos;re one tap away when you start a round, handicaps filled in.
          </p>
        )}
        <ButtonLink href="/people" className="w-full">
          Find people
        </ButtonLink>
      </Card>

      {last && (
        <section className="flex flex-col gap-2">
          <SectionLabel>Last round</SectionLabel>
          <RoundRow round={last} highlight />
        </section>
      )}

      <Card>
        <CardTitle>Your persona</CardTitle>
        <p className="caption mb-4 text-ink-muted">
          Who are you on the course? Your persona brings its own mini-challenge to every round you join, and the whole
          group sees it on the Games screen.
        </p>
        <PersonaPicker current={p.persona} />
      </Card>

      <Card>
        <CardTitle>Photo</CardTitle>
        <PhotoPicker hasPhoto={p.photoUrl !== null} />
      </Card>

      <Card>
        <CardTitle>Edit profile</CardTitle>
        <ProfileForm
          isNew={false}
          initial={{ displayName: p.displayName, nickname: p.nickname, handicapIndex: p.handicapIndex, color: p.color }}
        />
      </Card>

      <section className="flex flex-col gap-2">
        <SectionLabel>Round history</SectionLabel>
        {p.playerId ? (
          history.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {history.map((r) => (
                <li key={r.eventId}>
                  <RoundRow round={r} />
                </li>
              ))}
            </ul>
          ) : (
            <Card>
              <p className="caption text-ink-muted">No rounds yet. Your next round shows up here.</p>
            </Card>
          )
        ) : (
          <Card>
            <p className="body mb-4">
              Your rounds show up here once you join one while signed in. Played before you had a profile? Pick your name.
            </p>
            {claimable.length > 0 ? (
              <ClaimPlayer players={claimable} />
            ) : (
              <p className="caption text-ink-muted">No past names to pick yet.</p>
            )}
          </Card>
        )}
        {p.playerId && (
          <div className="flex justify-end">
            <UnlinkButton />
          </div>
        )}
      </section>

      <div className="flex justify-center">
        <SignOutButton />
      </div>
    </>
  );
}

function ProfileHeader({ profile: p, rounds }: { profile: Profile; rounds: number }) {
  return (
    <section className="flex items-center gap-4">
      <Avatar name={p.displayName} photoUrl={p.photoUrl} color={p.color} size={112} />
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="title break-words">{p.displayName}</h1>
        {p.nickname && <p className="body text-ink-muted">“{p.nickname}”</p>}
        {p.persona && (
          <p className="caption font-bold text-accent-ink">
            <span aria-hidden>{PERSONAS[p.persona].icon}</span> {PERSONAS[p.persona].name}
          </p>
        )}
        <dl className="flex flex-wrap gap-x-4 gap-y-1 caption text-ink-muted">
          <div className="flex gap-1">
            <dt>Index</dt>
            <dd className="font-bold text-ink">{formatIndex(p.handicapIndex)}</dd>
          </div>
          <div className="flex gap-1">
            <dt>Rounds</dt>
            <dd className="font-bold text-ink">{rounds}</dd>
          </div>
          <div className="flex gap-1">
            <dt>Color</dt>
            <dd className="font-bold text-ink">{COLOR_NAMES[p.color]}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
