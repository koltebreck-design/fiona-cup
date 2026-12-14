import { describe, expect, it } from "vitest";
import { makePlayerPass, peekPlayerPass, readPlayerPass } from "@/lib/player-pass";

const KEY = "2712:server-secret";
const NOW = Date.UTC(2026, 11, 27, 16);
const DAY = 24 * 60 * 60 * 1000;
const ME = { eventId: "event-1", playerId: "player-a" };

describe("player pass", () => {
  it("says which round and player this phone scores for", () => {
    expect(readPlayerPass(makePlayerPass(ME, KEY, NOW), KEY, NOW + 5 * 60 * 60 * 1000)).toEqual(ME);
  });

  it("expires after 2 days", () => {
    expect(readPlayerPass(makePlayerPass(ME, KEY, NOW), KEY, NOW + 3 * DAY)).toBeNull();
  });

  it("stops working when the round code changes", () => {
    expect(readPlayerPass(makePlayerPass(ME, KEY, NOW), "9999:server-secret", NOW)).toBeNull();
  });

  it("can't be switched to another player", () => {
    const [eventId, , expires, sig] = makePlayerPass(ME, KEY, NOW).split(".");
    expect(readPlayerPass(`${eventId}.player-b.${expires}.${sig}`, KEY, NOW)).toBeNull();
  });

  it("can't be extended by editing the date", () => {
    const [eventId, playerId, , sig] = makePlayerPass(ME, KEY, NOW).split(".");
    expect(readPlayerPass(`${eventId}.${playerId}.${NOW + 365 * DAY}.${sig}`, KEY, NOW)).toBeNull();
  });

  it("ignores missing or broken passes", () => {
    expect(readPlayerPass(undefined, KEY, NOW)).toBeNull();
    expect(readPlayerPass("nonsense", KEY, NOW)).toBeNull();
    expect(peekPlayerPass("a.b.c")).toBeNull();
  });
});
