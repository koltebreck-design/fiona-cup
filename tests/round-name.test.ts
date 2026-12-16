import { describe, expect, it } from "vitest";
import { roundAt, RoundAt, roundLine, roundName } from "../lib/round-name";
import { formatShortDay } from "../lib/history";

const cup = { kind: "cup" as const, year: 2026, course_name: "Langdon Farms", play_date: "2026-12-27" };
const regular = { kind: "regular" as const, year: 2026, course_name: "Oswego Lake Country Club", play_date: "2026-12-15" };

describe("round names", () => {
  it("a Cup keeps its own name", () => {
    expect(roundName(cup)).toBe("Fiona Cup 2026");
    expect(roundLine(cup)).toBe("Fiona Cup 2026 · Langdon Farms");
    expect(roundAt(cup)).toBe("Fiona Cup 2026 at Langdon Farms");
  });
  it("a regular round goes by its course and day, never the brand", () => {
    expect(roundName(regular)).toBe("Oswego Lake Country Club");
    expect(roundLine(regular)).toBe("Oswego Lake Country Club · Dec 15");
    expect(roundAt(regular)).toBe("the round at Oswego Lake Country Club");
    expect(RoundAt(regular)).toBe("The round at Oswego Lake Country Club");
    expect(roundLine(regular)).not.toContain("Fiona Golf");
  });
  it("short day has no year", () => {
    expect(formatShortDay("2026-01-03")).toBe("Jan 3");
  });
});
