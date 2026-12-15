// People: the directory of everyone with a profile, friends lists and the numbers on a
// public profile. Pure functions, tested in tests/people.test.ts.

import type { ProfileColor } from "./profile-rules";
import type { PersonaKey } from "./personas";
import type { HistoryRound } from "./history";

export type Person = {
  id: string;
  displayName: string;
  nickname: string | null;
  handicapIndex: number | null;
  color: ProfileColor;
  photoUrl: string | null;
  persona: PersonaKey | null;
  /** Their name in rounds, once linked; null until they've played (or been added). */
  playerId: string | null;
};

/** Lowercase, no accents, so "José" matches "jose". */
function fold(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Sorts people by name, A to Z. */
export function byName(a: Person, b: Person): number {
  return fold(a.displayName).localeCompare(fold(b.displayName)) || a.id.localeCompare(b.id);
}

/**
 * The directory search: everyone whose name or nickname has a word starting with each word
 * typed ("jo br" finds "Josh Brown"), A to Z. A blank search lists everyone.
 */
export function searchPeople(people: Person[], query: string): Person[] {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  const hits = people.filter((p) => {
    const words = fold(`${p.displayName} ${p.nickname ?? ""}`).split(/[^a-z0-9]+/).filter(Boolean);
    return terms.every((t) => words.some((w) => w.startsWith(t)));
  });
  return [...hits].sort(byName);
}

/**
 * The friends you can still add to a round: not already in it (by their player name), not
 * you, A to Z.
 */
export function friendsToAdd(friends: Person[], rosterPlayerIds: string[], meId: string | null): Person[] {
  const inRound = new Set(rosterPlayerIds);
  return friends.filter((f) => f.id !== meId && !(f.playerId && inRound.has(f.playerId))).sort(byName);
}

export type PersonStats = {
  /** Rounds with at least one score. */
  rounds: number;
  /** Lowest gross score over a full 18; null until they finish one. */
  best: number | null;
  /** Average gross score over full 18s, to one decimal; null until they finish one. */
  average: number | null;
  cupWins: number[];
  fionaYears: number[];
};

/** The numbers at the top of a public profile. Years are newest first. */
export function personStats(history: HistoryRound[], cupWins: number[], fionaYears: number[]): PersonStats {
  const full = history.filter((r) => r.holesPlayed === 18).map((r) => r.gross);
  const desc = (a: number, b: number) => b - a;
  return {
    rounds: history.filter((r) => r.holesPlayed > 0).length,
    best: full.length > 0 ? Math.min(...full) : null,
    average: full.length > 0 ? Math.round((full.reduce((s, g) => s + g, 0) / full.length) * 10) / 10 : null,
    cupWins: [...new Set(cupWins)].sort(desc),
    fionaYears: [...new Set(fionaYears)].sort(desc),
  };
}
