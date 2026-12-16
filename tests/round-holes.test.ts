import { describe, expect, it } from "vitest";
import { cleanStart, holeCount, holesLabel, orderRuns, playedNumbers, playedPar, playOrder, roundHoles } from "@/lib/round-holes";
import { countback, nineHoleCourseHandicap, halfHandicap, strokesOnHole } from "@/lib/scoring";
import { playerCourseHandicap, roundCourse } from "@/lib/setup-rules";

// A card where hole n has stroke index (n * 7) % 19 style spread; here: odd SIs on the front, even on the back.
const SI = [1, 11, 3, 13, 5, 15, 7, 17, 9, 2, 12, 4, 14, 6, 16, 8, 18, 10];
const holes = SI.map((si, i) => ({ number: i + 1, par: i % 3 === 0 ? 5 : 4, stroke_index: si }));

describe("which holes a round plays", () => {
  it("plays 1-18, 1-9 or 10-18", () => {
    expect(playedNumbers("all")).toHaveLength(18);
    expect(playedNumbers("front")).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(playedNumbers("back")).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18]);
    expect(holeCount("back")).toBe(9);
  });

  it("starts on the first played hole unless told otherwise", () => {
    expect(cleanStart("back", 1)).toBe(10);
    expect(cleanStart("front", 12)).toBe(1);
    expect(cleanStart("all", 10)).toBe(10);
  });

  it("wraps round from the starting hole", () => {
    expect(playOrder("all", 10)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(playOrder("back", 13)).toEqual([13, 14, 15, 16, 17, 18, 10, 11, 12]);
    expect(orderRuns("back", 13)).toBe("13–18, then 10–12");
    expect(orderRuns("front", 1)).toBe("1–9");
  });

  it("labels the round", () => {
    expect(holesLabel("all", 1)).toBe("18 holes");
    expect(holesLabel("back", 10)).toBe("Back 9");
    expect(holesLabel("front", 4)).toBe("Front 9 · from hole 4");
  });

  it("gives the holes in play order with stroke allocation", () => {
    const all = roundHoles(holes, "all", 10);
    expect(all.map((h) => h.number).slice(0, 2)).toEqual([10, 11]);
    expect(all.every((h) => h.alloc_index === h.stroke_index)).toBe(true);
    const back = roundHoles(holes, "back", 10);
    // The back nine's card SIs 2, 4, ... 18 become 1, 2, ... 9.
    expect(back.find((h) => h.number === 10)!.alloc_index).toBe(1);
    expect(back.find((h) => h.number === 17)!.alloc_index).toBe(9);
    expect(new Set(back.map((h) => h.alloc_index)).size).toBe(9);
  });

  it("adds up the par of the nine", () => {
    expect(playedPar(holes, "front")).toBe(39);
    expect(playedPar(holes, "all")).toBe(holes.reduce((s, h) => s + h.par, 0));
  });
});

describe("nine-hole handicaps", () => {
  it("uses half the index and half the rating", () => {
    // 18.0 index, slope 113, rating 72.0, nine par 36: 9 + (36 - 36) = 9
    expect(nineHoleCourseHandicap(18, 113, 72, 36)).toBe(9);
    // 10.4 index, slope 130, rating 70.6, par 35: 5.2 * 1.1504 + 0.3 = 6.28 → 6
    expect(nineHoleCourseHandicap(10.4, 130, 70.6, 35)).toBe(6);
  });

  it("halves a manual handicap", () => {
    expect(halfHandicap(15)).toBe(8);
    expect(halfHandicap(14)).toBe(7);
  });

  it("works through playerCourseHandicap for a nine", () => {
    const course = roundCourse({ slope: 113, courseRating: 72, par: 72 }, "front", holes);
    expect(course.nine).toEqual({ par: 39 });
    expect(playerCourseHandicap({ handicapIndex: 18, manualCourseHandicap: null }, course)).toBe(6);
    expect(playerCourseHandicap({ handicapIndex: null, manualCourseHandicap: 20 }, course)).toBe(10);
    const full = roundCourse({ slope: 113, courseRating: 72, par: 72 }, "all", holes);
    expect(full.nine).toBeNull();
    expect(playerCourseHandicap({ handicapIndex: 18, manualCourseHandicap: null }, full)).toBe(18);
  });

  it("spreads strokes over nine holes", () => {
    // 11 on nine holes: one everywhere, two on the two hardest.
    expect(strokesOnHole(11, 1, 9)).toBe(2);
    expect(strokesOnHole(11, 2, 9)).toBe(2);
    expect(strokesOnHole(11, 3, 9)).toBe(1);
    expect(strokesOnHole(4, 5, 9)).toBe(0);
    // Plus 2 on nine holes gives back on the two easiest.
    expect(strokesOnHole(-2, 9, 9)).toBe(-1);
    expect(strokesOnHole(-2, 7, 9)).toBe(0);
  });

  it("counts back over the last 6, 3 and 1 on a nine", () => {
    const a = [4, 4, 4, 5, 4, 4, 4, 4, 4];
    const b = [4, 4, 4, 4, 4, 4, 4, 4, 5];
    // Same total; the last 6 are 24 vs 25, so a wins.
    expect(countback(a, b)).toBeLessThan(0);
  });
});

describe("a nine-hole leaderboard", () => {
  it("is finished after nine and ignores holes not played", async () => {
    const { buildBoard } = await import("@/lib/standings");
    const nine = roundHoles(holes, "back", 13).map((h) => ({ number: h.number, par: h.par, strokeIndex: h.alloc_index, of: 9 }));
    const players = [{ id: "a", name: "Ann", courseHcp: 0, foursome: 1 }];
    const scores = [
      ...nine.map((h) => ({ playerId: "a", holeNumber: h.number, gross: h.par })),
      { playerId: "a", holeNumber: 1, gross: 9 }, // not in this round
    ];
    const row = buildBoard(nine, players, scores, false).rows[0];
    expect(row.thru).toBe(9);
    expect(row.finished).toBe(true);
    expect(row.netToPar).toBe(0);
  });
});
