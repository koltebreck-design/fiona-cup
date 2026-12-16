import Link from "next/link";
import { Avatar } from "../components/avatar";
import { Card } from "../components/ui/card";
import { SectionLabel } from "../components/ui/page-title";
import { RoundRow } from "../profile/round-row";
import { formatIndex } from "@/lib/profile-rules";
import { Trophy } from "../hall/trophies";
import { PERSONAS } from "@/lib/personas";
import type { HistoryRound } from "@/lib/history";
import type { Person, PersonStats } from "@/lib/people";
import { FriendButton } from "./friend-button";
import { FriendsStrip } from "./friends-strip";

// Someone's public profile: what everyone in the app can see. Their picture, name, nickname,
// handicap index, Cup record (wins and Fiona years), persona, their numbers, friends and rounds.
// Never their email. `friend` is null when you're signed out and "me" on your own.
export function PublicProfile({
  person: p,
  stats,
  history,
  friends,
  friend,
}: {
  person: Person;
  stats: PersonStats;
  history: HistoryRound[];
  friends: Person[];
  friend: boolean | null | "me";
}) {
  const persona = p.persona ? PERSONAS[p.persona] : null;
  const numbers = [
    { label: "Index", value: formatIndex(p.handicapIndex) },
    { label: "Rounds", value: String(stats.rounds) },
    { label: "Best 18", value: stats.best === null ? "–" : String(stats.best) },
    { label: "Average", value: stats.average === null ? "–" : String(stats.average) },
  ];
  return (
    <>
      <section className="flex flex-col items-center gap-3 text-center">
        <Avatar name={p.displayName} photoUrl={p.photoUrl} color={p.color} size={128} />
        <div className="flex flex-col items-center gap-1">
          <h1 className="title break-words">{p.displayName}</h1>
          {p.nickname && <p className="body text-ink-muted">“{p.nickname}”</p>}
        </div>
      </section>

      {friend === "me" ? (
        <Link href="/profile" className="inline-flex min-h-tap items-center justify-center rounded-control border border-line-strong glass px-6 body font-semibold text-ink">
          Edit your profile
        </Link>
      ) : friend !== null ? (
        <FriendButton personId={p.id} isFriend={friend} />
      ) : (
        <p className="caption text-center text-ink-muted">
          <Link href="/profile" className="font-bold text-accent-ink underline">Sign in</Link> to add {p.displayName} as a friend.
        </p>
      )}

      {/* Their Fiona Cup record: how many Cups they've won and how many times they've carried
          Fiona home, with the years under each. */}
      <dl className="grid grid-cols-2 gap-2">
        {[
          { hall: "fame" as const, label: "Cup wins", years: stats.cupWins },
          { hall: "shame" as const, label: "Carried Fiona", years: stats.fionaYears },
        ].map((r) => (
          <div key={r.hall} className="flex flex-col items-center gap-1 rounded-card border border-line glass px-2 py-3 text-center">
            {/* None yet: a small trophy and quiet words, not a big 0 that reads like an empty scoreboard. */}
            <Trophy hall={r.hall} width={r.years.length > 0 ? (r.hall === "fame" ? 40 : 34) : 24} />
            {/* The label comes first for screen readers; on screen the number sits above it. */}
            <dt className="order-2 caption text-ink-muted">{r.label}</dt>
            {r.years.length > 0 ? (
              <dd className="order-1 score-xl">{r.years.length}</dd>
            ) : (
              <dd className="order-1 body font-semibold text-ink-muted">None yet</dd>
            )}
            {r.years.length > 0 && <dd className="order-3 caption text-ink-muted">{r.years.join(" · ")}</dd>}
          </div>
        ))}
      </dl>

      <dl className="grid grid-cols-4 gap-2">
        {numbers.map((n) => (
          <div key={n.label} className="flex flex-col items-center gap-1 rounded-control border border-line glass px-2 py-3">
            <dt className="caption text-ink-muted">{n.label}</dt>
            <dd className="score">{n.value}</dd>
          </div>
        ))}
      </dl>

      {persona && (
        <Card>
          <p className="label text-ink-muted">Persona</p>
          <p className="heading mt-1">
            <span aria-hidden>{persona.icon}</span> {persona.name}
          </p>
          <p className="body text-ink-muted">{persona.line}</p>
          <p className="caption mt-2">{persona.rule}</p>
        </Card>
      )}

      {friends.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionLabel>Friends · {friends.length}</SectionLabel>
          <FriendsStrip friends={friends} />
        </section>
      )}

      <section className="flex flex-col gap-2">
        <SectionLabel>Rounds</SectionLabel>
        {history.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {history.map((r) => (
              <li key={r.eventId}>
                <RoundRow round={r} />
              </li>
            ))}
          </ul>
        ) : (
          <Card>
            <p className="caption text-ink-muted">No rounds in the app yet.</p>
          </Card>
        )}
      </section>
    </>
  );
}
