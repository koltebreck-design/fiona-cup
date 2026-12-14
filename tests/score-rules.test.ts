import { describe, expect, it } from "vitest";
import { checkHoleScores, nextHoleToScore, outsideFoursome } from "@/lib/score-rules";

const hole = (entries: unknown[], holeNumber: unknown = 5) => ({ eventId: "event-1", holeNumber, entries });

describe("saving a hole", () => {
  it("accepts a foursome's scores and putts", () => {
    const r = checkHoleScores(hole([{ playerId: "a", gross: 5, putts: 2 }, { playerId: "b", gross: 4, putts: null }]));
    expect(r).toEqual({
      ok: true,
      value: { eventId: "event-1", holeNumber: 5, entries: [{ playerId: "a", gross: 5, putts: 2 }, { playerId: "b", gross: 4, putts: null }] },
    });
  });

  it("allows a hole in one with no putts", () => {
    expect(checkHoleScores(hole([{ playerId: "a", gross: 1, putts: 0 }])).ok).toBe(true);
  });

  it("refuses putts that aren't fewer than strokes", () => {
    const r = checkHoleScores(hole([{ playerId: "a", gross: 3, putts: 3 }]));
    expect(!r.ok && r.message).toContain("Putts must be fewer than strokes");
  });

  it("refuses 0 strokes, more than 15, or half strokes", () => {
    for (const gross of [0, 16, 4.5, "4"]) {
      expect(checkHoleScores(hole([{ playerId: "a", gross, putts: null }])).ok).toBe(false);
    }
  });

  it("only knows holes 1 to 18", () => {
    expect(checkHoleScores(hole([{ playerId: "a", gross: 4, putts: 2 }], 19)).ok).toBe(false);
    expect(checkHoleScores(hole([{ playerId: "a", gross: 4, putts: 2 }], 0)).ok).toBe(false);
  });

  it("refuses the same player twice, or more than 4 players", () => {
    expect(checkHoleScores(hole([{ playerId: "a", gross: 4, putts: 2 }, { playerId: "a", gross: 5, putts: 2 }])).ok).toBe(false);
    const five = ["a", "b", "c", "d", "e"].map((playerId) => ({ playerId, gross: 4, putts: 2 }));
    expect(checkHoleScores(hole(five)).ok).toBe(false);
  });

  it("refuses an empty save", () => {
    expect(checkHoleScores(hole([])).ok).toBe(false);
    expect(checkHoleScores(null).ok).toBe(false);
  });
});

describe("who a phone can score for", () => {
  const roster = [
    { playerId: "a", foursome: 1, name: "Alex" },
    { playerId: "b", foursome: 1, name: "Blake" },
    { playerId: "e", foursome: 2, name: "Emery" },
  ];

  it("allows everyone in its own foursome", () => {
    expect(outsideFoursome(1, ["a", "b"], roster)).toEqual([]);
  });

  it("names players from another foursome or another round", () => {
    expect(outsideFoursome(1, ["a", "e", "zz"], roster)).toEqual(["Emery", "someone not in this round"]);
  });
});

describe("where scoring picks up", () => {
  const scored = (holes: number, ids: string[]) =>
    ids.flatMap((playerId) => Array.from({ length: holes }, (_, i) => ({ playerId, holeNumber: i + 1 })));

  it("starts on hole 1", () => {
    expect(nextHoleToScore([], ["a", "b"])).toBe(1);
  });

  it("goes to the first hole someone is missing", () => {
    expect(nextHoleToScore([...scored(6, ["a"]), ...scored(5, ["b"])], ["a", "b"])).toBe(6);
  });

  it("is done after 18", () => {
    expect(nextHoleToScore(scored(18, ["a", "b"]), ["a", "b"])).toBeNull();
  });
});
