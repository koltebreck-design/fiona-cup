import { describe, expect, it } from "vitest";
import { scorecard } from "@/lib/scorecard";
import type { Hole } from "@/lib/scoring";

// 18 holes: par 4 everywhere except 3 on hole 3 and 5 on hole 18; stroke index = hole number.
const holes: Hole[] = Array.from({ length: 18 }, (_, i) => ({
  number: i + 1,
  par: i === 2 ? 3 : i === 17 ? 5 : 4,
  strokeIndex: i + 1,
}));

describe("scorecard", () => {
  it("splits the card into Out and In with par for each half", () => {
    const card = scorecard(holes, "a", 0, []);
    expect(card.out.holes.map((h) => h.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(card.in.holes.map((h) => h.number)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18]);
    expect(card.out.par).toBe(35);
    expect(card.in.par).toBe(37);
    expect(card.gross).toBeNull();
    expect(card.out.gross).toBeNull();
  });

  it("adds up only the holes played, and only this player's scores", () => {
    const card = scorecard(holes, "a", 0, [
      { playerId: "a", holeNumber: 1, gross: 5 },
      { playerId: "a", holeNumber: 10, gross: 3 },
      { playerId: "b", holeNumber: 2, gross: 9 },
    ]);
    expect(card.out.gross).toBe(5);
    expect(card.in.gross).toBe(3);
    expect(card.gross).toBe(8);
    expect(card.out.holes[1].gross).toBeNull();
  });

  it("shows handicap strokes and nets with the net double bogey cap", () => {
    // Course handicap 2: one stroke on stroke index 1 and 2.
    const card = scorecard(holes, "a", 2, [
      { playerId: "a", holeNumber: 1, gross: 9 }, // capped at par 4 + 2 + 1 stroke = 7, net 6
      { playerId: "a", holeNumber: 3, gross: 3 }, // no stroke, net 3
    ]);
    expect(card.out.holes[0]).toMatchObject({ strokes: 1, gross: 9, net: 6 });
    expect(card.out.holes[2]).toMatchObject({ strokes: 0, gross: 3, net: 3 });
    expect(card.gross).toBe(12);
    expect(card.net).toBe(9);
  });
});
