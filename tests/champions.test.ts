import { describe, expect, it } from "vitest";
import { championRibbon } from "@/lib/champions";

describe("champions ribbon", () => {
  it("is empty before the first Cup is won", () => {
    expect(championRibbon([])).toEqual([]);
  });
  it("lists the last five years oldest first, then the Cup still to come", () => {
    const rows = [2019, 2020, 2021, 2022, 2023, 2024, 2025].map((year, i) => ({ year, player_name: `Player${i} Smith` }));
    const r = championRibbon(rows);
    expect(r.map((y) => y.short)).toEqual(["’21", "’22", "’23", "’24", "’25", "’26"]);
    expect(r[4]).toMatchObject({ names: "Player6", latest: true });
    expect(r[5]).toMatchObject({ year: 2026, names: null, latest: false });
    expect(r.filter((y) => y.latest)).toHaveLength(1);
  });
  it("shares a year between tied winners, by first name", () => {
    const r = championRibbon([
      { year: 2025, player_name: "Tom Hale" },
      { year: 2025, player_name: "Alex Morgan" },
    ]);
    expect(r[0].names).toBe("Tom & Alex");
  });
  it("pads years before 2010 with a zero", () => {
    expect(championRibbon([{ year: 2008, player_name: "Sam" }])[0].short).toBe("’08");
  });
});
