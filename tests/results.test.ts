import { describe, expect, it } from "vitest";
import { buildBoard, type BoardPlayer, type BoardScore } from "@/lib/standings";
import { carrierRecord, fionaCarriers, parseCarrierForm, unfinished, winnerRecord, winners } from "@/lib/results";

const HOLES = Array.from({ length: 18 }, (_, i) => ({ number: i + 1, par: 4, strokeIndex: i + 1 }));
const p = (id: string): BoardPlayer => ({ id, name: id, courseHcp: 0, foursome: 1 });
/** 18 holes: every hole par except the given extra strokes on given holes. */
const round = (playerId: string, extra: Record<number, number> = {}, holes = 18): BoardScore[] =>
  Array.from({ length: holes }, (_, i) => ({ playerId, holeNumber: i + 1, gross: 4 + (extra[i + 1] ?? 0) }));

describe("results", () => {
  it("names the winner and the Fiona carrier in a Cup round", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob"), p("Cat")], [...round("Ann"), ...round("Bob", { 1: 1 }), ...round("Cat", { 1: 2 })], true);
    expect(winners(board).map((r) => r.player.id)).toEqual(["Ann"]);
    expect(fionaCarriers(board, true).map((r) => r.player.id)).toEqual(["Cat"]);
    expect(carrierRecord(2026, fionaCarriers(board, true), "Langdon Farms")).toEqual({
      year: 2026,
      player_id: "Cat",
      player_name: "Cat",
      net_to_par: 2,
      note: "Langdon Farms",
    });
  });

  it("has no Fiona in a regular round", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob")], [...round("Ann"), ...round("Bob", { 1: 1 })], false);
    expect(fionaCarriers(board, false)).toEqual([]);
    expect(winners(board).map((r) => r.player.id)).toEqual(["Ann"]);
  });

  it("breaks a tie for Fiona with the countback", () => {
    // Both +1. Ann's bogey is on 18 (worse on the back 9), Bob's on 1: Ann carries Fiona.
    const board = buildBoard(HOLES, [p("Ann"), p("Bob"), p("Cat")], [...round("Ann", { 18: 1 }), ...round("Bob", { 1: 1 }), ...round("Cat")], true);
    expect(fionaCarriers(board, true).map((r) => r.player.id)).toEqual(["Ann"]);
  });

  it("shares Fiona when the countback can't split them", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob"), p("Cat")], [...round("Ann", { 1: 1 }), ...round("Bob", { 1: 1 }), ...round("Cat")], true);
    const carriers = fionaCarriers(board, true);
    expect(carriers.map((r) => r.player.id).sort()).toEqual(["Ann", "Bob"]);
    expect(carrierRecord(2026, carriers, "Langdon Farms")).toMatchObject({
      player_id: null,
      player_name: "Ann & Bob",
      note: "Tied after countback · Langdon Farms",
    });
  });

  it("shares the win when tied for first", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob"), p("Cat")], [...round("Ann"), ...round("Bob"), ...round("Cat", { 1: 1 })], true);
    expect(winners(board).map((r) => r.player.id).sort()).toEqual(["Ann", "Bob"]);
    expect(winnerRecord(2026, winners(board), "Langdon Farms")).toMatchObject({
      player_id: null,
      player_name: "Ann & Bob",
      net_to_par: 0,
      note: "Shared the Cup · Langdon Farms",
    });
  });

  it("writes the Hall of Fame line for the winner", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob")], [...round("Ann", { 3: -1 }), ...round("Bob")], true);
    expect(winnerRecord(2026, winners(board), "Langdon Farms")).toEqual({
      year: 2026,
      player_id: "Ann",
      player_name: "Ann",
      net_to_par: -1,
      note: "Langdon Farms",
    });
  });

  it("lists who hasn't finished", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob"), p("Cat")], [...round("Ann"), ...round("Bob", {}, 12)], true);
    expect(unfinished(board.rows)).toEqual([
      { id: "Bob", name: "Bob", thru: 12 },
      { id: "Cat", name: "Cat", thru: 0 },
    ]);
  });

  it("needs two players for Fiona", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob")], round("Ann"), true);
    expect(fionaCarriers(board, true)).toEqual([]);
    expect(carrierRecord(2026, [], "X")).toBeNull();
  });
});

describe("Hall of Shame form", () => {
  it("accepts a past year", () => {
    expect(parseCarrierForm({ year: "2019", name: " Josh ", netToPar: "+14", note: "Sideways all day" })).toEqual({
      ok: true,
      value: { year: 2019, player_id: null, player_name: "Josh", net_to_par: 14, note: "Sideways all day" },
    });
    expect(parseCarrierForm({ year: "2018", name: "Kolte", netToPar: "", note: "" })).toMatchObject({ ok: true, value: { net_to_par: null, note: null } });
    expect(parseCarrierForm({ year: "2017", name: "Kolte", netToPar: "E", note: "" })).toMatchObject({ ok: true, value: { net_to_par: 0 } });
  });

  it("explains what's wrong", () => {
    const r = parseCarrierForm({ year: "19", name: "", netToPar: "lots", note: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["name", "netToPar", "year"]);
  });
});
