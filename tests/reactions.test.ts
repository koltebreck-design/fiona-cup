import { describe, expect, it } from "vitest";
import { isMomentKey, isReactionId, reactionCounts } from "@/lib/reactions";

describe("reactions", () => {
  it("only accepts the five emoji and Feed-shaped keys", () => {
    expect(isReactionId("fire")).toBe(true);
    expect(isReactionId("poop")).toBe(false);
    expect(isMomentKey("birdie:2b9c0f1e-1111-4000-8000-000000000001:7:3")).toBe(true);
    expect(isMomentKey("birdie:<script>")).toBe(false);
    expect(isMomentKey("")).toBe(false);
  });

  it("counts each emoji for one moment and marks this player's own", () => {
    const names = new Map([["a", "Ann"], ["b", "Bo"]]);
    const counts = reactionCounts(
      [
        { momentKey: "m1", playerId: "a", emoji: "fire" },
        { momentKey: "m1", playerId: "b", emoji: "fire" },
        { momentKey: "m1", playerId: "b", emoji: "laugh" },
        { momentKey: "m2", playerId: "a", emoji: "fire" },
      ],
      "m1",
      "a",
      names,
    );
    expect(counts.find((c) => c.id === "fire")).toMatchObject({ count: 2, mine: true, who: ["Ann", "Bo"] });
    expect(counts.find((c) => c.id === "laugh")).toMatchObject({ count: 1, mine: false });
    expect(counts.find((c) => c.id === "beer")).toMatchObject({ count: 0 });
  });
});
