// Which round a phone sees as its "current round". Each phone gets its own, so a solo
// round someone starts never takes over the group's round on everyone else's phone.

export type RoundRef = { id: string; status: "setup" | "live" | "final"; created_at: string };

/**
 * 1. The round this phone joined (its player pass), while that round is still on.
 * 2. Else the newest unfinished round this phone or this signed-in person started or played in.
 * 3. Else the newest of those, finished or not (so a finished round's results stay up).
 * Returns null when the phone has no rounds of its own: the caller then uses the newest round.
 */
export function pickCurrentRound(rounds: RoundRef[], joinedId: string | null): string | null {
  const joined = rounds.find((r) => r.id === joinedId);
  if (joined && joined.status !== "final") return joined.id;
  const newest = [...rounds].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (newest.find((r) => r.status !== "final") ?? newest[0])?.id ?? null;
}

/** Of the unfinished rounds with a code, the newest one (codes may repeat across rounds). */
export function roundForCode(rounds: RoundRef[]): string | null {
  return [...rounds].filter((r) => r.status !== "final").sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.id ?? null;
}
