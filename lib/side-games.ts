// Side game math: Skins, Snake and the best-ball Nassau. Pure functions, tested in
// tests/side-games.test.ts. (Beer Putt lives in beer-bank.ts.) None of them change golf scores.

import { netOnHole, type Hole } from "./scoring";

export type GamePlayer = { id: string; name: string; courseHcp: number; foursome: number; nassauTeam: "A" | "B" | null };
export type GameScore = { playerId: string; holeNumber: number; gross: number; putts: number | null; updatedAt?: string };

type Lookup = Map<string, GameScore>;
const key = (playerId: string, hole: number) => `${playerId}:${hole}`;
const lookup = (scores: GameScore[]): Lookup => new Map(scores.map((s) => [key(s.playerId, s.holeNumber), s]));

// ---------- Skins ----------

export type SkinHole = { hole: number; winnerId: string | null; value: number };
export type SkinsResult = {
  /** Holes decided so far, in order. A tie carries its skins to the next hole. */
  holes: SkinHole[];
  /** Skins riding on the next undecided hole. */
  carry: number;
  /** The next hole to be decided (null after the last). Waits until every player has a score there. */
  nextHole: number | null;
  totals: Map<string, number>;
};

/**
 * Lowest unique net score wins the hole; ties carry over. Holes are decided in the order given
 * (the play order, from the starting hole), once everyone has a score.
 */
export function skins(holes: Hole[], players: GamePlayer[], scores: GameScore[]): SkinsResult {
  const s = lookup(scores);
  const out: SkinHole[] = [];
  const totals = new Map<string, number>();
  let carry = 0;
  for (const hole of holes) {
    const nets = players.map((p) => {
      const sc = s.get(key(p.id, hole.number));
      return sc ? { id: p.id, net: netOnHole(sc.gross, hole, p.courseHcp) } : null;
    });
    if (players.length === 0 || nets.some((n) => n === null)) return { holes: out, carry, nextHole: hole.number, totals };
    const low = Math.min(...nets.map((n) => n!.net));
    const atLow = nets.filter((n) => n!.net === low);
    const value = 1 + carry;
    if (atLow.length === 1) {
      out.push({ hole: hole.number, winnerId: atLow[0]!.id, value });
      totals.set(atLow[0]!.id, (totals.get(atLow[0]!.id) ?? 0) + value);
      carry = 0;
    } else {
      out.push({ hole: hole.number, winnerId: null, value });
      carry = value;
    }
  }
  return { holes: out, carry, nextHole: null, totals };
}

// ---------- Snake ----------

/**
 * The Snake goes to the last player to three-putt (3 or more putts). "Last" means the latest
 * hole in `order` (the play order; hole number order when not given); on the same hole,
 * whoever's score was saved later.
 */
export function snake(scores: GameScore[], order?: number[]): { holderId: string; hole: number } | null {
  const place = (hole: number) => (order ? order.indexOf(hole) : hole);
  let last: GameScore | null = null;
  for (const sc of scores) {
    if ((sc.putts ?? 0) < 3) continue;
    if (
      !last ||
      place(sc.holeNumber) > place(last.holeNumber) ||
      (sc.holeNumber === last.holeNumber && (sc.updatedAt ?? "") > (last.updatedAt ?? ""))
    ) {
      last = sc;
    }
  }
  return last ? { holderId: last.playerId, hole: last.holeNumber } : null;
}

// ---------- Nassau ----------

export type NassauMatch = {
  foursome: number;
  teamA: GamePlayer[];
  teamB: GamePlayer[];
  /** Holes up for team A (negative = team B up). */
  front: number;
  back: number;
  total: number;
  /** Holes where all four have a score. */
  thru: number;
};

/** 2-man best ball inside each foursome that has two players on team A and two on team B. */
export function nassau(holes: Hole[], players: GamePlayer[], scores: GameScore[]): NassauMatch[] {
  const s = lookup(scores);
  const foursomes = [...new Set(players.map((p) => p.foursome))].sort((a, b) => a - b);
  const out: NassauMatch[] = [];
  for (const f of foursomes) {
    const four = players.filter((p) => p.foursome === f);
    const teamA = four.filter((p) => p.nassauTeam === "A");
    const teamB = four.filter((p) => p.nassauTeam === "B");
    if (teamA.length !== 2 || teamB.length !== 2) continue;
    let front = 0;
    let back = 0;
    let thru = 0;
    for (const hole of holes) {
      const best = (team: GamePlayer[]) => {
        const nets = team.map((p) => s.get(key(p.id, hole.number))).map((sc, i) => (sc ? netOnHole(sc.gross, hole, team[i].courseHcp) : null));
        return nets.some((n) => n === null) ? null : Math.min(...(nets as number[]));
      };
      const a = best(teamA);
      const b = best(teamB);
      if (a === null || b === null) continue;
      thru++;
      const result = a < b ? 1 : a > b ? -1 : 0;
      if (hole.number <= 9) front += result;
      else back += result;
    }
    out.push({ foursome: f, teamA, teamB, front, back, total: front + back, thru });
  }
  return out;
}

/** "All square", "Ann & Bob 2 up". */
export function matchStatus(up: number, teamA: GamePlayer[], teamB: GamePlayer[]): string {
  if (up === 0) return "All square";
  const team = up > 0 ? teamA : teamB;
  return `${team.map((p) => p.name).join(" & ")} ${Math.abs(up)} up`;
}
