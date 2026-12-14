// Rules for saving scores. Pure functions, so they are easy to test
// (tests/score-rules.test.ts) and the server runs the exact same checks.

export type HoleEntry = { playerId: string; gross: number; putts: number | null };
export type HoleScores = { eventId: string; holeNumber: number; entries: HoleEntry[] };

export const MAX_GROSS = 15;

const isInt = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x);

/** Checks one hole's scores as sent from a phone. Returns a message a person can act on, or the clean scores. */
export function checkHoleScores(input: unknown): { ok: true; value: HoleScores } | { ok: false; message: string } {
  const bad = (message: string) => ({ ok: false as const, message });
  if (typeof input !== "object" || input === null) return bad("Nothing to save.");
  const { eventId, holeNumber, entries } = input as Record<string, unknown>;
  if (typeof eventId !== "string" || eventId === "") return bad("Which round is this? Join the round again.");
  if (!isInt(holeNumber) || holeNumber < 1 || holeNumber > 18) return bad("Holes are numbered 1 to 18.");
  if (!Array.isArray(entries) || entries.length === 0) return bad("Nothing to save.");
  if (entries.length > 4) return bad("A foursome has at most 4 players.");

  const seen = new Set<string>();
  const clean: HoleEntry[] = [];
  for (const e of entries as unknown[]) {
    const { playerId, gross, putts } = (e ?? {}) as Record<string, unknown>;
    if (typeof playerId !== "string" || playerId === "") return bad("A score is missing its player.");
    if (seen.has(playerId)) return bad("A player is in the list twice.");
    seen.add(playerId);
    if (!isInt(gross) || gross < 1 || gross > MAX_GROSS) return bad(`Strokes on a hole are 1 to ${MAX_GROSS}.`);
    if (putts !== null && putts !== undefined) {
      if (!isInt(putts) || putts < 0) return bad("Putts are a whole number, 0 or more.");
      if (putts >= gross) return bad("Putts must be fewer than strokes: the first shot is never a putt.");
    }
    clean.push({ playerId, gross, putts: isInt(putts) ? putts : null });
  }
  return { ok: true, value: { eventId, holeNumber, entries: clean } };
}

/** A phone can save scores only for players in its own foursome. Returns the names it can't score for. */
export function outsideFoursome(
  scorerFoursome: number,
  playerIds: string[],
  roster: Array<{ playerId: string; foursome: number; name?: string }>,
): string[] {
  const byId = new Map(roster.map((p) => [p.playerId, p]));
  return playerIds
    .filter((id) => byId.get(id)?.foursome !== scorerFoursome)
    .map((id) => byId.get(id)?.name ?? "someone not in this round");
}

/** The first hole (1-18) where someone in the group has no score yet, or null when all 18 are done. */
export function nextHoleToScore(scored: Array<{ playerId: string; holeNumber: number }>, playerIds: string[]): number | null {
  const done = new Set(scored.map((s) => `${s.playerId}:${s.holeNumber}`));
  for (let hole = 1; hole <= 18; hole++) {
    if (playerIds.some((id) => !done.has(`${id}:${hole}`))) return hole;
  }
  return null;
}
