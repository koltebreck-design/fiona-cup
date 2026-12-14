import { describe, expect, it } from "vitest";
import { barTabIds, beerBank, resolveBeerPutts } from "@/lib/beer-bank";

const ALL = ["ann", "bob", "cy", "dee"];

describe("Beer Bank", () => {
  it("a made putt: each caller owes the putter a beer", () => {
    const { balances } = beerBank([{ putterId: "ann", callerIds: ["bob", "cy"], made: true }], ALL);
    expect(balances).toEqual([
      { playerId: "ann", won: 2, owed: 0, net: 2 },
      { playerId: "bob", won: 0, owed: 1, net: -1 },
      { playerId: "cy", won: 0, owed: 1, net: -1 },
      { playerId: "dee", won: 0, owed: 0, net: 0 },
    ]);
  });

  it("a missed putt: the putter owes each caller a beer", () => {
    const { balances } = beerBank([{ putterId: "ann", callerIds: ["bob", "cy"], made: false }], ALL);
    expect(balances.find((b) => b.playerId === "ann")).toEqual({ playerId: "ann", won: 0, owed: 2, net: -2 });
  });

  it("settles up per pair, netting out beers both ways", () => {
    const { settleUp } = beerBank(
      [
        { putterId: "ann", callerIds: ["bob"], made: false }, // ann owes bob 1
        { putterId: "bob", callerIds: ["ann"], made: false }, // bob owes ann 1
        { putterId: "ann", callerIds: ["bob"], made: false }, // ann owes bob 1 more
      ],
      ALL,
    );
    expect(settleUp).toEqual([{ fromId: "ann", toId: "bob", beers: 1 }]);
  });
});

describe("bar tab: who owes the most", () => {
  it("is nobody before any Beer Putt", () => {
    expect(barTabIds(beerBank([], ALL).balances)).toEqual([]);
  });

  it("is the player furthest behind", () => {
    const { balances } = beerBank(
      [
        { putterId: "ann", callerIds: ["bob", "cy", "dee"], made: false }, // ann -3
        { putterId: "bob", callerIds: ["cy"], made: false }, // bob +1 -1 = 0
      ],
      ALL,
    );
    expect(barTabIds(balances)).toEqual(["ann"]);
  });

  it("counts beers won against beers owed", () => {
    const { balances } = beerBank(
      [
        { putterId: "ann", callerIds: ["bob", "cy"], made: false }, // ann owes 2
        { putterId: "ann", callerIds: ["bob", "cy", "dee"], made: true }, // ann wins 3
        { putterId: "dee", callerIds: ["cy"], made: false }, // dee owes 1 more
      ],
      ALL,
    );
    // ann +1, bob 0, cy +1, dee -2 (owes ann 1 and cy 1)
    expect(balances.find((b) => b.playerId === "ann")!.net).toBe(1);
    expect(barTabIds(balances)).toEqual(["dee"]);
  });

  it("shares the tab when tied", () => {
    const { balances } = beerBank([{ putterId: "ann", callerIds: ["bob", "cy"], made: true }], ALL);
    expect(barTabIds(balances)).toEqual(["bob", "cy"]);
  });
});

describe("made or missed comes from the putts", () => {
  const call = { putterId: "ann", holeNumber: 4, callerIds: ["bob"] };

  it("2 putts or fewer is made, 3 or more is missed", () => {
    expect(resolveBeerPutts([call], [{ playerId: "ann", holeNumber: 4, putts: 2 }])[0].made).toBe(true);
    expect(resolveBeerPutts([call], [{ playerId: "ann", holeNumber: 4, putts: 1 }])[0].made).toBe(true);
    expect(resolveBeerPutts([call], [{ playerId: "ann", holeNumber: 4, putts: 3 }])[0].made).toBe(false);
  });

  it("waits until the hole is scored, and doesn't count meanwhile", () => {
    const [waiting] = resolveBeerPutts([call], [{ playerId: "ann", holeNumber: 3, putts: 1 }]);
    expect(waiting.made).toBeNull();
    expect(beerBank([waiting], ALL).balances.every((b) => b.net === 0)).toBe(true);
  });

  it("follows a corrected scorecard", () => {
    const before = resolveBeerPutts([call], [{ playerId: "ann", holeNumber: 4, putts: 3 }]);
    const after = resolveBeerPutts([call], [{ playerId: "ann", holeNumber: 4, putts: 2 }]);
    expect(barTabIds(beerBank(before, ALL).balances)).toEqual(["ann"]);
    expect(barTabIds(beerBank(after, ALL).balances)).toEqual(["bob"]);
  });
});
