import { describe, expect, it } from "vitest";
import { matchStatus, nassau, skins, snake, type GamePlayer, type GameScore } from "@/lib/side-games";

const PARS = [4, 5, 3, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5, 4];
const SIS = [7, 3, 15, 1, 11, 17, 5, 13, 9, 10, 16, 4, 8, 2, 18, 12, 6, 14];
const HOLES = PARS.map((par, i) => ({ number: i + 1, par, strokeIndex: SIS[i] }));

const p = (id: string, opts: Partial<GamePlayer> = {}): GamePlayer => ({ id, name: id, courseHcp: 0, foursome: 1, nassauTeam: null, ...opts });
/** Gross relative to par on holes 1, 2, 3...: [0, 1] = par, bogey. */
const play = (playerId: string, toPar: number[], putts: number | null = 2): GameScore[] =>
  toPar.map((d, i) => ({ playerId, holeNumber: i + 1, gross: PARS[i] + d, putts }));

describe("Skins", () => {
  const players = [p("Ann"), p("Bob"), p("Cy")];

  it("goes to the lowest unique net score", () => {
    const r = skins(HOLES, players, [...play("Ann", [-1]), ...play("Bob", [0]), ...play("Cy", [0])]);
    expect(r.holes).toEqual([{ hole: 1, winnerId: "Ann", value: 1 }]);
    expect(r.totals.get("Ann")).toBe(1);
  });

  it("carries a tie to the next hole", () => {
    const r = skins(HOLES, players, [...play("Ann", [0, 0, 0]), ...play("Bob", [0, 1, -1]), ...play("Cy", [1, 0, 0])]);
    expect(r.holes).toEqual([
      { hole: 1, winnerId: null, value: 1 },
      { hole: 2, winnerId: null, value: 2 },
      { hole: 3, winnerId: "Bob", value: 3 },
    ]);
    expect(r.totals.get("Bob")).toBe(3);
    expect(r.carry).toBe(0);
  });

  it("uses net scores: a stroke can win the hole", () => {
    // Hole 4 is stroke index 1: a 1 handicap gets a stroke there.
    const scores = [
      { playerId: "Ann", holeNumber: 4, gross: 4, putts: 2 },
      { playerId: "Bob", holeNumber: 4, gross: 4, putts: 2 },
    ];
    const holes = HOLES.filter((h) => h.number === 4);
    const r = skins(holes, [p("Ann"), p("Bob", { courseHcp: 1 })], scores);
    expect(r.holes[0].winnerId).toBe("Bob");
  });

  it("waits for every player before deciding a hole", () => {
    const r = skins(HOLES, players, [...play("Ann", [0, -1]), ...play("Bob", [1, 0]), ...play("Cy", [1])]);
    expect(r.holes).toEqual([{ hole: 1, winnerId: "Ann", value: 1 }]);
    expect(r.nextHole).toBe(2);
  });
});

describe("Snake", () => {
  it("is nobody until someone three-putts", () => {
    expect(snake(play("Ann", [0, 0]))).toBeNull();
  });

  it("goes to the last player to three-putt", () => {
    const scores = [...play("Ann", [0, 0, 0], 2), { playerId: "Ann", holeNumber: 2, gross: 6, putts: 3 }, { playerId: "Bob", holeNumber: 5, gross: 6, putts: 4 }];
    expect(snake(scores)).toEqual({ holderId: "Bob", hole: 5 });
  });

  it("on the same hole, goes to whoever was saved later", () => {
    const scores = [
      { playerId: "Ann", holeNumber: 7, gross: 6, putts: 3, updatedAt: "2026-12-27T18:00:00Z" },
      { playerId: "Bob", holeNumber: 7, gross: 6, putts: 3, updatedAt: "2026-12-27T18:12:00Z" },
    ];
    expect(snake(scores)?.holderId).toBe("Bob");
  });
});

describe("Nassau", () => {
  const four = [
    p("Ann", { nassauTeam: "A" }),
    p("Bob", { nassauTeam: "A" }),
    p("Cy", { nassauTeam: "B" }),
    p("Dee", { nassauTeam: "B" }),
  ];

  it("compares each team's best net score, hole by hole", () => {
    const scores = [
      ...play("Ann", [0, 0, 1]),
      ...play("Bob", [2, -1, 1]),
      ...play("Cy", [1, 0, 0]),
      ...play("Dee", [1, 1, 2]),
    ];
    // Hole 1: A 0 vs B 1 -> A. Hole 2: A -1 vs B 0 -> A. Hole 3: A 1 vs B 0 -> B.
    const [m] = nassau(HOLES, four, scores);
    expect(m).toMatchObject({ foursome: 1, front: 1, back: 0, total: 1, thru: 3 });
    expect(matchStatus(m.total, m.teamA, m.teamB)).toBe("Ann & Bob 1 up");
  });

  it("counts the back 9 separately", () => {
    const toPar = (d: number) => Array(18).fill(0).map((_, i) => (i >= 9 ? d : 0));
    const scores = [...play("Ann", toPar(-1)), ...play("Bob", toPar(0)), ...play("Cy", toPar(0)), ...play("Dee", toPar(0))];
    const [m] = nassau(HOLES, four, scores);
    expect(m).toMatchObject({ front: 0, back: 9, total: 9, thru: 18 });
    expect(matchStatus(m.front, m.teamA, m.teamB)).toBe("All square");
  });

  it("skips a foursome without two players on each team", () => {
    expect(nassau(HOLES, [p("Ann", { nassauTeam: "A" }), p("Bob", { nassauTeam: "B" })], [])).toEqual([]);
  });
});
