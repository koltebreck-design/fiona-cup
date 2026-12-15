import { describe, expect, it } from "vitest";
import { moments } from "@/lib/moments";
import type { Hole } from "@/lib/scoring";
import type { GamePlayer } from "@/lib/side-games";

const holes: Hole[] = Array.from({ length: 18 }, (_, i) => ({ number: i + 1, par: i === 2 ? 3 : 4, strokeIndex: i + 1 }));
const players: GamePlayer[] = [
  { id: "a", name: "Ann", courseHcp: 0, foursome: 1, nassauTeam: null },
  { id: "b", name: "Bo", courseHcp: 0, foursome: 1, nassauTeam: null },
];
const base = { holes, players, skinsOn: false, beerPutts: null };

describe("moments", () => {
  it("picks out birdies, eagles, aces and blow-ups, and skips ordinary holes", () => {
    const list = moments({
      ...base,
      scores: [
        { playerId: "a", holeNumber: 1, gross: 3, putts: 1 },
        { playerId: "a", holeNumber: 2, gross: 4, putts: 2 },
        { playerId: "a", holeNumber: 3, gross: 1, putts: 0 },
        { playerId: "b", holeNumber: 4, gross: 2, putts: 0 },
        { playerId: "b", holeNumber: 5, gross: 7, putts: 3 },
        { playerId: "b", holeNumber: 6, gross: 6, putts: 2 },
      ],
    });
    expect(list.map((m) => m.kind).sort()).toEqual(["ace", "birdie", "blowup", "eagle"]);
    expect(list.find((m) => m.kind === "blowup")!.text).toBe("Bo made a 7 on 5. Ouch.");
    expect(list.find((m) => m.kind === "birdie")!.key).toBe("birdie:a:1:3");
  });

  it("lists skins won when Skins is on", () => {
    const list = moments({
      ...base,
      skinsOn: true,
      scores: [
        { playerId: "a", holeNumber: 1, gross: 4, putts: 2 },
        { playerId: "b", holeNumber: 1, gross: 4, putts: 2 },
        { playerId: "a", holeNumber: 2, gross: 5, putts: 2 },
        { playerId: "b", holeNumber: 2, gross: 4, putts: 2 },
      ],
    });
    const skin = list.find((m) => m.kind === "skin")!;
    expect(skin.text).toBe("Bo won 2 skins on 2");
    expect(skin.key).toBe("skin:b:2");
  });

  it("tells the beer putt story both ways, from the putter's putts", () => {
    const list = moments({
      ...base,
      scores: [
        { playerId: "a", holeNumber: 3, gross: 3, putts: 1 },
        { playerId: "b", holeNumber: 4, gross: 5, putts: 3 },
      ],
      beerPutts: [
        { id: "p1", holeNumber: 3, putterId: "a", callerIds: ["b"], made: true, createdAt: "2026-12-27T10:00:00Z" },
        { id: "p2", holeNumber: 4, putterId: "b", callerIds: ["a"], made: true, createdAt: "2026-12-27T10:10:00Z" },
        { id: "p3", holeNumber: 9, putterId: "b", callerIds: ["a"], made: true, createdAt: "2026-12-27T10:20:00Z" },
      ],
    });
    // p2 says "made" in the database but Bo 3-putted, so it's a miss. p3's hole isn't scored yet: not shown.
    expect(list.map((m) => m.key)).toEqual(["beer:p2:missed", "beer:p1:made"]);
    expect(list[0]).toMatchObject({ kind: "beerMissed", text: "Bo missed the beer putt on 4", detail: "Bo owes Ann" });
    expect(list[1]).toMatchObject({ kind: "beerMade", detail: "Bo owes a beer" });
  });

  it("puts the newest moment first", () => {
    const list = moments({
      ...base,
      scores: [
        { playerId: "a", holeNumber: 1, gross: 3, putts: 1, updatedAt: "2026-12-27T09:00:00Z" },
        { playerId: "b", holeNumber: 2, gross: 3, putts: 1, updatedAt: "2026-12-27T09:30:00Z" },
      ],
    });
    expect(list.map((m) => m.playerId)).toEqual(["b", "a"]);
  });
});
