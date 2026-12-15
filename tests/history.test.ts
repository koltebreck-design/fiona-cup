import { describe, expect, it } from "vitest";
import { roundHistory } from "@/lib/history";

const cup = { id: "c", kind: "cup" as const, year: 2026, play_date: "2026-12-27", course_name: "Pines", status: "final" as const };
const reg = { id: "r", kind: "regular" as const, year: 2026, play_date: "2026-08-02", course_name: "Lakes", status: "live" as const };
const holes = [
  { event_id: "c", number: 1, par: 4 },
  { event_id: "c", number: 2, par: 3 },
  { event_id: "r", number: 1, par: 5 },
];

describe("round history", () => {
  it("lists rounds newest first with gross and to-par", () => {
    const rounds = roundHistory([reg, cup], holes, [
      { event_id: "c", hole_number: 1, gross: 5 },
      { event_id: "c", hole_number: 2, gross: 3 },
      { event_id: "r", hole_number: 1, gross: 4 },
    ]);
    expect(rounds.map((r) => [r.eventId, r.gross, r.holesPlayed, r.toPar])).toEqual([
      ["c", 8, 2, 1],
      ["r", 4, 1, -1],
    ]);
  });
  it("shows no to-par before the first hole", () => {
    expect(roundHistory([reg], holes, [])[0].toPar).toBeNull();
  });
  it("marks a Cup they won, only once it's final", () => {
    expect(roundHistory([cup], holes, [], [2026])[0].won).toBe(true);
    expect(roundHistory([{ ...cup, status: "live" }], holes, [], [2026])[0].won).toBe(false);
    expect(roundHistory([cup], holes, [], [2025])[0].won).toBe(false);
  });
});
