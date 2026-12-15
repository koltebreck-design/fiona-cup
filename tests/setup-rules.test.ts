import { describe, expect, it } from "vitest";
import {
  checkStrokeIndexes,
  coursePar,
  manualFromAverage,
  parseEventForm,
  foursomeChoices,
  parsePlayerForm,
  playerCourseHandicap,
} from "@/lib/setup-rules";

const PARS = [4, 5, 3, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5, 4];
const SIS = [7, 3, 15, 1, 11, 17, 5, 13, 9, 10, 16, 4, 8, 2, 18, 12, 6, 14];

function eventForm(overrides: Record<string, string | null> = {}): FormData {
  const f = new FormData();
  const base: Record<string, string> = {
    kind: "cup",
    playDate: "2026-12-27",
    firstTee: "09:10",
    joinCode: "2712",
    courseName: "Pine Hills",
    tees: "White",
    courseRating: "70.4",
    slope: "125",
    skinsOn: "on",
    beerPuttOn: "on",
  };
  PARS.forEach((p, i) => (base[`par-${i + 1}`] = String(p)));
  SIS.forEach((s, i) => (base[`si-${i + 1}`] = String(s)));
  for (const [k, v] of Object.entries({ ...base, ...overrides })) if (v !== null) f.set(k, v);
  return f;
}

describe("Setup form", () => {
  it("accepts a complete round", () => {
    const r = parseEventForm(eventForm());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.courseRating).toBe(70.4);
    expect(coursePar(r.value.holes)).toBe(72);
    expect(r.value.skinsOn).toBe(true);
    expect(r.value.nassauOn).toBe(false); // switch off = not sent
  });

  it("needs a 4-digit round code", () => {
    for (const code of ["123", "12345", "12a4", ""]) {
      const r = parseEventForm(eventForm({ joinCode: code }));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.joinCode).toBeDefined();
    }
  });

  it("takes the year from the date", () => {
    const r = parseEventForm(eventForm({ playDate: "2027-06-14" }));
    expect(r.ok && r.value.year).toBe(2027);
  });

  it("needs a date", () => {
    const r = parseEventForm(eventForm({ playDate: "" }));
    expect(!r.ok && r.errors.playDate).toBe("Pick the date of the round.");
  });

  it("knows a Fiona Cup from a regular round", () => {
    const cup = parseEventForm(eventForm({ kind: "cup" }));
    const regular = parseEventForm(eventForm({ kind: "regular" }));
    expect(cup.ok && cup.value.kind).toBe("cup");
    expect(regular.ok && regular.value.kind).toBe("regular");
  });

  it("needs the type of round", () => {
    for (const kind of [null, "", "party"]) {
      const r = parseEventForm(eventForm({ kind }));
      expect(!r.ok && r.errors.kind).toBe("Pick Fiona Cup or Regular round.");
    }
  });

  it("checks rating and slope ranges", () => {
    const r = parseEventForm(eventForm({ courseRating: "700", slope: "200" }));
    expect(!r.ok && r.errors.courseRating).toBeTruthy();
    expect(!r.ok && r.errors.slope).toBeTruthy();
  });

  it("accepts a comma as the decimal point", () => {
    const r = parseEventForm(eventForm({ courseRating: "70,4" }));
    expect(r.ok && r.value.courseRating).toBe(70.4);
  });

  it("rejects a par of 2 or 7", () => {
    const r = parseEventForm(eventForm({ "par-3": "2", "par-4": "7" }));
    expect(!r.ok && r.errors["par-3"]).toBeTruthy();
    expect(!r.ok && r.errors["par-4"]).toBeTruthy();
  });

  it("keeps hole yards, which may be blank, and rejects impossible ones", () => {
    const ok = parseEventForm(eventForm({ "yards-1": "412", "yards-2": "" }));
    expect(ok.ok && ok.value.holes[0].yards).toBe(412);
    expect(ok.ok && ok.value.holes[1].yards).toBe(null);
    const bad = parseEventForm(eventForm({ "yards-3": "0", "yards-4": "1500" }));
    expect(!bad.ok && bad.errors["yards-3"]).toBeTruthy();
    expect(!bad.ok && bad.errors["yards-4"]).toBeTruthy();
  });

  it("allows an empty first tee time", () => {
    const r = parseEventForm(eventForm({ firstTee: "" }));
    expect(r.ok && r.value.firstTee).toBeNull();
  });
});

describe("stroke indexes must use 1 to 18 once each", () => {
  const holes = SIS.map((si, i) => ({ number: i + 1, par: PARS[i], strokeIndex: si }));

  it("accepts a correct card", () => {
    expect(checkStrokeIndexes(holes)).toBeNull();
  });

  it("names the holes that share a number", () => {
    const bad = holes.map((h) => (h.number === 2 ? { ...h, strokeIndex: 1 } : h));
    expect(checkStrokeIndexes(bad)).toBe(
      "Stroke index 1 is used on holes 2 and 4. Each number 1 to 18 is used once.",
    );
  });

  it("is enforced by the Setup form", () => {
    const r = parseEventForm(eventForm({ "si-2": "1" }));
    expect(!r.ok && r.errors.holes).toContain("holes 2 and 4");
  });
});

function playerForm(fields: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

describe("Player form", () => {
  it("accepts a player with an index", () => {
    const r = parsePlayerForm(playerForm({ name: "  Sam   Jones ", foursome: "2", handicapIndex: "12.4" }));
    expect(r).toEqual({
      ok: true,
      value: { name: "Sam Jones", foursome: 2, handicapIndex: 12.4, averageScore: null, nassauTeam: null },
    });
  });

  it("reads a plus handicap written as +2.1", () => {
    const r = parsePlayerForm(playerForm({ name: "Pro", foursome: "1", handicapIndex: "+2.1" }));
    expect(r.ok && r.value.handicapIndex).toBe(-2.1);
  });

  it("accepts a player with no index but a usual score", () => {
    const r = parsePlayerForm(
      playerForm({ name: "Drew", foursome: "1", handicapType: "manual", averageScore: "103", nassauTeam: "B" }),
    );
    expect(r.ok && r.value).toMatchObject({ handicapIndex: null, averageScore: 103, nassauTeam: "B" });
  });

  it("accepts any foursome number, for groups of any size", () => {
    const r = parsePlayerForm(playerForm({ name: "Kim", foursome: "7", handicapIndex: "10" }));
    expect(r.ok && r.value.foursome).toBe(7);
  });

  it("needs a name, a foursome and a sensible handicap", () => {
    const r = parsePlayerForm(playerForm({ name: "", foursome: "0", handicapIndex: "60" }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual(["foursome", "handicapIndex", "name"]);
  });
});

describe("foursomes to pick from", () => {
  const four = (f: number, n: number) => Array.from({ length: n }, (_, i) => ({ playerId: `${f}-${i}`, foursome: f }));

  it("offers foursome 1 for the first player", () => {
    expect(foursomeChoices([], null)).toEqual([{ foursome: 1, count: 0, full: false, isNew: true }]);
  });

  it("keeps adding foursomes as they fill up: no limit of 8 players", () => {
    const roster = [...four(1, 4), ...four(2, 4), ...four(3, 2)];
    expect(foursomeChoices(roster, null)).toEqual([
      { foursome: 1, count: 4, full: true, isNew: false },
      { foursome: 2, count: 4, full: true, isNew: false },
      { foursome: 3, count: 2, full: false, isNew: false },
      { foursome: 4, count: 0, full: false, isNew: true },
    ]);
  });

  it("lets a player in a full foursome stay where they are", () => {
    const choices = foursomeChoices(four(1, 4), "1-2");
    expect(choices[0]).toMatchObject({ foursome: 1, full: false });
  });
});

describe("player course handicap", () => {
  const course = { slope: 125, courseRating: 70.4, par: 72 };

  it("comes from the index when there is one", () => {
    expect(playerCourseHandicap({ handicapIndex: 12.5, manualCourseHandicap: null }, course)).toBe(12);
  });

  it("uses the manual number otherwise", () => {
    expect(playerCourseHandicap({ handicapIndex: null, manualCourseHandicap: 28 }, course)).toBe(28);
  });

  it("turns a usual score of 103 on a par 72 into 28", () => {
    expect(manualFromAverage(103, 72)).toBe(28);
  });

  it("caps a usual score of 120 at 36", () => {
    expect(manualFromAverage(120, 72)).toBe(36);
  });
});
