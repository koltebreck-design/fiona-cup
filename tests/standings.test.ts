import { describe, expect, it } from "vitest";
import { buildBoard, groupProgress, type BoardPlayer, type BoardScore } from "@/lib/standings";

const PARS = [4, 5, 3, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5, 4];
const SIS = [7, 3, 15, 1, 11, 17, 5, 13, 9, 10, 16, 4, 8, 2, 18, 12, 6, 14];
const HOLES = PARS.map((par, i) => ({ number: i + 1, par, strokeIndex: SIS[i] }));

const p = (id: string, courseHcp = 0, foursome = 1): BoardPlayer => ({ id, name: id, courseHcp, foursome });
/** Scores relative to par on the first holes: [0, 1, -1] = par, bogey, birdie. */
const play = (playerId: string, toPar: number[]): BoardScore[] =>
  toPar.map((d, i) => ({ playerId, holeNumber: i + 1, gross: PARS[i] + d }));

describe("leaderboard", () => {
  it("ranks by net to par, lowest first", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob")], [...play("Ann", [1, 1]), ...play("Bob", [0, 0])], true);
    expect(board.rows.map((r) => [r.player.name, r.netToPar, r.position])).toEqual([
      ["Bob", 0, "1"],
      ["Ann", 2, "2"],
    ]);
    expect(board.leaderId).toBe("Bob");
    expect(board.fionaId).toBe("Ann");
  });

  it("uses handicap strokes", () => {
    // 18 handicap: one stroke on every hole, so a bogey is net par.
    const board = buildBoard(HOLES, [p("Hi", 18)], play("Hi", [1, 1, 1]), true);
    expect(board.rows[0]).toMatchObject({ thru: 3, gross: 15, net: 12, netToPar: 0 });
  });

  it("caps a blow-up hole at net double bogey", () => {
    const board = buildBoard(HOLES, [p("Ann")], [{ playerId: "Ann", holeNumber: 1, gross: 11 }], true);
    expect(board.rows[0]).toMatchObject({ gross: 11, netToPar: 2 });
  });

  it("compares players who have played different numbers of holes", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob", 0, 2)], [...play("Ann", [0, 0, 1]), ...play("Bob", [2])], true);
    expect(board.rows.map((r) => r.player.name)).toEqual(["Ann", "Bob"]);
  });

  it("shows a tie during the round", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob"), p("Cy")], [...play("Ann", [1]), ...play("Bob", [1]), ...play("Cy", [0])], true);
    expect(board.rows.map((r) => r.position)).toEqual(["1", "T2", "T2"]);
  });

  it("breaks a tie after 18 on the back 9", () => {
    const even = Array(18).fill(0);
    const ann = [...even]; ann[0] = -1; ann[17] = 1; // birdie on 1, bogey on 18: back 9 is worse
    const bob = [...even]; bob[0] = 1; bob[17] = -1;
    const board = buildBoard(HOLES, [p("Bob"), p("Ann")], [...play("Ann", ann), ...play("Bob", bob)], true);
    expect(board.rows.map((r) => [r.player.name, r.position])).toEqual([["Bob", "1"], ["Ann", "2"]]);
    expect(board.fionaId).toBe("Ann");
  });

  it("puts players who haven't started at the bottom, outside the Fiona spot", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob"), p("Zed")], [...play("Ann", [0]), ...play("Bob", [3])], true);
    expect(board.rows.map((r) => [r.player.name, r.position])).toEqual([["Ann", "1"], ["Bob", "2"], ["Zed", "–"]]);
    expect(board.fionaId).toBe("Bob");
  });

  it("has no Fiona until two players have scores", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob")], play("Ann", [0]), true);
    expect(board.fionaId).toBeNull();
    expect(board.leaderId).toBe("Ann");
  });

  it("has no Fiona in a regular round", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob")], [...play("Ann", [0]), ...play("Bob", [3])], false);
    expect(board.fionaId).toBeNull();
  });

  it("is empty before anyone plays", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob")], [], true);
    expect(board.leaderId).toBeNull();
    expect(board.rows.every((r) => r.position === "–")).toBe(true);
  });
});

describe("group progress", () => {
  it("says how far each foursome has got", () => {
    const board = buildBoard(HOLES, [p("Ann"), p("Bob", 0, 2), p("Cy", 0, 3)], [...play("Ann", [0, 0, 0]), ...play("Bob", Array(18).fill(0))], true);
    expect(groupProgress(board.rows)).toBe("Foursome 1 thru 3 · Foursome 2 finished · Foursome 3 not started");
  });
});
