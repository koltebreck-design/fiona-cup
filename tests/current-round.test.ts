import { describe, expect, it } from "vitest";
import { pickCurrentRound, roundForCode } from "@/lib/current-round";

const r = (id: string, status: "setup" | "live" | "final", day: number) => ({ id, status, created_at: `2026-12-${String(day).padStart(2, "0")}T10:00:00Z` });

describe("current round per phone", () => {
  it("is the round this phone joined while it's on", () => {
    expect(pickCurrentRound([r("cup", "live", 20), r("solo", "live", 27)], "cup")).toBe("cup");
  });
  it("moves to a newer round once the joined one is finished", () => {
    expect(pickCurrentRound([r("cup", "final", 20), r("next", "setup", 28)], "cup")).toBe("next");
  });
  it("picks the newest unfinished round this phone or person is in", () => {
    expect(pickCurrentRound([r("a", "live", 10), r("b", "final", 15), r("c", "setup", 12)], null)).toBe("c");
  });
  it("keeps showing the latest finished round when nothing is on", () => {
    expect(pickCurrentRound([r("a", "final", 10), r("b", "final", 15)], null)).toBe("b");
  });
  it("leaves phones with no rounds to the caller", () => {
    expect(pickCurrentRound([], null)).toBeNull();
    expect(pickCurrentRound([], "gone")).toBeNull();
  });
});

describe("joining by code", () => {
  it("finds the newest unfinished round with that code", () => {
    expect(roundForCode([r("old", "final", 1), r("a", "live", 10), r("b", "setup", 12)])).toBe("b");
    expect(roundForCode([r("old", "final", 1)])).toBeNull();
  });
});
