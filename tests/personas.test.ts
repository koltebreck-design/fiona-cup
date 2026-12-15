import { describe, expect, it } from "vitest";
import { CHAOS_BETS, PERSONAS, PERSONA_KEYS, chaosBets, isPersonaKey, longBallHole, personaStatus } from "@/lib/personas";

const holes = Array.from({ length: 18 }, (_, i) => ({ number: i + 1, par: i === 4 ? 5 : i === 2 ? 3 : 4, strokeIndex: i + 1 }));
const base = { eventId: "e", playerId: "a", holes, playerIds: ["a", "b"], names: { a: "Ann", b: "Bo" } };
const front = (gross: (h: number) => number) =>
  Array.from({ length: 9 }, (_, i) => ({ playerId: "a", holeNumber: i + 1, gross: gross(i + 1) }));
const parOf = (h: number) => holes[h - 1].par;

describe("personas", () => {
  it("has nine, each with a name, icon, line and rule", () => {
    expect(PERSONA_KEYS).toHaveLength(9);
    for (const k of PERSONA_KEYS) expect(PERSONAS[k].name && PERSONAS[k].icon && PERSONAS[k].line && PERSONAS[k].rule).toBeTruthy();
    expect(isPersonaKey("grinder")).toBe(true);
    expect(isPersonaKey("golfer")).toBe(false);
  });
});

describe("Long Ball hole", () => {
  it("is the first par 5", () => expect(longBallHole(holes)).toBe(5));
  it("falls back to the first longest hole", () => {
    expect(longBallHole(holes.map((h) => ({ ...h, par: h.number === 7 ? 4 : 3 })))).toBe(7);
  });
  it("is empty without holes", () => expect(longBallHole([])).toBeNull());
});

describe("Grinder", () => {
  it("is clean until a double", () => {
    expect(personaStatus("grinder", { ...base, scores: front((h) => parOf(h) + 1).slice(0, 4) })?.text).toBe("Still clean through 4.");
    const busted = front((h) => (h === 6 ? parOf(h) + 2 : parOf(h)));
    expect(personaStatus("grinder", { ...base, scores: busted })).toEqual({ text: "✕ Busted: a double on hole 6.", tone: "danger" });
  });
  it("earns the skin after a clean front nine", () => {
    expect(personaStatus("grinder", { ...base, scores: front((h) => parOf(h) + 1) })?.tone).toBe("go");
  });
});

describe("Grip It and Sip It", () => {
  it("counts sips taken (over par) and handed out (under par)", () => {
    const scores = front((h) => (h <= 3 ? parOf(h) + 1 : h === 4 ? parOf(h) - 1 : parOf(h)));
    expect(personaStatus("grip-it-and-sip-it", { ...base, scores })?.text).toBe("3 sips taken · 1 handed out");
  });
});

describe("The Hall Pass", () => {
  it("waits for everyone, then names whoever posted 18 last", () => {
    const a18 = { playerId: "a", holeNumber: 18, gross: 4, updatedAt: "2026-12-27T20:00:00Z" };
    expect(personaStatus("hall-pass", { ...base, scores: [a18] })?.text).toBe("Waiting for everyone to finish hole 18.");
    const b18 = { playerId: "b", holeNumber: 18, gross: 5, updatedAt: "2026-12-27T20:09:00Z" };
    expect(personaStatus("hall-pass", { ...base, scores: [a18, b18] })?.text).toBe("Bo was last in. The first round is on them.");
  });
});

describe("Chaos Agent", () => {
  it("spins two different bets that stay the same for the round", () => {
    const one = chaosBets("e", "a");
    expect(one).toEqual(chaosBets("e", "a"));
    expect(one.front).not.toBe(one.back);
    expect(CHAOS_BETS).toContain(one.front);
    const seen = new Set(Array.from({ length: 40 }, (_, i) => chaosBets(`e${i}`, "a").front));
    expect(seen.size).toBeGreaterThan(3);
  });
});

describe("honor system", () => {
  it("has no score status", () => {
    for (const k of ["sandbagger", "mulligan-merchant", "big-swing-energy", "ball-hunter"] as const) {
      expect(personaStatus(k, { ...base, scores: [] })).toBeNull();
    }
  });
});
