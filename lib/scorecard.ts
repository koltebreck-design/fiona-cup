// A player's scorecard, hole by hole: the numbers behind the leaderboard.
// Pure functions, tested in tests/scorecard.test.ts.

import { netOnHole, strokesOnHole, type Hole } from "./scoring";
import type { BoardScore } from "./standings";

export type CardHole = {
  number: number;
  par: number;
  /** Handicap strokes this player gets on the hole (−1 for a plus handicap). */
  strokes: number;
  /** null = not played yet. */
  gross: number | null;
  /** Net after the net double bogey cap; null = not played yet. */
  net: number | null;
};

export type CardHalf = { holes: CardHole[]; par: number; gross: number | null };

export type Scorecard = {
  out: CardHalf;
  in: CardHalf;
  /** Totals over the holes played so far; null before the first score. */
  gross: number | null;
  net: number | null;
};

function half(holes: CardHole[]): CardHalf {
  const played = holes.filter((h) => h.gross !== null);
  return {
    holes,
    par: holes.reduce((sum, h) => sum + h.par, 0),
    gross: played.length ? played.reduce((sum, h) => sum + (h.gross ?? 0), 0) : null,
  };
}

/** One player's card: front 9 ("Out"), back 9 ("In") and totals. */
export function scorecard(holes: Hole[], playerId: string, courseHcp: number, scores: BoardScore[]): Scorecard {
  const mine = new Map(scores.filter((s) => s.playerId === playerId).map((s) => [s.holeNumber, s.gross]));
  const cards: CardHole[] = [...holes]
    .sort((a, b) => a.number - b.number)
    .map((h) => {
      const gross = mine.get(h.number) ?? null;
      return {
        number: h.number,
        par: h.par,
        strokes: strokesOnHole(courseHcp, h.strokeIndex, h.of),
        gross,
        net: gross === null ? null : netOnHole(gross, h, courseHcp),
      };
    });
  const played = cards.filter((h) => h.gross !== null);
  return {
    out: half(cards.filter((h) => h.number <= 9)),
    in: half(cards.filter((h) => h.number > 9)),
    gross: played.length ? played.reduce((s, h) => s + (h.gross ?? 0), 0) : null,
    net: played.length ? played.reduce((s, h) => s + (h.net ?? 0), 0) : null,
  };
}
