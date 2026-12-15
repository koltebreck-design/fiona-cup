import { describe, expect, it } from "vitest";
import { rowTags, type TagInput } from "@/lib/side-game-tags";
import { buildBoard, type BoardScore } from "@/lib/standings";
import type { GamePlayer } from "@/lib/side-games";

// Holes 1-3: par 4, par 3, par 3.
const HOLES = [
  { number: 1, par: 4, strokeIndex: 1 },
  { number: 2, par: 3, strokeIndex: 2 },
  { number: 3, par: 3, strokeIndex: 3 },
];
const p = (id: string, team: "A" | "B" | null = null): GamePlayer => ({ id, name: id, courseHcp: 0, foursome: 1, nassauTeam: team });
const s = (playerId: string, holeNumber: number, gross: number, putts = 2, updatedAt = "2026-12-27T10:00:00Z"): BoardScore => ({
  playerId,
  holeNumber,
  gross,
  putts,
  updatedAt,
});
const OFF = { skins: false, closest: false, snake: false, nassau: false };

function tagsFor(players: GamePlayer[], scores: BoardScore[], extra: Partial<TagInput> = {}) {
  const board = buildBoard(HOLES, players, scores, extra.isCup ?? false);
  const input: TagInput = { isCup: false, holes: HOLES, players, scores, beerPutts: null, closest: null, games: OFF, ...extra };
  return Object.fromEntries(rowTags(board, input));
}

describe("leaderboard tags", () => {
  it("shows no side game tags when the games are off", () => {
    const players = [p("Ann"), p("Bob")];
    const scores = [s("Ann", 1, 3), s("Bob", 1, 5, 3)];
    expect(tagsFor(players, scores)).toEqual({ Ann: [], Bob: [] });
  });

  it("gives CUP and FIONA in a Cup round", () => {
    const players = [p("Ann"), p("Bob"), p("Cat")];
    const scores = [s("Ann", 1, 3), s("Bob", 1, 4), s("Cat", 1, 6)];
    expect(tagsFor(players, scores, { isCup: true })).toEqual({ Ann: ["cup"], Bob: [], Cat: ["fiona"] });
  });

  it("SKIN DEALER goes to the most skins, ties share", () => {
    const players = [p("Ann"), p("Bob")];
    const scores = [s("Ann", 1, 3), s("Bob", 1, 4), s("Ann", 2, 3), s("Bob", 2, 2)];
    expect(tagsFor(players, scores, { games: { ...OFF, skins: true } })).toEqual({ Ann: ["skins"], Bob: ["skins"] });
  });

  it("SNIPER goes to the most par 3s won", () => {
    const players = [p("Ann"), p("Bob")];
    const closest = [
      { hole: 2, playerId: "Bob" },
      { hole: 3, playerId: "Bob" },
      { hole: 1, playerId: "Ann" }, // not a par 3: doesn't count
    ];
    expect(tagsFor(players, [], { closest, games: { ...OFF, closest: true } })).toEqual({ Ann: [], Bob: ["sniper"] });
  });

  it("SNAKEBIT goes to whoever holds the Snake", () => {
    const players = [p("Ann"), p("Bob")];
    const scores = [s("Ann", 1, 5, 3), s("Bob", 2, 5, 3)];
    expect(tagsFor(players, scores, { games: { ...OFF, snake: true } })).toEqual({ Ann: [], Bob: ["snake"] });
  });

  it("HUSTLER goes to the team that is up overall", () => {
    const players = [p("Ann", "A"), p("Bob", "A"), p("Cat", "B"), p("Dan", "B")];
    const scores = [s("Ann", 1, 3), s("Bob", 1, 5), s("Cat", 1, 4), s("Dan", 1, 5)];
    expect(tagsFor(players, scores, { games: { ...OFF, nassau: true } })).toEqual({
      Ann: ["hustler"],
      Bob: ["hustler"],
      Cat: [],
      Dan: [],
    });
  });

  it("an all-square Nassau has no HUSTLER", () => {
    const players = [p("Ann", "A"), p("Bob", "A"), p("Cat", "B"), p("Dan", "B")];
    const scores = [s("Ann", 1, 4), s("Bob", 1, 5), s("Cat", 1, 4), s("Dan", 1, 5)];
    expect(tagsFor(players, scores, { games: { ...OFF, nassau: true } })).toEqual({ Ann: [], Bob: [], Cat: [], Dan: [] });
  });

  it("BAR TAB goes to whoever owes the most beers", () => {
    const players = [p("Ann"), p("Bob")];
    const scores = [s("Ann", 1, 5, 3)];
    const beerPutts = [{ putterId: "Ann", holeNumber: 1, callerIds: ["Bob"] }];
    expect(tagsFor(players, scores, { beerPutts })).toEqual({ Ann: ["barTab"], Bob: [] });
  });

  it("a player can wear several tags", () => {
    const players = [p("Ann"), p("Bob")];
    const scores = [s("Ann", 1, 3, 3), s("Bob", 1, 4)];
    expect(tagsFor(players, scores, { isCup: true, games: { ...OFF, skins: true, snake: true } }).Ann).toEqual(["cup", "skins", "snake"]);
  });
});
